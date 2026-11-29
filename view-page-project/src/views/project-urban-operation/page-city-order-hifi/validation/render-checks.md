# Vue 高保真页渲染核验记录

## 基本信息
- 路由：`/view/urban-operation/city-order-hifi`（name `view-urban-operation-city-order-hifi`）
- 来源：`wukong-urban-order/v0.2/index.html`（版本一·忠实增强设计稿的实现）1:1 移植
- 核验方式：`vue-cli-service serve` + Chrome CDP，固定 1920×1080 视口截图
- 核验时间：2026-11-24

## 编译
- `DONE Compiled successfully in 45732ms` / `No issues found`
- 路由 HTTP 200，运行时 console 无 error / warning / exception

## 视觉核验（截图见 screenshots/final-1920x1080.png）
- ✅ 主标题「智慧城市运行中心（城管）」完整居中
- ✅ 顶部 5 KPI：1470 / 1200 / 92.4 / 6 / 2 及名称完整清晰（图标在左、数值标签在右）
- ✅ 左列 3 卡：案件处置分析（6 圆形指标）、案件指标分析（ECharts 折线）、案件高发分析（6 类条形榜）
- ✅ 中央：3D 城市楼宇 + 发光案件点位 + 雷达扫描圈 + 飞线，非空白
- ✅ 右列 3 卡：智能预警（告警卡）、热词分析（ECharts 环形）、综合诊断（三段文本）
- ✅ 底部 5 项导航完整，「城管秩序」高亮
- ✅ 信息饱满，无大片空白、无越界重叠、无乱码、无说明字段

## 交互核验（CDP 实测）
- ✅ Tab 切换：点击「近30天」后 `aria-pressed=true` 正确切换（案件指标/高发分析/综合诊断三组）
- ✅ 预警弹窗：点击第一条告警，弹窗标题「预警详情 · 占道经营投诉」正确，6 个字段完整
- ✅ 查看更多：点击后告警列表滚动到下一条（首条由「占道经营投诉」变为「垃圾堆放预警」）

## 技术说明
- 图表：项目内 `import * as echarts from 'echarts'`（ECharts 6.1.0），在 mounted 中按 ref 初始化
- 图表容器 6 个 canvas，全部渲染成功
- 原生 DOM 操作改为 Vue data 绑定（v-for 渲染榜单/告警/弹层，:class 控制状态，:style 绑定缩放与条形宽度）
- 缩放：整页按 1920×1080 画布等比缩放居中（translate(-50%,-50%) + scale），视口变化仍完整可见
- 未触碰任何既有页面文件与路由条目，纯新增

## 补充迭代：案件高发分析三个 Tab 分别实现（2026-11-24）
用户参照两张示例图，要求「高发类型」「高发区域」分别实现（高发来源保留原条形榜），只改 Vue 版。
- **高发类型**（示例图1）：ECharts 环形图（中心 22/案件总数、五色分段）+ 右侧 5 项分类列表（街面秩序3/14%、公共设施1个/5%、园林绿化设施9个/41%、环境卫生5个/23%、宣传广告4个/18%），带对应颜色圆点。切到该 Tab 时 `$nextTick` 懒初始化环形图（v-show 保证 DOM 常驻）。
- **高发区域**（示例图2）：区县表格，表头 区县/立案数/结案数/结案率，5 行数据（汉阳/江岸/汉口/武昌/高新区，505/460/86.51%），结案率绿色高亮。纯 DOM grid 布局。
- 核验：`Compiled successfully in 50540ms` / `No issues found`，无 console 错误；CDP 实测两个 Tab 切换后 `aria-pressed` 正确、对应视图 display:flex、内容逐项与示例图一致，整页其他部分无影响。
- 截图：`screenshots/high-type.png` / `screenshots/high-area.png`

## 补充迭代：智能预警·查看更多 → 案件列表弹窗（2026-11-24）
用户要求"查看更多"改为案件列表弹窗，按时间/区域/类型筛选。先出设计稿（浅色结构示意）给用户确认，确认三件事（设计按稿/筛选值用建议方案/只改Vue版）后实现。
- 设计：标题栏（案件列表+×）→ 搜索框（编号/描述/地址）→ 时间/区域/类型三组筛选 → 案件卡片（现场缩略图块+编号+彩色状态标签+案件小类/来源/时间+区域类型）→ 底部分页。深蓝科技风、青蓝发光边框。
- 数据：14 条模拟案件，覆盖 6 状态（待受理/处理中/处置超期/立案派遣/核查结案/作废）、5 区域、6 类型、跨 4 个时间档；每页 6 条共 3 页。
- 筛选值：时间=全部/今日/近7天/近30天；区域=全部/汉阳/江岸/汉口/武昌/高新区；类型=全部/街面秩序/市容环境/户外广告/公共设施/道路交通/垃圾处理。
- 实现：`caseModalShow` 控制独立弹层（原单条预警详情弹窗保留不变）；`filteredCases` 计算属性做四条件组合过滤；搜索/筛选变更自动回到第 1 页；分页边界按钮禁用。
- 核验：编译 `Compiled successfully in 41209ms` / `No issues found`，无 console 错误。CDP 实测全通过：打开弹窗（14条/3页/6卡）、近7天→9条、+汉阳区→2条、+街面秩序→1条、搜索"监督员"→5条、翻页→2/3页换批、关闭→隐藏。截图 `screenshots/case-modal-default.png` / `case-modal-filtered.png`。

