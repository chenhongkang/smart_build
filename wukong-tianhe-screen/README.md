# 悟空 · 大屏预览中心（天河区城市管理运行大屏副本）

本目录是 `wukong-screen-preview` 只读模板的独立副本，新增天河区大屏页面。原始模板未修改。

## 天河大屏 V1.2

- 平台路由：`/tianhe-screen/overview`
- 本地免鉴权静态预览：`/preview.html`（仅开发机使用，不经过平台登录）
- 业务数据：巡查人员、车辆、案件已按悟能接口原文实现取数；在 `public/setting.js` 配置 `wunengUrl` 后自动回填。城市设施、告警、视频无对应接口，保持 `—`
- 本地联调：`/preview.html?wunengUrl=<悟能服务地址>` 临时覆盖配置；`validation/wuneng-mock.cjs` 是本地 mock 服务，不是生产代码
- 中央地图：支持 `?sceneUid=<uid>` 加载玄藏场景；无 UID 时降级占位底纹，真实底图待研发提供有效场景
- 设计与交接：`docs/context/handoff.md`、`docs/context/artifacts/design-v1.0/` 至 `design-v1.2/`
- 渲染核验：`validation/render-checks.md`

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

模板自带的示例屏使用本地静态数据；天河大屏的人员/车辆/案件指标由悟能接口取数，失败或未配置时保持空态、不回填模拟值。屏幕索引由 Pinia 管理并同步至路由；ECharts 使用 ResizeObserver 对容器变化调用 `resize`，卸载时释放图表实例和观察器。
