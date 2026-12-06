# NMap Map API Examples

> 这些示例来自 `example/src/apiTest/*`，用于帮助理解调用方式，不应视为唯一规范。

## constructor

- 适用场景：创建 `NMap` 实例并初始化一个或多个场景。

- `example/src/apiTest/release.ts:20`

## addScene

- 适用场景：调用 `NMap.addScene()` 完成对应能力。

- `ensureSubSceneReady` — `example/src/apiTest/dualScreenLinkage.ts:83`
- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:104`
- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:132`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:173`
- `dualScreenLinkage_subSceneMarker` — `example/src/apiTest/dualScreenLinkage.ts:210`

## removeScene

- 适用场景：调用 `NMap.removeScene()` 完成对应能力。

- `dualScreenLinkage_removeSubScene` — `example/src/apiTest/dualScreenLinkage.ts:123`

## dualScreenLinkage

- 适用场景：调用 `NMap.dualScreenLinkage()` 完成对应能力。
- 专项说明：`docs/mapApi/dualScreenLinkage/README.md`

- `dualScreenLinkage_enable` — `example/src/apiTest/dualScreenLinkage.ts:137`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:174`
- `dualScreenLinkage_repeatCall` — `example/src/apiTest/dualScreenLinkage.ts:178`
- `dualScreenLinkage_enablePointerSync` — `example/src/apiTest/dualScreenLinkage.ts:151`

## getScene

- 适用场景：按 `sceneID` 获取单个场景实例。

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

## getState

- 适用场景：获取指定场景的运行状态对象。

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

## getLayer

- 适用场景：按图层名获取单个图层 handle。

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

## zoomToLayer

- 适用场景：定位到指定图层的可视范围。

- `zoomToLayer` — `example/src/apiTest/layerOperation.ts:4`

## hide

- 适用场景：按 `showHideOptions` 批量隐藏图层。

- `bar3D_hide` — `example/src/apiTest/bar3D.ts:158`
- `hideLayer` — `example/src/apiTest/layerOperation.ts:12`
- `region_drill_down` — `example/src/apiTest/region.ts:902`
- `terrain` — `example/src/apiTest/terrain.ts:36`

## show

- 适用场景：按 `showHideOptions` 批量显示图层。

- `bar3D_show` — `example/src/apiTest/bar3D.ts:152`
- `showLayer` — `example/src/apiTest/layerOperation.ts:8`
- `ensureLightingSimulationScene` — `example/src/apiTest/lightingSimulation.ts:107`
- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:122`
- `lightingSimulation_point` — `example/src/apiTest/lightingSimulation.ts:137`
- `lightingSimulation_spot` — `example/src/apiTest/lightingSimulation.ts:157`
- `lightingSimulation_night` — `example/src/apiTest/lightingSimulation.ts:179`
- `lightingSimulation_nightLightIntensity` — `example/src/apiTest/lightingSimulation.ts:215`

## setSceneSettings

- 适用场景：调用 `NMap.setSceneSettings()` 完成对应能力。

- `sceneSettings` — `example/src/apiTest/sceneSettings.ts:22`
- `sceneSettings` — `example/src/apiTest/sceneSettings.ts:39`
- `sceneSettings_fog` — `example/src/apiTest/sceneSettings.ts:60`
- `sceneSettings_fog` — `example/src/apiTest/sceneSettings.ts:67`
- `sceneSettings_fog_visibility` — `example/src/apiTest/sceneSettings.ts:92`
- `sceneSettings_timelineMultiplier` — `example/src/apiTest/sceneSettings.ts:120`
- `sceneSettings_timelineMultiplier` — `example/src/apiTest/sceneSettings.ts:126`

## setSceneLightEffects

- 适用场景：调用 `NMap.setSceneLightEffects()` 完成对应能力。

- `sceneLightEffects_time` — `example/src/apiTest/sceneLightEffects.ts:12`
- `sceneLightEffects_sunMoon` — `example/src/apiTest/sceneLightEffects.ts:25`
- `sceneLightEffects_quality` — `example/src/apiTest/sceneLightEffects.ts:42`
- `sceneLightEffects_hdr` — `example/src/apiTest/sceneLightEffects.ts:51`
- `sceneLightEffects_bloom` — `example/src/apiTest/sceneLightEffects.ts:60`
- `sceneLightEffects_atmosphere` — `example/src/apiTest/sceneLightEffects.ts:75`
- `sceneLightEffects_light` — `example/src/apiTest/sceneLightEffects.ts:88`
- `sceneLightEffects_light` — `example/src/apiTest/sceneLightEffects.ts:102`

## getSceneTime

- 适用场景：调用 `NMap.getSceneTime()` 完成对应能力。

- `sceneTime_getCurrent` — `example/src/apiTest/sceneTime.ts:25`
- `sceneTime_setDateTimeString` — `example/src/apiTest/sceneTime.ts:32`
- `sceneTime_setIso8601` — `example/src/apiTest/sceneTime.ts:48`

## setSceneTime

- 适用场景：调用 `NMap.setSceneTime()` 完成对应能力。

- `sceneTime_setDateTimeString` — `example/src/apiTest/sceneTime.ts:34`
- `sceneTime_setIso8601` — `example/src/apiTest/sceneTime.ts:50`

## weather

- 适用场景：调用 `NMap.weather()` 完成对应能力。
- 专项说明：`docs/mapApi/weather/README.md`

- `weather_sunny` — `example/src/apiTest/weather.ts:13`
- `weather_cloudy` — `example/src/apiTest/weather.ts:23`
- `weather_rainy` — `example/src/apiTest/weather.ts:33`
- `weather_snowy` — `example/src/apiTest/weather.ts:43`
- `weather_foggy` — `example/src/apiTest/weather.ts:53`
- `weather_none` — `example/src/apiTest/weather.ts:63`
- `weather_rainy_override` — `example/src/apiTest/weather.ts:94`

## simplePlane

- 适用场景：绘制简单平面对象。

- `simplePlane` — `example/src/apiTest/simplePlane.ts:39`
- `simplePlane_pulseRing` — `example/src/apiTest/simplePlane.ts:110`
- `simplePlane_pulseRing` — `example/src/apiTest/simplePlane.ts:111`

## marker

- 适用场景：绘制点标记、图标、文字和脚线。
- 专项说明：`docs/mapApi/marker/README.md`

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

## htmlMarker

- 适用场景：调用 `NMap.htmlMarker()` 完成对应能力。
- 专项说明：`docs/mapApi/htmlMarker/README.md`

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

## modelMarker

- 适用场景：绘制模型化点标记。
- 专项说明：`docs/mapApi/modelMarker/README.md`

- `marker_modelMarker` — `example/src/apiTest/marker.ts:921`

## boxAnnotation

- 适用场景：绘制带标注的盒体/框体对象。

- `boxAnnotation` — `example/src/apiTest/boxAnnotation.ts:103`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:145`

