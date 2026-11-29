// 复现：先 1920x1080 加载，再 resize 到 1920x945，检查 fit 是否更新
const PAGE = 'http://127.0.0.1:8081/view/urban-operation/city-order-hifi';
async function main() {
  const targets = await (await fetch('http://127.0.0.1:9223/json')).json();
  const target = targets.find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); p(m.result); } };
  const send = (method, params = {}) => new Promise(r => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.text; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await send('Page.enable'); await send('Runtime.enable');
  const state = () => evaluate(`(() => { const s=document.querySelector('.screen'); const r=s?.getBoundingClientRect(); return {
    inner:[innerWidth,innerHeight],
    transform:getComputedStyle(s).transform,
    rect:r?[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]:null,
    hdTop:Math.round(document.querySelector('.hd').getBoundingClientRect().top),
    navBottom:Math.round(document.querySelector('.nav').getBoundingClientRect().bottom)
  };})()`);

  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  await wait(2500);
  console.log('加载后 1920x1080:', JSON.stringify(await state()));

  // 只改视口高度，不重新导航（模拟用户调整窗口）
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 945, deviceScaleFactor: 1, mobile: false });
  await wait(1200);
  console.log('resize 到 1920x945:', JSON.stringify(await state()));

  // 手动派发 resize 再看
  await evaluate("window.dispatchEvent(new Event('resize'))");
  await wait(500);
  console.log('手动派发resize后:', JSON.stringify(await state()));
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
