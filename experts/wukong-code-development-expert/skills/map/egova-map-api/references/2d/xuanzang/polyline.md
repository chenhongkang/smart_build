# 玄藏地图 - 画线

玄藏地图通过 `layerHandle` 的受控模式实现画线。PC 端和 mobile 端样式字段名不同。

## PC 端完整示例

```ts
const lineData = [
  {
    id: '1', // 要素唯一标识，高亮 / 更新时可复用
    attributes: {
      id: '1',
      name: '示例线路',
      kind: '1', // 条件样式分类字段示例
    },
    geometry: {
      type: 'polyline', // 固定为 polyline
      paths: [
        [
          [114.22787213, 30.60813073], // 坐标点 [经度, 纬度]
          [114.22828189, 30.6083042],
        ],
      ],
    },
  },
];

map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: lineData, // 外部传入的线要素数组
  controlledEnable: true, // 只要 data 由业务传入，就必须为 true
  visible: true, // 控制图层显隐；true 时显示线要素
  style: {
    zoom: true, // 绘制后是否自动缩放到线范围【可选】
    style: {
      width: '3',                       // 常规线宽
      style: 'solid',                   // 线样式：solid（实线）| dash（虚线）
      color: 'rgba(0, 120, 255, 1)',    // 常规线颜色
    },
    hStyle: {
      width: '5',                       // 高亮线宽
      style: 'solid',
      color: 'rgba(255, 80, 0, 1)',     // 高亮线颜色
    },
    enableClassify: false, // 是否开启条件分类样式
    classField: 'kind',    // 分类字段；enableClassify 为 true 时生效
    customScheme: [
      {
        type: '1',
        lineStyle: { color: 'rgba(255, 0, 0, 1)', style: 'solid' },
      },
      {
        type: '2',
        lineStyle: { color: 'rgba(0, 255, 0, 1)', style: 'dash' },
      },
    ],
  },
  clickCallback: (info) => {
    console.log('点击线：', info); // 返回点击到的线要素信息
  },
});
```

### PC 端清除

```ts
// 仅隐藏图层（数据仍保留）
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { visible: false });

// 彻底移除组件
map.remove('【组件id】'); /* 可以使用组件用途，需在玄藏配置 */
```

## mobile 端完整示例

mobile 端样式字段名与 PC 端不同：用 `stroke` 替代 `style`；几何仍使用 `paths`。

```ts
const lineData = [
  {
    geometry: {
      type: 'polyline',
      paths: [
        [
          [114.22787213, 30.60813073],
          [114.22828189, 30.6083042],
          [114.23345284, 30.60955397],
        ],
      ],
    },
    attributes: {
      id: '1',
      name: '二环线',
      kind: '2',
    },
  },
];

emap.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: lineData,
  controlledEnable: true, // 业务外部传 data 时必须为 true
  visible: true,
  clickCallback: (layer, feature) => {
    console.log('点击', layer, feature); // mobile 端点击回调常见是 (layer, feature)
  },
  style: {
    stroke: {
      color: 'rgba(0, 120, 255, 1)', // mobile 端常规线样式放在 stroke
      width: 3,
    },
    hStyle: {
      stroke: {
        color: 'rgba(255, 80, 0, 1)', // 高亮线颜色
        width: 5,
      },
    },
    classField: 'name', // 条件样式字段【可选】
    customScheme: [
      {
        type: '二环线',
        style: { stroke: { color: 'rgba(255, 0, 0, 1)', width: 2 } },
      },
      {
        type: '发展大道',
        style: { stroke: { color: 'rgba(0, 255, 0, 1)', width: 8 } },
      },
    ],
  },
});
```

## 注意事项

- **PC 端**：线样式字段为 `style` / `hStyle`
- **mobile 端**：线样式字段为 `stroke`，高亮通常写在 `hStyle.stroke`
- 两端几何格式都使用 `geometry.paths`
- `style`、`hStyle`、条件样式相关字段都按需求决定是否生成；若生成条件样式，字段块要完整输出
