// 联调核验：页面数据是否来自 Flask 接口，案件筛选/分页是否走后端
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'screenshots');
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
const API = 'http://127.0.0.1:5000/api';

async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const target = targets.find(t => t.type === 'page');
  if (!target) throw new Error('no page target');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? p.reject(new Error(JSON.stringify(msg.error))) : p.resolve(msg.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
    return r.result.value;
  };
  const shot = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    console.log('saved', name);
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  for (let i = 0; i < 60; i++) {
    if (await evaluate("document.readyState === 'complete' && document.querySelectorAll('.kpi .num').length === 5")) break;
    await wait(500);
  }
  await wait(1500);

  const dash = await (await fetch(`${API}/dashboard`)).json();
  const domKpis = await evaluate("[...document.querySelectorAll('.kpi .num')].map(e => e.textContent.trim())");
  const apiKpis = dash.kpis.map(k => k.value);
  console.log('KPI DOM :', domKpis);
  console.log('KPI API :', apiKpis);
  console.log('KPI match:', JSON.stringify(domKpis) === JSON.stringify(apiKpis));

  console.log('hot chart canvas:', await evaluate("document.querySelectorAll('#c-hot canvas').length"));

  await shot('db-driven-dashboard.png');

  await evaluate("[...document.querySelectorAll('button')].find(b => b.textContent.includes('查看更多')).click()");
  await wait(700);
  const caseInfo = () => evaluate(`({
    totalText: document.querySelector('.case-foot span').textContent.trim(),
    items: document.querySelectorAll('.case-item').length,
    first: document.querySelector('.case-item .ci-id')?.childNodes[0]?.textContent.trim(),
    page: document.querySelector('.case-pager b').textContent.trim()
  })`);
  console.log('cases default:', await caseInfo());

  await evaluate(`(() => {
    const s = document.querySelectorAll('.case-filters select')[0];
    s.value = '近7天'; s.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(600);
  console.log('cases 近7天:', await caseInfo());

  await evaluate(`(() => {
    const s = document.querySelectorAll('.case-filters select')[1];
    s.value = '汉阳区'; s.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(600);
  console.log('cases 近7天+汉阳区:', await caseInfo());

  await evaluate(`(() => {
    const ts = document.querySelectorAll('.case-filters select');
    ts[0].value = '全部时间'; ts[0].dispatchEvent(new Event('change', { bubbles: true }));
    ts[1].value = '全部区域'; ts[1].dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(500);
  await evaluate(`(() => {
    const i = document.querySelector('.case-search input');
    i.value = '监督员'; i.dispatchEvent(new Event('input', { bubbles: true }));
  })()`);
  await wait(600);
  console.log('cases 关键词监督员:', await caseInfo());
  await shot('db-driven-cases.png');

  const apiCases = await (await fetch(`${API}/cases?keyword=${encodeURIComponent('监督员')}`)).json();
  console.log('API keyword total:', apiCases.total);

  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
