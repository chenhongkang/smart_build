# 地图引擎 - 热力图

## 地图引擎版本 - addHeatMap

> 仅 PC 端

### 方法签名

```js
eMap.addHeatMap(
  data,        // Object - 热力数据对象（含数据数组和值域范围）
  option,      // Object - 配置项
  legendStyle  // Object | undefined - 图例样式【可选】
);
```

### 完整示例

```js
const heatData = [
  { x: 114.312865, y: 30.64172, value: 100 },
  { x: 114.322426, y: 30.649405, value: 50 },
];

eMap.addHeatMap(
  {
    data: heatData,   // 热力点位数据数组
    min: 0,           // 数据最小值（用于归一化）
    max: 100,         // 数据最大值（用于归一化）
  },
  {
    id: 'myHeatMap',           // 图层 ID，同 id 重复调用会复用图层并更新数据
    order: 40,                 // 图层层叠顺序
    xField: 'x',              // x 坐标字段名
    yField: 'y',              // y 坐标字段名
    valueField: 'value',      // 热力值字段名
    radius: 40,               // 热力半径（像素）
    radiusInMeter: 0,         // 热力半径单位是否为米，0：像素，1：米
    radiusWithLevel: [],      // 按层级设置热力半径【可选，空数组则使用固定 radius】
    startLevel: 0,            // 图层可见最小层级
    endLevel: 24,             // 图层可见最大层级
    zoom: false,              // 加载后是否自动缩放到数据范围
    diffuseLevel: -1,         // 热力散开级别，-1 为不限制
    getMinMaxType: 'auto',    // 最大最小值获取方式：'auto' 自动从数据计算 | 'manual' 手动指定
    minValue: 0,              // 热力最小值【getMinMaxType 为 'manual' 时生效】
    maxValue: 100,            // 热力最大值【getMinMaxType 为 'manual' 时生效】
    awaken: 'open',           // 是否开启唤醒模式：'open' | 'close'
    layerLoadingEnable: false, // 是否开启图层加载动画
    debounceTime: 1000,       // 数据更新防抖时间（毫秒）
    gradient: {               // 热力颜色渐变配置，key 为 0-1 的比例值
      '0.2': 'rgba(74, 144, 226, 0.2)',
      '0.4': 'rgba(126, 211, 33, 0.2)',
      '0.6': 'rgba(248, 231, 28, 0.2)',
      '0.8': 'rgba(245, 166, 35, 0.2)',
      '1':   'rgba(208, 2, 27, 0.2)',
    },
  }
);
```

### 显隐控制

```js
// 隐藏
eMap.setHeatMapLayerVisible('myHeatMap', false);

// 显示
eMap.setHeatMapLayerVisible('myHeatMap', true);
```

### 清除

```js
eMap.removeHeatMapLayer();
```

### 注意事项

- 第一个参数是 `{ data, min, max }` 对象，不是直接的数据数组
- 同一 `id` 重复调用 `addHeatMap` 会复用已有图层并更新数据，不会重复创建
- `getMinMaxType: 'auto'` 时引擎自动从数据中计算最大最小值，`'manual'` 时使用 `minValue`/`maxValue`
- `radiusInMeter` 为数字类型（`0`/`1`），不是布尔值
- `removeHeatMapLayer` 清除的是默认 ID（`'heatMapLayer'`）的图层；自定义 `id` 的图层需通过 `setHeatMapLayerVisible` 隐藏或自行管理
