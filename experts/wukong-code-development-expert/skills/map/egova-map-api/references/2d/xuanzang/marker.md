# 玄藏地图 - 打点

玄藏地图通过 `layerHandle` 的受控模式实现打点。PC 端和 mobile 端样式字段名不同。

## PC 端完整示例

```ts
const pointData = [
  {
    id: "1", // 唯一标识，高亮/取消高亮时使用
    x: 114.29967489633528, // 经度（WGS84 或墨卡托，取决于场景配置）
    y: 30.508534961886365, // 纬度
    name: "城管局", // 业务字段，可自由扩展
    address: "某街道某社区",
    type: 1, // 可用于条件样式分类
  },
];

map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: pointData,
  controlledEnable: true, // 必须为 true，外部传数据才生效
  visible: true, // 控制图层显隐
  style: {
    common: {
      zoom: true, // 打点后是否自动缩放到点位范围
      beginLevel: 10, // 可见最小层级
      endLevel: 20, // 可见最大层级
    },
    pointStyle: {
      symbolUrl: "http://your-server/path/to/icon.png", // 图标完整地址，设置后覆盖玄藏配置
      scale: 1, // 图标缩放比例，1 为原始尺寸
      xoffset: "middle", // 图标 X 轴偏移，可为 'top'|'bottom'|'middle' 或数字
      yoffset: "bottom", // 图标 Y 轴偏移
      enableClassify: true, // 开启条件样式（按字段值显示不同图标）【可选】
      classField: "type", // 条件样式依据的字段【enableClassify 为 true 时生效】
      customScheme: [
        // 条件样式规则【enableClassify 为 true 时生效】
        { type: 1, imageUrl: "http://your-server/icon-type1.png" },
        { type: 2, imageUrl: "http://your-server/icon-type2.png" },
      ],
    },
    textStyle: {
      // 标注文字【可选】
      enableText: true, // 显示标注文字
      matchField: "name", // 标注显示的字段
      fillColor: "#333333", // 文字颜色
      fontWeight: "bold", // 文字粗细
      fontSize: 14, // 文字大小
      xoffset: 0, // 文字横向偏移
      yoffset: -20, // 文字纵向偏移
    },
    clusterStyle: {
      // 聚类样式【可选，不需要聚类时删除此块】
      clusterEnabled: true, // 开启聚类
      useCustomStyle: false, // 是否使用自定义聚类样式
      clusterDistance: 80, // 聚类距离（像素）
    },
    selected: {
      hSymbolUrl: "http://your-server/icon-selected.png", // 点击选中时的高亮图标
    },
  },
  clickCallback: (info) => {
    console.log("点击点位：", info);
  },
});
```

### PC 端清除

```ts
// 隐藏图层（数据保留）
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { visible: false });

// 移除组件（彻底清除）
map.remove('【组件id】'); /* 可以使用组件用途，需在玄藏配置 */
```

### PC 端注意事项

- `controlledEnable: true` 为必须，否则外部传入的 `data` 不生效
- `style` 中设置的参数会覆盖玄藏平台中的配置，未设置的项沿用玄藏配置
- 图层组件 ID 推荐通过 `map.usage` 获取（需在玄藏平台配置组件用途），也可直接传组件 uid 字符串
- `map` 对象不可用 `ref` 接收，建议用 `shallowRef`
- `clusterStyle`、`textStyle`、`enableClassify` 均为可选，按需求描述决定是否生成

---

## mobile 端完整示例

mobile 端样式用 `icon` 替代 PC 端的 `pointStyle`，条件样式的 `type` 为函数（而非 PC 端的值匹配）。

```ts
const pointData = [
  {
    id: "1",
    x: 114.29967489633528,
    y: 30.508534961886365,
    field1: "城管局",
    field2: "一个地址",
    type: 1,
  },
  {
    id: "2",
    x: 114.19223802134331,
    y: 30.622352312211696,
    field1: "城管局",
    field2: "一个地址",
    type: 2,
  },
];

emap.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  data: pointData,
  controlledEnable: true, // 必须为 true，外部传数据才生效
  style: {
    icon: {
      // 默认图标样式
      src: "http://your-server/icon.png",
      scale: 0.3,
      opacity: 0.8, // 透明度 0-1【可选】
      anchor: [0.5, 1], // 图标偏移，默认 [0.5, 0.5] 居中；[0.5, 1] 以底部为原点
    },
    enableClassify: true, // 开启条件样式【可选】
    customScheme: [
      // 条件样式规则【enableClassify 为 true 时生效】
      {
        type: (item) => item.type === 1, // 函数判断，参数为单个点数据，返回 true/false
        style: {
          icon: { src: "http://your-server/icon-type1.png", scale: 0.3 },
        },
      },
      {
        type: (item) => item.type === 2,
        style: {
          icon: { src: "http://your-server/icon-type2.png", scale: 0.3 },
        },
      },
    ],
  },
  clickCallback: (info) => {
    console.log("点击点位：", info);
  },
});
```

### mobile 端注意事项

- **PC 端**：图标样式字段为 `pointStyle`，条件样式 `type` 为值（如 `1`、`2`）
- **mobile 端**：图标样式字段为 `icon`，条件样式 `type` 为函数 `(item) => boolean`
- `icon.anchor` 控制图标锚点，`[0.5, 1]` 表示以图标底部居中为原点
- `enableClassify`、`customScheme` 均为可选，不需要条件样式时可省略
