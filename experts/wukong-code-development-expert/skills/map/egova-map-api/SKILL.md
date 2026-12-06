---
name: egova-map-api
description: 当用户需要查询 Egova 二维、NMap 三维、晶石 EU3DSDK 或玄藏后端 HTTP 服务 API，判断接口选型，确认初始化、请求方法、鉴权、参数、返回值、回调与适用范围，或生成最小调用示例时使用；覆盖玄藏要素查询、聚合统计、场景图层、区划、WMS、POI 和管网分析，不处理业务页面开发、需求拆解、性能安全审查或项目初始化。
---

# Egova Map API

## 用途 / Purpose

为 Egova 地图能力提供 API 查询入口：判断应使用哪个地图接口，说明参数、返回值、适用场景，并给出最小可用示例代码。

本 skill 只处理 API 层问题。不要用于业务页面开发、需求方案设计、代码审核、项目初始化、环境安装或非地图接口问题。

## 适用场景 / Use Cases

适用：

- 用户提到二维、2D、GIS、eUrbanGIS、eMap、mapv26、玄藏地图或 egovamapv22。
- 用户提到三维、3D、NMap、globev25、BIM、室内寻路、可视域、相机、飞行定位或三维图层。
- 用户提到晶石、EU3DSDK、Unity 三维运行时、EU3DServerURL 或 callMap。
- 用户提到玄藏后端、业务侧服务接口、xuanzang-api、HTTP 请求、execquerytask、getclusters、场景用途配置、区划统计或管网连通/爆管追踪接口。
- 用户询问地图接口选型、参数、返回值、回调、适用范围、限制或示例代码。

不适用：

- 业务需求拆解、页面实现、项目初始化、安装部署。
- 性能、安全、代码审查或非地图 API 问题。
- reference 中没有依据的新增地图能力补写。

## 输入 / Inputs

必须输入：

- 用户的地图 API 问题。

可选输入：

- 地图维度：二维 / 三维。
- 引擎或组件：mapv26、GIS、eUrbanGIS、eMap、egovamapv22、NMap、globev25、晶石、EU3DSDK。
- API 名、能力名、组件名、现有代码片段；端类型只用于 `mapv22` 或玄藏旧接口差异判断。
- 后端问题可补充部署版本、服务基址及 context path、鉴权方式、sceneUid、物理图层号、坐标系和已有请求/脱敏响应；仅询问当前接口必要项，禁止将实际令牌写入技能或示例。

信息不足时，先根据关键词、API 名、目录名或组件名判断；仍无法判断时再询问用户。

## 执行流程 / Workflow

1. 先区分前端地图 SDK 与玄藏后端 HTTP 服务 API。后端问题直接读取 `references/backend/xuanzang/README.md` 和目标能力资料，不要求地图实例，不按二维/三维硬分；前端问题再判断二维或三维。
2. 二维问题继续判断是地图引擎（GIS / eUrbanGIS / eMap / mapv26）还是玄藏地图（egovamapv22）。
3. 对 `mapv26` 标准接口问题，优先读取 `references/2d/engine/mapv26/` 下对应文件；`mapv26` 不分 PC 和移动端，统一使用同一套标准接口。
4. 对 `mapv22` 二维能力问题，按能力读取 `references/2d/engine/mapv22/` 或 `references/2d/xuanzang/` 下对应文件。涉及玄藏 SDK 初始化、`egovamapv22` 包版本、公钥或默认样式时，先读 `references/2d/xuanzang/sdk-map-init.md`；生成接入示例前先检查项目实际依赖、公钥、默认样式与字号配置；已有配置直接复用，仅补缺口，公钥已存在时不再请求，不默认追加样式或覆盖全局字号。说明版本与服务兼容关系及必要的初始化顺序。 生成 `egovamapv22@1.1.7` 接入代码时，先复用宿主的 `window.commonSetting`；缺失则在地图包加载前执行 `window.commonSetting ??= {}`，并独立满足安全公钥要求，具体顺序见该 reference。
5. 对晶石 / EU3DSDK / Unity 三维运行时 / EU3DServerURL / callMap 问题，先读取 `references/jingshi/README.md`，再按能力查对应资料；涉及代码生成时补读 `references/jingshi/invocation-examples.md`。不得套用 NMap 的对象结构或调用方式。
6. 对明确属于 NMap 的三维问题，读取 `references/3d/` 下的概览、类型、参数树或示例索引。只有“三维、BIM、相机”等通用词或单独的 EMap/eMap 时，不凭名称大小写推定引擎；上下文不足则先询问。
7. 回答时明确接口名、关键参数、实际返回值或回调形态、适用限制，并给出贴近用户场景的最小示例代码。区分源码静态核验与运行时验证。

