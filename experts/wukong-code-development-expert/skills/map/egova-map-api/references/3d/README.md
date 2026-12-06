# 三维地图 references 索引

## 适用范围

本目录用于承接项目内三维地图（NMap / globev25）接口查询资料。

覆盖范围包括 NMap 公开 API、共享类型、参数树、示例索引、`SceneConfig` 相机配置，以及室内寻路、BIM 模型树、双屏联动、第一视角漫游、可视域分析等专题接口。

## 查询顺序

1. 先确认当前问题是否属于三维 / NMap
2. 判断诉求是“接口说明”还是“代码示例”
3. 根据诉求读取对应 reference
4. 按接口参数和示例要求组织回答

## 当前内容

- `nmap-map-api-overview.md`
- `nmap-map-api-common-types.md`
- `nmap-map-api-reference.md`
- `nmap-map-api-examples.md`
- `nmap-map-scene-config-camera.md`

## 选用规则

- 接口选型：先看 `nmap-map-api-overview.md`。
- 具体方法参数和返回值：看 `nmap-map-api-reference.md`。
- 共享对象、枚举、嵌套类型：看 `nmap-map-api-common-types.md`。
- 示例入口、真实调用组合、专题示例：看 `nmap-map-api-examples.md`。
- 初始化相机、近地模式、滚轮手感：看 `nmap-map-scene-config-camera.md`。

## 重点专题

- 室内寻路：`bindIndoorRouteSource`、`findIndoorRoute`、`updateIndoorRouteConstraints`、`getIndoorRouteFlightData`、`setIndoorRouteFlowEnabled`。
- BIM 树：`getBimTree`、`getBimNodeFeatureIds`，注意 `classifyMode: 'space' | 'profession'` 的层级路径差异。
- 双屏联动：`addScene`、`removeScene`、`dualScreenLinkage`。
- 第一视角：`firstPersonView`，重点关注运行时参数和 `mouseLook` 交互语义。
- 可视域：`viewshedAnalysis`，按交互绘制、坐标直传、更新和清理四类入口回答。

## 注意

- 本目录只用于接口查询和示例代码问题。
- reference 中出现的 `lib/NMap`、`docs/mapApi`、`example/src/apiTest` 是相对资料线索，不是本机绝对路径。
