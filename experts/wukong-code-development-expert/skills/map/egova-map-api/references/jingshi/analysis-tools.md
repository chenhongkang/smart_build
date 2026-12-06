# 量算、空间分析与管线工具

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。源码路径相对此仓库。以下是浏览器发起调用的证据，不等同于引擎分析算法、精度或结果格式的保证。

## 1. 量算与交互绘制

| 签名 | 实际命令与回调 | 返回 | 证据 |
| --- | --- | --- | --- |
| `measureDistance()` | `CalDistance` | void | `src/sdk/EU3DSDK_BIZ.ts:1893-1896` |
| `measureHeight()` | `CalHeight` | void | 同文件 `:1897-1900` |
| `measureArea()` | `MeasureArea('MeasureArea',true)` | 请求 Promise，不能假定直接返回面积 | `src/sdk/EU3DSDK.ts:1139-1142` |
| `drawLine(callback:any=null,limitPointNum:number)` | `DrawLine`，callback 注册 always；源码注释说返回线 feature | void | 同文件 `:1238-1249` |
| `activeCommand(type:CommandType,options:any,callback:Function)` | `ActiveCommand`，注册 always 回调 | 请求 Promise | 同文件 `:691-697` |
| `deactivateCommand(type:CommandType)` | `DeactivateCommand` | 请求 Promise | 同文件 `:699-701` |
| `clearCommand(type:CommandType)` | `ClearCommand` | 请求 Promise | 同文件 `:703-705` |
| `drawGeometry(type:string,style:any,callback:any=null)` | 仅处理 circle/polygon，分别调用 DRAW_CIRCLE/DRAW_POLYGON | void | `src/sdk/EU3DSDK_BIZ.ts:2532-2542` |
| `stopDrawGeometry(type:string)` / `clearGeometry(type:string)` | 同样只处理 circle/polygon，分别 deactivateCommand/clearCommand | void | 同文件 `:2544-2566` |

不要给无 callback 参数的 measureDistance/measureArea/measureHeight 添加 JS 函数并声称会得到测量值。交互完成数据与命令应答不同，参见 [events-ui.md](events-ui.md)。

## 2. 缓冲区和叠加分析

```ts
bufferAnalysis(options: any, clear: boolean, update: boolean, callback: any): void
currencyDraw(type: string, clear: boolean, callBack: any): void
```

`src/sdk/EU3DSDK_BIZ.ts:1904-1918`：bufferAnalysis 注册 callback 为 always，发送 `BufferAnalysis('bufferAnalysis', options.type, options.radius * 1000, clear, id)`。update 没有被使用；radius 被乘 1000，不能把已经是目标单位的数值再无条件传入，也不能仅凭此推断所有分析接口单位相同。clearBufferAnalysis() 删除固定图层 `bufferAnalysis`，自身 void。

`src/sdk/EU3DSDK_BIZ.ts:1961-1990`：currencyDraw 注册 always callback，发送 `CurrencyDraw('spatialAnalysis',type,clear,id)`。intersect/union/difference 各发送 `OverlayAnalysis('spatialAnalysis',操作名,false)`，均 void；topologyAnalysis 发 `TopologyAnalysis('spatialAnalysis',false)`；spatialAnalysisClear 删除固定图层，void。输入绘制类型和回调全部字段需要运行时协议，不猜枚举。

## 3. 通视、视域、洪水、挖方、天际线

| 入口 | 实际参数与命令 | 返回和限制 | 证据 |
| --- | --- | --- | --- |
| `visibilityAnalysis(type:any)` | `VisibilityAnalysis('visibleLayer',type)` | void；不是任意两点对象直传接口 | `src/sdk/EU3DSDK_BIZ.ts:1995-2004` |
| `clearVisibilityAnalysis()` | removeLayer('visibleLayer') | void | 同上 |
| `startViewer(options:any)` | `BeginView('ViewLayer',options)` | 请求 Promise；options 不在此严格定义 | 同文件 `:2319-2323` |
| `setViewerOptions(options:any)` | `SetViewerOptions('ViewLayer',options)` | 请求 Promise | 同文件 `:2324-2328` |
| `removeViewer()` | removeLayer('ViewLayer') | void | 同文件 `:2329-2332` |
| `drawRange(type:any)` | `DrawRange('flood',type,true)` | void | 同文件 `:2101-2106` |
| `floodAnalysis(options:any)` | `FloodAnalysis('flood',lowestHeight||10,highestHeight||100,speed||10,true)` | void；传 0 会被默认值替代 | 同文件 `:2107-2115` |
| `clearFloodAnalysis()` | removeLayer('flood') | void | 同文件 `:2116-2120` |
| `enableDigSurface(option:any)` | `Dig(layerName||'digLayer',depth||20,clear||true)` | void；clear=false 和 depth=0 都不能保留 | 同文件 `:1923-1929` |
| `openDigSurface(option:any)` | 将 option.coordinates 包为 Polygon 的单环，再 `DigEx(layerName,geojson,depth,clear)`；同样用 `||` 默认 | void；随后删除 spatialAnalysis 图层 | 同文件 `:1931-1952` |
| `closeDigSurface()` | `ClearLayer('digLayer')` | void；不会跟随自定义 layerName | 同文件 `:1953-1957` |
| `showSkyLine(options:any)` | `Skyline(true,options.lineWidth)` | 请求 Promise | 同文件 `:2308-2311` |
| `setLineOptions(options:any)` | 调 showSkyLine(options) | void | 同文件 `:2312-2314` |
| `clearSkyLine()` | `Skyline(false)` | 请求 Promise | 同文件 `:2315-2317` |
| `splitComparison(type:boolean)` | `SplitComparison(type)` | void | 同文件 `:1991-1994` |

