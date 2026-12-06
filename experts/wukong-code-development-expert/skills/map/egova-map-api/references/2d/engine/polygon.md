## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 画面

PC 端和 mobile 端的 `locateFeatureByCoords` 参数签名完全不同。

---

## PC 端

### 方法签名

```js
eMap.locateFeatureByCoords(
  geometries,     // Array          - 几何数据数组，见下方字段说明
  type,           // string         - 要素类型：'polygon'
  ID,             // string         - 图层唯一标识（对应 options.layerId）
  style,          // Object | null  - 常规面样式，null 使用引擎默认
  hStyle,         // Object | null  - 高亮面样式，null 使用引擎默认
  zoom,           // boolean        - 是否自动缩放定位
  keyField,       // string | null  - 要素唯一标识字段名（用于点击高亮），null 不高亮
  labelField,     // string | ''    - 标注文字字段名，'' 不显示标注
  labelStyle,     // Object | null  - 标注样式，配合 labelField 使用
  randomColor,    // Array | null   - 随机颜色带（二维 rgba 数组），null 不使用；设置后 style.color 不生效
  renderCanvas,   // boolean        - 是否使用 canvas 图层，默认 false
  singleSelected, // boolean        - 是否单选（true 点击仅高亮当前要素）
  options,        // Object         - 扩展参数：{ minZoom, maxZoom, labelMinZoom, labelMaxZoom, layerId, order, conditionField, conditionStyles }
  layerTag,       // string | null  - 要素组名称，与 ID / options.layerId 保持一致
  callback        // Function | null - 点击要素的回调函数
);
```

### 几何数据字段说明

```js
{
  id: string,            // 顶层唯一标识（可选，与 attributes 中的 id 保持一致）
  attributes: {          // 要素属性，点击回调中原样返回
    id: string,          // 唯一标识字段（对应 keyField）
    // 其他业务字段可自由扩展
  },
  geometry: {
    type: 'polygon',     // 固定为 'polygon'（小写）
    rings: [
      [
        [114.46760369, 30.45038849], // 坐标点 [经度, 纬度]，首尾坐标需闭合
        [114.46765713, 30.45354409],
        [114.46771317, 30.46031739],
        [114.46760369, 30.45038849], // 与第一个坐标相同，形成闭合面
      ],
    ],
  },
  style: {               // 【可选】当前要素自己的常规样式；传了则优先于第4个参数 style
    type: 'simple-fill',
    style: 'solid',
    color: [100, 0, 38, 115],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [80, 211, 227, 255],
      width: 0,
    },
  },
  hStyle: {              // 【可选】当前要素自己的高亮样式；传了则优先于第5个参数 hStyle
    type: 'simple-fill',
    style: 'solid',
    color: [74, 144, 226, 156],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [155, 255, 254, 120],
      width: 1,
    },
  },
}
```

### 完整示例

