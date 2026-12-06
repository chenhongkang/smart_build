# 视角、地图模式与图层状态

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。源码定位相对此仓库。占位坐标/图层由接入方提供；请求 Promise 的结果规则见 [common-types.md](common-types.md)。

## 1. FlyTo 不返回内部请求

```ts
async FlyTo(
  x: number, y: number, height?: number,
  heading?: number, pitch?: number, roll?: number,
  duration?: number, callback?: Function,
  lerpCount?: number, easeType?: number
)
```

`src/sdk/EU3DSDK.ts:229-236` 注册第八参 callback 为 once，并将该位置替换为 ID，再调用 `callMap('FlyTo', ...arguments)`，但没有 return/await。因此外部得到 `Promise<void>`，很快完成，不代表收到命令响应或飞行结束；内部请求失败也不由这个 Promise 传出。

飞行回调的实际触发语义需引擎核实，SDK 只保证注册与传输。不要把 callback 放在第七参 duration 的位置。

小写 `flyTo(x,y,height,heading,pitch,roll,duration?,callback?,lerpCount?,easeType?)` 调用大写后直接返回 `{}`，见 `src/sdk/EU3DSDK_BIZ.ts:460-463`。`flyToPoint(x,y,height)` 和 `flytoPosition(lon,lat,height)` 均返回 void，见 BIZ `:491-494`、基类 `:1081-1084`。大小写不是等价返回契约。

## 2. zoomToLayer 的两个重载

```ts
zoomToLayer(layerName: string, options?: ZoomToLayerOptions | null): any;
zoomToLayer(layerName: string, minHeight?: number, durationTime?: number,
  pitch?: number, zoomLevel?: number, completeCb?: any): any;
```

证据：`src/sdk/EU3DSDK.ts:53-62,995-1011`。

| 对象字段 | 归一化优先级/默认 |
| --- | --- |
| `minHeight` | 缺省 -1 |
| `durationTime / duration` | 前者空值时取后者，最终默认 1 |
| `pitch / zoomPitch` | 前者空值时取后者，最终默认 45 |
| `zoomLevel` | 缺省 -1 |
| `completeCb / callback` | 前者空值时取后者，最终 null |

两个分支均发送 `ZoomToLayer(layerName,minHeight,durationTime,pitch,zoomLevel,completeCb)` 并返回请求 Promise。实现没有注册 `completeCb`，所以不得传 JS 函数并承诺完成回调。推荐省略两个回调字段，仅处理命令响应。

```js
const responseData = await map.zoomToLayer(LAYER_ID, {
  minHeight: MIN_HEIGHT, durationTime: DURATION,
  pitch: PITCH, zoomLevel: ZOOM_LEVEL
});
```

所有大写变量是占位；`responseData` 不保证是 Result 包络，也不保证是相机位置。

## 3. 其它视角与相机

| 签名 | 命令/实际返回/限制 | 源码 |
| --- | --- | --- |
| `centerAndZoom(x:number,y:number,level:number,heading:number,pitch:number,options:any=null)` | `CenterAndZoom(x,y,level,heading,pitch,duration,options)`；duration 真值则用其值，否则 1；useTerrainHeight 空值时设 true；请求 Promise | `src/sdk/EU3DSDK.ts:626-633` |
| `zoomToLevel(level:number,callback:any=null)` | `ZoomToLevel`；once callback；请求 Promise | 同文件 `:617-624` |
| `GetPosition(callback:any)` | async，once callback，return await 请求 Promise；回调字段不能凭名字猜 | 同文件 `:247-253` |
| `zoomToExtent(xMin,yMin,xMax,yMax,duration,pitch,callback)`，前六参 number | `ZoomToExtent`；void；callback 未注册，不能直接传函数 | 同文件 `:1593-1596` |
| `getMapExtent(callback:any,duration:number=1)` | `GetMapExtent`；once callback，void；注释形态为 `{west,south,east,north}`，未做浏览器侧转换 | 同文件 `:1598-1616` |
| `flyToOriginalPosition()` | `FlyToOriginalPosition`；void | 同文件 `:810-813` |
| `flyToLayer(data:any)` | `ZoomToLayer(data.name)`；请求 Promise | `src/sdk/EU3DSDK_BIZ.ts:2097-2100` |
| `zoomIn()/zoomOut()` | 取本地相机缓存 level 加/减 1，再 zoomToLevel；void | 同文件 `:1869-1892` |
| `setCameraConfig(options:any)` | 空实现，void；不能生成有效相机配置调用 | `src/sdk/EU3DSDK.ts:876-879` |
| `setCameraControllerOption<T>(options:Record<string,T>)` | `SetCameraControllerOption`；请求 Promise；键名仍需引擎配置依据 | `src/sdk/EU3DSDK_BIZ.ts:2365-2371` |
| `startLoopView(rotateTime=60)` / `setLoopViewStart(delayTime:number,period:number)` | 生成 AutoRotateConfig，速度分别为 360/rotateTime、360/period；void | `src/sdk/EU3DSDK.ts:721-735` |
| `setAutoRotateOptions(rotateConfig:AutoRotateConfig)` | `SetAutoRotateOptions`；void | 同文件 `:1148-1151` |

