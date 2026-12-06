# 模型、BIM 与构件

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。路径相对此源码仓库。模型 URL、资源 key、图层和构件标识均用占位变量，须由场景提供方给出。

## 1. 模型加载接口不是大小写别名

```ts
Add3dModel(layerName: string, features: any,
  styles: Map<string, ModelStyle>, option: ModelLayerOption,
  zoom = true, clear = true, clickCallback: any = null,
  mouseOverCallback: any = null)

add3dModel(jsonInfo: any, zoom = true, clear = true,
  options: any = null, layerName: string,
  clickCallback: any = null, mouseOverCallback: any = null,
  mouseOutCallback: any = null)
```

1. 大写版本直接发送 `Add3dModel`，第七/八参回调按 layerName/always 注册，返回 void；输入是模型点要素和样式字典。证据：`src/sdk/EU3DSDK.ts:1713-1725`。
2. 小写版本读取业务数组；json2GeoJSON 转换，按每项 id 构建 ModelStyle，取 item.modelUrl（缺省内部资源名）和 item.modelScale（缺省 10）；建立回调，把 eventType/id/floor 关联回业务记录，发送 `Add3dModel(layerName,geojson,styles,options,zoom,clear,id,id)`，也是 void。证据：同文件 `:885-923`。
3. `ModelStyle` 只定义 `url?:string, scale=10`，`ModelLayerOption` 继承 BaseLayerOption 并带 height=10，见 `src/sdk/styles/style.ts:425-428`、`src/sdk/option/option.ts:87-89`。不能据此承诺任意模型格式可加载。
4. styles 声明为 Map，但序列化应使用普通字典对象；完整说明见 [common-types.md](common-types.md)。

## 2. Prefab 和 AB

| 签名 | 实际输入和行为 | 返回 | 证据 |
| --- | --- | --- | --- |
| `addPrefabModel(layerName,jsonInfo,styles,options=undefined,zoom=true,clear=true,click=null,over=null,out=null)` | jsonInfo 实际读取 `.features`，按 properties.id 匹配；styles 为 PrefabModelStyle 字典；发送 `AddPrefabModel(...,id,id)` | void | `src/sdk/EU3DSDK.ts:925-961` |
| `addABModel(layerName,url,key,jsonInfo,options=null,zoom=true,clear=true,click=null,over=null,out=null)` | jsonInfo 为业务数组，转换为 GeoJSON；发送 `AddABModel(layerName,url,key,geojson,styles,options,zoom,clear,id,id)` | void | 同文件 `:963-993` |
| `addCIMModel(layer:string)` | 发送 `AddCimModel(layer)`，不是直接加载一个 URL | 请求 Promise | 同文件 `:1035-1038` |
| `addCIMMap(options:any)` | 发送 `AddCIMMapEx(options)`，options 需外部契约 | 请求 Promise | `src/sdk/EU3DSDK_BIZ.ts:2068-2071` |

Prefab 的回调会返回 `{eventData,eventType}`，eventData 来源 feature.properties 并补 x/y/可选 z；点击 eventType 改为 `mouseclick`。小写 add3dModel/addABModel 则直接改原记录并补 floor/eventType，两类不可互换。上述兼容模型回调没有按图层名分组，不能承诺 removeLayer 会清掉它们。

## 3. Prefab 运行态参数

```ts
setABPrefabParams(layerId: string, elementId: string,
  options: ABPrefabRuntimeOptions): Promise<Result>
setOSGPrefabParams(layerId: string, elementId: string,
  options: OSGPrefabRuntimeOptions): Promise<Result>
```

`src/sdk/EU3DSDK.ts:76-84` 分别发送 `SetABPrefabParams/SetOSGPrefabParams`，elementId 真值否则 `''`，options 真值否则 `{}`。实际 resolve 是内层 data，不是 Result 包络。空 elementId 在引擎的作用范围需确认，不擅自承诺影响整个图层。

共享类型来自 `src/sdk/option/option.ts:4-40`：

| 字段组 | 类型 |
| --- | --- |
| `visible/play/pause/loop` | boolean |
| `intensity/emissionRate/emissionRateMultiplier/startSpeed/startSize/startLifetime/simulationSpeed/duration/maxParticles/lightIntensity` | number |
| `localPosition/localRotation/localScale` | `[number,number,number]` |
| `color` | string 或 RGB/RGBA 数组 |
| `vfx/visualEffect` | Record，值为 boolean/number/string 或 2/3/4 维数字数组 |

类型提供了可传字段，不证明每个 prefab 都含对应组件，也不定义 vfx 属性名。

```js
const responseData = await map.setABPrefabParams(
  MODEL_LAYER_ID, ELEMENT_ID,
  { visible: true, play: true, localScale: [SCALE_X, SCALE_Y, SCALE_Z] }
);
```

全部大写标识是占位；模型必须已由场景或前置调用加载。

## 4. BIM 操作与拾取