```js
const polygonGeometries = [
  {
    id: 'cell.1',                  // 顶层唯一标识
    attributes: {
      id: 'cell.1',
      distid: '420103',
      streetname: '江汉区',        // 可用于标注或条件样式
    },
    geometry: {
      type: 'polygon',
      rings: [
        [
          [114.251555547292, 30.6440783818447],
          [114.223651681612, 30.628264045532],
          [114.231559032066, 30.6320081844997],
          [114.234002545907, 30.6342645550735],
          [114.245194086962, 30.6394697026069],
          [114.251555547292, 30.6440783818447], // 闭合
        ],
      ],
    },
    style: {                       // 【可选】单个面自己的样式，优先级高于统一 style
      type: 'simple-fill',
      style: 'solid',
      color: [100, 0, 38, 115],
      outline: {
        type: 'simple-line',
        style: 'solid',
        color: [80, 211, 227, 255],
        width: 0,
      },
    },
    hStyle: {                      // 【可选】单个面自己的高亮样式，优先级高于统一 hStyle
      type: 'simple-fill',
      style: 'solid',
      color: [74, 144, 226, 156],
      outline: {
        type: 'simple-line',
        style: 'solid',
        color: [155, 255, 254, 120],
      },
    },
  },
];

eMap.locateFeatureByCoords(
  polygonGeometries,  // 几何数据
  'polygon',          // 要素类型
  'myPolygons',       // 图层 ID
  {                   // 常规面样式【可选，null 使用引擎默认】
    type: 'simple-fill',
    style: 'solid',
    color: [100, 0, 38, 115],    // rgba 数组格式 [r, g, b, a]，a 为 0-255
    outline: {
      type: 'simple-line',
      style: 'solid',            // solid | dash
      color: [80, 211, 227, 255],
      width: 0,                  // 边框宽度，0 为无边框
    },
  },
  {                   // 高亮面样式【可选】
    type: 'simple-fill',
    style: 'solid',
    color: [74, 144, 226, 156],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [155, 255, 254, 120],
    },
  },
  true,               // 自动缩放定位
  'id',               // 要素唯一标识字段名【不需要高亮时传 null】
  '',                 // 标注文字字段名，'' 表示不显示标注【需要标注时传字段名如 'streetname'】
  {                   // 标注文字样式【配合 labelField 使用，不需要标注时传 null】
    type: 'text',
    color: [0, 0, 0, 255],
  },
  [                   // 随机颜色带【可选，传 false 或 null 则不使用；设置后 style.color 不生效】
    [0, 255, 46, 77],
    [1, 227, 76, 77],
    [1, 199, 106, 77],
    [2, 171, 136, 77],
    [2, 142, 165, 77],
    [3, 114, 195, 77],
    [4, 58, 255, 77],
  ],
  false,              // 不使用 canvas 图层
  false,              // 多选（true 为单选）
  {
    minZoom: 0,       // 图层可见最小层级
    maxZoom: 24,      // 图层可见最大层级
    labelMinZoom: 0,  // 标注可见最小层级【可选】
    labelMaxZoom: 24, // 标注可见最大层级【可选】
    layerId: 'myPolygons', // 与第三个参数 ID 保持一致
    order: 10,        // 图层层叠顺序【可选】
    conditionField: 'distid', // 【可选】条件样式字段；也支持多级路径如 'ext.colorType'
    conditionStyles: [        // 【可选】按字段值条件分色，仅覆盖 style.color / hStyle.color
      {
        value: '420103',
        color: [255, 120, 0, 115],
        hcolor: [255, 180, 0, 180],
      },
      {
        value: '420104',
        color: [0, 120, 255, 115],
        hcolor: [0, 180, 255, 180],
      },
    ],
  },
  'myPolygons',       // 要素组名称，与 ID 保持一致即可
  (info) => {
    console.log('点击面要素：', info);
  },
);
```

### 注意事项

- 面几何格式为 `rings`（引擎格式），与玄藏的 `geometry.coordinates` 不同
- `rings` 坐标数组**首尾必须闭合**（第一个和最后一个坐标相同）
- `style`/`hStyle` 格式：`type: 'simple-fill'`，边框嵌套在 `outline`（`type: 'simple-line'`）里
- `color` 为 rgba 数组格式 `[r, g, b, a]`，其中 `a` 取值范围为 `0-255`
- `randomColor` 为颜色带二维数组，设置后 `style.color` 不生效；不需要时传 `false` 或 `null`
- `options.labelMinZoom`/`labelMaxZoom` 控制标注显示层级，配合 `labelField` 使用
- **支持每个面单独设置 `style` 和 `hStyle`**：在 `geometries` 的单个要素对象上直接传 `style` / `hStyle` 时，优先使用该要素自己的样式；未传时才回退到第4、5个参数的统一样式
- 因此如果一个图层里每个面的颜色、高亮效果都不同，可以统一 `style` / `hStyle` 传 `null` 或仅作为兜底默认值
- **支持条件样式**：通过 `options.conditionField` + `options.conditionStyles` 可以按字段值覆盖颜色
- 条件样式当前只覆盖 `style.color` 和 `hStyle.color`，**不是整套 style 对象替换**
- `conditionField` 支持直接字段名（如 `distid`），也支持多级路径（如 `ext.colorType`）
- `conditionStyles` 每项至少包含 `value`，可选 `color`、`hcolor`
- 其他参数（`ID`、`options.layerId`、`keyField` 等）规则与画线一致

