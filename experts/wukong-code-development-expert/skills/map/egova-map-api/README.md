# `egova-map-api` 项目内查询入口

## 目标

本目录用于替代当前仅存在于本地环境中的 `egova-map-api` skill，作为仓库内统一的地图接口查询入口。

适用场景：

- 想先判断某个需求属于二维还是三维
- 想先判断二维需求属于玄藏地图还是地图引擎
- 想确认某个能力该优先查看哪里的源码、示例或文档
- 想确认某个 `mapv26` 标准接口有哪些参数、怎么传、返回什么
- 想在仓库内全文搜索地图接口相关资料，而不是依赖本地个人环境

## 使用顺序

1. **先判断地图类型**：二维地图 / 三维地图
2. 如果是二维：再判断是玄藏地图（egovamapv22）还是地图引擎（GIS / eUrbanGIS / eMap）
3. 如果是二维引擎：再判断是“能力查询”还是“`mapv26` 标准接口查询”
4. 如果是二维：再判断端是 PC 还是 mobile
5. 如果是二维标准接口：进入 `references/2d/engine/mapv26-standard/`
6. 如果是二维能力：进入 `references/2d/engine/` 或 `references/2d/xuanzang/`
7. 如果是三维：优先按 `NMap` 真实资料来源查找，再参考 `references/3d/`

## 地图类型判断规则

### 进入二维分支的常见信号

- 用户明确提到：二维、2D
- 用户明确提到：玄藏、egovamapv22、GIS、eUrbanGIS、eMap、mapv26
- 当前问题落在 `frontend/engine/mapv26/` 或二维业务场景中

### 进入三维分支的常见信号

- 用户明确提到：三维、3D、NMap
- 当前问题落在 `frontend/engine/globev25/`、`lib/NMap/`、`example/src/apiTest/` 中

## 二维分支说明

### 二维版本判断

#### 玄藏地图分支

适用于：

- 用户提到玄藏、egovamapv22、`layerHandle`、`map.trigger`
- 代码路径主要位于业务项目 `frontend/webs/*`

参考入口：

- `references/2d/xuanzang/`

#### 地图引擎分支

适用于：

- 用户提到 GIS、eUrbanGIS、eMap、mapv26
- 需要查看引擎 capability、标准接口、examples 等实现

参考入口：

- `references/2d/engine/`

#### `mapv26` 标准接口选择

当问题属于以下类型时，优先进入 `mapv26` 标准接口入口：

- “这个能力在 `mapv26` 标准接口中对应哪个方法？”
- “这个 `mapv26` 标准接口有哪些参数？”
- “有没有完整的参数示例和参数含义说明？”
- “这个方法是标准接口还是 compat 接口？”
- “初始化为什么只显示一个底图组？”
- “怎么在地形图 / 影像图 / 2.5维图之间切换？”

标准接口入口：

- `references/2d/engine/mapv26-standard/`

标准接口范围仅限：

- `analysis-api.ts`
- `graphics-api.ts`
- `layer-api.ts`
- `ui-api.ts`
- `view-api.ts`

不包含：

- `frontend/engine/mapv26/src/facades/compat/OlMap.ts`

### 二维能力索引

| 能力 | 地图引擎 | 玄藏地图 | 入口 |
| --- | --- | --- | --- |
| 标准接口总览 | 支持 | 不支持 | `references/2d/engine/mapv26-standard/README.md` |
| 打点 | 支持 | 支持 | `references/2d/engine/marker.md` / `references/2d/xuanzang/marker.md` |
| 分级聚类点 | 支持（以实际端能力为准） | 不支持 | `references/2d/engine/level-cluster.md` |
| 画线 | 支持 | 支持 | `references/2d/engine/polyline.md` / `references/2d/xuanzang/polyline.md` |
| 画面 | 支持 | 支持 | `references/2d/engine/polygon.md` / `references/2d/xuanzang/polygon.md` |
| 图层查询 | 支持 | 不支持 | `references/2d/engine/query-feature.md` |
| Turf 空间分析 | 支持 | 不支持 | `references/2d/engine/turf-analysis.md` |
| 按 ID 查询并绘制 | 支持 | 不支持 | `references/2d/engine/locate-by-ids.md` |
| 矢量瓦片 | 支持 | 不支持 | `references/2d/engine/vt-layer.md` |
| WMS 图层 | 支持 | 不支持 | `references/2d/engine/wms-layer.md` |
| 轨迹 | 支持 | 支持 | `references/2d/trace.md` |
| 视角控制 / 图层清除 | 支持 | 不支持 | `references/2d/engine/map-control.md` |
| 取点 / 逆地理 | 支持 | 支持 | `references/2d/pick-point.md` |
| 热力图 | 支持 | 支持 | `references/2d/heatmap.md` |
| 手绘 | 支持 | 支持 | `references/2d/draw.md` |
| InfoWindow | 支持 | 不支持 | `references/2d/engine/infowindow.md` |
| 玄藏专属组件 | 不支持 | 支持 | `references/2d/xuanzang/components.md` |

### 二维真实资料优先级

1. `frontend/engine/mapv26/src/facades/standard/modules/*.ts`
2. `frontend/engine/mapv26/src/types.ts`
3. `frontend/engine/mapv26/src/`
4. `frontend/engine/mapv26/examples/`
5. `frontend/webs/*`
6. `docs/api-doc/*`
7. `references/2d/*`

## 三维分支说明

### 三维真实资料优先级

1. `frontend/engine/globev25/lib/NMap/src/index.ts`
2. `frontend/engine/globev25/lib/NMap/interfaces/mapApi/*.ts`
3. `frontend/engine/globev25/example/src/apiTest/*`
4. `frontend/engine/globev25/skills/nmap-map-api-guide/references/*`
5. `references/3d/*`

### 三维资料入口

- 概览：`references/3d/nmap-map-api-overview.md`
- 公共类型：`references/3d/nmap-map-api-common-types.md`
- 参数树：`references/3d/nmap-map-api-reference.md`
- 示例索引：`references/3d/nmap-map-api-examples.md`
- SceneConfig / 相机：`references/3d/nmap-map-scene-config-camera.md`

## 搜索建议

在仓库内查地图接口时，建议按以下顺序搜索：

1. `docs/skills/egova-map-api`
2. `mapv26-standard`
3. 对应 `references/2d/*` 或 `references/3d/*`
4. 再跳到真实源码或示例路径

推荐关键词：

- `egova-map-api`
- `二维` / `三维`
- `mapv26`
- `mapv26-standard`
- `NMap`
- 能力名（如 `marker`、`polyline`、`viewshedAnalysis`、`trace`）

## 边界说明

- 本目录是查询入口与归纳说明层，不是最终接口契约。
- 如果本目录与仓库内真实源码、示例、现有 API 文档冲突，以真实代码为准。
- 本目录不依赖项目私有技能目录或本地个人环境。
