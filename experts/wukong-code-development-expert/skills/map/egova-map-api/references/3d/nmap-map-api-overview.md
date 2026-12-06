# NMap Map API Overview

> 本文档由 NMap API 资料迁移生成，当前作为 egova-map-api Skill 的三维概览 reference 使用。
> 覆盖范围：`lib/NMap/src/index.ts` 中当前 `NMap` 公开成员。

## 使用建议

- 先按需求定位 API 分类，再进入详细接口文档查看参数树。
- 共享类型优先查阅 `nmap-map-api-common-types.md`。
- 真实调用入口优先查阅 `nmap-map-api-examples.md`。

## 分类总览

| 分类 | 数量 | 典型接口 |
| --- | ---: | --- |
| 初始化与场景控制 | 4 | `constructor`、`scenes`、`utils`、`isReady` |
| 图层与状态访问 | 14 | `getScene`、`getAllScene`、`getToolBar`、`getState`、`getLayer` |
| 基础绘制对象 | 22 | `simplePlane`、`marker`、`modelMarker`、`boxAnnotation`、`region` |
| 三维模型与瓦片 | 14 | `model`、`tileset`、`i3s`、`s3m`、`focusTilesetByGroup` |
| 交互绘制与事件 | 7 | `eventType`、`drawRegion`、`drawLine`、`drawPoint`、`drawCircle` |
| 相机与视角控制 | 13 | `flyTo`、`lookAt`、`zoomToExtent`、`getTopDownViewExtent`、`switchSkyBox` |
| 分析、特效与工具 | 25 | `classifiedField`、`excavationAnalysis`、`lightingSimulation`、`crossSectionalAnalysis`、`longitudinalSectionalAnalysis` |
| 清理、释放与运行时控制 | 8 | `setPerformanceProfile`、`getPerformanceProfile`、`getPerformanceSettings`、`removeLayers`、`removeGroups` |
| 调试与内部辅助 | 43 | `apiTest`、`addScene`、`removeScene`、`dualScreenLinkage`、`sceneExecutor` |

## 成员清单

### 初始化与场景控制

- `constructor`：创建 `NMap` 实例并初始化一个或多个场景。
- `scenes`：获取当前实例管理的全部场景对象数组。
- `utils`：获取工具集合，目前主要暴露北斗相关工具。
- `isReady`：等待场景和底层引擎初始化完成。

### 图层与状态访问

- `getScene`：按 `sceneID` 获取单个场景实例。
- `getAllScene`：获取当前实例下的全部场景。
- `getToolBar`：获取指定场景的工具栏对象。
- `getState`：获取指定场景的运行状态对象。
- `getLayer`：按图层名获取单个图层 handle。
- `getAllLayers`：获取指定场景下的全部图层。
- `getAllBuiltinLayers`：获取指定场景下的内置图层。
- `getLayersByGroupName`：按分组名批量获取图层。
- `showLayer`：直接按图层名显示图层。
- `hideLayer`：直接按图层名隐藏图层。
- `getGeoAnchorLayer`：获取 GeoAnchor 图层对象。
- `zoomToLayer`：定位到指定图层的可视范围。
- `hide`：按 `showHideOptions` 批量隐藏图层。
- `show`：按 `showHideOptions` 批量显示图层。

### 基础绘制对象

- `simplePlane`：绘制简单平面对象。
- `marker`：绘制点标记、图标、文字和脚线。
- `modelMarker`：绘制模型化点标记。
- `boxAnnotation`：绘制带标注的盒体/框体对象。
- `region`：绘制面、区域、挤出面等区域对象。
- `circle`：绘制圆形区域对象。
- `dome`：绘制穹顶类对象。
- `terrain`：加载或切换地形。
- `instanceBox`：批量绘制实例化盒体。
- `beiDouGrid`：绘制北斗网格对象。
- `wall`：绘制墙体或围栏对象。
- `line`：绘制线、折线、流光线等对象。
- `trace`：绘制轨迹对象。
- `migrationPath`：绘制迁徙路径/流向路径。
- `heatmap`：绘制热力图。
- `laserBeam`：绘制激光束对象。
- `gridGround`：绘制地面网格。
- `ellipsoidGround`：绘制椭球地面或遮罩区域。
- `water`：绘制水面。
- `greenSpace`：绘制绿地。
- `bar3D`：绘制 3D 柱状体。
- `histogram`：绘制柱状统计图。

