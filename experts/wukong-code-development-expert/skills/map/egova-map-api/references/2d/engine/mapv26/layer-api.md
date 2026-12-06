# `mapv26` 标准接口：LayerApiMethods

## 模块用途

本模块用于处理“把数据和图层真正落到地图上并持续管理”的问题，覆盖：

- VT / WMS 图层加载
- 图层树组合展示与查询
- 多对象渲染与高亮
- 聚合点与热力图
- 坐标定位要素、箭头线与图层生命周期管理

如果你的问题是“数据怎么上图、怎么高亮、怎么管理图层”，优先看这一组接口。

## 方法分组

### 底图与图层加载

- `showGeoserverVTLayer`
- `removeGeoserverVTLayer`
- `showGeoserverVTLabel`
- `hideGeoserverVTLabel`
- `updateGeoserverVTFilter`
- `showWMSLayer`
- `removeWMSLayer`
- `identifyWMSLayers`
- `showPipelineTopicLayer`
- `updatePipelineTopicFilter`
- `removePipelineTopicLayer`

### 图层树与查询

- `setTreeLayerShow`
- `removeTreeLayer`
- `identifyTreeLayer`
- `getQueryPartByTree`

### 多对象与聚合

- `highLightMultiObjectCurrentPosition`
- `showMultiObjectCurrentPosition`
- `showClusterPoints`
- `removeClusterPoints`

### 热力、定位、箭头

- `showHeatmapLayer`
- `removeHeatmapLayer`
- `showBaseGridLayer`
- `removeBaseGridLayer`
- `showTraceGradientLayer`
- `removeTraceGradientLayer`
- `excuteTraceMethod`
- `showGradientLayerPopup`
- `locateFeatureByCoords`
- `addLineArrow`
- `removeLineArrow`
- `showLocateFeatureByCoords`
- `hideLocateFeatureByCoords`
- `removeLocateFeatureByCoords`
- `activeLocateFeatureLayer`
- `deActiveLocateFeatureLayer`

### 通用生命周期

- `removeLayer`
- `changeLayerVisible`

## 方法签名总览