## 4. 地图模式

`show2dMode(callback=null)`、`show3dMode(callback=null)` 发送 `ChangeMapMode`，附 MapMode.D2/D3 并注册 once 回调，返回请求 Promise。证据：`src/sdk/EU3DSDK.ts:737-753`。

`getMapMode(callback)` 注册 once，发送 `GetMapMode`，自身 void；注释返回值是 `"2D" / "3D"`，见同文件 `:1628-1639`。兼容 `showGlobe2dMode/showGlobe3dMode` 调用对应模式切换后返回 `{}`，见 `src/sdk/EU3DSDK_BIZ.ts:211-221`。

## 5. 图层状态与清理

| 签名 | 命令与返回 | 清理/参数差异 | 源码 |
| --- | --- | --- | --- |
| `SetLayerVisible(layerID:string,visible:boolean)` | `SetLayerVisible`，请求 Promise | 位置参数 | `src/sdk/EU3DSDK.ts:533-535` |
| `setLayerVisible(options:any)` | `SetLayerVisible(options.name,options.visible)`，请求 Promise | 对象参数，非大写别名 | 同文件 `:1042-1046` |
| `SetLayersVisible(layerIds:string[],visible:boolean)` | `SetLayersVisible`，请求 Promise | 数组 | 同文件 `:634-637` |
| `showLayer(id)/hideLayer(id)` | 调 SetLayerVisible，返回请求 Promise | 同时处理 DOM 信息窗显隐 | `src/sdk/EU3DSDK_BIZ.ts:252-262` |
| `removeLayer(layerID:string)` | `RemoveLayer`，请求 Promise | 先移除该 layerID 分组回调 | `src/sdk/EU3DSDK.ts:542-545` |
| `clearLayer(id:string)` | `ClearLayer`，返回 `{}` | 同时移除信息窗，特定建筑图层停止识别；未删除该组回调 | `src/sdk/EU3DSDK_BIZ.ts:264-272` |
| `clearAll()/clearAllGraphics()` | `ClearAll`，请求 Promise | 重置信息窗，未全清 CallbackManager | 同文件 `:691-705` |
| `setLayerAlpha(options)` | `SetLayerAlpha(name,alpha,duration)`，请求 Promise | 参数键来自 options | 同文件 `:2297-2300` |
| `setLayerAlphaByTag(options)` | `SetLayerAlphaByTag(tag,alpha,duration)`，请求 Promise | 不与按 name 的接口混用 | 同文件 `:2303-2306` |
| `clearLayerElement(layerId,selectFlag)` | `ClearLayerElement(layerId,selectFlag[0])`，请求 Promise | 仅传第一个选择标识 | 同文件 `:2254-2257` |
| `changeLayerHeight(layerNames:string[],height:number)` | 逐项 `ChangeLayerHeight`，void | 不是聚合 Promise | 同文件 `:274-280` |
| `getLayerTree(callback=null)` | `GetLayerTree`，void | always 回调，树结构 any，勿猜字段 | `src/sdk/EU3DSDK.ts:1251-1258` |
| `getLayerNamesByTag(tag:string,callback:any)` | `GetLayerNamesByTag`，void | once，注释为图层名数组 | 同文件 `:1641-1653` |

`getLayerVisiableLevel(id,callback)` / `setLayerVisiableLevel(id,beginLevel,endLevel,callback=null)` 的拼写就是 Visiable；发送命令却是 `GetLayerVisibleLevel/SetLayerVisibleLevel`，均 async 返回请求 Promise。前者旁边有“暂时晶石内未有对应函数”注释，不能保证运行时支持。证据：`src/sdk/EU3DSDK.ts:673-688`。
