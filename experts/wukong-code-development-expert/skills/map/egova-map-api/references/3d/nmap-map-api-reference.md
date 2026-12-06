# NMap Map API Reference

> 本文档由生成脚本自动整理，并在必要处补充方法用途说明。

## 阅读方式

- 先看“用途”和“最小签名”，确认是不是你要找的方法。
- 再看“参数展开”，从顶层对象一路展开到字段级。
- 如果字段来自共享类型，可回看 `nmap-map-api-common-types.md`。

## 初始化与场景控制

### constructor

- 用途：创建 `NMap` 实例并初始化一个或多个场景。
- 签名：`new NMap(initOptions: SceneConfig | Array<SceneConfig>)`
- 返回：`NMap`
- 源码入口：`lib/NMap/src/index.ts:231`

示例入口：

- `example/src/apiTest/release.ts:20`

参数展开：

- `initOptions`: `SceneConfig | Array<SceneConfig>` - 该字段的具体语义需要结合接口场景理解。

### scenes

- 用途：获取当前实例管理的全部场景对象数组。
- 签名：`get scenes(): Array<NScene>`
- 返回：`Array<NScene>`
- 源码入口：`lib/NMap/src/index.ts:290`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该成员为 getter，没有直接入参。

### utils

- 用途：获取工具集合，目前主要暴露北斗相关工具。
- 签名：`get utils(): { beiDou: typeof BeiDou; }`
- 返回：`{ beiDou: typeof BeiDou; }`
- 源码入口：`lib/NMap/src/index.ts:297`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该成员为 getter，没有直接入参。

### isReady

- 用途：等待场景和底层引擎初始化完成。
- 签名：`isReady(): Promise<boolean>`
- 返回：`Promise<boolean>`
- 源码入口：`lib/NMap/src/index.ts:310`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该方法没有直接入参。

## 图层与状态访问

### getScene

- 用途：按 `sceneID` 获取单个场景实例。
- 签名：`getScene(sceneID: string | undefined): NScene | undefined`
- 返回：`NScene | undefined`
- 源码入口：`lib/NMap/src/index.ts:324`

示例入口：

- `ensureSubSceneReady` — `example/src/apiTest/dualScreenLinkage.ts:77`
- `refreshMainSceneLayout` — `example/src/apiTest/dualScreenLinkage.ts:93`
- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:106`
- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:107`
- `dualScreenLinkage_removeSubScene` — `example/src/apiTest/dualScreenLinkage.ts:121`
- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:132`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:173`
- `dualScreenLinkage_subSceneMarker` — `example/src/apiTest/dualScreenLinkage.ts:210`
- `effect_skyline_getResult_preserveScene` — `example/src/apiTest/effect.ts:267`
- `bimRayPickDebug` — `example/src/apiTest/measureDistance.ts:73`

参数展开：

- `sceneID`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getAllScene

- 用途：获取当前实例下的全部场景。
- 签名：`getAllScene(): NScene[]`
- 返回：`NScene[]`
- 源码入口：`lib/NMap/src/index.ts:327`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该方法没有直接入参。

### getToolBar

- 用途：获取指定场景的工具栏对象。
- 签名：`getToolBar(sceneID?: string | undefined): Promise<{ [k: string]: AnyType } | undefined>`
- 返回：`Promise<{ [k: string]: AnyType } | undefined>`
- 源码入口：`lib/NMap/src/index.ts:330`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getState

- 用途：获取指定场景的运行状态对象。
- 签名：`getState(sceneID?: string | undefined): { [k: string]: AnyType } | undefined`
- 返回：`{ [k: string]: AnyType } | undefined`
- 源码入口：`lib/NMap/src/index.ts:334`

示例入口：

- `getHandleState` — `example/src/apiTest/bimClipping.ts:46`
- `bimClipping_createAutoDestroy` — `example/src/apiTest/bimClipping.ts:157`
- `bimClipping_create` — `example/src/apiTest/bimClipping.ts:194`
- `bimClipping_setAxisPosition` — `example/src/apiTest/bimClipping.ts:200`
- `bimClipping_setAxisSize` — `example/src/apiTest/bimClipping.ts:212`
- `bimClipping_setTileset` — `example/src/apiTest/bimClipping.ts:226`
- `bimClipping_replaceHandle` — `example/src/apiTest/bimClipping.ts:267`
- `getActiveHandle` — `example/src/apiTest/bimClipping.ts:54`
- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:139`
- `dualScreenLinkage_enablePointerSync` — `example/src/apiTest/dualScreenLinkage.ts:157`
- `dualScreenLinkage_disablePointerSync` — `example/src/apiTest/dualScreenLinkage.ts:167`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:184`

参数展开：

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getLayer

- 用途：按图层名获取单个图层 handle。
- 签名：`getLayer(layerName: string, sceneID?: string | undefined): Promise<Layer | undefined>`
- 返回：`Promise<Layer | undefined>`
- 源码入口：`lib/NMap/src/index.ts:338`

示例入口：

- `bar3D_show` — `example/src/apiTest/bar3D.ts:151`
- `bar3D_hide` — `example/src/apiTest/bar3D.ts:157`
- `ensureBimTileset` — `example/src/apiTest/bimClipping.ts:84`
- `ensureBimTileset` — `example/src/apiTest/bimClipping.ts:109`
- `ensureSwitchingTilesets` — `example/src/apiTest/bimClipping.ts:115`
- `ensureSwitchingTilesets` — `example/src/apiTest/bimClipping.ts:116`
- `createDemoHandle` — `example/src/apiTest/bimClipping.ts:125`
- `ensurePipeHighlightLayer` — `example/src/apiTest/excavationAnalysis.ts:310`
- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:414`
- `tilesetMaskHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:442`
- `flightRoute` — `example/src/apiTest/flightRoute.ts:51`
- `flightRoute_stop` — `example/src/apiTest/flightRoute.ts:59`
- `flightRoute_pause` — `example/src/apiTest/flightRoute.ts:65`
- `groupNames_updateTilesetRegression` — `example/src/apiTest/groupNames.ts:155`
- `groupNames_clearTilesetRegression` — `example/src/apiTest/groupNames.ts:167`
- `building_bim_indoor_demo` — `example/src/apiTest/indoorBimDemo.ts:38`
- `ensureIndoorRouteReady` — `example/src/apiTest/indoorRoute.ts:23`
- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:55`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:68`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:86`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:104`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:146`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:183`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:206`
- `measureAngle_clear` — `example/src/apiTest/measureAngle.ts:18`
- `measureArea_clear` — `example/src/apiTest/measureArea.ts:23`
- `measureArea_multi_clear` — `example/src/apiTest/measureArea.ts:38`
- `measureArea_multi_clear` — `example/src/apiTest/measureArea.ts:39`
- `measureArea_multi_clear` — `example/src/apiTest/measureArea.ts:40`
- `measureDistance_clear` — `example/src/apiTest/measureDistance.ts:33`
- `measureDistance_multi_clear` — `example/src/apiTest/measureDistance.ts:50`
- `measureDistance_multi_clear` — `example/src/apiTest/measureDistance.ts:51`
- `measureDistance_multi_clear` — `example/src/apiTest/measureDistance.ts:52`
- `measureHeight_clear` — `example/src/apiTest/measureHeight.ts:18`
- `recreateModelExplodeLayer` — `example/src/apiTest/model.ts:71`
- `model_pose_edit` — `example/src/apiTest/model.ts:225`
- `model_pose_mode_move` — `example/src/apiTest/model.ts:234`
- `model_pose_mode_rotate` — `example/src/apiTest/model.ts:242`
- `model_pose_update` — `example/src/apiTest/model.ts:250`
- `model_pose_result` — `example/src/apiTest/model.ts:262`
- `model_pose_edit_stop` — `example/src/apiTest/model.ts:306`
- `model_explode_init` — `example/src/apiTest/model.ts:184`
- `region_drill_down` — `example/src/apiTest/region.ts:764`
- `ensureSiteDaylightingOcclusionSample` — `example/src/apiTest/siteDaylightingAnalysis.ts:44`
- `ensureSiteDaylightingAnalysisHandle` — `example/src/apiTest/siteDaylightingAnalysis.ts:84`
- `ensureSmzjBimLayer` — `example/src/apiTest/tileset.ts:16`
- `ensureTiltPhotographyRuntimeLayer` — `example/src/apiTest/tileset.ts:747`
- `ensureBuildingCoverageDemoLayer` — `example/src/apiTest/tileset.ts:985`
- `building_bim_second` — `example/src/apiTest/tileset.ts:1664`
- `building_tilt_photography_runtime_transform` — `example/src/apiTest/tileset.ts:787`
- `updateBuildingCoverageOverlayDemo` — `example/src/apiTest/tileset.ts:1013`
- `building_coverage_overlay_clear` — `example/src/apiTest/tileset.ts:1049`
- `building_bim_smzj_explode` — `example/src/apiTest/tileset.ts:1830`
- `building_bim_smzj_restore` — `example/src/apiTest/tileset.ts:1837`
- `viewshedAnalysis_update` — `example/src/apiTest/viewshedAnalysis.ts:115`
- `viewshedAnalysis_clear` — `example/src/apiTest/viewshedAnalysis.ts:123`
- `ensureDaylightingSample` — `example/src/apiTest/windowDaylightingAnalysis.ts:129`
- `ensureWindowDaylightingAnalysisHandle` — `example/src/apiTest/windowDaylightingAnalysis.ts:168`
- `windowDaylightingAnalysis_analyzeWindow` — `example/src/apiTest/windowDaylightingAnalysis.ts:211`

参数展开：

- `layerName`: `string` - 图层名称；用于创建、查询或控制图层。

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getAllLayers

- 用途：获取指定场景下的全部图层。
- 签名：`getAllLayers(sceneID?: string | undefined): Promise<Layer[]>`
- 返回：`Promise<Layer[]>`
- 源码入口：`lib/NMap/src/index.ts:342`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getAllBuiltinLayers

- 用途：获取指定场景下的内置图层。
- 签名：`getAllBuiltinLayers(sceneID?: string | undefined): Promise<Layer[]>`
- 返回：`Promise<Layer[]>`
- 源码入口：`lib/NMap/src/index.ts:346`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getLayersByGroupName

- 用途：按分组名批量获取图层。
- 签名：`getLayersByGroupName(groupName: string | undefined, sceneID?: string | undefined): Promise<Layer[]>`
- 返回：`Promise<Layer[]>`
- 源码入口：`lib/NMap/src/index.ts:350`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `groupName`: `string | undefined` - 图层分组名。

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### showLayer

- 用途：直接按图层名显示图层。
- 签名：`showLayer(layerName: string | Array<string>, sceneID?: string | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:354`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `layerName`: `string | Array<string>` - 图层名称；用于创建、查询或控制图层。

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### hideLayer

- 用途：直接按图层名隐藏图层。
- 签名：`hideLayer(layerName: string | Array<string>, sceneID?: string | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:359`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `layerName`: `string | Array<string>` - 图层名称；用于创建、查询或控制图层。

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### getGeoAnchorLayer

- 用途：获取 GeoAnchor 图层对象。
- 签名：`getGeoAnchorLayer(layerName: string, sceneID?: string | undefined): Promise<GeoAnchorLayer | undefined>`
- 返回：`Promise<GeoAnchorLayer | undefined>`
- 源码入口：`lib/NMap/src/index.ts:364`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `layerName`: `string` - 图层名称；用于创建、查询或控制图层。

- `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。

### zoomToLayer

- 用途：定位到指定图层的可视范围。
- 签名：`zoomToLayer(options: FlyOptions): Promise<void | undefined>`
- 返回：`Promise<void | undefined>`
- 源码入口：`lib/NMap/src/index.ts:409`

示例入口：

- `zoomToLayer` — `example/src/apiTest/layerOperation.ts:4`

参数展开：

- `options`: `FlyOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `height?`: `number | undefined` - 高度。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `heading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `range?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `roll?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### hide

- 用途：按 `showHideOptions` 批量隐藏图层。
- 签名：`hide(options: showHideOptions): Promise<void | Array<void | undefined>>`
- 返回：`Promise<void | Array<void | undefined>>`
- 源码入口：`lib/NMap/src/index.ts:413`

示例入口：

- `bar3D_hide` — `example/src/apiTest/bar3D.ts:158`
- `hideLayer` — `example/src/apiTest/layerOperation.ts:12`
- `region_drill_down` — `example/src/apiTest/region.ts:902`
- `terrain` — `example/src/apiTest/terrain.ts:36`

参数展开：

- `options`: `showHideOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string | Array<string>` - 图层名称；用于创建、查询或控制图层。

### show

- 用途：按 `showHideOptions` 批量显示图层。
- 签名：`show(options: showHideOptions): Promise<void | Array<void | undefined>>`
- 返回：`Promise<void | Array<void | undefined>>`
- 源码入口：`lib/NMap/src/index.ts:426`

示例入口：

- `bar3D_show` — `example/src/apiTest/bar3D.ts:152`
- `showLayer` — `example/src/apiTest/layerOperation.ts:8`
- `ensureLightingSimulationScene` — `example/src/apiTest/lightingSimulation.ts:107`
- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:122`
- `lightingSimulation_point` — `example/src/apiTest/lightingSimulation.ts:137`
- `lightingSimulation_spot` — `example/src/apiTest/lightingSimulation.ts:157`
- `lightingSimulation_night` — `example/src/apiTest/lightingSimulation.ts:179`
- `lightingSimulation_nightLightIntensity` — `example/src/apiTest/lightingSimulation.ts:215`

参数展开：

- `options`: `showHideOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string | Array<string>` - 图层名称；用于创建、查询或控制图层。

## 基础绘制对象

### simplePlane

- 用途：绘制简单平面对象。
- 签名：`simplePlane(opt: SimplePlaneOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:457`

示例入口：

- `simplePlane` — `example/src/apiTest/simplePlane.ts:39`
- `simplePlane_pulseRing` — `example/src/apiTest/simplePlane.ts:110`
- `simplePlane_pulseRing` — `example/src/apiTest/simplePlane.ts:111`

参数展开：

- `opt`: `SimplePlaneOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<SimplePlaneData, "circle" | "flat" | "square" | "pulseRing">` - 数据源与字段映射配置。
    - `data?`: `SimplePlaneData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `"circle" | "flat" | "square" | "pulseRing" | undefined` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `style`: `SimplePlaneStyle` - 该字段的具体语义需要结合接口场景理解。
    - `texUrl`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; translucent?: boolean | undefined; enabledRotation?: boolean | undefined; duration?: number | undefined; enabledFeathering?: boolean | undefined; featheringThreshold?: number | undefined; featheringType?: "circle" | "rectangle" | undefined; useGammaCorrect?: boolean | undefined; rotationAngleOffset?: number | undefined; pulseRing?: SimplePlanePulseRingSettings | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `translucent?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledRotation?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `duration?`: `number | undefined` - 动画持续时间。
    - `enabledFeathering?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `featheringThreshold?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `featheringType?`: `"circle" | "rectangle" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rotationAngleOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `pulseRing?`: `SimplePlanePulseRingSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### marker

- 用途：绘制点标记、图标、文字和脚线。
- 签名：`marker(opt: MarkerOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:460`
- 专项说明：`docs/mapApi/marker/README.md`

示例入口：

- `drawTestPoint` — `example/src/apiTest/detection.ts:10`
- `callback` — `example/src/apiTest/detection.ts:98`
- `dualScreenLinkage_mainSceneMarker` — `example/src/apiTest/dualScreenLinkage.ts:190`
- `dualScreenLinkage_subSceneMarker` — `example/src/apiTest/dualScreenLinkage.ts:211`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:144`
- `createHeatmap` — `example/src/apiTest/heatmap.ts:4059`
- `heatmap` — `example/src/apiTest/heatmap.ts:4063`
- `heatmap_ground` — `example/src/apiTest/heatmap.ts:4068`
- `htmlMarker_compare_marker` — `example/src/apiTest/htmlMarker.ts:515`
- `marker_multi_height` — `example/src/apiTest/marker.ts:96`
- `marker_hover` — `example/src/apiTest/marker.ts:164`
- `marker_effect` — `example/src/apiTest/marker.ts:273`
- `marker_focus` — `example/src/apiTest/marker.ts:409`
- `marker` — `example/src/apiTest/marker.ts:546`
- `marker_move` — `example/src/apiTest/marker.ts:610`
- `marker_move` — `example/src/apiTest/marker.ts:640`
- `marker_setElementsStyle` — `example/src/apiTest/marker.ts:748`
- `cluster` — `example/src/apiTest/marker.ts:869`
- `marker` — `example/src/apiTest/marker.ts:1053`
- `marker_foot` — `example/src/apiTest/marker.ts:1152`
- `marker_lockOn_style` — `example/src/apiTest/marker.ts:1242`
- `marker_flash` — `example/src/apiTest/marker.ts:1364`
- `marker_event` — `example/src/apiTest/marker.ts:1440`
- `marker_region_click_priority` — `example/src/apiTest/marker.ts:1487`
- `marker_conditionStyle` — `example/src/apiTest/marker.ts:551`
- `marker_conditionStyle` — `example/src/apiTest/marker.ts:554`
- `marker_cluster` — `example/src/apiTest/marker.ts:874`
- `marker_dynamicCluster` — `example/src/apiTest/marker.ts:1065`

参数展开：

- `opt`: `MarkerOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<MarkerData, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<PointData> | FeatureCollection<MultiPoint | Point, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<MarkerStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `MarkerStyle` - 默认样式；没有命中其他样式键时使用。
      - `enabledLockOnEffect?`: `boolean | undefined` - 是否启用锁定效果。
      - `enabledFlashEffect?`: `boolean | undefined` - 是否启用闪烁效果。
      - `billboardStyle?`: `BillboardStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `pointStyle?`: `PointStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `labelStyle?`: `LabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `footStyle?`: `FootStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `clusterOptions?`: `ClusterOptions | undefined` - 聚类行为配置。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; guiEnabled?: boolean | undefined; perFrameLoading?: boolean | undefined; enabledCluster?: boolean | undefined; heightOffset?: number | undefined; enabledLabel?: boolean | undefined; enabledPoint?: boolean | undefined; enabledBillboard?: boolean | undefined; enabledFoot?: boolean | undefined; heightReference?: HeightReferenceType | undefined; enabledHoverEffect?: boolean | undefined; hoverEffectType?: "breath" | "rotate" | "default" | undefined; mouseMoveThrottleLimit?: number | undefined; breathEffectOptions?: BreathEffectOptions | undefined; footLineWidth?: number | undefined; enabledLockOnEffect?: boolean | undefined; enabledFlashEffect?: boolean | undefined; flashEffectOptions?: FlashEffectOptions | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `perFrameLoading?`: `boolean | undefined` - 是否按帧渐进加载。
    - `enabledCluster?`: `boolean | undefined` - 是否启用聚类。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `enabledLabel?`: `boolean | undefined` - 是否启用文字标签。
    - `enabledPoint?`: `boolean | undefined` - 是否启用点样式。
    - `enabledBillboard?`: `boolean | undefined` - 是否启用图标样式。
    - `enabledFoot?`: `boolean | undefined` - 是否启用脚线。
    - `heightReference?`: `HeightReferenceType | undefined` - 高度参考模式。
    - `enabledHoverEffect?`: `boolean | undefined` - 是否启用悬停效果。
    - `hoverEffectType?`: `"breath" | "rotate" | "default" | undefined` - 悬停效果类型。
    - `mouseMoveThrottleLimit?`: `number | undefined` - 鼠标移动事件节流阈值。
    - `breathEffectOptions?`: `BreathEffectOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
    - `footLineWidth?`: `number | undefined` - 脚线宽度。
    - `enabledLockOnEffect?`: `boolean | undefined` - 是否启用锁定效果。
    - `enabledFlashEffect?`: `boolean | undefined` - 是否启用闪烁效果。
    - `flashEffectOptions?`: `FlashEffectOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### modelMarker

- 用途：绘制模型化点标记。
- 签名：`modelMarker(opt: ModelMarkerOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:466`
- 专项说明：`docs/mapApi/modelMarker/README.md`

示例入口：

- `marker_modelMarker` — `example/src/apiTest/marker.ts:921`

参数展开：