| 接口 | 命令与回调 | 返回与限制 | 证据 |
| --- | --- | --- | --- |
| `BimOperation(layerID:string,BimID:string,buildingID:string,floorID:any,type:number,callback=null)` | `BimOperation`；callback 为 layerID/always | 请求 Promise；type/floorID 具体协议未知，不猜枚举 | `src/sdk/EU3DSDK.ts:764-770` |
| `BimPick(layerID:string,BimID:string,options:object,callback=null)` | `BimPick`；callback 为 layerID/always | 请求 Promise；options 不自动等于所有空间查询条件 | 同文件 `:772-778` |
| `bimOperation(layerID,BimID,type,threshold,edgeWidth,floorIndex,callback?)` | 调用行已注释，无引擎命令 | 空兼容实现，返回 `{}`，不得推荐 | `src/sdk/EU3DSDK_BIZ.ts:465-469` |
| `bimPick(layerID,BimID,x:number,y:number,callback?)` | 转为 `BimPick(layerID,BimID,{x,y},callback)` | 返回 `{}`，不是 BimPick 的 Promise | 同文件 `:471-475` |
| `registerPickupFunc(clickCallback:Function,highLight=true,highLightColor='',type=0)` | `RegisterPickupFunc`；always、默认分组 | 请求 Promise；载荷未声明完整结构 | `src/sdk/EU3DSDK.ts:755-762` |
| `clearPickupFunc(type=0)` / `clearModelHighLight()` | 同名首字母大写命令 | 请求 Promise；源码有运行时暂缺对应函数注释；不等于删除本地全部注册 | 同文件 `:796-805` |

`identifyPart(isRenderId:boolean,mouseClickCallBack=null,layerId='',isAlwaysCallback=false,option:IdentifyPartOption|null=null)` 注册 always 中间回调；当引擎回调仅携带一个实参且 isAlwaysCallback=false 时，中间回调不向业务回调转发；这不是检查 identifyPart 调用时的参数数量。最后发送 `IdentifyPart(arguments[0],arguments[1],layerId,option)`，isAlwaysCallback 只用于浏览器过滤，不作为第五个命令实参。证据：`src/sdk/EU3DSDK.ts:1050-1062`。显式传回调槽位，不依赖省略参数时的替换行为。

IdentifyPartOption 声明 `isClip=false,multiSelectionHighlight=false,highlightByBusiness=false`，见 `src/sdk/option/option.ts:200-204`。`setIdentifyPartSelectionStyle(styleType:number,options:any)` 发 `IdentifyPartSelectionStyle`；`identifyPartSelection()` 发送 `IdentifyPartSelection` 命令，均请求 Promise，见 `src/sdk/EU3DSDK.ts:1066-1076`。

## 5. 轮廓、高亮和容差

| 调用 | 命令/返回 | 证据 |
| --- | --- | --- |
| `set3DTilesOutline(layerId,showOutline,outlineColor,outlineWidth)` | `Set3DTilesOutline`，请求 Promise | `src/sdk/EU3DSDK.ts:86-89` |
| `setLayerOutline(layerId,showOutline,outlineColor='')` | `SetLayerOutline`，请求 Promise | 同文件 `:91-94` |
| `activeABElementHighlight(layerId,options)` | `ActiveABElementHighlight`，请求 Promise；补 color 和 intensity（`||` 默认，0 不保留） | `src/sdk/EU3DSDK_BIZ.ts:2379-2383` |
| `deactiveABElementHighlight(layerId)` | `DeActiveElementHighlight`，请求 Promise | 同文件 `:2410-2412` |
| `changeModelTolerance({name,tolerance})` | `ChangeModelTolerance(name,Number(tolerance))`，请求 Promise | 同文件 `:2259-2264` |
| `getModelTolerance({name,callBack})` | 注册 always，`GetModelTolerance(name,id)`，请求 Promise；注意 callBack 拼写 | 同文件 `:2265-2275` |
| `clickLayerElement(layerName,id,options)` | `ClickLayerElement(layerName,id,options?.heading,options?.pitch,options?.roll,options?.offset)`，void | `src/sdk/EU3DSDK.ts:1013-1016` |

## 6. 建筑表现入口

`BuildingGrow(id:string,duration:number,options:object,random:boolean,type:number)`、`BuildingRelationInit(propertyTable:object,colorTable:object,idField:string,valueField:string,isSorted:boolean)`、`BuildingRelationEnable(enableBuildingRelation=true)`、`BuildingRelationDisable()` 均返回对应同名命令的请求 Promise，见 `src/sdk/EU3DSDK.ts:791-794,1018-1031`。

小写 buildingGrow 会转换属性后返回 `{}`，小写 buildingRelation 三接口也丢弃大写的 Promise 后返回 `{}`，见 `src/sdk/EU3DSDK_BIZ.ts:477-489,1852-1868`。优先用与输入结构和返回需求一致的接口，不合并为“旧命名别名”。
