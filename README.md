# 悟空页面生成 Demo · 阶段 0 与阶段 1 候选源码

离线格式探针已完成。用户于 2026-10-27 反馈测试包已导入悟空平台，导入页面 ID 为 `97533fe2-b525-4216-a28a-848ec9261ba3`，并确认页面在编辑器中可以正常修改；这是用户回验，尚未独立核实组件安装、保存后重开或预览一致性。阶段 1 的旧版 7 个疫情页面组件只是**候选源码**；用户指出其数据接口与背景拆分粒度不足，旧版源码**不能视为新版已实现**。城市生命线页面的 18 项拆分已由用户确认，候选源码保存在 `city-lifeline-components-01/`，但尚未完成悟空构建、可安装 ZIP、整页预览或导入。WorkBuddy 接入未开始。原始页面导出包位于用户提供的 Downloads 目录，不复制到本目录。

## 文件

- `probe.py`：只读校验页面 ZIP；可生成仅修改页面名称的测试 ZIP。不会解压或执行包内 JavaScript，也不会请求平台接口。
- `test_probe.py`：独立构造 ZIP 的单元测试。
- `page-stage0-report.json`：样本包的静态结构检查结果。
- `page_stage0_renamed.zip`：仅将页面名称改为“阶段0导入验证副本”的测试包；其余 JSON 字段及 ZIP 条目的内容保持不变。**勿直接导入正式环境。**
- `input-image-20261027/design.jpg`：隔离保存的用户指定设计图。
- `design-draft-01.md`：从设计图人工整理的单页组件拆分草案；范围锁定：不实现地图和数字人，只生成其余页面组件。
- `component-review-01/组件拆分确认.md`：**旧版 7 组件拆分，已被新版取代**；仅保留历史参考，不用于接口方案验收。
- `component-review-02/组件拆分确认.md`：旧版 14 项边界草案，以背景占位示意；保留历史参考。
- `component-review-03/组件拆分确认.md`：旧版总览**误用带地图的设计图作为底图**，仅 01 单图用对了独立背景；此版总览已作废，不应作为背景效果参考。
- `component-review-04/组件拆分确认.md`：**当前待确认版** 14 项边界；总览以独立背景加组件边界绘制，01 单图亦来自用户背景，02–14 是设计图裁图；接口归属仍待响应样例核验。背景素材为 `input-background-20261027/background.png`（3840×2160 PNG），以上图片均非组件运行截图。
- `input-design-20261027-02/design.png`：城市生命线页面设计图（1921×538）；背景单独保存，不复用疫情页面背景。
- `input-background-lifeline-20261027/background.png`：用户提供的城市生命线独立背景（7680×2160 PNG）；与设计图的比例略有差异，真实页面的适配方式待预览校准。
- `city-lifeline-review-01/组件拆分确认.md`：**暂停使用的提前拆分草案**；在缺背景时生成，违反 Skill 前置门槛，仅保留错误记录。
- `city-lifeline-review-02/组件拆分确认.md`：**已确认区域边界版**，使用本页面独立背景重新生成 18 项组件边界、背景参考图与 17 张设计图局部参考图；接口来源与交互行为仍需核对，均不是悟空组件运行截图。
- `city-lifeline-components-01/`：18 个按上述边界生成的**候选组件源码**，包含样例配置、合成演示数据、模板和样式。背景素材仅在背景组件；导航及预警日/月/年筛选支持本地选中态及宿主交互事件配置。`data.json` 的映射只是假定数据字段，不代表已经绑定真实接口；尚未验证页面接线。右上日期时间暂为展示时钟，是否可选择仍待确认。图表和环形图目前是简单指标/横条占位，未按设计图完成图形及视觉还原，不是可验收页面。
- `generate_lifeline_components.py`、`interaction-selector-template.json`、`test_lifeline_components.py`：基于已确认清单生成候选源码的工具、宿主组件交互字段模板和离线检查。生成器要求本页背景、拒绝覆盖已有组件目录；仅把本页背景复制到背景组件的 `assets/resource/`。若单独使用组件源码，背景图片的 `./static/resource/background.png` 路径仍须由后续包构建与宿主预览验证。
- `render_city_lifeline_review.py`、`test_city_lifeline_review.py`：城市生命线评审材料生成与离线检查。
- `render_component_review.py`、`test_component_review.py`：旧版评审材料生成与检查，保留以便追溯。
- `render_component_review_v2.py`、`test_component_review_v2.py`：生成并检查新版 14 项评审材料；拒绝覆盖已有评审图片。
- `components/epidemic-header/`、`epidemic-left-stats/`、`epidemic-right-stats/`、`epidemic-timeline/`、`epidemic-bottom-metrics/`、`epidemic-case-chart/`、`epidemic-testing-chart/`：**旧版** 7 个候选组件的源码与配置，未实现新版 14 项拆分或日期选择/Tab 交互，也未绑定接口/背景图片；它们是示例而非新版交付物。已做 TS 转译、SCSS 编译及配置/演示数据检查；**没有做 Vue/悟空组件构建与运行验证，不是可安装 ZIP**。动态列表使用合成演示事件，不含截图中的个人健康信息。地图和数字人不实现。
- `generate-panels.py`、`generate-charts.py`：仅首次生成组件源码，已有文件不会覆盖。
- `test_epidemic_header.cjs`、`test_component_suite.cjs`、`test_chart_suite.cjs`：候选组件配置、演示数据及范围检查。
- `skills/generate-wukong-page/SKILL.md`：生成 Skill 试点版，写明一个组件最多一个接口、参数仅来自外部组件或 `window.globalPara`、日期/Tab 等默认可交互、**每张页面缺独立背景时必须先索取并暂停拆分/评审材料生成**、独立背景组件及地图/数字人排除。当前只是 Skill 文档，尚未验证完整生产流程。

