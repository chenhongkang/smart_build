## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 画线

PC 端和 mobile 端的 `locateFeatureByCoords` 参数签名完全不同。

---

## PC 端

### 方法签名

```js
eMap.locateFeatureByCoords(
  geometries,     // Array         - 要素几何信息数组
  type,           // string        - 要素类型：'point' | 'polyline' | 'polygon'
  ID,             // string        - 图层 ID（用于后续高亮、清除，与 options.layerId 保持一致）
  style,          // Object | null - 要素常规样式，null 使用引擎默认
  hStyle,         // Object | null - 要素选中/高亮样式，null 使用引擎默认
  zoom,           // boolean       - 是否自动缩放定位
  keyField,       // string | null - 要素唯一标识字段名（高亮时依赖）
  labelField,     // string | ''   - 标注文字字段名，'' 或 null 不显示标注
  labelStyle,     // Object | null - 标注文字样式，配合 labelField 使用
  randomColor,    // boolean | null - 是否随机颜色
  renderCanvas,   // boolean       - 是否使用 canvas 图层，默认 false
  singleSelected, // boolean       - 是否单选（true 点击仅高亮当前，false 多选）
  options,        // Object        - 扩展参数：{ minZoom, maxZoom, layerId, order, conditionField, conditionStyles }
  layerTag,       // string | null - 要素组名称，与 ID 保持一致即可
  callback        // Function      - 点击要素的回调函数
);
```

### 几何数据字段说明

```js
{
  attributes: {          // 要素属性，点击回调中原样返回
    id: 1,               // 唯一标识字段（对应 keyField）
    name: '道路线',       // 其他业务字段可自由扩展
  },
  spatialReference: {
    wkid: 4490,          // 坐标系，4490 为 CGCS2000 经纬度
  },
  geometry: {
    paths: [
      [
        [114.370669, 30.548649], // 坐标点 [经度, 纬度]
        [114.225100, 30.646153],
        [114.065799, 30.577488],
      ],
    ],
  },
  style: {               // 【可选】当前要素自己的常规样式；传了则优先于第4个参数 style
    type: 'simple-line',
    width: '8px',
    style: 'solid',
    color: 'rgba(0, 207, 255, 0.35)',
  },
  hStyle: {              // 【可选】当前要素自己的高亮样式；传了则优先于第5个参数 hStyle
    type: 'simple-line',
    width: '8px',
    style: 'solid',
    color: 'rgba(74, 144, 226, 0.61)',
  },
}
```

### 完整示例

```js
const lineGeometries = [
  {
    attributes: {
      id: 1,
      name: '道路线',
    },
    spatialReference: {
      wkid: 4490,
    },
    geometry: {
      paths: [
        [
          [114.3706697796641,  30.548649432928247],
          [114.2251009292946,  30.646153096854950],
          [114.0657991685130,  30.577488544793890],
        ],
      ],
    },
    style: {               // 【可选】单条线自己的样式，优先级高于统一 style
      type: 'simple-line',
      width: '8px',
      style: 'solid',
      color: 'rgba(0, 207, 255, 0.35)',
    },
    hStyle: {              // 【可选】单条线自己的高亮样式，优先级高于统一 hStyle
      type: 'simple-line',
      width: '8px',
      style: 'solid',
      color: 'rgba(74, 144, 226, 0.61)',
    },
  },
];

eMap.locateFeatureByCoords(
  lineGeometries,  // 几何数据
  'polyline',      // 要素类型
  'myLines',       // 图层 ID
  {                // 常规线样式
    type: 'simple-line',
    width: '8px',
    style: 'solid', // solid | dash
    color: 'rgba(0, 207, 255, 0.35)',
  },
  {                // 高亮线样式【可选】
    type: 'simple-line',
    width: '8px',
    style: 'solid',
    color: 'rgba(0, 207, 255, 0.35)',
  },
  true,            // 自动缩放定位
  'id',            // 要素唯一标识字段名【不需要高亮时传 null】
  '',              // 标注文字字段名，'' 表示不显示标注【需要标注时传字段名如 'name'】
  {                // 标注文字样式【配合 labelField 使用，不需要标注时传 null】
    type: 'text',
    color: [0, 0, 0, 255],
  },
  false,           // 不使用随机颜色
  false,           // 不使用 canvas 图层
  false,           // 多选（true 为单选）
  {
    minZoom: 0,         // 图层可见最小层级
    maxZoom: 24,        // 图层可见最大层级
    layerId: 'myLines', // 与第三个参数 ID 保持一致
    order: 3,           // 图层层叠顺序【可选】
    conditionField: 'name', // 【可选】条件样式字段；也支持多级路径如 'ext.lineType'
    conditionStyles: [      // 【可选】按字段值条件分色，仅覆盖 style.color / hStyle.color
      {
        value: '道路线',
        color: 'rgba(255, 120, 0, 0.75)',
        hcolor: 'rgba(255, 180, 0, 0.95)',
      },
      {
        value: '河道线',
        color: 'rgba(0, 120, 255, 0.75)',
        hcolor: 'rgba(0, 180, 255, 0.95)',
      },
    ],
  },
  'myLines',       // 要素组名称，与 ID 保持一致即可
  (info) => {
    console.log('点击线要素：', info);
  },
);
```