---

## mobile 端

### 方法签名

```js
eMap.locateFeatureByCoords(
  geojsonObject,  // Array          - GeoJSON Feature 数组
  styleJson,      // Object | null  - 统一样式
  clickHandler,   // Function | null - 点击要素的回调函数
  clear,          // boolean        - 是否清除已有要素
  layerid,        // string         - 图层标识
  params,         // Object | null  - 扩展参数：{ zoom, labelField }
  startlevel,     // number | null  - 图层可见最小层级
  endlevel,       // number | null  - 图层可见最大层级
  zIndex,         // number | null  - 图层叠加顺序
  hStyleJson      // Object | null  - 高亮样式
);
```

### 几何数据字段说明

```js
{
  type: 'Feature',
  id: string,              // 唯一标识
  geometry: {
    type: 'Polygon',       // mobile 端用 GeoJSON 格式，首字母大写
    coordinates: [
      [
        [114.251555547292, 30.6440783818447], // 坐标点 [经度, 纬度]，首尾需闭合
        // ...
        [114.251555547292, 30.6440783818447], // 闭合
      ],
    ],
  },
  attributes: {            // 要素属性
    id: string,
    // 其他业务字段
  },
  properties: {            // 与 attributes 内容相同
    id: string,
    // 其他业务字段
  },
}
```

### 样式格式

```js
{
  stroke: {
    color: '#F5A623FF',   // 边框颜色，支持 hex（带透明度）或 rgba 字符串
    width: 1.5,
  },
  fill: {
    color: '#EADADAFF',   // 填充颜色
  },
  text: {                 // 标注样式【可选，配合 params.labelField 使用】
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
    id: 'cell.1',
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [114.251555547292, 30.6440783818447],
          [114.223651681612, 30.628264045532],
          [114.231559032066, 30.6320081844997],
          [114.234002545907, 30.6342645550735],
          [114.245194086962, 30.6394697026069],
          [114.251555547292, 30.6440783818447], // 闭合
        ],
      ],
    },
    attributes: {
      distid: '420103',
      streetname: '江汉区',
    },
    properties: {
      distid: '420103',
      streetname: '江汉区',
    },
  },
];

eMap.locateFeatureByCoords(
  features,
  {                                       // 统一面样式
    stroke: { color: '#F5A623FF', width: 1.5 },
    fill: { color: '#EADADAFF' },
    text: {                               // 标注样式【可选，配合 params.labelField 使用】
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
  },
  (feature) => { console.log('点击面要素：', feature); },
  true,                                   // 清除上一次结果
  'myPolygons',                           // 图层 ID
  { labelField: '', zoom: false },        // labelField 为空不显示标注
  0,                                      // 最小层级
  24,                                     // 最大层级
  1,                                      // 层叠顺序
  {                                       // 高亮样式【可选】
    stroke: { color: '#F5A623FF', width: 1.5 },
    fill: { color: '#EADADAFF' },
  },
);
```

### 注意事项

- 几何类型用 GeoJSON `Polygon`（首字母大写，不是 PC 端的 `rings`）
- `coordinates` 坐标数组**首尾必须闭合**
- 每个要素同时需要 `properties` 和 `attributes` 两个字段，内容相同
- 样式用 `stroke`+`fill`（不是 PC 端的 `type: 'simple-fill'`）
- 颜色支持 hex（如 `#F5A623FF`，末两位为透明度）或 rgba 字符串
- `text` 样式配合 `params.labelField` 使用，`labelField` 为空则不显示标注
