# 二维地图 references 索引

## 适用范围

本目录用于承接项目内二维地图接口查询资料，覆盖：

- 地图引擎（GIS / eUrbanGIS / eMap）
- 玄藏地图（egovamapv22）
- `mapv26` 标准接口查询入口
- `mapv22` 和玄藏旧接口的 PC / mobile 差异提示
- 通用二维能力，如手绘、热力图、取点、轨迹

## 查询顺序

1. 先判断当前需求属于地图引擎还是玄藏地图
2. 如果是地图引擎，再判断是不是 `mapv26` 标准接口查询问题
3. 如果是标准接口查询，优先进入 `engine/mapv26/`
4. `mapv26` 标准接口不分 PC / mobile，统一使用 `engine/mapv26/` 下同一套接口文档
5. 如果不是标准接口查询，再按版本、端差异和能力名称查找对应 reference

## 子目录说明

### `engine/mapv22/`

`mapv22` 地图引擎二维能力入口，承接旧版散文件。

### `engine/mapv26/`

`mapv26` 标准接口总入口，只覆盖：

- `analysis-api.ts`
- `graphics-api.ts`
- `layer-api.ts`
- `ui-api.ts`
- `view-api.ts`

不覆盖：

- 任何仅为兼容旧调用方式存在的 compat 方法
- PC / mobile 两套差异接口；`mapv26` 标准接口在 PC 和移动端共用同一套调用方式

### `xuanzang/`

玄藏地图二维能力入口。

## 能力入口

地图引擎：

- 手绘：`engine/mapv22/draw.md`
- 热力图：`engine/mapv22/heatmap.md`
- 取点 / 逆地理：`engine/mapv22/pick-point.md`
- 轨迹：`engine/mapv22/trace.md`

玄藏地图：

- 手绘：`xuanzang/draw.md`
- 热力图：`xuanzang/heatmap.md`
- 取点 / 逆地理：`xuanzang/pick-point.md`
- 轨迹：`xuanzang/trace.md`

## `mapv26` 标准接口入口

如果当前问题是在查 `mapv26` 标准接口的方法签名、返回值、完整参数示例、参数含义或标准接口边界，直接进入：

- `engine/mapv26/README.md`
- 如果当前问题是“初始化为什么只显示一个底图组”或“怎么切换地形图 / 影像图”，优先查看 `engine/mapv26/layer-api.md` 中的 `switchGisMapType` 说明。
- 如果当前问题是“图标能不能传二进制数据”，优先查看 `engine/mapv26/layer-api.md` 中与图标相关的说明。
- 如果用户问 `mapv26` 的 PC 端 / 移动端差异，直接说明 `mapv26` 标准接口不分端，PC 和移动端共用同一套接口；不要改查 `engine/mapv22/` 的端差异文档。

## 注意

- 本目录是“查询路由层 + 归纳说明层”，不是最终接口契约。
