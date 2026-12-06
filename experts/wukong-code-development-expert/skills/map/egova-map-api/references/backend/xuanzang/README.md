# 玄藏后端 HTTP API：17 项业务调用参考及补充接口

## 范围与证据基线

覆盖钉钉《【玄藏】业务侧后端接口调用说明》的原有 17 个接口章节及其必要公共约定，以及下方单独标注证据来源的补充接口，不扩展为全后台手册，不属于晶石前端 SDK。

- 文档来源：https://alidocs.dingtalk.com/i/nodes/amweZ92PV6vZaGX4TrXdaORvVxEKBD6p
- 文档读取日期：2026-09-28。读取结果提供标题、nodeId 和正文，未提供修订版本号；因此文档版本记为“该日读取内容，修订号未知”，不等同于源码提交日期。
- 源码仓库：egovaxz_ai；核验 HEAD：`5f563e95b141a34445b5b4883ab44332da96cb46`，提交日期 2026-09-23。
- 文内源码引用均相对 egovaxz_ai，格式为 `相对文件路径:起始行-结束行`，行号仅适用于上述 HEAD。后端 tracked 文件核验时无改动；前端引用文件仅作消费方式的只读佐证。
- 下表编号按文档接口章节出现顺序编排，不代表原文所有标题带有数字。文档另有《条件传参规则说明》前言。
- 冲突时按此版本 Controller、DTO、Service、Mapper 描述实际实现，同时保留文档差异。未启动项目、未运行仓库测试、未调用业务 HTTP/数据库、未验证线上部署。

## 阅读顺序

1. 先读 [请求、鉴权与返回边界](request-auth.md)。
2. 按下表读取能力资料，确认标识符、坐标系、绑定方式及业务配置。
3. 从 [调用示例](invocation-examples.md) 选择单个模板，填入经授权的变量；不要批量执行全部示例。
4. 对照 [文档与源码差异、待核验](doc-code-differences.md)。

## 17 项覆盖矩阵

所有路径均相对于包含部署 context path 的 BASE_URL，不再重复添加 `/xuanzang-api`。返回列是源码方法返回类型或业务内容，不是承诺的完整 HTTP 包络。

