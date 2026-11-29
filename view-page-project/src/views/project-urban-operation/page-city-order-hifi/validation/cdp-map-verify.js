// 核验中央地图是否由 /map 的玄奘场景预览 iframe 渲染
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'screenshots');
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
const UID = '5dc686bb1e9a4cb6974794dcc46ea768';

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
  const wait = ms => new Promise(r => setTimeout(r, ms));

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  for (let i = 0; i < 60; i++) {
    if (await evaluate("!!document.querySelector('.map-frame')")) break;
    await wait(500);
  }

  console.log('iframe src:', await evaluate("document.querySelector('.map-frame')?.getAttribute('src')"));
  console.log('uid embedded:', (await evaluate("document.querySelector('.map-frame')?.getAttribute('src') || ''")).includes(UID));

  let status = '';
  for (let i = 0; i < 50; i++) {
    status = await evaluate(`(() => {
      const d = document.querySelector('.map-frame')?.contentDocument;
      return { text: d?.querySelector('#status')?.textContent || '', mapChildren: d?.querySelector('#map')?.children.length || 0 };
    })()`);
    if (status.text === '' && status.mapChildren > 0) break;
    await wait(500);
  }
  console.log('scene status:', status);

  await wait(3000);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  fs.writeFileSync(path.join(OUT, 'xuanzang-map.png'), Buffer.from(r.data, 'base64'));
  console.log('saved xuanzang-map.png');

  // 确认弹窗与卡片仍在 iframe 之上可点击
  await evaluate("[...document.querySelectorAll('button')].find(b => b.textContent.includes('查看更多')).click()");
  await wait(600);
  console.log('case modal after map:', await evaluate("({shown: document.querySelector('.case-modal').classList.contains('show'), items: document.querySelectorAll('.case-item').length})"));

  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
