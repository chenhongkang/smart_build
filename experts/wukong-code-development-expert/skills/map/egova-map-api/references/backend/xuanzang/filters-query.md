# 过滤与要素查询

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）。原文章节：《条件传参规则说明》及第1、2、15项；2026-09-28读取，文档修订号未知。公共鉴权、返回包络见 [请求约定](request-auth.md)。

范围内线要素、裁剪几何和逐要素长度查询见 [getintersectlength](intersect-length.md)。该补充接口的 filter 具体结构未在来源中给出，以下公共过滤结构不自动适用于该接口。

## 公共过滤结构

whereStr/filter 使用 `JSON.stringify(groups)`，不是 SQL/CQL 文本，更不是 SQL JOIN。外层 groups 是数组；每组有 filter 条件数组。每个条件至少提供 fieldName、fieldValue、filterType。

| 字段 | 契约 |
| --- | --- |
| filterType | 数字枚举：0 等于、1 LIKE、2 大于、3 小于、4 大于等于、5 小于等于、6/7 引号式大小比较、8 不等于 |
| leftJoinType | 0 无前置连接、1 AND、2 OR；同时适用于组之间和组内条件之间 |
| fieldName | 已登记的允许字段；不要传任意 SQL、别名表达式或未登记字段 |
| fieldValue | 业务过滤值，示例采用字符串占位变量；使用公共转换的 PG/GeoServer 分支中，filterType=1 自动在值两端添加百分号，通常只传搜索文本，不承诺通过客户端通配符实现纯前缀或后缀匹配 |

首分组与每组首条件显式写 leftJoinType=0；后续组与后续条件显式写 1 或 2。源码兼容首项省略为0，但后续省略或为0会被 PG 校验拒绝。原文复杂示例首组为2，不能照抄。6/7及日期等特殊值转换不应推导为所有适配器相同；没有明确需要时优先常规比较，避免手工插引号。

证据：

- `backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/constant/sqlconstant/CompareEnum.java:11-23`。
- LIKE 两端通配符拼接：`backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/constant/sqlconstant/CompareFunction.java:19-20`；其他适配器仍需分别确认。
- `backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/utils/FilterSqlConvertUtil.java:39-97`。
- `backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/utils/check/PgFilterCqlValidator.java:168-236`；PG限制包括32768字符、50组、200条件，见该文件 `:28-32`。
- PG 完整结构与值校验、GeoServer 字段引用校验并不相同：`backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/utils/check/PgFilterCqlValidator.java:62-133`。

## 几何类型不能互换

| 所属 DTO | 属性 | HTTP JSON 中的值 |
| --- | --- | --- |
| GeometryQueryModel | geometryObj | 几何 JSON 对象，不再 stringify |
| ClusterQueryInfo | geometry | 几何 JSON 字符串，先 stringify |
| PgQueryInfo | geometry | 字符串；这里只用于区分类型，不新增其余空间接口 |
| QueryFeatureModel | geom | 字符串，允许可解析的 ArcGIS JSON/GeoJSON |

输入 WKID 与图层实际坐标系应明确一致，不能假定“所有 XY 都是经纬度”或“填 wkid 就会自动重投影”。GeometryQueryModel 的 geometry 是 JTS 处理属性，HTTP 最小示例使用 geometryObj，不尝试序列化 Java Geometry。

