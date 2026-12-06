# 事件、UI 和信息窗

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。路径相对此源码仓库。示例变量是占位；不生成真实页面地址、凭证或业务记录。

## 1. 回调和 Promise 是两个通道

`src/sdk/EU3DSDK.ts:204-223` 的命令 Promise 使用独立应答 ID；公开方法里的事件/loaded 回调则另行注册。二者不能混用。`src/sdk/utils/CallbackUtils.ts:18-65` 定义 once/always 和位置替换；只有方法明确注册了回调，JS 函数才会转为 ID。

| 方法 | 是否注册函数 | 使用限制 |
| --- | --- | --- |
| Points/Line/Area/weatherArea/securityAlert | 是，按图层名、always | 各方法回调位置不同，不能套一个模板 |
| FlyTo | 是，once | 外层 Promise 不等待请求，更不等于飞行完成 |
| zoomToLayer 的 completeCb | 否 | 不传函数并承诺完成通知 |
| zoomToExtent 的 callback | 否 | 不据其形参名认为回调可用 |
| videoFusion 的 loadedCallback | 否 | 不直接传 JS 函数 |

证据依次见 `src/sdk/EU3DSDK.ts:348-475,499-511,1917-1939,229-236,995-1011,1593-1596,1567-1570`。

## 2. 鼠标取点

```ts
startIdentify(callback: any, button = InputButton.Left)
stopIdentify()
addMouseEvent(id: any, callback: any, obj: any, button = InputButton.Left): any
removeMouseEvent(id: any): any
```

1. startIdentify 以 `activeCommand(POINT_SELECT,{button},queryCallback)` 开始取点，把 `(screenPos,worldPos)` 转成 `longitude,latitude` 逗号拼接字符串回调，返回请求 Promise。证据：`src/sdk/EU3DSDK.ts:707-713`。
2. addMouseEvent 使用同一 POINT_SELECT 命令，但业务回调形状为 `{position:{latitude,longitude,height}}`，height 缺省 0；id/obj 没有用于建立独立监听键。证据：`src/sdk/EU3DSDK_BIZ.ts:184-197`。
3. removeMouseEvent 忽略 id，发送 `DeactivateCommand(POINT_SELECT)`，返回请求 Promise，不能把它描述为按 ID 精确移除某个 JS 监听。证据：BIZ `:201-204`。
4. stopIdentify 还调用 identifyPart(false)，之后返回 DeactivateCommand 请求 Promise；未显式删除这些 CallbackManager 注册。证据：基类 `:715-719`。

```js
// map 已 ready；handleCoordinateText 是接入方回调占位。
await map.startIdentify(handleCoordinateText);
// 此处 await 只等待命令应答，取点结果稍后交给 handleCoordinateText。
```

## 3. 相机事件和缓存

| 方法 | 实际行为 | 返回/数据来源 | 源码 |
| --- | --- | --- | --- |
| `getCameraMes(callback:any)` | 立即 callback(this.cameraInfo) | void；本地缓存，不是本次引擎查询 | `src/sdk/EU3DSDK_BIZ.ts:133-147` |
| `addCameraEvent(id:string,type:string,callback:any)` | callback 存在时注册 always，`AddCameraEvent(id,type,action)` | 请求 Promise，type 值需引擎契约 | 同文件 `:163-170` |
| `removeCameraEvent(id:string,type:string,callback:any)` | callback 存在时仍新注册 always，`RemoveCameraEvent(id,type,action)` | 请求 Promise；未按原函数删除本地注册，勿保证无残留 | 同文件 `:172-179` |

cameraInfo 字段 longitude/latitude/height/heading/pitch/roll/level，由引擎 result 数组的 0..6 位置写入；同文件 `:40-48,133-142`。registerCameraFunc 为内部初始化流程，不能把原始数组回调和 getCameraMes 的对象混淆。

`getModelClickMes()` 只返回 `{}`，`addModelClickEvent()` 为空，见 `src/sdk/EU3DSDK_BIZ.ts:206-209,2334-2336`；不能推荐为已实现的模型点击监听接口。模型拾取应按 [model-bim.md](model-bim.md) 选择。