## region

- 适用场景：绘制面、区域、挤出面等区域对象。
- 专项说明：`docs/mapApi/region/README.md`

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

## circle

- 适用场景：绘制圆形区域对象。

- `circle_dock` — `example/src/apiTest/circle.ts:36`
- `circle_pulseWave` — `example/src/apiTest/circle.ts:75`
- `dome_circle` — `example/src/apiTest/dome.ts:120`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:146`

## dome

- 适用场景：绘制穹顶类对象。

- `dome_normal` — `example/src/apiTest/dome.ts:48`
- `dome_circle` — `example/src/apiTest/dome.ts:94`
- `groupNames_createRegression` — `example/src/apiTest/groupNames.ts:147`

## terrain

- 适用场景：加载或切换地形。
- 专项说明：`docs/mapApi/terrain/README.md`

- `terrain` — `example/src/apiTest/terrain.ts:12`
- `terrain` — `example/src/apiTest/terrain.ts:27`
- `terrainExaggeration` — `example/src/apiTest/terrainExaggeration.ts:12`

## terrainExaggeration

- 适用场景：调用 `NMap.terrainExaggeration()` 完成对应能力。
- 专项说明：`docs/mapApi/terrainExaggeration/README.md`

- `terrainExaggeration` — `example/src/apiTest/terrainExaggeration.ts:16`

## instanceBox

- 适用场景：批量绘制实例化盒体。

- `instanceBox` — `example/src/apiTest/instaneBox.ts:81`

## beiDouGrid

- 适用场景：绘制北斗网格对象。
- 专项说明：`docs/mapApi/beiDouGrid/README.md`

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

## classifiedField

- 适用场景：绘制固定高度分类色块标量场。
- 专项说明：`docs/mapApi/classifiedField/README.md`

- `createClassifiedField` — `example/src/apiTest/classifiedField.ts:31`
- `classifiedField_explicitBreaks` — `example/src/apiTest/classifiedField.ts:39`
- `classifiedField_autoBreaks` — `example/src/apiTest/classifiedField.ts:65`
- `classifiedField_flipY` — `example/src/apiTest/classifiedField.ts:91`

## wall

- 适用场景：绘制墙体或围栏对象。

- `region_drill_down` — `example/src/apiTest/region.ts:879`
- `wall_pureColor` — `example/src/apiTest/wall.ts:64`
- `wall_texture` — `example/src/apiTest/wall.ts:101`

## excavationAnalysis

- 适用场景：执行开挖分析。
- 专项说明：`docs/mapApi/excavationAnalysis/README.md`

- `drawExcavationRegression` — `example/src/apiTest/excavationAnalysis.ts:328`
- `excavationAnalysis` — `example/src/apiTest/excavationAnalysis.ts:383`
- `excavationAnalysis_multiRegionDepth` — `example/src/apiTest/excavationAnalysis.ts:392`
- `excavationAnalysis_holeRegion` — `example/src/apiTest/excavationAnalysis.ts:401`

## excavationPipeHighlight

- 适用场景：调用 `NMap.excavationPipeHighlight()` 完成对应能力。
- 专项说明：`docs/mapApi/excavationPipeHighlight/README.md`

- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:415`

