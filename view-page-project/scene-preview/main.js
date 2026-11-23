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
}
preview().catch(error => {
    clearTimeout(timer);
    status.textContent = `场景初始化失败：${error.message}`;
});
