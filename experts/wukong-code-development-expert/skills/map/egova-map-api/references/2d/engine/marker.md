## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 打点

PC 端和 mobile 端的打点方法签名完全不同。

---

## PC 端

### 方法签名

```js
eMap.showMultiObjectCurrentPosition(
  jsonInfo,      // Array    - 要显示的点位数据数组
  zoom,          // boolean  - 地图是否自动缩放定位，默认 true
  clear,         // boolean  - 是否清除之前的要素
  highLightType, // null | 1 - 图形高亮类型。null 为不高亮；1 为矩形边框高亮
  infoStyle,     // null | Object - 气泡框样式，null 为默认样式
  renderCanvas,  // boolean  - 是否使用 canvas 图层，默认 false
  tagName,       // string   - 要素组名称，便于统一管理（清除时使用）
  clusterOption, // null | Object - 聚类配置，null 则不启用聚类
  hasHover,      // boolean  - 是否启用 hover 效果
  callback,      // Function - 点击点位的回调函数
  layerId,       // string   - 图层 ID，不传则使用默认 ID
  options,       // Object   - 其他扩展参数
);
```

### 点位数据字段说明

```js
{
  id: string,           // 唯一标识（业务 ID）
  objectID: string,     // 地图引擎内部使用的点位 ID，高亮/清除时依赖此字段，一般与 id 保持一致
  x: number,            // 经度
  y: number,            // 纬度
  symbolType: number,   // 图标类型编号（-1 表示使用 symbolUrl 自定义图标）
  symbolUrl: string,    // 图标完整地址，symbolType 为 -1 时生效
  hSymbolUrl: string,   // 选中/高亮时的图标地址
  scale: number,        // 图标缩放比例，1 为原始尺寸
  xoffset: number,      // 图标横向偏移（像素）
  yoffset: number,      // 图标纵向偏移（像素）
  minZoom: number,      // 点位可见最小层级
  maxZoom: number,      // 点位可见最大层级
  textValue: string,    // 点位标注文字，为空则不显示
  labelStyle: {
    type: 'text',
    minZoom: number,
    maxZoom: number,
    text: string,
    color: string,      // rgba 格式
    xoffset: string,    // 如 '0px'
    yoffset: string,    // 如 '-6px'
    font: { size: string, family: string },
  },
  useLabelBg: boolean,  // 是否显示标注背景
  // 其他业务字段可自由扩展，会在点击回调中原样返回
}
```

### 普通打点（不聚类）

```js
const pointData = [
  {
    id: "1",
    objectID: "1",
    x: 114.29967489633528,
    y: 30.508534961886365,
    field1: "城管局",
    field2: "一个地址",
    textValue: "",
    minZoom: 0,
    maxZoom: 24,
    symbolType: -1,
    symbolUrl: "http://your-server/icon.png",
    hSymbolUrl: "http://your-server/icon-selected.png",
    scale: 1,
    xoffset: 0,
    yoffset: -6,
    labelStyle: {
      type: "text",
      minZoom: 0,
      maxZoom: 24,
      xoffset: "0px",
      yoffset: "-6px",
      text: "",
      color: "rgba(255,255,255,1)",
      font: { size: "20px", family: "microsoft-yahei" },
    },
    useLabelBg: false,
  },
];

eMap.showMultiObjectCurrentPosition(
  pointData,
  true,        // 自动缩放定位
  true,        // 清除之前的要素
  null,        // 不高亮（1 为矩形边框高亮）
  null,        // 默认气泡框样式
  false,       // 不使用 canvas 图层
  "myPoints",  // 要素组名称
  null,        // 不启用聚类
  false,       // 不启用 hover 效果
  (info) => { console.log("点击点位：", info); },
  "myPoints",  // 图层 ID
  {
    mouseOverHighLight: false,
    order: 20,
    zoomLevel: 0,
  },
);
```

### 聚类打点

在普通打点基础上，将 `clusterOption` 从 `null` 改为聚类配置对象：

```js
eMap.showMultiObjectCurrentPosition(
  pointData,
  true,
  true,
  null,
  null,
  false,
  "myClusterPoints",
  {
    distance: 50,   // 聚类距离（像素）
    critical: 10,   // 少于该数量时不聚类
    style: {
      type: "simple-marker",
      style: "circle",
      color: [255, 168, 0, 200],
      size: "25px",
      outline: { color: [255, 168, 0, 200], width: 2 },
    },
    labelStyle: {
      type: "text",
      color: "rgba(255,255,255,1)",
      text: "",
      xoffset: "0px",
      yoffset: "0px",
      font: { size: "20px", weight: "normal", family: "microsoft-yahei" },
    },
  },
  false,
  (info) => { console.log("点击点位：", info); },
  "myClusterPoints",
  { mouseOverHighLight: false, order: 20, zoomLevel: 0 },
);
```

### 注意事项

- 默认生成不聚类版本；用户明确要求聚类时才生成聚类版本
- `clear: true` 会销毁之前同 `layerId` 的图层再重新渲染；多组点位需传不同 `layerId`
- `symbolType: -1` 配合 `symbolUrl` 使用自定义图标
- `objectID` 是引擎内部高亮/取消高亮的依据，务必填写且在同一图层内唯一

---

## mobile 端

mobile 端提供两个方法：普通打点用 `showMultiObjectCurrentPosition`，聚类打点用 `showMultiObjectCurrentPositionCluster`。参数顺序与 PC 端完全不同，样式格式也不同。

### 普通打点 - 方法签名

