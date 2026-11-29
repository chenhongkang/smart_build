// 边界场景：模拟 innerHeight 虚高（嵌入预览面板），验证取最小尺寸仍完整显示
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
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); p(m.result); } };
  const send = (method, params = {}) => new Promise(r => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async ex => { const r = await send('Runtime.evaluate', { expression: ex, returnByValue: true, awaitPromise: true }); return r.result?.value ?? r.exceptionDetails?.text; };
  const shot = async name => { const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }); fs.writeFileSync(path.join(OUT, name), Buffer.from(r.data, 'base64')); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await send('Page.enable'); await send('Runtime.enable');

  // 视口 1920x945，但把 host 的 clientHeight 伪装成 1080（模拟容器报告虚高）
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 945, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: PAGE });
  await wait(2500);
  // 用 CSS 强制 host 高度 1080（overflow 被裁），检验 window.innerHeight 仍 945 时是否收缩
  await evaluate(`(() => { const h=document.querySelector('.hifi-host'); h.style.height='1080px'; window.dispatchEvent(new Event('resize')); })()`);
  await wait(400);
  const info = await evaluate(`(() => {
    const s=document.querySelector('.screen'); const r=s.getBoundingClientRect();
    return { inner:[innerHeight], hostClient:document.querySelector('.hifi-host').clientHeight,
      vv: visualViewport ? [visualViewport.width, visualViewport.height] : null,
      transform:getComputedStyle(s).transform,
      screenRect:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)] };
  })()`);
  console.log('伪装host 1080 / 视口945:', JSON.stringify(info));
  await shot('fit-edge-host1080.png');
  ws.close();
}
main().catch(e => { console.error(e); process.exit(1); });
