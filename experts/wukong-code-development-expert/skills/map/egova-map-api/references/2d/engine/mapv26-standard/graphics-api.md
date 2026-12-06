# `mapv26` 标准接口：GraphicsApiMethods

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 来源

- `frontend/engine/mapv26/src/facades/standard/modules/graphics-api.ts`
- `frontend/engine/mapv26/src/types.ts`
- `frontend/engine/mapv26/examples/drawGeometry.ts`

## 模块用途

本模块用于处理“用户在地图上直接操作”的交互类能力，重点覆盖：

- 地图取点与坐标定位
- 距离 / 面积量算
- 点、线、面绘制
- 几何编辑
- 图形清理
- 手动点选

如果你的问题是“让用户在图上操作并立即得到结果”，优先看这一组接口。

## 方法总览

| 方法 | 签名 | 返回值 |
| --- | --- | --- |
| `locateByXY` | `locateByXY(options?)` | `Promise<boolean>` |
| `startMeasure` | `startMeasure(options)` | `Promise<boolean>` |
| `stopMeasure` | `stopMeasure()` | `Promise<boolean>` |
| `clearAllGraphics` | `clearAllGraphics()` | `Promise<void>` |
| `drawGeometry` | `drawGeometry(options)` | `Promise<boolean>` |
| `clearDrawGeometry` | `clearDrawGeometry()` | `Promise<boolean>` |
| `stopDrawGeometry` | `stopDrawGeometry()` | `Promise<boolean>` |
| `editGeometry` | `editGeometry(options)` | `Promise<boolean>` |
| `stopEdit` | `stopEdit()` | `Promise<boolean>` |
| `clearGraphic` | `clearGraphic(options)` | `Promise<boolean>` |
| `pointSelect` | `pointSelect(options)` | `Promise<boolean>` |
| `closePointSelect` | `closePointSelect()` | `Promise<boolean>` |

## `locateByXY`

用途：启动地图坐标定位流程，适合用户在地图上点选位置、读取坐标、或在点位上做后续业务处理。

### `locateByXY` 完整示例

```ts
await emap.locateByXY({
  stop: false,
  symbolType: 'default',
  zoom: true,
  continueClick: false,
});
```

```ts
await emap.locateByXY({
  symbolType: 'custom_geo0.gif',
  zoom: true,
  continueClick: false,
  layerId: 'locateXY',
  point: { x: 112.93, y: 28.23 },
  callback: (eventName, args) => {
    console.log(eventName, args[0]);
  },
});
```

### `locateByXY` 参数含义

- `options.stop`：是否停止当前定位流程
- `options.symbolType`：定位标记类型
- `options.zoom`：定位后是否自动缩放到点位
- `options.continueClick`：是否允许持续点击取点
- `options.point`：如果传入点坐标，则直接完成一次初始定位
- `options.layerId`：定位点图层标识；未传时默认使用 `locatexy`

## `startMeasure` / `stopMeasure`

用途：启动或结束地图量算，适合做距离测量、面积测量，以及临时测绘类交互。

### `startMeasure` / `stopMeasure` 完整示例

```ts
await emap.startMeasure({
  type: 'length',
  callback: (result) => {
    console.log(result.value, result.unit);
  },
});

await emap.stopMeasure();
```

### `startMeasure` / `stopMeasure` 参数含义

- `options.type`：量算类型，`length` 或 `area`
- `options.callback` / `options.callBack`：量算结束回调

## `drawGeometry` / `clearDrawGeometry` / `stopDrawGeometry`

用途：启动几何绘制、停止当前绘制、清理绘制结果，适合让用户手动圈选区域、画线、画点或画矩形。

### `drawGeometry` / `clearDrawGeometry` / `stopDrawGeometry` 完整示例

```ts
await emap.drawGeometry({
  type: 'LineString',
  style: {
    stroke: { color: '#13c2c2', width: 3 },
  },
  showArrow: true,
  arrowColor: '#13c2c2',
  arrowWidth: 10,
  arrowSpacing: 90,
  onComplete(result) {
    console.log(result.coordinates);
  },
});

await emap.stopDrawGeometry();
await emap.clearDrawGeometry();
```

### `drawGeometry` / `clearDrawGeometry` / `stopDrawGeometry` 参数含义

- `options.type`：绘制类型，`Point` / `LineString` / `Polygon` / `Rectangle`
- `options.style`：绘制样式，结构来源于 `GeoserverVTFeatureStyleOptions`
- `options.showArrow`：线绘制时是否显示箭头
- `options.arrowColor` / `options.arrowWidth` / `options.arrowSpacing`：线箭头样式
- `options.onComplete`：绘制完成回调

## `editGeometry` / `stopEdit`

用途：进入几何编辑态并在需要时退出，适合对已有点线面进行拖拽修改、重塑形状或做人工纠偏。

### `editGeometry` / `stopEdit` 完整示例

```ts
await emap.editGeometry({
  layerId: 'edit-demo',
  ids: '1001',
  keyField: 'OBJECTID',
  clear: true,
  zoom: true,
  style: {
    stroke: { color: '#1677ff', width: 2 },
    fill: { color: 'rgba(22,119,255,0.15)' },
  },
  features: [
    {
      id: '1001',
      attributes: { OBJECTID: '1001', name: 'demo' },
      geometry: {
        type: 'polygon',
        rings: [
          [
            [112.8, 28.1],
            [113.0, 28.1],
            [113.0, 28.3],
            [112.8, 28.3],
            [112.8, 28.1],
          ],
        ],
      },
    },
  ],
  callback(type, payload) {
    console.log(type, payload);
  },
});

await emap.stopEdit();
```

### `editGeometry` / `stopEdit` 参数含义

- `layerId`：编辑图层 id
- `ids`：需要编辑的对象 id 列表或单值
- `keyField`：用于匹配对象的键字段
- `clear`：是否清理旧编辑结果
- `zoom`：是否缩放到目标
- `style`：编辑样式
- `features`：直接传入待编辑要素
- `callback`：编辑过程回调

## `clearGraphic`

用途：清理业务图形结果，适合在切换模式、关闭面板、重新绘制前清空已有临时图形。

### `clearGraphic` 完整示例

```ts
await emap.clearGraphic({
  id: 'business-layer',
  tag: 'poi-highlight',
});
```

### `clearGraphic` 参数含义

- `options.id`：待清理图层 id
- `options.tag`：业务 tag，按运行时实现决定过滤范围

## `clearAllGraphics`

用途：清除地图上除底图外的一切元素，适合在切换功能、关闭面板、重置工作区时做一次全量清理。

### `clearAllGraphics` 完整示例

```ts
await emap.clearAllGraphics();
```

### `clearAllGraphics` 语义说明

- 清除非底图图层
- 清除点选残留
- 清除量算残留
- 清除绘制残留
- 清除编辑残留
- 清除信息窗残留
- 无返回值

## `pointSelect` / `closePointSelect`

用途：进入或关闭地图点选模式，适合做“人工拾取一个点位”“点击地图回填坐标”这类表单联动场景。

### `pointSelect` / `closePointSelect` 完整示例

```ts
await emap.pointSelect({
  symbolType: 'default',
  mapZoom2Point: true,
  continueClick: false,
  tag: 'manual-point-pick',
  callback: (args) => {
    console.log(args[0]);
  },
});

await emap.closePointSelect();
```

### `pointSelect` / `closePointSelect` 参数含义

- `symbolType`：点选标记样式类型
- `mapZoom2Point`：是否自动缩放到点位
- `continueClick`：是否连续取点
- `tag`：当前点选流程标识
- `callback`：取点回调