- `opt`: `ModelMarkerOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<MarkerData, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<PointData> | FeatureCollection<MultiPoint | Point, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<ModelMarkerStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `ModelMarkerStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `scale?`: `number | undefined` - 缩放比例。
      - `rotateX?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rotateY?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rotateZ?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ modelType?: "pyramid" | undefined; focusColor?: string | undefined; guiEnabled?: boolean | undefined; heightOffset?: number | undefined; clampToGround?: boolean | undefined; }` - 高级行为配置。
    - `modelType?`: `"pyramid" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `focusColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### boxAnnotation

- 用途：绘制带标注的盒体/框体对象。
- 签名：`boxAnnotation(opt: BoxAnnotationOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:472`

示例入口：

- `boxAnnotation` — `example/src/apiTest/boxAnnotation.ts:103`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:145`

参数展开：

- `opt`: `BoxAnnotationOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<PointData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<PointData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<BoxAnnotationStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `BoxAnnotationStyle` - 默认样式；没有命中其他样式键时使用。
      - `boxStyle?`: `BoxStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `labelStyle?`: `LabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `geometrySettings`: `RoundedBoxGeometrySettings` - 该字段的具体语义需要结合接口场景理解。
    - `length?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `width?`: `number | undefined` - 宽度。
    - `height?`: `number | undefined` - 高度。
    - `cornerRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `granularity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; guiEnabled?: boolean | undefined; scale?: number | undefined; clampToGround?: boolean | undefined; heightOffset?: number | undefined; enabledFoot?: boolean | undefined; enabledLabel?: boolean | undefined; keepFacingCamera?: boolean | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `scale?`: `number | undefined` - 缩放比例。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `enabledFoot?`: `boolean | undefined` - 是否启用脚线。
    - `enabledLabel?`: `boolean | undefined` - 是否启用文字标签。
    - `keepFacingCamera?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### region

- 用途：绘制面、区域、挤出面等区域对象。
- 签名：`region(opt: RegionOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:475`
- 专项说明：`docs/mapApi/region/README.md`

示例入口：

- `beiDouGridMask` — `example/src/apiTest/beiDouGrid.ts:1176`
- `cimSemanticData_regionMaskColoring` — `example/src/apiTest/cimSemanticData.ts:482`
- `createLineBufferRegionDemo` — `example/src/apiTest/line.ts:517`
- `line_buffer_region_thickness` — `example/src/apiTest/line.ts:566`
- `line_buffer_region_disable_depth` — `example/src/apiTest/line.ts:578`
- `marker_region_click_priority` — `example/src/apiTest/marker.ts:1577`
- `region_normal` — `example/src/apiTest/region.ts:82`
- `region_stateStyle` — `example/src/apiTest/region.ts:148`
- `region_texture` — `example/src/apiTest/region.ts:216`
- `region_gradient` — `example/src/apiTest/region.ts:285`
- `region_clampToGround` — `example/src/apiTest/region.ts:453`
- `region_clampToGround` — `example/src/apiTest/region.ts:454`
- `region_classificationType` — `example/src/apiTest/region.ts:582`
- `region_no_fly_zone` — `example/src/apiTest/region.ts:749`
- `region_drill_down` — `example/src/apiTest/region.ts:878`
- `region_distance_display` — `example/src/apiTest/region.ts:1009`
- `videoOverlay` — `example/src/apiTest/videoOverlay.ts:90`

参数展开：

- `opt`: `RegionOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<RegionStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `RegionStyle` - 默认样式；没有命中其他样式键时使用。
      - `surfaceStyle`: `SurfaceStyle` - 该字段的具体语义需要结合接口场景理解。
        - `color?`: `string | undefined` - 颜色值。
        - `gapColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `hexDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `hexSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `startColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `endColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `gradientAngle?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `gradientStartPercent?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `gradientEndPercent?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `texUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `textureWrap?`: `"repeat" | "clamp" | "mirror" | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `enabledMipMap?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `texRepeatX?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `texRepeatY?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `bloomIntensity?`: `number | undefined` - 对象级泛光强度；0 通常表示关闭泛光，具体范围以对应接口的专项文档为准。
        - `alphaFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `enabledDistanceFading?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `useTexColor?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `isTranslucent?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `outlineStyle?`: `OutlineStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `markerStyle?`: `Omit<MarkerStyle, "pointStyle" | "billboardStyle"> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `statisticalStyle`: `{ minAlpha?: number | undefined; maxAlpha?: number | undefined; maxHeight?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
    - `minAlpha?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxAlpha?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `combinedMarkerStyle`: `{ labelStyle?: LabelStyle | undefined; advSettings?: { heightOffset?: number | undefined; heightReference?: HeightReferenceType | undefined; } | undefined; }` - 该字段的具体语义需要结合接口场景理解。
    - `labelStyle?`: `LabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `advSettings?`: `{ heightOffset?: number | undefined; heightReference?: HeightReferenceType | undefined; } | undefined` - 高级行为配置。
  - `combinedOutlineStyle`: `OutlineStyle` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `bloomIntensity?`: `number | undefined` - 对象级泛光强度；0 通常表示关闭泛光，具体范围以对应接口的专项文档为准。
    - `bloomEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `width?`: `number | undefined` - 宽度。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; enabledCustomIdPick?: boolean | undefined; enabledCombinedMarkerAndOutline?: boolean | undefined; perFrameLoading: boolean; guiEnabled?: boolean | undefined; enabledOutline?: boolean | undefined; enabledMarker?: boolean | undefined; enabledStatStyle?: boolean | undefined; enabledHeightTransitionEffect?: boolean | undefined; heightTransitionDuration?: number | undefined; transitionTargetHeight?: number | undefined; heightOffset?: number | undefined; thickness?: number | undefined; thicknessType?: "perInstance" | "united" | undefined; heightOffsetType?: "perInstance" | "united" | undefined; enabledDepthTest?: boolean | undefined; asynConstruction?: boolean | undefined; surfaceType?: SurfaceType | undefined; useGammaCorrect?: boolean | undefined; isFlat?: boolean | undefined; heightReference?: HeightReferenceType | undefined; clampToGround?: boolean | undefined; enabledHighLightOnHover?: boolean | undefined; mouseMoveThrottleLimit?: number | undefined; perPositionHeight?: boolean | undefined; extendToGroundWhenPerPositionHeight?: boolean | undefined; classificationType?: ClassificationType | undefined; enabledDistanceDisplay?: boolean | undefined; distanceDisplayThreshold?: number | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `enabledCustomIdPick?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledCombinedMarkerAndOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `perFrameLoading`: `boolean` - 是否按帧渐进加载。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `enabledOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledMarker?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledStatStyle?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledHeightTransitionEffect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightTransitionDuration?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `transitionTargetHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `thickness?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `thicknessType?`: `"perInstance" | "united" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffsetType?`: `"perInstance" | "united" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledDepthTest?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `surfaceType?`: `SurfaceType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `isFlat?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightReference?`: `HeightReferenceType | undefined` - 高度参考模式。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledHighLightOnHover?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `mouseMoveThrottleLimit?`: `number | undefined` - 鼠标移动事件节流阈值。
    - `perPositionHeight?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `extendToGroundWhenPerPositionHeight?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `classificationType?`: `ClassificationType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledDistanceDisplay?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `distanceDisplayThreshold?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### circle

- 用途：绘制圆形区域对象。
- 签名：`circle(opt: CircleOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:478`

示例入口：

