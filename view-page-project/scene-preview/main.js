import 'ant-design-vue/dist/antd.css';

const serverUrl = 'http://47.94.232.253:8080/xuanzang-api';
const status = document.getElementById('status');
let sdk;
let disposed = false;
const timer = setTimeout(() => { status.textContent = '场景加载超时，请检查场景 ID、网络及访问权限。'; }, 15000);
window.addEventListener('pagehide', () => {
    disposed = true;
    clearTimeout(timer);
    sdk?.destroy?.();
}, { once: true });

async function preview() {
    const uid = decodeURIComponent(location.hash.slice(1)).trim();
    if (!uid) throw new Error('请输入场景 UID。');
    window.commonSetting ??= {};
    if (!window.__EGOVA_KIT_SECURITY__?.DEFAULT_PUBLIC_KEY) {
        const response = await fetch(`${serverUrl}/oauth/extras/public-key`);
        if (!response.ok) throw new Error(`获取玄奘公钥失败：HTTP ${response.status}`);
        const body = await response.json();
        if (body.hasError !== false || typeof body.result !== 'string' || !body.result.trim()) throw new Error('未取得有效的玄奘公钥。');
        window.__EGOVA_KIT_SECURITY__ = { ...window.__EGOVA_KIT_SECURITY__, DEFAULT_PUBLIC_KEY: body.result };
    }
    if (disposed) return;
    const { default: Scene } = await import('egovamapv22');
    if (disposed) return;
    sdk = new Scene(uid, { serverUrl, container: document.getElementById('map'), callback() {
        clearTimeout(timer);
        status.textContent = '';
    } });
    // 供宿主页面（同源 iframe）调用：打点/清除案件标记
    window.__sceneSdk = sdk;

    // ===== 案件打点 API =====
    let caseMarker = null;
    let caseMarkerCoord = null;
    const mapRoot = document.getElementById('map');

    // WGS84 经纬度 -> Web Mercator(EPSG:3857)
    function toMercator(lng, lat) {
      const x = lng * 20037508.34 / 180;
      const y = Math.log(Math.tan((90 + lat) * Math.PI / 360)) / (Math.PI / 180) * 20037508.34 / 180;
      return [x, y];
    }
    function olMap() { return sdk?.mapInstance?.getMapInstance?.(); }
    function placeMarker() {
      const mi = olMap();
      if (!mi || !caseMarker || !caseMarkerCoord || caseMarker.style.display === 'none') return;
      const px = mi.getPixelFromCoordinate?.(caseMarkerCoord);
      if (!px) return;
      caseMarker.style.left = px[0] + 'px';
      caseMarker.style.top = px[1] + 'px';
    }
    // 地图移动/缩放时保持标记贴合坐标
    setTimeout(() => {
      const mi = olMap();
      if (mi?.on) mi.on('postrender', placeMarker);
    }, 500);

    window.__showCaseOnMap = function (lng, lat, label, color) {
      const mi = olMap();
      if (!mi || typeof lng !== 'number' || typeof lat !== 'number') return false;
      caseMarkerCoord = toMercator(lng, lat);
      // 平滑定位到案件坐标（保持当前缩放级别）
      const view = mi.getView?.();
      if (view) {
        try { view.animate({ center: caseMarkerCoord, duration: 500 }); }
        catch (e) { view.setCenter?.(caseMarkerCoord); }
      }
      if (!caseMarker) {
        caseMarker = document.createElement('div');
        caseMarker.className = 'case-map-marker';
        caseMarker.innerHTML = '<i class="cm-pulse"></i><i class="cm-dot"></i><span class="cm-label"></span>';
        mapRoot.appendChild(caseMarker);
      }
      caseMarker.querySelector('.cm-label').textContent = label || '案件位置';
      caseMarker.style.setProperty('--marker-color', color || '#ff5b6e');
      caseMarker.style.display = 'block';
      placeMarker();
      return true;
    };
    window.__clearCaseMarker = function () {
      if (caseMarker) caseMarker.style.display = 'none';
      caseMarkerCoord = null;
    };
}
preview().catch(error => {
    clearTimeout(timer);
    status.textContent = `场景初始化失败：${error.message}`;
});