## 补充迭代：弹层改为右侧同宽面板 + 去蒙层（2026-11-24）
- 需求：智能预警相关弹窗固定在右侧，宽度与右侧卡片一致，去掉弹窗蒙层。
- 实现：`.modal` 与 `.case-modal` 统一改为 `left:1434px; top:100px; width:466px`（对应 `#c-alert/#c-hot/#c-diag` 的固定 px 几何），案件弹层 `height:892px` 正好覆盖右栏 100~992px；遮罩 `background:none`、容器 `pointer-events:none`、面板 `pointer-events:auto`，不再有全屏遮罩和"点遮罩关闭"，关闭仍用标题栏 ×。
- 核验：CDP 固定 1920×1080 实测，案件弹层 x=1434 y=100 w=466 h=892、详情弹层 x=1434 y=100 w=466，背景色 `rgba(0,0,0,0)`；右侧之外的内容保持可见可点击，弹层内筛选/卡片/分页排版完整。截图 `screenshots/case-modal-right.png` / `screenshots/alert-modal-right.png`，核验脚本 `cdp-verify.js`。

## 补充迭代：Python 后端 + 前端接口对接（2026-11-24）
- 后端路径按用户更正为 `D:/workspace/mcp-demo/backend`（原误建 frontend 已迁移并删除）。`app.py` 使用 Flask + PyMySQL 读取 `smart_city_order`，`requirements.txt` 声明依赖；监听 `127.0.0.1:5000`。
- 接口：`/api/health`、`/api/dashboard`（KPI/处置/趋势/高发来源/高发类型/高发区域/热词/预警聚合）、`/api/cases?time=&area=&type=&keyword=&page=&pageSize=`（后端筛选分页）。MySQL 开启 `only_full_group_by`，分组查询中的色值字段用 `MAX()` 聚合。
- 前端：`vue.config.js` 新增 `/api` 代理指向 5000 端口；高保真页 `index.ts` 通过 axios 拉取 `/api/dashboard` 后再初始化图表，案件弹窗筛选/搜索/翻页均调用 `/api/cases`；接口不可用时自动回退原有静态数据。
- 核验：编译 `Compiled successfully in 45124ms`；CDP 1920×1080 实测 KPI DOM 与接口值完全一致（1544/1303/94.83/3/4），案件默认 200 条 34 页、近7天 27 条、近7天+汉阳区 6 条、关键词"监督员" 51 条均与接口一致，页面布局和右侧弹窗未受影响。截图 `screenshots/api-dashboard.png` / `screenshots/api-case-filtered.png`，脚本 `cdp-api-verify.js`。
- 复核（用户再次确认"页面对接后端取库中真实数据"）：直连 MySQL 查 `kpi_daily` 最新日 `1544/1303/94.83`、`case_record` 200 条 → `/api/dashboard` → 页面 DOM 三层数值完全一致（`KPI match: true`）；案件筛选后端实时返回 200/27/6/51 条与页面显示一致。玄奘地图、卡片、右侧同宽无蒙层弹窗均保持正常。截图 `screenshots/db-driven-dashboard.png` / `screenshots/db-driven-cases.png`，脚本 `cdp-api-verify.js`。

## 补充迭代：中央地图改用 /map 玄奘地图（2026-11-24）
- 需求：中央地图用 `/map` 的玄奘地图实现，`sceneUid=5dc686bb1e9a4cb6974794dcc46ea768`。
- 实现：删除原 ECharts 3D 城市 `initMapChart()` 及 `ref="mapChart"`，改为 `<iframe class="map-frame" :src="sceneFrameUrl">`，`sceneFrameUrl` 复用与 `/map` 相同的 `${BASE_URL}scene-preview/index.html#${encodeURIComponent(sceneUid)}`；场景 UID 写死在组件内，不依赖 URL 参数。容器仍为固定 px `left:498 top:100 width:924 height:892`。
- 核验：玄奘公钥接口 HTTP 200；CDP 实测 iframe src 含指定 UID、iframe 内 `#status` 为空且 `#map` 已渲染子节点，截图 `screenshots/xuanzang-map.png`；打开案件弹窗后仍正常显示 6 条，卡片/弹窗层级未被 iframe 破坏。脚本 `cdp-map-verify.js`。

