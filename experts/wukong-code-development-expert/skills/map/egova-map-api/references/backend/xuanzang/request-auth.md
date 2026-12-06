# 请求、鉴权与返回边界

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）；文档为 2026-09-28 读取的《【玄藏】业务侧后端接口调用说明》，修订号未知。文档来源与17章节编号见 [README](README.md)。

## URL 与绑定

- BASE_URL 由调用方提供，包含实际网关前缀及部署 context path，末尾斜线可去除；接口路径只追加 `/unity/...`。默认 context path 为 `/xuanzang-api`，环境变量 CONTEXT_PATH 可覆盖。原文管网路径带此前缀，不要重复拼接。
- 源码：`backend/modules/egova-gis-xuanzang-service/src/main/resources/application.yml:1-4`。
- `@RequestBody` 使用 JSON。getclusters 的 JSON 顶层是数组，其余本文 JSON 请求是对象。
- `@RequestParam` 使用 URL query 或 POST 表单 `application/x-www-form-urlencoded`；不是将对象一律 JSON.stringify。专题树是 POST form/query，WMS 示例选 POST form，其余明确 GET 的接口用 query。
- 参数名区分大小写：sceneUid、phyLayerId、indexname、coordX、coordY；原文个别 x/y、sceneId 描述不可替代 DTO 字段。

## 鉴权契约与边界

原文多章节明确要求请求头 `X-Authorization: bearer <TOKEN>`。调用示例用传入的 TOKEN 构造 headers，不收录原文实际 token，也不提供登录或绕过鉴权流程。

这是文档契约，不是本仓库已完整验证的标准 OAuth 解析链。标准 OAuth/安全框架依赖不在本次源码覆盖范围，不能从一个自定义提取器推断全链路行为。

本仓库另有 `linglong-proxy ` 前缀的自定义令牌提取分支：`backend/modules/egova-gis-xuanzang-service/src/main/java/com/egova/customtoken/CustomTokenExtractorProvider.java:13-38`。该分支读取 X-Authorization，仅识别自己的前缀；不是本文默认鉴权方式，不应替换文档的 bearer 契约。

## free 不是匿名兜底

`SecurityFilesFilter` 对以 `/free` 开头且不在例外列表中的路径，在 `URL_SECURITY_ENABLE=1` 时返回 403。本文涉及的 free 查询路径不在该例外列表。

证据：`backend/modules/egova-gis-xuanzang-service/src/main/java/com/egova/security/SecurityFilesFilter.java:42-52`、`backend/modules/egova-gis-xuanzang-service/src/main/java/com/egova/security/SecurityFilesFilter.java:93-103`。

- 不因 unity 返回鉴权错误而自动重试 free。
- 不通过字符串替换机械生成 free 调用；第10项 unity 为 POST JSON，free 为 GET query，契约不同。
- 第11项 free 已存在，原文“非鉴权接口：无”过时；存在路径不代表部署允许访问。

## 返回值：分清三层证据

| 层次 | 可确认内容 | 不应假定 |
| --- | --- | --- |
| OperateResult | 源码设置 result、totalCount、hasError、message；前端按这些字段消费 | 每个端点都一定套相同外层，所有字段必有值，totalCount 恒为全量记录数 |
| ResultInfo | 源码通过 addData 或 result 工厂写业务键，如 CellName、data、points/lines/polygons | 凭 addData 推造统一 data/result/results 嵌套层级 |
| `@Api` | Controller 使用外部框架注解 | 只看 Java 返回类型就认定 HTTP 裸数组、裸 Map 或裸字符串 |

OperateResult 证据：

- execquerytask 设置 result/totalCount：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeometryServiceImpl.java:232-246`。
- 管网设置 hasError/message，正常写 result/totalCount：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/NetWorkAnalysisServiceImpl.java:126-159`。
- 前端实际检查 hasError、读取 result 和 totalCount：`frontend/webs/edit-map/src/views/app/components/layer-tree/index.ts:753-795`；入口：`frontend/webs/edit-map/src/views/app/service.ts:22`。只读引用，不改动或运行前端。

ResultInfo 业务键证据：

- CellName：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:449-454`。
- data：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/VectorLayerServiceImpl.java:1252-1264`。
- points/lines/polygons：`backend/modules/egova-gis-xuanzang-geometry-rest/src/main/java/com/egova/xuanzang/geometry/service/impl/DataSourceQueryServiceImpl.java:98-149`。

框架类 `com.egova.model.OperateResult`、`com.egova.bean.ResultInfo`、`com.egova.web.annotation.Api` 由依赖提供。本文不复制真实返回数据，不编造完整包络。HTTP 200 仍可能是业务错误；应在对接时按实际框架契约检查业务状态。

[示例 helper](invocation-examples.md) 只处理传输、解析和保留完整响应，不自动返回 payload.result 或 payload.data。网络失败、HTTP 失败和业务失败应分别处理。