### 二维入口

进入二维分支的常见信号：

- 用户提到二维、2D、GIS、eUrbanGIS、eMap、mapv26。
- 用户提到玄藏、egovamapv22、`layerHandle`、`map.trigger`。
- 问题涉及打点、画线、画面、图层查询、热力图、轨迹、取点、InfoWindow 等二维能力。

常用 reference：

| 能力 | 地图引擎 | 玄藏地图 |
| --- | --- | --- |
| mapv26 标准接口 | `references/2d/engine/mapv26/README.md` | 不适用 |
| 打点 | `references/2d/engine/mapv22/marker.md` | `references/2d/xuanzang/marker.md` |
| 分级聚类点 | `references/2d/engine/mapv22/level-cluster.md` | 不适用 |
| 画线 | `references/2d/engine/mapv22/polyline.md` | `references/2d/xuanzang/polyline.md` |
| 画面 | `references/2d/engine/mapv22/polygon.md` | `references/2d/xuanzang/polygon.md` |
| 图层查询 | `references/2d/engine/mapv22/query-feature.md` | 不适用 |
| Turf 空间分析 | `references/2d/engine/mapv22/turf-analysis.md` | 不适用 |
| 按 ID 查询并绘制 | `references/2d/engine/mapv22/locate-by-ids.md` | 不适用 |
| 矢量瓦片 | `references/2d/engine/mapv22/vt-layer.md` | 不适用 |
| WMS 图层 | `references/2d/engine/mapv22/wms-layer.md` | 不适用 |
| 轨迹 | `references/2d/engine/mapv22/trace.md` | `references/2d/xuanzang/trace.md` |
| 视角控制 / 图层清除 | `references/2d/engine/mapv22/map-control.md` | 不适用 |
| 取点 / 逆地理 | `references/2d/engine/mapv22/pick-point.md` | `references/2d/xuanzang/pick-point.md` |
| 热力图 | `references/2d/engine/mapv22/heatmap.md` | `references/2d/xuanzang/heatmap.md` |
| 手绘 | `references/2d/engine/mapv22/draw.md` | `references/2d/xuanzang/draw.md` |
| InfoWindow | `references/2d/engine/mapv22/infowindow.md` | 不适用 |
| 玄藏 SDK 初始化 / 包版本 / 公钥 / 默认样式 | 不适用 | `references/2d/xuanzang/sdk-map-init.md` |
| 玄藏组件 | 不适用 | `references/2d/xuanzang/components.md` |

### mapv26 标准接口

当用户询问标准接口方法、参数、返回值、示例、底图切换、图形绘制、分析能力、UI 能力或视图控制时，读取：

- `references/2d/engine/mapv26/analysis-api.md`
- `references/2d/engine/mapv26/graphics-api.md`
- `references/2d/engine/mapv26/layer-api.md`
- `references/2d/engine/mapv26/ui-api.md`
- `references/2d/engine/mapv26/view-api.md`
- `references/2d/engine/mapv26/common-types.md`

标准接口范围只覆盖 `analysis-api`、`graphics-api`、`layer-api`、`ui-api`、`view-api` 及其公共类型；不要把兼容接口混入标准接口回答。

