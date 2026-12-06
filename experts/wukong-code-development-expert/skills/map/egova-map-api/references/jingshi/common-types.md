# 公共类型、传输和回调约定

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。路径均相对此源码仓库；只描述静态可核验行为。所有示例变量均为占位，不含真实连接或业务数据。

## 1. 类型声明不等于实际返回

`src/sdk/MapAPI.ts:5-10` 声明响应包络：

```ts
interface Result {
  code: number;
  data: any;
  message: string;
  timeStamp: string;
}
```

`src/sdk/EU3DSDK.ts:204-223` 的 `callMap(funcName: string, ...args: any[])` 虽声明 `Promise<Result>`，实际处理是：

| 分支 | Promise 行为 |
| --- | --- |
| 收到包络，`code === 0` | `resolve(data.data)`，只给内层数据；可能为空或任意形状 |
| 收到包络，`code !== 0` | `reject(data)`，拒绝值为收到的包络 |
| 120000 毫秒未完成 | `setTimeout(reject, 120000)`，通常拒绝值为 `undefined`，不是预制 Error |

不要写 `const result = await map.Point(...); if (result.code === 0) ...`。若某个命令内层数据恰好也有 `code`，其语义必须单独核实。返回包络只在通道级成立，不能把每个方法的业务回调也当成包络。

文档中的“请求 Promise”指方法确实返回 `callMap` 的 Promise；成功只说明命令响应，不自动等同于渲染、飞行或交互完成。`void` 方法忽略内部 Promise，外部 `await` 不能等待它，也不能据此捕获内部拒绝。

## 2. 参数和序列化

调用形式为 `map.callMap(COMMAND_NAME, ARG_1, ARG_2)`，不是将所有参数塞进一个对象，也不是 `map.callMap(COMMAND_NAME, [ARG_1, ARG_2])`。只有命令本来需要数组时才传数组。

证据：`src/sdk/EU3DSDK.ts:219`；WebSocket 在 `src/sdk/video/DTESocket.ts:29-41` 将参数序列化为 `data.args`，同时携带 `methodName/loadedCbId/connectionId/from`；WebRTC 在 `src/sdk/video/DTEVideo.ts:73-78` 序列化 `methodName/loadedCbId/args`。

1. 函数在 JSON 数组内变为 `null`，在对象属性中被忽略。因此不得直接向 `callMap` 传 JS 回调。
2. 标准 `Map.set` 的条目不会被这里的 `JSON.stringify` 转为字典。传 `styles = { default: STYLE }`；不要传 `new Map().set('default', STYLE)`。
3. 源码中有 `const styles = new Map(); styles['default'] = style`。这是借用了对象可枚举属性，不是使用 Map 条目，不应让 AI 模仿成 `.set`。
4. 某些方法使用 `...arguments`，默认参数声明不保证缺省参数会被补齐为传输实参；需要稳定位置时显式传布尔值和必要的 `null` 占位。数组位置的 `undefined` 会序列化为 `null`。

## 3. 回调机制与清理边界

`src/sdk/utils/CallbackUtils.ts:18-25,47-65`：注册返回数值 ID；`replaceFuncIndex` 替换实参中第一个匹配函数的位置；收到回调后按 `fun(...args)` 调用。`once=1` 在调用前删除；`always=2` 持续保留。`loadedCbId` 是命令应答回调，与公开方法的 `loadedCallback` 不是同一个概念。

`removeLayer(layerID)` 会删除该图层分组回调，见 `src/sdk/EU3DSDK.ts:542-545`；只有注册时绑定了该图层名的回调才受影响。默认分组拼写是 `defalut`，不要自行推断其归属。`clearLayer`、`clearAll`、`releaseInstance` 不等价于全局删除回调。

回调载荷按各方法定义核实：普通点常用 `(eventData, id)`；业务 `Point` 会重组业务记录；`weatherArea` 有单独的事件类型声明。事件基类只声明 `type/screenPos/worldPos`，其中位置仍为 `any`，见 `src/sdk/enums/EventType.ts:91-95`。`PointerEnter=0`、`PointerExit=1`、`PointerClick=4`，见同文件 `:8-28`；不能套用 DOM 事件结构。