| 序号 | 原文章节 | 方法与入口 | 请求绑定 | 返回业务内容 | 资料 |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.要素查询接口 | POST `/unity/gis/event/execquerytask` | JSON GeometryQueryModel | OperateResult，结果要素数组 | [过滤与查询](filters-query.md#1-execquerytask) |
| 2 | getclusters接口 | POST `/unity/api/gis/geodata/v1/getclusters` | JSON List，顶层数组 | 按物理图层号键控的 Map | [过滤与查询](filters-query.md#2-getclusters) |
| 3 | get-layer-tree-by-scene 专题图层查询接口 | POST `/unity/api/gis/theme/v1/get-layer-tree-by-scene` | RequestParam sceneUid，非 JSON | 专题图层树列表 | [场景图层](scene-layer.md#3-get-layer-tree-by-scene) |
| 4 | 管线连通分析接口 | POST `/unity/gis/networkanalysis/getconnected` | JSON NetWorkAnalysisQueryInfo | OperateResult，DijkstraFeature 列表 | [管网](network-analysis.md#4-getconnected) |
| 5 | 管线爆管追踪接口 | POST `/unity/gis/networkanalysis/getpipesnetworkburst` | JSON NetWorkAnalysisQueryInfo | OperateResult，DijkstraFeature 列表 | [管网](network-analysis.md#5-getpipesnetworkburst) |
| 6 | getwmsimageurl接口 | `/unity/gis/map/getwmsimageurl`，RequestMapping 未限制 method | RequestParam，示例选 POST form | data:image/png;base64 字符串 | [地图与 POI](map-poi.md#6-getwmsimageurl) |
| 7 | getpackagesysconfigbysceneuid接口 | GET `/unity/gis/resource-manager/getpackagesysconfigbysceneuid` | query sceneUid | 配置 Map | [场景图层](scene-layer.md#7-getpackagesysconfigbysceneuid) |
| 8 | getalllayerusagelist接口 | GET `/unity/gis/resource-manager/getalllayerusagelist` | query packUid 或 sceneUid | LayerUsageDetail 列表 | [场景图层](scene-layer.md#8-getalllayerusagelist) |
| 9 | getkeyfieldbyxy接口 | GET `/unity/gis/map/getkeyfieldbyxy`，另有 free 版 | query sceneUid/indexname/coordX/coordY/returnMultiValue | ResultInfo 业务键 CellName，字符串 | [地图与 POI](map-poi.md#9-getkeyfieldbyxy) |
| 10 | querywithregionbyxy接口 | POST `/unity/gis/resource-manager/poi/querywithregionbyxy` | JSON PoiQueryModel | OperateResult，GeoAddress 列表 | [地图与 POI](map-poi.md#10-querywithregionbyxy) |
| 11 | getsubregionbycode 接口 | GET `/unity/gis/region/getsubregionbycode`，另有 free 版 | query sceneUid/regionCode/regionType | Region 列表 | [区划统计](region-stat.md#11-getsubregionbycode) |
| 12 | querypartregionstat 接口 | POST `/unity/gis/stat/querypartregionstat` | JSON PartStatCondition | 分类统计树列表 | [区划统计](region-stat.md#12-querypartregionstat) |
| 13 | getthemelistbyscene接口 | GET `/unity/gis/resource-manager/getthemelistbyscene` | query sceneUid | Theme 列表 | [场景图层](scene-layer.md#13-getthemelistbyscene) |
| 14 | queryvectorlayersbyscene接口 | GET `/unity/gis/resource-manager/queryvectorlayersbyscene` | query sceneUid/returnWithGroup | ResultInfo 业务键 data，列表或分组 Map | [场景图层](scene-layer.md#14-queryvectorlayersbyscene) |
| 15 | queryfeatures接口 | POST `/unity/gis/datasource/queryfeatures` | JSON QueryFeatureModel | ResultInfo 业务键 points/lines/polygons | [过滤与查询](filters-query.md#15-queryfeatures) |
| 16 | getseniorregionbykeywords 接口 | GET `/unity/gis/region/getseniorregionbykeywords` | query sceneUid/regionName/regionCode/regionType | RegionVO 列表，含 seniorRegions | [区划统计](region-stat.md#16-getseniorregionbykeywords) |
| 17 | getsubregionstat 接口 | POST `/unity/gis/stat/getsubregionstat` | JSON RegionStatCondition | RegionPartStatInfo 列表 | [区划统计](region-stat.md#17-getsubregionstat) |

## 标识符不要混用

- sceneUid 是场景字符串 UID；sceneId 是场景整数主键；packUid/packId 分别是资源包字符串 UID/整数主键。
- phyLayerId、聚合及管网的 layerId、queryfeatures 的 layerIds 指物理图层号；不要填矢量图层记录主键、服务内部图层号或专题树节点号。
- execquerytask 只有物理号未命中时才按 sceneUid 解析用途号；物理号与用途号冲突时物理号优先。
- 管网 startNum/endNum/selectPoint 是 source/target 拓扑节点号，不是 XY、管线 gid 或业务管点编码。
- indexname 是本地索引名前缀，不是物理图层号；regionCode 是字符串编码，应保留前导零。

上述标识符来源及逐项 Controller/DTO/Service/Mapper 证据在对应资料中；不从原文样例复制部署地址、令牌、业务数据或临时签名图片链接。

## 补充接口（独立证据基线）

2026-10-15 根据用户提供的 getintersectlength.md 收录；来源未提供源码提交号，本次未独立核验源码或联调，不套用原有 17 项的 HEAD。

| 接口 | 方法与入口 | 请求绑定 | 返回业务内容 | 资料 |
| --- | --- | --- | --- | --- |
| getintersectlength | POST `/unity/api/gis/geodata/v1/getintersectlength` | JSON PgQueryInfo；geometry 为 JSON 字符串 | 按物理图层 ID 分组的要素数组，含 attributes.clip_length 和裁剪几何 | [范围内线要素与长度](intersect-length.md) |

每层最多 2000 条，无分页和总长度汇总；不执行坐标转换，长度单位不可统一认定为米。完整参数、异常、计算规则及相关接口边界见专页。
