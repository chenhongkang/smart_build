# 文档、源码差异与待核验

## 版本与判定规则

- 文档：《【玄藏】业务侧后端接口调用说明》，2026-09-28通过只读命令获取17个接口章节和过滤前言。来源链接见 [README](README.md)。读取响应没有修订版本号，不据此编造版本或更新时间。
- 源码：egovaxz_ai，HEAD `5f563e95b141a34445b5b4883ab44332da96cb46`，提交日期2026-09-23；本轮只读静态核验Controller、DTO、Service、适用Mapper及函数changelog。
- 下表保留原文章节序号。请求方法、参数类型与实现限制按此HEAD记录，不代表已对线上版本回归通过。
- 每条源码路径相对egovaxz_ai。更完整的DTO、Service和Mapper链路见相应能力文档。

## 17项核对结论

| 序号/原文章节 | 差异或必须保留的调用约束 | 核心源码证据 |
| --- | --- | --- |
| 1 要素查询 | whereStr不是SQL；phyLayerId先物理号后用途回退；显式开启分页；空outFields不总是全字段；GeoJSON结果仍为Feature数组 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:192-334`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:550-573` |
| 2 getclusters | 顶层JSON数组；Controller返回Map而非原文所称ResultInfo；不编造外层；Count有特例 | `backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/api/contaoller/GeoSourceApiController.java:39-42`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/GeoSourceServiceImpl.java:581-623` |
| 3 专题图层树 | 原文未给完整path；由类与方法拼成/unity/api/gis/theme/v1/get-layer-tree-by-scene；POST RequestParam，不是JSON | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/api/controller/ThemeApiController.java:30-66` |
| 4 管线连通分析 | 节点号不是XY/gid；有内存路由与pgRouting回退，2.0分支未使用direction；结果为attributes+paths | `backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:179-282`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/NetWorkAnalysisMapper.xml:70-102` |
| 5 管线爆管追踪 | dir=2顺向不筛cost，不是双向；本地不补id；自定义函数是否部署须另核验 | `backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:350-372`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/business-common-changelog/business-common-changelog.xml:71-150` |
| 6 getwmsimageurl | 原文写POST；源码RequestMapping无method限制，RequestParam；返回数据URI非远程URL，使用首图层服务/WKID | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/MapServiceController.java:79-88`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:1146-1209` |
| 7 场景配置 | 原文POST，源码GET；场景底图配置缺失可报错 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/SysConfigController.java:88-93`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/SysConfigServiceImpl.java:252-270` |
| 8 用途列表 | 原文POST，源码GET；packUid优先；keyword/groupId不在缓存key内 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/LayerUsageController.java:107-122`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/LayerUsageServiceImpl.java:164-170` |
| 9 按坐标索引 | indexname是前缀；不做坐标转换，不能一律当经纬度；CellName是关键字段字符串，多值用逗号 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:434-480` |
| 10 逆向POI | 原文“图层关键字段”描述不准确；unity POST JSON，free GET query；返回GeoAddress并可附regionInfo | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/GeoAddressController.java:90-98`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeoAddressServiceImpl.java:251-318` |
| 11 下属区划 | 原文“无free”过时；已有free；regionType先加1再匹配，查直接下属而非任意后代 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionFreeController.java:93-98`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/RegionServiceImpl.java:250-263` |
| 12 分类统计树 | sceneId是Integer，不是UID；sceneId优先；themeId无图层时不加过滤；取已有统计数据 | `backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/condition/PartStatCondition.java:15-31`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/PartRegionStatImpl.java:51-85`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/PartRegionStatImpl.java:163-170` |
| 13 专题列表 | 原文POST，源码GET；按所属资源包取专题，不限于目录树组件绑定专题 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/ThemeController.java:50-54`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/ThemeServiceImpl.java:402-409` |
| 14 矢量图层列表 | 原文POST，源码GET；returnWithGroup默认false，true按服务名称分组，不是专题 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/VectorLayerController.java:65-69`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/VectorLayerServiceImpl.java:1236-1264` |
| 15 queryfeatures | layerIds长度1至10；partKeyField是字段名非值；无whereStr/分页；每层SQL限2000；原文JSON缺逗号不能照抄 | `backend/modules/egova-gis-xuanzang-geometry-api/src/main/java/com/egova/xuanzang/geometry/bean/QueryFeatureModel.java:11-53`、`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/resources/mapper/QueryFeatureMapper.xml:6-128` |
| 16 名称与上级区划 | 原文POST，源码GET；regionName为空返回空；regionType是>=且type>1，不是等值 | `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionController.java:75-81`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/RegionServiceImpl.java:273-287`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/regionMapper.xml:111-145` |
| 17 下属区划统计 | regionCode非null、sceneUid非空且<=64；layerIds默认空不过滤；subUniqueCode有映射疑点 | `backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/condition/RegionStatCondition.java:17-35`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/PartSatMapper.xml:6-42` |

## 跨接口差异

