// 用 CDP 固定 1920x1080 视口核验弹层位置/尺寸/蒙层，并留截图
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'screenshots');
const URL = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';

async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const page = targets.find(t => t.type === 'page');
  if (!page) throw new Error('no page target');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let seq = 0;
  const pending = new Map();
  ws.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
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
  const meta = selector => evaluate(`(() => {
    const e = document.querySelector(${JSON.stringify(selector)});
    if (!e) return null;
    const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height),
      display: s.display, bg: s.backgroundColor, pointerEvents: s.pointerEvents, z: s.zIndex };
  })()`);
  const shot = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64'));
    console.log('saved', name);
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL });
  for (let i = 0; i < 60; i++) {
    if (await evaluate("document.readyState === 'complete' && !!document.querySelector('.screen')")) break;
    await new Promise(r => setTimeout(r, 500));
  }
  await new Promise(r => setTimeout(r, 2500));
  console.log('case-modal closed:', await meta('.case-modal'));

  await evaluate("[...document.querySelectorAll('button')].find(b => b.textContent.includes('查看更多')).click()");
  await new Promise(r => setTimeout(r, 600));
  console.log('case-modal open:', await meta('.case-modal'));
  console.log('case-box:', await meta('.case-box'));
  await shot('case-modal-right.png');

  await evaluate("document.querySelector('.case-hd .x').click()");
  await evaluate("document.querySelector('.alert').click()");
  await new Promise(r => setTimeout(r, 500));
  console.log('alert modal open:', await meta('.modal'));
  console.log('alert box:', await meta('.modal .box'));
  await shot('alert-modal-right.png');

  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
