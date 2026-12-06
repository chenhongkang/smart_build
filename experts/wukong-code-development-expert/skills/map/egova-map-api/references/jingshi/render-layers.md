# 渲染图层：点线面、热力与轨迹

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。源码路径相对此仓库。请求 Promise 成功值是内层 data；样式用普通对象。输入变量全部为占位，先读 [common-types.md](common-types.md)。

## 1. 点接口选型

| 已有数据 | 推荐入口 | 数据和实际返回 |
| --- | --- | --- |
| GeoJSON 点要素 | `Points` | 直接传 GeoJSON，返回请求 Promise |
| 统一业务点配置和业务数组 | UNITY `Point(opt)` | 转换为 BizPoints 或 BizCluster，返回请求 Promise |
| 悟空旧版 common/textStyle/clusterStyle 配置 | `drawPoints(layerName,positions,opt)` | WK 兼容封装，void，不保证可 await |
| 已有轨迹点样式 | `TracePoints` | 直接发送 TracePoint 命令，避免 UNITY TracePoint 的样式转换缺口 |

证据：`src/sdk/EU3DSDK.ts:319-370`、`src/sdk/EU3DSDK_UNITY.ts:95-158`、`src/sdk/EU3DSDK_WK.ts:21-36,117-167`。

## 2. Points：普通点位与回调位置

```ts
Points(layerID: string, geojson: any, styles: object,
  options: IconLayerOption | undefined = undefined,
  zoom = true, clear = true,
  clickCallback: any = null, mouseOverCallBack: any = null,
  mouseOutCallBack: any = null, loadedCallback: any = null)
```

证据：`src/sdk/EU3DSDK.ts:348-370`。底层命令是单数 `Point`。第 7/8/9/10 参依次为点击、移入、移出、加载回调，均以 always、layerID 分组注册。不要把此签名套在单参 `Point(opt)` 上。

普通点样式字段为 `type/url/size/offset/anchor/labelStyle/scale/nearFarScalar/HeightField/mouseClickEnabled/mouseOverEnabled/mouseOutEnabled` 等；`PointStyleType.Image=1`。证据：`src/sdk/styles/style.ts:548-573`、`src/sdk/enums/PointStyleType.ts:1-6`。

`Cluster(layerID,geojson,pointStyles,options=undefined,zoom=true,clear=true,click=null,over=null,out=null,loaded=null)` 同样注册四个图层回调，命令 `Cluster`，返回请求 Promise。点样式字典声明为 `Map<string,PointStyle>`，传输仍应使用对象字典；聚类 options 参考 `src/sdk/option/option.ts:141-159`。实现 `src/sdk/EU3DSDK.ts:564-585`。

## 3. UNITY Point(opt)：业务数组，不是 GeoJSON

签名 `Point(opt: PointOpt): Promise<Result>`；PointOpt 从外部 `egovadte_api` 导入。实际 resolve 值遵循 callMap 解包规则。证据：`src/sdk/EU3DSDK_UNITY.ts:13,95-117`。

| 字段 | 当前实现的真实读取方式 |
| --- | --- |
| `layerName` | 缺省 `bizPoints` |
| `styleMapping` | 必须是可遍历对象；每个样式进入 BizPointStyleConvert；仅 default 先合并默认样式 |
| `styleMapping[key].markerSettings` | 转换器直接读 imageUrl/scale/offsetX/offsetY，应提供对象 |
| `dataSettings.data` | 业务数组；固定按 id/x/y/z 转换；不能传 FeatureCollection |
| `dataSettings.styleKey` | 写入 options.styleField；不是通用 xField/yField 映射 |
| `commonSettings` | 直接读取 beginLevel/endLevel，应提供对象 |
| `clusterSettings` | 直接读取 styleKeyValue/numberThreshold，应提供对象，即使不开聚类 |
| `eventSettings` | `mouseclickCallback/mouseoverCallback/mouseoutCallback/loadedCallback`；不是 mouseEventSettings |
| `advSettings` | 读取 infoWindowEnabled/modelEnabled/fluoEnabled/progressEnabled/showRangeEnabled/showRange/depthTestType/collisionEnabled/waveEnabled/waveColor 等 |

字段证据：`src/sdk/utils/StyleConvertUtils.ts:19-31,126-191`。本地旧 `types/MapOpt.ts` 不代表此输入类型。不要把注释或旧配置中的 `mouseclickEnabled` 当成这里必定执行的回调开关；当前转换段按回调函数是否存在触发。

当 `clusterEnabled === true && numberThreshold > 0` 时走 BizCluster，否则走 BizPoints。两分支都固定 `zoom=false, clear=true`，不能承诺 opt.zoom 或其它字段会覆盖。`loadedCallback` 由 eventSettings 取得。业务回调从 GeoJSON properties 找原记录，补 x/y 和 eventType；聚类回调在命中 pointIdArray 时构造 pointArray。它会修改原属性对象，不是不可变副本。证据：UNITY `:110-116`、转换器 `:158-234`。

