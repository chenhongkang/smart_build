# 业务兼容接口与旧调用迁移

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。源码路径相对此仓库。这里只描述实际兼容行为，不将旧文档“别名”表直接沿用。

## 1. 先判断继承覆盖

Main 工厂返回 UNITY 实例，继承链为 UNITY → WK → BIZ → 基类。`Point/HeatMap/TracePoint` 在 UNITY 实现；`regionOperation` 在 WK 覆盖 BIZ 的同名方法。因此查询最终实例行为不能只定位第一个同名函数。证据：`src/sdk/Main.ts:6-8`、`src/sdk/EU3DSDK_UNITY.ts:15,95-158`、`src/sdk/EU3DSDK_WK.ts:13,175-184`、`src/sdk/EU3DSDK_BIZ.ts:39,1200`。

## 2. 悟空兼容入口

| 签名 | 数据来源与转换 | 实际返回 | 源码 |
| --- | --- | --- | --- |
| `drawPoints(layerName:string,positions:any,opt:any)` | positions=null 且 usageID>-1 时查询服务；非 null、usageID>-1 且 baseInfo.sceneId 非空时按已有 GeoJSON；否则按业务数组 json2GeoJSON | void | `src/sdk/EU3DSDK_WK.ts:21-36` |
| `regionOperation(options:any,data:any)` | data=null 则 query(options,...)，否则直接 showArea(options,data)，data 应匹配区域 GeoJSON | void | 同文件 `:175-184` |
| `lineOperation(opt:any,geoJSON:any)` | 读取 commonSetting/visiblitySetting/primitiveSetting/eventSetting 等，转换样式后调用 Line | void | 同文件 `:444-504` |
| `heatImage3D(layerID:string,data:any,zoom:boolean,clear:boolean,options:any,callback:any=null)` | data 转 `{x,y,value}[]`；把旧 clampStyle 映射后传 HeatImage | `{}`，不是 HeatImage Promise | 同文件 `:392-438` |
| `flyToLayerElement(layerName:string,para:any)` | 调当前 zoomToLayer(layerName,para)，受当前重载解析约束 | void | 同文件 `:440-442` |
| `tracePoints(layerName:string,positions:any,opt:any)` | positions 为业务数组，使用 opt.common/textStyle/modelOpt/developer 等旧配置，不是 UNITY TracePointOpt | 不作为本页完整契约展开 | 同文件 `:507-514` |

drawPoints 内部聚类判定还要求 features.length >= clusterLimit 且 threshold>0；非聚类走 Points，聚类走 Cluster；common 内事件回调被包装成业务对象。见 `src/sdk/EU3DSDK_WK.ts:38-62,96-167`。它与 UNITY Point 的 clusterSettings.numberThreshold 不同。

WK query 的 idbSetting 可读 usageID/filterString/geometry/filterKey/filterValues；usageID 无效时可转 options.url 的 GET。来源见 `src/sdk/EU3DSDK_WK.ts:186-214`。业务过滤值只用可信构造的数据；不生成包含真实业务值或内部 URL 的示例。

## 3. 大小写和返回差异矩阵

| 接口对 | 已核验区别 | 证据 |
| --- | --- | --- |
| `FlyTo / flyTo` | 大写 async 但忽略内部 Promise；小写调用大写后返回 `{}` | `src/sdk/EU3DSDK.ts:229-236`；`src/sdk/EU3DSDK_BIZ.ts:460-463` |
| `BimOperation / bimOperation` | 大写发送命令并返回请求 Promise；小写调用被注释，只返回 `{}` | 基类 `src/sdk/EU3DSDK.ts:764-770`；BIZ `src/sdk/EU3DSDK_BIZ.ts:465-469` |
| `BimPick / bimPick` | 大写 options 对象；小写 x/y 组 options，返回 `{}` | 基类 `src/sdk/EU3DSDK.ts:772-778`；BIZ `src/sdk/EU3DSDK_BIZ.ts:471-475` |
| `Add3dModel / add3dModel` | 大写 features/styles；小写业务数组并自行构造样式与回调；均 void | `src/sdk/EU3DSDK.ts:885-923,1713-1725` |
| `ShowMigrateLine / showMigrateLine` | 命令字符串大小写不同，前者请求 Promise、后者 void | 同文件 `:522-525,1347-1350` |
| `SetLayerVisible / setLayerVisible` | 前者 layerID,visible；后者 {name,visible}；都返回请求 Promise | 同文件 `:533-535,1042-1046` |
| `setTerrainAlpha / SetTerrainAlpha` | 小写返回请求 Promise；大写兼容包装未 return | `src/sdk/EU3DSDK_BIZ.ts:2121-2129` |
| `BuildingRelation... / buildingRelation...` | 大写直接返回请求 Promise；小写调用后返回 `{}` | `src/sdk/EU3DSDK.ts:1018-1031`；`src/sdk/EU3DSDK_BIZ.ts:1852-1868` |
| `TracePoints / TracePoint / tracePoints` | 基类多参图层接口 / UNITY 单参业务转换 / WK 旧多参封装，不是别名 | `src/sdk/EU3DSDK.ts:319-341`；`src/sdk/EU3DSDK_UNITY.ts:119-158`；`src/sdk/EU3DSDK_WK.ts:507-514` |