DTO证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/bean/GeometryQueryModel.java:43-66`；`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/ClusterQueryInfo.java:30-53`；`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/PgQueryInfo.java:16-30`；`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/QueryFeatureModel.java:45-53`。

## 1 execquerytask

文档章节：1.要素查询接口。

入口：POST `/unity/gis/event/execquerytask`，JSON 对象 GeometryQueryModel。

| 参数 | 类型、默认值和使用条件 |
| --- | --- |
| phyLayerId | Integer，实际必需；物理图层号优先，未命中才尝试用途号 |
| sceneUid | String，用途号回退时需提供；不是强制改为用途查询 |
| keyField / keyFieldValues | String / String数组；精确或模糊关键字段查询配合 compareType，默认0；跨适配器不承诺完全一致 |
| whereStr | String，JSON.stringify(groups)，不直接传数组或 SQL |
| geometryObj / wkid | Object / Integer，空间过滤时明确提供有效几何与坐标系 |
| geometryField | String，默认 geom；PG Mapper 仍固定 geom，不能承诺此字段对所有分支生效 |
| outFields | String数组，建议显式列出允许输出的字段；空数组不总是“所有字段” |
| outGeometryEnable / outGeoJsonEnable | boolean，分别默认 true / false |
| pageEnable / currentPage / pageSize | boolean/Integer/Integer，默认 false/1/10；pageSize 注解上限2000，建议请求值为1至2000 |
| sortBy | String，使用已选字段与受控系统字段，避免把任意表达式作为排序 |
| pgEnable | boolean，默认false；true且非CIM才PG直查，需本地表配置 |
| queryType / wfsVersion | 默认 GET / 1.1.0；queryType是下游适配器选项，不改变入口POST，不能承诺各适配器都会读取 |
| bufferRadius | double，默认0；这是对返回几何的缓冲，不是自动生成输入点查询半径 |

返回方法类型为 OperateResult<List<JSONObject>>。普通结果是要素对象数组；outGeoJsonEnable=true 将每项转换为 GeoJSON Feature，仍是数组，不是 FeatureCollection。totalCount 的语义依适配器及分页决定，PG不分页时为本次返回数量。

限制：

- outFields为空且outGeometryEnable=false时，服务改用图层已选字段；未配置则报错。PG几何开启时空输出字段也不代表查询全部属性。
- PG、GeoServer不分页仍有10000条上限，currentPage仍参与偏移；不要把 pageEnable=false 当全量导出。
- ArcGIS、GeoServer/通图/CIM、SuperMap有不同适配分支。ArcGIS当前读取非空whereStr后未正常赋给下游where变量；不得宣称这个过滤已生效。
- 只传 currentPage/pageSize 不会启用分页，需 pageEnable=true。
- 不混入旧接口拼写或其他DTO属性；GeometryQueryModel未知字段有严格拒绝机制，具体配置与序列化链需结合部署。

源码证据：

- Controller：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/GeometryController.java:29-49`。
- DTO：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/bean/GeometryQueryModel.java:28-149`。
- 标识解析、默认字段、返回：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:192-246`。
- PG过滤与分页：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:249-334`；Mapper：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/PGMapper.xml:440-506`。
- 几何解析与适配、Feature数组：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:411-458`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:550-592`。
- GeoServer上限：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/util/GeoServerOperation.java:292-319`。
- ArcGIS缺口：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/util/ArcGISOperation.java:61-103`；下游queryType使用：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/util/SuperMapOperation.java:69-98`。
- 未知字段：`backend/modules/egova-gis-xuanzang-service/src/main/java/com/egova/config/GeometryQueryUnknownPropertyHandler.java:59-95`。

## 2 getclusters

文档章节：getclusters接口。

入口：POST `/unity/api/gis/geodata/v1/getclusters`，JSON List<ClusterQueryInfo>。顶层必须是非空数组，不是单对象，也不是 `{queryInfos: ...}`。

| 数组元素字段 | 契约 |
| --- | --- |
| layerId | Integer，真实物理图层号；DTO默认0不代表0有效 |
| type | 聚合枚举，文档列 Avg/Sum/Count/Max/Min，区分大小写；DTO默认Max，建议显式填写 |
| column | String，非Count须为图层源字段；Count服务会改为固定计数表达式，不需客户端拼 SQL |
| groupBy | String，可选，多个已登记字段逗号分隔 |
| filter | String，JSON.stringify(groups) |
| functionName / geometry / wkid | 可选空间过滤；functionName与geometry均非空才启用。geometry为字符串，wkid默认0，空间查询应填正确SRID |
| sorts | 外部Sorting数组，可选；未核对外部序列化结构，最小示例不提供，不编造字段 |

本地空间函数白名单包括 st_contains/st_intersects/st_within 及内部前缀形式；方向为函数(表geom,输入geom)，不是反过来。方法返回 Map<String,Object>，本地键为物理图层号字符串，值为聚合记录列表，聚合值别名为value；CIM分支转发并合并，不能臆造统一完整外层。

重复layerId有Map覆盖/首项保留差异，应每个物理图层只提交一个配置。无分页字段；接口是分组聚合，不是客户端点聚类算法。

源码证据：

- Controller：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/api/contaoller/GeoSourceApiController.java:25-42`。
- DTO：`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/ClusterQueryInfo.java:8-53`。
- Service聚合/字段与空间过滤：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/GeoSourceServiceImpl.java:83-189`；批量及Count校验：同文件 `:562-623`。
- Mapper：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/BusinessCommonGeometryMapper.xml:20-33`。

## 15 queryfeatures

文档章节：queryfeatures接口。

入口：POST `/unity/gis/datasource/queryfeatures`，JSON QueryFeatureModel。

| 参数 | 契约 |
| --- | --- |
| layerIds | Integer数组，非null，长度1至10；不是“图层号数值必须1至10” |
| cellCode / commCode / streetCode / distCode | String，可选；需预处理对应 _cellcode/_commcode/_streetcode/_distcode 字段。传多个时是AND，不是择一或OR |
| partKeyField | String，字段名，默认gid，不是字段值；必须在每个实际查询图层的源字段中 |
| geom | 可选String，ArcGIS JSON或GeoJSON几何字符串，服务转WKT；不是geometryObj |
| wkid | Integer，默认0，空间过滤时使用与数据相符的SRID；Mapper不自动转换坐标 |

没有 whereStr、outFields、currentPage、pageSize、pageEnable。需要属性过滤分页时考虑第1项，不能往本DTO拼不存在的字段。

此实现直查已登记tbName的PG表，按layerTypeId=21/22/23处理点线面，其他类型被忽略，不保证任意远程适配器可用。每个图层SQL固定 limit 2000，无翻页参数，不能认定返回全量。

返回ResultInfo业务键points、lines、polygons。点项含x/y及attributes，线面项含geometry字符串和attributes；不是统一GeoJSON FeatureCollection，也不是完整属性查询。

源码证据：

- Controller：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/controller/DataSourceQueryController.java:17-33`。
- DTO：`backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/QueryFeatureModel.java:11-53`。
- Service：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/DataSourceQueryServiceImpl.java:48-149`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/DataSourceQueryServiceImpl.java:163-180`。
- Mapper：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/QueryFeatureMapper.xml:6-128`，三个limit分别在41、83、124行。
