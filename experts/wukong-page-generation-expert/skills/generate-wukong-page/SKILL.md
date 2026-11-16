---
name: generate-wukong-page
description: Use when generating an editable Wukong page or component from an approved HTML preview or design, including component builds, local ZIP packages, and page packaging. Visual fidelity to the approved design is mandatory: never add styles or decorations (backgrounds, gradients, shadows, borders, fonts) that the design does not specify.
---

# 生成悟空页面与组件（可移植隔离工作区）

本技能目录自带 `workspace/`（组件模板、悟空宿主必要源码、依赖锁文件、脚手架、构建和单组件封包工具）与 `references/`（配置规范）。**以本文件所在目录为技能根目录**；下文路径均相对于技能根目录或 `workspace/`，不依赖作者电脑上的仓库或下载目录。规范引用的配置示例已固化在 `references/examples/basic-info-25/`（`config/settings.json`、`utils/get-config.ts`、`index.ts`）；这些文件仅供阅读，不参与脚手架或构建。Node.js 版本需支持 `fs.cpSync`，Python 需为 3.9+；从干净环境运行构建前，需有 `pnpm` 并在 `workspace/` 中安装锁文件声明的依赖。不要将 `node_modules/` 或 `dist/` 视为技能的固化内容。执行脚手架、安装依赖或构建前，将本技能目录复制到任务隔离工作区，仅在副本的 `workspace/` 中操作；分发包内不存放任务组件、依赖或产物。

## 创建入口与边界

1. 从 `workspace/src/template/` 中固化的八个文件生成新组件；参考脚手架 `workspace/scripts/addto.cjs` 的命名替换规则。在 `workspace/` 目录执行 `node scripts/addto.cjs <PascalCase组件基础名称>`；脚手架为每次创建追加 `U` 和 12 位随机十六进制标识，输出实际编码与 `workspace/components/<实际编码>/`。该编码、类名、组件展示名 `settings.base.moduleText`、`settings.base.moduleName`、组件 ZIP 文件名和页面清单中的 `code` 应保持一致；在创建后记录实际编码，后续构建、封包和复用都使用同一编码，不重复生成标识或覆盖已有组件。脚本拒绝非法名称、目录逃逸及通过符号链接写往外部；不要在别的仓库运行写入其组件目录的命令。
2. 模板包含 `index.ts`、`index.html`、`index.scss`、`utils/get-config.ts`、三个 `config/*.json` 和 `assets/resource/cover.png`。保留 `BaseComponent`、`loadStaticMeta`、异步配置加载、加载态和空态。脚手架只创建骨架；视觉、数据、交互和合法素材仍需实现。
3. `workspace/src/common/`、`workspace/src/components/`、`workspace/src/assets/` 是模板构建需要的宿主依赖副本；`workspace/package.json`、`pnpm-lock.yaml`、`babel.config.js`、`tsconfig.json` 和 `vue.config.js` 固化了构建配置。不要重新从作者机器的原组件库复制依赖。开发新组件时按需更新技能副本，并核对与目标悟空宿主版本是否兼容。

## 视觉还原原则（硬约束）

生成组件的第一目标是在悟空宿主上**最大程度还原已确认 HTML / 设计页面的展示效果**。组件化是搬运与必要适配，不得再创作，也不得凭“看起来更好”补样式。

1. **样式逐条搬运**：以已确认 HTML 中该组件的 CSS 声明为唯一依据，逐条搬到组件 scss。允许更换作用域机制（如 `[data-component="…"]` 属性选择器改为带组件编码前缀的 class）和增加纯布局包装层；**不允许增、删、改任何声明值**，包括颜色、字号、字体、间距、圆角、阴影、动画。
2. **禁止自加视觉配置**：设计稿没有的 `background`（含纯色、渐变、图片）、`box-shadow`、`border`、`border-radius`、`filter`、`backdrop-filter`、`font-family`、`color`、`opacity` 一律不得添加。设计稿的卡片区域为透明时，组件必须保持透明，不写背景或写 `background:transparent`；页面视觉底由背景层组件（底纹/主题边框）承担。
3. **适配层只放布局**：为适配宿主卡片尺寸而增加的包装层（如 `art-wrap`）只允许 `display`、`position`、`inset`、`width`、`height`、`aspect-ratio`、`container-type`、`min-width`/`min-height`、flex 对齐等布局属性，不得携带任何视觉属性。
4. **尺寸差异用等比缩放**：组件区域与设计尺寸比例不一致时，按设计稿比例等比缩放并留白（letterbox），不改比例、不重排、不改色；`cqw` 等响应式基准必须来自设计稿原值（`--design-width`、`--design-ratio`），不得自行换算成新基准。
5. **偏离必须确认**：确有必要偏离设计稿（例如宿主强制要求的安全区、透明底透出会破坏可读性）时，先向用户说明差异、理由与影响，取得明确确认后再实施，并把偏离项、确认结果写入交付记录。未确认的偏离不得默认实施。
6. **验收方式**：以设计稿与组件实际渲染并排对照，逐组件核对背景、字体、颜色、间距、图形与文字；任何"看起来差不多"不算通过，差异项要么修正，要么作为已确认偏离记录。