## tilesetMaskHighlight

- 适用场景：调用 `NMap.tilesetMaskHighlight()` 完成对应能力。
- 专项说明：`docs/mapApi/tilesetMaskHighlight/README.md`

- `tilesetMaskHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:443`

## heightControlAnalysis

- 适用场景：调用 `NMap.heightControlAnalysis()` 完成对应能力。

- `heightControlAnalysis` — `example/src/apiTest/heightControlAnalysis.ts:72`

## heightProfileAnalysis

- 适用场景：调用 `NMap.heightProfileAnalysis()` 完成对应能力。
- 专项说明：`docs/mapApi/heightProfileAnalysis/README.md`

- `heightProfileAnalysis` — `example/src/apiTest/heightProfileAnalysis.ts:90`

## fillAnalysis

- 适用场景：调用 `NMap.fillAnalysis()` 完成对应能力。

- `fillAnalysis` — `example/src/apiTest/fillAnalysis.ts:55`

## floodAnalysis

- 适用场景：调用 `NMap.floodAnalysis()` 完成对应能力。

- `floodAnalysis` — `example/src/apiTest/floodAnalysis.ts:98`

## lightingSimulation

- 适用场景：执行局部灯光模拟覆盖。
- 专项说明：`docs/mapApi/lightingSimulation/README.md`

- `ensureLightingSimulationLayer` — `example/src/apiTest/lightingSimulation.ts:126`
- `lightingSimulation_point` — `example/src/apiTest/lightingSimulation.ts:137`
- `lightingSimulation_spot` — `example/src/apiTest/lightingSimulation.ts:157`
- `lightingSimulation_night` — `example/src/apiTest/lightingSimulation.ts:179`
- `lightingSimulation_nightLightIntensity` — `example/src/apiTest/lightingSimulation.ts:215`

## aspectAnalysis

- 适用场景：调用 `NMap.aspectAnalysis()` 完成对应能力。

- `aspectAnalysis` — `example/src/apiTest/aspectAnalysis.ts:69`
- `aspectAnalysis_heatmap` — `example/src/apiTest/aspectAnalysis.ts:122`

## slopeAnalysis

- 适用场景：调用 `NMap.slopeAnalysis()` 完成对应能力。

- `slopeAnalysis` — `example/src/apiTest/slopeAnalysis.ts:68`
- `slopeAnalysis_heatmap` — `example/src/apiTest/slopeAnalysis.ts:122`

## windowDaylightingAnalysis

- 适用场景：调用 `NMap.windowDaylightingAnalysis()` 完成对应能力。
- 专项说明：`docs/mapApi/windowDaylightingAnalysis/README.md`

- `ensureWindowDaylightingAnalysisHandle` — `example/src/apiTest/windowDaylightingAnalysis.ts:174`
- `windowDaylightingAnalysis_analyzeAll` — `example/src/apiTest/windowDaylightingAnalysis.ts:204`
- `windowDaylightingAnalysis_analyzeWindow` — `example/src/apiTest/windowDaylightingAnalysis.ts:212`
- `windowDaylightingAnalysis_enableClick` — `example/src/apiTest/windowDaylightingAnalysis.ts:220`
- `windowDaylightingAnalysis_disableClick` — `example/src/apiTest/windowDaylightingAnalysis.ts:229`
- `windowDaylightingAnalysis_clear` — `example/src/apiTest/windowDaylightingAnalysis.ts:236`

## siteDaylightingAnalysis

- 适用场景：调用 `NMap.siteDaylightingAnalysis()` 完成对应能力。
- 专项说明：`docs/mapApi/siteDaylightingAnalysis/README.md`
- 运行时补充：`visualization.loading` 仅用于 `heatmap` 分析中的临时提示，会显示文字、呼吸透明度和横向白色荧光扫描线；`periodSeconds` 控制呼吸与 `scanline` 周期，提示会持续到热力图挂载完成后再清理，不代表真实进度，也不会改变 `samples` 或 `statistics`。
- 截图补充：返回的 `SiteDaylightingAnalysisHandle` 提供 `getSnapshot(options?: SiteDaylightingSnapshotOptions): Promise<string>`，用于导出最近一次成功分析结果截图。

