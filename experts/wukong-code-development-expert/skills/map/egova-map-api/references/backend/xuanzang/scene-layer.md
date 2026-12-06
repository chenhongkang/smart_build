# 场景、用途与专题图层

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）；原文第3、7、8、13、14项，2026-09-28读取，修订号未知。以下返回均描述业务内容；完整HTTP包络见 [请求约定](request-auth.md)。

## 3 get-layer-tree-by-scene

原文章节：get-layer-tree-by-scene 专题图层查询接口。

- POST `/unity/api/gis/theme/v1/get-layer-tree-by-scene`。
- 参数：sceneUid，String，必需，`@RequestParam`；用query或form，不是JSON。
- Controller按场景寻找用途名layerTree对应组件，取第一个匹配组件的数据绑定专题，再调用带权限的专题树服务。
- 找不到用途字典或场景已绑定用途的组件会报错；组件无专题绑定返回空列表。权限服务取不到权限或权限列表为空也可能返回空列表，不应将空结果等价为“场景没有任何矢量图层”。
- 返回方法类型为List<Tree<ThemeLayer,String>>。这是绑定专题的图层树，不是第13项专题列表或第14项资源包矢量图层清单。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/api/controller/ThemeApiController.java:30-66`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/LayerResourceServiceImpl.java:262-289`。无请求DTO，参数直接绑定；树类型来自依赖，不编造全部序列化属性。原文未给完整path，以上由类与方法映射拼合。

## 7 getpackagesysconfigbysceneuid

原文章节：getpackagesysconfigbysceneuid接口。

- GET `/unity/gis/resource-manager/getpackagesysconfigbysceneuid`，不是原文POST。
- query参数：sceneUid，必需String。无JSON DTO。
- 服务解析场景底图配置，取得packId及baseMapId，调用资源包配置汇总并加入resourcePack。
- 返回Map<String,Object>，配置内容依项目；场景未配置底图会报错，不能只检查sceneUid非空。
- 存在按sceneUid缓存；不承诺每次请求实时读取全部配置。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/SysConfigController.java:88-93`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/SysConfigServiceImpl.java:252-270`。

## 8 getalllayerusagelist

原文章节：getalllayerusagelist接口。

GET `/unity/gis/resource-manager/getalllayerusagelist`，不是原文POST。query参数如下，无JSON DTO。

| 参数 | 契约 |
| --- | --- |
| packUid | 可选String；与sceneUid至少一项非空，同时提供时packUid优先 |
| sceneUid | 可选String；packUid为空才由场景查资源包 |
| keyword | 可选String，默认空，服务包装为模糊匹配 |
| groupId | 可选Integer，用途组过滤 |

返回List<LayerUsageDetail>，包括usageId、layerId、keyFieldName、labelFieldName及关联服务信息。用途号与物理号不是一回事；Mapper将detail.layer_id关联vectorLayer.phy_layer_id，只取enable_flag=1的用途配置。

注意缓存key仅packId，不含keyword/groupId；相同资源包不同过滤请求可能命中先前结果。不要承诺这两个参数在命中缓存时会重新过滤，也不要在示例中清理服务缓存。

证据：

- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/LayerUsageController.java:107-122`。
- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/LayerUsageServiceImpl.java:164-170`。
- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/LayerUsageDetailMapper.xml:6-54`。

## 13 getthemelistbyscene

原文章节：getthemelistbyscene接口。

- GET `/unity/gis/resource-manager/getthemelistbyscene`，不是原文POST。
- 必需query参数sceneUid，String，无JSON DTO。
- 由sceneUid解析packId，按资源包查询Theme，按display_order降序。
- 返回List<Theme>。这是场景所属资源包的专题列表，不是仅第3项目录树组件绑定专题，更不是所有专题的完整图层树。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/ThemeController.java:28-54`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/ThemeServiceImpl.java:402-409`。数据访问采用Repository条件查询，未假定存在对应独立手写Mapper SQL。

## 14 queryvectorlayersbyscene

原文章节：queryvectorlayersbyscene接口。

- GET `/unity/gis/resource-manager/queryvectorlayersbyscene`，不是原文POST。
- query参数sceneUid必需String；returnWithGroup可选Boolean，默认false。无JSON DTO。
- 解析场景资源包，再查该包矢量服务及服务下图层；不是依据专题树绑定或可见性筛选。
- false：ResultInfo中业务键data对应VectorLayer列表；true：data对应按服务名称分组的Map。服务同名可能合并一组，分组不是专题名或用途组。
- 场景不存在或资源包未配置矢量服务会报错。源码内部使用MAX_PAGE_SIZE，不应将其描述为无限量列表。
- 从返回的phyLayerId选择其他接口物理图层号，不要误用id、serviceId或serviceLayerId。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/VectorLayerController.java:31-69`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/VectorLayerServiceImpl.java:1236-1264`。

## 调用选择

1. 查基础项目配置用第7项。
2. 按用途取物理号和关键字段用第8项。
3. 选专题用第13项；读取已绑定目录树且应用权限用第3项。
4. 选资源包内矢量图层用第14项。不要用业务返回键推断完整框架包络。
