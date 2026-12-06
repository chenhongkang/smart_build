## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 弹窗（InfoWindow）

在地图指定坐标处显示自定义弹窗（Popup）。PC 端和 mobile 端方法名及参数不同。

---

## PC 端 - showInfoWindow

### 方法签名

```js
eMap.showInfoWindow(
  id,       // string          - 弹窗唯一标识，用于后续关闭
  title,    // string          - 弹窗标题
  content,  // string | HTMLElement | Array - 弹窗内容：HTML 字符串、DOM 节点或键值对数组
  x,        // number          - 经度
  y,        // number          - 纬度
  style,    // Object | null   - 外观样式【可选】
  options   // Object | null   - 行为配置【可选】
);

// 关闭弹窗
eMap.hideInfoWindow(id);   // 关闭指定 id 的弹窗
eMap.hideInfoWindow();     // 关闭所有弹窗
```

### style 参数说明

```js
{
  anchor: 'top-center',  // 弹窗相对坐标点的位置
  width: '300px',        // 弹窗宽度【可选】
  height: '200px',       // 内容区最大高度【可选】
}
```

### options 参数说明

```js
{
  showMulti: false,            // 是否允许同时显示多个弹窗；false 时新弹窗会关闭已有弹窗
  noTitle: false,              // 是否隐藏标题栏
  close: true,                 // 是否显示关闭按钮
  offsetX: 0,                  // X 轴像素偏移（正值向右）
  offsetY: 0,                  // Y 轴像素偏移（正值向上）
  background: '',              // 背景色【可选】
  border: {},                  // 边框样式对象【可选】
  includeDefaultActions: false // 是否显示默认操作按钮
}
```

### 完整示例

```js
// 显示弹窗
eMap.showInfoWindow(
  'popup1',                  // 弹窗 ID
  '点位信息',                 // 标题
  '<div>名称：城管局</div>',   // HTML 内容
  114.29967489633528,         // 经度
  30.508534961886365,         // 纬度
  {
    anchor: 'top-center',     // 弹窗在坐标点上方展开
    width: '300px',
  },
  {
    showMulti: false,         // 新弹窗会关闭旧弹窗
    close: true,
  }
);

// 关闭指定弹窗
eMap.hideInfoWindow('popup1');

// 关闭所有弹窗
eMap.hideInfoWindow();
```

### 注意事项

- `content` 支持 HTML 字符串、`HTMLElement` 节点、键值对数组三种格式
- `x` / `y` 必须传入；为空时弹窗不显示
- 如果需求里有“关闭上一个弹窗再显示新弹窗”，通常直接使用 `showMulti: false`
- `style.anchor` 兼容旧值：`'top'` → `'top-center'`、`'bottom'` → `'bottom-center'`、`'left'` → `'top-left'`、`'right'` → `'top-right'`

---

## mobile 端 - addPopup

mobile 端方法名为 `addPopup`，参数顺序与 PC 端不同，坐标改为数组格式。

### 方法签名

```js
eMap.addPopup(
  id,          // string        - 弹窗唯一标识
  title,       // string        - 弹窗标题
  content,     // string | HTMLElement - 弹窗内容
  coordinate,  // Array         - 坐标 [经度, 纬度]
  options,     // Object | null - 行为配置【可选】
  startLevel,  // number        - 弹窗可见最小层级
  endLevel     // number        - 弹窗可见最大层级
);

// 关闭弹窗
eMap.removePopup(id);
```

### options 参数说明

```js
{
  positioning: 'bottom-center', // 弹窗相对坐标点的位置
  showTitle: true,              // 是否显示标题
}
```

### 完整示例

```js
eMap.addPopup(
  'popup1',
  '点位信息',
  '<div>名称：城管局</div>',
  [114.29967489633528, 30.508534961886365], // 坐标数组 [经度, 纬度]
  {
    positioning: 'bottom-center',
  },
  0,  // 最小可见层级
  24  // 最大可见层级
);

// 关闭弹窗
eMap.removePopup('popup1');
```

### 注意事项

- mobile 端坐标格式为数组 `[经度, 纬度]`，不是 PC 端的 `x, y`
- mobile 端关闭方法是 `removePopup(id)`，不是 `hideInfoWindow(id)`
- `startLevel` / `endLevel` 控制弹窗在地图缩放过程中的可见范围
- `positioning` 默认值是 `'bottom-center'`；PC 端常见默认锚点是 `'top-center'`
