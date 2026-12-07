import { defineConfig } from 'vitest/config'
import type { ProxyOptions } from 'vite'
import vue from '@vitejs/plugin-vue'

const backendTarget = process.env.WUKONG_BACKEND_TARGET || 'http://10.250.1.250:8042/wukong-backend/'
const apiProxy = (rewritePrefix: string): ProxyOptions => ({
  target: backendTarget,
  changeOrigin: true,
  rewrite: (path: string) => path.replace(new RegExp(`^${rewritePrefix}`), '/'),
  // 浏览器对同源 POST 也会带 Origin，后端网关会按它做 CORS 校验并拒绝 localhost。
  // 代理转发时移除 Origin/Referer，让请求看起来来自后端自身。
  configure(proxy) {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.removeHeader('origin')
      proxyReq.removeHeader('referer')
    })
  },
})

export default defineConfig({
  base: './',
  plugins: [vue()],
  server: {
    proxy: {
      '/dev/': apiProxy('/dev'),
      '/wukong/': apiProxy('/wukong'),
      '^/xuanzang/': {
        target: 'http://10.255.18.56:8080/',
        changeOrigin: true
      },
      '/xuanzang-api': {
        target: 'http://10.255.18.56:8080/',
        changeOrigin: true
      }
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    css: true,
    restoreMocks: true,
  },
})