| 方法 | 签名 | 返回值 |
| --- | --- | --- |
| `showGeoserverVTLayer` | `showGeoserverVTLayer(id, options)` | `Promise<Mapv26LayerHandle>` |
| `removeGeoserverVTLayer` | `removeGeoserverVTLayer(id)` | `Promise<boolean>` |
| `showGeoserverVTLabel` | `showGeoserverVTLabel(id, label)` | `Promise<boolean>` |
| `hideGeoserverVTLabel` | `hideGeoserverVTLabel(id)` | `Promise<boolean>` |
| `updateGeoserverVTFilter` | `updateGeoserverVTFilter(id, where?)` | `Promise<boolean>` |
| `showWMSLayer` | `showWMSLayer(id, options)` | `Promise<Mapv26LayerHandle>` |
| `removeWMSLayer` | `removeWMSLayer(id)` | `Promise<boolean>` |
| `identifyWMSLayers` | `identifyWMSLayers(options)` | `Promise<boolean>` |
| `showPipelineTopicLayer` | `showPipelineTopicLayer(id, options)` | `Promise<Mapv26LayerHandle>` |
| `updatePipelineTopicFilter` | `updatePipelineTopicFilter(id, where?)` | `Promise<boolean>` |
| `removePipelineTopicLayer` | `removePipelineTopicLayer(id)` | `Promise<boolean>` |
| `setTreeLayerShow` | `setTreeLayerShow(options)` | `Promise<boolean>` |
| `removeTreeLayer` | `removeTreeLayer(id)` | `Promise<boolean>` |
| `identifyTreeLayer` | `identifyTreeLayer(options, callback)` | `Promise<boolean>` |
| `getQueryPartByTree` | `getQueryPartByTree(options, callback)` | `Promise<boolean>` |
| `highLightMultiObjectCurrentPosition` | `highLightMultiObjectCurrentPosition(layerId, options)` | `Promise<boolean>` |
| `showMultiObjectCurrentPosition` | `showMultiObjectCurrentPosition(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `showClusterPoints` | `showClusterPoints(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `removeClusterPoints` | `removeClusterPoints(layerId)` | `Promise<boolean>` |
| `showHeatmapLayer` | `showHeatmapLayer(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `removeHeatmapLayer` | `removeHeatmapLayer(layerId)` | `Promise<boolean>` |
| `showBaseGridLayer` | `showBaseGridLayer(layerId, options)` | `Promise<BaseGridLayerHandle>` |
| `removeBaseGridLayer` | `removeBaseGridLayer(layerId)` | `Promise<boolean>` |
| `showTraceGradientLayer` | `showTraceGradientLayer(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `removeTraceGradientLayer` | `removeTraceGradientLayer(layerId)` | `Promise<boolean>` |
| `excuteTraceMethod` | `excuteTraceMethod(layerId, methodName, args?)` | `Promise<unknown>` |
| `showGradientLayerPopup` | `showGradientLayerPopup(layerId, index)` | `Promise<boolean>` |
| `locateFeatureByCoords` | `locateFeatureByCoords(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `addLineArrow` | `addLineArrow(layerId, options)` | `Promise<Mapv26LayerHandle>` |
| `removeLineArrow` | `removeLineArrow(layerId)` | `Promise<boolean>` |
| `showLocateFeatureByCoords` | `showLocateFeatureByCoords(layerId)` | `Promise<boolean>` |
| `hideLocateFeatureByCoords` | `hideLocateFeatureByCoords(layerId)` | `Promise<boolean>` |
| `removeLocateFeatureByCoords` | `removeLocateFeatureByCoords(layerId)` | `Promise<boolean>` |
| `activeLocateFeatureLayer` | `activeLocateFeatureLayer(layerId, config?, filter?)` | `Promise<boolean>` |
| `deActiveLocateFeatureLayer` | `deActiveLocateFeatureLayer(layerId, filter?)` | `Promise<boolean>` |
| `removeLayer` | `removeLayer(layerId)` | `Promise<boolean>` |
| `changeLayerVisible` | `changeLayerVisible(layerId, visible)` | `Promise<boolean>` |
| `switchGisMapType` | `switchGisMapType(options)` | `Promise<boolean>` |

## `showGeoserverVTLayer` / `removeGeoserverVTLayer`

用途：加载或移除 GeoServer 矢量瓦片图层，适合展示矢量业务图层，并按样式、标签和点击事件做统一管理。

### `showGeoserverVTLayer` / `removeGeoserverVTLayer` 完整示例

```ts
const vtHandle = await emap.showGeoserverVTLayer('vt-demo', {
  layerId: 'vt-demo',
  serviceId: 'svc-001',
  serviceLayerId: 'road_layer',
  serviceStyle: 'default',
  visible: true,
  minZoom: 3,
  maxZoom: 18,
  zIndex: 10,
  cacheSize: 512,
  zoom: 12,
  enableFlowLine: false,
  flowLineColor: '#00ffff',
  flowLineWidth: 3,
  flowLineMinZoom: 10,
  flowLineMaxZoom: 18,
  flowLineFeatureFilter(properties, { zoom }) {
    const type = properties.type;
    return type === 1 || type === '1' || (zoom !== null && zoom >= 20 && (type === 2 || type === '2'));
  },
  clickanimation: false,
  clickAnimationColor: '#ff4d4f',
  label: {
    field: 'name',
    minZoom: 10,
    maxZoom: 18,
    declutter: true,
    style: {
      fill: { color: '#ffffff' },
      stroke: { color: '#000000', width: 2 },
      fontSize: 12,
      offsetY: -12,
    },
  },
  onClick(event) {
    console.log(event.properties);
  },
});

await emap.removeGeoserverVTLayer('vt-demo');
```

### `showGeoserverVTLabel` / `hideGeoserverVTLabel` / `updateGeoserverVTFilter` 完整示例

```ts
await emap.showGeoserverVTLabel('vt-demo', {
  field: 'name',
  minZoom: 10,
  maxZoom: 18,
  style: {
    fill: { color: '#ffffff' },
    stroke: { color: '#000000', width: 2 },
    fontSize: 12,
  },
});

await emap.updateGeoserverVTFilter('vt-demo', "STATUS = '1'");
await emap.hideGeoserverVTLabel('vt-demo');
```

### `showGeoserverVTLayer` / `removeGeoserverVTLayer` 参数含义

- `id`：托管图层 id
- `options.layerId`：业务层自定义 id，通常与 `id` 保持一致
- `serviceId` / `serviceLayerId`：矢量瓦片服务标识
- `serviceStyle`：写入 GeoServer WMTS 请求 URL 的 `STYLE` 参数
- `visible` / `minZoom` / `maxZoom` / `zIndex` / `cacheSize`：图层基础控制参数
- `enableFlowLine` 及其相关字段：流动线效果控制
- `flowLineFeatureFilter(properties, { zoom })`：只过滤 flowline 候选集，不影响主 VT 图层、标签、点击动画或 fullLine overlay；`zoom` 为业务层级（`view.getZoom()` + `startLevel`），无法读取时为 `null`
- `label`：标签配置，结构来源于 `GeoserverVTLabelOptions`
- `onClick`：图层点击回调
- `showGeoserverVTLabel(id, label)`：对已有 VT 图层显示标注
- `hideGeoserverVTLabel(id)`：隐藏已有 VT 图层标注
- `updateGeoserverVTFilter(id, where)`：更新已有 VT 图层过滤条件；`where` 可传字符串、`null` 或不传

flowline 过滤顺序固定为：VT 本身过滤（`where` 编译结果 + `featureFilter`）先执行，只有通过后才会调用 `flowLineFeatureFilter`。flowline 专属过滤只能继续收窄候选集，不能把 VT 已过滤掉的要素重新展示为 flowline。

## `showWMSLayer` / `removeWMSLayer`

用途：加载或移除 WMS 图层，适合展示服务端栅格 / 动态地图服务，并通过 where 条件控制显示内容。

### `showWMSLayer` / `removeWMSLayer` 完整示例

```ts
await emap.showWMSLayer('wms-demo', {
  layerId: 'wms-demo',
  serviceId: 'svc-002',
  serviceLayerId: 'parcel_layer',
  zoom: 12,
  where: 'STATUS = 1',
  style: '',
  visible: true,
  minZoom: 0,
  maxZoom: 20,
  zIndex: 8,
  cacheSize: 256,
});

await emap.removeWMSLayer('wms-demo');
```

### `identifyWMSLayers` 完整示例

```ts
await emap.identifyWMSLayers({
  stop: false,
  tolerance: 10,
  layerIds: ['wms-demo'],
  geometryField: 'geom',
  callback(info) {
    console.log(info.position, info.layerId, info.features);
  },
});
```

### `showWMSLayer` / `removeWMSLayer` 参数含义

- `where`：WMS 过滤条件
- `style`：服务端样式名
- `zoom`：图层加载完成后，缩放到图层中心并设置到指定层级
- 其余基础图层控制字段与 VT 图层类似
- `identifyWMSLayers.options.stop`：是否停止当前识别流程
- `identifyWMSLayers.options.tolerance`：点查容差
- `identifyWMSLayers.options.layerIds`：限定参与点查的 WMS 图层 id
- `identifyWMSLayers.options.callback`：点查结果回调，返回命中要素、点击坐标和可选图层 id

## `showPipelineTopicLayer` / `removePipelineTopicLayer`

用途：用一个入口同时编排管点管线 WMS 总览图层和 VT 细节图层。外层 `where` 会透传给 WMS 与 VT：WMS 继续走服务端过滤，VT 只走前端 `featureFilter`，不向 VT 请求拼接 `CQL_FILTER`。flowline 专属过滤放在 `vt.flowLineFeatureFilter` 中，仍复用 VT 的过滤优先级规则。

```ts
await emap.showPipelineTopicLayer('pipeline-topic-demo', {
  layerId: 5501,
  where: "(gxlx='雨水' or gxlx='污水') and (gdjb='主干管网' or gdjb='次干管网')",
  wms: { minZoom: 0, maxZoom: 14 },
  vt: {
    minZoom: 15,
    maxZoom: 24,
    enableFlowLine: true,
    flowLineFeatureFilter(properties, { zoom }) {
      const type = properties.type;
      return type === 1 || type === '1' || (zoom !== null && zoom >= 20 && (type === 2 || type === '2'));
    },
  },
});

await emap.updatePipelineTopicFilter('pipeline-topic-demo', "gxlx='雨水'");
await emap.removePipelineTopicLayer('pipeline-topic-demo');
```

### `showPipelineTopicLayer` / `updatePipelineTopicFilter` 参数含义

- `id`：管线专题图层托管 id
- `options.layerId`：专题业务图层 id
- `options.where`：同时作用于 WMS 总览和 VT 细节的过滤条件
- `options.wms`：WMS 总览层配置，不再重复传 `layerId` / `serviceId` / `serviceLayerId`
- `options.vt`：VT 细节层配置，不再重复传 `layerId` / `serviceId` / `serviceLayerId`
- `updatePipelineTopicFilter(id, where)`：更新专题图层过滤条件；`where` 可传字符串、`null` 或不传

## `setTreeLayerShow` / `removeTreeLayer`

用途：按图层树配置批量展示或移除一组图层，适合做“目录树勾选即上图”的组合控制。

### `setTreeLayerShow` / `removeTreeLayer` 完整示例

```ts
await emap.setTreeLayerShow({
  id: 'tree-layer-demo',
  type: 'tree',
  forceDisplay: true,
  zIndex: 11,
  order: 11,
  requestToken: 'token-001',
  data: [
    {
      layerId: 'layer-a',
      serviceId: 'svc-a',
      serviceLayerId: 'road',
      params: { style: '', cqlFilter: '1=1' },
    },
  ],
});

await emap.removeTreeLayer('tree-layer-demo');
```

### `setTreeLayerShow` / `removeTreeLayer` 参数含义

- `id`：图层树组合 id
- `data` / `nodes`：图层树节点数组
- `forceDisplay`：是否强制显示
- `zIndex` / `order`：层级顺序
- `requestToken`：请求透传 token

## `identifyTreeLayer` / `getQueryPartByTree`

用途：基于图层树配置做点选识别和部件查询，适合“点一下地图，查出当前配置下命中的图层或部件”。

### `identifyTreeLayer` / `getQueryPartByTree` 完整示例

```ts
await emap.identifyWMSLayers({
  stop: false,
  tolerance: 10,
  callback: (info) => {
    console.log(info);
  },
});

await emap.identifyTreeLayer(
  {
    id: 'tree-layer-demo',
    stop: false,
    tolerance: 8,
    geometryField: 'geom',
  },
  (info) => {
    console.log(info);
  },
);

await emap.getQueryPartByTree(
  {
    id: 'tree-layer-demo',
    serviceId: 'svc-a',
    serviceLayerId: 'road',
    partKeyField: 'OBJECTID',
    position: { x: 112.9, y: 28.2 },
  },
  (info) => {
    console.log(info);
  },
);
```

### `identifyTreeLayer` / `getQueryPartByTree` 参数含义

- `identifyTreeLayer.options`：点选识别配置
- `getQueryPartByTree.options`：基于图层树配置的部件查询参数
- 两者最后一个参数都是查询结果回调

## `highLightMultiObjectCurrentPosition` / `showMultiObjectCurrentPosition`

用途：把多对象当前位置落到地图上并支持高亮，适合做车辆、人员、设备等实时对象展示和选中态强调。

### `highLightMultiObjectCurrentPosition` / `showMultiObjectCurrentPosition` 完整示例

```ts
await emap.showMultiObjectCurrentPosition('position-demo', {
  data: [
    {
      id: 'car-001',
      x: 112.9,
      y: 28.2,
      iconUrl: '/icons/car.png',
      iconWidth: 32,
      iconHeight: 32,
      labelText: '车辆 1',
    },
  ],
  zoom: true,
  clear: true,
  labelField: 'labelText',
  renderOptions: {
    scale: 1,
    zIndex: 12,
  },
  onClick(event) {
    console.log(event.data);
  },
});

await emap.highLightMultiObjectCurrentPosition('position-demo', {
  objectIds: ['car-001'],
  zoom: false,
  keyFieldName: 'id',
});
```

### `highLightMultiObjectCurrentPosition` / `showMultiObjectCurrentPosition` 参数含义

- `data`：对象数组，支持 icon、半径、文字等属性
- `zoom` / `clear`：是否缩放、是否清空旧结果
- `labelField`：用于取 label 的字段名
- `renderOptions`：统一渲染配置
- `objectIds`：高亮对象 id 列表

## `showClusterPoints` / `removeClusterPoints`

用途：对大量点位做聚合展示和清理，适合地图点位密集、需要按缩放层级合并展示的场景。

### `showClusterPoints` / `removeClusterPoints` 完整示例

```ts
await emap.showClusterPoints('cluster-demo', {
  data: [
    { id: 'p1', x: 112.9, y: 28.2, labelText: '点 1' },
    { id: 'p2', x: 112.901, y: 28.201, labelText: '点 2' },
  ],
  clear: true,
  zoom: false,
  clusterDistance: 40,
  animateCluster: true,
  pointLabelField: 'labelText',
  onClick(event) {
    console.log(event.clusterSize);
  },
});

await emap.removeClusterPoints('cluster-demo');
```

### `showClusterPoints` / `removeClusterPoints` 参数含义

- `clusterDistance`：聚合距离
- `animateCluster`：是否开启聚合动画
- `pointLabelField`：点位文本字段

## `showHeatmapLayer` / `removeHeatmapLayer`

用途：把点数据按权重渲染成热力分布，适合展示密度、热区、强弱分布这类统计结果。

### `showHeatmapLayer` / `removeHeatmapLayer` 完整示例

```ts
await emap.showHeatmapLayer('heatmap-demo', {
  data: [
    { id: 'h1', x: 112.9, y: 28.2, weight: 0.7 },
    { id: 'h2', x: 112.95, y: 28.25, weight: 1 },
  ],
  clear: true,
  blur: 20,
  radius: 18,
  gradient: ['#00f', '#0ff', '#0f0', '#ff0', '#f00'],
  opacity: 0.75,
  visible: true,
  zIndex: 9,
  weightField: 'weight',
});

await emap.removeHeatmapLayer('heatmap-demo');
```

### `showHeatmapLayer` / `removeHeatmapLayer` 参数含义

- `data`：热力点数组
- `blur` / `radius` / `gradient` / `opacity`：热力渲染参数
- `weightField`：权重字段名

## `showBaseGridLayer` / `removeBaseGridLayer`

用途：按区域数据或区域来源生成北斗基础网格图层，适合在面区域内展示规则网格、网格编码和分级样式。

### `showBaseGridLayer` / `removeBaseGridLayer` 完整示例

```ts
const gridHandle = await emap.showBaseGridLayer('grid-demo', {
  regionSource: {
    layerId: 'region-layer',
    ids: ['region-001'],
  },
  gridSize: { width: 100, height: 100, unit: 'meter' },
  codeLevel: 7,
  keyField: 'id',
  regionField: 'regionCode',
  showBoundary: true,
  showCompleteBoundaryGrid: false,
  gridColors: {
    A: '#1677ff',
    B: '#52c41a',
  },
  style: {
    fillColor: 'rgba(22,119,255,0.12)',
    strokeColor: '#1677ff',
    strokeWidth: 1,
  },
  label: {
    visible: true,
    minPixelWidth: 18,
    fillColor: '#1f1f1f',
  },
  visible: true,
  zIndex: 12,
  zoom: true,
  clear: true,
  updateOnMoveend: true,
});

await emap.removeBaseGridLayer('grid-demo');
```

### `showBaseGridLayer` / `removeBaseGridLayer` 参数含义

- `data`：直接传入区域要素数组；每个要素可包含 `geometry`、`rings`、`coordinates`、`attributes`
- `regionSource`：从已有区域图层按 id 获取区域，包含 `layerId` 和 `ids`
- `gridSize`：网格尺寸，支持对象 `{ width, height, unit }` 或字符串
- `codeLevel`：网格编码层级
- `regionField` / `keyField`：区域字段和要素主键字段
- `style` / `label` / `boundaryStyle`：网格、标注和边界样式
- `showBoundary` / `showCompleteBoundaryGrid`：是否显示边界和完整边界网格
- `gridColors`：按编码或业务值配置颜色映射
- `updateOnMoveend`：视图移动后是否刷新网格展示
- 返回的 `BaseGridLayerHandle` 继承通用图层 handle，并可按运行时能力扩展网格相关方法

## `showTraceGradientLayer` / `removeTraceGradientLayer`

用途：在二维地图上渲染轨迹渐变线，并通过 `excuteTraceMethod` 控制播放、暂停、停止、进度、点位和热力图显隐。PC 轨迹组件在 `mapType=olMap` 时可直接复用该能力。

### `showTraceGradientLayer` / `excuteTraceMethod` 完整示例

```ts
await emap.showTraceGradientLayer('trace-demo', {
  clear: true,
  zoom: true,
  data: [
    { id: 'p1', objectID: 'obj-1', pointX: 112.9, pointY: 28.2, stateTime: '2026-07-16 10:00:00', speed: 20 },
    { id: 'p2', objectID: 'obj-1', pointX: 112.95, pointY: 28.25, stateTime: '2026-07-16 10:05:00', speed: 28 },
  ],
  style: {
    drawlinewidth: 3,
    linestartcolor: '#FA5110',
    lineendcolor: '#33B100',
    pointcolor: 'rgba(36,255,36,0.8)',
  },
});

await emap.excuteTraceMethod('trace-demo', 'setSpeed', [100]);
await emap.excuteTraceMethod('trace-demo', 'start', []);
await emap.excuteTraceMethod('trace-demo', 'showPoint', [true]);
await emap.excuteTraceMethod('trace-demo', 'showHeatMapFunc', [true]);
await emap.showGradientLayerPopup('trace-demo', 0);
await emap.removeTraceGradientLayer('trace-demo');
```

兼容 `OlMap` 旧式调用：

```ts
await emap.showTraceGradientLayer(traceData, styleConfig, callback);
await emap.excuteTraceMethod('start', ['notMouseHandler', callback]);
```

### `showTraceGradientLayer` / `excuteTraceMethod` 参数含义

- `data`：轨迹点数组，点位字段使用 `pointX` / `pointY`，时间字段使用 `stateTime`
- `style`：轨迹线宽、起止颜色、点位颜色和层级配置
- `clear` / `zoom` / `visible`：是否清理旧图层、是否缩放到轨迹范围、是否显示主轨迹
- `excuteTraceMethod`：支持 `start`、`pause`、`stop`、`clear`、`setSpeed`、`setRun`、`showPoint`、`showHeatMapFunc`、`getProperties`

## `locateFeatureByCoords` / `addLineArrow` 及相关生命周期

用途：按几何坐标直接落要素、附加箭头/流动线，并支持显隐、激活、移除等生命周期操作，适合做“查到结果就直接上图高亮”的场景。

### `locateFeatureByCoords` / `addLineArrow` 及相关生命周期 完整示例

```ts
await emap.locateFeatureByCoords('locate-demo', {
  data: [
    {
      id: '23692',
      geometry: {
        type: 'polyline',
        paths: [
          [112.9228184, 28.2227386],
          [112.9229598, 28.2224942],
        ],
      },
      attributes: {
        id: '23692',
        name: '示例线',
      },
    },
  ],
  zoom: true,
  enableFlowAnimation: true,
  flowAnimationColor: '#00ffff',
  flowAnimationWidth: 3,
  showArrow: true,
  arrowColor: '#00ffff',
  arrowWidth: 6,
  arrowSpacing: 80,
  type: 'polyline',
  onClick(payload) {
    console.log(payload.attributes);
  },
});

await emap.addLineArrow('arrow-demo', {
  data: [
    {
      id: 'line-1',
      geometry: {
        type: 'polyline',
        paths: [
          [112.9, 28.2],
          [112.95, 28.21],
        ],
      },
    },
  ],
  arrowStyle: {
    color: '#1677ff',
    size: 10,
  },
  order: 15,
  zIndex: 15,
});

await emap.showLocateFeatureByCoords('locate-demo');
await emap.hideLocateFeatureByCoords('locate-demo');
await emap.activeLocateFeatureLayer('locate-demo', { clear: true, zoom: true }, { values: ['23692'] });
await emap.deActiveLocateFeatureLayer('locate-demo', { values: ['23692'] });
await emap.removeLocateFeatureByCoords('locate-demo');
await emap.removeLineArrow('arrow-demo');
```

### `locateFeatureByCoords` / `addLineArrow` 及相关生命周期 参数含义

- `LocateFeatureByCoordsOptions.data`：待定位几何数组
- `style` / `hStyle`：普通态 / 高亮态样式
- `zoom`：是否缩放到定位要素
- `enableFlowAnimation` 及相关字段：流动线效果
- `showArrow` 及相关字段：定位线箭头效果
- `AddLineArrowOptions.data`：箭头线几何数组
- `arrowStyle.color` / `arrowStyle.size`：箭头颜色与大小
- `LocateFeatureActivationOptions`：激活行为配置
- `LocateFeatureActivationFilter`：激活过滤条件

## `switchGisMapType`

用途：切换当前激活的二维底图组，适合在地形图、影像图、2.5维图等底图类型之间做运行时切换。

边界说明：

- 初始化阶段如果存在多个底图组，`mapv26` 应只激活一个底图组。
- `switchGisMapType` 只切换底图组，不应误伤业务图层、矢量图层或 overlay。

### `switchGisMapType` 完整示例

```ts
await emap.switchGisMapType({
  type: 'raster',
});
```

兼容调用形式：

```ts
await emap.switchGisMapType('raster');
```

### `switchGisMapType` 参数含义

- `options.type`：目标底图组名称，例如 `tile`、`raster`、`threed`
- 兼容层字符串参数：仅用于兼容旧调用方式，标准接口优先使用对象参数

## `removeLayer` / `changeLayerVisible`

用途：通用图层生命周期入口。用于不知道具体图层类型、但已掌握托管 `layerId` 时统一移除或切换显隐。

### `removeLayer` / `changeLayerVisible` 完整示例

```ts
await emap.changeLayerVisible('position-demo', false);
await emap.changeLayerVisible('position-demo', true);
await emap.removeLayer('position-demo');
```

### `removeLayer` / `changeLayerVisible` 参数含义

- `layerId`：标准接口托管的图层 id
- `visible`：`true` 显示，`false` 隐藏
- 返回 `Promise<boolean>`，表示运行时是否成功处理该图层

## 图标二进制输入说明

`mapv26` 首批图标型能力已统一支持以下输入：

- 普通 URL 字符串
- `data:` URL 字符串
- `Blob`
- `File`

当前首批强制覆盖入口包括：

- `style.icon.src`
- `showMultiObjectCurrentPosition` 的 `iconUrl`
- `showClusterPoints` 的 `iconUrl`

如果业务直接传入 `Blob` / `File`，内部会先归一化，再交给 OpenLayers `Icon` 渲染。

## `removeLayer` / `changeLayerVisible`

用途：对托管图层做最终生命周期控制，适合通用地关闭、隐藏或移除任意已创建的地图图层。

### `removeLayer` / `changeLayerVisible` 完整示例

```ts
await emap.changeLayerVisible('vt-demo', false);
await emap.removeLayer('vt-demo');
```

### `removeLayer` / `changeLayerVisible` 参数含义

- `layerId`：目标托管图层 id
- `visible`：是否显示
