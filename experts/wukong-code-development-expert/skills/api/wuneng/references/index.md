
# 悟能接口选型索引


先按业务对象定位，再按所需结果选择：要总数选数量查询，要明细翻页选分页，要层级选树形，要分维度对比选对应分组。只有对象名时先澄清用途。案件详情需要案件主键而非任务号；案件来源／类型字典不同于按来源／类型统计案件。


点击接口卡读取字段契约，必要时由卡片追溯原文。标注待确认的接口仅供定位，不作为调用依据。


## 人员接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [人员列表查询](人员接口/1.人员列表查询.接口卡.md) | `POST /api/cgdb/patrol/list` |
| [人员简要列表查询](人员接口/2.人员简要列表查询.接口卡.md) | `POST /api/cgdb/patrol/simple/list` |
| [条件查询人员总数](人员接口/3.条件查询人员总数.接口卡.md) | `POST /api/cgdb/patrol/count` |
| [人员分页查询](人员接口/4.人员分页查询.接口卡.md) | `POST /api/cgdb/patrol/page` |
| [人员详情查询](人员接口/5.人员详情查询.接口卡.md) | `GET /api/cgdb/patrol/info` |
| [人员类型分组](人员接口/6.人员类型分组.接口卡.md) | `POST /api/cgdb/patrol/group` |
| [人员区划分组](人员接口/7.人员区划分组.接口卡.md) | `POST /api/cgdb/patrol/group?@state=region` |
| [人员部门分组](人员接口/8.人员部门分组.接口卡.md) | `POST /api/cgdb/patrol/group?@state=unit` |
| [人员类型列表查询](人员接口/9.人员类型列表查询.接口卡.md) | `POST /api/cgdb/patrol-type/list` |
| [人员区划分组树形](人员接口/10.人员区划分组树形.接口卡.md) | `POST /api/cgdb/patrol/tree?@state=region` |
| [人员部门分组树形](人员接口/11.人员部门分组树形.接口卡.md) | `POST /api/cgdb/patrol/tree?@state=unit` |
| [责任网格人员列表](人员接口/12.责任网格人员列表.接口卡.md) | `POST /api/cgdb/grid-patrol/list` |

## 区划接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [区划列表](区划接口/1.区划列表接口.接口卡.md) | `POST /api/cgdb/region/list` |
| [生成区划树接口](区划接口/2.生成区划树接口.接口卡.md) | `POST /api/cgdb/region/tree` |

## 岗位接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [岗位列表接口](岗位接口/1.岗位列表接口.接口卡.md) | `POST /api/cgdb/role/list` |

## 案件接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [案件简要列表](案件接口/1.案件简要列表.接口卡.md) | `POST /api/cgdbstat/records/layer/list` |
| [案件列表](案件接口/2.案件列表.接口卡.md) | `POST /api/cgdbstat/records/list` |
| [案件分页查询](案件接口/3.案件分页查询.接口卡.md) | `POST /api/cgdbstat/records/page` |
| [案件详情](案件接口/4.案件详情.接口卡.md) | `GET /api/cgdbstat/records/info` |
| [案件数量统计](案件接口/5.案件数量统计.接口卡.md) | `POST /api/cgdbstat/records/count` |
| [案件指标统计](案件接口/6.案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group` |
| [基于案件来源的案件指标统计](案件接口/7.基于案件来源的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=recordsSource` |
| [基于问题类型的案件指标统计](案件接口/8.基于问题类型的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=eventType` |
| [基于区划的案件指标统计](案件接口/9.基于区划的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=region` |
| [基于处置部门的案件指标统计](案件接口/10.基于处置部门的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=disposeUnit` |
| [基于时间的案件指标统计](案件接口/11.基于时间的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=time` |
| [案件热力图](案件接口/12.案件热力图.接口卡.md) | `POST /api/cgdbstat/records/heatmap` |
| [案件诊断信息](案件接口/13.案件诊断信息.接口卡.md) | `POST /api/cgdbstat/records/diagnosis` |
| [基于道路的案件指标统计](案件接口/14.基于道路的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=road` |
| [基于人员的案件指标统计](案件接口/15.基于人员的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=patrol` |
| [基于区域、问题类型的案件指标统计](案件接口/16.基于区域、问题类型的案件指标统计.接口卡.md) | `POST /api/cgdbstat/records/index/group?@state=multiField` |

### 特殊说明
- 悟能案件查询接口如果没有传时间参数，默认查询近30天的数据

## 案件来源接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [案件来源列表接口](案件来源接口/1.案件来源列表接口.接口卡.md) | `POST /api/cgdb/recordsSource/list` |

## 案件类型接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [案件类型列表接口](案件类型接口/1.案件类型列表接口.接口卡.md) | `POST /api/cgdb/eventType/list` |

## 车辆接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [车辆列表查询](车辆接口/1.车辆列表查询.接口卡.md) | `POST /api/cgdb/vehicle/list` |
| [车辆简要列表查询](车辆接口/2.车辆简要列表查询.接口卡.md) | `POST /api/cgdb/vehicle/simple/list` |
| [条件查询车辆总数](车辆接口/3.条件查询车辆总数.接口卡.md) | `POST /api/cgdb/vehicle/count` |
| [车辆分页查询](车辆接口/4.车辆分页查询.接口卡.md) | `POST /api/cgdb/vehicle/page` |
| [车辆详情查询](车辆接口/5.车辆详情查询.接口卡.md) | `GET /api/cgdb/vehicle/info` |
| [车辆类型分组](车辆接口/6.车辆类型分组.接口卡.md) | `POST /api/cgdb/vehicle/group` |
| [车辆区划分组](车辆接口/7.车辆区划分组.接口卡.md) | `POST /api/cgdb/vehicle/group?@state=region` |
| [车辆部门分组](车辆接口/8.车辆部门分组.接口卡.md) | `POST /api/cgdb/vehicle/group?@state=unit` |
| [车辆类型列表查询](车辆接口/9.车辆类型列表查询.接口卡.md) | `POST /api/cgdb/vehicle-type/list` |
| [车辆区划分组树形](车辆接口/10.车辆区划分组树形.接口卡.md) | `POST /api/cgdb/vehicle/tree?@state=region` |

## 部门接口

| 用途／接口卡 | 方法与路径 |
| --- | --- |
| [部门列表接口](部门接口/1.部门列表接口.接口卡.md) | `POST /api/cgdb/unit/list` |