### 三维模型与瓦片

- `model`：加载普通模型对象。
- `tileset`：加载 3D Tiles / BIM / 管线等瓦片数据。
- `i3s`：加载 I3S 数据。
- `s3m`：加载 S3M 数据。
- `focusTilesetByGroup`：按分组聚焦 tileset 内对象。
- `flowAnalysisToggle`：切换流向分析相关可视化状态。
- `getBimTree`：获取 BIM tileset 的运行时目录树，适合第三方目录树 UI 接线。
- `getBimNodeFeatureIds`：按 BIM 目录树节点获取该节点覆盖的构件 ID 列表。
- `setBimNodeVisible`：按 `nodeId` 控制 BIM 目录树节点显隐。
- `blurTilesetByGroup`：按分组虚化或弱化 tileset 对象。
- `wms`：加载 WMS 服务图层。
- `wmts`：加载 WMTS 服务图层。
- `templateMap`：加载模板地图。
- `sti`：加载 STI 数据源。

### 交互绘制与事件

- `eventType`：获取可注册的事件枚举，便于与 handle 事件接口配合使用。
- `drawRegion`：启动交互式面绘制。
- `drawLine`：启动交互式线绘制。
- `drawPoint`：启动交互式点绘制。
- `drawCircle`：启动交互式圆绘制。
- `drawRectangle`：启动交互式矩形绘制。
- `globeEvent`：监听地球表面的点击、拾取与坐标返回。

### 相机与视角控制

- `flyTo`：让相机飞行到指定位置或范围。
- `lookAt`：让相机朝向指定目标观察。
- `zoomToExtent`：定位到给定包围范围。
- `getTopDownViewExtent`：获取当前俯视视角下的地图范围。
- `switchSkyBox`：切换天空盒配置。
- `getCameraDetail`：获取当前相机参数与位置详情。
- `lockOn`：锁定跟踪目标或目标效果。
- `surfaceTranslucency`：获取或设置地表透明度。
- `switchAutoTranslucency`：切换自动地透逻辑。
- `setView`：直接设置当前视角。
- `setCameraLimit`：设置相机活动约束。
- `setCameraFrustum`：设置相机视锥参数。
- `executeFlightRoute`：执行预设飞行路线。

### 分析、特效与工具

- `classifiedField`：绘制固定高度分类色块标量场。
- `excavationAnalysis`：执行开挖分析。
- `lightingSimulation`：执行局部灯光模拟覆盖。
- `crossSectionalAnalysis`：执行横截面分析。
- `longitudinalSectionalAnalysis`：执行纵断面分析。
- `detection`：执行探测/侦测类可视化。
- `globeImageryFocus`：聚焦底图影像区域或范围。
- `effect`：启用后处理或空间特效。
- `sceneTransition`：执行场景过渡特效。
- `geoAnchor`：创建地理锚点图层。
- `focus`：聚焦指定要素。
- `blur`：取消聚焦或失焦当前要素。
- `screenshot`：截取当前场景画面。
- `visibilityAnalysis`：执行通视分析。
- `measureDistance`：启动测距工具。
- `measureArea`：启动测面工具。
- `measureHeight`：启动测高工具。
- `splitView`：创建分屏/卷帘视图。
- `particle`：绘制粒子效果。
- `ringScan`：绘制环扫效果。
- `collisionAnalysis`：执行碰撞分析。
- `viewshedAnalysis`：执行可视域分析。
- `viewFrustum`：绘制或分析视锥体。
- `vectorVideoProjection`：执行矢量视频投影。
- `windField`：绘制风场。

### 清理、释放与运行时控制

- `setPerformanceProfile`：切换性能档位，例如 `high`、`medium`、`low`。
- `getPerformanceProfile`：读取当前性能档位与自动检测结果。
- `getPerformanceSettings`：读取当前场景的完整性能参数。
- `removeLayers`：按图层名批量移除图层。
- `removeGroups`：按分组批量移除图层。
- `removeAllLayers`：移除指定场景下的全部图层。
- `release`：释放指定场景资源。
- `releaseAll`：释放当前实例管理的全部场景和全局事件。

### 调试与内部辅助

