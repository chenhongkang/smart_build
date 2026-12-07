# 协作对话记录 · 天河区城市管理运行大屏

> 只记录本项目相关的用户原意、AI 建议、已确认决定与待确认问题；变更注明替代哪条旧决定，不覆盖历史。

## 2026-12-06 15:35 · 第 1 轮

**用户原意：**
> 帮我搭建一个天河可视化大屏
> 1. 样式参考 D:\workspace\mcp-demo\view-page-project\src\views\project-wuzhong\page-lifeline\index.vue
> 2. 先用 D:\workspace\mcp-demo\experts\wukong-page-design-expert 专家流程进行设计
> 3. 再用 D:\workspace\mcp-demo\experts\wukong-code-development-expert 专家流程开始开发

**AI 建议（需求澄清专家流程）：**
- 从参考页解析出：1920×1080 单屏、深蓝、左3右3、460×310 卡片、140px 标题栏、底部弧形导航。
- 发现工作区已有 `project-tianhe/page-sanitation` 天河演示数据，可作为结构参考；用户是否复用需确认。
- 建议按六组澄清：基本信息、风格、地图、资料、指标、布局。

**用户确认决定（本轮问答）：**
1. 标题/专题：`天河区城市管理运行大屏`。
2. 数据：`我稍后提供 Excel/Word`（不复用吴忠数据，也不把现有天河演示数字当口径依据）。
3. 屏型/布局：`1920×1080 单屏 左3右3`。
4. 中央区域：`你先设计全屏地图，后续根据wukong-code-development-expert的能力实现`。

**待确认问题：** U1–U5，见 `handoff.md` 与设计确认单。

**产物：** `artifacts/design-v1.0/` 四份文件（V1.0）。

## 2026-12-06 15:4x · 开发阶段启动

**AI 建议：**
- 按 `AGENTS.md` 复制骨架到 `D:/workspace/mcp-demo/wukong-tianhe-screen/`，原模板只读。
- 页面放在 `src/views/tianhe-screen/`，路由 `/tianhe-screen/overview`。
- 地图层先做全屏容器与图层插槽；真实底图按合规要求（腾讯位置服务 GL JS 代理模式）待凭据/平台能力确认后接入，不在前端放密钥。
- 数据层导出空态结构，示例值 `—`，资料到位后只替换数据源。

**验证结果：**
- `npm run typecheck`：通过（修复了 `relatedTarget` 类型与 `aria-expanded` 布尔类型两处问题）。
- `npm test`：8/8 通过。
- `npm run build`：通过；生成 `dist/index.html` 与 `dist/preview.html`。
- `verify_page.py`：退出码 0，`result: pass`。因 `file://` 拦截 ES Module，自动截图为空白，改用本地 HTTP 服务的 Edge 截图做视觉核验；卡片内间距调整后复验无裁切、无重叠。
- 源码 ZIP 已生成并核对排除项。

**状态：** V1.0 本地开发完成；U1–U5 仍待用户裁决，未做平台鉴权/导入。
