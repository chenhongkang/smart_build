# `mapv26` 标准接口：UiApiMethods

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 来源

- `frontend/engine/mapv26/src/facades/standard/modules/ui-api.ts`
- `frontend/engine/mapv26/src/types.ts`

## 模块用途

本模块用于处理“地图事件监听 + 地图弹窗展示 + 地图容器内控件”三类 UI 交互问题。

适用场景包括：

- 监听用户点击、交互事件
- 在地图指定坐标弹出说明窗
- 在业务流程结束后关闭某个信息窗

如果你的问题是“怎么响应用户操作”或“怎么在地图上显示一个说明窗”，优先看这一组接口。

## 方法总览

| 方法 | 签名 | 返回值 |
| --- | --- | --- |
| `bindEvent` | `bindEvent(name, callback)` | `Promise<boolean>` |
| `removeEventBind` | `removeEventBind(name)` | `Promise<boolean>` |
| `showInfoWindow` | `showInfoWindow(id, content, x, y, style?, options?)` | `Promise<boolean>` |
| `hideInfoWindow` | `hideInfoWindow(id?)` | `Promise<boolean>` |

## `bindEvent`

用途：给地图绑定事件回调，用来监听用户交互或地图运行时事件，是做点击响应、事件驱动业务逻辑的入口。

### `bindEvent` 完整示例

```ts
await emap.bindEvent('LEFT_CLICK', (eventName, args) => {
  console.log(eventName, args);
});
```

### `bindEvent` 参数含义

- `name`：事件名，具体支持列表以运行时 `map-events` 能力实现为准
- `callback`：事件回调，签名来源于 `LegacyMapEventCallback`

## `removeEventBind`

用途：移除之前绑定的地图事件，常用于页面销毁、模式切换、或者避免重复绑定导致的多次触发。

### `removeEventBind` 完整示例

```ts
await emap.removeEventBind('LEFT_CLICK');
```

### `removeEventBind` 参数含义

- `name`：待解绑事件名，需与绑定时保持一致

## `showInfoWindow`

用途：在指定坐标弹出信息窗，适合展示点位详情、选中对象说明、临时业务提示等内容。

### `showInfoWindow` 完整示例

```ts
await emap.showInfoWindow(
  'poi-001',
  '<div>测试弹窗</div>',
  112.9,
  28.2,
  {
    width: 320,
    height: 180,
    anchor: 'bottom',
  },
  {
    offsetX: 0,
    offsetY: -12,
    showMulti: false,
    noTitle: false,
    close: true,
    background: '#ffffff',
    border: { border: '1px solid #d9d9d9' },
    content: { padding: '12px' },
    contentTitle: { fontWeight: '600' },
    geocode: false,
    includeDefaultActions: false,
    dockEnabled: false,
    alignment: 'auto',
    iconHeight: 0,
  },
);
```

### `showInfoWindow` 参数含义

- `id`：弹窗实例 id，用于后续隐藏或覆盖
- `content`：弹窗内容，可为字符串、HTMLElement 或其他支持结构
- `x` / `y`：弹窗定位坐标
- `style`：样式尺寸与锚点设置，结构来源于 `ShowInfoWindowStyle`
- `options`：弹窗行为配置，结构来源于 `ShowInfoWindowOptions`

## `hideInfoWindow`

用途：关闭指定信息窗，或按运行时策略关闭当前展示中的信息窗。

### `hideInfoWindow` 完整示例

```ts
await emap.hideInfoWindow('poi-001');
```

### `hideInfoWindow` 参数含义

- `id`：可选；传入时隐藏指定弹窗，不传时以运行时能力实现策略为准

## `showCurrentLevelControl`

用途：在地图 target 容器内部显示当前业务层级控件。层级按 `Math.round(zoom + startLevel)` 计算，默认展示为 `${level}级`，不可用时展示 `--`。

### `showCurrentLevelControl` 完整示例

```ts
await emap.showCurrentLevelControl({
  visible: true,
  position: 'bottom-right',
  right: 12,
  bottom: 12,
});
```

### 初始化配置示例

```ts
const emap = new OlMap({
  target: 'map',
  mapConfig,
  context,
  controls: {
    currentlevel: {
      visible: true,
      position: 'bottom-right',
      right: 12,
      bottom: 12,
    },
  },
});
```

未传 `controls.currentlevel.visible: true`、`mapConfig.params.currentlevel.visible: true` 或 `mapConfig.params.curentlevel.visible: true` 时默认不显示。只参考 mapv22 的初始化对象格式，暂不兼容 mapv22 旧调用名。

### `mapConfig.params` 初始化配置示例

```ts
const emap = new OlMap({
  target: 'map',
  mapConfig: {
    ...mapConfig,
    params: {
      ...mapConfig.params,
      curentlevel: {
        visible: true,
        position: 'top-right',
        right: 20,
        top: 20,
      },
    },
  },
  context,
});
```

`controls.currentlevel` 优先级高于 `mapConfig.params.currentlevel` / `mapConfig.params.curentlevel`。

### `showCurrentLevelControl` 参数含义

- `id`：控件实例 id，默认 `current-level`
- `visible`：传 `false` 时不创建控件；初始化自动开启要求为 `true`
- `position`：`top-left` / `top-right` / `bottom-left` / `bottom-right`，默认 `bottom-right`
- `top` / `left` / `right` / `bottom`：相对地图容器的偏移，数字会转成 px，默认偏移 12px
- `className`：附加类名，用于覆盖默认白底黑字样式
- `formatter`：自定义文本格式化函数；不传时默认展示 `${level}级`

## `hideCurrentLevelControl`

用途：隐藏并清理当前业务层级控件 DOM 与监听。

### `hideCurrentLevelControl` 完整示例

```ts
await emap.hideCurrentLevelControl();
```

### `hideCurrentLevelControl` 参数含义

- `id`：可选；不传时隐藏默认 `current-level` 控件