### 注意事项

- `ID`（第3参数）与 `options.layerId` 保持一致，用于后续高亮操作
- 样式格式：`{ type: 'simple-line', width, style, color }`，`color` 支持 rgba 字符串
- `labelField` 不需要标注时传 `''` 或 `null`
- `spatialReference.wkid` 常用值：`4490`（CGCS2000 经纬度）、`4326`（WGS84 经纬度）
- **支持每条线单独设置 `style` 和 `hStyle`**：在 `geometries` 的单个要素对象上直接传 `style` / `hStyle` 时，优先使用该要素自己的样式；未传时才回退到第4、5个参数的统一样式
- 因此如果一个图层里每条线的颜色、高亮效果都不同，可以统一 `style` / `hStyle` 传 `null` 或仅作为兜底默认值
- **支持条件样式**：通过 `options.conditionField` + `options.conditionStyles` 可以按字段值覆盖颜色
- 条件样式当前只覆盖 `style.color` 和 `hStyle.color`，**不是整套 style 对象替换**
- `conditionField` 支持直接字段名（如 `name`），也支持多级路径（如 `ext.lineType`）
- `conditionStyles` 每项至少包含 `value`，可选 `color`、`hcolor`

---

## mobile 端

mobile 端参数签名与 PC 端完全不同，采用 GeoJSON Feature 数组，几何类型用 `MultiLineString`，样式用 `stroke`。

### 方法签名

```js
eMap.locateFeatureByCoords(
  geojsonObject,  // Array          - GeoJSON Feature 数组
  styleJson,      // Object | Function | null - 统一样式，或按要素动态计算的函数
  clickHandler,   // Function | null - 点击要素的回调函数
  clear,          // boolean         - 是否清除已有要素
  layerid,        // string          - 图层标识
  params,         // Object | null   - 扩展参数：{ zoom, labelField }
  startlevel,     // number | null   - 图层可见最小层级
  endlevel,       // number | null   - 图层可见最大层级
  zIndex,         // number | null   - 图层叠加顺序
  hStyleJson      // Object | Function | null - 高亮样式
);
```

### 样式格式

```js
{
  stroke: {
    color: 'rgba(208, 2, 27, 1)',
    width: 8,
  },
  text: {                          // 标注样式【可选，配合 params.labelField 使用】
    fill: { color: 'rgba(7, 20, 221, 0.8)' },
    font: 'normal 14px 微软雅黑',
    offsetX: 10,
    offsetY: 0,
    scale: 1,
    overflow: true,
    padding: [6, 3, 2, 4],
    backgroundFill: { color: 'rgba(197, 198, 206, 0.8)' },
    backgroundStroke: { color: 'rgba(197, 198, 206, 0.8)', width: 2 },
  },
}
```

### 完整示例

```js
const features = [
  {
    type: 'Feature',
    properties: { name: '道路线', id: 1 },
    attributes: { name: '道路线', id: 1 },  // attributes 与 properties 内容相同
    spatialReference: { wkid: 4490 },
    geometry: {
      type: 'MultiLineString',              // mobile 端线用 MultiLineString
      coordinates: [
        [
          [114.3706697796641,  30.548649432928247],
          [114.2251009292946,  30.646153096854950],
          [114.0657991685130,  30.577488544793890],
        ],
      ],
    },
  },
];

eMap.locateFeatureByCoords(
  features,
  {                                         // 统一线样式（要素未设置 style 时生效）
    stroke: { color: 'rgba(0, 120, 255, 0.8)', width: 2 },
  },
  (feature) => {
    console.log('点击线要素：', feature);
  },
  true,                                     // 清除上一次结果
  'myLines',                                // 图层 ID
  { zoom: true, labelField: '' },           // labelField 为空不显示标注
  0,                                     // 最小层级
  24,                                     // 最大层级
  1,                                     // 层叠顺序
  { stroke: { color: 'rgba(74, 144, 226, 0.61)', width: 8 } } // 高亮样式【可选】
);
```

### 注意事项

- 几何类型用 `MultiLineString`（不是 PC 端的 `paths`）
- 每个要素同时需要 `properties` 和 `attributes` 两个字段，内容相同
- 样式用 `stroke`（不是 PC 端的 `type: 'simple-line'`）
- `text` 样式配合 `params.labelField` 使用，`labelField` 为空则不显示标注
- `styleJson` 可以是对象（统一样式）或函数 `(feature) => style`（按要素动态计算）
- 要素自身的 `style` 属性优先级高于 `styleJson` 参数