## 4. 不应推荐的空实现或缺口

| 方法 | 当前事实 | 源码 |
| --- | --- | --- |
| 基类 Point/HeatMap/TracePoint | 抛出 Method not implemented；需正确 UNITY 入口覆盖 | `src/sdk/EU3DSDK.ts:66-74` |
| `setCameraConfig(options)` | 空方法 | 同文件 `:876-879` |
| `bimOperation(...)` | 只日志和 `{}` | `src/sdk/EU3DSDK_BIZ.ts:465-469` |
| `getModelClickMes()` | 只返回 `{}` | 同文件 `:206-209` |
| `addModelClickEvent()` | 空方法 | 同文件 `:2334-2336` |
| `showDistrict(...)` | 转换 GeoJSON 后真正 Area 调用被注释 | 同文件 `:746-750` |
| `TracePoint(opt)` 样式 | 样式转换注释掉，不应承诺 styleMapping 生效 | `src/sdk/EU3DSDK_UNITY.ts:124-131` |
| `getLayerVisiableLevel/clearPickupFunc/clearModelHighLight` | 有转发，但附近注明运行时暂未有对应函数 | `src/sdk/EU3DSDK.ts:673-680,796-805` |

## 5. 业务数据、查询和辅助函数

1. queryFeature/queryPhylayerFeatures 走服务配置链，不是直接 callMap；需配置 globeServerURL、物理图层和服务映射。后者还转换回调要素为 ArcGIS 风格。详见 [analysis-tools.md](analysis-tools.md) 与 `src/sdk/EU3DSDK_BIZ.ts:715-744`。
2. `createEmbeddedHtml` 业务数组先 json2GeoJSON，`embeddedHtml` 则直接接受 GeoJSON；两者均 void，见 `src/sdk/EU3DSDK_BIZ.ts:768-772`、`src/sdk/EU3DSDK.ts:1183-1196`。
3. `coordSwitch(x:number,y:number,typeConvert:string,parms:string)` 依赖外部全局 coordconvert，并同步返回 factory.convert(x,y)；本 SDK 不证明该全局已安装，不推断 typeConvert 枚举。见 `src/sdk/EU3DSDK_BIZ.ts:1140-1144`。
4. `getPartStatisticsJsonInfo(...)` 是业务服务 POST，区域/过滤/排序字段来自调用方，返回 `{}`，结果由回调接收；不当成纯引擎统计。见 `src/sdk/EU3DSDK_BIZ.ts:223-250`。
5. drawPointsInternal/query/showArea/registerCameraFunc 属于封装流程辅助方法，优先使用已描述的入口，而不是直接依赖其内部配置对象。

## 6. 源码、演示与旧产物优先级

优先级为当前入口与继承实现 → 回调/序列化/数据转换 → 同期类型 → 与实现一致的演示 → 旧资料索引。演示只提供线索，不能反过来更改当前签名。

`src/demo/views/base/ShowMuiltWukong.vue:159-170` 可核对 Point 的组合调用，但其 then 只处理请求响应，不能证明图层已完全渲染。旧产物 `project/yizhuang/public/lib/EU3DSDK.umd.js:6221-6224` 的 zoomToLayer 是 `(layerName,para)` 且无返回；当前 `src/sdk/EU3DSDK.ts:995-1011` 有对象/位置重载并 return，不可混用。

回答旧项目问题时先确认实际加载哪个 bundle。本文不会替旧 bundle 声明当前新增接口均存在，也不把公共源码目录中的示例地址、资源名或凭证复制到文档。
