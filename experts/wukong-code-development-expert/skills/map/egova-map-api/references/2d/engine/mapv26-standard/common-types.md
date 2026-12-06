# `mapv26` 标准接口公共类型

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 来源范围

本页只整理以下来源中，被多个标准模块共用的类型：

- `frontend/engine/mapv26/src/types.ts`
- `frontend/engine/mapv26/src/facades/standard/modules/*.ts`

不整理 compat 专用参数。

## 常见返回值

### `boolean`

- 含义：同步本地操作是否执行成功
- 常见场景：`centerAndZoom`、`zoomIn`、`pointInPolygon`

### `Promise<boolean>`

- 含义：运行时异步动作是否执行成功
- 常见场景：`drawGeometry`、`setTreeLayerShow`、`showInfoWindow`

### `Promise<Mapv26LayerHandle>`

- 含义：创建或更新一个托管图层，并返回可继续操作的 handle
- 常见场景：`showGeoserverVTLayer`、`showHeatmapLayer`、`locateFeatureByCoords`

### `string[] | null`

- 含义：同步返回字符串数组格式的视图信息；取不到则为 `null`
- 常见场景：`getCenterPointAndLevel`、`getMapCenter`

### 范围对象或数组

- 含义：同步返回当前地图范围；是否走 callback 会影响返回形态
- 常见场景：`getMapExtent`

## 通用 callback 约定

### 回调可选

标准接口里大多数 callback 参数都是可选的；如果方法签名带 `callback?`，表示：

- 不传也应能执行主流程
- 传入时需要遵守对应 payload 结构

### callback 的真实 payload 以源码和类型定义为准

查询 callback 时优先查看：

1. `frontend/engine/mapv26/src/types.ts`
2. 对应 capability 实现文件
3. `frontend/engine/mapv26/examples/`

## 常见 options 查询路径

### 图形与交互类

- `LocateByXYOptions`
- `StartMeasureOptions`
- `DrawGeometryOptions`
- `EditGeometryOptions`
- `PointSelectOptions`
- `ClearGraphicOptions`

### 图层类

- `ShowGeoserverVTLayerOptions`
- `GeoserverVTLabelOptions`
- `ShowWMSLayerOptions`
- `SetTreeLayerShowOptions`
- `IdentifyTreeLayerOptions`
- `GetQueryPartByTreeOptions`
- `HighlightObjectsOptions`
- `ShowMultiObjectCurrentPositionOptions`
- `ClusterPointsOptions`
- `ShowHeatmapLayerOptions`
- `LocateFeatureByCoordsOptions`
- `AddLineArrowOptions`
- `LocateFeatureActivationOptions`
- `LocateFeatureActivationFilter`

### UI 与视图类

- `ShowInfoWindowStyle`
- `ShowInfoWindowOptions`
- `CenterAndZoomOptions`

## 使用方式

每个标准模块文档都会：

1. 先解释方法本身的顶层参数
2. 再把 options 类型指向本页和 `src/types.ts`
3. 对该方法最关键的字段补充完整示例和字段含义

## 边界说明

- 本页是公共类型入口，不替代方法页本身的完整示例。
- 若某个字段只在一个模块使用，应优先写回该模块文档，而不是塞到本页。

## 当前层级控件类型

### `Mapv26ControlPosition`

`'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'`

### `CurrentLevelControlOptions`

- `id?: string`：控件实例 id，默认 `current-level`
- `visible?: boolean`：初始化配置中只有 `true` 会自动显示
- `position?: Mapv26ControlPosition`：默认 `bottom-right`
- `top?: number | string` / `left?: number | string` / `right?: number | string` / `bottom?: number | string`：相对地图容器偏移
- `className?: string`：附加类名
- `formatter?: (context: CurrentLevelControlFormatterContext) => string`：自定义文案；不传时默认展示 `${level}级`

### `CurrentLevelControlFormatterContext`

- `zoom: number | null`：OpenLayers 内部 zoom
- `startLevel: number`：当前底图 startLevel
- `rawLevel: number | null`：未四舍五入的 `zoom + startLevel`
- `level: number | null`：`Math.round(zoom + startLevel)` 后的业务层级

### `Mapv26ControlsOptions`

- `currentlevel?: CurrentLevelControlOptions | string`：初始化控件配置，可接收对象或 JSON 字符串；默认不开启
- 兼容读取 `mapConfig.params.currentlevel` 和历史拼写 `mapConfig.params.curentlevel`；`controls.currentlevel` 优先级更高