`BizPoints` 底层命令 `BizPoint`，`BizCluster` 底层命令 `BizCluster`，二者请求 Promise；四个回调按 layerID/always 注册。证据：`src/sdk/EU3DSDK.ts:372-412`。最小配置见 [invocation-examples.md](invocation-examples.md) 第 4 节。

## 4. Line 与 Area：不要移位

```ts
Line(layerID: string, geojson: object, styles: object,
  options: LineLayerOption | undefined = undefined,
  zoom = true, clear = true,
  clickCallback: any = null, mouseOverCallBack: any = null)

Area(layerID: string, geojson: object, styles: object,
  options: SurfaceLayerOption | undefined = undefined,
  zoom = true, clear = true, isMouseClickOn = true,
  clickCallback: any = null, mouseOverCallBack: any = null,
  loadedCallback: any = null)
```

实现：`src/sdk/EU3DSDK.ts:428-443,499-511`。各发同名命令并返回请求 Promise；已列出的回调均按 layerID/always 注册。

1. Area 第七参必须是布尔 `isMouseClickOn`，点击回调是第八参。
2. Area 没有独立的 mouseOut 参数；第十参是 loadedCallback。Line 没有 loadedCallback 参数。
3. Polygon 的 coordinates 应是环数组，外环显式闭合；LineString 是坐标点数组。不要使用业务点数组替代。
4. LineStyle 见 `src/sdk/styles/style.ts:436-449`；SurfaceStyle 见 `:467-502`。两类不是同一套样式字段。

`MovingLine(layerID:string,geojson:object)` 直接返回 `MovingLine` 请求 Promise，见 `src/sdk/EU3DSDK.ts:289-291`。

`ShowMigrateLine(layerID,geojson,styles:object[],options=undefined,clear=true,zoom=true,isSingleDisplay=false)` 的 clear 在 zoom 前面，发送大写 `ShowMigrateLine` 并返回请求 Promise，见同文件 `:522-525`。小写 `showMigrateLine(layerID,geojson,migrateLineStyles,options,clear,zoom,isSingleDisplay)` 发送小写 `showMigrateLine` 且 void，见 `:1347-1350`，不得当作别名。

## 5. 热力接口

```ts
HeatImage(layerID: string, data: any, style: HeatMapStyle,
  option: LayerOption | undefined, zoom: boolean, clear: boolean,
  callback: any = null)
```

`src/sdk/EU3DSDK.ts:780-788`：命令 `ShowHeatMap`，请求 Promise；第七参按 layerID/always 注册。这里 data 是 `{x,y,value}[]`，不是通用 GeoJSON，依据 `src/sdk/EU3DSDK_UNITY.ts:34-38,92` 与 `src/sdk/utils/GeoJSONUtils.ts:83-93`。

`showHeatMap` 在当前源码 `src/sdk/EU3DSDK.ts:1894-1901` 的签名、注册和命令相同；这是逐项核对后的局部事实，不可推广为所有大小写方法都等价。

UNITY `HeatMap(opt: HeatMap)`：从 `dataSettings.data/xField/yField/vField` 得点数组，按 color 数值键排序，并把 `rgb(...)` 字符串转成 `r,g,b,阈值` 梯度；`type` 直接赋给 clampStyle，不再执行已注释的字符串 HeatType 映射；读取 opacity/areaSize/typeSettings 后调用 HeatImage，zoom 缺省 false、clear 固定 true。证据：`src/sdk/EU3DSDK_UNITY.ts:21-92`。不要给它套用二维引擎 HeatMap 配置。

HeatMapStyle 已定义 clampStyle、weightHeight、reach、opacity、texSize、forceShow、gradient、voxelNum、voxelSize、useFixedHeatScale、heatMax、heatGamma，见 `src/sdk/styles/style.ts:371-412`；字段值域不能从默认值外推。

## 6. 轨迹点与轨迹播放