## 4. 通用命令

`activeCommand(type:CommandType,options:any,callback:Function)` 注册默认分组 always 回调并返回 ActiveCommand 请求 Promise；deactivateCommand/clearCommand 分别发 DeactivateCommand/ClearCommand。证据：`src/sdk/EU3DSDK.ts:691-705`。

`src/sdk/enums/CommandType.ts:1-11` 顺序为 NO_ACTION=0、DRAW_POINT=1、DRAW_LINE=2、DRAW_PIPELINE=3、DRAW_POLYGON=4、POINT_SELECT=5、BIM_SELECT=6、DRAW_CIRCLE=7、DRAW_RECT=8。这些数值仅对该源码基线成立。优先使用已确认导入的枚举或高层方法，不假定全局存在 `CommandType`。

## 5. 工具箱

`showToolBox(style:any): void` 销毁旧工具箱后创建新的 ToolBox；已读取 style.weatherToolEnable、style.interestPointSearchEnable，后者可识别 boolean true 或字符串 true；内部事件使用 eventSetting.clickCallBack。`addCustomTool(options:any): void` 直接调用 this.toolBox.addCustomTool，因此应先创建工具箱，options 结构需继续读取工具箱实现，不能靠 any 编造图标和 callback 字段。证据：`src/sdk/EU3DSDK.ts:255-287`。

初始化链的工具箱样式还来自系统配置 right/bottom/pipeLayerTreeOnly 等，见同文件 `:165-172`；不要把这些自动配置误写为 showToolBox 的严格完整接口。

## 6. 信息窗、卡片和嵌入 HTML

| 签名 | 实现/数据 | 返回 | 证据 |
| --- | --- | --- | --- |
| `showInfoWindow(layerID:string,jsonInfo:any,clear:true,callback:any=null)` | `ShowInfoWindow(layerID,jsonInfo,clear,id)`；中间回调更新光标，只把 mouseclick 转交调用方 | void；clear 声明是字面量 true | `src/sdk/EU3DSDK_BIZ.ts:1146-1160` |
| `InfoCard(layerID,geojson,styles,options=undefined,zoom=true,clear=true,click=null,over=null,out)` | `InfoCard`；三个 always 图层回调，最后 out 形参没有默认值 | 请求 Promise | `src/sdk/EU3DSDK.ts:301-316` |
| `embeddedHtml(layerID,geojson,embeddedHtml:string,cssUrlHead:string,zoom=true,clear=true,callback=null,loadedCallback=null)` | `EmbeddedHtml`；两个 always 图层回调；geojson 直传 | void | 同文件 `:1183-1196` |
| `createEmbeddedHtml(layerID,jsonInfo,embeddedHtml,cssUrlHead,zoom,clear,callback=null,loadedCallback=null)` | 业务数组经 json2GeoJSON 再调用 embeddedHtml | void | `src/sdk/EU3DSDK_BIZ.ts:768-772` |
| `createInnerHtml(jsonInfo,zoom,clear,tagName,callback:Function)` | 先 getTerrainHeight，后 infoManager.create；回调 layer.getIDs() | 同步返回 true，不是完成状态 | 同文件 `:752-766` |

createInnerHtml 依赖信息窗管理器，而初始化只在 DTEVideo 分支创建它，见 `src/sdk/EU3DSDK_BIZ.ts:101-126`。不要承诺 WebSocket-only 接入支持全部 DOM 信息窗操作。

HTML、CSS 和图片仅接收接入方授权且可信的占位内容；禁止把未经转义的外部文本直接拼接成 HTML。这里不提供内网页面、登录凭证或可访问业务页面样例。

## 7. 停止与释放边界

removeLayer 只删除匹配该图层组的回调；默认组、相机注册、兼容模型注册未必归该图层。deactivateCommand 不等于 CallbackManager 的 removeCallback。releaseInstance 显式处理 toolbox/video，不全清所有事件，见 `src/sdk/EU3DSDK.ts:197-202,542-545`。需要主代理在目标页面检查重入、重复订阅、销毁后的回调与全局 window.funCallback 冲突。
