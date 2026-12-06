# 区划查询与部件统计

证据版本：egovaxz_ai `5f563e95b141a34445b5b4883ab44332da96cb46`（2026-09-23）。原文第11、12、16、17项，2026-09-28读取，修订号未知。只描述GIS数据与调用契约；返回框架边界见 [请求约定](request-auth.md)。

## 11 getsubregionbycode

文档章节：getsubregionbycode 接口。

GET `/unity/gis/region/getsubregionbycode`，RequestParam/query，无JSON DTO。

| 参数 | 契约 |
| --- | --- |
| sceneUid | 必需String，场景必须存在并绑定资源包 |
| regionCode | String，默认字符串-1；查询根节点时省略，查询下属时填父节点code |
| regionType | 可选Integer，传当前父节点type；服务先加1再按子节点type等值过滤，避免同编码不同层级歧义 |

返回List<Region>，Mapper选择id/code/name/coordinateX/coordinateY/seniorCode/type/regionId，按senior_code匹配传入regionCode。不要将“下属”理解为所有后代递归查询。

源码存在GET `/free/gis/region/getsubregionbycode`，参数相同，原文“非鉴权接口：无”已过时；free是否允许访问见URL_SECURITY_ENABLE，不能作为鉴权失败兜底。

证据：

- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionController.java:25-63`。
- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionFreeController.java:24`、`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionFreeController.java:93-98`。
- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/RegionServiceImpl.java:250-263`。
- `backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/regionMapper.xml:46-69`。

## 12 querypartregionstat

文档章节：querypartregionstat 接口。

POST `/unity/gis/stat/querypartregionstat`，JSON PartStatCondition。

| 参数 | 契约 |
| --- | --- |
| sceneUid | String，推荐用此标识场景 |
| sceneId | 可选Integer，场景整数主键，不是UID；与sceneUid同时给出时sceneId优先 |
| regionCode | 可选String；为空时查资源包根Region的code，仍无法取得则报错 |
| themeId | 可选Integer，专题ID；不传则不加物理图层过滤 |

sceneUid/sceneId至少能解析到一个有效场景；DTO虽无相应@NotNull，不代表业务允许都缺失。

返回List<Tree<Object,String>>，按部件大类分组，子项为统计记录。服务设置大类mainTypeName/mainUniqueCode/num，子项num/phyLayerId/subUniqueCode/subTypeName/geomType等extraData；不猜测外部Tree的完整JSON形状。

查询的是既有PartRegionStat统计表记录，不是实时扫描所有图层。themeId解析到空图层集合时，源码不会添加layer_id过滤，可能返回未按专题限定的结果，不能将其理解为空结果。

证据：

- Controller：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/PartRegionStatController.java:26-36`。
- DTO：`backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/condition/PartStatCondition.java:15-31`。
- Service、Repository条件与树构建：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/PartRegionStatImpl.java:51-122`。
- 场景优先级：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/PartRegionStatImpl.java:163-170`。

原文把sceneId描述为场景uid、示例含SQL式注释，不能作为合法JSON照抄。

## 16 getseniorregionbykeywords

文档章节：getseniorregionbykeywords 接口。

GET `/unity/gis/region/getseniorregionbykeywords`，不是原文POST。RequestParam/query，无JSON DTO。

| 参数 | 契约 |
| --- | --- |
| sceneUid | 必需String，用于资源包范围 |
| regionName | String默认空；源码为空时直接返回空列表，不能省略后只靠regionCode搜索 |
| regionCode | 可选String；非空时包装成模糊匹配，不是固定等值或仅前缀匹配 |
| regionType | 可选Integer，Mapper使用type >= 参数，且固定type > 1，不是等值 |

返回List<RegionVO>，结果包含名称命中区划及seniorRegions上级列表。Mapper要求gis_region_cell存在关联记录，上级查询依赖关联单元及senior_id链，不是只靠编码截取。

证据：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/controller/RegionController.java:75-81`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/builder/service/impl/RegionServiceImpl.java:273-311`；`backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/regionMapper.xml:111-167`。

## 17 getsubregionstat

文档章节：getsubregionstat 接口。

POST `/unity/gis/stat/getsubregionstat`，JSON RegionStatCondition。

| 参数 | 契约 |
| --- | --- |
| sceneUid | 非空String，长度最多64；须能解析资源包 |
| regionCode | 非null String；应提供有效父区划code；@NotNull不等价于非空或有效编码 |
| layerIds | 可选Integer数组，默认空；物理图层号过滤，空或未传时不加图层限制，不套用第15项1至10长度限制 |

返回List<RegionPartStatInfo>：regionCode、regionName、coordinateX、coordinateY、subTypeStatInfos及服务计算的total。下属范围由region.senior_code等于regionCode确定，统计来源gis_part_region_stat，非实时图层计数；总数为每个区划小类num之和。

Mapper疑点：SubRegionStat中subUniqueCode映射到了sub_type_name，虽然SELECT含sub_unique_code。此版本不能保证该返回字段真的是小类编码，需部署核验或后续修复；本资料不改业务代码。

证据：

- Controller：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/controller/PartRegionStatController.java:44-47`。
- DTO：`backend/modules/egova-gis-xuanzang-builder-api/src/main/java/com/egova/xuanzang/resourcemanager/condition/RegionStatCondition.java:17-35`。
- Service：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/java/com/egova/xuanzang/resourcemanager/service/impl/PartRegionStatImpl.java:127-139`。
- Mapper与映射疑点：`backend/modules/egova-gis-xuanzang-builder-rest/src/main/resources/mapper/PartSatMapper.xml:6-42`。
