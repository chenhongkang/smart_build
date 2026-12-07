/**
 * 本地静态预览入口。
 * 不经过 App.vue 的悟空平台鉴权，仅用于开发机查看大屏骨架；
 * 平台预览仍按 wukong-code-development-expert 的鉴权关口执行。
 */
import { createApp } from 'vue'
import './styles.css'
import Overview from './views/tianhe-screen/Overview.vue'

declare global {
  interface Window {
    WUKONG_SETTINGS?: { serviceUrl?: string; wunengUrl?: string; xingkuiUrl?: string }
  }
}

// 本地联调用：?wunengUrl=http://127.0.0.1:8080 临时覆盖 setting.js 的地址，不影响部署配置。
const devBase = new URLSearchParams(window.location.search).get('wunengUrl')
if (devBase) {
  window.WUKONG_SETTINGS = { ...window.WUKONG_SETTINGS, wunengUrl: devBase }
}

createApp(Overview).mount('#app')