## 从输入到运行时

- 输入 HTML 或设计图由使用者提供；只读取其直接依赖的素材，核对画布、边界、字体、颜色、图形、文字和数据口径。不要把上一项目的地图、数字人、卡片数或布局限制套到新输入上。演示数据不是业务接口；素材许可与在线资源可用性需要分别核实。
- 生成前按组件盘点每处可见的业务文案、数字（含标题、单位、百分比、按钮文字和列表每项）；HTML 可结合文本节点、列表结构与现有事件，设计图可结合视觉识别提取候选，最后对照用户的需求和交互标注。把字段名、数据类型、初始值、展示位置列成对照清单；不明确的数据含义或来源先请用户确认，不能仅凭视觉猜业务口径。
- 每处可见的业务文案和数字都要能通过该组件实例的 `cardData` 修改；这里的“标题”指页面内展示的业务标题，不是编辑器中的组件名称 `settings.base.moduleText`：将带语义字段名、原始类型和可编辑初始值的条目写入 `workspace/components/<实际编码>/config/data.json` 的 `data`；列表保留逐项可编辑字段，按实际数据结构配置 `dataMapping`。在 `index.html`/`index.ts` 中只从 `this.cardData` 读取业务展示内容，保留数字 `0`、空字符串等合法值，不用 `||` 等真值回退覆盖用户修改；不能把业务字面量藏在模板、脚本、伪元素或 `settings.json` 里。样式字段仍按配置规范留在 `settings.json`。宿主 `BaseComponent` 对静态数据使用 `data.cardData` 更新 `this.cardData`；页面封包会把组件 `data.json` 的 `data` 写入各实例 `cardDataList[].cardData`，所以组件源码应消费实例数据而非静态元数据常量。
- 生成任何组件时，整个组件区域（包括文字、图形、列表及空白处）的每次点击都应通过宿主 `emitEvent(para)` 触发悟空 `config/interaction.json` 中配置的 click 交互；确需选中态时使用 `emitSelectEvent(para)`。记录组件内各类点击目标的“实际 DOM 标识/区域 → 对应数据项 → 事件参数 → 配置动作”：参数须标明实际点击的 DOM 或所在区域；点击列表项等业务内容时携带当前项标识和业务数据；点击 ECharts 数据项时额外携带图表标识及该项的索引、名称和原始数据，图表空白处仍按实际点击区域上报组件级事件。使用组件级点击接收与图表事件时，应协调嵌套元素和 ECharts 事件，确保一次用户点击只上报一次，不因冒泡重复触发；无交互配置时不误执行动作。复用已有组件、弹窗、地图、跳转动作配置，不以组件内部视觉效果或写死跳转代替悟空交互。
- 每个业务组件最多对应一个接口（纯展示可为零个）；接口参数只能来自外部组件或 `window.globalPara`，不得用硬编码默认值冒充实际接口参数。没有宿主接线证据就标为未验证。
- 先读 `references/component-config-processing-standard.md`，再按实际字段读取 `references/component-config-text-standard.md`、`references/component-config-color-standard.md`、`references/component-config-image-standard.md`。`settings.json` 定义原始字段、默认值、联动和说明；`utils/get-config.ts` 负责归并、派生 CSS 与映射策略；`index.ts` 仅消费解析结果与运行时数据。补齐数据映射、配置态和展示态。

## 构建、封包与验证

以下命令均在 `workspace/` 执行；每次向使用者报告命令作用及实际结果：

