# `mapv26` 标准接口：AnalysisApiMethods

## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

## 来源

- `frontend/engine/mapv26/src/facades/standard/modules/analysis-api.ts`
- `frontend/engine/mapv26/src/types.ts`

## 模块用途

本模块用于处理“先有几何，再做计算”的场景，核心职责是把点、线、面等输入几何转换成分析结果。

适用问题包括：

- 需要生成缓冲区
- 需要判断点是否落在面内
- 需要把几何转换成 WKT
- 需要计算两个几何是否相交、交出来的结果是什么

如果你的目标是“算结果”，而不是“把结果画到地图上”，优先看这一组接口。

## 方法总览

| 方法 | 签名 | 返回值 |
| --- | --- | --- |
| `buffer` | `buffer(type, geometry, radius, callback?)` | `Promise<BufferGeometryResult>` |
| `pointInPolygon` | `pointInPolygon(options)` | `boolean` |
| `geometryToWKT` | `geometryToWKT(geometry)` | `string` |
| `intersectGeometry` | `intersectGeometry(polygon1, polygon2, callback?)` | `Promise<IntersectGeometryResult>` |

## `buffer`

用途：对点、线、面生成指定半径的缓冲区，常用于“影响范围”“服务半径”“周边范围”这类分析场景。

### `buffer` 完整示例

```ts
await emap.buffer(
  'POLYLINE',
  {
    type: 'polyline',
    paths: [
      [112.9, 28.2],
      [112.95, 28.21],
    ],
  },
  100,
  (eventName, args) => {
    console.log(eventName, args[0]);
  },
);
```

### `buffer` 参数含义

- `type`：缓冲对象类型，来自 `BufferGeometryType`，可选值 `POINT` / `POLYLINE` / `POLYGON`
- `geometry`：待缓冲的几何对象，结构来自 `BufferGeometryInput`
- `radius`：缓冲半径，单位与当前地图坐标系一致
- `callback`：可选回调，接收 `bufferCallback` 和缓冲结果

## `pointInPolygon`

用途：判断某个点是否落在指定面内，常用于“点归属哪个区域”“点击位置是否在红线范围内”这类判断。

### `pointInPolygon` 完整示例

```ts
const inside = emap.pointInPolygon({
  point: { x: 112.9, y: 28.2 },
  polygon: {
    rings: [
      [
        [112.8, 28.1],
        [113.0, 28.1],
        [113.0, 28.3],
        [112.8, 28.3],
        [112.8, 28.1],
      ],
    ],
  },
  callback: (eventName, args) => {
    console.log(eventName, args[0]);
  },
});
```

### `pointInPolygon` 参数含义

- `options.point`：待判断点，可传对象或 `[x, y]`
- `options.polygon`：多边形，可传 `rings` 结构或等价坐标结构
- `options.callback`：可选回调，接收布尔判断结果

## `geometryToWKT`

用途：把当前几何对象转成 WKT 字符串，适合对接后端接口、存库、日志记录或与其他 GIS 工具交换几何文本。

### `geometryToWKT` 完整示例

```ts
const wkt = emap.geometryToWKT({
  type: 'polygon',
  rings: [
    [
      [112.8, 28.1],
      [113.0, 28.1],
      [113.0, 28.3],
      [112.8, 28.3],
      [112.8, 28.1],
    ],
  ],
});
```

### `geometryToWKT` 参数含义

- `geometry`：待转换几何，可传点、线、面或带 `coordinates` / `paths` / `rings` 的等价结构

## `intersectGeometry`

用途：计算两个几何的相交结果，适合做“线和面是否相交”“两个区域重叠部分是什么”这类空间关系分析。

### `intersectGeometry` 完整示例

```ts
await emap.intersectGeometry(
  {
    type: 'polygon',
    rings: [
      [
        [112.8, 28.1],
        [113.0, 28.1],
        [113.0, 28.3],
        [112.8, 28.3],
        [112.8, 28.1],
      ],
    ],
  },
  {
    type: 'polygon',
    rings: [
      [
        [112.9, 28.15],
        [113.1, 28.15],
        [113.1, 28.35],
        [112.9, 28.35],
        [112.9, 28.15],
      ],
    ],
  },
  (eventName, args) => {
    console.log(eventName, args[0]);
  },
);
```

### `intersectGeometry` 参数含义

- `polygon1` / `polygon2`：两份待求交几何，结构来源于 `IntersectGeometryInput`
- `callback`：可选回调，接收相交结果

## 查询补充

- 复杂几何结构定义：看 `frontend/engine/mapv26/src/types.ts`
- 运行行为：看 `frontend/engine/mapv26/src/capabilities/buffer/` 与 `intersect-geometry/`
