## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - Turf 本地空间分析

用于二维地图引擎 **PC 端** 的本地空间分析能力，当前整理两个接口：

- `buffer(type, geometry, radius, callback)`：对点 / 线 / 面构造本地缓冲区
- `intersectGeometry(polygon1, polygon2, callback)`：计算两个图形的相交结果

这两个接口都走本地 Turf / JSTS 计算路径；**不是**后台 `getGeometryBuffer` / `getBuffer` 那种服务端 buffer 接口。

---

## buffer - 构造本地缓冲区

### 方法签名

```js
eMap.buffer(
  type,      // string   - 图形类型："POINT" | "POLYLINE" | "POLYGON"
  geometry,  // Object   - ArcGIS JSON 几何对象
  radius,    // number   - 缓冲半径
  callback   // Function - 回调函数，建议必传
);
```

### callback 回调参数

```js
callback('bufferCallback', [geom]);
// geom: Object - 缓冲后的面几何（polygon）
```

### 返回值

- 地图引擎侧同步注册版本会直接 `return geom`
- 统一调用时也可以直接通过 `callback` 取结果
- 返回结果是缓冲后的 **面几何**

### 适用场景

- 已经拿到点 / 线 / 面几何，想在前端本地直接构造缓冲区
- 不想走后台 `/home/gis/geometry/buffer.htm` 服务接口
- 后续还要继续做前端相交判断、范围过滤或绘制回显

### 完整示例

```js
const type = 'POINT';
const geometry = {
  type: 'point',
  x: 499794.37960761,
  y: 309576.9129325762,
  spatialReference: { wkid: 2384 },
};
const radius = 20;

eMap.buffer(type, geometry, radius, (eventName, result) => {
  const polygon = result?.[0];
  console.log(eventName); // bufferCallback
  console.log(polygon);   // 缓冲后的 polygon 几何
});
```

### 注意事项

- `type` 要与传入的 `geometry` 实际类型一致
- 底层实现会根据 `egovagis.sysConfig.spatialType` 选择不同计算方式：
  - `spatialType == 1`：走 `bufferJsts(...)`
  - 其他情况：走 Turf `buffer(..., { units: 'meters' })`
- 该接口文档只覆盖当前项目暴露的 `buffer` 封装；不要和后台 `getGeometryBuffer` / `getBuffer` 混写
- 这里的 `radius` 就按当前地图坐标系走本地计算，不存在后台 buffer 接口里那种 `autoTransRadius` 参数

---

## intersectGeometry - 计算图形相交结果

### 方法签名

```js
eMap.intersectGeometry(
  polygon1,   // Object | string - 第一个几何，当前项目示例常直接传 ArcGIS JSON 字符串
  polygon2,   // Object | string - 第二个几何，当前项目示例常直接传 ArcGIS JSON 字符串
  callback    // Function        - 回调函数【可选】
);
```

### callback 回调参数

```js
callback('intersectGeometryCallback', [geometry]);
// geometry: Object | null - 相交结果几何；不相交时为 null
```

### 返回值

- 同步注册版本会直接返回相交结果几何或 `null`
- 传入 `callback` 时，也会额外回调一次 `intersectGeometryCallback`

### 当前支持的图形组合

1. **面 + 面**
   - 底层走 `turf.intersect(...)`
   - 有交集时返回交集面几何

2. **线 / 面 + 线 / 面**
   - 当两个图形类型都属于 `POLYLINE` / `POLYGON` 时，底层走 `turf.lineIntersect(...)`
   - 当前实现取第一个相交结果点并返回

3. **点 + 面**
   - 底层走 `turf.booleanPointInPolygon(...)`
   - 点在面内时返回该点几何，否则返回 `null`

4. **点 + 线**
   - 底层走 `turf.booleanPointOnLine(...)`
   - 点在线上时返回该点几何，否则返回 `null`

### 完整示例

```js
const polyline1 = '{"type":"polyline","paths":[[[12726805.2780235,3552333.5003175],[12779925.2780235,3552077.5003175],[12775701.2780235,3560909.5003175]]],"_path":0,"spatialReference":{"wkid":3857}}';
const polyline2 = '{"type":"polyline","paths":[[[12733397.2780235,3581389.5003175],[12731605.2780235,3529677.5003175],[12767445.2780235,3529677.5003175],[12759253.2780235,3591373.5003175]]],"_path":0,"spatialReference":{"wkid":3857}}';

eMap.intersectGeometry(polyline1, polyline2, (eventName, result) => {
  const geometry = result?.[0] ?? null;
  console.log(eventName); // intersectGeometryCallback
  console.log(geometry);  // 相交点 geometry；无交集时为 null
});
```

### 注意事项

- 该接口返回的是“相交结果几何”，不是布尔值
- 当前实现对 `POLYLINE` / `POLYGON` 混合场景使用 `lineIntersect(...)`，回答时要按当前项目真实行为说明，不要擅自扩展成完整拓扑分析
- 如果没有交集，返回 `null`
- 若用户只是想判断“是否相交”，可以补充说明底层还有 `crossGeometry(...)` / `booleanIntersects(...)` 逻辑；但当前统一对外暴露、适合直接举例说明的接口是 `intersectGeometry`