1. 过滤前言要求JSON字符串，第1项却写SQL样式；统一按JSON组结构生成。首分组和每组首条件leftJoinType应为0，后续为1/2。文档复杂示例首组2会被PG校验拒绝；leftJoinType不是SQL左连接。证据：`backend/modules/egova-gis-xuanzang-base/src/main/java/com/egova/xuanzang/utils/check/PgFilterCqlValidator.java:168-236`。
2. PG、GeoServer/通图、CIM、ArcGIS、SuperMap不是统一适配器；ArcGIS非空whereStr向下游传递有缺口，不承诺相同输入得到相同过滤。证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/util/ArcGISOperation.java:61-103`。
3. queryType=GET属于下游选项，不改变第1项POST入口。geometryObj对象与ClusterQueryInfo.geometry/PgQueryInfo.geometry/QueryFeatureModel.geom字符串不能互换，参见 [类型表](filters-query.md)。
4. 默认context path由CONTEXT_PATH覆盖；原文管网路径含/xuanzang-api，示例统一让BASE_URL包含实际前缀。证据：`backend/modules/egova-gis-xuanzang-service/src/main/resources/application.yml:1-4`。
5. X-Authorization: bearer <TOKEN>来自文档契约；标准OAuth链在依赖，不标记为全源码验证。linglong-proxy只作特殊实现说明，不作为默认。free可被URL_SECURITY_ENABLE=1禁用，不能匿名兜底。完整证据见 [鉴权](request-auth.md)。
6. 返回业务内容与框架HTTP包络分开记录，HTTP200可能业务失败，不生成含真实数据的返回示例。

## 待核验清单

| 项目 | 已确认 | 尚未确认，接入前需由授权人员核验 |
| --- | --- | --- |
| 文档版本 | 标题、17章节、读取日期 | 原文修订号与目标部署文档是否同步 |
| 框架/网关 | Controller映射与@Api标注、业务返回设置 | 标准OAuth实际解析、网关前缀、部署context path、完整成功/失败包络、业务状态字段位置 |
| 数据源 | 各适配器源码分支、字段校验与上限 | 实际服务类型、图层元数据、大小写、已选字段、CIM下游行为及凭据配置 |
| 几何 | 各DTO对象/字符串区别 | 数据SRID、XY轴序、索引/POI转换配置，不假定填WKID就投影 |
| 管网 | DTO、内存/PG回退、函数定义和dir语义 | 目标PostGIS/pgRouting版本、函数是否已部署、拓扑/权重/节点号、路由图新鲜度 |
| WMS | 首图层服务与WKID、返回PNG数据URI | 图层同源性、bbox/样式匹配、目标WMS可访问性 |
| 索引/POI | CellIndex读法、markMap配置链、GeoAddress类型 | 索引存在与更新、POI模板及逆向服务、区划附加数据完整性 |
| 缓存/统计 | 用途缓存key仅packId；统计来自已有记录 | 缓存是否影响过滤、统计更新周期与数据一致性、subUniqueCode映射疑点的实际表现 |

不通过调用业务HTTP、改配置、关鉴权、拉代码、编译或执行SQL来消除上述未知项。本次仅新增资料并做静态语法/引用检查；未改变主SKILL.md，因此主入口自动路由未新增。

## 本次静态检查记录

检查日期：2026-09-28。

- 新增9份Markdown；README矩阵编号1至17连续且无重复，示例含17个不同入口。
- JavaScript代码块通过node --check --input-type=module；代码经标准输入检查，未创建脚本文件、未执行函数、未触发fetch。
- 17项模板的GET/POST及query/JSON/form选择与核验契约一致，getclusters顶层数组与第3项form单独保留。
- 133处完整源码引用（108个不同引用）检查路径存在及行号范围有效；35处内部链接与锚点检查通过。此项是机械有效性检查，语义依据来自前述逐项源码阅读，不把行号有效等同于部署有效。
- 新资料扫描未发现星号、个人绝对路径、来源文档以外的HTTP地址或实际bearer令牌；没有复制原文返回业务数据及签名图片URL。
- 技能目录原有49个文件的组合SHA256前后相同；两个仓库原有tracked差异校验值未变；源码HEAD一致、backend tracked无改动。
- 无项目启动、编译、仓库测试、业务HTTP请求、数据库操作、提交或推送。以上不能替代实际环境对接验收。

## 2026-10-15 补充：getintersectlength

原有静态核验记录只适用于上述 17 项。新增接口依据用户提供的 getintersectlength.md 整理，未提供源码提交号，本次未独立核验源码、未进行运行环境联调。详见 [接口专页](intersect-length.md)。

- POST JSON 对象，geometry 为 GeoJSON / ArcGIS JSON 字符串，不能直接传对象或 WKT。filter 可省略，来源未列出具体表达式结构，不推定为其他接口过滤组。
- 每层固定 LIMIT 2000，无分页、固定排序或总长度汇总；图层可能被跳过，无键不等于有效图层无命中的空数组。
- 不执行坐标转换；长度单位及 geography 分支的实际测长行为须在目标环境验证，不能承诺返回米。
- getintersect / getintersectarea 仅作为来源提及的相关接口，不计作新增完整契约；不推定其几何解析规则相同。
- 目标部署鉴权、响应外层及错误码仍待确认。
