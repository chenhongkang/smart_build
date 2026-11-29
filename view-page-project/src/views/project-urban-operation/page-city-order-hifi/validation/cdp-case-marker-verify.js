// 核验：点击案件 → 玄奘地图定位到该案件经纬度并打点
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
  for (let i = 0; i < 40; i++) { if (await evaluate("document.readyState==='complete' && document.querySelectorAll('.kpi .num').length===5")) break; await wait(500); }
  await wait(9000); // 等玄奘场景加载

  const apiReady = await evaluate("!!(document.querySelector('iframe.map-frame')?.contentWindow?.__showCaseOnMap)");
  console.log('scene打点API就绪:', apiReady);

  // 打开案件弹窗
  await evaluate("[...document.querySelectorAll('button')].find(b => b.textContent.includes('查看更多')).click()");
  await wait(700);
  const before = await evaluate(`(() => {
    const mi = document.querySelector('iframe.map-frame')?.contentWindow?.__sceneSdk?.mapInstance;
    return { center: mi?.getMapCenter?.(), marker: !!document.querySelector('iframe.map-frame')?.contentWindow?.document.querySelector('.case-map-marker') };
  })()`);
  console.log('点击前:', JSON.stringify(before));

  // 取第一条案件的经纬度（页面 DOM 拿不到，从接口取同批第一条）
  const api = JSON.parse(await (await fetch('http://127.0.0.1:5000/api/cases?page=1')).text());
  const targetCase = api.list[0];
  console.log('目标案件:', targetCase.id, targetCase.area, targetCase.lng, targetCase.lat);

  // 点击第一条案件卡片
  await evaluate("document.querySelector('.case-item').click()");
  await wait(1200);
  const after = await evaluate(`(() => {
    const w = document.querySelector('iframe.map-frame')?.contentWindow;
    const mi = w?.__sceneSdk?.mapInstance;
    const marker = w?.document.querySelector('.case-map-marker');
    const active = document.querySelector('.case-item.active');
    return {
      center: mi?.getMapCenter?.(),
      markerVisible: marker ? getComputedStyle(marker).display !== 'none' : false,
      markerLabel: marker?.querySelector('.cm-label')?.textContent,
      markerPos: marker ? [marker.style.left, marker.style.top] : null,
      activeId: active?.querySelector('.ci-id')?.childNodes[0]?.textContent.trim()
    };
  })()`);
  console.log('点击后:', JSON.stringify(after));

  const [ex, ey] = wgs84To3857(targetCase.lng, targetCase.lat);
  console.log('期望中心3857:', ex.toFixed(1), ey.toFixed(1));
  const cx = after.center ? parseFloat(after.center[0]) : 0;
  const cy = after.center ? parseFloat(after.center[1]) : 0;
  console.log('中心误差:', Math.abs(cx-ex).toFixed(1), Math.abs(cy-ey).toFixed(1));
  console.log('标记屏幕位置应接近iframe中心(462,446):', after.markerPos);
  console.log('判定:', apiReady && after.markerVisible && after.activeId===targetCase.id && Math.abs(cx-ex)<100 && Math.abs(cy-ey)<100 ? 'PASS' : 'CHECK');

  await shot('case-map-marker.png');

  // 关闭弹窗后标记应清除
  await evaluate("document.querySelector('.case-hd .x').click()");
  await wait(300);
  const cleared = await evaluate(`(() => {
    const w = document.querySelector('iframe.map-frame')?.contentWindow;
    const m = w?.document.querySelector('.case-map-marker');
    return m ? getComputedStyle(m).display : 'no-marker';
  })()`);
  console.log('关闭后标记 display:', cleared);
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