`mapv26` 标准接口不按 PC / mobile 拆分。即使用户提到移动端或 PC 端，只要问题已明确属于 `mapv26`，仍按同一套标准接口回答，不要再路由到 `mapv22` 的端差异文档。

### 三维入口

进入三维分支的常见信号：

- 用户提到三维、3D、NMap、globev25。
- 用户询问三维图层、模型、地形、相机、飞行定位、视域、天气、BIM、剖切、事件等能力。
- 用户询问多场景 / 双屏联动、室内寻路、BIM 模型树、BIM 节点构件 ID、第一视角漫游、可视域更新或清理等 NMap 能力。

按需要读取：

- 概览：`references/3d/nmap-map-api-overview.md`
- 公共类型：`references/3d/nmap-map-api-common-types.md`
- 参数树：`references/3d/nmap-map-api-reference.md`
- 示例索引：`references/3d/nmap-map-api-examples.md`
- SceneConfig / 相机：`references/3d/nmap-map-scene-config-camera.md`

三维查询优先按问题类型选 reference：

- 查“该用哪个接口”：先读概览。
- 查具体方法参数、返回值、嵌套 options：读参数树；共享类型再读公共类型。
- 查实际调用示例、示例入口或常见调用组合：读示例索引。
- 查 `SceneConfig`、`engineConfig.cameraConfig`、近地浏览或相机手感：读 SceneConfig / 相机文档。
- 查室内寻路时重点关注 `bindIndoorRouteSource`、`findIndoorRoute`、`updateIndoorRouteConstraints`、`getIndoorRouteFlightData`、`setIndoorRouteFlowEnabled`。
- 查 BIM 树时重点关注 `getBimTree.classifyMode`、`getBimNodeFeatureIds`、空间树 / 专业树路径差异。
- 查可视域时按交互绘制、坐标直传、`update`、`clear` 四类入口回答。

### 晶石接口调用入口

优先按 `references/jingshi/README.md` 的索引渐进读取：

| 问题 | 参考资料 |
| --- | --- |
| 接入、初始化完成、释放实例 | `references/jingshi/init-lifecycle.md` |
| callMap 参数、Promise 返回、回调和数据类型 | `references/jingshi/common-types.md` |
| 飞行定位、相机、图层显隐 | `references/jingshi/view-layer.md` |
| 点线面、业务点、热力、轨迹、动态注记 | `references/jingshi/render-layers.md` |
| 模型、BIM、构件操作 | `references/jingshi/model-bim.md` |
| 量算、管线和空间分析 | `references/jingshi/analysis-tools.md` |
| 天气、告警、扫描、灯光、视频 | `references/jingshi/effects-environment.md` |
| 事件、信息窗、工具箱 | `references/jingshi/events-ui.md` |
| 旧封装、大小写差异、空实现 | `references/jingshi/business-compat.md` |
| 最小调用与常见组合 | `references/jingshi/invocation-examples.md` |

生成晶石调用代码时遵守以下规则：

1. 先确认构建产物入口与初始化回调；实例同步返回不代表初始化完成。
2. 区分 `Point(options)` 的业务数组和 `Points(...)` 的 GeoJSON，不将大小写相似的方法视为别名。
3. 按源码保留位置参数和回调占位。优先调用已核验的 SDK 包装方法；仅在已确认命令名和参数序列时直接使用 `callMap`。
4. 区分命令应答和业务完成回调；`callMap` 成功解包为 `data.data`，不能统一读取 `result.code`，也不能对所有方法使用 await 等待效果完成。
5. 不把 JS 函数直接传入原始命令，不编造 any 的内部字段，不将空实现描述为可用功能。
6. SDK 来源、版本和限制见晶石索引。目标运行时版本、资源地址、坐标参考或业务字段不明确时先询问，不用示例占位值冒充实际配置。

