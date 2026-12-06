# 玄藏地图 - 热力图

## 玄藏地图版本 - layerHandle

玄藏通过 `layerHandle` 的受控模式实现热力图。

> 仅 PC 端

### 完整示例

```ts
const heatData = [
  { x: 114.312865, y: 30.64172, value: 4009 }, // value 为热力值
  { x: 114.322426, y: 30.649405, value: 2500 },
];

map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  visible: true,             // 控制图层显隐
  controlledEnable: true,    // 受控模式，true 时外部传入 data 才生效
  data: heatData,
  style: {                   // 热力图样式【可选】
    dataSettings: {
      xField: 'x',           // x 坐标字段名
      yField: 'y',           // y 坐标字段名
      vField: 'value',       // 热力值字段名
    },
    zoom: true,              // 是否缩放到图层范围
    areaSize: 40,            // 热力半径（覆盖区域大小）
    opacity: 1.0,            // 图层不透明度，0-1
    radiusInMeter: true,     // 热力半径单位是否为米
    color: {                 // 热力颜色渐变配置
      '0.35': '#88DA68',     // 低值颜色
      '0.7':  '#F1EE7C',     // 中值颜色
      '1.0':  '#F37674',     // 高值颜色
    },
  },
  params: {},                // 数据查询参数【可选，数据源为 GIS 时生效】
});
```

### 隐藏/清除

```ts
// 隐藏
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { visible: false });

// 移除
map.remove('【组件id】'); /* 可以使用组件用途，需在玄藏配置 */
```

---
