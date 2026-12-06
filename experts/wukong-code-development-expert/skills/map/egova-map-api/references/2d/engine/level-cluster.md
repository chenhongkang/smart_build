## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 分级聚合点展示

`showMultiObjectCurrentPositionClusterByLevel` 是地图引擎 `mobile` 端的按区划分级聚类接口，会根据缩放级别在“区划聚类 -> 距离聚类 -> 真实点位”之间自动切换。

> 仅 `mobile` 端支持。PC 端没有同名接口。

---

## 方法签名

```js
eMap.showMultiObjectCurrentPositionClusterByLevel(options);

eMap.highLightMultiObjectCurrentPositionClusterByLevel(
  objectID,   // string | number - 点位 objectID / id
  callback,   // Function        - 高亮成功后的回调
  layerName   // string | null   - 指定图层名；不传则遍历所有分级聚类图层
);
```

---

## `options` 参数说明

```js
{
  layerName: 'showmulti',     // 图层名 / 图层 ID；同名会复用同一个实例
  data: [],                   // 点位数据数组
  visibleStyle: {
    startLevel: 0,            // 最小可见层级
    endLevel: 24,             // 最大可见层级
  },
  zoom: false,                // 是否首次定位到全部点位范围
  zIndex: undefined,          // 图层叠加顺序
  style: {
    highStyle: {},            // 选中 / 高亮样式
    normalStyle: {},          // 默认样式
  },
  cluster: {
    type: 1,                  // 1: 区级聚类 2: 街道级聚类 3: 社区级聚类
    regionField: 'region',    // 区划编码字段
    level: 3,                 // 小于该层级时显示区划聚类
    showLevel: 6,             // 大于等于该层级时显示真实点位
    distance: 50,             // 中间层级的距离聚类半径（像素）
  },
  conditionStyle: {
    field: '',                // 真实点位颜色映射字段
    colors: {},               // 例如 { '1': '#FF0000', '2': '#00FF00' }
  },
  xField: 'x',                // x 坐标字段
  yField: 'y',                // y 坐标字段
  showExtent: false,          // 是否仅渲染当前视口内的数据
  clear: true,                // 重新绘制前是否清空旧数据
  clickCallback: null,        // 点击回调
  enableSelect: false,        // 是否启用选中态；高亮接口依赖该项为 true
}
```

---

## 点位数据字段

每个点位至少需要以下字段：

```js
{
  objectID: '1',          // 推荐必传；未传时回退使用 id
  id: '1',                // 业务 ID，可选
  x: 114.3241,            // 或 options.xField 指定的字段
  y: 30.6534,             // 或 options.yField 指定的字段
  distid: '420102',       // 或 streetid / communityid，取决于 cluster.regionField
  status: '1',            // 业务字段，可用于 conditionStyle 映射颜色
  name: '江岸点位1',      // 业务字段，点击回调会原样带回
}
```

说明：

- 坐标取自 `xField` / `yField`，默认是 `x`、`y`。
- 坐标为非法值、`NaN`、`-1` 时，该点会被忽略。
- `regionField` 对应的区划编码会先做数字化清洗，再按 `cluster.type` 截断：
  - `type: 1` 取前 `6` 位，表示区级聚类
  - `type: 2` 取前 `9` 位，表示街道级聚类
  - `type: 3` 取前 `12` 位，表示社区级聚类

---

## 分级渲染规则

当前缩放层级与聚类阶段的关系如下：

1. `zoom < cluster.level`
   显示 `regionCluster`，即按区划编码聚类。
2. `cluster.level <= zoom < cluster.showLevel`
   显示 `distanceCluster`，即按像素距离聚类。
3. `zoom >= cluster.showLevel`
   显示真实点位 `point`。

补充规则：

- 如果 `showLevel < level`，引擎会自动把 `showLevel` 修正为 `level`。
- 区划聚类点的位置不是行政区中心点，而是该组内所有点坐标的平均值。
- `showExtent: true` 时，仅当前视口内点位参与聚类，并在 `moveend` 后重新计算。
- `zoom: true` 且数据量大于 1 时，首次定位会限制到 `level - 1`，通常先看到区划聚类阶段。

---

## 样式规则

### `style.normalStyle` / `style.highStyle`

推荐沿用 demo 中的圆点样式：

```js
style: {
  highStyle: {
    circle: {
      radius: 10,
      stroke: { color: 'rgba(255,255,255,1)', width: 2 },
      fill: { color: 'rgba(0,255,255,1)' },
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 10,
      offsetX: 0,
      offsetY: 0,
      textAlign: 'center',
      textBaseline: 'middle',
      font: 'normal 10px microsoft yahei',
      text: '',
    },
  },
  normalStyle: {
    circle: {
      radius: 10,
      stroke: { color: 'rgba(255,255,255,1)', width: 2 },
      fill: { color: 'rgba(60,136,230,1)' },
    },
    text: {
      fill: { color: 'rgba(255,255,255,1)' },
      fontSize: 10,
      offsetX: 0,
      offsetY: 0,
      textAlign: 'center',
      textBaseline: 'middle',
      font: 'normal 10px microsoft yahei',
      text: '',
    },
  },
}
```

### 样式生效细节