### 玄藏后端 HTTP 服务 API 入口

优先读取 `references/backend/xuanzang/README.md` 的接口矩阵（原有 17 项及补充接口），再按问题读取：

| 问题 | 参考资料 |
| --- | --- |
| 服务基址、鉴权、请求绑定和返回约定 | `references/backend/xuanzang/request-auth.md` |
| 要素查询、过滤条件、聚合、多图层查询 | `references/backend/xuanzang/filters-query.md` |
| 场景配置、用途映射、专题和图层列表 | `references/backend/xuanzang/scene-layer.md` |
| 区划、上级区划与分组统计 | `references/backend/xuanzang/region-stat.md` |
| 管网连通、爆管追踪和拓扑前提 | `references/backend/xuanzang/network-analysis.md` |
| WMS 图片、坐标索引、逆向 POI | `references/backend/xuanzang/map-poi.md` |
| 范围内线要素、裁剪几何与逐要素长度 getintersectlength | `references/backend/xuanzang/intersect-length.md` |
| HTTP 请求示例（原有 17 项及补充接口） | `references/backend/xuanzang/invocation-examples.md` |
| 原文与源码差异、待验证边界 | `references/backend/xuanzang/doc-code-differences.md` |

1. 请求方式与参数位置按当前源码说明生成；文档与源码冲突时说明版本和差异，不照抄旧 POST 示例。
2. 区分 GET query、POST query/form、POST JSON 对象/数组；`getclusters` 顶层为数组，专题树接口不是 JSON body。
3. `whereStr/filter` 按目标接口规则序列化条件，不接受任意 SQL；区分 geometryObj 对象和 geom/geometry 字符串。getintersectlength 的 geometry 为 GeoJSON / ArcGIS JSON 字符串，不能直接传对象或 WKT；其 filter 具体结构未在补充来源中给出，示例省略，不套用其他接口格式。
4. 区分物理图层号、usage、sceneUid、sceneId 与拓扑节点号；不推测坐标系、字段名、部署配置或凭据。
5. 不把 `/free` 当作绕过鉴权的替代地址，不把所有响应假定为相同 JSON 包络，不将 HTTP 200 等同业务成功。
6. 默认只解释接口和生成占位请求，不直接调用服务、不执行建库/拓扑修改 SQL。实际调用或写操作须另行确认目标、权限和影响范围；管网分析结果不替代现场应急决策。

## 输出 / Outputs

成功回答应包含：

- 结论：推荐使用哪个 API，或说明 reference 中没有直接对应接口。
- 关键参数、返回值或回调形态。
- 必要限制和适用边界。
- 最小可用示例代码。
- 信息不足时的缺口，以及下一步应查的 reference 文件或需要用户补充的上下文。

失败或无法判断时，说明原因，不编造接口事实。

## 限制与注意事项 / Constraints and Notes

- 不做业务需求拆解、页面实现、性能安全审查、项目初始化或环境安装。
- 不引用本机绝对路径、个人目录或环境路径。
- 不把兼容接口混入 `mapv26` 标准接口回答。
- 不把 `mapv22` 或玄藏旧接口的 PC / mobile 差异套用到 `mapv26` 标准接口。
- 示例只能使用 reference 中能确认的信息；没有依据时说明缺口。
- reference 中出现的 `lib/NMap`、`docs/mapApi`、`example/src/apiTest` 是资料线索，不是本机绝对路径。

## 示例 / Examples

用户问：“mapv26 怎么切换影像图？”

执行：

1. 判断为二维 `mapv26` 标准接口问题。
2. 读取 `references/2d/engine/mapv26/layer-api.md`。
3. 优先回答 `switchGisMapType`，并给出最小调用示例。

预期输出要点：

- 推荐接口：`switchGisMapType`。
- 说明可用于切换地形图 / 影像图。
- 给出最小代码片段；如用户未提供地图实例变量名，使用占位变量并提示替换。
