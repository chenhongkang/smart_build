# 悟空 · 大屏预览中心

独立 Vue 3 + Vite 项目，包含两张静态数据示例大屏、Swiper 屏幕切换和 ECharts 响应式图表。

## 环境要求

- Node.js 22.22.2+ 或 Node.js 24.15.0+（Vite 7 及当前 npm 依赖树的 Node 引擎要求）
- npm

## 安装与运行

```bash
npm install
npm run dev
```

Vite 默认会在终端显示本地访问地址。开发代理默认转发至 `http://127.0.0.1:8042/wukong-backend/`，可通过 `WUKONG_BACKEND_TARGET` 设置目标，例如 `WUKONG_BACKEND_TARGET=http://localhost:8782/wukong-backend/ npm run dev`。`/dev/` 和 `/wukong/` 请求均通过同源代理转发并移除前缀。目标后端需提供 web-setting、SSO token exchange、composite 会话校验及密码登录所需端点；生产部署需配置等价的反向代理和 SPA fallback。

启动时应用先加载悟空 web-setting，再进行 token/SSO 认证和会话校验。无有效会话时显示账号密码登录页，验证成功后回到原站内预览路由。URL 中的认证参数会在读取后立即清除。密码使用服务端动态返回的 RSA/SM2 公钥加密；页面不包含任何私钥或固定凭据。当前密码登录不实现图形/滑块验证码、短信或 UKey。如目标服务器强制额外验证或使用不兼容的 RSA 填充格式，需先部署同源后端适配契约，不要禁用验证或在客户端放置秘密。真实服务接入及协议兼容性需在部署环境由用户验证。

顶部“全屏预览”按钮切换浏览器全屏；使用“上一屏”“下一屏”、底部分页或键盘方向键切换示例大屏。访问 `/preview/0` 或 `/preview/1` 可直达对应屏幕。

## 质量检查

```bash
npm run typecheck
npm test
npm run build
```

`npm run build` 会先执行 TypeScript/Vue 类型检查，再生成 `dist/` 生产产物。

## 项目范围

示例指标和图表均使用本地静态数据，不请求业务 API。屏幕索引由 Pinia 管理并同步至路由；ECharts 使用 ResizeObserver 对容器变化调用 `resize`，卸载时释放图表实例和观察器。