- 区划聚类和距离聚类阶段会自动把 `style.text.text` 替换成聚类数量。
- 真实点位阶段会清空 `style.text.text`，因此该接口不适合直接在点上显示自定义文字内容。
- `conditionStyle` 只作用于真实点位，不作用于区划聚类点和距离聚类点。
- 聚类点的颜色和选中态颜色由 `normalStyle` / `highStyle` 控制。

---

## 点击回调结构

```js
clickCallback(result) {
  console.log(result);
}
```

### 点击真实点位

```js
{
  type: 'point',
  feature: {},             // 第一个命中点的 GeoJSON Feature
  properties: {},          // 第一个命中点的属性对象
  features: {},            // 同位置命中点的 GeoJSON FeatureCollection
  propertiesList: [],      // 同位置命中点的属性数组
  count: 1,                // 同位置命中点数量
}
```

说明：

- 如果多个真实点位在当前显示坐标上重合，`count` 可能大于 `1`。
- 这时 `features` / `propertiesList` 会把同位置点位一起返回。

### 点击区划聚类 / 距离聚类

```js
{
  type: 'regionCluster' | 'distanceCluster',
  features: {},            // 聚类内原始点位的 GeoJSON FeatureCollection
  count: 15,               // 聚类内点位数量
  clusterKey: '420102',    // 仅 regionCluster 有明确意义
}
```

点击行为：

- 点击 `regionCluster`
  - 当前层级 `< level`：缩放到该区划聚类范围，并至少放大到 `level`
  - 当前层级 `<= showLevel`：继续放大到 `showLevel + 1`
  - 当前层级 `> showLevel`：执行散开显示（spiderfy）
- 点击 `distanceCluster`
  - 当前层级 `<= showLevel`：放大到 `showLevel + 1`
  - 当前层级 `> showLevel`：执行散开显示（spiderfy）

---

## 高亮接口

```js
eMap.highLightMultiObjectCurrentPositionClusterByLevel(
  '1',
  (objectID, properties) => {
    console.log(objectID, properties);
  },
  'districtCluster'
);
```

说明：

- 只有 `enableSelect: true` 时，这个高亮接口才会生效。
- 高亮目标按 `objectID` 匹配；如果数据里没有 `objectID`，则回退匹配 `id`。
- `layerName` 不传时，会遍历当前所有分级聚类实例查找目标点位。

---

## 完整示例

```js
const options = {
  layerName: 'districtCluster',
  data: [
    {
      objectID: '1',
      x: 114.32411399260427,
      y: 30.653405263053866,
      distid: '420102',
      status: '1',
      name: '江岸点位1',
    },
    {
      objectID: '2',
      x: 114.33685885128405,
      y: 30.645189822633032,
      distid: '420102',
      status: '2',
      name: '江岸点位2',
    },
    {
      objectID: '3',
      x: 114.26774880595225,
      y: 30.600438911739843,
      distid: '420103',
      status: '3',
      name: '江汉点位1',
    },
    {
      objectID: '4',
      x: 114.17943430007804,
      y: 30.58775791940527,
      distid: '420104',
      status: '1',
      name: '硚口点位1',
    },
  ],
  visibleStyle: {
    startLevel: 0,
    endLevel: 24,
  },
  zoom: true,
  zIndex: 10,
  style: {
    highStyle: {
      circle: {
        radius: 10,
        stroke: { color: 'rgba(255,255,255,1)', width: 2 },
        fill: { color: 'rgba(0,255,255,1)' },
      },
      text: {
        fill: { color: 'rgba(255,255,255,1)' },
        fontSize: 10,
        offsetX: 0,
        offsetY: 0,
        textAlign: 'center',
        textBaseline: 'middle',
        font: 'normal 10px microsoft yahei',
        text: '',
      },
    },
    normalStyle: {
      circle: {
        radius: 10,
        stroke: { color: 'rgba(255,255,255,1)', width: 2 },
        fill: { color: 'rgba(60,136,230,1)' },
      },
      text: {
        fill: { color: 'rgba(255,255,255,1)' },
        fontSize: 10,
        offsetX: 0,
        offsetY: 0,
        textAlign: 'center',
        textBaseline: 'middle',
        font: 'normal 10px microsoft yahei',
        text: '',
      },
    },
  },
  cluster: {
    type: 1,
    regionField: 'distid',
    level: 3,
    showLevel: 6,
    distance: 50,
  },
  conditionStyle: {
    field: 'status',
    colors: {
      '1': '#FF0000',
      '2': '#00FF00',
      '3': '#0000FF',
    },
  },
  xField: 'x',
  yField: 'y',
  showExtent: false,
  enableSelect: true,
  clickCallback(result) {
    console.log(result);
  },
};

eMap.showMultiObjectCurrentPositionClusterByLevel(options);
```

按街道或社区聚类时，只需要调整这两个字段：

```js
cluster: {
  type: 2,              // 街道级
  regionField: 'streetid',
}

cluster: {
  type: 3,              // 社区级
  regionField: 'communityid',
}
```

---

## 注意事项

- 这是一个 `options` 单对象入参接口，不是普通 mobile 打点接口那种长参数顺序。
- 同一个 `layerName` 会复用已有实例；需要并存多组分级聚类时请使用不同 `layerName`。
- 低层级区划聚类依赖 `regionField` 的区划编码长度规则，业务数据应保证编码规范。
- 程序化高亮依赖 `enableSelect: true`，否则 `highLightMultiObjectCurrentPositionClusterByLevel` 不会生效。
