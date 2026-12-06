# 管网连通与爆管追踪 API

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）；文档《管线连通分析接口》《管线爆管追踪接口》，即第4、5项，2026-09-28读取，修订号未知。

本文仅为静态接口核验，不构成实际应急处置、停供、关阀或现场操作指令。未联网调用接口、未验证管网数据和拓扑、未执行或复制整段建库SQL。

## 共同前提与返回

- layerId指玄藏物理图层号，服务先按phy_layer_id取VectorLayer.tbName。表名必须已配置且通过标识符校验；不要在请求中传数据库表名。
- 本地管网需有效gid、source、target、cost、reverse_cost、geom。source/target是拓扑节点编号；startNum/endNum/selectPoint不能填经纬度、线gid或业务管点编码。
- 确认PostGIS、pgRouting版本、拓扑生成与更新状态、权重字段语义；有字段不等于拓扑正确。不要按文档旧SQL对生产库自动建扩展、加列或替换函数。
- 方法类型为OperateResult<List<DijkstraFeature>>。DijkstraFeature顶层含attributes和paths，paths为多路径坐标数组；不是GeoJSON Feature，也不是geometry.paths包络。
- 本地连通结果额外写attributes.id=gid；爆管结果没有这一步。outFields为逗号分隔字符串，不是数组；指定字段按原名从查询行复制。不指定时连通仍有id，爆管attributes可能为空。
- 返回坐标来自表geom，转换为XY，未按客户端WKID自动投影。

证据：

- 共同DTO：`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/NetWorkAnalysisQueryInfo.java:12-48`。
- 返回对象：`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/DijkstraFeature.java:7-32`。
- 表解析与校验：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:166-176`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:1225-1230`。
- XY paths：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:290-305`。

## 4 getconnected

POST `/unity/gis/networkanalysis/getconnected`，JSON对象。

| 参数 | 契约 |
| --- | --- |
| layerId | Integer，物理图层号，调用必须提供 |
| startNum | Integer，起始拓扑节点号，调用必须提供 |
| endNum | Integer，结束拓扑节点号，调用必须提供 |
| outFields | 可选String，逗号分隔字段名 |
| direction | Boolean，默认false；true为有向，false为无向意图，实际还受路由分支与版本影响 |

Controller没有给此DTO加@Valid，不应把DTO的@NotNull当作已保证的入口校验；调用方必须准备有效图层与节点。

实现优先尝试已就绪的内存路由图；未就绪或失败时回退pgRouting。查回的边记录缺失或几何不可用时触发图重建并回退。此行为只陈述源码，不据此保证任何部署的路由图已加载或保持最新。

pgRouting 2.0分支SQL固定传false,true，未使用direction；较新分支传direction。故不能声称direction=true对所有部署版本均相同。查询结果为所选路由的边要素，不是所有可达边集合。

证据：

- Controller：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/controller/NetWorkAnalysisController.java:40-57`。
- Service与错误、结果设置：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:126-159`。
- 内存/PG回退及补id：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:179-282`。
- Mapper：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/NetWorkAnalysisMapper.xml:25-102`。

## 5 getpipesnetworkburst

POST `/unity/gis/networkanalysis/getpipesnetworkburst`，JSON对象。

| 参数 | 契约 |
| --- | --- |
| layerId | Integer，物理图层号 |
| selectPoint | Integer，起始拓扑节点号，不是点XY或线gid |
| dir | Integer，需明确提供；本库函数定义支持0/1/2，见下表 |
| outFields | 可选String，逗号分隔字段名；需要线gid时显式加入对应字段 |

| dir | 本库函数的准确语义 |
| --- | --- |
| 0 | source到target正向遍历，筛cost > 0 |
| 1 | target到source反向遍历，仍筛cost > 0，不是按reverse_cost筛选 |
| 2 | source到target正向遍历，不筛cost；不是双向遍历 |

Mapper调用自定义pipesnetworkburst_analysis(dir,tableName,selectPoint)，取得gid集合再读取geom与属性。此函数不等同于标准pgRouting内置函数，必须确认目标库已部署正确版本。

本库changelog定义使用pgr_drivingDistance并按gid聚合；前置检查缺少pgRouting时onFail=CONTINUE，不能从“仓库有函数定义”推断“目标库必有该函数”。原文旧循环函数不能替代当前版本证据。

证据：

- Controller：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/controller/NetWorkAnalysisController.java:66-69`。
- Service与不补id：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:313-372`。
- Mapper：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/NetWorkAnalysisMapper.xml:104-112`。
- 函数部署前置及版本：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/business-common-changelog/business-common-changelog.xml:71-150`，changeSet为gis-20260717-1731；dir分支位于105-127行。

## CIM分支

两个接口都先解析并校验本地tbName，再检查CIM图层；CIM并不会跳过本地表名配置要求。CIM转发把layerId换为图层detail中的dataId，并使用服务配置附加下游鉴权，不应由调用方随意传dataId替代玄藏物理号。

证据：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:129-139`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:317-328`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:1310-1374`。

待核验：目标库函数与扩展版本、路由图就绪与更新、cost/reverse_cost含义、拓扑节点编号、CIM下游契约、实际框架响应与数据质量。任何API返回都不能自动转为现场处置结论。