## 补充迭代：案件经纬度 + 点击案件地图打点（2026-11-24）
- 数据：`case_record` 增加 `longitude`/`latitude` DECIMAL(10,6)（WGS84），按武汉五区中心经纬度小范围抖动生成 200 条坐标；生成脚本 `sql/generate_city_order_data.py` 已同步（全量 `city_order_init.sql` 含经纬度），增量迁移脚本 `sql/case_record_geo_migration.sql`（ALTER+UPDATE，可重复执行 UPDATE 部分）。实测 200/200 有坐标，范围 lng 114.246~114.429 / lat 30.454~30.616。
- 后端：`/api/cases` SELECT 增加 `longitude,latitude`，返回 `lng`/`lat` 浮点字段。重启后实测首案 `202205182801` → 114.250058/30.538848。
- 打点 API：`scene-preview/main.js` 暴露 `window.__showCaseOnMap(lng,lat,label,color)`（WGS84→3857、`view.animate` 平滑定位、DOM 脉冲标记 + 标签、`postrender` 时按 `getPixelFromCoordinate` 贴合坐标）与 `window.__clearCaseMarker()`；`scene-preview/index.html` 加 `.case-map-marker` 样式；重新执行 `npm run build` 生成 `public/scene-preview/scene.js`/`scene.css`。
- 前端：iframe 补 `ref="mapFrame"`；案件卡片加 `@click="locateCase(c)"` 与 `.active` 选中态（红色高亮 + 缩略图角标）；标题栏加"点击案件在地图定位"提示；关闭改用 `closeCaseModal()`，同时调 `__clearCaseMarker` 清除标记。
- 核验：CDP 1920×1080 实测：点击首案后地图中心 = 期望 3857 坐标（误差 0.0）、标记显示且标签为"202205182801 · 非机动车乱停放"、卡片高亮、关闭后标记 display:none。截图 `screenshots/case-map-marker.png`，脚本 `cdp-case-marker-verify.js`。

## 补充迭代：修复视口变矮时标题/导航被裁（2026-11-24）
- 现象：视口 1920×945（比 16:9 扁）时用户截图标题上半、导航下半被裁；根因是缩放只按 `window.innerHeight` 单点计算，且 flex 居中依赖父容器高度，嵌入预览/外层缩放时 innerHeight 或容器 clientHeight 虚高，scale 停在大值导致 1080 画布溢出被裁。
- 实现：`fit()` 改为在 `window.innerHeight / .hifi-host.clientHeight / visualViewport` 三者中取最小值算 scale（谁小用谁，保证完整落入真实可见区）；新增 `ResizeObserver` 监听 host、`visualViewport.resize` 监听、首帧 rAF + nextTick + 数据加载后多时机重算。布局改为 `.screen` 绝对定位 + `transform-origin:top left`，`screenStyle` 用可见尺寸算 `translate(left,top) scale()` 居中，不再依赖 flex 对虚高容器的居中。
- 核验：CDP 实测 1920×945 → scale 0.875、`screenRect=[120,0,1680,945]`、hdTop 0 / navBottom 933（完整落入视口）；边界：把 host clientHeight 伪装成 1080（模拟虚高）仍 scale 0.875、rect 不变，验证取最小生效；1080×550 小视口整屏等比缩小、标题与导航完整无裁切。脚本 `cdp-fit-resize.js` / `cdp-fit-edge.js` / `cdp-fit-probe.js`，截图 `fit-probe-1080x550.png` / `fit-probe-1920x1080.png` / `fit-edge-host1080.png`。

## 补充迭代：案件指标分析三档 Tab（2026-11-24）
- 需求：【当天】【近7天】【近30天】从只切换高亮改为真正切换数据。
- 后端：`/api/dashboard` 增加 `trends`，基于 `case_trend` 最新日期往前取 1/7/30 天；当天按 5 个时段出数，近 7/30 天按日汇总受理/立案/结案；每档附带 `total`（期间受理总量）与 `deltaText`/`up`（日均环比上一等长周期，历史不足时显示"— 暂无对比"）。`trend` 保持为当天数据，兼容旧调用。
- 前端：`trendData` 改为按 `indicatorTab` 取值的 getter，上方总数/摘要随档位联动；折线图提取 `lineChartOption()`，切换时 `setOption(option, true)` 整体替换，Y 轴按当前峰值自适应（近30天 0~900），日期点 >10 个时 X 轴标签每隔数日显示、点缩小；上升态摘要用红色 `.up`，下降/无对比沿用绿色 `.dn`；接口不可用时用三档静态回退数据。
- 核验：CDP 1920×1080 逐档点击，实测 `aria-pressed`、图表 xAxis/三条 series、Y 轴上限、KPI 总数与摘要均与 `/api/dashboard.trends` 完全一致（当天 502 / 5 点、近7天 3345 / 7 点、近30天 14531 / 30 点），全部 PASS。截图 `screenshots/indicator-today.png` / `indicator-7d.png` / `indicator-30d.png`，脚本 `cdp-indicator-tabs.js`。
