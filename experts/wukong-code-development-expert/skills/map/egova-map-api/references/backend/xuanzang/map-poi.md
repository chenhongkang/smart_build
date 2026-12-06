# WMS图片、索引与逆向POI

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）；原文第6、9、10项，2026-09-28读取，修订号未知。公共鉴权、free限制与返回包络见 [请求约定](request-auth.md)。

## 6 getwmsimageurl

文档章节：getwmsimageurl接口。

路径 `/unity/gis/map/getwmsimageurl`。Controller为@RequestMapping，没有method限制；原文写POST。示例选POST form，与文档兼容；源码也允许GET query，但不能扩张为对网关所有方法的承诺。参数均为@RequestParam，不是JSON。

| 参数 | 类型及默认值 |
| --- | --- |
| bbox | String，默认空但业务要求非空；按WMS范围minX,minY,maxX,maxY提供 |
| width / height | int，默认256/256，均须大于0 |
| layerIds | String，默认空但业务要求非空；多个物理图层号逗号分隔，不是数组 |
| styles | String，默认空；非空时按图层顺序提供样式，建议一一对应 |
| transparent | boolean，默认true |

服务选第一个物理图层所属矢量服务的URL与WKID，把所有图层的serviceLayerId拼入这一个WMS请求。bbox应与该服务坐标系一致；接口没有独立wkid参数。不检查/整合跨服务WMS，不能保证混合服务图层有效。

返回业务值为 `data:image/png;base64,` 开头的PNG数据URI：服务实际获取图片字节后base64编码，非远程图片URL、下载地址或预签名链接。@Api可能包装字符串，不能直接假定fetch响应文本就能当img.src；先按实际框架契约提取业务字符串。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/MapServiceController.java:79-88`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:1146-1218`。无JSON DTO；主要链路是图层/服务配置加远程WMS，不臆造本地图片Mapper。

## 9 getkeyfieldbyxy

文档章节：getkeyfieldbyxy接口。

GET `/unity/gis/map/getkeyfieldbyxy`。另有GET `/free/gis/map/getkeyfieldbyxy`，同一服务方法，但free受安全开关约束。

| query参数 | 契约 |
| --- | --- |
| sceneUid | 必需String，取得资源包packId |
| indexname | String，默认空；索引文件名字中Index之前的前缀，不是表名、文件路径或图层ID |
| coordX / coordY | double，默认-1/-1；实际应传有效索引坐标，不能把默认值当查询点 |
| returnMultiValue | boolean，默认false；true返回多个命中关键值的逗号连接字符串 |

服务在运行根目录的data/CellIndex读取PolygonIndex，索引名按 `indexname + "Index_" + packId + "_"` 组合。索引必须事先存在且匹配当前资源包。该链路没有坐标转换，因此原文“坐标经纬度”不能视为通用约束；应与索引坐标系一致。

返回ResultInfo的业务键CellName，值为字符串；无命中为空字符串，默认取首命中，多个值也不是JSON数组。CellName不保证是地名，实际为建索引时使用的关键字段值。

证据：

- unity：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/MapServiceIndexController.java:11-24`。
- free：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/MapServiceController.java:104-111`。
- 索引常量：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:130`。
- 服务/索引/CellName：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/MapServiceImpl.java:434-480`。

这是RequestParam加本地索引链路，无请求DTO，不编造对应空间SQL Mapper。

## 10 querywithregionbyxy

文档章节：querywithregionbyxy接口。

POST `/unity/gis/resource-manager/poi/querywithregionbyxy`，JSON PoiQueryModel。与第9项功能不同：逆向POI/地址查询并附加区划信息，不是单纯返回图层关键字段。

| JSON参数 | 契约 |
| --- | --- |
| sceneUid | String，实际必需；场景须存在并配置标识定位组件用途 |
| coordX / coordY | Double，实际必需，JSON数字，不使用x/y替代 |
| wkid | 可选Integer，缺省时取资源包WKID；不意味自动重投影 |
| inputCoordConvert | Boolean，默认false；true时按项目坐标转换配置尝试转换输入，转换失败可回用原坐标 |
| withPosition | Boolean，默认true，位置描述相关选项 |
| pageNo / pageSize | DTO默认0/10，pageSize上限2000；下游是否分页依POI配置，勿套用execquerytask的currentPage |

PoiQueryModel还有configId、radius、resourceType等字段，但本端点根据场景markMap组件配置设置/覆盖POI配置ID、半径和数据源类型，不应承诺调用者传这些值即可覆盖场景配置。最小调用只需已核对的sceneUid、coordX、coordY，并按坐标情况显式给wkid/inputCoordConvert。

响应类型为OperateResult<List<GeoAddress>>。GeoAddress继承PoiData，可包含address、addressName、coordinateX、coordinateY；新增commonAddress、position、distance、name、objectId、regionInfo。存在POI结果且区划查询成功时，服务将区划信息附加到每个GeoAddress，区划项写code/name/regionId。字段是否有值、下游数据来源及具体层级依配置，不编造完整响应。

free版为GET `/free/gis/resource-manager/poi/querywithregionbyxy`，仅RequestParam coordX/coordY/sceneUid构造PoiQueryModel，不能把unity的JSON请求体原样重用；不要为了免鉴权切换它。

证据：

- unity：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/GeoAddressController.java:32-35`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/GeoAddressController.java:84-98`。
- DTO：`backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/bean/PoiQueryModel.java:57-178`。
- 场景配置与附加区划：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeoAddressServiceImpl.java:251-318`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/GeoAddressServiceImpl.java:337-357`。
- GeoAddress：`backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/vo/GeoAddress.java:15-39`；继承字段：`backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/entity/PoiData.java:26-77`。
- free：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/PoiConfigFreeController.java:77-90`。

POI查询存在配置驱动的多数据源/远程服务链路，不能指定所有部署共享一个Mapper；实际场景配置、索引及下游POI服务均待部署核验。
