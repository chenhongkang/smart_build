# 玄藏地图 - 画面

玄藏地图通过 `layerHandle` 的受控模式实现画面。PC 端和 mobile 端样式字段名、几何格式都不同。

## PC 端完整示例

```ts
const planeData = [
  {
    id: '1', // 要素唯一标识，高亮 / 更新时可复用
    attributes: {
      id: '1',
      distname: '江夏区',   // 可作为标注字段或条件样式字段
      streetname: '江夏街道',
    },
    geometry: {
      type: 'polygon', // 固定为 polygon
      rings: [
        [
          [114.46760369, 30.45038849],
          [114.46765713, 30.45354409],
          [114.46771317, 30.46031739],
          [114.46975467, 30.46045432],
          [114.47581467, 30.45985251],
          [114.47570797, 30.45038227],
          [114.46760369, 30.45038849], // 首尾坐标必须闭合
        ],
      ],
    },
  },
];

map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: planeData,
  controlledEnable: true, // 外部传 data 时必须为 true
  visible: true,          // 控制面图层显隐
  zoom: true,             // 是否自动缩放到面范围【可选】
  style: {
    color: 'rgba(0, 120, 255, 0.3)', // 面填充颜色
    outline: {
      color: 'rgba(0, 120, 255, 1)', // 边框颜色
      width: 2,                      // 边框宽度
      style: 'solid',                // 边框样式
    },
    style: 'solid',                  // 填充样式
  },
  hStyle: {
    color: 'rgba(255, 80, 0, 0.4)',  // 高亮填充色
    outline: {
      color: 'rgba(255, 80, 0, 1)',
      width: 2,
      style: 'solid',
    },
    style: 'solid',
  },
  labelField: 'distname', // 标注字段【可选】
  labelStyle: {
    font: {
      size: 14, // 字号
    },
    color: '#333333', // 文字颜色
    angle: 0,
    xoffset: 0,
    yoffset: 0,
  },
  options: {
    minZoom: 0,          // 最小展示层级
    maxZoom: 24,         // 最大展示层级
    labelMinZoom: 10,    // 文本最小显示层级
    labelMaxZoom: 24,    // 文本最大显示层级
    disabledClick: false // 是否禁用点击
  },
  enableClassify: false, // 是否开启条件样式
  classField: 'distname',
  customScheme: [
    {
      type: '江夏区',
      style: {
        color: 'rgba(0, 255, 0, 0.3)',
        outline: { color: 'rgba(255, 0, 0, 1)', width: 2, style: 'solid' },
        style: 'solid',
      },
      labelStyle: {
        font: { size: 14 },
        color: '#ffffff',
        angle: 0,
        xoffset: 0,
        yoffset: 0,
      },
    },
    {
      type: '东西湖区',
      style: {
        color: 'rgba(255, 0, 0, 0.3)',
        outline: { color: 'rgba(0, 255, 0, 1)', width: 2, style: 'solid' },
        style: 'solid',
      },
    },
  ],
  clickCallback: (info) => {
    console.log('点击面：', info);
  },
});
```

### PC 端清除

```ts
// 仅隐藏图层（数据保留）
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { visible: false });

// 彻底移除组件
map.remove('【组件id】'); /* 可以使用组件用途，需在玄藏配置 */
```

## mobile 端完整示例

mobile 端几何改为 GeoJSON `coordinates`，样式改为 `fill` + `stroke`。

```ts
const planeData = [
  {
    geometry: {
      type: 'Polygon', // GeoJSON Polygon，首字母大写
      coordinates: [
        [
          [114.46760369, 30.45038849],
          [114.46765713, 30.45354409],
          [114.46771317, 30.46031739],
          [114.46975467, 30.46045432],
          [114.47581467, 30.45985251],
          [114.47570797, 30.45038227],
          [114.46760369, 30.45038849], // 首尾闭合
        ],
      ],
    },
    attributes: {
      id: '1',
      distname: '江夏区',
    },
  },
];

emap.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: planeData,
  controlledEnable: true,
  visible: true,
  clickCallback: (layer, feature) => {
    console.log('点击', layer, feature);
  },
  style: {
    fill: {
      color: 'rgba(0, 120, 255, 0.3)', // 填充色
    },
    stroke: {
      color: 'rgba(0, 120, 255, 1)',   // 边框色
      width: 2,
    },
    hStyle: {
      fill: { color: 'rgba(255, 80, 0, 0.4)' },
      stroke: { color: 'rgba(255, 80, 0, 1)', width: 2 },
    },
    classField: 'distname',
    customScheme: [
      {
        type: '江夏区',
        style: {
          fill: { color: 'rgba(0, 255, 0, 0.3)' },
          stroke: { color: 'rgba(255, 0, 0, 1)', width: 2 },
        },
      },
    ],
  },
});
```

## 注意事项

- **PC 端几何**：`geometry.rings`，且首尾闭合
- **mobile 端几何**：GeoJSON `geometry.coordinates`，`type: 'Polygon'`
- **PC 端样式**：`color` + `outline`
- **mobile 端样式**：`fill` + `stroke`
- `labelField` / `labelStyle`、条件样式相关字段按需求决定是否生成；若生成，样式块要完整输出