```sh
pnpm install --frozen-lockfile
node tests/scaffold.test.cjs
node tests/build.test.cjs
node scripts/addto.cjs LifelineExampleCard
node scripts/build.cjs <上一步输出的实际编码>
python -I scripts/package-component.py <实际编码> 'dist/welcon#<实际编码>#v0.0.1.zip'
```

第一条依锁文件安装依赖；两项测试检查模板与路径安全；随后创建、构建组件，最后将构建结果、配置和本地资源封入组件 ZIP。脚手架输出的实际编码须替换后两条命令中的占位符，版本需替换为实际值。构建产物位于 `workspace/dist/<组件编码>/`，ZIP 仅可写入 `workspace/dist/`；已有目录或包会被拒绝，不自动覆盖。封包工具要求完整的 UMD 主文件及 settings/data/interaction 异步块，不负责平台上传或安装。运行技能根目录下的 `node portable.test.cjs` 与 `python -I package-component.test.py` 可检查分发包本身。

构建成功不代表数据与交互合格。对照生成前的字段清单逐项检查 `data.json`、模板绑定与 `this.cardData` 读取路径，替换文字、数字（包括 `0` 与空字符串）验证每处可见内容确实更新；对照组件全区域检查点击接收与参数，预览时配置交互动作，验证文字、图形、列表项及空白处均能触发且每次只上报一次，参数区分实际 DOM/区域、列表当前项及 ECharts 所点数据项（图表标识、索引、名称、原始数据），无配置不误执行动作。若缺少真实宿主，静态检查和编译结果只能证明结构，编辑器数据修改、动作触发应列为未验证，不得宣称已通过。

## 本地页面 ZIP 组装

预览样式经用户确认、各组件已经单独封包后，记录页面清单（见 `references/page-manifest.json`），在 `workspace/` 执行：

```sh
python -I scripts/package-page.py <页面清单.json> <组件ZIP目录> <page_页面名称.zip>
```

最外层页面 ZIP 的文件名必须以 `page_` 开头，且以 `.zip` 结尾；页面内部的 `page.name`、`pageJson/` 文件名及清单 `title` 不添加此前缀。此命令读取清单中的页面标题、正整数画布和有序组件列表（每项为 `code`、`name`、`bounds: [x,y,width,height]`）；从组件 ZIP 内读取 settings/data/interaction 与 UMD/静态文件，不依赖作者的组件源码、下载目录或导出样本。同一组件编码可以对应多个页面实例，组件包在页面 ZIP 中只收录一次；每个编码在组件 ZIP 目录中须恰好有一个版本；在新空目录输出 ZIP，已有文件拒绝覆盖。页面样式结构固化于 `workspace/scripts/page-style.json`（仅保留从导出格式提取并脱敏的通用编辑器设置），打包时改写页面 ID、画布与无背景模式。输出 ZIP 根层包含 `pageJson/`、`cardListJson/cardList.json` 和 `card/<编码>/<版本>/`。`cardListJson/cardList.json` 中每个组件对象都要写入非空 `createTime`，取该组件包生成时的时间；页面 JSON 中 `cardList` 对应组件也保持一致，以便导入时按编码和版本完成组件 ID 映射。打包后检查这两个列表的 `createTime`，缺失时不得交付页面包；当前 `workspace/scripts/package-page.py` 尚未写入该字段，使用前需补齐并验证，不能仅凭本说明认定现有脚本产物符合要求。运行 `python -I page-package.test.py` 检查封装器。

此结构已参照悟空后台普通页面批量导入的 `PageExportModel`、ZIP 预处理和组件路径逻辑；它只保证本地格式与结构校验，不等同于目标宿主版本的平台导入成功。上传限制、导入行为及资源兼容仍须在真实环境核对。编译或 ZIP CRC 通过只证明局部结构；真实宿主预览、与输入对照、极端数据/交互、编辑器回填和平台导入需分别验收。浏览器或宿主连接失败时，记录原因及未验证项。

## 交付记录

列明源文件、可编辑字段（含文案、数字及列表项）、组件全区域点击的 DOM/区域与 ECharts 数据项传参、接口数量和参数来源；分别记录源码、构建、组件封包、数据修改、交互触发、视觉、编辑器回填与平台导入状态。没有实测的一律标“未验证”。不自动上传、安装、导入或提交 Git。