- `apiTest`：用于内部或调试场景的测试入口。
- `addScene`：调用 `NMap.addScene()` 完成对应能力。
- `removeScene`：调用 `NMap.removeScene()` 完成对应能力。
- `dualScreenLinkage`：调用 `NMap.dualScreenLinkage()` 完成对应能力。
- `sceneExecutor`：统一把公开方法分发到具体 `NScene` 上的内部帮助方法。
- `setSceneSettings`：调用 `NMap.setSceneSettings()` 完成对应能力。
- `setSceneLightEffects`：调用 `NMap.setSceneLightEffects()` 完成对应能力。
- `getSceneTime`：调用 `NMap.getSceneTime()` 完成对应能力。
- `setSceneTime`：调用 `NMap.setSceneTime()` 完成对应能力。
- `weather`：调用 `NMap.weather()` 完成对应能力。
- `htmlMarker`：调用 `NMap.htmlMarker()` 完成对应能力。
- `terrainExaggeration`：调用 `NMap.terrainExaggeration()` 完成对应能力。
- `excavationPipeHighlight`：调用 `NMap.excavationPipeHighlight()` 完成对应能力。
- `tilesetMaskHighlight`：调用 `NMap.tilesetMaskHighlight()` 完成对应能力。
- `heightControlAnalysis`：调用 `NMap.heightControlAnalysis()` 完成对应能力。
- `heightProfileAnalysis`：调用 `NMap.heightProfileAnalysis()` 完成对应能力。
- `fillAnalysis`：调用 `NMap.fillAnalysis()` 完成对应能力。
- `floodAnalysis`：调用 `NMap.floodAnalysis()` 完成对应能力。
- `aspectAnalysis`：调用 `NMap.aspectAnalysis()` 完成对应能力。
- `slopeAnalysis`：调用 `NMap.slopeAnalysis()` 完成对应能力。
- `windowDaylightingAnalysis`：调用 `NMap.windowDaylightingAnalysis()` 完成对应能力。
- `siteDaylightingAnalysis`：调用 `NMap.siteDaylightingAnalysis()` 完成对应能力。
- `pipeSegment`：调用 `NMap.pipeSegment()` 完成对应能力。
- `cimPackage`：调用 `NMap.cimPackage()` 完成对应能力。
- `cimSemanticData`：调用 `NMap.cimSemanticData()` 完成对应能力。
- `updateBuildingCoverageOverlay`：调用 `NMap.updateBuildingCoverageOverlay()` 完成对应能力。
- `clearBuildingCoverageOverlay`：调用 `NMap.clearBuildingCoverageOverlay()` 完成对应能力。
- `expandBimFloors`：调用 `NMap.expandBimFloors()` 完成对应能力。
- `restoreBimFloors`：调用 `NMap.restoreBimFloors()` 完成对应能力。
- `bindIndoorRouteSource`：调用 `NMap.bindIndoorRouteSource()` 完成对应能力。
- `findIndoorRoute`：调用 `NMap.findIndoorRoute()` 完成对应能力。
- `getIndoorRouteFlightData`：调用 `NMap.getIndoorRouteFlightData()` 完成对应能力。
- `setIndoorRouteFlowEnabled`：调用 `NMap.setIndoorRouteFlowEnabled()` 完成对应能力。
- `clearIndoorRouteRender`：调用 `NMap.clearIndoorRouteRender()` 完成对应能力。
- `updateIndoorRouteConstraints`：调用 `NMap.updateIndoorRouteConstraints()` 完成对应能力。
- `boxZoom`：调用 `NMap.boxZoom()` 完成对应能力。
- `unlockCamera`：调用 `NMap.unlockCamera()` 完成对应能力。
- `captureAtPosition`：调用 `NMap.captureAtPosition()` 完成对应能力。
- `viewCorridorAnalysis`：调用 `NMap.viewCorridorAnalysis()` 完成对应能力。
- `firstPersonView`：调用 `NMap.firstPersonView()` 完成对应能力。
- `fixedPointOrbit`：调用 `NMap.fixedPointOrbit()` 完成对应能力。
- `createBimClipping`：调用 `NMap.createBimClipping()` 完成对应能力。
- `measureAngle`：调用 `NMap.measureAngle()` 完成对应能力。