这些固定图层名表明多次调用可能共享结果容器；不把它们写成可无限并行的独立分析实例。

## 4. 管线调用表

以下输入只保留源码命名，不把 any 擅自认定为标准 GeoJSON；管线属性、切线/管点数据应由管线服务或场景协议提供。以下方法均未 return 内部 Promise，实际返回 void。

| 签名 | 命令/回调 | 源码 |
| --- | --- | --- |
| `crossSectionAnalysis(layerName:string,cutline:any,csPipePoints:any,clear:boolean)` | `CrossSectionAnalysis`；实际没有 zoomToNear/callback 形参，不能照旧注释追加 | `src/sdk/EU3DSDK.ts:1440-1452` |
| `crossSectionAnalysisScreenShot(layerName:string,cutline:any,csPipePoints:any,callback:any)` | `CrossSectionAnalysisScreenShot`，once callback，图像格式未定义 | 同文件 `:1454-1461` |
| `longitudinalSectionAnalysis(layerName:string,features:any,clear:boolean)` | `LongitudinalSectionAnalysis` | 同文件 `:1469-1472` |
| `pipeTraceAnalysis(layerName:string,pipelineFeatures:any,pipepointFeatures:any,clrea:boolean)` | `TraceAnalysis`；源码 clrea 为形参拼写 | 同文件 `:1481-1484` |
| `CollisionAnalysis(layerName:string,cutline:any,collisionPipes:any,radius:number,clear:boolean)` | `CollisionAnalysis`；注释要求 collisionPipes 不含被碰撞检测的主线 | 同文件 `:1486-1497` |
| `pipelineFlowAnalysis(active:boolean)` | `PipelineFlowAnalysis` | 同文件 `:1503-1506` |
| `pipelineSoilCoverAnalysis(id:string,pipes:any,clear:boolean)` | `PipelineSoilCoverAnalysis` | 同文件 `:1514-1517` |
| `pipelineSetColor(data:any,options:any)` | `PipelineSetColor`；注释 data={Keys,Values,Color,Intensity}，options={duration} | 同文件 `:1618-1626` |
| `pipeWellEffect(pipeType:string,data:any,option:any)` | `PipewellLiquidLevel` | 同文件 `:1198-1208` |

管线专题切换 `setPipelineMode(active:boolean)` 则返回 `PipelineModeEnable` 请求 Promise，见 `src/sdk/EU3DSDK_BIZ.ts:2135-2139`。

## 5. 查询数据来源和返回

### getTerrainHeight

`async getTerrainHeight(data:any,callback:any)` 注册 once 并 `return await callMap('GetTerrainHeight', ...arguments)`。证据：`src/sdk/EU3DSDK_BIZ.ts:2357-2363`。请求数据形状和高程单位未在该签名约束；不要直接承诺返回 number 或把业务回调和 Promise 结果混同。

### queryFeature

```ts
queryFeature(params: {
  layerID: string; where?: string; geometry?: string; outFields?: string;
  outGeometry: true; pointTolorence: 0; startIndex: number;
  maxFeatures: number; sortBy: string; filterNullGeometry: boolean;
  options?: any;
}, callback: Function): any
```

`src/sdk/EU3DSDK_BIZ.ts:742-744` 实际无 return，走 QueryTask.QueryFeature，不是 callMap；sortBy/filterNullGeometry 虽在签名中，调用时对应槽位传 undefined，不能承诺生效。pointTolorence 拼写与字面量类型照源码保留，不擅自修成通用容差契约。

`src/sdk/utils/QueryUtils.ts:11-47,49-87`：先取 layerUsageConfig 或请求物理图层配置，再通过 vectorConfig、serviceID、serviceLayerID 选择配置中的服务；当前 queryMap 只登记 102 的 GeoQueryTask。`geometry` 字符串会进入源码解析逻辑，调用方应只给可信构造的数据，不传未经校验的输入。不能把该接口宣传为枚举 Unity 内全部物体。

### queryPhylayerFeatures

`queryPhylayerFeatures(params:{queryType:number,phyLayerIDs:string,queryValue:string,where:string},callback:Function)` 是业务查询，void；回调把每个物理图层下的要素转成含 attributes/geometry 的 ArcGIS 风格对象，不是直接原样 GeoJSON。证据：`src/sdk/EU3DSDK_BIZ.ts:715-740`、`src/sdk/utils/GeoJSONUtils.ts:51-61`。完整业务查询协议超出该方法的静态约束。

## 6. 最小调用模式

```js
// map 已 ready。POINT_LIMIT 和 onLineFeature 是调用方占位变量。
map.drawLine(onLineFeature, POINT_LIMIT);
// 回调提供交互结果；drawLine 返回 void，不写 await 后读取 feature。
```

`onLineFeature` 的完整结构应以目标引擎回传校验。图层删除、停用命令和清除绘制是不同操作，不将 stopDrawGeometry 等同于释放所有回调。
