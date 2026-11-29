// 探测玄奘地图坐标系、中心点与打点方法签名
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

  const probe = await evaluate(`(() => {
    const sdk = document.querySelector('iframe.map-frame')?.contentWindow?.__sceneSdk;
    if (!sdk) return { err: 'no sdk' };
    const mi = sdk.mapInstance;
    if (!mi) return { err: 'no mapInstance' };
    const src = fn => { try { return mi[fn].toString().slice(0, 900); } catch(e){ return 'ERR '+e.message; } };
    const call = (fn, ...args) => { try { return mi[fn](...args); } catch(e){ return 'ERR '+e.message; } };
    return {
      wkid: call('getMapWkid'),
      center: call('getMapCenter'),
      centerLevel: call('getCenterPointAndLevel'),
      zoomInfo: call('getZoomInfo'),
      fn_locateFeatureByCoords: src('locateFeatureByCoords'),
      fn_showLocateFeatureByCoords: src('showLocateFeatureByCoords'),
      fn_locateByXY: src('locateByXY'),
      fn_locateXY: src('locateXY'),
      fn_convertCoords: src('convertCoords'),
      fn_centerAndZoom: src('centerAndZoom'),
      fn_showInfoWindow: src('showInfoWindow'),
      fn_clearAllGraphics: src('clearAllGraphics')
    };
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
