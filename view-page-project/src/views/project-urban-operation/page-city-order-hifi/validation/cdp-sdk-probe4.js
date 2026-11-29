// 探测底层 OL Map 的像素换算/定位/事件与 overlay 能力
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
    const mi = document.querySelector('iframe.map-frame')?.contentWindow?.__sceneSdk?.mapInstance;
    const m = mi?.getMapInstance?.();
    if (!m) return { err: 'no ol map' };
    const has = fn => typeof m[fn] === 'function';
    const out = {
      methods: ['getPixelFromCoordinate','getCoordinateFromPixel','getView','getSize','getOverlays','addOverlay','on','getViewport','render'].filter(has),
      viewMethods: []
    };
    try {
      const v = m.getView();
      out.viewMethods = ['getCenter','setCenter','animate','getZoom','setZoom','fit'].filter(fn => typeof v[fn]==='function');
      out.center = v.getCenter?.();
      out.zoom = v.getZoom?.();
      out.size = m.getSize?.();
      const c = v.getCenter?.();
      if (c) out.pixel = m.getPixelFromCoordinate?.(c);
      const ov = m.getOverlays?.();
      out.overlayCount = ov?.getLength?.();
      if (ov && ov.getLength() > 0) {
        const o0 = ov.getArray()[0];
        out.overlayCtor = o0?.constructor?.name;
        out.overlayKeys = Object.getOwnPropertyNames(o0).slice(0,30);
      }
    } catch(e){ out.err2 = e.message; }
    return out;
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
