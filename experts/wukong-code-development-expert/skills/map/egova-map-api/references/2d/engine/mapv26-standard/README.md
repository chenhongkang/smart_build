# `mapv26` 标准接口入口

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 范围

本目录只覆盖 `mapv26` 的标准接口，不覆盖 compat 接口。

标准接口来源仅限以下文件：

- `frontend/engine/mapv26/src/facades/standard/modules/analysis-api.ts`
- `frontend/engine/mapv26/src/facades/standard/modules/graphics-api.ts`
- `frontend/engine/mapv26/src/facades/standard/modules/layer-api.ts`
- `frontend/engine/mapv26/src/facades/standard/modules/ui-api.ts`
- `frontend/engine/mapv26/src/facades/standard/modules/view-api.ts`

## 查询顺序

1. 先确认问题属于哪个标准模块
2. 先看对应模块文档中的方法签名、完整示例和参数含义
3. 再跳到 `frontend/engine/mapv26/src/types.ts` 查看类型定义
4. 再跳到 `frontend/engine/mapv26/examples/` 和 capability 实现确认运行行为

## 模块入口

- `analysis-api.md`
- `graphics-api.md`
- `layer-api.md`
- `ui-api.md`
- `view-api.md`
- `common-types.md`

## 排除项

以下内容不属于本目录说明范围：

- `frontend/engine/mapv26/src/facades/compat/OlMap.ts`
- 兼容旧签名的重载入口
- 仅为 legacy 包袱存在的参数适配逻辑

## 输出要求

每个标准接口文档都必须包含：

- 方法签名
- 返回值形态
- 完整调用示例
- 参数含义说明
- 源码、类型、示例的路径指针
- 图标型能力需要明确说明：是否支持普通 URL、`data:` URL、`Blob`、`File`。

## 标准接口方法清单

### AnalysisApiMethods

用途：处理几何转换、空间关系判断、几何求交、缓冲区分析等“算结果”的问题，适合在拿到坐标或几何后直接做分析计算。

- `buffer`
- `pointInPolygon`
- `geometryToWKT`
- `intersectGeometry`

### GraphicsApiMethods

用途：处理地图上的交互绘制、量算、编辑、取点、清理图形等“人机交互工具类”能力，适合用户在图上手动操作的场景。

- `locateByXY`
- `startMeasure`
- `stopMeasure`
- `drawGeometry`
- `clearDrawGeometry`
- `stopDrawGeometry`
- `editGeometry`
- `stopEdit`
- `clearGraphic`
- `pointSelect`
- `closePointSelect`

### LayerApiMethods

用途：处理图层加载、图层树、定位要素、多对象渲染、聚合、热力图、箭头线以及图层生命周期控制，适合“把数据落到地图上并持续管理”的场景。

- `showGeoserverVTLayer`
- `removeGeoserverVTLayer`
- `showGeoserverVTLabel`
- `hideGeoserverVTLabel`
- `showWMSLayer`
- `removeWMSLayer`
- `identifyWMSLayers`
- `showPipelineTopicLayer`
- `removePipelineTopicLayer`
- `setTreeLayerShow`
- `removeTreeLayer`
- `identifyTreeLayer`
- `getQueryPartByTree`
- `highLightMultiObjectCurrentPosition`
- `showMultiObjectCurrentPosition`
- `showClusterPoints`
- `removeClusterPoints`
- `showHeatmapLayer`
- `removeHeatmapLayer`
- `locateFeatureByCoords`
- `addLineArrow`
- `removeLineArrow`
- `showLocateFeatureByCoords`
- `hideLocateFeatureByCoords`
- `removeLocateFeatureByCoords`
- `activeLocateFeatureLayer`
- `deActiveLocateFeatureLayer`
- `removeLayer`
- `changeLayerVisible`
- `switchGisMapType`

### UiApiMethods

用途：处理地图事件绑定、信息窗展示和地图容器内 UI 控件，适合“监听用户操作”“在点位或位置上弹出说明”以及“展示当前层级”等场景。

- `bindEvent`
- `removeEventBind`
- `showInfoWindow`
- `hideInfoWindow`
- `showCurrentLevelControl`
- `hideCurrentLevelControl`

### ViewApiMethods

用途：处理视角中心、缩放级别、范围拟合、恢复全图、截图等“地图视图控制”问题，适合做页面初始化定位和用户视角跳转。

- `centerAndZoom`
- `setCenterAndZoom`
- `getCenterPointAndLevel`
- `getMapCenter`
- `getMapExtent`
- `getZoomInfo`
- `zoomToExtent`
- `zoomToFullExtent`
- `zoomIn`
- `zoomOut`
- `snapScreen`
