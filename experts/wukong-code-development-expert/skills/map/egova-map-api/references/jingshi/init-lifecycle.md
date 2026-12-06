# 初始化与生命周期

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。路径相对此源码仓库；服务地址、配置和 DOM 容器均使用占位变量。

## 1. 选择正确入口

`package.json:6-11` 的 `build:sdk-unity` 使用 `src/sdk/Main.ts`，`build:sdk` 使用 `src/sdk/EU3DSDK_WK.ts`。这是入口信息，不是要求执行构建命令。根版本 `0.1.0` 不是产品版本。

```ts
Main.getInstance(
  container: any,
  callback: Function | null,
  config: any,
  type: string | null,
  params: any,
  context: any
): EU3DSDKUNITY
Main.releaseInstance(map: EU3DSDKUNITY): void
```

证据：`src/sdk/Main.ts:6-19`。`getInstance` 同步创建并返回实例，不返回 ready Promise。业务调用放在 callback 中；不要写 `await Main.getInstance(...)` 并以为已连接。Main 的默认导出如何挂载到 UMD 全局取决于实际产物；示例用已确认解析到 Main 的 `SDK_ENTRY` 占位，不猜 `window.EU3DSDK.default`。

## 2. 参数与 ready 链

| 参数 | 当前实现可确认用途 |
| --- | --- |
| `container` | DOM 容器，传给视频和信息窗层 |
| `callback` | 构造链中以 `callback(this)` 调用 |
| `config` | 可读取 `tokenInfo.tokenType/token` 与 `mapconfig3D.config`；不据此定义全量 config |
| `type/params` | 构造链透传；已核对构造段未用于选择视频连接 |
| `context` | 实际为 VideoConfig，由其 `connectionType` 决定连接方式 |

证据：`src/sdk/EU3DSDK_BIZ.ts:61-130`。

```ts
interface VideoConfig {
  globeServerURL?: string;
  EU3DServerURL: string;
  width?: number;
  height?: number;
  connectionType?: string;
  connectionId?: string;
}
```

类型证据：`src/sdk/video/videoConfig.ts:1-17`。`EU3DServerURL` 是晶石服务入口；`globeServerURL` 可选，用于业务/GIS 配置请求，不可互换。

1. `initVideo` 创建 CallbackManager，注册 `window.funCallback` 和消息入口；`connectionType === 'websocket'` 使用 DTESocket，否则使用 DTEVideo，见 `src/sdk/EU3DSDK.ts:135-195`。
2. 通道打开后先 `getSysConfig`，期间还调用 `getUserConfig`。若开启入场动画，通过其回调再进入 mapLoaded；见同文件 `:149-158,815-853`。
3. 无 globeServerURL 时，创建信息窗管理器（仅 DTEVideo 分支）、注册相机回调，然后 `callback(this)`。有 globeServerURL 时，还请求业务系统配置，可能继续读取 `mapconfig3D.config`，见 `src/sdk/EU3DSDK_BIZ.ts:73-127`。
4. callback 不提供统一的失败参数；不能凭浏览器 SDK 推断所有初始化失败都会调用它。
5. WebSocket 模式只调用接口、不承载视频，见 VideoConfig 的注释；不要承诺 DOM 信息窗在此模式可用。

`src/sdk/video/DTEBase.ts:13-26` 会由服务 URL 派生 WebSocket 路径和协议，并以新 UUID 覆写 `config.connectionId`；声明里有此字段不代表传入的固定 ID 会被保留。

## 3. 最小接入

以下变量必须由接入方提供：`SDK_ENTRY` 为 Main 导出，`MAP_CONTAINER` 为有尺寸的 DOM 元素，`EU3D_SERVER_URL` 为授权服务地址。`reportError` 是调用方错误处理函数。

```js
const instance = SDK_ENTRY.getInstance(
  MAP_CONTAINER,
  readyMap => {
    readyMap.SetLayerVisible(LAYER_ID, true).catch(reportError);
  },
  null,
  null,
  null,
  { EU3DServerURL: EU3D_SERVER_URL, connectionType: 'webrtc' }
);
// instance 已创建，但业务调用仍应等上面的 callback。
```

不在示例中放 token、完整服务地址或真实场景 ID。如使用服务查询能力，再明确添加 `globeServerURL: GLOBE_SERVER_URL` 及接入方需要的授权配置。

## 4. callMap 与配置接口

| 接口 | 实际行为、返回 | 证据 |
| --- | --- | --- |
| `callMap(funcName, ...args)` | 位置传参；成功 resolve 内层 data，失败 reject 包络，120 秒超时 reject(undefined) | `src/sdk/EU3DSDK.ts:204-223` |
| `getSysConfig(callback: Function)` | `GetSysConfig` 命令回调写入 sysConfig，再调用 getUserConfig；自身返回请求 Promise，不等同于后续配置加载链完成 | 同文件 `:815-827` |
| `getUserConfig(callback: Function): Promise<void>` | GET 服务基址加 `/configJson`；写入 userConfig，覆盖部分工具箱设置，callback 无参数，随后 resolve() | 同文件 `:830-853` |
| `updateUserConfig(data:any): void` | POST 服务基址加 `/saveConfig`，修改远端配置和部分本地 UI；不是仅本地 setter | 同文件 `:856-875` |
| `restoreInitConfig(): void` | 重置信息窗管理器后发送 `RestoreInitConfig`；未 return 内部 Promise | `src/sdk/EU3DSDK_BIZ.ts:707-713` |

本任务不执行任何上述远端读写。接入方需自行核实权限和服务契约。通道/业务回调详情见 [common-types.md](common-types.md)。

## 5. 释放

`SDK_ENTRY.releaseInstance(instance)` 或 `instance.releaseInstance()` 返回 void。`src/sdk/EU3DSDK.ts:197-202` 只显式销毁 toolbox、置空 toolbox、调用 `video?.stopVideoPlay()`；没有等待异步关闭，也没有显式全清 CallbackManager、window 回调或所有业务监听。

`src/sdk/video/DTESocket.ts:44-46` 的 stopVideoPlay 自身是 async，因此 `await instance.releaseInstance()` 仍不能保证网络关闭完成。不要承诺释放实例会清除全部监听、DOM 和图层回调。多实例全局回调覆盖及残留需真实运行时验证。
