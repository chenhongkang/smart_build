---
name: split-wukong-page
description: Use when splitting an approved Wukong screen preview or supplied page design into editable components, defining component boundaries, data contracts, layer order and a page manifest before component implementation.
---

# 拆分悟空页面

本技能只负责**拆分方案与页面清单**：输入是用户已确认样式的 HTML 预览（包括其直接依赖的素材），或用户明确指定的设计输入；输出是组件边界、数据与交互契约以及与悟空页面生成专家包内 `skills/generate-wukong-page/references/page-manifest.json` 格式一致的页面清单。组件源码、构建、组件 ZIP 与页面 ZIP 由该专家包内的 `skills/generate-wukong-page/` 处理，不能把清单当作已生成的组件或已导入的页面。

## 输入与拆分依据

1. 在「智能搭建专家」流程中，先用 `design-wukong-page/` 生成预览，并等待用户明确确认样式；**已确认的预览**和它实际引用的样式、字体、图形、图片是拆分依据。未确认则停在预览阶段。单独使用本技能时，先核实用户提供的页面或设计输入及素材范围；不借用其他项目的设计图补全细节。
2. 按实际画布标出每块视觉区域的位置和叠放顺序，保留标题、文字、图形、演示数值及用户要求的地图或在线资源。是否实现地图、数字人及背景如何拆分取决于**当前输入和用户要求**，不得把其他项目的排除项或独立背景前置条件套用到此页面。在线服务标明联网要求，不声称离线可用。
3. 为每个可编辑区域确认边界、职责和可复用性；业务数据来源不同、刷新周期不同或交互职责不同的区域应分开。共用同一组件时可以在清单中多次使用同一编码，实例分别给出名称与位置；新组件创建后以脚手架输出的带唯一标识的实际编码更新清单，组件名称与实际编码一致。大型装饰背景在可独立实现且需要单独编辑时作为独立组件；不可把整张包含业务内容的截图作为万能背景替代。

## 数据与交互契约

- 每个业务组件最多对应一个接口；无数据接口的纯展示组件允许零接口。记录组件的数据字段、映射、刷新周期、加载与空态、接口数量及来源。没有真实接口资料时标注待确认，演示数据不能冒充接口返回值。
- 接口请求参数仅来自外部组件或 `window.globalPara`，不能用组件自身状态、默认配置或硬编码值伪装外部参数。可见的日期、Tab 等控件按用户说明定义交互；需要连接真实接口时先核对宿主事件接线方式，不从静态页面推断已接通。

## 交付与交接

1. 交付组件清单：页面标题、画布宽高、各区域编码（PascalCase）、名称、`[x,y,width,height]`、层级、职责、0/1 个接口及数据/交互来源；说明暂定项和在线依赖。
2. 按 `experts/wukong-page-generation-expert/skills/generate-wukong-page/references/page-manifest.json` 编写 `page-manifest.json`：`title`、`canvas: [width,height]` 和按叠放顺序排列的 `components`（每项 `code`、`name`、`bounds`）。清单位置放在本次用户指定的隔离工作区，不覆盖既有文件。
3. 对照输入逐区核对文字、图形、位置、尺寸与演示数据；用户对拆分方案有异议时先修订。确认后将清单交给悟空页面生成专家包内的 `skills/generate-wukong-page/` 创建、构建和打包；如果尚未确认，标为待确认，不宣称组件或页面已完成。
