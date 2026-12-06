## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 要素查询（queryFeature）

根据图层 ID 查询对应的要素几何信息及属性数据，支持条件过滤、空间过滤、分页查询。**只查询数据，不在地图上绘制。**

PC 端和 mobile 端参数签名不同。

---

## PC 端

### 方法签名

```js
eMap.queryFeature(
  layer,              // string        - 物理图层号（平台配置的物理图层 ID）
  where,              // string | null - SQL 条件过滤，如 "STATUS = '1'"；null 不过滤
  geometry,           // Object | null - 空间过滤几何；null 不过滤
  outputField,        // string | null - 返回字段列表，逗号分隔；null 返回所有字段
  returnGeometry,     // boolean       - 是否返回几何数据
  pointTolorence,     // number | null - 点要素查询容差半径【可选】
  startIndex,         // number | null - 分页起始索引（从 0 开始）【可选】
  maxFeatures,        // number | null - 每页最大返回数量【可选】
  queryID,            // string | null - 查询标识，会原样返回在回调中
  queryCallBack,      // Function | null - 查询成功回调
  sortBy,             // string | null - 排序字段，如 'name ASC'【可选】
  filterNullGeometry, // boolean | null - 是否过滤空几何要素【可选】
  options,            // Object | null - 扩展参数【可选】
  featureIds          // Array | null  - 按要素 ID 列表过滤【可选】
);
```

### queryCallBack 回调参数

```js
queryCallBack(features, queryID, pageInfo)
// features: Array - 查询到的要素数组
// queryID: string - 与调用时传入的 queryID 一致
// pageInfo: Object | null - 分页信息（分页场景才有）
```

pageInfo 结构：

```js
{
  totalPage: number,      // 总页数
  currentPage: number,    // 当前页码（从 1 开始）
  totalRecord: number,    // 总记录数
  currrentRecord: number, // 当前页实际返回数量
  numPerPage: number,     // 每页数量
}
```

### options 扩展参数

```js
{
  currentPage: number,  // 当前页码（与 numPerPage 配合使用，可替代 startIndex / maxFeatures）
  numPerPage: number,   // 每页数量
  originalData: any,    // 原始透传数据【可选】
}
```

### 完整示例

```js
// 基础属性 + 几何查询
eMap.queryFeature(
  'phyLayer001',           // 物理图层号
  "STATUS = '1'",         // WHERE 条件
  null,                    // 不做空间过滤
  null,                    // 返回所有字段
  true,                    // 返回几何数据
  null,                    // 不设置点容差
  null,                    // 不分页
  null,
  'query1',                // 查询标识
  (features, queryID, pageInfo) => {
    console.log('查询标识：', queryID);
    console.log('查询结果：', features);
    console.log('分页信息：', pageInfo); // 非分页场景通常为 null
  },
  null,
  null,
  null,
  null
);

// 分页查询（只查属性，不查几何）
eMap.queryFeature(
  'phyLayer001',
  null,
  null,
  'id,name,status',        // 只返回指定字段
  false,                   // 不返回几何，可减少返回量
  null,
  0,                       // startIndex：第一页从 0 开始
  20,                      // maxFeatures：每页 20 条
  'pageQuery',
  (features, queryID, pageInfo) => {
    console.log('第', pageInfo.currentPage, '页，共', pageInfo.totalPage, '页');
    console.log('总记录数：', pageInfo.totalRecord);
    console.log('当前页数据：', features);
  },
  null,
  null,
  null,
  null
);
```

---

## mobile 端

### 方法签名

```js
eMap.queryFeature(
  phylayerid,       // number | string - 图层用途 ID（不是 PC 端的物理图层号）
  where,            // string | null   - SQL 条件过滤；null 不过滤
  geometry,         // Object | null   - 空间过滤几何（GeoJSON 格式）
  outField,         // string | null   - 返回字段列表，逗号分隔；null 返回所有字段
  returnGeometry,   // boolean         - 是否返回几何数据
  options,          // Object | null   - 扩展参数【可选】
  callback          // Function        - 查询回调，返回 GeoJSON 字符串
);
```

### options 扩展参数

```js
{
  pointTolorence: number, // 点要素查询时的缓冲半径【可选】
}
```

### 完整示例

```js
// 基础查询
eMap.queryFeature(
  5501,                    // 图层用途 ID
  "STATUS = '1'",         // WHERE 条件
  null,                    // 不做空间过滤
  null,                    // 返回所有字段
  true,                    // 返回几何数据
  null,                    // 无扩展参数
  (data) => {
    console.log('查询结果（GeoJSON 字符串）：', data);
  }
);

// 空间查询（传面几何，查询范围内要素）
eMap.queryFeature(
  5501,
  null,
  {
    type: 'Polygon',
    coordinates: [
      [
        [114.06, 30.45],
        [114.52, 30.45],
        [114.52, 30.72],
        [114.06, 30.72],
        [114.06, 30.45],
      ],
    ],
  },
  'id,name',
  true,
  null,
  (data) => {
    console.log('空间查询结果：', data);
  }
);
```

---

## 注意事项

- **第一个参数差异**：
  - PC 端传**物理图层号**（字符串）
  - mobile 端传**图层用途 ID**（通常为数字）
- **回调差异**：
  - PC 端回调返回 `(features, queryID, pageInfo)`
  - mobile 端回调返回 **GeoJSON 字符串**
- **分页差异**：仅 PC 端支持分页查询
- `returnGeometry: false` 时只返回属性数据，可减少数据量
- 这是“查数据”接口，不负责地图绘制；若用户还要高亮显示，需要再结合绘制或定位类接口