- `ensureSiteDaylightingAnalysisHandle` — `example/src/apiTest/siteDaylightingAnalysis.ts:85`
- `siteDaylightingAnalysis_analyze` — `example/src/apiTest/siteDaylightingAnalysis.ts:176`
- `siteDaylightingAnalysis_analyzeCell` — `example/src/apiTest/siteDaylightingAnalysis.ts:184`
- `siteDaylightingAnalysis_analyzeHeatmap` — `example/src/apiTest/siteDaylightingAnalysis.ts:199`
- `siteDaylightingAnalysis_update` — `example/src/apiTest/siteDaylightingAnalysis.ts:277`
- `siteDaylightingAnalysis_getLastResult` — `example/src/apiTest/siteDaylightingAnalysis.ts:298`
- `siteDaylightingAnalysis_clear` — `example/src/apiTest/siteDaylightingAnalysis.ts:305`

## crossSectionalAnalysis

- 适用场景：执行横截面分析。

- `CrossSectionalAnalysis` — `example/src/apiTest/crossSectionalAnalysis.ts:46`

## longitudinalSectionalAnalysis

- 适用场景：执行纵断面分析。

- `LongitudinalSectionalAnalysis` — `example/src/apiTest/longitudinalSectionalAnalysis.ts:35`

## line

- 适用场景：绘制线、折线、流光线等对象。
- 专项说明：`docs/mapApi/line/README.md`

- `line_normal` — `example/src/apiTest/line.ts:64`
- `line_multi_height` — `example/src/apiTest/line.ts:164`
- `line_focus` — `example/src/apiTest/line.ts:294`
- `line_region` — `example/src/apiTest/line.ts:343`
- `line_road` — `example/src/apiTest/line.ts:392`
- `line_conditionStyle` — `example/src/apiTest/line.ts:472`

## trace

- 适用场景：绘制轨迹对象。
- 专项说明：`docs/mapApi/trace/README.md`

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

## migrationPath

- 适用场景：绘制迁徙路径/流向路径。

- `migrationPath_normal` — `example/src/apiTest/migrationPath.ts:124`

## pipeSegment

- 适用场景：调用 `NMap.pipeSegment()` 完成对应能力。
- 专项说明：`docs/mapApi/pipeSegment/README.md`

- `pipeSegment` — `example/src/apiTest/pipeSegment.ts:47`

## model

- 适用场景：加载普通模型对象。
- 专项说明：`docs/mapApi/model/README.md`

- `trace_animation_dezhou` — `example/src/apiTest/deZhou.ts:4399`
- `recreateModelExplodeLayer` — `example/src/apiTest/model.ts:73`
- `model_normal` — `example/src/apiTest/model.ts:108`
- `model_animation` — `example/src/apiTest/model.ts:147`
- `model_pose_edit` — `example/src/apiTest/model.ts:224`
- `model_upAxis_lowercase_z` — `example/src/apiTest/model.ts:299`
- `model_explode_init` — `example/src/apiTest/model.ts:184`

## cimPackage

- 适用场景：调用 `NMap.cimPackage()` 完成对应能力。
- 专项说明：`docs/mapApi/cimPackage/README.md`

- `loadCimPackage` — `example/src/apiTest/cimPackage.ts:371`
- `cimPackage_facade_to_household_trace_debug` — `example/src/apiTest/cimPackage.ts:970`
- `loadCimPackageWithLeftClick` — `example/src/apiTest/cimPackage.ts:560`
- `runCimPackageConcurrencyBenchmark` — `example/src/apiTest/cimPackage.ts:571`
- `cimPackage_cim1` — `example/src/apiTest/cimPackage.ts:774`
- `cimPackage_cim3` — `example/src/apiTest/cimPackage.ts:799`
- `cimPackage_cim4` — `example/src/apiTest/cimPackage.ts:809`
- `cimPackage_terrain_only` — `example/src/apiTest/cimPackage.ts:819`
- `cimPackage_no_buildinghousehold` — `example/src/apiTest/cimPackage.ts:829`

## cimSemanticData

- 适用场景：调用 `NMap.cimSemanticData()` 完成对应能力。
- 专项说明：`docs/mapApi/cimSemanticData/README.md`

- `cimSemanticData_tilesetOnly` — `example/src/apiTest/cimSemanticData.ts:208`
- `cimSemanticData_buildingFacadeAutoPromote` — `example/src/apiTest/cimSemanticData.ts:222`
- `cimSemanticData_buildingFacadeStyled` — `example/src/apiTest/cimSemanticData.ts:259`
- `cimSemanticData_batchColorByBase` — `example/src/apiTest/cimSemanticData.ts:308`
- `cimSemanticData_groupColorAndVisibility` — `example/src/apiTest/cimSemanticData.ts:352`
- `cimSemanticData_regionMaskColoring` — `example/src/apiTest/cimSemanticData.ts:450`
- `region_classificationType` — `example/src/apiTest/region.ts:464`

## tileset