## 4. 输入数据家族

| 家族 | 已核验形态 | 依据 |
| --- | --- | --- |
| `Points/Line/Area` | GeoJSON 对象，通常 FeatureCollection；geometry 分别是 Point/LineString/Polygon | `src/sdk/EU3DSDK.ts:348-370,428-443,499-511` |
| UNITY `Point(opt)` | `opt.dataSettings.data` 为业务数组，转换时固定读取 `id/x/y/z` | `src/sdk/utils/StyleConvertUtils.ts:126-158` |
| `HeatImage` 数据 | `{x:number,y:number,value:number}[]` | `src/sdk/utils/GeoJSONUtils.ts:83-93`；`src/sdk/EU3DSDK_UNITY.ts:34-38,92` |
| `TracePoint(opt)` | 业务数组转点 GeoJSON，不是线轨迹 GeoJSON | `src/sdk/EU3DSDK_UNITY.ts:119-158` |
| 服务查询 | 配置关联的物理图层/业务 usage 数据，不是自动查询所有引擎场景对象 | `src/sdk/utils/QueryUtils.ts:11-50` |

`json2GeoJSON` 的实现见 `src/sdk/utils/GeoJSONUtils.ts:4-27`：缺省字段是 `id/x/y/z`；用真值判断跳过 x 或 y 为 0 的记录；properties 直接引用业务对象，ID 缺省为索引字符串，z 缺省 0。它不转换坐标系，不接受 FeatureCollection 作为业务数组。`positionsToPolygon` 在 `:123-146` 的闭环判断用逻辑与，不能保证所有未闭合环都能自动闭合；推荐上游直接提供已闭合环。

## 5. 图层选项和样式

普通对象中未显式提供的字段，不会由 Points/Line/Area 包装方法自动补齐；这些方法直接转发 arguments。下表类型类的初始化值不等于此次调用实际发送的值，省略字段后的引擎默认行为仍需确认。证据：`src/sdk/EU3DSDK.ts:369,442,510`、`src/sdk/styles/style.ts:469-485,555-561`。

| 类型 | 已核验字段 | 源码 |
| --- | --- | --- |
| `LayerOption` | `visible=true, beginLevel?, endLevel?` | `src/sdk/option/option.ts:56-60` |
| `BaseLayerOption` | 继承 LayerOption，新增 `styleField?` | 同文件 `:62-64` |
| `IconLayerOption` | `zTest=1, styleField?, zoomPitch?, zoomLevel?` | 同文件 `:96-101` |
| `BizIconLayerOption` | `zTest?:boolean`，并有图标/模型/进度等开关；不同于普通点的数值 zTest | 同文件 `:103-124` |
| `LineLayerOption` | `styleField?, height?, clampToGround?, pitch=45` | 同文件 `:161-166` |
| `SurfaceLayerOption` | `styleField?, colorRandomType?, colors?, enableHighlight?, enableClickUplift?, pitch?, zoomLevel?` | 同文件 `:131-139` |

样式字典键由 `styleField` 指向的属性区分；具体引擎 fallback 规则尚需运行时核实。默认样式普通对象写法有调用依据：`src/sdk/EU3DSDK_BIZ.ts:2477`。字段路径不是所有类型通用：普通 PointStyle 的图标是 `url`，UNITY Point 的输入是 `styleMapping[key].markerSettings.imageUrl`。样式参考 `src/sdk/styles/style.ts:436-502,548-614` 与 `src/sdk/utils/StyleConvertUtils.ts:19-31`。

外部 `PointOpt/TracePointOpt` 来自 `egovadte_api`，不是本地旧 `types/MapOpt.ts`。导入证据 `src/sdk/EU3DSDK_UNITY.ts:13`、`src/sdk/MapAPI.ts:2`；根依赖范围为 `package.json:47` 的 `^1.4.18`，并非已确认安装版本。本文只给出实现读取的字段，不猜完整外部类型。
