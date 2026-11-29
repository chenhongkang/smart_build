// 探测不同视口下 fitScale / screen 实际尺寸与位置
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'screenshots');
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const target = targets.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }; return r.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64')); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await send('Page.enable'); await send('Runtime.enable');

  for (const [w, h, tag] of [[1920,1080,'1920x1080'],[1080,550,'1080x550'],[1440,900,'1440x900']]) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await send('Page.navigate', { url: PAGE });
    await wait(2500);
    const info = await evaluate(`(() => {
      const s = document.querySelector('.screen');
      const host = document.querySelector('.hifi-host');
      const r = s?.getBoundingClientRect();
      const hr = host?.getBoundingClientRect();
      const st = s ? getComputedStyle(s).transform : '';
      return {
        inner: [window.innerWidth, window.innerHeight],
        hostRect: hr ? [hr.width, hr.height] : null,
        screenRect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
        transform: st,
        expectedScale: Math.min(window.innerWidth/1920, window.innerHeight/1080),
        hdRect: (()=>{const e=document.querySelector('.hd');const x=e?.getBoundingClientRect();return x?[Math.round(x.top),Math.round(x.bottom)]:null})(),
        navRect: (()=>{const e=document.querySelector('.nav');const x=e?.getBoundingClientRect();return x?[Math.round(x.top),Math.round(x.bottom)]:null})()
      };
    })()`);
    console.log(tag, JSON.stringify(info));
    await shot('fit-probe-'+tag+'.png');
  }
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
