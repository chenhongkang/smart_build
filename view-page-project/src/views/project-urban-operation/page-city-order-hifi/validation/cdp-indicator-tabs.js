// 核验：案件指标分析【当天/近7天/近30天】切换后，折线图与摘要与后端接口一致
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'screenshots');
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
const wait = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const target = targets.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text };
    return r.result.value;
  };
  const shot = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    console.log('saved', name);
  };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  for (let i = 0; i < 40; i++) {
    if (await evaluate("document.readyState==='complete' && !!document.querySelector('#c-indicator .kpi-inline b')?.textContent.trim()")) break;
    await wait(500);
  }
  await wait(4000); // 等 dashboard 接口加载 + 图表初始化

  const api = await (await fetch('http://127.0.0.1:5000/api/dashboard')).json();
  const readState = () => evaluate(`(() => {
    const vm = document.querySelector('.hifi-host')?.__vue__ || document.querySelector('#app')?.__vue__?.$children?.[0];
    if (!vm) return { __error: 'vue vm not found' };
    const opt = vm.lineChart?.getOption?.();
    const pressed = [...document.querySelectorAll('#c-indicator .ops button')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent.trim());
    return {
      tab: vm.indicatorTab,
      pressed,
      value: document.querySelector('#c-indicator .kpi-inline b')?.textContent.trim(),
      delta: document.querySelector('#c-indicator .kpi-inline span')?.textContent.trim(),
      deltaClass: document.querySelector('#c-indicator .kpi-inline span')?.className,
      times: opt?.xAxis?.[0]?.data,
      accepted: opt?.series?.[0]?.data,
      filed: opt?.series?.[1]?.data,
      closed: opt?.series?.[2]?.data,
      yMax: opt?.yAxis?.[0]?.max,
      title: document.querySelector('#c-indicator .kpi-inline')?.getAttribute('title')
    };
  })()`);

  let allPass = true;
  for (const tab of ['当天', '近7天', '近30天']) {
    if (tab !== '当天') {
      await evaluate(`[...document.querySelectorAll('#c-indicator .ops button')].find(b => b.textContent.trim() === '${tab}').click()`);
      await wait(500);
    }
    const state = await readState();
    const expect = api.trends[tab];
    const same = JSON.stringify(state.times) === JSON.stringify(expect.times)
      && JSON.stringify(state.accepted) === JSON.stringify(expect.accepted)
      && JSON.stringify(state.filed) === JSON.stringify(expect.filed)
      && JSON.stringify(state.closed) === JSON.stringify(expect.closed)
      && state.value === String(expect.total)
      && state.delta === expect.deltaText
      && state.tab === tab
      && JSON.stringify(state.pressed) === JSON.stringify([tab]);
    console.log(`\n[${tab}]`, same ? 'PASS' : 'FAIL');
    console.log('  tab/pressed:', state.tab, JSON.stringify(state.pressed), '| 标题:', state.title);
    console.log('  KPI:', state.value, state.delta, '(' + state.deltaClass + ')');
    console.log('  points:', state.times?.length, '首/尾:', state.times?.[0], state.times?.[state.times.length - 1], 'yMax:', state.yMax);
    console.log('  accepted:', JSON.stringify(state.accepted?.slice(0, 5)));
    console.log('  expect  :', JSON.stringify(expect.accepted.slice(0, 5)));
    if (!same) allPass = false;
    await shot(`indicator-${tab === '当天' ? 'today' : tab === '近7天' ? '7d' : '30d'}.png`);
  }

  console.log('\nRESULT:', allPass ? 'ALL PASS' : 'HAS FAILURE');
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
