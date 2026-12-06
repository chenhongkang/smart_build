# 天气、环境、特效与视频

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。源码路径相对此仓库。所有资源、坐标和图层变量均为占位；数据必须来自授权场景。返回约定见 [common-types.md](common-types.md)。

## 1. weatherArea：天气区域

```ts
weatherArea(layerID: string, geojson: object,
  styles: Map<string, WeatherAreaStyle> | Record<string, WeatherAreaStyle>,
  options: WeatherAreaLayerOption | undefined = undefined,
  zoom = true, clear = true,
  clickCallback: ((eventData: WeatherAreaEventData, elementId: string) => void) | null = null,
  loadedCallback: (() => void) | null = null,
  mouseOverCallback: ((eventData: WeatherAreaEventData, elementId: string) => void) | null = null,
  mouseOutCallback: ((eventData: WeatherAreaEventData, elementId: string) => void) | null = null)
```

实现 `src/sdk/EU3DSDK.ts:445-475`：发送 `WeatherArea`，返回请求 Promise，四个回调均按 layerID/always 注册。注意第八参是 loaded，第九/十参才是 over/out；不能复制 Points 的回调顺序。

1. 输入为区域 GeoJSON，样式建议普通对象字典。
2. WeatherAreaStyle 可选字段：`AreaStyle/HighlightStyle/WeatherType/BoundaryGlowColor/BoundaryInnerGlowWidth/AreaEmission/AreaCenterRadius/AreaFalloff`，大小写不可改成驼峰猜测。WeatherType 联合中包含 bigWind/rain/highTemperature/snow/hail/bigRain/convective，同时允许 string，不等于任意字符串都有资源。证据：`src/sdk/styles/style.ts:106-124`。
3. WeatherAreaEventData 只声明 `type:any,screenPos:any,worldPos:any`，不能凭名字猜位置单位/维度。见同文件 `:126-130`。
4. WeatherAreaLayerOption 字段包括 `styleField/weatherField/weatherLevelField`，以及 `enableHighlight=true,enableClickUplift=false,followTerrainHeight=true,zoomPitch=45,zoomLevel=-1`，边界线/悬浮窗/图标大小等更多字段见 `src/sdk/option/option.ts:219-243`。这是类型默认，不保证普通空对象经运行时补出全部默认。

## 2. securityAlert：安全告警图层

```ts
securityAlert(layerID: string, geojson: any, styles: any, option: any,
  zoom: boolean = true, clear: boolean = true,
  clickCallback: any = null, mouseOverCallBack: any = null,
  mouseOutCallBack: any = null, loadedCallback: any = null)
```

`src/sdk/EU3DSDK.ts:1917-1939`：命令 `SecurityAlert`，请求 Promise；四个回调按 layerID/always 注册，顺序与 Points 相同。此处 styles/option/geojson 都是 any，浏览器封装未声明专属告警样式 schema；不得自造 severity/alarmId 等必填字段。示例可采用经项目协议确认的 `ALERT_GEOJSON/ALERT_STYLES/ALERT_OPTIONS` 占位数据。

## 3. scanRing 与 scanLine

```ts
scanRing(enable: true, param: ScanRingParam[]): void
scanLine(enable: true, param: ScanLineParam): void
```

`src/sdk/EU3DSDK.ts:1327-1340` 分别发送 `ScanRing/ScanLine`，均未 return。enable 的类型是字面量 true，不是 boolean；工具箱却调用 `scanRing(false,[])`、`scanLine(false,{})`，见 `src/sdk/utils/ToolBox.js:4673,4743,4755`。必须说明声明与实际工具箱用法冲突；JS 工具箱这样使用不意味着 TypeScript 声明允许 false，也不证明所有运行时版本都支持关闭。不要通过强制断言把冲突隐藏成标准调用。

ScanRingParam 是数组元素对象，字段来自 `src/sdk/effects/ScanRingParam.ts:1-60`：

| 字段 | 类型/构造默认 |
| --- | --- |
| `worldCenter` | number[]，初始空数组；实际中心点由场景提供 |
| `maxRadius` | number，2000 |
| `ringWidth` | number，100 |
| `scanSpeed` | number，0.3；注释次/秒 |
| `ringColor` | string，颜色字符串 |
| `scanCount` | number，1 |
| `ringType` | In=0、Out=1、Inout=2；默认 In |
| `visibleRingCount` | number，1 |

最小调用形状是 `map.scanRing(true, [SCAN_RING_PARAM])`，不是 `map.scanRing(true, SCAN_RING_PARAM)`。SCAN_RING_PARAM 为符合上述字段的占位对象。

## 4. 环境与透明度

