// 探测玄奘场景 SDK 的 mapInstance 可用方法，确认打点 API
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

  // iframe 是同源的，直接取 contentWindow.__sceneSdk
  const probe = await evaluate(`(() => {
    const f = document.querySelector('iframe.map-frame');
    if (!f) return { err: 'no iframe' };
    const w = f.contentWindow;
    const sdk = w && w.__sceneSdk;
    if (!sdk) return { err: 'no sdk yet', status: w?.document?.getElementById?.('status')?.textContent };
    let mi = null;
    try { mi = sdk.mapInstance; } catch(e) {}
    const collect = obj => {
      const methods = []; const props = [];
      let o = obj; let depth = 0;
      while (o && depth < 3) {
        for (const k of Object.getOwnPropertyNames(o)) {
          try { if (typeof o[k] === 'function') { if (!methods.includes(k)) methods.push(k); } else if (!props.includes(k)) props.push(k); } catch(e){}
        }
        o = Object.getPrototypeOf(o); depth++;
      }
      return { methods: methods.slice(0, 250), props: props.slice(0, 60) };
    };
    const sdkInfo = collect(sdk);
    const miInfo = mi ? collect(mi) : null;
    return {
      sdkMethods: sdkInfo.methods, sdkProps: sdkInfo.props,
      hasMapInstance: !!mi,
      mapInstanceType: mi?.constructor?.name,
      miInfo,
      sceneIframes: [...w.document.querySelectorAll('iframe')].map(f => ({ src: f.src, id: f.id }))
    };
  })()`);
  console.log(JSON.stringify(probe, null, 2));
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