- 适用场景：加载 3D Tiles / BIM / 管线等瓦片数据。
- 专项说明：`docs/mapApi/tileset/README.md`
- 运行时补充：`tileset/building` 创建完成后，可在同一 layer handle 上调用 `setRenderMode(mode, settings?)` 切换 `none`、`glow`、`heightRamp`、`heightBands`。
- 点云示例入口：`pointCloud_load`。
- pointCloud 边界：`advSettings.enabledCustomShader`、`bimSettings`、`clippingPolygons`、`enabledClippingPolygons`、`clippingPolygonsInverse` 会被忽略并输出 warning。
- pointCloud 高亮边界：`focus()` / `blur()` 的 feature 高亮链路和 `focusTilesetByGroup()` 不生效。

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

## i3s

- 适用场景：加载 I3S 数据。

- `building_i3s` — `example/src/apiTest/i3s.ts:15`

## s3m

- 适用场景：加载 S3M 数据。

- `s3m` — `example/src/apiTest/s3m.ts:17`

## focusTilesetByGroup

- 适用场景：按分组聚焦 tileset 内对象。

- `focusTilesetByGroup` — `example/src/apiTest/focusTilesetByGroup.ts:39`

## updateBuildingCoverageOverlay

- 适用场景：调用 `NMap.updateBuildingCoverageOverlay()` 完成对应能力。

- `updateBuildingCoverageOverlayDemo` — `example/src/apiTest/tileset.ts:1014`
- `building_coverage_overlay_covered` — `example/src/apiTest/tileset.ts:1034`
- `building_coverage_overlay_uncovered` — `example/src/apiTest/tileset.ts:1039`
- `building_coverage_overlay_both` — `example/src/apiTest/tileset.ts:1044`

## clearBuildingCoverageOverlay

- 适用场景：调用 `NMap.clearBuildingCoverageOverlay()` 完成对应能力。

- `building_coverage_overlay_clear` — `example/src/apiTest/tileset.ts:1050`

## flowAnalysisToggle

- 适用场景：切换流向分析相关可视化状态。

- `flowAnalysisToggle` — `example/src/apiTest/flowAnalysisToggle.ts:13`

## getBimTree

- 适用场景：获取 BIM tileset 的运行时目录树，适合第三方目录树 UI 接线。
- 专项说明：`docs/mapApi/getBimTree/README.md`

- `building_bim_indoor_demo` — `example/src/apiTest/indoorBimDemo.ts:86`
- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1789`

## expandBimFloors

- 适用场景：调用 `NMap.expandBimFloors()` 完成对应能力。

- `building_bim_smzj_explode` — `example/src/apiTest/tileset.ts:1831`

## restoreBimFloors

- 适用场景：调用 `NMap.restoreBimFloors()` 完成对应能力。

- `building_bim_smzj_restore` — `example/src/apiTest/tileset.ts:1838`

## setBimNodeVisible

- 适用场景：按 `nodeId` 控制 BIM 目录树节点显隐。
- 专项说明：`docs/mapApi/setBimNodeVisible/README.md`

- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1805`
- `building_bim_tree_runtime` — `example/src/apiTest/tileset.ts:1818`

## bindIndoorRouteSource

- 适用场景：调用 `NMap.bindIndoorRouteSource()` 完成对应能力。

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

## findIndoorRoute

- 适用场景：调用 `NMap.findIndoorRoute()` 完成对应能力。

- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:57`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:75`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:93`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:106`
- `indoorRoute_translucentModelRoute` — `example/src/apiTest/indoorRoute.ts:134`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:148`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:185`

## getIndoorRouteFlightData

- 适用场景：调用 `NMap.getIndoorRouteFlightData()` 完成对应能力。

- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:154`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:191`

## setIndoorRouteFlowEnabled

- 适用场景：调用 `NMap.setIndoorRouteFlowEnabled()` 完成对应能力。

- `indoorRoute_disableFlow` — `example/src/apiTest/indoorRoute.ts:164`
- `indoorRoute_enableFlow` — `example/src/apiTest/indoorRoute.ts:174`

## clearIndoorRouteRender

- 适用场景：调用 `NMap.clearIndoorRouteRender()` 完成对应能力。

- `indoorRoute_clearRender` — `example/src/apiTest/indoorRoute.ts:243`

## updateIndoorRouteConstraints

- 适用场景：调用 `NMap.updateIndoorRouteConstraints()` 完成对应能力。