| 签名 | 命令/实际行为 | 返回 | 源码 |
| --- | --- | --- | --- |
| `changeWeather(option:any)` | 按 option.type 映射 WeatherSwitch 的数值参数 | void | `src/sdk/EU3DSDK_BIZ.ts:2072-2088` |
| `Time(time:number,duringTime:number)` | `Time` | 请求 Promise | `src/sdk/EU3DSDK.ts:297-299` |
| `EffectToggle(type:number)` | `EffectToggle`，枚举需引擎说明 | 请求 Promise | 同文件 `:293-295` |
| `sunshineAnalysis(time:any)` | `SetTimeOfDay(time)` | void | `src/sdk/EU3DSDK_BIZ.ts:1919-1922` |
| `closeSunshineAnalysis(enable:boolean)` | `EnableSunlight(enable)`；不是无参关闭方法 | 请求 Promise | 同文件 `:2414-2416` |
| `setTerrainAlpha(alpha:number)` | `SetTerrainAlpha` | 请求 Promise | 同文件 `:2121-2124` |
| `SetTerrainAlpha(alpha:number)` | 调小写后不 return | void | 同文件 `:2126-2129` |
| `setEgovaAlpha(alpha:number)` | `SetEgovaAlpha` | 请求 Promise | 同文件 `:2131-2134` |
| `setAutoTerrainAlpha(opt:any)` | `SetAutoTerrainAlpha`，opt 透传 | 请求 Promise | 同文件 `:2141-2144` |
| `onUndergroundModel(alpha:number,distance:number)` | distance 真值时 `SetControllerOption('minHeight',distance)`，再设地形透明 | void | 同文件 `:2146-2150` |
| `offUndergroundModel()` | `OffUndergroundModel`，再 setTerrainAlpha(1) | void | 同文件 `:2151-2154` |
| `setSkyBox(key:any)` | key 为源码特殊物理天空盒标识时 `SetSkybox('',4)`，否则 `SetSkybox(key,1)` | 请求 Promise | 同文件 `:2281-2287` |
| `resetSkyBox()` | `ResetSkybox` | void | 同文件 `:2292-2295` |
| `setVolumeCloudActive(enabled:boolean)` | `SetVolumeCloudActive` | 请求 Promise | 同文件 `:2352-2355` |

天气映射为 clear→0、sunny→1、overcast→2、cloudy→4、fog→5、rain→6、snow→7、lightRain→8、lightSnow→9、storm→10；未知值回落 0。这里只描述已实现的映射，不套用其他地图引擎天气枚举。

## 5. 其它特效与视频的关键边界

| 接口 | 命令/数据边界 | 返回 | 源码 |
| --- | --- | --- | --- |
| `showGasSpread(layerName,params:GasSpreadParam[],option,zoom=true,clear=true)` | 业务点数组转 GeoJSON、构造 styles 数组，发送小写 `showGasSpread` | void | `src/sdk/EU3DSDK.ts:1533-1543` |
| `activeGasSpread(layerName,active,elementIndex=-1)` | `ActiveGasSpread` | void | 同文件 `:1552-1555` |
| `videoFusion(layerName,features,styles,option,zoom=true,clear=true,loadedCallback=null)` | `VideoFusion`；loadedCallback 没有注册，不能直接传函数并承诺加载通知 | void | 同文件 `:1557-1570` |
| `geoFence(layerName,features,styles,option=undefined,zoom=true,clear=true)` | `GeoFence`，注释要求围栏多边形 | void | 同文件 `:1674-1686` |
| `circleRingEffect(layerName,features,styles,option=undefined,zoom=true,clear=true)` | `CircleRingEffect`，注释为点位，styles 是字典 | void | 同文件 `:1688-1700` |
| `addWindField(layerName,json:string,style=undefined,option=undefined,zoom=false)` | `AddWindField`，json 声明为字符串，不是通用 FeatureCollection | void | 同文件 `:1727-1738` |
| `addContour(layerName,json:string,style=undefined,option=undefined,zoom=false)` | `AddContour`，独立于 contour 开关 | void | 同文件 `:1740-1751` |
| `contour(enable:boolean)` | `Contour` | void | 同文件 `:1669-1672` |
| `setWireframeMode(active:boolean,style:WireframeStyle)` | `SetWireframeMode` | void | 同文件 `:1660-1663` |
| `VLCPlayVideo(videoPath:string,repeat:boolean)` | `VLCPlayVideo`，资源由目标运行时解析 | 请求 Promise | 同文件 `:639-642` |
| `playLayerAnimation(layerName,animationName,restore=false)` | `PlayLayerAnimation` | void | 同文件 `:1578-1581` |
| `setVideoSize(width:number,height:number)` | `SetVideoSize` | void | 同文件 `:1158-1161` |
| `switchTheme(themeConfig:any)/resetTheme()` | `SwitchTheme/ResetTheme`，配置不猜全 | void | 同文件 `:1163-1171` |
| `addFullScreenCustomPassLayer(layerID,style:RainCustomPassStyle,options:FullScreenCustomPassLayerOption)` | `AddFullScreenCustomPassLayer` | void | 同文件 `:1947-1950` |

videoFusion 的源码注释明确 features 为点 GeoJSON，properties 包含 `id/Heading/Pitch/Roll/HFOV/VFOV/VideoUrl`，见 `src/sdk/EU3DSDK.ts:1560`。这里只能据此构建传入字段，不能承诺任意流协议可播放；VideoUrl 必须为占位资源，不携带真实凭证。

## 6. 屏幕空间灯光

`addSpotLight(id:string,option:ScreenSpaceSpotLightOption)`、`updateSpotLight(id,option)`、`removeSpotLight(id)`、`clearSpotLights()`、`setSpotLightVisible(id,visible:boolean)` 分别返回 `AddSpotLight/UpdateSpotLight/RemoveSpotLight/ClearSpotLights/SetSpotLightVisible` 请求 Promise。当前继承覆盖实现见 `src/sdk/EU3DSDK_BIZ.ts:2385-2408`。

类型 `src/sdk/option/option.ts:42-54`：必需 longitude/latitude/radius，皆 number；可选 height/innerRadius/intensity/pulseSpeed/pulseRange 为 number，color 为 string，pulse/visible 为 boolean。不把它写成无参数的开灯方法，也不擅自转换坐标系。