- `circle_dock` — `example/src/apiTest/circle.ts:36`
- `circle_pulseWave` — `example/src/apiTest/circle.ts:75`
- `dome_circle` — `example/src/apiTest/dome.ts:120`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:146`

参数展开：

- `opt`: `CircleOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<CircleData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<CircleData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<CircleStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `CircleStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `mode?`: `CircleMode | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `pulseWave?`: `CirclePulseWaveStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; guiEnabled?: boolean | undefined; heightOffset?: number | undefined; clampToGround?: boolean | undefined; asynConstruction?: boolean | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### dome

- 用途：绘制穹顶类对象。
- 签名：`dome(opt: DomeOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:481`

示例入口：

- `dome_normal` — `example/src/apiTest/dome.ts:48`
- `dome_circle` — `example/src/apiTest/dome.ts:94`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:147`

参数展开：

- `opt`: `DomeOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<DomeData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<DomeData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<DomeStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DomeStyle` - 默认样式；没有命中其他样式键时使用。
      - `domeType`: `"ringScan" | "pureColor"` - 该字段的具体语义需要结合接口场景理解。
      - `color?`: `string | undefined` - 颜色值。
      - `ringScan?`: `{ riseTime?: number | undefined; waitTime?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `DomeSizeOptions & { groupNames?: Array<string> | undefined; guiEnabled?: boolean | undefined; heightOffset?: number | undefined; asynConstruction?: boolean | undefined; }` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### terrain

- 用途：加载或切换地形。
- 签名：`terrain(opt: TerrainOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:484`
- 专项说明：`docs/mapApi/terrain/README.md`

示例入口：

- `terrain` — `example/src/apiTest/terrain.ts:12`
- `terrain` — `example/src/apiTest/terrain.ts:27`
- `terrainExaggeration` — `example/src/apiTest/terrainExaggeration.ts:12`

参数展开：

- `opt`: `TerrainOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `url?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### instanceBox

- 用途：批量绘制实例化盒体。
- 签名：`instanceBox(opt: InstanceBoxOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:490`

示例入口：

- `instanceBox` — `example/src/apiTest/instaneBox.ts:81`

参数展开：

- `opt`: `InstanceBoxOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<RegionItem>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<RegionItem> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<BoxStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `BoxStyle` - 默认样式；没有命中其他样式键时使用。
      - `surfaceStyle?`: `SurfaceStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `outlineStyle?`: `OutlineStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `markerStyle?`: `MarkerStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `statisticalStyle`: `{ minAlpha?: number | undefined; maxAlpha?: number | undefined; maxHeight?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
    - `minAlpha?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxAlpha?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `size`: `{ length: number; width: number; height: number; }` - 该字段的具体语义需要结合接口场景理解。
    - `length`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `width`: `number` - 宽度。
    - `height`: `number` - 高度。
  - `advSettings`: `{ perFrameLoading: boolean; enabledOutline?: boolean | undefined; enabledMarker?: boolean | undefined; enabledStatStyle?: boolean | undefined; statStyleType?: StatStyleType | undefined; heightOffset?: number | undefined; }` - 高级行为配置。
    - `perFrameLoading`: `boolean` - 是否按帧渐进加载。
    - `enabledOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledMarker?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledStatStyle?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `statStyleType?`: `StatStyleType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### beiDouGrid

- 用途：绘制北斗网格对象。
- 签名：`beiDouGrid(opt: BeiDouGridOptions): Promise<Layer & BeiDouGridHandle>`
- 返回：`Promise<Layer & BeiDouGridHandle>`
- 源码入口：`lib/NMap/src/index.ts:493`
- 专项说明：`docs/mapApi/beiDouGrid/README.md`

示例入口：

- `beiDouGrid` — `example/src/apiTest/beiDouGrid.ts:169`
- `beiDouGridByCodeData` — `example/src/apiTest/beiDouGrid.ts:275`
- `beiDouGridFocusRangeOffset` — `example/src/apiTest/beiDouGrid.ts:369`
- `beiDouGridByCoordLevelData` — `example/src/apiTest/beiDouGrid.ts:505`
- `beiDouGridEntireDomain` — `example/src/apiTest/beiDouGrid.ts:520`
- `beiDouGridEntireDomainDynamicLevel` — `example/src/apiTest/beiDouGrid.ts:580`
- `beiDouGridEntireDomainProgressive` — `example/src/apiTest/beiDouGrid.ts:628`
- `beiDouGridEntireDomainScreenSpaceBudget` — `example/src/apiTest/beiDouGrid.ts:694`
- `dynamicBeiDouGrid` — `example/src/apiTest/beiDouGrid.ts:782`
- `beiDouGridFocus` — `example/src/apiTest/beiDouGrid.ts:875`
- `beiDouGridClickInteraction` — `example/src/apiTest/beiDouGrid.ts:1007`
- `beiDouGridClickColumnFocus` — `example/src/apiTest/beiDouGrid.ts:1024`
- `beiDouGridMask` — `example/src/apiTest/beiDouGrid.ts:1228`
- `beiDouGridTrace` — `example/src/apiTest/beiDouGrid.ts:1314`
- `beiDouGridCube` — `example/src/apiTest/beiDouGrid.ts:1438`
- `beiDouGridShaderOutlineControls` — `example/src/apiTest/beiDouGrid.ts:1519`
- `beiDouGridWorldWidthRegression` — `example/src/apiTest/beiDouGrid.ts:1573`
- `beiDouGridLabelDisabled` — `example/src/apiTest/beiDouGrid.ts:1631`
- `beiDouGridLabelDeferred` — `example/src/apiTest/beiDouGrid.ts:1698`
- `beiDouGridVisualProfessional` — `example/src/apiTest/beiDouGrid.ts:1753`
- `beiDouGridFocusHud` — `example/src/apiTest/beiDouGrid.ts:1846`
- `beiDouGridFocusPulse` — `example/src/apiTest/beiDouGrid.ts:1932`
- `beiDouGridVisualReferenceGreen` — `example/src/apiTest/beiDouGrid.ts:2049`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4090`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4113`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4135`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4157`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4179`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4201`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4223`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4267`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4289`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4311`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4333`
- `trace_animation_dezhou` — `example/src/apiTest/deZhou.ts:4519`
- `trace_unregistered_dezhou` — `example/src/apiTest/deZhou.ts:4797`
- `trace_multi_beiDou` — `example/src/apiTest/trace.ts:6675`
- `trace_multi_beiDou` — `example/src/apiTest/trace.ts:6676`

参数展开：

- `opt`: `BeiDouGridOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings?`: `DataSettings<BeiDouGridData, BeiDouGridDataType> | undefined` - 数据源与字段映射配置。
  - `styleMapping`: `StyleMapping<GridStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `GridStyle` - 默认样式；没有命中其他样式键时使用。
      - `faceStyle?`: `BeiDouFaceStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `edgeStyle?`: `BeiDouEdgeStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `labelStyle?`: `BeiDouLabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `effectStyle?`: `BeiDouGridEffectStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `gridSettings?`: `BeiDouGridSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `{ guiEnabled?: boolean | undefined; label?: { enabled?: boolean | undefined; } | undefined; dynamicLevel?: { enabled?: boolean | undefined; minLevel?: BeiDouGridLevel | undefined; maxLevel?: BeiDouGridLevel | undefined; cameraHeightThresholds?: Partial<Record<BeiDouGridLevel, number>> | undefined; } | undefined; entireDomain?: { coverRule?: "intersects" | "centerIn" | undefined; altitudeThresholdKey?: string | undefined; overflowStrategy?: "coarsen" | "error" | undefined; maxGridCount?: number | undefined; labelBudget?: number | undefined; cacheByLevel?: boolean | undefined; progressive?: BeiDouGridEntireDomainProgressiveOptions | undefined; } | undefined; distanceFading?: { enabled?: boolean | undefined; minAlpha?: number | undefined; near?: number | undefined; far?: number | undefined; } | undefined; polygonMask?: { enabled?: boolean | undefined; data?: FeatureCollection<Polygon, GeoJsonProperties> | undefined; altitudeThresholdKey?: string | undefined; } | undefined; clickInteraction?: BeiDouGridClickInteractionOptions | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### wall

- 用途：绘制墙体或围栏对象。
- 签名：`wall(opt: WallOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:499`

示例入口：

- `region_drill_down` — `example/src/apiTest/region.ts:879`
- `wall_pureColor` — `example/src/apiTest/wall.ts:64`
- `wall_texture` — `example/src/apiTest/wall.ts:101`

参数展开：

- `opt`: `WallOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<MultiLineString | LineString | MultiPolygon | Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<MultiLineString | LineString | MultiPolygon | Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<WallStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `WallStyle` - 默认样式；没有命中其他样式键时使用。
      - `baseColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `texture?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `alphaFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `heightOffset?`: `number | undefined` - 整体高度偏移。
      - `height?`: `number | undefined` - 高度。
      - `edgeSampleDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `isTranslucent?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; wallType?: "pureColor" | "texture" | undefined; animationEnable?: boolean | undefined; animationDuration?: number | undefined; laserColor?: string | undefined; laserIntensity?: number | undefined; laserWidthPercent?: number | undefined; asynConstruction?: boolean | undefined; guiEnabled?: boolean | undefined; useGammaCorrect?: boolean | undefined; flatEnabled?: boolean | undefined; clampToGround?: boolean | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `wallType?`: `"pureColor" | "texture" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `animationEnable?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `animationDuration?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `laserColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `laserIntensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `laserWidthPercent?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `flatEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### line

- 用途：绘制线、折线、流光线等对象。
- 签名：`line(opt: LineOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:569`
- 专项说明：`docs/mapApi/line/README.md`

示例入口：

- `line_normal` — `example/src/apiTest/line.ts:64`
- `line_multi_height` — `example/src/apiTest/line.ts:164`
- `line_focus` — `example/src/apiTest/line.ts:294`
- `line_region` — `example/src/apiTest/line.ts:343`
- `line_road` — `example/src/apiTest/line.ts:392`
- `line_conditionStyle` — `example/src/apiTest/line.ts:472`

参数展开：

- `opt`: `LineOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<MultiLineString | LineString, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<MultiLineString | LineString, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<LineStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `LineStyle` - 默认样式；没有命中其他样式键时使用。
      - `styleType?`: `LineType | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `color?`: `string | undefined` - 颜色值。
      - `trailColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `duration?`: `number | undefined` - 动画持续时间。
      - `trailSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `trailBloomIntensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `texUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `alphaFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `depthTest?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `dashLength?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomIntensity?`: `number | undefined` - 对象级泛光强度；0 通常表示关闭泛光，具体范围以对应接口的专项文档为准。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; guiEnabled?: boolean | undefined; width?: number | undefined; heightOffset?: number | undefined; heightOffsetType?: "perInstance" | "united" | undefined; alt?: number | undefined; altType?: "perInstance" | "united" | undefined; clampToGround?: boolean | undefined; enableFeatureCombined?: boolean | undefined; asynConstruction?: boolean | undefined; enabledDistanceDisplay?: boolean | undefined; distanceDisplayThreshold?: number | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `width?`: `number | undefined` - 宽度。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `heightOffsetType?`: `"perInstance" | "united" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `alt?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `altType?`: `"perInstance" | "united" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enableFeatureCombined?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledDistanceDisplay?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `distanceDisplayThreshold?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### trace

- 用途：绘制轨迹对象。
- 签名：`trace(opt: TraceOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:572`
- 专项说明：`docs/mapApi/trace/README.md`

示例入口：

- `detection_radarDetection_trace` — `example/src/apiTest/detection.ts:114`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4089`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4111`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4133`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4155`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4177`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4199`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4221`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4265`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4287`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4309`
- `trace_multi_dezhou` — `example/src/apiTest/deZhou.ts:4331`
- `trace_animation_dezhou` — `example/src/apiTest/deZhou.ts:4521`
- `trace_unregistered_dezhou` — `example/src/apiTest/deZhou.ts:4801`
- `trace_normal` — `example/src/apiTest/trace.ts:5152`
- `trace1` — `example/src/apiTest/trace.ts:5257`
- `trace2` — `example/src/apiTest/trace.ts:5346`
- `trace_3` — `example/src/apiTest/trace.ts:5450`
- `trace_chunk_apiMethod` — `example/src/apiTest/trace.ts:5622`
- `trace_chunk_apiMethod` — `example/src/apiTest/trace.ts:5664`
- `trace_chunk_handle` — `example/src/apiTest/trace.ts:5779`
- `trace_setParam` — `example/src/apiTest/trace.ts:5960`
- `trace_cb` — `example/src/apiTest/trace.ts:6098`
- `trace_fpv` — `example/src/apiTest/trace.ts:6263`
- `trace_multi_beiDou` — `example/src/apiTest/trace.ts:6672`
- `trace_multi_beiDou` — `example/src/apiTest/trace.ts:6673`
- `trace_multi_ms` — `example/src/apiTest/trace.ts:6795`
- `trace_multiTrace` — `example/src/apiTest/trace.ts:6131`
- `trace_multiTrace` — `example/src/apiTest/trace.ts:6132`
- `trace_multiTrace` — `example/src/apiTest/trace.ts:6133`

参数展开：

- `opt`: `TraceOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<TraceData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<TraceData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `modelSettings?`: `{ url: string; scale?: number | undefined; maximumScale?: number | undefined; distanceDisplayCondition?: C2 | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pathSettings?`: `{ width?: number | undefined; color?: string | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `polylineSettings?`: `{ width?: number | undefined; color?: string | undefined; heightOffset?: number | undefined; clampToGround?: boolean | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pointSettings?`: `{ pixelSize?: number | undefined; color?: string | undefined; distanceDisplayCondition?: C2 | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `labelSettings?`: `{ text?: string | undefined; scale?: number | undefined; fillColor?: string | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; showBackground?: boolean | undefined; backgroundColor?: string | undefined; backgroundPadding?: C2 | undefined; fontSize?: number | undefined; pixelOffset?: C2 | undefined; distanceDisplayCondition?: C2 | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `billboardSettings?`: `{ url: string; color?: string | undefined; scale?: number | undefined; width?: number | undefined; height?: number | undefined; pixelOffset?: C2 | undefined; distanceDisplayCondition?: C2 | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `{ groupNames?: Array<string> | undefined; heightReference?: HeightReferenceType | undefined; isStop?: boolean | undefined; speed?: number | undefined; enabledLoop?: boolean | undefined; viewType?: TraceViewType | undefined; keepAnimation?: boolean | undefined; heightOffset?: number | undefined; enabledModel?: boolean | undefined; enabledPath?: boolean | undefined; enabledPolyline?: boolean | undefined; enabledLabel?: boolean | undefined; enabledPoint?: boolean | undefined; enabledBillboard?: boolean | undefined; hprFixedType?: HprFixedType; useDataHPR?: boolean | undefined; offsetSeconds?: number | undefined; offsetHeading?: number | undefined; offsetPitch?: number | undefined; offsetRoll?: number | undefined; hasAttitudePitch?: boolean | undefined; isRollReversed?: boolean | undefined; enabledQuickSpinCheck?: boolean | undefined; quickSpinThreshold?: number | undefined; quickSpinSpeed?: number | undefined; quickSpinStartTimeOffset?: number | undefined; quickSpinEndTimeOffset?: number | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### migrationPath

- 用途：绘制迁徙路径/流向路径。
- 签名：`migrationPath(opt: MigrationPathOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:575`

示例入口：

- `migrationPath_normal` — `example/src/apiTest/migrationPath.ts:124`

参数展开：

- `opt`: `MigrationPathOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<MigrationPathPointList | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `MigrationPathPointList | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<MigrationPathStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `MigrationPathStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `width?`: `number | undefined` - 宽度。
      - `opacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `flyPointColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `flyPointSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `flyPointSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `flyPointPeriod?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `flyPointCount?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `arcHeightRatio?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomIntensity?`: `number | undefined` - 对象级泛光强度；0 通常表示关闭泛光，具体范围以对应接口的专项文档为准。
  - `advSettings?`: `MigrationPathAdvSettings | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### heatmap

- 用途：绘制热力图。
- 签名：`heatmap(opt: HeatmapOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:652`
- 3D 高度补充：`advSettings.heightScale` 控制 3D 高度拉伸，`meshGranularity` 控制几何细分，`heightChannel` 默认使用 `alpha` 强度通道以避免渐变色红色通道削平高值区。
- 数据补全补充：`advSettings.interpolation.enabled` 显式开启后使用 `method: 'idw'` 做少量点插值补全，可通过 `gridSize`、`maxGeneratedPoints`、`power`、`minSourcePoints` 控制生成密度和 IDW 参数。

示例入口：

- `createHeatmap` — `example/src/apiTest/heatmap.ts:4012`
- `heatmap_3d` — `example/src/apiTest/heatmap.ts:4152`
- `heatmap_3d_interpolation` — `example/src/apiTest/heatmap.ts:4218`
- `heatmap` — `example/src/apiTest/heatmap.ts:4063`
- `heatmap_ground` — `example/src/apiTest/heatmap.ts:4068`

参数展开：

- `opt`: `HeatmapOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<HeatmapData, unknown>` - 数据源与字段映射配置。
    - `data?`: `HeatmapData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleSettings`: `HeatmapStyle` - 样式相关的附加配置。
    - `backgroundColor?`: `string | undefined` - 背景颜色。
    - `gradient?`: `HeatmapColor | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `radius?`: `number | undefined` - 半径或聚类半径，具体含义取决于接口。
    - `opacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `minOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `blur?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `xField?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `yField?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `valueField?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `onExtremaChange?`: `Function | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; canvasWidth?: number | undefined; radiusScale?: number | undefined; clampToGround?: boolean | undefined; wireFrame?: boolean | undefined; type?: "2D" | "3D" | undefined; heightOffset?: number | undefined; heightScale?: number | undefined; meshGranularity?: number | undefined; heightChannel?: "alpha" | "red" | undefined; autoMinRadius?: boolean | undefined; minRadiusScale?: number | undefined; interpolation?: HeatmapInterpolationOptions | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `canvasWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `radiusScale?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `wireFrame?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `type?`: `"2D" | "3D" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `heightScale?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `meshGranularity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightChannel?`: `"alpha" | "red" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoMinRadius?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `minRadiusScale?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `interpolation?`: `HeatmapInterpolationOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### laserBeam

- 用途：绘制激光束对象。
- 签名：`laserBeam(opt: LaserBeamOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:655`

示例入口：

- `laserBeam` — `example/src/apiTest/laserBeam.ts:23`

参数展开：

- `opt`: `LaserBeamOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<C3, unknown>` - 数据源与字段映射配置。
    - `data?`: `C3 | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleSettings`: `LaserBeamStyle` - 样式相关的附加配置。
    - `length?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `endRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `startRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `count?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ speedFactor?: number | undefined; alphaRatio?: number | undefined; colorType?: "random" | "fixed" | undefined; }` - 高级行为配置。
    - `speedFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `alphaRatio?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `colorType?`: `"random" | "fixed" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### gridGround

- 用途：绘制地面网格。
- 签名：`gridGround(opt: GridGroundOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:661`

示例入口：

- `gridGround` — `example/src/apiTest/gridGround.ts:35`

参数展开：

- `opt`: `GridGroundOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `"gridGround"` - 图层名称；用于创建、查询或控制图层。
  - `layout`: `GridLayout` - 该字段的具体语义需要结合接口场景理解。
    - `gridSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoCompute?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `divisions?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `crossSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `crossStickSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `pointSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `pointDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `offsetBySubGridSize?`: `C2 | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `center`: `[number, number, number]` - 该字段的具体语义需要结合接口场景理解。
  - `styleSettings?`: `GridStyleSettings | undefined` - 样式相关的附加配置。
  - `effectOptions?`: `GridEffectOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### ellipsoidGround

- 用途：绘制椭球地面或遮罩区域。
- 签名：`ellipsoidGround(opt: EllipsoidGroundOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:664`

示例入口：

- `ellipsoidGround` — `example/src/apiTest/ellipsoidGround.ts:43`

参数展开：

- `opt`: `EllipsoidGroundOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `"ellipsoidGround"` - 图层名称；用于创建、查询或控制图层。
  - `center`: `[number, number]` - 该字段的具体语义需要结合接口场景理解。
  - `sideLength`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `surfaceDistance`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `style`: `HoneycombStyle` - 该字段的具体语义需要结合接口场景理解。
    - `surfaceType`: `"texture" | "honeycomb"` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `isTranslucent?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `hexDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `hexSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `gapColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texRepeatX?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texRepeatY?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledDistanceFading?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useTexColor?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### water

- 用途：绘制水面。
- 签名：`water(opt: WaterOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:667`

示例入口：

- `water_ocean` — `example/src/apiTest/water.ts:55`
- `water_reflection` — `example/src/apiTest/water.ts:98`
- `water_default` — `example/src/apiTest/water.ts:176`

参数展开：

- `opt`: `WaterOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleSettings`: `WaterStyle` - 样式相关的附加配置。
    - `type`: `"default" | "reflectWater" | "lake" | "ocean"` - 该字段的具体语义需要结合接口场景理解。
    - `subType?`: `WaterSubType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `noiseUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `terrainUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `normalUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `reflection?`: `ReflectionSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ [k: string]: unknown; guiEnabled?: boolean | undefined; heightOffset?: number | undefined; lake?: object | undefined; river?: object | undefined; ocean?: OceanParams | undefined; reflection?: ReflectionParams | undefined; default?: DefaultParams | undefined; clampToGround?: boolean | undefined; clippingGroupName?: string | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `lake?`: `object | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `river?`: `object | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `ocean?`: `OceanParams | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `reflection?`: `ReflectionParams | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `default?`: `DefaultParams | undefined` - 默认样式；没有命中其他样式键时使用。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `clippingGroupName?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### greenSpace

- 用途：绘制绿地。
- 签名：`greenSpace(opt: GreenSpaceOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:670`

示例入口：

- `greenSpace` — `example/src/apiTest/greenSpace.ts:39`

参数展开：

- `opt`: `GreenSpaceOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<MultiPolygon | Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleSettings`: `GreenSpaceStyle` - 样式相关的附加配置。
    - `styleType`: `"texGrass" | "shadeGrass"` - 该字段的具体语义需要结合接口场景理解。
    - `texUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `noiseUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ [k: string]: unknown; clampToGround?: boolean | undefined; heightOffset?: number | undefined; shadeGrass?: ShadeGrassParams | undefined; texGrass?: TexGrassParams | undefined; }` - 高级行为配置。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `shadeGrass?`: `ShadeGrassParams | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texGrass?`: `TexGrassParams | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### bar3D

- 用途：绘制 3D 柱状体。
- 签名：`bar3D(opt: Bar3DOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:880`

示例入口：

- `bar3D` — `example/src/apiTest/bar3D.ts:145`

参数展开：

- `opt`: `Bar3DOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<BarData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<BarData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<Bar3DStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `Bar3DStyle` - 默认样式；没有命中其他样式键时使用。
      - `barStyle`: `BarStyle` - 该字段的具体语义需要结合接口场景理解。
        - `type?`: `barType | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `color?`: `string | undefined` - 颜色值。
        - `height?`: `number | undefined` - 高度。
        - `size?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `labelStyle?`: `Bar3DLabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rulerStyle?`: `RulerStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `statisticalStyle?`: `{ minHeight?: number | undefined; maxHeight?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `{ heightOffset?: number | undefined; enabledGrow?: boolean | undefined; growDuration?: number | undefined; enabledStatStyle?: boolean | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### histogram

- 用途：绘制柱状统计图。
- 签名：`histogram(opt: HistogramOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:886`

示例入口：

- `histogram` — `example/src/apiTest/histogram.ts:258`

参数展开：

- `opt`: `HistogramOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<HistogramData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<HistogramData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<Bar3DStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `Bar3DStyle` - 默认样式；没有命中其他样式键时使用。
      - `barStyle`: `BarStyle` - 该字段的具体语义需要结合接口场景理解。
        - `type?`: `barType | undefined` - 该字段的具体语义需要结合接口场景理解。
        - `color?`: `string | undefined` - 颜色值。
        - `height?`: `number | undefined` - 高度。
        - `size?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `labelStyle?`: `Bar3DLabelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rulerStyle?`: `RulerStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `popupStyle?`: `PopupStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `statisticalStyle?`: `{ minHeight?: number | undefined; maxHeight?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `activeSettings?`: `{ enabledMouseOver?: boolean | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ heightOffset?: number | undefined; spacing?: number | undefined; enabledGrow?: boolean | undefined; growDuration?: number | undefined; enabledStatStyle?: boolean | undefined; }` - 高级行为配置。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
    - `spacing?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledGrow?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `growDuration?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledStatStyle?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

## 三维模型与瓦片

### model

- 用途：加载普通模型对象。
- 签名：`model(opt: ModelOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:581`
- 专项说明：`docs/mapApi/model/README.md`

示例入口：

- `trace_animation_dezhou` — `example/src/apiTest/deZhou.ts:4399`
- `recreateModelExplodeLayer` — `example/src/apiTest/model.ts:73`
- `model_normal` — `example/src/apiTest/model.ts:108`
- `model_animation` — `example/src/apiTest/model.ts:147`
- `model_pose_edit` — `example/src/apiTest/model.ts:224`
- `model_upAxis_lowercase_z` — `example/src/apiTest/model.ts:299`
- `model_explode_init` — `example/src/apiTest/model.ts:184`

参数展开：

- `opt`: `ModelOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<ModelData | Array<ModelData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `ModelData | Array<ModelData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `advSettings`: `{ groupNames?: Array<string> | undefined; asynchronous?: boolean | undefined; enabledShadow?: boolean | undefined; heightReference?: HeightReferenceType | undefined; distanceDisplayCondition?: C2 | undefined; guiEnabled?: boolean | undefined; scale?: number | undefined; clampAnimations?: boolean | undefined; color?: string | undefined; colorBlendMode?: ColorBlendModeType | undefined; colorBlendAmount?: number | undefined; upAxis?: CIMPackageModelUpAxis | "y" | "z" | undefined; explodeSettings?: ModelExplodeSettings | undefined; }` - 高级行为配置。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `asynchronous?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledShadow?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightReference?`: `HeightReferenceType | undefined` - 高度参考模式。
    - `distanceDisplayCondition?`: `C2 | undefined` - 按距离控制显示区间。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `scale?`: `number | undefined` - 缩放比例。
    - `clampAnimations?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `colorBlendMode?`: `ColorBlendModeType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `colorBlendAmount?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `upAxis?`: `CIMPackageModelUpAxis | "y" | "z" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `explodeSettings?`: `ModelExplodeSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### tileset

- 用途：加载 3D Tiles / BIM / 管线等瓦片数据。
- 签名：`tileset(opt: TilesetOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:590`
- 专项说明：`docs/mapApi/tileset/README.md`
- 运行时补充：`tileset/building` 创建完成后，可在同一 layer handle 上调用 `setRenderMode(mode, settings?)` 切换 `none`、`glow`、`heightRamp`、`heightBands`。
- 点云示例入口：`pointCloud_load`。
- pointCloud 边界：`advSettings.enabledCustomShader`、`bimSettings`、`clippingPolygons`、`enabledClippingPolygons`、`clippingPolygonsInverse` 会被忽略并输出 warning。
- pointCloud 高亮边界：`focus()` / `blur()` 的 feature 高亮链路和 `focusTilesetByGroup()` 不生效。

示例入口：

- `ensurePipeHighlightLayer` — `example/src/apiTest/excavationAnalysis.ts:316`
- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:414`
- `tilesetMaskHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:442`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:148`
- `building_bim_indoor_demo` — `example/src/apiTest/indoorBimDemo.ts:43`
- `ensureLightingSimulationScene` — `example/src/apiTest/lightingSimulation.ts:106`
- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:113`
- `ensureSiteDaylightingOcclusionSample` — `example/src/apiTest/siteDaylightingAnalysis.ts:52`
- `ensureSiteDaylightingAnalysisHandle` — `example/src/apiTest/siteDaylightingAnalysis.ts:84`
- `ensureSmzjBimLayer` — `example/src/apiTest/tileset.ts:24`
- `building_normal` — `example/src/apiTest/tileset.ts:135`
- `building_bimSunlightSample` — `example/src/apiTest/tileset.ts:172`
- `building_tex` — `example/src/apiTest/tileset.ts:212`
- `building_pbr_pure` — `example/src/apiTest/tileset.ts:257`
- `building_texture_glow` — `example/src/apiTest/tileset.ts:293`
- `building_texture_glow_pbr` — `example/src/apiTest/tileset.ts:328`
- `building_texture_heightRamp` — `example/src/apiTest/tileset.ts:369`
- `building_texture_heightBands` — `example/src/apiTest/tileset.ts:403`
- `building_texture_heightBands_pbr` — `example/src/apiTest/tileset.ts:437`
- `building_texture_renderMode_runtime_switch` — `example/src/apiTest/tileset.ts:472`
- `building_flatten` — `example/src/apiTest/tileset.ts:541`
- `pointCloud_load` — `example/src/apiTest/tileset.ts:586`
- `building_custom` — `example/src/apiTest/tileset.ts:660`
- `building_tilt_photography` — `example/src/apiTest/tileset.ts:702`
- `ensureTiltPhotographyRuntimeLayer` — `example/src/apiTest/tileset.ts:779`
- `building_focus` — `example/src/apiTest/tileset.ts:874`
- `building_runtime_color` — `example/src/apiTest/tileset.ts:957`
- `ensureBuildingCoverageDemoLayer` — `example/src/apiTest/tileset.ts:987`
- `building_runtime_clippingPolygons` — `example/src/apiTest/tileset.ts:1140`
- `pipe_focus` — `example/src/apiTest/tileset.ts:1243`
- `pipe_passive_focus` — `example/src/apiTest/tileset.ts:1363`
- `pipe_flow` — `example/src/apiTest/tileset.ts:1471`
- `building_bim` — `example/src/apiTest/tileset.ts:1654`
- `building_bim_second` — `example/src/apiTest/tileset.ts:1750`
- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1786`
- `building_tilt_photography_runtime_transform` — `example/src/apiTest/tileset.ts:787`
- `updateBuildingCoverageOverlayDemo` — `example/src/apiTest/tileset.ts:1013`
- `building_coverage_overlay_clear` — `example/src/apiTest/tileset.ts:1049`
- `building_bim_smzj_explode` — `example/src/apiTest/tileset.ts:1830`
- `building_bim_smzj_restore` — `example/src/apiTest/tileset.ts:1837`
- `ensureDaylightingSample` — `example/src/apiTest/windowDaylightingAnalysis.ts:140`
- `ensureWindowDaylightingAnalysisHandle` — `example/src/apiTest/windowDaylightingAnalysis.ts:168`
- `windowDaylightingAnalysis_analyzeWindow` — `example/src/apiTest/windowDaylightingAnalysis.ts:211`

参数展开：

- `opt`: `TilesetOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<UrlData, TilesetType>` - 数据源与字段映射配置。
    - `data?`: `UrlData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `TilesetType | undefined` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `environmentMapSettings?`: `EnvironmentMapSettings | undefined` - 环境贴图相关配置。
  - `customShaderSettings?`: `CustomShaderSettings | undefined` - 自定义着色器相关配置。
  - `pointCloudSettings?`: `PointCloudSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; groupNames?: Array<string> | undefined; enabledTileStyle?: boolean | undefined; enabledCustomShader?: boolean | undefined; enabledDynamicEnvironmentMap?: boolean | undefined; enabledSilhouettePick?: boolean | undefined; isTranslucent?: boolean | undefined; enabledCustomOffset?: boolean | undefined; customOffset?: CustomOffset | undefined; enabledShadow?: boolean | undefined; maximumScreenSpaceError?: number | undefined; showOutline?: boolean | undefined; outlineColor?: string | undefined; maxFocusIdTextureSize?: number | undefined; preloadFlightDestinations?: boolean | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `groupNames?`: `Array<string> | undefined` - 图层分组名列表；用于批量控制或过滤图层。
    - `enabledTileStyle?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledCustomShader?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledDynamicEnvironmentMap?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledSilhouettePick?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `isTranslucent?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledCustomOffset?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `customOffset?`: `CustomOffset | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledShadow?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maximumScreenSpaceError?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `outlineColor?`: `string | undefined` - 描边颜色。
    - `maxFocusIdTextureSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `preloadFlightDestinations?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `tileStyle`: `{ [key: string]: string; }` - 该字段的具体语义需要结合接口场景理解。
  - `styleSettings`: `{ focusStyle?: FocusStyle | undefined; peripheralStyle?: PeripheralStyle | undefined; }` - 样式相关的附加配置。
    - `focusStyle?`: `FocusStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `peripheralStyle?`: `PeripheralStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `clippingPolygons?`: `string | ClippingPolygonsData | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `enabledClippingPolygons?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `clippingPolygonsInverse?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `bimSettings?`: `BimSettings | undefined` - BIM 模型专用配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### i3s

- 用途：加载 I3S 数据。
- 签名：`i3s(opt: I3sOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:593`

示例入口：

- `building_i3s` — `example/src/apiTest/i3s.ts:15`

参数展开：

- `opt`: `I3sOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<I3sData, unknown>` - 数据源与字段映射配置。
    - `data?`: `I3sData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### s3m

- 用途：加载 S3M 数据。
- 签名：`s3m(opt: S3mOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:596`

示例入口：

- `s3m` — `example/src/apiTest/s3m.ts:17`

参数展开：

- `opt`: `S3mOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<UrlData, unknown>` - 数据源与字段映射配置。
    - `data?`: `UrlData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `advSettings`: `unknown` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### focusTilesetByGroup

- 用途：按分组聚焦 tileset 内对象。
- 签名：`focusTilesetByGroup(opt: FocusTilesetByGroupOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:599`

示例入口：

- `focusTilesetByGroup` — `example/src/apiTest/focusTilesetByGroup.ts:39`

参数展开：

- `opt`: `FocusTilesetByGroupOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `groupName`: `string` - 图层分组名。
  - `idFieldName`: `string` - BIM 节点构件 ID 字段；可选 `objectid` 或 `elementID`，未传时默认返回 `objectid`。
  - `id`: `Array<ElementID>` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。
  - `preserveSourceColor?`: `boolean | undefined` - 是否保留目标当前材质颜色；为 false 时使用 color。
  - `color?`: `string | undefined` - 颜色值。
  - `bloomIntensity?`: `number | undefined` - 对象级泛光强度；0 通常表示关闭泛光，具体范围以对应接口的专项文档为准。
  - `alpha?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

### flowAnalysisToggle

- 用途：切换流向分析相关可视化状态。
- 签名：`flowAnalysisToggle(opt: FlowAnalysisToggleOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:613`

示例入口：

- `flowAnalysisToggle` — `example/src/apiTest/flowAnalysisToggle.ts:13`

参数展开：

- `opt`: `FlowAnalysisToggleOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `enabled?`: `boolean | undefined` - 是否启用当前项。
  - `groupName?`: `string | undefined` - 图层分组名。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### getBimTree

- 用途：获取 BIM tileset 的运行时目录树，适合第三方目录树 UI 接线。
- 签名：`getBimTree(opt: GetBimTreeOptions): Promise<BimTreeResult>`
- 返回：`Promise<BimTreeResult>`
- 源码入口：`lib/NMap/src/index.ts:616`
- 专项说明：`docs/mapApi/getBimTree/README.md`

示例入口：

- `building_bim_indoor_demo` — `example/src/apiTest/indoorBimDemo.ts:86`
- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1789`

参数展开：

- `opt`: `GetBimTreeOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `classifyMode?`: `BimTreeClassifyMode | undefined` - BIM 目录树分类方式；`space` 为 `build -> floor -> structure`，`profession` 为 `build -> structure -> floor`。

### getBimNodeFeatureIds

- 用途：按 BIM 目录树节点获取该节点覆盖的构件 ID 列表。
- 签名：`getBimNodeFeatureIds(opt: GetBimNodeFeatureIdsOptions): Promise<BimNodeFeatureIdsResult>`
- 返回：`Promise<BimNodeFeatureIdsResult>`
- 源码入口：`lib/NMap/src/index.ts:619`
- 专项说明：`docs/mapApi/getBimNodeFeatureIds/README.md`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `GetBimNodeFeatureIdsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `nodeId`: `string` - BIM 目录树节点唯一标识，必须使用 `getBimTree(...)` 返回的原始值。
  - `idFieldName?`: `BimTreeFeatureIdField | undefined` - BIM 节点构件 ID 字段；可选 `objectid` 或 `elementID`，未传时默认返回 `objectid`。

### setBimNodeVisible

- 用途：按 `nodeId` 控制 BIM 目录树节点显隐。
- 签名：`setBimNodeVisible(opt: SetBimNodeVisibleOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:628`
- 专项说明：`docs/mapApi/setBimNodeVisible/README.md`

示例入口：

- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1805`
- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1818`

参数展开：

- `opt`: `SetBimNodeVisibleOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `nodeId`: `string` - BIM 目录树节点唯一标识，必须使用 `getBimTree(...)` 返回的原始值。
  - `visible`: `boolean` - 该字段的具体语义需要结合接口场景理解。

### blurTilesetByGroup

- 用途：按分组虚化或弱化 tileset 对象。
- 签名：`blurTilesetByGroup(opt: BlurTilesetByGroupOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:649`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `BlurTilesetByGroupOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `groupName`: `string` - 图层分组名。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### wms

- 用途：加载 WMS 服务图层。
- 签名：`wms(opt: WmsOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:678`

示例入口：

- `wms` — `example/src/apiTest/wms.ts:17`
- `wms` — `example/src/apiTest/wms.ts:29`

参数展开：

- `opt`: `WmsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `tilingSchemeType?`: `"Geographic" | "WebMercator" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `layers`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `srs?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `minimumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maximumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `tileWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `tileHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `rectArray?`: `[number, number, number, number] | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styles?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### wmts

- 用途：加载 WMTS 服务图层。
- 签名：`wmts(opt: WmtsOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:719`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `WmtsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `tilingSchemeType?`: `"Geographic" | "WebMercator" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `layer?`: `"img" | "cia" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `isBaseLayer?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maximumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `minimumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `{ guiEnabled?: boolean | undefined; brightness?: number | undefined; contrast?: number | undefined; hue?: number | undefined; saturation?: number | undefined; gamma?: number | undefined; alpha?: number | undefined; dayAlpha?: number | undefined; nightAlpha?: number | undefined; colorToAlpha?: string | undefined; colorToAlphaThreshold?: number | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### templateMap

- 用途：加载模板地图。
- 签名：`templateMap(opt: TemplateMapOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:722`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `TemplateMapOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `tilingSchemeType?`: `"Geographic" | "WebMercator" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `minimumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maximumLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `subLevel?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `{ guiEnabled?: boolean | undefined; brightness?: number | undefined; contrast?: number | undefined; hue?: number | undefined; saturation?: number | undefined; gamma?: number | undefined; alpha?: number | undefined; dayAlpha?: number | undefined; nightAlpha?: number | undefined; colorToAlpha?: string | undefined; colorToAlphaThreshold?: number | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### sti

- 用途：加载 STI 数据源。
- 签名：`sti(opt: StiOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:725`

示例入口：

- `sti` — `example/src/apiTest/sti.ts:15`

参数展开：

- `opt`: `StiOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `tileWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `tileHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `diagonalPoints?`: `[C2, C2] | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `isBaseLayer?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

## 交互绘制与事件

### eventType

- 用途：获取可注册的事件枚举，便于与 handle 事件接口配合使用。
- 签名：`get eventType(): typeof EventType`
- 返回：`typeof EventType`
- 源码入口：`lib/NMap/src/index.ts:293`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该成员为 getter，没有直接入参。

### drawRegion

- 用途：启动交互式面绘制。
- 签名：`drawRegion(opt: DrawRegionOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:690`
- 专项说明：`docs/mapApi/drawRegion/README.md`

示例入口：

- `drawRegion` — `example/src/apiTest/drawRegion.ts:49`

参数展开：

- `opt`: `DrawRegionOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"drawRegion" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<DrawRegionStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DrawRegionStyle` - 默认样式；没有命中其他样式键时使用。
      - `pointStyle?`: `{ pixelSize?: number | undefined; color?: string | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `regionStyle?`: `{ surfaceColor: string; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ simpleMode?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### drawLine

- 用途：启动交互式线绘制。
- 签名：`drawLine(opt: DrawLineOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:694`
- 专项说明：`docs/mapApi/drawLine/README.md`

示例入口：

- `startDrawLine` — `example/src/apiTest/drawLine.ts:12`
- `drawLine` — `example/src/apiTest/drawLine.ts:57`
- `drawLine_singleSegment` — `example/src/apiTest/drawLine.ts:99`

参数展开：

- `opt`: `DrawLineOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"drawLine" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<DrawLineStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DrawLineStyle` - 默认样式；没有命中其他样式键时使用。
      - `pointStyle?`: `{ pixelSize?: number | undefined; color?: string | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ simpleMode?: boolean | undefined; singleSegmentMode?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `singleSegmentMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### drawPoint

- 用途：启动交互式点绘制。
- 签名：`drawPoint(opt: DrawPointOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:698`
- 专项说明：`docs/mapApi/drawPoint/README.md`

示例入口：

- `drawPoint` — `example/src/apiTest/drawPoint.ts:32`

参数展开：

- `opt`: `DrawPointOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"drawPoint" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<DrawPointStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DrawPointStyle` - 默认样式；没有命中其他样式键时使用。
      - `pointStyle?`: `{ pixelSize?: number | undefined; color?: string | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ simpleMode?: boolean | undefined; showTip?: boolean | undefined; multiPointEnable?: boolean | undefined; addPointCursor?: string | undefined; confirmCursor?: string | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `multiPointEnable?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### drawCircle

- 用途：启动交互式圆绘制。
- 签名：`drawCircle(opt: DrawCircleOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:702`

示例入口：

- `drawCircle` — `example/src/apiTest/drawCircle.ts:35`

参数展开：

- `opt`: `DrawCircleOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"drawCircle" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<DrawCircleStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DrawCircleStyle` - 默认样式；没有命中其他样式键时使用。
  - `advSettings`: `{ simpleMode?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### drawRectangle

- 用途：启动交互式矩形绘制。
- 签名：`drawRectangle(opt: DrawRectangleOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:705`

示例入口：

- `drawRectangle` — `example/src/apiTest/drawRectangle.ts:29`

参数展开：

- `opt`: `DrawRectangleOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"drawRectangle" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<DrawRectangleStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `DrawRectangleStyle` - 默认样式；没有命中其他样式键时使用。
  - `advSettings`: `{ simpleMode?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### globeEvent

- 用途：监听地球表面的点击、拾取与坐标返回。
- 签名：`globeEvent(opt: GlobeEventOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:716`
- 专项说明：`docs/mapApi/globeEvent/README.md`

示例入口：

- `detection_radarDetection` — `example/src/apiTest/detection.ts:86`
- `globeEvent_leftClick` — `example/src/apiTest/globeEvent.ts:17`
- `globeEvent_leftClick` — `example/src/apiTest/globeEvent.ts:25`
- `globeEvent_leftClick_picking` — `example/src/apiTest/globeEvent.ts:37`
- `globeEvent_leftClick_focus` — `example/src/apiTest/globeEvent.ts:50`
- `globeEvent_mouseMove` — `example/src/apiTest/globeEvent.ts:71`
- `globeEvent_cameraMoveEnd` — `example/src/apiTest/globeEvent.ts:80`
- `setHeatmapGroundGlobeEventEnabled` — `example/src/apiTest/heatmap.ts:22`
- `heatmap_ground` — `example/src/apiTest/heatmap.ts:4067`
- `htmlMarker_interaction` — `example/src/apiTest/htmlMarker.ts:1117`

参数展开：

- `opt`: `GlobeEventOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `mouseMoveThrottleLimit`: `number` - 鼠标移动事件节流阈值。
  - `type?`: `EventType | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `enabledPicking?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `needProperties?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `callback?`: `CustomFunction | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

## 相机与视角控制

### flyTo

- 用途：让相机飞行到指定位置或范围。
- 签名：`flyTo(opt: FlyToOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:731`
- 专项说明：`docs/mapApi/flyTo/README.md`

示例入口：

- `flyToBeiDouGridClickInteractionScene` — `example/src/apiTest/beiDouGrid.ts:991`
- `beiDouGridVisualReferenceGreen` — `example/src/apiTest/beiDouGrid.ts:1943`
- `beiDouGridClickInteraction` — `example/src/apiTest/beiDouGrid.ts:1004`
- `beiDouGridClickColumnFocus` — `example/src/apiTest/beiDouGrid.ts:1021`
- `moveToTarget` — `example/src/apiTest/cimPackage.ts:674`
- `cimPackage_facade_to_household_debug` — `example/src/apiTest/cimPackage.ts:890`
- `cimPackage_facade_to_household_trace_debug` — `example/src/apiTest/cimPackage.ts:987`
- `flyToHouseholdObservationPoint` — `example/src/apiTest/cimPackage.ts:685`
- `flyToHouseholdObservationPoint` — `example/src/apiTest/cimPackage.ts:695`
- `createClassifiedField` — `example/src/apiTest/classifiedField.ts:27`
- `classifiedField_explicitBreaks` — `example/src/apiTest/classifiedField.ts:39`
- `classifiedField_autoBreaks` — `example/src/apiTest/classifiedField.ts:65`
- `classifiedField_flipY` — `example/src/apiTest/classifiedField.ts:91`
- `flyToExcavationRegressionScene` — `example/src/apiTest/excavationAnalysis.ts:249`
- `flyToPipeHighlightScene` — `example/src/apiTest/excavationAnalysis.ts:262`
- `drawExcavationRegression` — `example/src/apiTest/excavationAnalysis.ts:350`
- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:433`
- `tilesetMaskHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:461`
- `flyTo` — `example/src/apiTest/flyTo.ts:70`
- `focusTilesetByGroup` — `example/src/apiTest/focusTilesetByGroup.ts:11`
- `geoAnchor_normal` — `example/src/apiTest/geoAnchor.ts:31`
- `geoAnchor_update` — `example/src/apiTest/geoAnchor.ts:62`
- `ensureLightingSimulationView` — `example/src/apiTest/lightingSimulation.ts:99`
- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:114`
- `lockOn_cross` — `example/src/apiTest/lockOn.ts:12`
- `lockOn_multi` — `example/src/apiTest/lockOn.ts:45`
- `smoke_color_compare` — `example/src/apiTest/particle.ts:96`
- `pipeSegment` — `example/src/apiTest/pipeSegment.ts:49`
- `region_drill_down` — `example/src/apiTest/region.ts:893`
- `sti` — `example/src/apiTest/sti.ts:16`
- `terrain` — `example/src/apiTest/terrain.ts:14`
- `terrain` — `example/src/apiTest/terrain.ts:28`
- `terrainExaggeration` — `example/src/apiTest/terrainExaggeration.ts:17`
- `building_texture_glow_pbr` — `example/src/apiTest/tileset.ts:329`
- `building_tilt_photography` — `example/src/apiTest/tileset.ts:736`
- `building_focus` — `example/src/apiTest/tileset.ts:898`
- `building_runtime_color` — `example/src/apiTest/tileset.ts:959`
- `building_runtime_clippingPolygons` — `example/src/apiTest/tileset.ts:1141`
- `pipe_focus` — `example/src/apiTest/tileset.ts:1280`
- `pipe_passive_focus` — `example/src/apiTest/tileset.ts:1378`
- `pipe_flow` — `example/src/apiTest/tileset.ts:1485`
- `viewshedAnalysis_withPositions_showObserverPoint` — `example/src/apiTest/viewshedAnalysis.ts:54`
- `viewshedAnalysis_withPositions` — `example/src/apiTest/viewshedAnalysis.ts:87`
- `visibilityAnalysis_withPositions` — `example/src/apiTest/visibilityAnalysis.ts:69`

参数展开：

- `opt`: `FlyToOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `radiusFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `latOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `height?`: `number | undefined` - 高度。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `heading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `range?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `roll?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。
  - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。

### lookAt

- 用途：让相机朝向指定目标观察。
- 签名：`lookAt(opt: LookAtOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:734`
- 专项说明：`docs/mapApi/lookAt/README.md`

示例入口：

- `camera_unlockCamera` — `example/src/apiTest/camera.ts:7`

参数展开：

- `opt`: `LookAtOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `releaseView?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `radiusFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `heightOffset?`: `number | undefined` - 整体高度偏移。
  - `height?`: `number | undefined` - 高度。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `heading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `range?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `roll?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。
  - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。

### zoomToExtent

- 用途：定位到给定包围范围。
- 签名：`zoomToExtent(opt: ZoomToExtentOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:743`
- 专项说明：`docs/mapApi/zoomToExtent/README.md`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `ZoomToExtentOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `minX?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `minY?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maxX?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maxY?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### getTopDownViewExtent

- 用途：获取当前俯视视角下的地图范围。
- 签名：`getTopDownViewExtent(opt?: { sceneID?: string | undefined; } | undefined): Promise<GetMapExtentResult>`
- 返回：`Promise<GetMapExtentResult>`
- 源码入口：`lib/NMap/src/index.ts:749`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt?`: `{ sceneID?: string | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。

### switchSkyBox

- 用途：切换天空盒配置。
- 签名：`switchSkyBox(opt: SkyBoxConfig): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:755`
- 专项说明：`docs/mapApi/switchSkyBox/README.md`

示例入口：

- `sceneLightEffects_sunMoon` — `example/src/apiTest/sceneLightEffects.ts:21`
- `switchSkyBox` — `example/src/apiTest/switchSkyBox.ts:10`

参数展开：

- `opt`: `SkyBoxConfig` - 该字段的具体语义需要结合接口场景理解。
  - `enabled?`: `boolean | null | undefined` - 是否启用当前项。
  - `backgroundColor?`: `string | undefined` - 背景颜色。
  - `mode?`: `"none" | "cubemap" | "hdr" | "ktx2" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `cubemapFolder?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `cubemapExt?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `hdrSource?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `ktx2Source?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `faceSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `exposure?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `saturation?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `toneMapping?`: `"aces" | "reinhard" | "reinhardLuminance" | "uncharted2" | "linear" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltMode?`: `"cubemap" | "hdr" | "ktx2" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltCubemapFolder?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltCubemapExt?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltHdrSource?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltKtx2Source?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltExposure?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `highAltSaturation?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `transitionMinHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `transitionMaxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `transitionEasing?`: `"linear" | "smooth" | "smoother" | "easeIn" | "easeOut" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### getCameraDetail

- 用途：获取当前相机参数与位置详情。
- 签名：`getCameraDetail(opt?: (Omit<CameraDetailOptions, "type"> & { type?: "object" | undefined; }) | undefined): Promise<CameraDetail_objectType>`
- 返回：`Promise<CameraDetail_objectType>`
- 源码入口：`lib/NMap/src/index.ts:761`

示例入口：

- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:112`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:207`

参数展开：

- `opt?`: `(Omit<CameraDetailOptions, "type"> & { type?: "object" | undefined; }) | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### lockOn

- 用途：锁定跟踪目标或目标效果。
- 签名：`lockOn(opt?: LockOnOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:773`
- 专项说明：`docs/mapApi/lockOn/README.md`

示例入口：

- `lockOn_cross` — `example/src/apiTest/lockOn.ts:20`
- `lockOn_multi` — `example/src/apiTest/lockOn.ts:53`

参数展开：

- `opt?`: `LockOnOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### surfaceTranslucency

- 用途：获取或设置地表透明度。
- 签名：`surfaceTranslucency(opt?: SurfaceTranslucencyOptions | undefined): Promise<number>`
- 返回：`Promise<number>`
- 源码入口：`lib/NMap/src/index.ts:780`
- 专项说明：`docs/mapApi/surfaceTranslucency/README.md`

示例入口：

- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:410`
- `focusTilesetByGroup` — `example/src/apiTest/focusTilesetByGroup.ts:7`
- `pipe_focus` — `example/src/apiTest/tileset.ts:1171`
- `pipe_passive_focus` — `example/src/apiTest/tileset.ts:1293`
- `pipe_flow` — `example/src/apiTest/tileset.ts:1401`

参数展开：

- `opt?`: `SurfaceTranslucencyOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### switchAutoTranslucency

- 用途：切换自动地透逻辑。
- 签名：`switchAutoTranslucency(opt?: SwitchAutoTranslucencyOptions | undefined): Promise<number>`
- 返回：`Promise<number>`
- 源码入口：`lib/NMap/src/index.ts:786`
- 专项说明：`docs/mapApi/switchAutoTranslucency/README.md`

示例入口：

- `switchAutoTranslucency` — `example/src/apiTest/switchAutoTranslucency.ts:11`

参数展开：

- `opt?`: `SwitchAutoTranslucencyOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### setView

- 用途：直接设置当前视角。
- 签名：`setView(opt?: SetViewOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:814`

示例入口：

- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:113`
- `water_ocean` — `example/src/apiTest/water.ts:58`
- `water_default` — `example/src/apiTest/water.ts:177`

参数展开：

- `opt?`: `SetViewOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### setCameraLimit

- 用途：设置相机活动约束。
- 签名：`setCameraLimit(opt: CameraConfig & Omit<BasicMapAPI, "layerName">): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:817`

示例入口：

- `setCameraLimit` — `example/src/apiTest/setCameraLimit.ts:22`

参数展开：

- `opt`: `CameraConfig & Omit<BasicMapAPI, "layerName">` - 该字段的具体语义需要结合接口场景理解。

### setCameraFrustum

- 用途：设置相机视锥参数。
- 签名：`setCameraFrustum(opt: SetCameraFrustumOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:820`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt`: `SetCameraFrustumOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `fov?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `aspectRatio?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `near?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `far?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

### executeFlightRoute

- 用途：执行预设飞行路线。
- 签名：`executeFlightRoute(opt?: FlightOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:832`

示例入口：

- `executeFlightRoute` — `example/src/apiTest/executeFlightRoute.ts:9`
- `flightRoute` — `example/src/apiTest/flightRoute.ts:53`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:196`

参数展开：

- `opt?`: `FlightOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

## 分析、特效与工具

### classifiedField

- 用途：绘制固定高度分类色块标量场。
- 签名：`classifiedField(opt: ClassifiedFieldOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:496`
- 专项说明：`docs/mapApi/classifiedField/README.md`

示例入口：

- `createClassifiedField` — `example/src/apiTest/classifiedField.ts:31`
- `classifiedField_explicitBreaks` — `example/src/apiTest/classifiedField.ts:39`
- `classifiedField_autoBreaks` — `example/src/apiTest/classifiedField.ts:65`
- `classifiedField_flipY` — `example/src/apiTest/classifiedField.ts:91`

参数展开：

- `opt`: `ClassifiedFieldOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `ClassifiedFieldDataSettings` - 数据源与字段映射配置。
    - `flipY?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `data?`: `ClassifiedFieldData | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `geometrySettings`: `ClassifiedFieldGeometrySettings` - 该字段的具体语义需要结合接口场景理解。
    - `startLon`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `startLat`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `endLon`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `endLat`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `nx`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `ny`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `dx?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `dy?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styleSettings`: `ClassifiedFieldStyleSettings` - 样式相关的附加配置。
    - `classBreaks`: `ClassifiedFieldExplicitClassBreaks | ClassifiedFieldAutoClassBreaks` - 该字段的具体语义需要结合接口场景理解。
    - `colorScale`: `Array<ColorScaleItem>` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `ClassifiedFieldAdvSettings | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### excavationAnalysis

- 用途：执行开挖分析。
- 签名：`excavationAnalysis(opt: ExcavationAnalysisOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:502`
- 专项说明：`docs/mapApi/excavationAnalysis/README.md`

示例入口：

- `drawExcavationRegression` — `example/src/apiTest/excavationAnalysis.ts:328`
- `excavationAnalysis` — `example/src/apiTest/excavationAnalysis.ts:383`
- `excavationAnalysis_multiRegionDepth` — `example/src/apiTest/excavationAnalysis.ts:392`
- `excavationAnalysis_holeRegion` — `example/src/apiTest/excavationAnalysis.ts:401`

参数展开：

- `opt`: `ExcavationAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<ExcavationFeatureCollection | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `ExcavationFeatureCollection | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<ExcavationAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `ExcavationAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
      - `wallType?`: `"pureColor" | "texture" | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `texture?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `color?`: `string | undefined` - 颜色值。
      - `edgeSampleDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; clippingGroups?: Array<string> | undefined; asynConstruction?: boolean | undefined; depth?: number | undefined; boundWidth?: number | undefined; boundColor?: string | undefined; useGammaCorrect?: boolean | undefined; flatEnabled?: boolean | undefined; transparencyEnabled?: boolean | undefined; autoZoom?: boolean | undefined; autoZoomHeading?: number | undefined; autoZoomPitch?: number | undefined; autoZoomRange?: number | undefined; useGLobeStencil?: boolean | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `clippingGroups?`: `Array<string> | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `depth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `flatEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `transparencyEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoom?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomHeading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomRange?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGLobeStencil?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### lightingSimulation

- 用途：执行局部灯光模拟覆盖。
- 签名：`lightingSimulation(opt: LightingSimulationOptions): Promise<Layer & LightingSimulationHandle>`
- 返回：`Promise<Layer & LightingSimulationHandle>`
- 源码入口：`lib/NMap/src/index.ts:537`
- 专项说明：`docs/mapApi/lightingSimulation/README.md`

示例入口：

- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:126`
- `lightingSimulation_point` — `example/src/apiTest/lightingSimulation.ts:137`
- `lightingSimulation_spot` — `example/src/apiTest/lightingSimulation.ts:157`
- `lightingSimulation_night` — `example/src/apiTest/lightingSimulation.ts:179`
- `lightingSimulation_nightLightIntensity` — `example/src/apiTest/lightingSimulation.ts:215`

参数展开：

- `opt`: `LightingSimulationOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<Array<LightingSimulationData>, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<LightingSimulationData> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<LightingSimulationStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `LightingSimulationStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `intensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `innerRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `outerRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `innerAngle?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `outerAngle?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `range?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `modelStyle?`: `LightingSimulationModelStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings?`: `LightingSimulationAdvSettings | undefined` - 高级行为配置。
    - `enabledNightMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `nightLightIntensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledModel?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `modelUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxLightCount?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showDebugRange?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### crossSectionalAnalysis

- 用途：执行横截面分析。
- 签名：`crossSectionalAnalysis(opt: CrossSectionalAnalysisOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:561`

示例入口：

- `CrossSectionalAnalysis` — `example/src/apiTest/crossSectionalAnalysis.ts:46`

参数展开：

- `opt`: `CrossSectionalAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings?`: `DataSettings<CrossSectionalAnalysisData | undefined, unknown> | undefined` - 数据源与字段映射配置。
  - `analysisDisplaySettings`: `{ verticalTextColor?: string | undefined; horizontalTextColor?: string | undefined; lineWidth?: number | undefined; verticalLineColor?: string | undefined; horizontalLineColor?: string | undefined; unitColor?: string | undefined; offsetX?: number | undefined; offsetY?: number | undefined; colorIntensity?: number | undefined; expandAllInfo?: boolean | undefined; verticalOffset?: number | undefined; horizontalOffset?: number | undefined; pointPropertyFields?: CrossSectionalAnalysisFields | undefined; } & TextStyle` - 该字段的具体语义需要结合接口场景理解。
  - `excavationSettings`: `ExcavationSettings` - 该字段的具体语义需要结合接口场景理解。
    - `wallType?`: `"pureColor" | "texture" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texture?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `depth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `distance?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `edgeSampleDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `excavationDepthOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styleMapping`: `StyleMapping<CrossSectionalAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `CrossSectionalAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; propertyIdField?: string | undefined; pickGroupName?: string | undefined; asynConstruction?: boolean | undefined; useGammaCorrect?: boolean | undefined; autoZoom?: boolean | undefined; autoZoomPitch?: number | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `propertyIdField?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `pickGroupName?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoom?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### longitudinalSectionalAnalysis

- 用途：执行纵断面分析。
- 签名：`longitudinalSectionalAnalysis(opt: LongitudinalSectionalAnalysisOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:564`

示例入口：

- `LongitudinalSectionalAnalysis` — `example/src/apiTest/longitudinalSectionalAnalysis.ts:35`

参数展开：

- `opt`: `LongitudinalSectionalAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings?`: `{ data: FeatureCollection<MultiLineString | LineString, AnalysisPointPropertiesLSA>; } | undefined` - 数据源与字段映射配置。
  - `analysisDisplaySettings`: `{ lineWidth?: number | undefined; lineColor?: string | undefined; textColor?: string | undefined; textBackgroundEnabled?: boolean | undefined; textBackgroundColor?: string | undefined; offsetPoint?: number | undefined; offsetLine?: number | undefined; linePropertyFields?: LongitudinalSectionalAnalysisFields | undefined; pointInfoOffset?: number | undefined; } & TextStyle` - 该字段的具体语义需要结合接口场景理解。
  - `excavationSettings`: `ExcavationSettings` - 该字段的具体语义需要结合接口场景理解。
    - `wallType?`: `"pureColor" | "texture" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `texture?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `color?`: `string | undefined` - 颜色值。
    - `depth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `distance?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `boundColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `edgeSampleDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `excavationDepthOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; asynConstruction?: boolean | undefined; useGammaCorrect?: boolean | undefined; clampToGround?: boolean | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `useGammaCorrect?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `clampToGround?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### detection

- 用途：执行探测/侦测类可视化。
- 签名：`detection(opt: DetectionOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:658`

示例入口：

- `detection_radarDetection` — `example/src/apiTest/detection.ts:74`
- `detection_radarDetection_trace` — `example/src/apiTest/detection.ts:891`

参数展开：

- `opt`: `DetectionOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<C3, unknown>` - 数据源与字段映射配置。
    - `data?`: `C3 | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleSettings`: `DetectionStyle` - 样式相关的附加配置。
    - `baseColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `ringColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `geometrySettings`: `DetectionGeometrySettings` - 该字段的具体语义需要结合接口场景理解。
    - `length?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `topRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `bottomRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `slices?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightOffset?`: `number | undefined` - 整体高度偏移。
  - `modelSettings?`: `DetectionModelSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ radius?: number | undefined; duration?: number | undefined; enabledModel?: boolean | undefined; }` - 高级行为配置。
    - `radius?`: `number | undefined` - 半径或聚类半径，具体含义取决于接口。
    - `duration?`: `number | undefined` - 动画持续时间。
    - `enabledModel?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### globeImageryFocus

- 用途：聚焦底图影像区域或范围。
- 签名：`globeImageryFocus(opt: GlobeImageryFocusOptions): Promise<EffectLayer>`
- 返回：`Promise<EffectLayer>`
- 源码入口：`lib/NMap/src/index.ts:673`

示例入口：

- `effect_globeImageryFocus` — `example/src/apiTest/effect.ts:108`
- `effect_globeImageryFocus` — `example/src/apiTest/effect.ts:118`
- `effect_globeImageryFocusFalloffOverlay` — `example/src/apiTest/effect.ts:128`
- `effect_globeImageryClipping` — `example/src/apiTest/effect.ts:156`

参数展开：

- `opt`: `GlobeImageryFocusOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `mode?`: `GlobeImageryFocusMode | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `dataSettings?`: `DataSettings<Array<GlobeImageryFocusData>, unknown> | undefined` - 数据源与字段映射配置。
  - `polygonSettings?`: `GlobeImageryFocusPolygonSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styleMapping?`: `StyleMapping<GlobeImageryFocusStyle> | undefined` - 样式映射表；根据样式键把数据映射到不同样式对象。
  - `advSettings?`: `{ guiEnabled?: boolean | undefined; darkness?: number | undefined; handsMarkerEnabled?: boolean | undefined; falloff?: GlobeImageryFocusFalloffSettings | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### effect

- 用途：启用后处理或空间特效。
- 签名：`effect(opt: EffectOptions): Promise<EffectLayer> | undefined`
- 返回：`Promise<EffectLayer> | undefined`
- 源码入口：`lib/NMap/src/index.ts:789`
- 专项说明：`docs/mapApi/effect/README.md`

示例入口：

- `effect_depthOfField` — `example/src/apiTest/effect.ts:21`
- `effect_vignette` — `example/src/apiTest/effect.ts:54`
- `effect_softTransition` — `example/src/apiTest/effect.ts:177`
- `effect_skyline` — `example/src/apiTest/effect.ts:191`
- `effect_skyline_updateStyle` — `example/src/apiTest/effect.ts:198`
- `effect_skyline_getResult` — `example/src/apiTest/effect.ts:223`
- `effect_skyline_getResult_preserveScene` — `example/src/apiTest/effect.ts:246`
- `effect_postScanSweep` — `example/src/apiTest/effect.ts:307`
- `effect_postScanPulse` — `example/src/apiTest/effect.ts:330`
- `effect_postSpotlight` — `example/src/apiTest/effect.ts:355`
- `effect_colorToneFilter` — `example/src/apiTest/effect.ts:375`
- `effect_vignetteColorFilter` — `example/src/apiTest/effect.ts:399`
- `effect_sharpen` — `example/src/apiTest/sharpen.ts:15`
- `videoOverlay` — `example/src/apiTest/videoOverlay.ts:152`

参数展开：

- `opt`: `EffectOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `name`: `EffectType` - 该字段的具体语义需要结合接口场景理解。
  - `uniforms`: `{ [k: string]: string | number | boolean | Array<number> | Color | HTMLVideoElement | undefined; }` - 该字段的具体语义需要结合接口场景理解。
  - `enabled?`: `boolean | undefined` - 是否启用当前项。
  - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### sceneTransition

- 用途：执行场景过渡特效。
- 签名：`sceneTransition(opt: SceneTransitionOptions): Promise<SceneTransitionOptions>`
- 返回：`Promise<SceneTransitionOptions>`
- 源码入口：`lib/NMap/src/index.ts:800`

示例入口：

- `region_drill_down` — `example/src/apiTest/region.ts:876`
- `sceneTransition` — `example/src/apiTest/sceneTransition.ts:10`

参数展开：

- `opt`: `SceneTransitionOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `scale?`: `number | undefined` - 缩放比例。
  - `type?`: `"" | "in" | "out" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### geoAnchor

- 用途：创建地理锚点图层。
- 签名：`geoAnchor(opt: GeoAnchorOptions): Promise<GeoAnchorLayer>`
- 返回：`Promise<GeoAnchorLayer>`
- 源码入口：`lib/NMap/src/index.ts:804`
- 专项说明：`docs/mapApi/geoAnchor/README.md`

示例入口：

- `bindCimSemanticDataLeftClick` — `example/src/apiTest/cimSemanticData.ts:189`
- `cimSemanticData_buildingFacadeAutoPromote` — `example/src/apiTest/cimSemanticData.ts:242`
- `cimSemanticData_buildingFacadeStyled` — `example/src/apiTest/cimSemanticData.ts:293`
- `add` — `example/src/apiTest/geoAnchor.ts:19`
- `geoAnchor_normal` — `example/src/apiTest/geoAnchor.ts:39`
- `geoAnchor_normal` — `example/src/apiTest/geoAnchor.ts:40`
- `geoAnchor_normal` — `example/src/apiTest/geoAnchor.ts:41`
- `geoAnchor_normal` — `example/src/apiTest/geoAnchor.ts:51`
- `geoAnchor_update` — `example/src/apiTest/geoAnchor.ts:70`
- `geoAnchor_update` — `example/src/apiTest/geoAnchor.ts:75`
- `marker_event` — `example/src/apiTest/marker.ts:1472`

参数展开：

- `opt`: `GeoAnchorOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `geoPosition?`: `[number, number, (number | undefined)?] | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ heightMode?: GeoAnchorHeightMode | undefined; enabledTransition?: boolean | undefined; horizontalAlignment?: "center" | "left" | "right" | undefined; verticalAlignment?: "center" | "top" | "bottom" | undefined; leftOffset?: number | undefined; topOffset?: number | undefined; }` - 高级行为配置。
    - `heightMode?`: `GeoAnchorHeightMode | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledTransition?`: `boolean | undefined` - 是否启用平滑过渡。
    - `horizontalAlignment?`: `"center" | "left" | "right" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `verticalAlignment?`: `"center" | "top" | "bottom" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `leftOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `topOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### focus

- 用途：聚焦指定要素。
- 签名：`focus(opt: ElementFocusOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:808`

示例入口：

- `beiDouGrid` — `example/src/apiTest/beiDouGrid.ts:183`
- `beiDouGridByCodeData` — `example/src/apiTest/beiDouGrid.ts:276`
- `beiDouGridFocusRangeOffset` — `example/src/apiTest/beiDouGrid.ts:371`
- `beiDouGridFocusRangeOffset` — `example/src/apiTest/beiDouGrid.ts:383`
- `beiDouGridByCoordLevelData` — `example/src/apiTest/beiDouGrid.ts:506`
- `beiDouGridFocus` — `example/src/apiTest/beiDouGrid.ts:888`
- `focusNext` — `example/src/apiTest/beiDouGrid.ts:1052`
- `tickCB` — `example/src/apiTest/beiDouGrid.ts:1340`
- `tickCB` — `example/src/apiTest/beiDouGrid.ts:1464`
- `beiDouGridShaderOutlineControls` — `example/src/apiTest/beiDouGrid.ts:1521`
- `beiDouGridLabelDisabled` — `example/src/apiTest/beiDouGrid.ts:1632`
- `beiDouGridLabelDeferred` — `example/src/apiTest/beiDouGrid.ts:1699`
- `beiDouGridFocusHud` — `example/src/apiTest/beiDouGrid.ts:1847`
- `beiDouGridFocusPulse` — `example/src/apiTest/beiDouGrid.ts:1933`
- `beiDouGridVisualReferenceGreen` — `example/src/apiTest/beiDouGrid.ts:2050`
- `beiDouGridVisualReferenceGreen` — `example/src/apiTest/beiDouGrid.ts:2056`
- `beiDouGridClickColumnFocus` — `example/src/apiTest/beiDouGrid.ts:1067`
- `tickCallBack1` — `example/src/apiTest/deZhou.ts:4104`
- `tickCallBack2` — `example/src/apiTest/deZhou.ts:4127`
- `tickCallBack3` — `example/src/apiTest/deZhou.ts:4149`
- `tickCallBack4` — `example/src/apiTest/deZhou.ts:4171`
- `tickCallBack5` — `example/src/apiTest/deZhou.ts:4193`
- `tickCallBack7` — `example/src/apiTest/deZhou.ts:4215`
- `tickCallBack8` — `example/src/apiTest/deZhou.ts:4237`
- `tickCallBack9` — `example/src/apiTest/deZhou.ts:4281`
- `tickCallBack10` — `example/src/apiTest/deZhou.ts:4303`
- `tickCallBack11` — `example/src/apiTest/deZhou.ts:4325`
- `tickCallBack12` — `example/src/apiTest/deZhou.ts:4347`
- `animationTickCacllBack` — `example/src/apiTest/deZhou.ts:4819`
- `callback` — `example/src/apiTest/globeEvent.ts:57`
- `focusToLayerElement` — `example/src/apiTest/layerOperation.ts:16`
- `line_focus` — `example/src/apiTest/line.ts:299`
- `marker_effect` — `example/src/apiTest/marker.ts:277`
- `marker_focus` — `example/src/apiTest/marker.ts:417`
- `marker_focus` — `example/src/apiTest/marker.ts:426`
- `region_normal` — `example/src/apiTest/region.ts:94`
- `building_focus` — `example/src/apiTest/tileset.ts:888`
- `pipe_passive_focus` — `example/src/apiTest/tileset.ts:1388`
- `tickCacllBack1` — `example/src/apiTest/trace.ts:6690`
- `tickCacllBack2` — `example/src/apiTest/trace.ts:6703`

参数展开：

- `opt`: `ElementFocusOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `id`: `Array<ElementID>` - 该字段的具体语义需要结合接口场景理解。
  - `reset?`: `boolean | undefined` - 是否重置当前状态。
  - `isClickTriggered?`: `boolean | undefined` - 聚焦时是否同步触发点击事件。
  - `zoom?`: `boolean | undefined` - 是否在聚焦时同时执行定位。
  - `boundingSphereRadius?`: `number | undefined` - 计算包围球时附加的半径。
  - `rangeOffset?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `heading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `range?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

### blur

- 用途：取消聚焦或失焦当前要素。
- 签名：`blur(opt?: { sceneID?: string | undefined; } | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:811`

示例入口：

- `callback` — `example/src/apiTest/globeEvent.ts:62`
- `callback` — `example/src/apiTest/htmlMarker.ts:1123`
- `building_focus` — `example/src/apiTest/tileset.ts:892`

参数展开：

- `opt?`: `{ sceneID?: string | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。

### screenshot

- 用途：截取当前场景画面。
- 签名：`screenshot(opt?: ScreenshotOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:823`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt?`: `ScreenshotOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### visibilityAnalysis

- 用途：执行通视分析。
- 签名：`visibilityAnalysis(opt?: VisibilityAnalysisOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:835`

示例入口：

- `visibilityAnalysis` — `example/src/apiTest/visibilityAnalysis.ts:31`
- `visibilityAnalysis_withPositions` — `example/src/apiTest/visibilityAnalysis.ts:66`

参数展开：

- `opt?`: `VisibilityAnalysisOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### measureDistance

- 用途：启动测距工具。
- 签名：`measureDistance(opt?: MeasureDistanceToolOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:838`

示例入口：

- `measureDistance` — `example/src/apiTest/measureDistance.ts:24`
- `measureDistance_multi_A` — `example/src/apiTest/measureDistance.ts:40`
- `measureDistance_multi_B` — `example/src/apiTest/measureDistance.ts:45`
- `measureDistance_withGroup` — `example/src/apiTest/measureDistance.ts:58`

参数展开：

- `opt?`: `MeasureDistanceToolOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### measureArea

- 用途：启动测面工具。
- 签名：`measureArea(opt?: MeasureAreaToolOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:841`

示例入口：

- `measureArea` — `example/src/apiTest/measureArea.ts:14`
- `measureArea_multi_A` — `example/src/apiTest/measureArea.ts:29`
- `measureArea_multi_B` — `example/src/apiTest/measureArea.ts:33`
- `measureArea_withGroup` — `example/src/apiTest/measureArea.ts:45`

参数展开：

- `opt?`: `MeasureAreaToolOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### measureHeight

- 用途：启动测高工具。
- 签名：`measureHeight(): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:853`

示例入口：

- `measureHeight` — `example/src/apiTest/measureHeight.ts:9`

参数展开：

该方法没有直接入参。

### splitView

- 用途：创建分屏/卷帘视图。
- 签名：`splitView(opt?: SplitViewOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:859`

示例入口：

- `splitView` — `example/src/apiTest/splitView.ts:10`

参数展开：

- `opt?`: `SplitViewOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### particle

- 用途：绘制粒子效果。
- 签名：`particle(opt?: ParticleOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:862`

示例入口：

- `gas_diffusion` — `example/src/apiTest/particle.ts:34`
- `smoke_color_compare` — `example/src/apiTest/particle.ts:70`
- `smoke_color_compare` — `example/src/apiTest/particle.ts:83`
- `rain_particle` — `example/src/apiTest/particle.ts:132`
- `snow_particle` — `example/src/apiTest/particle.ts:162`

参数展开：

- `opt?`: `ParticleOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### ringScan

- 用途：绘制环扫效果。
- 签名：`ringScan(opt?: RingScanOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:865`

示例入口：

- `scanRing` — `example/src/apiTest/ringScan.ts:52`

参数展开：

- `opt?`: `RingScanOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### collisionAnalysis

- 用途：执行碰撞分析。
- 签名：`collisionAnalysis(opt?: CollisionAnalysisOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:868`

示例入口：

- `collisionAnalysis` — `example/src/apiTest/collisionAnalysis.ts:45`

参数展开：

- `opt?`: `CollisionAnalysisOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### viewshedAnalysis

- 用途：执行可视域分析。
- 签名：`viewshedAnalysis(opt?: ViewshedAnalysisOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:871`

示例入口：

- `viewshedAnalysis` — `example/src/apiTest/viewshedAnalysis.ts:26`
- `viewshedAnalysis_withPositions_showObserverPoint` — `example/src/apiTest/viewshedAnalysis.ts:52`
- `viewshedAnalysis_withPositions` — `example/src/apiTest/viewshedAnalysis.ts:85`

参数展开：

- `opt?`: `ViewshedAnalysisOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### viewFrustum

- 用途：绘制或分析视锥体。
- 签名：`viewFrustum(opt?: ViewFrustumOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:874`
- 专项说明：`docs/mapApi/viewFrustum/README.md`

示例入口：

- `viewFrustum_normal` — `example/src/apiTest/viewFrustum.ts:64`
- `viewFrustum_update` — `example/src/apiTest/viewFrustum.ts:100`
- `viewFrustum_video` — `example/src/apiTest/viewFrustum.ts:170`

参数展开：

- `opt?`: `ViewFrustumOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### vectorVideoProjection

- 用途：执行矢量视频投影。
- 签名：`vectorVideoProjection(opt?: VectorVideoProjectionOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:877`

示例入口：

- `vectorVideoProjection_historical` — `example/src/apiTest/vectorVideoProjection.ts:91`
- `vectorVideoProjection_chunkData` — `example/src/apiTest/vectorVideoProjection.ts:201`
- `vectorVideoProjection_quickSpin` — `example/src/apiTest/vectorVideoProjection.ts:532`

参数展开：

- `opt?`: `VectorVideoProjectionOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### windField

- 用途：绘制风场。
- 签名：`windField(opt?: WindFieldOptions | undefined): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:883`

示例入口：

- `windField` — `example/src/apiTest/windField.ts:8026`

参数展开：

- `opt?`: `WindFieldOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

## 清理、释放与运行时控制

### setPerformanceProfile

- 用途：切换性能档位，例如 `high`、`medium`、`low`。
- 签名：`setPerformanceProfile(profile: "high" | "medium" | "low"): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:382`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `profile`: `"high" | "medium" | "low"` - 性能档位。

### getPerformanceProfile

- 用途：读取当前性能档位与自动检测结果。
- 签名：`getPerformanceProfile(): { current: string; detected: string }`
- 返回：`{ current: string; detected: string }`
- 源码入口：`lib/NMap/src/index.ts:392`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该方法没有直接入参。

### getPerformanceSettings

- 用途：读取当前场景的完整性能参数。
- 签名：`getPerformanceSettings(): PerformanceSettings | undefined`
- 返回：`PerformanceSettings | undefined`
- 源码入口：`lib/NMap/src/index.ts:401`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该方法没有直接入参。

### removeLayers

- 用途：按图层名批量移除图层。
- 签名：`removeLayers(opt?: RemoveLayersOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:889`

示例入口：

- `resetApiTestLayer` — `example/src/apiTest/beiDouGrid.ts:92`
- `resetBeiDouEntireDomainLayers` — `example/src/apiTest/beiDouGrid.ts:102`
- `resetBeiDouEntireDomainProgressiveLayers` — `example/src/apiTest/beiDouGrid.ts:110`
- `beiDouGridByCodeData` — `example/src/apiTest/beiDouGrid.ts:274`
- `beiDouGridFocusRangeOffset` — `example/src/apiTest/beiDouGrid.ts:368`
- `beiDouGridByCoordLevelData` — `example/src/apiTest/beiDouGrid.ts:504`
- `beiDouGridEntireDomain` — `example/src/apiTest/beiDouGrid.ts:516`
- `beiDouGridEntireDomainDynamicLevel` — `example/src/apiTest/beiDouGrid.ts:579`
- `beiDouGridEntireDomainProgressive` — `example/src/apiTest/beiDouGrid.ts:627`
- `beiDouGridEntireDomainScreenSpaceBudget` — `example/src/apiTest/beiDouGrid.ts:693`
- `cleanupCimPackageLayers` — `example/src/apiTest/cimPackage.ts:208`
- `loadCimPackage` — `example/src/apiTest/cimPackage.ts:358`
- `cimPackage_facade_to_household_trace_debug` — `example/src/apiTest/cimPackage.ts:969`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:22`
- `groupNames_removeRegression` — `example/src/apiTest/groupNames.ts:181`
- `htmlMarker_perf` — `example/src/apiTest/htmlMarker.ts:82`
- `htmlMarker_perf_cluster_10000` — `example/src/apiTest/htmlMarker.ts:124`
- `htmlMarker_perf_500` — `example/src/apiTest/htmlMarker.ts:1148`

参数展开：

- `opt?`: `RemoveLayersOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### removeGroups

- 用途：按分组批量移除图层。
- 签名：`removeGroups(opt?: RemoveGroupsOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:892`

示例入口：

- `groupNames_removeRegression` — `example/src/apiTest/groupNames.ts:178`
- `measureArea_removeGroupDemo` — `example/src/apiTest/measureArea.ts:53`
- `measureDistance_removeGroupDemo` — `example/src/apiTest/measureDistance.ts:66`
- `trace_normal` — `example/src/apiTest/trace.ts:5146`
- `trace_3` — `example/src/apiTest/trace.ts:5412`
- `trace_chunk_apiMethod` — `example/src/apiTest/trace.ts:5527`
- `trace_chunk_handle` — `example/src/apiTest/trace.ts:5682`
- `trace_setParam` — `example/src/apiTest/trace.ts:5865`
- `trace_cb` — `example/src/apiTest/trace.ts:5997`
- `trace_multiTrace` — `example/src/apiTest/trace.ts:6129`
- `trace_multi_ms` — `example/src/apiTest/trace.ts:6717`

参数展开：

- `opt?`: `RemoveGroupsOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### removeAllLayers

- 用途：移除指定场景下的全部图层。
- 签名：`removeAllLayers(opt?: { sceneID?: string | undefined; } | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:895`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt?`: `{ sceneID?: string | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。

### release

- 用途：释放指定场景资源。
- 签名：`release(opt?: ReleaseOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:898`

示例入口：

- `release` — `example/src/apiTest/release.ts:14`

参数展开：

- `opt?`: `ReleaseOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### releaseAll

- 用途：释放当前实例管理的全部场景和全局事件。
- 签名：`releaseAll(): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:910`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

该方法没有直接入参。

## 调试与内部辅助

### apiTest

- 用途：用于内部或调试场景的测试入口。
- 签名：`apiTest(opt?: AnyObject | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:304`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `opt?`: `AnyObject | undefined` - 该字段的具体语义需要结合接口场景理解。

### addScene

- 用途：调用 `NMap.addScene()` 完成对应能力。
- 签名：`addScene(options: SceneConfig): Promise<NScene>`
- 返回：`Promise<NScene>`
- 源码入口：`lib/NMap/src/index.ts:315`

示例入口：

- `ensureSubSceneReady` — `example/src/apiTest/dualScreenLinkage.ts:83`
- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:104`
- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:132`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:173`
- `dualScreenLinkage_subSceneMarker` — `example/src/apiTest/dualScreenLinkage.ts:210`

参数展开：

- `options`: `SceneConfig` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID`: `string` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `desc?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `containerID?`: `string | HTMLElement | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `baseUrl?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `mountName?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `enabled?`: `boolean | undefined` - 是否启用当前项。
  - `engineConfig`: `EngineConfig` - 该字段的具体语义需要结合接口场景理解。
    - `viewerConfig?`: `ViewerInitOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
    - `shadowMapConfig?`: `ShadowMapConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `globeConfig?`: `GlobeConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `skyBoxConfig?`: `SkyBoxConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `terrainConfig?`: `TerrainConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `sunAndMoonConfig?`: `SunAndMoonConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `containerConfig?`: `ContainerConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `openingAnimConfig?`: `OpeningAnimConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `videoVectorProjectionConfig?`: `VideoVectorProjectionConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `overviewMapConfig?`: `OverviewMapConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `fogConfig?`: `FogConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `skyAtmosphereConfig?`: `SkyAtmosphereConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `idbConfig?`: `IDBConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `cameraConfig?`: `CameraConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `lightConfig?`: `LightConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `cloudConfig?`: `VolumetricCloudsConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `performanceConfig?`: `PerformanceConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `bloomConfig`: `BloomConfig` - 该字段的具体语义需要结合接口场景理解。
    - `enabled?`: `boolean | undefined` - 是否启用当前项。
    - `debugMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `uniforms`: `{ luminosityThreshold?: number | undefined; smoothWidth?: number | undefined; bloomStrength?: number | undefined; bloomRadius?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
      - `luminosityThreshold?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `smoothWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomStrength?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `bloomRadius?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advConfig`: `AdvConfig` - 该字段的具体语义需要结合接口场景理解。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `guiDomTop?`: `number | null | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `guiDomRight?`: `number | null | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `spinnerEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `warningEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `engineType?`: `RenderingEngine | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `initialPosition?`: `{ enabled?: boolean | undefined; longitude?: string | number | undefined; latitude?: string | number | undefined; height?: string | number | undefined; heading?: number | undefined; pitch?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `flatEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `toolBarOptions?`: `ToolBarOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
    - `waitForIdb?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `layers?`: `Array<SceneLayerOptions> | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `resourceConfig?`: `ResourceConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `geographicScopeConfig?`: `GeographicScopeConfig | undefined` - 该字段的具体语义需要结合接口场景理解。

### removeScene

- 用途：调用 `NMap.removeScene()` 完成对应能力。
- 签名：`removeScene(opt: RemoveSceneOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:318`

示例入口：

- `dualScreenLinkage_removeSubScene` — `example/src/apiTest/dualScreenLinkage.ts:123`

参数展开：

- `opt`: `RemoveSceneOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID`: `string` - 目标场景 ID；多场景模式下用于指向具体场景。

### dualScreenLinkage

- 用途：调用 `NMap.dualScreenLinkage()` 完成对应能力。
- 签名：`dualScreenLinkage(options: DualScreenLinkageOptions): DualScreenLinkageHandle`
- 返回：`DualScreenLinkageHandle`
- 源码入口：`lib/NMap/src/index.ts:321`
- 专项说明：`docs/mapApi/dualScreenLinkage/README.md`

示例入口：

- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:137`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:174`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:178`
- `dualScreenLinkage_enablePointerSync` — `example/src/apiTest/dualScreenLinkage.ts:151`

参数展开：

- `options`: `DualScreenLinkageOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneIDs`: `[string, string]` - 该字段的具体语义需要结合接口场景理解。
  - `pointerSyncEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。

### sceneExecutor

- 用途：统一把公开方法分发到具体 `NScene` 上的内部帮助方法。
- 签名：`sceneExecutor(functionKey: keyof NScene, opt?: MapApiOptions | undefined): Promise<TReturn>`
- 返回：`Promise<TReturn>`
- 源码入口：`lib/NMap/src/index.ts:371`

示例入口：

- 当前仓库中未检索到直接示例。

参数展开：

- `functionKey`: `keyof NScene` - 该字段的具体语义需要结合接口场景理解。

- `opt?`: `MapApiOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### setSceneSettings

- 用途：调用 `NMap.setSceneSettings()` 完成对应能力。
- 签名：`setSceneSettings(opt?: SceneSettingsOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:439`

示例入口：

- `sceneSettings` — `example/src/apiTest/sceneSettings.ts:22`
- `sceneSettings` — `example/src/apiTest/sceneSettings.ts:39`
- `sceneSettings_fog` — `example/src/apiTest/sceneSettings.ts:60`
- `sceneSettings_fog` — `example/src/apiTest/sceneSettings.ts:67`
- `sceneSettings_fog_visibility` — `example/src/apiTest/sceneSettings.ts:92`
- `sceneSettings_timelineMultiplier` — `example/src/apiTest/sceneSettings.ts:120`
- `sceneSettings_timelineMultiplier` — `example/src/apiTest/sceneSettings.ts:126`

参数展开：

- `opt?`: `SceneSettingsOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### setSceneLightEffects

- 用途：调用 `NMap.setSceneLightEffects()` 完成对应能力。
- 签名：`setSceneLightEffects(opt?: SceneLightEffectsOptions | undefined): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:442`

示例入口：

- `sceneLightEffects_time` — `example/src/apiTest/sceneLightEffects.ts:12`
- `sceneLightEffects_sunMoon` — `example/src/apiTest/sceneLightEffects.ts:25`
- `sceneLightEffects_quality` — `example/src/apiTest/sceneLightEffects.ts:42`
- `sceneLightEffects_hdr` — `example/src/apiTest/sceneLightEffects.ts:51`
- `sceneLightEffects_bloom` — `example/src/apiTest/sceneLightEffects.ts:60`
- `sceneLightEffects_atmosphere` — `example/src/apiTest/sceneLightEffects.ts:75`
- `sceneLightEffects_light` — `example/src/apiTest/sceneLightEffects.ts:88`
- `sceneLightEffects_light` — `example/src/apiTest/sceneLightEffects.ts:102`

参数展开：

- `opt?`: `SceneLightEffectsOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### getSceneTime

- 用途：调用 `NMap.getSceneTime()` 完成对应能力。
- 签名：`getSceneTime(opt?: GetSceneTimeOptions | undefined): Promise<SceneTimeResult>`
- 返回：`Promise<SceneTimeResult>`
- 源码入口：`lib/NMap/src/index.ts:445`

示例入口：

- `sceneTime_getCurrent` — `example/src/apiTest/sceneTime.ts:25`
- `sceneTime_setDateTimeString` — `example/src/apiTest/sceneTime.ts:32`
- `sceneTime_setIso8601` — `example/src/apiTest/sceneTime.ts:48`

参数展开：

- `opt?`: `GetSceneTimeOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### setSceneTime

- 用途：调用 `NMap.setSceneTime()` 完成对应能力。
- 签名：`setSceneTime(opt: SetSceneTimeOptions): Promise<SceneTimeResult>`
- 返回：`Promise<SceneTimeResult>`
- 源码入口：`lib/NMap/src/index.ts:448`

示例入口：

- `sceneTime_setDateTimeString` — `example/src/apiTest/sceneTime.ts:34`
- `sceneTime_setIso8601` — `example/src/apiTest/sceneTime.ts:50`

参数展开：

- `opt`: `SetSceneTimeOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `value`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `format?`: `SceneTimeInputFormat | undefined` - 输出格式。
  - `timezoneOffsetMinutes?`: `number | undefined` - 时区偏移分钟数，例如东八区为 `480`。
  - `timezoneOffsetHours?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

### weather

- 用途：调用 `NMap.weather()` 完成对应能力。
- 签名：`weather(opt: WeatherOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:451`
- 专项说明：`docs/mapApi/weather/README.md`

示例入口：

- `weather_sunny` — `example/src/apiTest/weather.ts:13`
- `weather_cloudy` — `example/src/apiTest/weather.ts:23`
- `weather_rainy` — `example/src/apiTest/weather.ts:33`
- `weather_snowy` — `example/src/apiTest/weather.ts:43`
- `weather_foggy` — `example/src/apiTest/weather.ts:53`
- `weather_none` — `example/src/apiTest/weather.ts:63`
- `weather_rainy_override` — `example/src/apiTest/weather.ts:94`

参数展开：

- `opt`: `WeatherOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `type`: `"sunny" | "cloudy" | "rainy" | "snowy" | "foggy" | "none"` - 该字段的具体语义需要结合接口场景理解。
  - `skyBoxConfig?`: `SkyBoxConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `fogConfig?`: `FogConfig | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `particleOptions?`: `ParticleOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### htmlMarker

- 用途：调用 `NMap.htmlMarker()` 完成对应能力。
- 签名：`htmlMarker(opt: HtmlMarkerOptions): Promise<HtmlMarkerLayer>`
- 返回：`Promise<HtmlMarkerLayer>`
- 源码入口：`lib/NMap/src/index.ts:463`
- 专项说明：`docs/mapApi/htmlMarker/README.md`

示例入口：

- `htmlMarker_perf` — `example/src/apiTest/htmlMarker.ts:87`
- `htmlMarker_perf_cluster_10000` — `example/src/apiTest/htmlMarker.ts:129`
- `htmlMarker_apng` — `example/src/apiTest/htmlMarker.ts:330`
- `htmlMarker_cluster` — `example/src/apiTest/htmlMarker.ts:343`
- `htmlMarker_compare_marker` — `example/src/apiTest/htmlMarker.ts:548`
- `htmlMarker_update_by_id` — `example/src/apiTest/htmlMarker.ts:586`
- `htmlMarker_set_data` — `example/src/apiTest/htmlMarker.ts:706`
- `htmlMarker_move` — `example/src/apiTest/htmlMarker.ts:848`
- `htmlMarker_interaction` — `example/src/apiTest/htmlMarker.ts:989`
- `htmlMarker_text_background` — `example/src/apiTest/htmlMarker.ts:1154`
- `htmlMarker_perf_500` — `example/src/apiTest/htmlMarker.ts:1148`

参数展开：

- `opt`: `HtmlMarkerOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<HtmlMarkerData, unknown>` - 数据源与字段映射配置。
    - `data?`: `Array<HtmlMarkerPointData> | FeatureCollection<MultiPoint | Point, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<HtmlMarkerStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `HtmlMarkerStyle` - 默认样式；没有命中其他样式键时使用。
      - `contentStyle?`: `HtmlMarkerContentStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `badgeStyle?`: `HtmlMarkerBadgeStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `focusBaseStyle?`: `HtmlMarkerFocusBaseStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `clusterOptions?`: `HtmlMarkerClusterOptions | undefined` - 聚类行为配置。
  - `events?`: `{ click?: CustomFunction<HtmlMarkerEventFeedBack | undefined, void> | undefined; hover?: CustomFunction<HtmlMarkerMouseMoveFeedBack | undefined, void> | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; perFrameLoading?: boolean | undefined; enabledPicking?: boolean | undefined; enabledCluster?: boolean | undefined; mouseMoveThrottleLimit?: number | undefined; enabledTransition?: boolean | undefined; hideWhenBehindGlobe?: boolean | undefined; enabledOcclusion?: boolean | undefined; occlusionMode?: "terrain" | "none" | "scene" | undefined; zIndex?: number | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `perFrameLoading?`: `boolean | undefined` - 是否按帧渐进加载。
    - `enabledPicking?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledCluster?`: `boolean | undefined` - 是否启用聚类。
    - `mouseMoveThrottleLimit?`: `number | undefined` - 鼠标移动事件节流阈值。
    - `enabledTransition?`: `boolean | undefined` - 是否启用平滑过渡。
    - `hideWhenBehindGlobe?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledOcclusion?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `occlusionMode?`: `"terrain" | "none" | "scene" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `zIndex?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### terrainExaggeration

- 用途：调用 `NMap.terrainExaggeration()` 完成对应能力。
- 签名：`terrainExaggeration(opt: TerrainExaggerationOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:487`
- 专项说明：`docs/mapApi/terrainExaggeration/README.md`

示例入口：

- `terrainExaggeration` — `example/src/apiTest/terrainExaggeration.ts:16`

参数展开：

- `opt`: `TerrainExaggerationOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `exaggeration?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

### excavationPipeHighlight

- 用途：调用 `NMap.excavationPipeHighlight()` 完成对应能力。
- 签名：`excavationPipeHighlight(opt: ExcavationPipeHighlightOptions): Promise<ExcavationPipeHighlightHandle>`
- 返回：`Promise<ExcavationPipeHighlightHandle>`
- 源码入口：`lib/NMap/src/index.ts:505`
- 专项说明：`docs/mapApi/excavationPipeHighlight/README.md`

示例入口：

- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:415`

参数展开：

- `opt`: `ExcavationPipeHighlightOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `string | undefined` - 图层名称；用于创建、查询或控制图层。
  - `dataSettings`: `DataSettings<ExcavationFeatureCollection | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `ExcavationFeatureCollection | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `advSettings?`: `ExcavationPipeHighlightSettings | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### tilesetMaskHighlight

- 用途：调用 `NMap.tilesetMaskHighlight()` 完成对应能力。
- 签名：`tilesetMaskHighlight(opt: TilesetMaskHighlightOptions): Promise<TilesetMaskHighlightHandle>`
- 返回：`Promise<TilesetMaskHighlightHandle>`
- 源码入口：`lib/NMap/src/index.ts:510`
- 专项说明：`docs/mapApi/tilesetMaskHighlight/README.md`

示例入口：

- `tilesetMaskHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:443`

参数展开：

- `opt`: `TilesetMaskHighlightOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `string | undefined` - 图层名称；用于创建、查询或控制图层。
  - `dataSettings`: `DataSettings<ExcavationFeatureCollection | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `ExcavationFeatureCollection | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `advSettings?`: `TilesetMaskHighlightSettings | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### heightControlAnalysis

- 用途：调用 `NMap.heightControlAnalysis()` 完成对应能力。
- 签名：`heightControlAnalysis(opt: HeightControlAnalysisOptions): Promise<Layer & HeightControlAnalysisHandle>`
- 返回：`Promise<Layer & HeightControlAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:515`

示例入口：

- `heightControlAnalysis` — `example/src/apiTest/heightControlAnalysis.ts:72`

参数展开：

- `opt`: `HeightControlAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<HeightControlAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `HeightControlAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
      - `inRangeColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `outOfRangeColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `overlayOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundaryColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundaryWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `regionOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; minHeight?: number | undefined; maxHeight?: number | undefined; lowerTolerance?: number | undefined; upperTolerance?: number | undefined; sampleGridSize?: number | undefined; sampleTextureWidth?: number | undefined; sampleTextureHeight?: number | undefined; autoZoom?: boolean | undefined; autoZoomHeading?: number | undefined; autoZoomPitch?: number | undefined; autoZoomRange?: number | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `minHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `maxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `lowerTolerance?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `upperTolerance?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `sampleGridSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `sampleTextureWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `sampleTextureHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoom?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomHeading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomRange?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### heightProfileAnalysis

- 用途：调用 `NMap.heightProfileAnalysis()` 完成对应能力。
- 签名：`heightProfileAnalysis(opt: HeightProfileAnalysisOptions): Promise<Layer & HeightProfileAnalysisHandle>`
- 返回：`Promise<Layer & HeightProfileAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:523`
- 专项说明：`docs/mapApi/heightProfileAnalysis/README.md`

示例入口：

- `heightProfileAnalysis` — `example/src/apiTest/heightProfileAnalysis.ts:90`

参数展开：

- `opt`: `HeightProfileAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<LineString, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<LineString, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<HeightProfileAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `HeightProfileAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
      - `lineStyle?`: `HeightProfileAnalysisLineStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `pointStyle?`: `HeightProfileAnalysisPointStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `surfaceLineStyle?`: `HeightProfileAnalysisLineStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `terrainLineStyle?`: `HeightProfileAnalysisLineStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; autoStart?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; sampleCount?: number | undefined; enableTerrainProfile?: boolean | undefined; enableSurfaceProfile?: boolean | undefined; showSurfaceLine?: boolean | undefined; showTerrainLine?: boolean | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `autoStart?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `sampleCount?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enableTerrainProfile?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enableSurfaceProfile?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showSurfaceLine?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTerrainLine?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `state?`: `{ active?: boolean | undefined; editable?: boolean | undefined; displayMode?: "display" | "edit" | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### fillAnalysis

- 用途：调用 `NMap.fillAnalysis()` 完成对应能力。
- 签名：`fillAnalysis(opt: FillAnalysisOptions): Promise<Layer & FillAnalysisHandle>`
- 返回：`Promise<Layer & FillAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:531`

示例入口：

- `fillAnalysis` — `example/src/apiTest/fillAnalysis.ts:55`

参数展开：

- `opt`: `FillAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<FillAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `FillAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
      - `topColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `topOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `wallColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `wallOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `edgeSampleDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; asynConstruction?: boolean | undefined; baseHeight?: number | undefined; targetHeight?: number | undefined; cellSize?: number | undefined; triangleHeightTolerance?: number | undefined; autoZoom?: boolean | undefined; autoZoomHeading?: number | undefined; autoZoomPitch?: number | undefined; autoZoomRange?: number | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `baseHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `targetHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `cellSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `triangleHeightTolerance?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoom?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomHeading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomRange?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### floodAnalysis

- 用途：调用 `NMap.floodAnalysis()` 完成对应能力。
- 签名：`floodAnalysis(opt: FloodAnalysisOptions): Promise<Layer & FloodAnalysisHandle>`
- 返回：`Promise<Layer & FloodAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:534`

示例入口：

- `floodAnalysis` — `example/src/apiTest/floodAnalysis.ts:98`

参数展开：

- `opt`: `FloodAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<FloodAnalysisStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `FloodAnalysisStyle` - 默认样式；没有命中其他样式键时使用。
      - `waterColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `waterOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundaryColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `boundaryWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `warningColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rainColor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
      - `rainOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `FloodAnalysisAdvSettings` - 高级行为配置。
    - `startHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `endHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `currentHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `warningHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainfallRate?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `infiltrationRate?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `simulationSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `cellSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `terrainFallbackHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `vehiclePassableDepth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoStart?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `loop?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainEffectEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainDensity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainGridSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainCoverageBuffer?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainMinHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainMaxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainLength?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainTiltAngle?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainTiltDirection?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `rainMaxCount?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `tickInterval?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoom?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomHeading?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `autoZoomRange?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### aspectAnalysis

- 用途：调用 `NMap.aspectAnalysis()` 完成对应能力。
- 签名：`aspectAnalysis(opt: AspectAnalysisOptions): Promise<Layer & AspectAnalysisHandle>`
- 返回：`Promise<Layer & AspectAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:542`

示例入口：

- `aspectAnalysis` — `example/src/apiTest/aspectAnalysis.ts:69`
- `aspectAnalysis_heatmap` — `example/src/apiTest/aspectAnalysis.ts:122`

参数展开：

- `opt`: `AspectAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<TerrainGridCategoryStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `TerrainGridCategoryStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `opacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; asynConstruction?: boolean | undefined; gridSize?: number | undefined; renderMode?: "heatmap" | "grid" | undefined; heatmap?: { textureSize?: number | undefined; opacity?: number | undefined; interpolation?: { method?: "idw" | undefined; power?: number | undefined; radiusMultiplier?: number | undefined; fallbackRadiusMultiplier?: number | undefined; } | undefined; } | undefined; flatSlopeThreshold?: number | undefined; gridOpacity?: number | undefined; classBreaks?: Array<AspectClassBreak> | undefined; directionArrowEnabled?: boolean | undefined; directionArrowElevationMode?: "surfacePlane" | "pathMax" | undefined; directionArrowLiftHeight?: number | undefined; directionArrowOpacity?: number | undefined; directionArrowOutlineOpacity?: number | undefined; directionArrowSampling?: { stride?: number | undefined; minSlope?: number | undefined; maxCount?: number | undefined; } | undefined; showGridOutline?: boolean | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; preferWorker?: boolean | undefined; performance?: { autoAdjustGridSize?: boolean | undefined; maxGridCellCount?: number | undefined; terrainSampleBatchSize?: number | undefined; analysisYieldBatchSize?: number | undefined; } | undefined; loading?: SlopeAspectAnalysisLoadingIndicatorOptions | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `gridSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `renderMode?`: `"heatmap" | "grid" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heatmap?`: `{ textureSize?: number | undefined; opacity?: number | undefined; interpolation?: { method?: "idw" | undefined; power?: number | undefined; radiusMultiplier?: number | undefined; fallbackRadiusMultiplier?: number | undefined; } | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `flatSlopeThreshold?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `gridOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `classBreaks?`: `Array<AspectClassBreak> | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowElevationMode?`: `"surfacePlane" | "pathMax" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowLiftHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowOutlineOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowSampling?`: `{ stride?: number | undefined; minSlope?: number | undefined; maxCount?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showGridOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `outlineColor?`: `string | undefined` - 描边颜色。
    - `outlineWidth?`: `number | undefined` - 描边宽度。
    - `preferWorker?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `performance?`: `{ autoAdjustGridSize?: boolean | undefined; maxGridCellCount?: number | undefined; terrainSampleBatchSize?: number | undefined; analysisYieldBatchSize?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `loading?`: `SlopeAspectAnalysisLoadingIndicatorOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### slopeAnalysis

- 用途：调用 `NMap.slopeAnalysis()` 完成对应能力。
- 签名：`slopeAnalysis(opt: SlopeAnalysisOptions): Promise<Layer & SlopeAnalysisHandle>`
- 返回：`Promise<Layer & SlopeAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:545`

示例入口：

- `slopeAnalysis` — `example/src/apiTest/slopeAnalysis.ts:68`
- `slopeAnalysis_heatmap` — `example/src/apiTest/slopeAnalysis.ts:122`

参数展开：

- `opt`: `SlopeAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `DataSettings<FeatureCollection<Polygon, GeoJsonProperties> | undefined, unknown>` - 数据源与字段映射配置。
    - `data?`: `FeatureCollection<Polygon, GeoJsonProperties> | undefined` - 原始输入数据；具体形态取决于接口要求。
    - `dataType?`: `unknown` - 数据类型标记，用于帮助接口解析 `data`。
    - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
    - `lonKey?`: `string | undefined` - 经度字段名。
    - `latKey?`: `string | undefined` - 纬度字段名。
    - `altKey?`: `string | undefined` - 高度字段名。
    - `thicknessKey?`: `string | undefined` - 厚度字段名。
    - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
    - `styleKey?`: `string | undefined` - 样式映射键字段名。
    - `timeKey?`: `string | undefined` - 时间字段名。
    - `statKey?`: `string | undefined` - 统计字段名。
    - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
    - `headingKey?`: `string | undefined` - 航向角字段名。
    - `pitchKey?`: `string | undefined` - 俯仰角字段名。
    - `rollKey?`: `string | undefined` - 横滚角字段名。
    - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。
  - `styleMapping`: `StyleMapping<TerrainGridCategoryStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `TerrainGridCategoryStyle` - 默认样式；没有命中其他样式键时使用。
      - `color?`: `string | undefined` - 颜色值。
      - `opacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ guiEnabled?: boolean | undefined; asynConstruction?: boolean | undefined; gridSize?: number | undefined; renderMode?: "heatmap" | "grid" | undefined; heatmap?: { textureSize?: number | undefined; opacity?: number | undefined; interpolation?: { method?: "idw" | undefined; power?: number | undefined; radiusMultiplier?: number | undefined; fallbackRadiusMultiplier?: number | undefined; } | undefined; } | undefined; gridOpacity?: number | undefined; classBreaks?: Array<SlopeClassBreak> | undefined; directionArrowEnabled?: boolean | undefined; directionArrowElevationMode?: "surfacePlane" | "pathMax" | undefined; directionArrowLiftHeight?: number | undefined; directionArrowOpacity?: number | undefined; directionArrowOutlineOpacity?: number | undefined; directionArrowSampling?: { stride?: number | undefined; minSlope?: number | undefined; maxCount?: number | undefined; } | undefined; showGridOutline?: boolean | undefined; outlineColor?: string | undefined; outlineWidth?: number | undefined; preferWorker?: boolean | undefined; performance?: { autoAdjustGridSize?: boolean | undefined; maxGridCellCount?: number | undefined; terrainSampleBatchSize?: number | undefined; analysisYieldBatchSize?: number | undefined; } | undefined; loading?: SlopeAspectAnalysisLoadingIndicatorOptions | undefined; }` - 高级行为配置。
    - `guiEnabled?`: `boolean | undefined` - 是否启用调试 GUI。
    - `asynConstruction?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `gridSize?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `renderMode?`: `"heatmap" | "grid" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heatmap?`: `{ textureSize?: number | undefined; opacity?: number | undefined; interpolation?: { method?: "idw" | undefined; power?: number | undefined; radiusMultiplier?: number | undefined; fallbackRadiusMultiplier?: number | undefined; } | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `gridOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `classBreaks?`: `Array<SlopeClassBreak> | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowEnabled?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowElevationMode?`: `"surfacePlane" | "pathMax" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowLiftHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowOutlineOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `directionArrowSampling?`: `{ stride?: number | undefined; minSlope?: number | undefined; maxCount?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showGridOutline?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `outlineColor?`: `string | undefined` - 描边颜色。
    - `outlineWidth?`: `number | undefined` - 描边宽度。
    - `preferWorker?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `performance?`: `{ autoAdjustGridSize?: boolean | undefined; maxGridCellCount?: number | undefined; terrainSampleBatchSize?: number | undefined; analysisYieldBatchSize?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `loading?`: `SlopeAspectAnalysisLoadingIndicatorOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### windowDaylightingAnalysis

- 用途：调用 `NMap.windowDaylightingAnalysis()` 完成对应能力。
- 签名：`windowDaylightingAnalysis(opt: WindowDaylightingAnalysisOptions): Promise<WindowDaylightingAnalysisHandle>`
- 返回：`Promise<WindowDaylightingAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:548`
- 专项说明：`docs/mapApi/windowDaylightingAnalysis/README.md`

示例入口：

- `ensureWindowDaylightingAnalysisHandle` — `example/src/apiTest/windowDaylightingAnalysis.ts:174`
- `windowDaylightingAnalysis_analyzeAll` — `example/src/apiTest/windowDaylightingAnalysis.ts:204`
- `windowDaylightingAnalysis_analyzeWindow` — `example/src/apiTest/windowDaylightingAnalysis.ts:212`
- `windowDaylightingAnalysis_enableClick` — `example/src/apiTest/windowDaylightingAnalysis.ts:220`
- `windowDaylightingAnalysis_disableClick` — `example/src/apiTest/windowDaylightingAnalysis.ts:229`
- `windowDaylightingAnalysis_clear` — `example/src/apiTest/windowDaylightingAnalysis.ts:236`

参数展开：

- `opt`: `WindowDaylightingAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `analysisDate`: `string` - 分析日期，通常使用 `YYYY-MM-DD` 格式。
  - `startTime`: `string` - 开始时间，通常使用 `HH:mm` 或 `HH:mm:00` 格式。
  - `endTime`: `string` - 结束时间，通常使用 `HH:mm` 或 `HH:mm:00` 格式。
  - `sampleStepMinutes?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `samplingPattern?`: `"fivePoint" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `triggerMode?`: `WindowDaylightingAnalysisTriggerMode | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `colorRamp?`: `Array<DaylightingColorBand> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `label?`: `DaylightingLabelOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### siteDaylightingAnalysis

- 用途：调用 `NMap.siteDaylightingAnalysis()` 完成对应能力。
- 签名：`siteDaylightingAnalysis(opt: SiteDaylightingAnalysisOptions): Promise<SiteDaylightingAnalysisHandle>`
- 返回：`Promise<SiteDaylightingAnalysisHandle>`
- 源码入口：`lib/NMap/src/index.ts:556`
- 专项说明：`docs/mapApi/siteDaylightingAnalysis/README.md`
- 运行时补充：`visualization.loading` 仅用于 `heatmap` 分析中的临时提示，会显示文字、呼吸透明度和横向白色荧光扫描线；`periodSeconds` 控制呼吸与 `scanline` 周期，提示会持续到热力图挂载完成后再清理，不代表真实进度，也不会改变 `samples` 或 `statistics`。
- 截图补充：返回的 `SiteDaylightingAnalysisHandle` 提供 `getSnapshot(options?: SiteDaylightingSnapshotOptions): Promise<string>`，用于导出最近一次成功分析结果截图。

示例入口：

- `ensureSiteDaylightingAnalysisHandle` — `example/src/apiTest/siteDaylightingAnalysis.ts:85`
- `siteDaylightingAnalysis_analyze` — `example/src/apiTest/siteDaylightingAnalysis.ts:176`
- `siteDaylightingAnalysis_analyzeCell` — `example/src/apiTest/siteDaylightingAnalysis.ts:184`
- `siteDaylightingAnalysis_analyzeHeatmap` — `example/src/apiTest/siteDaylightingAnalysis.ts:199`
- `siteDaylightingAnalysis_update` — `example/src/apiTest/siteDaylightingAnalysis.ts:277`
- `siteDaylightingAnalysis_getLastResult` — `example/src/apiTest/siteDaylightingAnalysis.ts:298`
- `siteDaylightingAnalysis_clear` — `example/src/apiTest/siteDaylightingAnalysis.ts:305`

参数展开：

- `opt`: `SiteDaylightingAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `area`: `SiteDaylightingAreaOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
    - `positions`: `Array<SiteDaylightingPosition>` - 该字段的具体语义需要结合接口场景理解。
    - `coordinateType?`: `"degrees" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `heightMode?`: `"absolute" | "clampToGround" | "relativeToGround" | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `height?`: `number | undefined` - 高度。
  - `sampling?`: `SiteDaylightingSamplingOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `timeRange`: `SiteDaylightingTimeRangeOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
    - `analysisDate`: `string` - 分析日期，通常使用 `YYYY-MM-DD` 格式。
    - `startTime`: `string` - 开始时间，通常使用 `HH:mm` 或 `HH:mm:00` 格式。
    - `endTime`: `string` - 结束时间，通常使用 `HH:mm` 或 `HH:mm:00` 格式。
    - `stepMinutes?`: `number | undefined` - 时间采样步长，单位分钟；值越小，时间采样点越多。
    - `timezoneOffsetMinutes?`: `number | undefined` - 时区偏移分钟数，例如东八区为 `480`。
  - `occlusion?`: `SiteDaylightingOcclusionOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `visualization?`: `SiteDaylightingVisualizationOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### pipeSegment

- 用途：调用 `NMap.pipeSegment()` 完成对应能力。
- 签名：`pipeSegment(opt: PipeSegmentOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:578`
- 专项说明：`docs/mapApi/pipeSegment/README.md`

示例入口：

- `pipeSegment` — `example/src/apiTest/pipeSegment.ts:47`

参数展开：

- `opt`: `PipeSegmentOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `PipeSegmentDataSettings` - 数据源与字段映射配置。
    - `data`: `Feature<LineString, GeoJsonProperties>` - 原始输入数据；具体形态取决于接口要求。
    - `startBuriedDepth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `endBuriedDepth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styleSettings`: `PipeSegmentStyleSettings` - 样式相关的附加配置。
    - `color?`: `string | undefined` - 颜色值。
    - `innerDiameter?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `outerDiameter?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### cimPackage

- 用途：调用 `NMap.cimPackage()` 完成对应能力。
- 签名：`cimPackage(opt: CIMPackageOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:584`
- 专项说明：`docs/mapApi/cimPackage/README.md`

示例入口：

- `loadCimPackage` — `example/src/apiTest/cimPackage.ts:371`
- `cimPackage_facade_to_household_trace_debug` — `example/src/apiTest/cimPackage.ts:970`
- `loadCimPackageWithLeftClick` — `example/src/apiTest/cimPackage.ts:560`
- `runCimPackageConcurrencyBenchmark` — `example/src/apiTest/cimPackage.ts:571`
- `cimPackage_cim1` — `example/src/apiTest/cimPackage.ts:774`
- `cimPackage_cim3` — `example/src/apiTest/cimPackage.ts:799`
- `cimPackage_cim4` — `example/src/apiTest/cimPackage.ts:809`
- `cimPackage_terrain_only` — `example/src/apiTest/cimPackage.ts:819`
- `cimPackage_no_buildinghousehold` — `example/src/apiTest/cimPackage.ts:829`

参数展开：

- `opt`: `CIMPackageOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `levels?`: `Array<string> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `includeKinds?`: `Array<string> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `excludeKinds?`: `Array<string> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advSettings`: `{ loadSchema?: boolean | undefined; colorByKind?: boolean | undefined; preferSchemaConceptName?: boolean | undefined; asynchronous?: boolean | undefined; enabledShadow?: boolean | undefined; scale?: number | undefined; upAxis?: CIMPackageModelUpAxis | undefined; householdLoading?: CIMPackageHouseholdLoadingOptions | undefined; }` - 高级行为配置。
    - `loadSchema?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `colorByKind?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `preferSchemaConceptName?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `asynchronous?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `enabledShadow?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `scale?`: `number | undefined` - 缩放比例。
    - `upAxis?`: `CIMPackageModelUpAxis | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `householdLoading?`: `CIMPackageHouseholdLoadingOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### cimSemanticData

- 用途：调用 `NMap.cimSemanticData()` 完成对应能力。
- 签名：`cimSemanticData(opt: CIMSemanticDataOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:587`
- 专项说明：`docs/mapApi/cimSemanticData/README.md`

示例入口：

- `cimSemanticData_tilesetOnly` — `example/src/apiTest/cimSemanticData.ts:208`
- `cimSemanticData_buildingFacadeAutoPromote` — `example/src/apiTest/cimSemanticData.ts:222`
- `cimSemanticData_buildingFacadeStyled` — `example/src/apiTest/cimSemanticData.ts:259`
- `cimSemanticData_batchColorByBase` — `example/src/apiTest/cimSemanticData.ts:308`
- `cimSemanticData_groupColorAndVisibility` — `example/src/apiTest/cimSemanticData.ts:352`
- `cimSemanticData_regionMaskColoring` — `example/src/apiTest/cimSemanticData.ts:450`
- `region_classificationType` — `example/src/apiTest/region.ts:464`

参数展开：

- `opt`: `CIMSemanticDataOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `dataSettings`: `{ url: string; version?: CIMSemanticDataTilesetVersion | undefined; semanticType?: CIMSemanticDataSemanticType | undefined; objectIdKey?: string | undefined; exclusiveDataIndexUrl?: string | undefined; preferEmbeddedPicking?: boolean | undefined; remotePickingMapUrlTemplate?: string | undefined; }` - 数据源与字段映射配置。
    - `url`: `string` - 该字段的具体语义需要结合接口场景理解。
    - `version?`: `CIMSemanticDataTilesetVersion | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `semanticType?`: `CIMSemanticDataSemanticType | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `objectIdKey?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `exclusiveDataIndexUrl?`: `string | undefined` - CIM 语义数据专属索引地址；可传完整 URL，也可传如 `meta.json` 的相对路径，相对路径按 `dataSettings.url` 所在目录解析。
    - `preferEmbeddedPicking?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `remotePickingMapUrlTemplate?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `interactionSettings?`: `{ enabledExclusiveInteraction?: boolean | undefined; autoDeactivateOnBlankClick?: boolean | undefined; preloadPickingOnActivate?: boolean | undefined; autoPromoteOnTilesetClick?: boolean | undefined; promotionRetryCount?: number | undefined; promotionRetryDelayMs?: number | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `styleSettings?`: `{ householdHighlightColor?: string | undefined; householdHighlightAlpha?: number | undefined; facadeFocusStyle?: CIMSemanticDataFacadeFocusStyle | undefined; facadeCustomShaderStyle?: CIMSemanticDataFacadeCustomShaderStyle | undefined; regionMaskColoring?: CIMSemanticDataRegionMaskColoringStyleOptions | undefined; colorByIds?: { unmatched?: CIMSemanticDataColorByIdsUnmatchedOptions | undefined; } | undefined; } | undefined` - 样式相关的附加配置。
  - `advSettings?`: `{ householdUpAxis?: CIMPackageModelUpAxis | "y" | "z" | undefined; } | undefined` - 高级行为配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### updateBuildingCoverageOverlay

- 用途：调用 `NMap.updateBuildingCoverageOverlay()` 完成对应能力。
- 签名：`updateBuildingCoverageOverlay(opt: BuildingCoverageOverlayOptions): Promise<BuildingCoverageOverlayResult | undefined>`
- 返回：`Promise<BuildingCoverageOverlayResult | undefined>`
- 源码入口：`lib/NMap/src/index.ts:602`

示例入口：

- `updateBuildingCoverageOverlayDemo` — `example/src/apiTest/tileset.ts:1014`
- `building_coverage_overlay_covered` — `example/src/apiTest/tileset.ts:1034`
- `building_coverage_overlay_uncovered` — `example/src/apiTest/tileset.ts:1039`
- `building_coverage_overlay_both` — `example/src/apiTest/tileset.ts:1044`

参数展开：

- `opt`: `BuildingCoverageOverlayOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
  - `allBuildingIds`: `Array<ElementID>` - 该字段的具体语义需要结合接口场景理解。
  - `coveredIds`: `Array<ElementID>` - 该字段的具体语义需要结合接口场景理解。
  - `displayMode?`: `BuildingCoverageDisplayMode | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `coveredStyle?`: `BuildingCoverageStyle | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `uncoveredStyle?`: `BuildingCoverageStyle | undefined` - 该字段的具体语义需要结合接口场景理解。

### clearBuildingCoverageOverlay

- 用途：调用 `NMap.clearBuildingCoverageOverlay()` 完成对应能力。
- 签名：`clearBuildingCoverageOverlay(opt: ClearBuildingCoverageOverlayOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:610`

示例入口：

- `building_coverage_overlay_clear` — `example/src/apiTest/tileset.ts:1050`

参数展开：

- `opt`: `ClearBuildingCoverageOverlayOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。

### expandBimFloors

- 用途：调用 `NMap.expandBimFloors()` 完成对应能力。
- 签名：`expandBimFloors(opt: ExpandBimFloorsOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:622`

示例入口：

- `building_bim_smzj_explode` — `example/src/apiTest/tileset.ts:1831`

参数展开：

- `opt`: `ExpandBimFloorsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。

### restoreBimFloors

- 用途：调用 `NMap.restoreBimFloors()` 完成对应能力。
- 签名：`restoreBimFloors(opt: RestoreBimFloorsOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:625`

示例入口：

- `building_bim_smzj_restore` — `example/src/apiTest/tileset.ts:1838`

参数展开：

- `opt`: `RestoreBimFloorsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。

### bindIndoorRouteSource

- 用途：调用 `NMap.bindIndoorRouteSource()` 完成对应能力。
- 签名：`bindIndoorRouteSource(opt: BindIndoorRouteSourceOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:631`

示例入口：

- `ensureIndoorRouteReady` — `example/src/apiTest/indoorRoute.ts:28`
- `ensureIndoorRouteReadyWithBimShader` — `example/src/apiTest/indoorRoute.ts:39`
- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:55`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:68`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:86`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:104`
- `indoorRoute_translucentModelRoute` — `example/src/apiTest/indoorRoute.ts:132`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:146`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:183`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:206`

参数展开：

- `opt`: `BindIndoorRouteSourceOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `manifestUrl`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### findIndoorRoute

- 用途：调用 `NMap.findIndoorRoute()` 完成对应能力。
- 签名：`findIndoorRoute(opt: FindIndoorRouteOptions): Promise<IndoorRouteResult>`
- 返回：`Promise<IndoorRouteResult>`
- 源码入口：`lib/NMap/src/index.ts:634`

示例入口：

- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:57`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:75`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:93`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:106`
- `indoorRoute_translucentModelRoute` — `example/src/apiTest/indoorRoute.ts:134`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:148`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:185`

参数展开：

- `opt`: `FindIndoorRouteOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `start`: `{ type: "room"; roomId: string; } | { type: "node"; nodeId: string; }` - 该字段的具体语义需要结合接口场景理解。
  - `end`: `{ type: "room"; roomId: string; } | { type: "node"; nodeId: string; }` - 该字段的具体语义需要结合接口场景理解。
  - `modelOpacity?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `render?`: `boolean | IndoorRouteRenderOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `styleSettings?`: `IndoorRouteStyleSettings | undefined` - 样式相关的附加配置。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### getIndoorRouteFlightData

- 用途：调用 `NMap.getIndoorRouteFlightData()` 完成对应能力。
- 签名：`getIndoorRouteFlightData(opt: GetIndoorRouteFlightDataOptions): Promise<IndoorRouteFlightDataResult>`
- 返回：`Promise<IndoorRouteFlightDataResult>`
- 源码入口：`lib/NMap/src/index.ts:637`

示例入口：

- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:154`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:191`

参数展开：

- `opt`: `GetIndoorRouteFlightDataOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `routeResult`: `IndoorRouteResult` - 该字段的具体语义需要结合接口场景理解。
    - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
    - `buildingId`: `string` - 该字段的具体语义需要结合接口场景理解。
    - `sourceVersion`: `string` - 该字段的具体语义需要结合接口场景理解。
    - `start`: `{ type: "room"; roomId: string; } | { type: "node"; nodeId: string; }` - 该字段的具体语义需要结合接口场景理解。
    - `end`: `{ type: "room"; roomId: string; } | { type: "node"; nodeId: string; }` - 该字段的具体语义需要结合接口场景理解。
    - `totalWeight`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `nodePath`: `Array<string>` - 该字段的具体语义需要结合接口场景理解。
    - `floorPath`: `Array<string>` - 该字段的具体语义需要结合接口场景理解。
    - `segments`: `Array<IndoorRouteSegment>` - 该字段的具体语义需要结合接口场景理解。
    - `renderState?`: `{ routeLayerName: string; routeStaticLayerName?: string | undefined; routeFlowLayerName?: string | undefined; startMarkerLayerName?: string | undefined; endMarkerLayerName?: string | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `warnings`: `Array<string>` - 该字段的具体语义需要结合接口场景理解。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `heightOffset?`: `number | undefined` - 整体高度偏移。
  - `defaultPitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `defaultDelay?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### setIndoorRouteFlowEnabled

- 用途：调用 `NMap.setIndoorRouteFlowEnabled()` 完成对应能力。
- 签名：`setIndoorRouteFlowEnabled(opt: SetIndoorRouteFlowEnabledOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:640`

示例入口：

- `indoorRoute_disableFlow` — `example/src/apiTest/indoorRoute.ts:164`
- `indoorRoute_enableFlow` — `example/src/apiTest/indoorRoute.ts:174`

参数展开：

- `opt`: `SetIndoorRouteFlowEnabledOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `enabled`: `boolean` - 是否启用当前项。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### clearIndoorRouteRender

- 用途：调用 `NMap.clearIndoorRouteRender()` 完成对应能力。
- 签名：`clearIndoorRouteRender(opt: ClearIndoorRouteRenderOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:643`

示例入口：

- `indoorRoute_clearRender` — `example/src/apiTest/indoorRoute.ts:243`

参数展开：

- `opt`: `ClearIndoorRouteRenderOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### updateIndoorRouteConstraints

- 用途：调用 `NMap.updateIndoorRouteConstraints()` 完成对应能力。
- 签名：`updateIndoorRouteConstraints(opt: UpdateIndoorRouteConstraintsOptions): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:646`

示例入口：

- `clearIndoorRouteConstraints` — `example/src/apiTest/indoorRoute.ts:47`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:70`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:88`
- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:56`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:105`
- `indoorRoute_translucentModelRoute` — `example/src/apiTest/indoorRoute.ts:133`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:147`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:184`
- `indoorRoute_clearRender` — `example/src/apiTest/indoorRoute.ts:246`

参数展开：

- `opt`: `UpdateIndoorRouteConstraintsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `mode`: `"add" | "remove" | "clear"` - 该字段的具体语义需要结合接口场景理解。
  - `blockedEdgeIds?`: `Array<string> | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### boxZoom

- 用途：调用 `NMap.boxZoom()` 完成对应能力。
- 签名：`boxZoom(opt: BoxZoomOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:708`

示例入口：

- `boxZoom` — `example/src/apiTest/boxZoom.ts:25`

参数展开：

- `opt`: `BoxZoomOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `"boxZoom" | undefined` - 图层名称；用于创建、查询或控制图层。
  - `styleMapping`: `StyleMapping<BoxZoomStyle>` - 样式映射表；根据样式键把数据映射到不同样式对象。
    - `default`: `BoxZoomStyle` - 默认样式；没有命中其他样式键时使用。
  - `advSettings`: `{ simpleMode?: boolean | undefined; showTip?: boolean | undefined; addPointCursor?: string | undefined; editableCursor?: string | undefined; confirmCursor?: string | undefined; duration?: number | undefined; }` - 高级行为配置。
    - `simpleMode?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `showTip?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `addPointCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `editableCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `confirmCursor?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
    - `duration?`: `number | undefined` - 动画持续时间。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### unlockCamera

- 用途：调用 `NMap.unlockCamera()` 完成对应能力。
- 签名：`unlockCamera(): Promise<void>`
- 返回：`Promise<void>`
- 源码入口：`lib/NMap/src/index.ts:737`

示例入口：

- `camera_unlockCamera` — `example/src/apiTest/camera.ts:17`

参数展开：

该方法没有直接入参。

### captureAtPosition

- 用途：调用 `NMap.captureAtPosition()` 完成对应能力。
- 签名：`captureAtPosition(opt: CaptureAtPositionOptions): Promise<string | undefined>`
- 返回：`Promise<string | undefined>`
- 源码入口：`lib/NMap/src/index.ts:826`

示例入口：

- `captureAtPosition_basic` — `example/src/apiTest/captureAtPosition.ts:60`
- `captureAtPosition_invalidInput` — `example/src/apiTest/captureAtPosition.ts:82`
- `captureAtPosition_outputWidth` — `example/src/apiTest/captureAtPosition.ts:94`
- `captureAtPosition_outputWidth` — `example/src/apiTest/captureAtPosition.ts:100`

参数展开：

- `opt`: `CaptureAtPositionOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `position`: `GeoPosition` - 该字段的具体语义需要结合接口场景理解。
    - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `height`: `number` - 高度。
  - `target`: `GeoPosition` - 该字段的具体语义需要结合接口场景理解。
    - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `height`: `number` - 高度。
  - `horizontalFov`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `verticalFov`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `outputWidth?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `aspectMode?`: `"viewer" | "fov" | "custom" | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `outputAspect?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### viewCorridorAnalysis

- 用途：调用 `NMap.viewCorridorAnalysis()` 完成对应能力。
- 签名：`viewCorridorAnalysis(opt: ViewCorridorAnalysisOptions): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:829`

示例入口：

- `viewCorridorAnalysis_basic` — `example/src/apiTest/viewCorridorAnalysis.ts:83`
- `viewCorridorAnalysis_update` — `example/src/apiTest/viewCorridorAnalysis.ts:89`
- `viewCorridorAnalysis_multiActive` — `example/src/apiTest/viewCorridorAnalysis.ts:112`
- `viewCorridorAnalysis_multiActive` — `example/src/apiTest/viewCorridorAnalysis.ts:116`
- `viewCorridorAnalysis_resultDisabled` — `example/src/apiTest/viewCorridorAnalysis.ts:131`
- `viewCorridorAnalysis_getResult` — `example/src/apiTest/viewCorridorAnalysis.ts:154`

参数展开：

- `opt`: `ViewCorridorAnalysisOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `geometry`: `{ observer: GeoPosition; target: GeoPosition; horizontalFov: number; verticalFov: number; }` - 该字段的具体语义需要结合接口场景理解。
    - `observer`: `GeoPosition` - 该字段的具体语义需要结合接口场景理解。
      - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
      - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
      - `height`: `number` - 高度。
    - `target`: `GeoPosition` - 该字段的具体语义需要结合接口场景理解。
      - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
      - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
      - `height`: `number` - 高度。
    - `horizontalFov`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `verticalFov`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `display?`: `{ corridor?: { color?: string | undefined; outlineColor?: string | undefined; opacity?: number | undefined; } | undefined; result?: { enabled?: boolean | undefined; occludedColor?: string | undefined; } | undefined; markers?: { observer?: ViewCorridorMarkerStyleOptions | undefined; target?: ViewCorridorMarkerStyleOptions | undefined; } | undefined; } | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `state?`: `{ active?: boolean | undefined; } | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### firstPersonView

- 用途：调用 `NMap.firstPersonView()` 完成对应能力。
- 签名：`firstPersonView(opt: FirstPersonViewOptions): Promise<Layer & FirstPersonViewHandle>`
- 返回：`Promise<Layer & FirstPersonViewHandle>`
- 源码入口：`lib/NMap/src/index.ts:844`
- 专项说明：`docs/mapApi/firstPersonView/README.md`

示例入口：

- `firstPersonView_start` — `example/src/apiTest/firstPersonView.ts:30`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:219`

参数展开：

- `opt`: `FirstPersonViewOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `layerName?`: `string | undefined` - 图层名称；用于创建、查询或控制图层。
  - `position`: `{ longitude: number; latitude: number; height?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
    - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `height?`: `number | undefined` - 高度。
  - `heading`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `moveSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `turnAngle?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `advancedSettings?`: `FirstPersonViewAdvancedSettings | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### fixedPointOrbit

- 用途：调用 `NMap.fixedPointOrbit()` 完成对应能力。
- 签名：`fixedPointOrbit(opt: FixedPointOrbitOptions): Promise<Layer & FixedPointOrbitHandle>`
- 返回：`Promise<Layer & FixedPointOrbitHandle>`
- 源码入口：`lib/NMap/src/index.ts:847`

示例入口：

- `fixedPointOrbit_start` — `example/src/apiTest/fixedPointOrbit.ts:34`

参数展开：

- `opt`: `FixedPointOrbitOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `center`: `{ longitude: number; latitude: number; height?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
    - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `height?`: `number | undefined` - 高度。
  - `radius`: `number` - 半径或聚类半径，具体含义取决于接口。
  - `speed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `direction?`: `FixedPointOrbitDirection | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `height?`: `number | undefined` - 高度。
  - `pitch?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `resumeDelayMs?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `resumeSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `returnPoseSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `returnOrbitSpeed?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `continueOrbitDuringReturn?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `autoStart?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

### createBimClipping

- 用途：调用 `NMap.createBimClipping()` 完成对应能力。
- 签名：`createBimClipping(opt?: CreateBimClippingOptions | undefined): Promise<BimClippingHandle>`
- 返回：`Promise<BimClippingHandle>`
- 源码入口：`lib/NMap/src/index.ts:850`
- 专项说明：`docs/mapApi/createBimClipping/README.md`

示例入口：

- `createDemoHandle` — `example/src/apiTest/bimClipping.ts:139`
- `ensureDemoHandle` — `example/src/apiTest/bimClipping.ts:149`
- `bimClipping_createAutoDestroy` — `example/src/apiTest/bimClipping.ts:154`
- `bimClipping_create` — `example/src/apiTest/bimClipping.ts:193`
- `bimClipping_replaceHandle` — `example/src/apiTest/bimClipping.ts:253`

参数展开：

- `opt?`: `CreateBimClippingOptions | undefined` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

### measureAngle

- 用途：调用 `NMap.measureAngle()` 完成对应能力。
- 签名：`measureAngle(): Promise<Layer>`
- 返回：`Promise<Layer>`
- 源码入口：`lib/NMap/src/index.ts:856`

示例入口：

- `measureAngle` — `example/src/apiTest/measureAngle.ts:9`

参数展开：

该方法没有直接入参。
