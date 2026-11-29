// 实测 locateByXY 打点效果：黄鹤楼附近 114.306,30.547
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'screenshots');
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
const wgs84To3857 = (lng, lat) => [lng * 20037508.34 / 180, Math.log(Math.tan((90 + lat) * Math.PI / 360)) / (Math.PI / 180) * 20037508.34 / 180];
async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const target = targets.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(JSON.stringify(m.error))) : p.resolve(m.result); } };
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async expression => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description || r.exceptionDetails.text }; return r.result.value; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64')); console.log('saved', name); };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  await wait(12000);

  const [x, y] = wgs84To3857(114.306, 30.547);
  console.log('target 3857:', x, y);
  const r = await evaluate(`(async () => {
    const mi = document.querySelector('iframe.map-frame')?.contentWindow?.__sceneSdk?.mapInstance;
    if (!mi) return { err: 'no mi' };
    try { await mi.locateByXY(${x}, ${y}); } catch(e){ return { err: e.message }; }
    await new Promise(r=>setTimeout(r,1200));
    return { center: mi.getMapCenter?.() };
  })()`);
  console.log('locate result:', JSON.stringify(r));
  await shot('locate-test.png');
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