- `clearIndoorRouteConstraints` — `example/src/apiTest/indoorRoute.ts:47`
- `indoorRoute_stairsRoute` — `example/src/apiTest/indoorRoute.ts:70`
- `indoorRoute_elevatorRoute` — `example/src/apiTest/indoorRoute.ts:88`
- `indoorRoute_defaultRoute` — `example/src/apiTest/indoorRoute.ts:56`
- `indoorRoute_lightTrailRoute` — `example/src/apiTest/indoorRoute.ts:105`
- `indoorRoute_translucentModelRoute` — `example/src/apiTest/indoorRoute.ts:133`
- `indoorRoute_getFlightData` — `example/src/apiTest/indoorRoute.ts:147`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:184`
- `indoorRoute_clearRender` — `example/src/apiTest/indoorRoute.ts:246`

## heatmap

- 适用场景：绘制热力图。
- 3D 高度补充：`advSettings.heightScale` 控制 3D 高度拉伸，`meshGranularity` 控制几何细分，`heightChannel` 默认使用 `alpha` 强度通道以避免渐变色红色通道削平高值区。
- 数据补全补充：`advSettings.interpolation.enabled` 显式开启后使用 `method: 'idw'` 做少量点插值补全，可通过 `gridSize`、`maxGeneratedPoints`、`power`、`minSourcePoints` 控制生成密度和 IDW 参数。

- `createHeatmap` — `example/src/apiTest/heatmap.ts:4012`
- `heatmap_3d` — `example/src/apiTest/heatmap.ts:4152`
- `heatmap_3d_interpolation` — `example/src/apiTest/heatmap.ts:4218`
- `heatmap` — `example/src/apiTest/heatmap.ts:4063`
- `heatmap_ground` — `example/src/apiTest/heatmap.ts:4068`

## laserBeam

- 适用场景：绘制激光束对象。

- `laserBeam` — `example/src/apiTest/laserBeam.ts:23`

## detection

- 适用场景：执行探测/侦测类可视化。

- `detection_radarDetection` — `example/src/apiTest/detection.ts:74`
- `detection_radarDetection_trace` — `example/src/apiTest/detection.ts:891`

## gridGround

- 适用场景：绘制地面网格。

- `gridGround` — `example/src/apiTest/gridGround.ts:35`

## ellipsoidGround

- 适用场景：绘制椭球地面或遮罩区域。

- `ellipsoidGround` — `example/src/apiTest/ellipsoidGround.ts:43`

## water

- 适用场景：绘制水面。

- `water_ocean` — `example/src/apiTest/water.ts:55`
- `water_reflection` — `example/src/apiTest/water.ts:98`
- `water_default` — `example/src/apiTest/water.ts:176`

## greenSpace

- 适用场景：绘制绿地。

- `greenSpace` — `example/src/apiTest/greenSpace.ts:39`

## globeImageryFocus

- 适用场景：聚焦底图影像区域或范围。

- `effect_globeImageryFocus` — `example/src/apiTest/effect.ts:108`
- `effect_globeImageryFocus` — `example/src/apiTest/effect.ts:118`
- `effect_globeImageryFocusFalloffOverlay` — `example/src/apiTest/effect.ts:128`
- `effect_globeImageryClipping` — `example/src/apiTest/effect.ts:156`

## wms

- 适用场景：加载 WMS 服务图层。

- `wms` — `example/src/apiTest/wms.ts:17`
- `wms` — `example/src/apiTest/wms.ts:29`

## drawRegion

- 适用场景：启动交互式面绘制。
- 专项说明：`docs/mapApi/drawRegion/README.md`

- `drawRegion` — `example/src/apiTest/drawRegion.ts:49`

## drawLine

- 适用场景：启动交互式线绘制。
- 专项说明：`docs/mapApi/drawLine/README.md`

- `startDrawLine` — `example/src/apiTest/drawLine.ts:12`
- `drawLine` — `example/src/apiTest/drawLine.ts:57`
- `drawLine_singleSegment` — `example/src/apiTest/drawLine.ts:99`

## drawPoint

- 适用场景：启动交互式点绘制。
- 专项说明：`docs/mapApi/drawPoint/README.md`

- `drawPoint` — `example/src/apiTest/drawPoint.ts:32`

## drawCircle

- 适用场景：启动交互式圆绘制。

- `drawCircle` — `example/src/apiTest/drawCircle.ts:35`

## drawRectangle

- 适用场景：启动交互式矩形绘制。

- `drawRectangle` — `example/src/apiTest/drawRectangle.ts:29`

## boxZoom

- 适用场景：调用 `NMap.boxZoom()` 完成对应能力。

- `boxZoom` — `example/src/apiTest/boxZoom.ts:25`

## globeEvent

- 适用场景：监听地球表面的点击、拾取与坐标返回。
- 专项说明：`docs/mapApi/globeEvent/README.md`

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

## sti

- 适用场景：加载 STI 数据源。

- `sti` — `example/src/apiTest/sti.ts:15`

## flyTo

- 适用场景：让相机飞行到指定位置或范围。
- 专项说明：`docs/mapApi/flyTo/README.md`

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

## lookAt

- 适用场景：让相机朝向指定目标观察。
- 专项说明：`docs/mapApi/lookAt/README.md`

- `camera_unlockCamera` — `example/src/apiTest/camera.ts:7`

## unlockCamera

- 适用场景：调用 `NMap.unlockCamera()` 完成对应能力。

- `camera_unlockCamera` — `example/src/apiTest/camera.ts:17`

## switchSkyBox

- 适用场景：切换天空盒配置。
- 专项说明：`docs/mapApi/switchSkyBox/README.md`

- `sceneLightEffects_sunMoon` — `example/src/apiTest/sceneLightEffects.ts:21`
- `switchSkyBox` — `example/src/apiTest/switchSkyBox.ts:10`

## getCameraDetail

- 适用场景：获取当前相机参数与位置详情。

- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:112`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:207`

## lockOn

- 适用场景：锁定跟踪目标或目标效果。
- 专项说明：`docs/mapApi/lockOn/README.md`

- `lockOn_cross` — `example/src/apiTest/lockOn.ts:20`
- `lockOn_multi` — `example/src/apiTest/lockOn.ts:53`

## surfaceTranslucency

- 适用场景：获取或设置地表透明度。
- 专项说明：`docs/mapApi/surfaceTranslucency/README.md`

- `excavationPipeHighlight_volume` — `example/src/apiTest/excavationAnalysis.ts:410`
- `focusTilesetByGroup` — `example/src/apiTest/focusTilesetByGroup.ts:7`
- `pipe_focus` — `example/src/apiTest/tileset.ts:1171`
- `pipe_passive_focus` — `example/src/apiTest/tileset.ts:1293`
- `pipe_flow` — `example/src/apiTest/tileset.ts:1401`

## switchAutoTranslucency

- 适用场景：切换自动地透逻辑。
- 专项说明：`docs/mapApi/switchAutoTranslucency/README.md`

- `switchAutoTranslucency` — `example/src/apiTest/switchAutoTranslucency.ts:11`

## effect

- 适用场景：启用后处理或空间特效。
- 专项说明：`docs/mapApi/effect/README.md`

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

## sceneTransition

- 适用场景：执行场景过渡特效。

- `region_drill_down` — `example/src/apiTest/region.ts:876`
- `sceneTransition` — `example/src/apiTest/sceneTransition.ts:10`

## geoAnchor

- 适用场景：创建地理锚点图层。
- 专项说明：`docs/mapApi/geoAnchor/README.md`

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

## focus

- 适用场景：聚焦指定要素。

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

## blur

- 适用场景：取消聚焦或失焦当前要素。

- `callback` — `example/src/apiTest/globeEvent.ts:62`
- `callback` — `example/src/apiTest/htmlMarker.ts:1123`
- `building_focus` — `example/src/apiTest/tileset.ts:892`

## setView

- 适用场景：直接设置当前视角。

- `dualScreenLinkage_initSubScene` — `example/src/apiTest/dualScreenLinkage.ts:113`
- `water_ocean` — `example/src/apiTest/water.ts:58`
- `water_default` — `example/src/apiTest/water.ts:177`

## setCameraLimit

- 适用场景：设置相机活动约束。

- `setCameraLimit` — `example/src/apiTest/setCameraLimit.ts:22`

## captureAtPosition

- 适用场景：调用 `NMap.captureAtPosition()` 完成对应能力。

- `captureAtPosition_basic` — `example/src/apiTest/captureAtPosition.ts:60`
- `captureAtPosition_invalidInput` — `example/src/apiTest/captureAtPosition.ts:82`
- `captureAtPosition_outputWidth` — `example/src/apiTest/captureAtPosition.ts:94`
- `captureAtPosition_outputWidth` — `example/src/apiTest/captureAtPosition.ts:100`

## viewCorridorAnalysis

- 适用场景：调用 `NMap.viewCorridorAnalysis()` 完成对应能力。

- `viewCorridorAnalysis_basic` — `example/src/apiTest/viewCorridorAnalysis.ts:83`
- `viewCorridorAnalysis_update` — `example/src/apiTest/viewCorridorAnalysis.ts:89`
- `viewCorridorAnalysis_multiActive` — `example/src/apiTest/viewCorridorAnalysis.ts:112`
- `viewCorridorAnalysis_multiActive` — `example/src/apiTest/viewCorridorAnalysis.ts:116`
- `viewCorridorAnalysis_resultDisabled` — `example/src/apiTest/viewCorridorAnalysis.ts:131`
- `viewCorridorAnalysis_getResult` — `example/src/apiTest/viewCorridorAnalysis.ts:154`

## executeFlightRoute

- 适用场景：执行预设飞行路线。

- `executeFlightRoute` — `example/src/apiTest/executeFlightRoute.ts:9`
- `flightRoute` — `example/src/apiTest/flightRoute.ts:53`
- `indoorRoute_executeFlightRoute` — `example/src/apiTest/indoorRoute.ts:196`

## visibilityAnalysis

- 适用场景：执行通视分析。

- `visibilityAnalysis` — `example/src/apiTest/visibilityAnalysis.ts:31`
- `visibilityAnalysis_withPositions` — `example/src/apiTest/visibilityAnalysis.ts:66`

## measureDistance

- 适用场景：启动测距工具。

- `measureDistance` — `example/src/apiTest/measureDistance.ts:24`
- `measureDistance_multi_A` — `example/src/apiTest/measureDistance.ts:40`
- `measureDistance_multi_B` — `example/src/apiTest/measureDistance.ts:45`
- `measureDistance_withGroup` — `example/src/apiTest/measureDistance.ts:58`

## measureArea

- 适用场景：启动测面工具。

- `measureArea` — `example/src/apiTest/measureArea.ts:14`
- `measureArea_multi_A` — `example/src/apiTest/measureArea.ts:29`
- `measureArea_multi_B` — `example/src/apiTest/measureArea.ts:33`
- `measureArea_withGroup` — `example/src/apiTest/measureArea.ts:45`

## firstPersonView

- 适用场景：调用 `NMap.firstPersonView()` 完成对应能力。
- 专项说明：`docs/mapApi/firstPersonView/README.md`

- `firstPersonView_start` — `example/src/apiTest/firstPersonView.ts:30`
- `indoorRoute_startFirstPersonView` — `example/src/apiTest/indoorRoute.ts:219`

## fixedPointOrbit

- 适用场景：调用 `NMap.fixedPointOrbit()` 完成对应能力。

- `fixedPointOrbit_start` — `example/src/apiTest/fixedPointOrbit.ts:34`

## createBimClipping

- 适用场景：调用 `NMap.createBimClipping()` 完成对应能力。
- 专项说明：`docs/mapApi/createBimClipping/README.md`

- `createDemoHandle` — `example/src/apiTest/bimClipping.ts:139`
- `ensureDemoHandle` — `example/src/apiTest/bimClipping.ts:149`
- `bimClipping_createAutoDestroy` — `example/src/apiTest/bimClipping.ts:154`
- `bimClipping_create` — `example/src/apiTest/bimClipping.ts:193`
- `bimClipping_replaceHandle` — `example/src/apiTest/bimClipping.ts:253`

## measureHeight

- 适用场景：启动测高工具。

- `measureHeight` — `example/src/apiTest/measureHeight.ts:9`

## measureAngle

- 适用场景：调用 `NMap.measureAngle()` 完成对应能力。

- `measureAngle` — `example/src/apiTest/measureAngle.ts:9`

## splitView

- 适用场景：创建分屏/卷帘视图。

- `splitView` — `example/src/apiTest/splitView.ts:10`

## particle

- 适用场景：绘制粒子效果。

- `gas_diffusion` — `example/src/apiTest/particle.ts:34`
- `smoke_color_compare` — `example/src/apiTest/particle.ts:70`
- `smoke_color_compare` — `example/src/apiTest/particle.ts:83`
- `rain_particle` — `example/src/apiTest/particle.ts:132`
- `snow_particle` — `example/src/apiTest/particle.ts:162`

## ringScan

- 适用场景：绘制环扫效果。

- `scanRing` — `example/src/apiTest/ringScan.ts:52`

## collisionAnalysis

- 适用场景：执行碰撞分析。

- `collisionAnalysis` — `example/src/apiTest/collisionAnalysis.ts:45`

## viewshedAnalysis

- 适用场景：执行可视域分析。

- `viewshedAnalysis` — `example/src/apiTest/viewshedAnalysis.ts:26`
- `viewshedAnalysis_withPositions_showObserverPoint` — `example/src/apiTest/viewshedAnalysis.ts:52`
- `viewshedAnalysis_withPositions` — `example/src/apiTest/viewshedAnalysis.ts:85`

## viewFrustum

- 适用场景：绘制或分析视锥体。
- 专项说明：`docs/mapApi/viewFrustum/README.md`

- `viewFrustum_normal` — `example/src/apiTest/viewFrustum.ts:64`
- `viewFrustum_update` — `example/src/apiTest/viewFrustum.ts:100`
- `viewFrustum_video` — `example/src/apiTest/viewFrustum.ts:170`

## vectorVideoProjection

- 适用场景：执行矢量视频投影。

- `vectorVideoProjection_historical` — `example/src/apiTest/vectorVideoProjection.ts:91`
- `vectorVideoProjection_chunkData` — `example/src/apiTest/vectorVideoProjection.ts:201`
- `vectorVideoProjection_quickSpin` — `example/src/apiTest/vectorVideoProjection.ts:532`

## bar3D

- 适用场景：绘制 3D 柱状体。

- `bar3D` — `example/src/apiTest/bar3D.ts:145`

## windField

- 适用场景：绘制风场。

- `windField` — `example/src/apiTest/windField.ts:8026`

## histogram

- 适用场景：绘制柱状统计图。

- `histogram` — `example/src/apiTest/histogram.ts:258`

## removeLayers

- 适用场景：按图层名批量移除图层。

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

## removeGroups

- 适用场景：按分组批量移除图层。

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

## release

- 适用场景：释放指定场景资源。

- `release` — `example/src/apiTest/release.ts:14`
