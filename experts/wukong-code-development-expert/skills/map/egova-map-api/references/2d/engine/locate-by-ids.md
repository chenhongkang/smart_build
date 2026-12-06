## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 按 ID 查询并绘制要素（locateFeatureByIDs）

> 仅 PC 端

通过传入图层号和 ID 列表，从服务端查询要素数据后**直接在地图上绘制显示**。适用于已知业务 ID、无需自行组装几何坐标的场景。与 `locateFeatureByCoords` 的核心区别：不需要前端准备几何数据，引擎自动查询图层后绘制。

## 方法签名

```js
eMap.locateFeatureByIDs(
  layer,          // string        - 图层号（平台配置的物理图层 ID）
  IDs,            // Array<string> - 要素 ID 值数组，与 keyField 对应
  keyField,       // string        - ID 所对应的图层关键字段名
  clearMap,       // boolean       - 是否清空已有要素图层
  style,          // Object | null - 常规样式（格式同 locateFeatureByCoords），null 使用引擎默认
  hStyle,         // Object | null - 选中/高亮样式，null 使用引擎默认
  zoom,           // boolean       - 是否自动缩放定位
  randomColorNum, // number | null - 随机颜色数量，null 不使用随机颜色
  labelField,     // string | ''   - 标注文字字段名，'' 不显示标注
  labelStyle,     // Object | null - 标注样式，配合 labelField 使用
  geometry,       // Object | null - 区域过滤几何（在指定区域内查询），null 不过滤
  where,          // string | null - 附加 SQL 条件过滤，null 不过滤
  renderCanvas,   // boolean       - 是否使用 canvas 图层，默认 false
  singleSelected, // boolean       - 是否单选（true 点击仅高亮当前要素）
  options,        // Object        - 扩展参数
  extendProperty, // Object | null - 扩展属性（追加到要素 attributes）
  layerTag,       // string | null - 要素组名称，与 options.layerId 保持一致
  outFieldStr,    // string | null - 查询返回的字段列表，null 返回所有字段
  animiteStep,    // number | null - 动画步长，null 不使用动画
  index,          // number | null - 图层叠加顺序索引
  clipGeom,       // Object | null - 裁剪几何，null 不裁剪
  callback,       // Function | null - 点击要素的回调函数
  popupTemplate   // Object | null - 弹窗模板，null 不显示弹窗
);
```

## 样式格式

线样式：
```js
{
  type: 'simple-line',
  style: 'solid',           // solid | dash
  color: [80, 211, 227, 255], // rgba 数组，a 为 0-255
  width: 2,
}
```

面样式：
```js
{
  type: 'simple-fill',
  style: 'solid',
  color: [100, 0, 38, 115], // rgba 数组，a 为 0-255
  outline: {
    type: 'simple-line',
    style: 'solid',
    color: [80, 211, 227, 255],
    width: 1,
  },
}
```

## 完整示例

```js
eMap.locateFeatureByIDs(
  'phyLayer001',           // 图层号
  ['10001', '10002', '10003'],  // 要素 ID 数组
  'OBJECTID',              // 关键字段名
  true,                    // 清空已有要素图层
  {                        // 常规面样式【可选，null 使用默认】
    type: 'simple-fill',
    style: 'solid',
    color: [100, 0, 38, 115],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [80, 211, 227, 255],
      width: 1,
    },
  },
  {                        // 高亮面样式【可选】
    type: 'simple-fill',
    style: 'solid',
    color: [74, 144, 226, 156],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [155, 255, 254, 120],
    },
  },
  true,                    // 自动缩放定位
  null,                    // 不使用随机颜色
  'name',                  // 标注字段【不需要标注时传 ''】
  {                        // 标注样式【不需要标注时传 null】
    type: 'text',
    color: [0, 0, 0, 255],
  },
  null,                    // 不进行区域过滤
  null,                    // 无附加 SQL 条件
  false,                   // 不使用 canvas 图层
  false,                   // 多选
  {
    minZoom: 0,
    maxZoom: 24,
    labelMinZoom: 0,       // 标注可见最小层级【可选】
    labelMaxZoom: 24,      // 标注可见最大层级【可选】
    layerId: 'myLayer',    // 图层 ID，与 layerTag 保持一致
  },
  null,                    // 无扩展属性
  'myLayer',               // 要素组名称，与 options.layerId 保持一致
  null,                    // 返回所有字段
  null,                    // 不使用动画
  null,                    // 不设置图层顺序索引
  null,                    // 不裁剪
  (info) => {
    console.log('点击要素：', info);
  },
  null                     // 不使用弹窗模板
);
```

## 注意事项

- `layer` 为平台配置的物理图层号，不是 `options.layerId`
- `IDs` 与 `keyField` 配合使用，引擎根据 `keyField = IDs[i]` 条件查询
- `clearMap: true` 会清除之前通过同一图层 ID 绘制的所有要素
- `geometry` 可传面几何对象实现区域过滤（在指定区域内查询符合 ID 的要素）
- `where` 支持标准 SQL 条件字符串，如 `"STATUS = '1'"`，与 IDs 条件叠加
- `outFieldStr` 控制查询返回字段，`null` 返回所有字段，按需指定可减少数据量
- `options.layerId` 与 `layerTag` 保持一致，用于后续高亮、清除操作
- `color` 为 rgba 数组格式 `[r, g, b, a]`，其中 `a` 取值范围为 `0-255`
