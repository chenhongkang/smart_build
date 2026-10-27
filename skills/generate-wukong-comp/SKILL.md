---
name: generate-wukong-comp
description: Use when creating or revising an editable Wukong component from a design image in the mcp-demo materials workspace, especially when buildable source does not yet match the intended visual result.
---

# 从设计图生成悟空组件（隔离工作区）

## 创建入口与边界

1. **所有新增组件的起点是原组件库 `D:/workspace/egova-welcon-materials/src/template` 的隔离副本**：`D:/workspace/mcp-demo/materials/src/template`。参考原组件库 `package.json` 的 `addto`（`config/module.js`）命名替换规则；**实际执行** `node D:/workspace/mcp-demo/materials/scripts/addto.cjs <组件编码>`，输出只写入 `D:/workspace/mcp-demo/materials/components/<组件编码>`。不得在原组件库运行 `pnpm addto` / `node config/module`，也不得把既有组件改名当作模板。脚本拒绝覆盖、目录逃逸及通过符号链接写往外部；创建前检查目标不存在。
2. 脚手架保留八个原始文件：`index.ts`、`index.html`、`index.scss`、`utils/get-config.ts`、`config/settings.json`、`config/data.json`、`config/interaction.json`、`assets/resource/cover.png`。只替换 `Template` 类名、HTML/SCSS 根类名及 `settings.base.moduleName`。不要删掉 `BaseComponent`、`loadStaticMeta`、异步 JSON 加载、加载态或空态。短横线名称可按原 addto 创建；**需要现有隔离构建/封包链时采用 `LifelineXxx` PascalCase 编码**，令目录、类名、`base.moduleName` 一致。脚手架仅提供骨架，业务代码及合规素材仍需实现。
3. 只在 `materials` 内构建和打包，不覆盖现有产物；本地构建入口见 `materials/scripts/build.cjs`，封包入口见 `materials/scripts/package.py`。当前封包和页面组装脚本针对既有 18 个 Lifeline 组件有额外约束，新增组件不能仅凭脚手架成功宣称可封包或可导入。上传、安装、导入平台须另获明确授权。

## 从视觉到运行时

- 先核对设计图、画布尺寸、使用权明确的独立素材、区域边界、字体、颜色、图形和数据口径；区分演示数据和已核实接口。地图和数字人不实现，不用设计图裁切替代；大型背景独立成组件。日期、Tab、筛选等默认可操作，除非用户明确要求仅展示。
- 一个业务组件最多对应一个接口（纯展示可为零个）；接口传参只能来自外部组件或 `window.globalPara`。不以组件内部状态、配置默认值或硬编码值充当真实接口参数。尚无宿主接线证据时标为待确认。
- 配置严格遵循原库 `.claude/rules/component-config-processing-standard.md` 及文字、颜色、图片专项规范：`settings.json` 定义字段/默认值/联动与必要说明；`utils/get-config.ts` 统一归并、派生运行时样式及映射策略；`index.ts` 只消费解析结果和运行时数据。模板已有加载/空态，新增业务显示态也须提供可编辑配置和数据映射；检查配置态与展示态。
- 实现后运行 `node D:/workspace/mcp-demo/materials/tests/scaffold.test.cjs` 核验模板及创建安全；对目标组件进行隔离构建，核验包内配置、UMD 与资源。每次执行命令在回复中说明作用。**编译或 ZIP 成功仅证明结构，不证明设计还原**：必须用真实悟空组件/宿主渲染预览，记录对照截图、文字和图形差异、空态与极端数据/交互场景，修正后复验；单独 HTML 模拟图不能冒充真实预览。若宿主或浏览器 MCP 连接失败，注明原因及未验证项，不报视觉验收通过。

## 交付记录

列出新增文件、可编辑字段、0/1 接口及其参数来源、构建和封包实测结果、真实预览截图及差异处理。分别标记源码、构建、视觉、编辑器回填、平台导入的状态；没有实测的一律标“未验证”。此阶段不自动返工既有 18 个组件，也不自动发布或提交。
