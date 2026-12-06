# `mapv26` 标准接口：ViewApiMethods

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 来源

- `frontend/engine/mapv26/src/facades/standard/modules/view-api.ts`
- `frontend/engine/mapv26/src/types.ts`

## 模块用途

本模块用于处理地图视图本身的控制问题，包括中心点、缩放级别、范围拟合、恢复初始视图和截图。

适用场景包括：

- 页面初始化后把视角跳到指定位置
- 业务操作后缩放到某个范围
- 恢复全图视角
- 获取当前中心和范围
- 发起截图流程

如果你的问题是“地图应该看向哪里、缩放到哪里、怎么恢复视角”，优先看这一组接口。

## 方法总览

| 方法 | 签名 | 返回值 |
| --- | --- | --- |
| `centerAndZoom` | `centerAndZoom(x, y, zoom?, options?)` | `boolean` |
| `setCenterAndZoom` | `setCenterAndZoom(x, y, zoom?, options?)` | `boolean` |
| `getCenterPointAndLevel` | `getCenterPointAndLevel()` | `string[] \| null` |
| `getMapCenter` | `getMapCenter()` | `string[] \| null` |
| `getMapExtent` | `getMapExtent(callback?)` | `extent object \| number[] \| null` |
| `getZoomInfo` | `getZoomInfo(callback?)` | `{ minZoom, maxZoom }` |
| `zoomToExtent` | `zoomToExtent(xmin, ymin, xmax, ymax)` | `boolean` |
| `zoomToFullExtent` | `zoomToFullExtent()` | `boolean` |
| `zoomIn` | `zoomIn(step?)` | `boolean` |
| `zoomOut` | `zoomOut(step?)` | `boolean` |
| `previousView` | `previousView()` | `boolean` |
| `nextView` | `nextView()` | `boolean` |
| `previousView` | `previousView()` | `boolean` |
| `nextView` | `nextView()` | `boolean` |
| `snapScreen` | `snapScreen()` | `Promise<void>` |

## `centerAndZoom` / `setCenterAndZoom`

用途：把地图视角直接跳到指定中心点和缩放级别，适合页面初始化、点位定位、业务操作后的视角回跳。

### `centerAndZoom` / `setCenterAndZoom` 完整示例

```ts
emap.centerAndZoom(112.9, 28.2, 14, {
  useAnimate: true,
  duration: 500,
  animateTime: 500,
});

emap.setCenterAndZoom('112.95', '28.21', '15');
```

### `centerAndZoom` / `setCenterAndZoom` 参数含义

- `x` / `y`：中心点坐标，支持 `number` 或可转成数字的字符串
- `zoom`：可选缩放级别
- `options.useAnimate`：是否走动画
- `options.duration` / `options.animateTime`：动画时长；实现中会择优使用

## `getCenterPointAndLevel` / `getMapCenter`

用途：读取当前视图中心点和缩放级别，适合做视角回显、调试、或者把当前视角状态保存给其他流程。

### `getCenterPointAndLevel` / `getMapCenter` 完整示例

```ts
const center = emap.getCenterPointAndLevel();
const centerAlias = emap.getMapCenter();
```

### `getCenterPointAndLevel` / `getMapCenter` 参数含义

- 无参数
- 返回值通常是单元素字符串数组，格式为 `x,y,zoom`

## `getMapExtent`

用途：读取当前地图窗口对应的可视范围，适合做范围查询、调试、导出当前视野范围等场景。

### `getMapExtent` 完整示例

```ts
const extent = emap.getMapExtent((args) => {
  console.log(args[0]);
});
```

### `getMapExtent` 参数含义

- `callback`：可选；传入时会收到范围对象数组
- 不传 callback 时，方法直接返回 `[xmin, ymin, xmax, ymax]`

## `getZoomInfo`

用途：获取当前地图允许的最小和最大缩放级别，适合做缩放边界判断或外部 UI 缩放控件联动。

### `getZoomInfo` 完整示例

```ts
const zoomInfo = emap.getZoomInfo((eventName, args) => {
  console.log(eventName, args[0]);
});
```

### `getZoomInfo` 参数含义

- `callback`：可选；会收到 `{ minZoom, maxZoom }`

## `zoomToExtent`

### `zoomToExtent` 完整示例

```ts
emap.zoomToExtent(112.8, 28.1, 113.0, 28.3);
```

### `zoomToExtent` 参数含义

- `xmin` / `ymin` / `xmax` / `ymax`：目标范围四值，支持数字或数字字符串

## `zoomToFullExtent`

### `zoomToFullExtent` 完整示例

```ts
emap.zoomToFullExtent();
```

### `zoomToFullExtent` 参数含义

- 无参数
- 行为依赖运行时初始化配置：有 `mapInitPos` 时回到初始化中心点与缩放；否则回到初始化全图范围

## `zoomIn` / `zoomOut`

### `zoomIn` / `zoomOut` 完整示例

```ts
emap.zoomIn();
emap.zoomOut(2);
```

### `zoomIn` / `zoomOut` 参数含义

- `step`：可选缩放步长，默认 `1`

## `previousView` / `nextView`

用途：在地图视图历史中做后退 / 前进切换。

### `previousView` / `nextView` 完整示例

```ts
emap.previousView();
emap.nextView();
```

### `previousView` / `nextView` 参数含义

- 无参数
- `previousView()`：回退到上一个稳定视图
- `nextView()`：只有在执行过 `previousView()` 后才有意义
- 若没有可回退或可前进的历史，则返回 `false`

## `previousView` / `nextView`

用途：在地图视图历史中做“后退 / 前进”切换，适合用户手动浏览地图后返回上一个视角，或者在执行过“上一视图”之后再恢复到后一个视角。

### `previousView` / `nextView` 完整示例

```ts
emap.previousView();
emap.nextView();
```

### `previousView` / `nextView` 行为说明

- `previousView()`：回到上一个历史视图
- `nextView()`：只有在执行过 `previousView()` 之后才有意义
- 如果当前没有可回退或可前进的历史，则返回 `false`
- 历史应只记录稳定视图，不应无限增长
- 程序内部回放视图时，不应再次写回历史栈

## `snapScreen`

### `snapScreen` 完整示例

```ts
await emap.snapScreen();
```

### `snapScreen` 参数含义

- 无参数；触发框选截图流程