城市生命线候选源码尚未配置 05–16、18 的真实业务接口与响应映射；这些组件仅消费宿主注入的演示数据，不主动请求。原库 `config/lib.js` 会在构建时改写原库依赖和生成目录、缓存，因此不能直接在原库运行 `pnpm lib`。若要求产物只在本目录，须另建隔离 Vue/悟空兼容工作区进行构建，核对 CSS、JSON 异步 chunk、背景资源在宿主的 URL 及交互连线。现在的 TypeScript 转译、SCSS 编译和 JSON 解析均**不是**悟空构建或真实运行验证。

## 复现

以下命令依次运行候选组件静态测试、ZIP 探针测试和检查导出包；最后一条命令会在指定位置创建新的测试 ZIP 和报告，目标文件已存在时不会覆盖。`node` 用于读取 TS/SCSS 并验证候选源码，不会上传或安装组件；`python -I` 用隔离模式运行本地探针。

```bash
node D:/workspace/mcp-demo/test_epidemic_header.cjs
node D:/workspace/mcp-demo/test_component_suite.cjs
node D:/workspace/mcp-demo/test_chart_suite.cjs
python -I -m unittest discover -s D:/workspace/mcp-demo -p test_probe.py -v
python -I -m unittest discover -s D:/workspace/mcp-demo -p test_lifeline_components.py -v
python -I D:/workspace/mcp-demo/probe.py "C:/Users/陈鸿康/Downloads/page_4e4349be39e74b0056a407a16617870f.zip"
python -I D:/workspace/mcp-demo/probe.py "C:/Users/陈鸿康/Downloads/page_4e4349be39e74b0056a407a16617870f.zip" --output D:/workspace/mcp-demo/another-test.zip --name "另一份测试副本" --report D:/workspace/mcp-demo/another-report.json
```

探针限制：最多 500 个 ZIP 条目、总解压大小不超过 100 MiB；检查 ZIP 路径、CRC、页面与组件清单、组件版本目录、组件实例和数据引用。这是**当前样本覆盖范围内的保守校验**，不等同于平台导入器的完整语义验证。测试包沿用原始组件代码、资源和数据；不要将不可信导出包导入生产环境。

## 阶段 0：平台往返与回验

- 目标环境：`http://10.250.1.250:8042/wukong-backend/`
- 目标分组：`bbedb508-e4c3-463e-9dac-f219bd48c209`
- 用户反馈的导入页面：`http://10.250.1.250:8042/wukong/create?id=97533fe2-b525-4216-a28a-848ec9261ba3`
- 写入状态：用户已手动导入测试包；助手未调用平台导入接口。是否安装了缺失组件版本尚不清楚。

### 待回验项

1. 打开上述编辑器链接，确认页面能加载且页面名称为“阶段0导入验证副本”；如需登录，用已有浏览器会话，不在文档或命令中保存令牌。
2. 对照原页面核对 1920×1080 画布与 4 个组件实例：`BasicBar21` v0.1.16、`BasicInfo25` v0.4.32、`BasicInfo26` v0.4.18 的组件资源及数据是否正常；记录缺失资源、报错和布局差异。
3. 在**导入的副本**中选择一个组件，修改一个非数据源的可编辑字段；保存后重新打开页面，确认修改持续存在。记录修改前后值、保存反馈和截图，避免变动原页面。
4. 对比编辑器展示与原页面；确认可用的整页预览路径。当前没有证据证明无落库预览已可用。
5. 当前已生成首批候选源码；下一步需搭建**产物仍在 mcp-demo 的隔离构建链**，逐个在悟空兼容环境编译并校验组件包。再将审核通过的组件装配到页面 JSON/ZIP，用相同配置验证隔离整页预览与导入后的编辑器渲染。地图和数字人不在范围内。新的组件上传、页面导入及其他平台写入须分别确认授权。

