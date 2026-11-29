// 探测底层地图对象并实测打点定位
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
  const wait = ms => new Promise(r => setTimeout(r, ms));

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  await wait(12000);

  const probe = await evaluate(`(async () => {
    const sdk = document.querySelector('iframe.map-frame')?.contentWindow?.__sceneSdk;
    const mi = sdk?.mapInstance;
    if (!mi) return { err: 'no mi' };
    const out = {};
    try { const gmi = mi.getMapInstance?.(); out.gmiType = gmi?.constructor?.name; out.gmiKeys = gmi ? Object.getOwnPropertyNames(gmi).slice(0,40) : []; } catch(e){ out.gmiErr = e.message; }
    try { out.mapEngineType = mi.mapEngine?.constructor?.name; out.mapEngineKeys = mi.mapEngine ? Object.getOwnPropertyNames(mi.mapEngine).slice(0,40) : []; } catch(e){ out.mapEngineErr = e.message; }
    // 中心点 3857 附近试打点
    const cx = 12723658.831667166, cy = 3581556.232545688;
    try { const r = mi.locateByXY(cx, cy); out.locateByXY = typeof r?.then === 'function' ? 'promise' : JSON.stringify(r)?.slice(0,200); } catch(e){ out.locateByXYErr = e.message; }
    await new Promise(r=>setTimeout(r,800));
    try { out.centerAfter = mi.getMapCenter?.(); } catch(e){ out.centerAfterErr = e.message; }
    return out;
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