| 接口 | 调用和限制 | 证据 |
| --- | --- | --- |
| `TracePoints(layerID,geojson,styles,options=undefined,zoom=true,clear=true,click=null,over=null,out=null,loaded=null)` | 发送 `TracePoint`，请求 Promise，四个 always 图层回调；styles 为 TracePointStyle 字典 | `src/sdk/EU3DSDK.ts:319-341` |
| UNITY `TracePoint(opt:TracePointOpt)` | json2GeoJSON 转业务数组；样式转换全部注释，styles 为空；调用 TracePoints 时 zoom=true、clear=opt.updateData；未传 loaded 回调 | `src/sdk/EU3DSDK_UNITY.ts:119-158` |
| `Trace(layerID,geojson,isChangePlayStatus=false,isChangeSpeed=false,isChangePlayMode=false,isSwitchAngle=false,time='',isPlay=true,speed=80,isLoop=true,reset=true,isFollow=false)` | `Trace` 请求 Promise；不要猜 time/geojson 的全部协议 | `src/sdk/EU3DSDK.ts:613-615` |
| `AddObjectTrace(layerName,features,wayPointFeatures,style,options,zoom=true,clear=true,playCallback=null)` | `AddObjectTrace`，void；playCallback 为 always 图层回调；两个 features 的业务属性需场景契约 | 同文件 `:1753-1772` |
| `flyPath(tweenId:string,data:object,callback=null,flyFromCurrentPosition=false)` | 先 setFlyPathState(tweenId,0)，其回调再发送 FlyPath；外层 void；占用 document.onkeydown | 同文件 `:644-662` |
| `setFlyPathState(tweenId:string,state:number,callback=null)` | `SetFlyPathState`，once callback，请求 Promise；state 完整枚举未在此声明 | 同文件 `:664-671` |

TracePoint 使用 `opt.eventSettings` 而非 mouseEventSettings。不要声称 opt.styleMapping 已生效。TracePointStyle 自身有 url/scale/size/duration/heightField/stateField/trailTime 等定义，但存在类型不代表 UNITY 转换已执行；见 `src/sdk/styles/style.ts:616-638`。

## 7. 动态字段更新

```ts
updateIconLayerField(layerId: string, data: any): void
updateIconLayerDynamicField(layerId: string): void
```

前者发送 `UpdateIconLayerField`，源码注释明确 data 为 `{data:[{id,text}, ...]}`，不是裸数组；后者发送 `UpdateIconLayerDynamicField`，按图层配置动态更新，不接受 data 第二参。均未 return Promise。证据：`src/sdk/EU3DSDK.ts:1209-1236`。

## 8. 航线、空域、北斗：按需入口

以下为已核验签名，不将其 `any` 细分成想象中的协议。图层/样式/资源数据需接入方提供。几何来源与属性要求应再核对对应运行时示例。

| 入口 | 关键顺序、命令与返回 | 证据 |
| --- | --- | --- |
| `showAirLine(layerID,geojson,styles,options=undefined,zoom=true,clear=true,loaded=null)` | `ShowAirLine`，请求 Promise；loaded 为图层 always | `src/sdk/EU3DSDK.ts:1352-1367` |
| `airRoute(layerID,geojson,styles,options=undefined,zoom=true,clear=true,loaded=null)` | `AirRoute`，请求 Promise；styles 可为 null | 同文件 `:1369-1384` |
| `showAirLineMarker(layerID,geojson,styles,options=undefined,zoom=true,clear=true,loaded=null,bottomType=1)` | `ShowAirLineMarker`，请求 Promise；bottomType 在回调之后 | 同文件 `:1386-1402` |
| `addTakeOffMarker(layerID,geojson,styles=null,options=undefined,zoom=true,clear=true,click=null,over=null)` | `AddTakeOffMarker`，请求 Promise；声明回调 `(eventType,elementId:string|null)` | 同文件 `:1404-1424` |
| `airSpace(layerID,geojson,styles,options=undefined,zoom=true,clear=true,click=null,loaded=null)` | 命令 `Airspace`，注意大小写；请求 Promise | 同文件 `:477-497` |
| `beiDouGridLayerByLayer(layerName,sourceLayerName,style=undefined,click=null)` | `BeiDouGridLayerByLayer`，void；源为现有 Mesh 图层 | 同文件 `:1774-1788` |
| `beiDouGridLayerByRegion(layerName,regionFeatures,level,layerCount,style=undefined,click=null)` | `BeiDouGridLayerByRegion`，void；源为区域要素 | 同文件 `:1799-1815` |
| `beiDouGridLayerByCodes(layerName,gridCodes,style=undefined,append=false,click=null)` | `BeiDouGridLayerByCodes`，void；源为网格码数组 | 同文件 `:1826-1841` |

LayerLod 版本插入 minLevel/maxLevel，RegionLod 为 minLevel/maxLevel/layerCount；见 `src/sdk/EU3DSDK.ts:1790-1797,1817-1824`。北斗回调注册为 layerName/always，注释描述图层名称和网格码，但未严格声明载荷字段名，勿编造。单项着色 `setBeiDouGridColor(layerName,gridCode,color)`，样式 `setBeiDouGridStyle(layerName,gridCode,fillColor,lineColor,lineWidth)`，清高亮 `clearBeiDouGridHighlight(layerName)` 均 void，见同文件 `:1849-1881`。

天气区域和安全告警见 [effects-environment.md](effects-environment.md)。