```js
eMap.showMultiObjectCurrentPosition(
  data,          // Array    - 点位数据数组
  zoom,          // boolean  - 是否自动缩放定位
  clear,         // boolean  - 是否清除已有要素
  highLightType, // null     - 高亮类型，通常传 null
  infoStyle,     // Object   - 样式配置（pointStyle + highStyle）
  layerid,       // string   - 图层 ID
  clickback,     // Function - 点击回调
  startLevel,    // number   - 最小可见层级
  endLevel,      // number   - 最大可见层级
  zIndex,        // number   - 图层叠加顺序
);
```

### 聚类打点 - 方法签名

```js
eMap.showMultiObjectCurrentPositionCluster(
  data,          // Array    - 点位数据数组
  zoom,          // boolean  - 是否自动缩放定位
  clear,         // boolean  - 是否清除已有要素
  distance,      // number   - 聚类距离（像素）
  infoStyle,     // Object   - 样式配置（pointStyle + highStyle + normalStyle）
  layerid,       // string   - 图层 ID
  clickback,     // Function - 点击回调
  startLevel,    // number   - 最小可见层级
  endLevel,      // number   - 最大可见层级
  zIndex,        // number   - 图层叠加顺序
  showExtent,    // boolean  - 是否显示聚类范围
);
```

### 点位数据字段说明

```js
{
  id: string,          // 唯一标识
  objectID: string,    // 地图引擎内部 ID，与 id 保持一致
  x: number,           // 经度
  y: number,           // 纬度
  symbolType: string,  // 引用 infoStyle 中的样式 key，如 'pointStyle'
  hSymbolType: string, // 高亮时引用的样式 key，如 'highStyle'
  // 其他业务字段可自由扩展，会在点击回调中原样返回
}
```

### 样式格式

```js
const infoStyle = {
  pointStyle: {                   // 常规图标样式（symbolType 引用的 key）
    icon: {
      src: 'http://your-server/icon.png',
      scale: 1,
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 20,
      offsetX: 0,
      offsetY: 0,
      font: 'normal 20px 微软雅黑',
      text: '',
    },
  },
  highStyle: {                    // 高亮样式（hSymbolType 引用的 key）
    circle: {                     // 高亮用圆形代替图标
      radius: 10,
      stroke: { color: 'rgba(255,255,255,1)', width: 2 },
      fill: { color: 'rgba(60,136,230,1)' },
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 20,
      offsetX: 0,
      offsetY: 0,
      font: 'normal 20px 微软雅黑',
      text: '',
    },
  },
  normalStyle: {                  // 聚类时非聚合状态的样式【仅聚类打点需要】
    icon: {
      src: 'http://your-server/icon.png',
      scale: 1,
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 20,
      offsetX: 0,
      offsetY: 0,
      font: 'normal 20px 微软雅黑',
      text: '',
    },
  },
};
```

### 完整示例

```js
const data = [
  {
    id: '1',
    objectID: '1',
    x: 114.29967489633528,
    y: 30.508534961886365,
    field1: '城管局',
    field2: '一个地址',
    symbolType: 'pointStyle',   // 引用 infoStyle.pointStyle
    hSymbolType: 'highStyle',   // 引用 infoStyle.highStyle
  },
  {
    id: '2',
    objectID: '2',
    x: 114.19223802134331,
    y: 30.622352312211696,
    field1: '城管局',
    field2: '一个地址',
    symbolType: 'pointStyle',
    hSymbolType: 'highStyle',
  },
];

const infoStyle = {
  pointStyle: {
    icon: {
      src: 'http://your-server/icon.png',
      scale: 1,
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 20,
      offsetX: 0,
      offsetY: 0,
      font: 'normal 20px 微软雅黑',
      text: '',
    },
  },
  highStyle: {
    circle: {
      radius: 10,
      stroke: { color: 'rgba(255,255,255,1)', width: 2 },
      fill: { color: 'rgba(60,136,230,1)' },
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 20,
      offsetX: 0,
      offsetY: 0,
      font: 'normal 20px 微软雅黑',
      text: '',
    },
  },
};

// 普通打点
eMap.showMultiObjectCurrentPosition(
  data,
  true,          // 自动缩放定位
  true,          // 清除已有要素
  null,          // highLightType
  infoStyle,
  'myPoints',
  (feature) => { console.log('点击点位：', feature); },
  0,             // 最小层级
  24,            // 最大层级
  1,             // 层叠顺序
);

// 聚类打点（infoStyle 需额外补充 normalStyle）
eMap.showMultiObjectCurrentPositionCluster(
  data,
  true,
  true,
  50,            // 聚类距离（像素）
  {
    ...infoStyle,
    normalStyle: {
      icon: { src: 'http://your-server/icon.png', scale: 1 },
      text: {
        fill: { color: 'rgba(255,255,255,1)' },
        fontSize: 20,
        offsetX: 0,
        offsetY: 0,
        font: 'normal 20px 微软雅黑',
        text: '',
      },
    },
  },
  'myClusterPoints',
  (feature) => { console.log('点击点位：', feature); },
  0,
  24,
  1,
  false,         // showExtent：是否显示聚类范围
);
```

### 注意事项

- 点数据的 `symbolType`/`hSymbolType` 是字符串，引用 `infoStyle` 中对应 key 的样式（不是 PC 端的数字编号）
- 高亮样式（`highStyle`）用 `circle` 对象，不用图标
- 聚类打点需在 `infoStyle` 中额外提供 `normalStyle`（非聚合状态样式）
- PC 端与 mobile 端参数数量和顺序不同：mobile 端无 `renderCanvas`/`tagName`/`hasHover`/`options` 参数
