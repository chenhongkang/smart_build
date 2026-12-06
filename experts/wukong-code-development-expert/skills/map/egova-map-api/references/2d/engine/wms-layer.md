## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 动态瓦片图层（showWMSLayer）

加载并展示 WMS 动态瓦片图层，支持按 ID、条件过滤、空间范围过滤等展示方式。

> PC 端和 mobile 端参数完全相同。

---

## showWMSLayer - 加载图层

### 方法签名

```js
eMap.showWMSLayer(
  layerUsageID, // number - 图层用途 ID（平台配置）
  IDs,          // string | null - 按要素 ID 过滤，多个 ID 用逗号分隔，如 "1001,1002,1003"；传 null 不过滤
  keyField,     // string | null - ID 对应的字段名，传 null 时 IDs 也应为 null
  geometry,     // Object | null - 空间过滤几何，传 null 不做空间过滤
  where,        // string | null - 属性过滤条件（SQL WHERE 子句），传 null 不过滤
  layerName,    // string - 图层唯一标识，用于后续移除图层
  options,      // Object | null - 扩展配置项，见下方说明
);

// 移除图层
eMap.removeLayer(layerName);
```

### 参数说明

| 参数 | 类型 | 说明 |
|------|------|------|
| `layerUsageID` | `number` | 平台配置的图层用途 ID |
| `IDs` | `string` \| `null` | 要展示的要素 ID，多个用逗号分隔（如 `"1001,1002,1003"`）；为 `null` 时不按 ID 过滤 |
| `keyField` | `string` \| `null` | IDs 对应的字段名（如 `'OBJECTID'`）；`IDs` 为 `null` 时此参数也传 `null` |
| `geometry` | `Object` \| `null` | 空间过滤几何对象（ESRI Geometry 格式）；不需要空间过滤时传 `null` |
| `where` | `string` \| `null` | 属性过滤 SQL 条件，如 `"STATUS = '1'"`；不过滤时传 `null` |
| `layerName` | `string` | 图层唯一标识，用于 `removeLayer` 移除 |
| `options` | `Object` \| `null` | 扩展配置，见下方；无额外配置时传 `null` |

**`IDs` 与 `where` 的叠加关系**：两者同时传入时，引擎会将 ID 条件与 `where` 条件**叠加（AND）**，只展示同时满足两个条件的要素。

### options 参数说明

```js
{
  zoom: boolean,  // 是否自动缩放定位到图层范围【可选，默认 false】
  order: number,  // 图层叠加顺序【可选，默认 0】
}
```

---

## 示例

### 展示全部要素（不过滤）

```js
eMap.showWMSLayer(
  5501,          // layerUsageID
  null,          // IDs - 不按 ID 过滤
  null,          // keyField
  null,          // geometry - 不做空间过滤
  null,          // where - 不做属性过滤
  'wmsLayer1',   // layerName
  null,          // options
);
```

### 按 ID 列表过滤展示

```js
eMap.showWMSLayer(
  5501,
  '1001,1002,1003', // IDs - 逗号分隔的字符串
  'OBJECTID',       // keyField
  null,
  null,
  'wmsLayer1',
  null,
);
```

### 按属性条件过滤展示

```js
eMap.showWMSLayer(
  5501,
  null,
  null,
  null,
  "STATUS = '1' AND TYPE = '2'", // where
  'wmsLayer1',
  { zoom: true },
);
```

### 按空间范围过滤展示

```js
eMap.showWMSLayer(
  5501,
  null,
  null,
  {
    // geometry - ESRI Polygon 格式
    rings: [
      [
        [116.3, 39.9],
        [116.4, 39.9],
        [116.4, 40.0],
        [116.3, 40.0],
        [116.3, 39.9],
      ],
    ],
    spatialReference: { wkid: 4326 },
  },
  null,
  'wmsLayer1',
  null,
);
```

### 组合过滤（ID + 属性条件叠加）

IDs 与 where 叠加，只展示 OBJECTID 在列表中**且**满足 where 条件的要素。

```js
eMap.showWMSLayer(
  5501,
  '1001,1002',    // IDs
  'OBJECTID',     // keyField
  null,
  "STATUS = '1'", // where - 与 IDs 条件叠加（AND）
  'wmsLayer1',
  { zoom: true, order: 1 },
);
```

### 移除图层

```js
eMap.removeLayer('wmsLayer1');
```

---

## 注意事项

- `layerUsageID` 为平台配置的图层用途 ID，必须传入
- `IDs` 为逗号分隔的字符串（如 `"1001,1002"`），与 `keyField` 需配对使用；不按 ID 过滤时两者都传 `null`
- `IDs` 与 `where` 同时传入时叠加生效（AND 关系），互不替代
- `geometry` 为 ESRI Geometry 格式，面几何使用 `rings`，线使用 `paths`
- `layerName` 需全局唯一，重复加载同名图层会覆盖前一个
- 移除图层使用 `eMap.removeLayer(layerName)`，与 `layerName` 保持一致
- WMS 图层为服务端渲染的栅格图层，不支持前端样式自定义；如需自定义样式请使用矢量瓦片图层（`showGeoserverVTLayer`）
