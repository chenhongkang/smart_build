# 玄藏 interface SDK 地图初始化

## 适用场景

用户询问 `frontend/packages/interface/src` SDK、`EgovaMap`、`new EgovaMap`、`sceneId`、`serverUrl`、`container`、`sysConfig`、`mapOptions`、`callback`、`mapInstance` 或“玄藏 SDK 怎么初始化地图”时，优先阅读本文。

这套 SDK 不是直接 `new olMap` 或 `new NMap`，而是通过场景 id 从后端获取场景配置，动态加载地图组件和图层组件，再把地图实例、图层列表和组件操作能力暴露给业务方。

## egovamapv22 接入前置条件

本节依据用户提供的玄藏初始化注意事项截图补充，描述 `egovamapv22@1.1.7` / `1.1.5` 的接入约束，不将 `1.1.7` 视为永久最新版本。下文 `@egova/xuanzang-interface` 的源码 SDK 入口与 `egovamapv22` 包名分别保留，不据此推定二者的导出方式完全相同。

### 先检查项目实际配置

生成或修改接入代码前，先检查项目依赖版本、应用入口、启动脚本、宿主框架、公钥配置、全局样式与字号适配逻辑。以下代码是缺失时的参考，不是默认追加项：已有配置满足要求时直接复用，仅补实际缺口，不重复引入样式、不重复请求公钥，也不直接覆盖项目现有全局字号或 rem 适配方案。若已有启动流程负责异步配置公钥，复用并等待该流程完成，不另发请求。

### 运行环境与版本选择

- Node.js：18 或更高版本。
- 玄藏服务已升级至 **tag 1.2.0.2 及以上**：可使用 `egovamapv22@1.1.7`，并满足下节公钥配置要求。
- 玄藏服务暂未升级：沿用 `egovamapv22@1.1.5`；此版本不需要下节的安全公钥配置。

按目标服务版本选择其一：

```sh
# 玄藏服务 tag 1.2.0.2 及以上
npm i egovamapv22@1.1.7

# 玄藏服务暂未升级
npm i egovamapv22@1.1.5
```

### commonSetting 默认对象（已核验 1.1.7）

接入 `egovamapv22@1.1.7` 时，先检查宿主是否已提供 `window.commonSetting`（准确拼写，不是 `window.commsetting`）。已有对象直接复用；缺失时，在地图包加载 / 初始化前补默认空对象：

```js
window.commonSetting ??= {};
```

这是防止读取不存在对象的属性时报错，不要求为通过初始化而填写请求加密或服务地址等配置。保留宿主已有配置，不无条件覆盖为 `{}`。

依据本地源码及 npm 1.1.7 发布产物静态核验：npm 入口先请求系统配置，再加载服务端 `/sdk/init.js`；其 `@kyjian/libs` 请求链会直接读取 `window.commonSetting.HTTP_REQUEST_ENCRYPT_PUB_KEY` 等字段。内部 SDK 虽会补 `commonSetting`，但发生在上述请求之后，不能依赖该兜底。缺少整个对象会导致属性读取失败。

`window.commonSetting` 与 `window.__EGOVA_KIT_SECURITY__.DEFAULT_PUBLIC_KEY` 是两个独立前置条件，配置公钥不能代替补空对象。若通过异步流程配置公钥，先补空对象，再等待公钥配置完成，最后动态加载地图包并初始化。静态 import 会先于模块正文执行，不能仅把赋值语句写在同一模块的静态地图 import 上方就认为满足顺序。

### 安全公钥（1.1.7 及以上版本）

使用 `egovamapv22@1.1.7` 及以上版本时，必须在**地图包加载 / 地图初始化之前**提供 `window.__EGOVA_KIT_SECURITY__.DEFAULT_PUBLIC_KEY`：

| 部署体系 | 配置要求 |
| --- | --- |
| 麒麟体系 | `window.__EGOVA_KIT_SECURITY__` 对象已内置，可直接使用，无需重复手动设置。 |
| 非麒麟体系 | 先检查项目是否已提供有效公钥；已有则复用，缺失时才在地图包加载 / 初始化前配置。 |

仅在实际缺少有效公钥且没有可复用的配置来源时，使用公钥获取接口：

```http
GET /xuanzang-api/oauth/extras/public-key
```

根据用户补充的接口响应截图，原始 HTTP JSON 响应结构如下（公钥用占位值表示）：

```json
{
    "hasError": false,
    "result": "<目标玄藏服务返回的公钥字符串>",
    "message": null,
    "tag": null,
    "totalCount": 1
}
```

公钥位于响应体的 **`result`** 字段。成功时 `hasError` 为 `false`，不要读取 `data.publicKey` 或将整个响应对象赋给 `DEFAULT_PUBLIC_KEY`。使用目标服务返回值，不硬编码截图中的示例公钥或部署 IP。

确认项目缺少可复用的配置流程后，可参考以下原生 `fetch` 示例；函数优先复用已有非空公钥，缺失时才请求。`serverUrl` 为玄藏服务基址，包含实际 context path，例如 `/xuanzang-api` 或 `https://example.com/xuanzang-api`：

```js
async function configureXuanzangPublicKey(serverUrl) {
    const existingKey = window.__EGOVA_KIT_SECURITY__?.DEFAULT_PUBLIC_KEY;
    if (typeof existingKey === 'string' && existingKey.trim()) {
        return existingKey;
    }
    const response = await fetch(
        `${serverUrl.replace(/\/+$/, '')}/oauth/extras/public-key`,
        { method: 'GET' },
    );
    if (!response.ok) {
        throw new Error(`获取玄藏公钥失败：HTTP ${response.status}`);
    }

    const body = await response.json();
    if (
        !body ||
        body.hasError !== false ||
        typeof body.result !== 'string' ||
        !body.result.trim()
    ) {
        throw new Error(body?.message || '获取玄藏公钥失败：接口报错或公钥为空');
    }

    const publicKey = body.result;
    window.__EGOVA_KIT_SECURITY__ = {
        ...window.__EGOVA_KIT_SECURITY__,
        DEFAULT_PUBLIC_KEY: publicKey,
    };
    return publicKey;
}

// 先补空对象，保留宿主已有配置。
window.commonSetting ??= {};
// 仅在项目没有现成配置流程且当前包版本需要公钥时接入此函数。
await configureXuanzangPublicKey('/xuanzang-api');
// 此后才动态加载项目实际地图入口，并按该入口的导出方式初始化地图。
```

获取失败时应停止本次地图加载 / 初始化并由应用展示错误，不捕获错误后继续初始化。若项目使用 Axios，原始响应体通常为 `response.data`，公钥为 `response.data.result`；若已有请求封装会解包，先确认其返回结构，再取原始响应体中的 `result`，避免重复读取 `data`。请求鉴权与跨域配置沿用目标项目约定。

若通过异步请求获取公钥，应等待配置完成再加载地图包并初始化；不要将配置放在地图初始化完成回调中。静态 import 会先于模块正文执行，不能仅把赋值语句写在同一模块的静态地图 import 上方就认为满足加载顺序；可在提前执行的启动脚本中配置，或配置完成后再动态加载地图入口。

### 全局默认样式

先检查应用入口、公共样式入口与宿主框架是否已全局加载 Ant Design Vue 和对应端的 ZartUI 样式；已加载则复用，仅对缺失项在地图初始化前补充。以下是可选的缺失项参考：

```js
// 公共样式
import "ant-design-vue/dist/antd.css";

// PC 端
import "zartd-biz/dist/zartdb.css";

// 移动端
import "zartui/lib/index.css";
```

PC 与移动端样式按实际端类型选择。样式应全局生效，不放在组件的 scoped 样式中。

再检查项目已有的 `:root`、`html`、`body`、`--common-font-size`、rem 适配脚本及宿主字号设置。已有配置满足地图控件显示要求时保持现状；只有缺失且确认适用于当前项目时，才在全局样式（如 `style.css` 或 `App.vue` 中不带 `scoped` 的 `<style>`）中参考截图补充以下配置：

```css
:root {
    --common-font-size: 100px;
    font-size: var(--common-font-size);
}

body {
    font-size: 14px;
}
```

该参考配置将根元素字号设为 `100px`，用于建立 rem 尺寸基准，并将 `body` 字号设为 `14px`。不要无条件追加这段 CSS 或覆盖项目已有的字号 / rem 适配方案；发现冲突时结合项目实际配置处理。生成代码时说明已复用哪些配置、实际补充哪些缺口。缺少必要的全局样式或基础字号配置时，地图组件及弹窗内的 UI 控件可能出现样式错乱、字号异常等问题。

## 公开入口

```ts
import EgovaMap from '@egova/xuanzang-interface';

const mapSdk = new EgovaMap(sceneId, options);
```

构造函数签名：

```ts
new EgovaMap(
    sceneId: string,
    options: {
        serverUrl: string;
        container: HTMLElement | string;
        sysConfig: Record<string, string>;
        mapOptions?: Record<string, unknown>;
        callback?: (layers: IBackLayer[]) => void;
        mapTypeChangeCallBack?: (mapType: string) => void;
        gisServerUrl?: string;
        token?: string;
        comVisible?: Record<string, ComponentParams>;
    },
)
```

## 初始化参数

| 参数 | 必填 | 说明 |
| --- | --- | --- |
| `sceneId` | 是 | 场景 uid。SDK 会请求 `/gis/scene/getscenedetailsimplify?uid=${sceneId}` 获取场景详情。 |
| `serverUrl` | 是 | 后端服务地址，同时用于拼接组件 UMD 包地址。 |
| `container` | 是 | Vue 地图组件挂载容器，可以是 DOM 元素或选择器字符串。 |
| `sysConfig` | 是 | 系统配置对象，决定 GIS 服务、引擎服务、三维服务和鉴权模式。 |
| `mapOptions` | 否 | 透传给地图组件的参数，也承载 token 扩展字段。 |
| `callback` | 否 | 地图和默认组件初始化完成后触发，入参是场景图层分组列表。 |
| `mapTypeChangeCallBack` | 否 | 二维/三维地图切换完成时触发，入参是切换后的 `mapType`。 |
| `gisServerUrl` | 否 | 初始化写入 `window.xuanzangSetting.gisServerUrl` 的 GIS 服务地址。 |
| `token` | 否 | 有 token 时会先写入 `auth`，再开始初始化。 |
| `comVisible` | 否 | 控制内置操作组件/控件显隐及外部样式。 |

## sysConfig 常用字段

| 字段 | 说明 |
| --- | --- |
| `GIS_SERVER_URL` | GIS 服务地址；相对路径会拼到 `serverUrl` 后。 |
| `ENGINE_URL` | 二维地图引擎服务地址。 |
| `GLOBE_SERVER_URL` | 三维地图引擎服务地址。 |
| `CONTEXT_PATH` | 后端上下文路径，默认 `xuanzang-api`。用于把相对引擎地址转成完整地址。 |
| `URL_SECURITY_ENABLE` | 鉴权模式；`1` 时请求基路径走 `/unity`，否则走 `/free`。 |

初始化时 SDK 会写入：

```ts
window.xuanzangSetting = {
    serverUrl,
    gisServerUrl,
    engineUrl,
    globeServerUrl,
    urlSecurityEnable,
};
```

## 初始化流程

1. 设置全局依赖：`window.egovamap`、`window.xuanzangFunction`、`window.libRequest`、`window.commonSetting`。
2. 写入 `window.xuanzangSetting.serverUrl` 和 `gisServerUrl`。
3. 如果传入 `token`，先调用 `auth.set(token)`；如果 `mapOptions.tokenType` 存在，则调用 `auth.set(token, tokenType, expire)`。
4. 创建 `Service`，开始初始化。
5. 读取 `sysConfig`，解析 GIS、二维引擎、三维引擎服务地址，并按 `URL_SECURITY_ENABLE` 设置接口基路径。
6. 并行加载图标库和场景详情。
7. 从场景详情最后一个分类中取地图组件，其余分类作为业务图层和控件配置。
8. 并行加载样式模板和交互配置。
9. 动态加载地图组件 UMD 文件：`${serverUrl}/${packageUrl}/${code}.umd.js`。
10. 创建 Vue 应用并挂载到 `container`。
11. 地图组件回调返回底层地图实例后，SDK 保存 `mapInstance`，再加载操作组件和控制组件。
12. 设置初始化完成标记，触发 `callback(this.getSceneLayers())`，并加载场景默认显示图层。

## 最小示例

```ts
import EgovaMap from '@egova/xuanzang-interface';

const mapSdk = new EgovaMap('scene-uid', {
    serverUrl: 'https://example.com/xuanzang-api',
    container: 'map-root',
    sysConfig: {
        CONTEXT_PATH: 'xuanzang-api',
        GIS_SERVER_URL: '/free/gis',
        ENGINE_URL: '/webApps/xuanzang/mapV26',
        GLOBE_SERVER_URL: '/webApps/xuanzang/library/globeV25',
        URL_SECURITY_ENABLE: '0',
    },
    mapOptions: {
        tokenType: 'Bearer',
        expire: 7200,
    },
    token: 'access-token',
    callback(layers) {
        console.log('scene ready', layers);
    },
    mapTypeChangeCallBack(mapType) {
        console.log('map type changed', mapType);
    },
});

console.log(mapSdk.mapInstance);
```

## 初始化完成后的常用能力

### 获取场景图层

```ts
const groups = mapSdk.getSceneLayers();
```

初始化未完成时会返回空数组并打印提示。初始化完成后返回：

```ts
type IBackLayer = {
    id: string;
    name: string;
    layers: { id: string; name: string }[];
};
```

### 加载或更新图层

```ts
await mapSdk.layerHandle(layerUid, {
    visible: true,
    data: [{ id: '1', name: 'point', x: 113.01, y: 28.19 }],
    style: {},
    params: {},
    clickCallback(info) {
        console.log(info);
    },
});
```

### 触发操作组件

```ts
await mapSdk.trigger(mapSdk.usage.xzDrawGeometry, {
    action: 'run',
});
```

`usage` 会根据场景组件用途填充常用组件 uid，例如 `xzMapInfoPick`、`xzScaleBar`、`xzToolBar`、`xzSwitchBar`、`xzLayerTree`、`xzMarkMap` 等。

### 高亮和取消高亮

```ts
mapSdk.active(layerUid, 'object-1', {
    keyField: 'id',
    zoom: true,
});

mapSdk.deActive(layerUid, 'object-1', {
    keyField: 'id',
});
```

### 控制组件样式或显隐

```ts
await mapSdk.comHandle(mapSdk.usage.xzToolBar, {
    visible: true,
    externalStyle: {
        style: {
            panelsize: 'mini',
        },
        expandMethod: 'toLeft',
        toolsConfig: [],
    },
});
```

### 调用组件扩展方法

```ts
await mapSdk.excuteMethod(layerUid, 'methodName', {
    foo: 'bar',
});
```

### 销毁

```ts
mapSdk.destroy();
```

`destroy()` 会卸载 Vue 应用，清空 `mapInstance`、回调、交互、图层、样式模板、默认图层和初始化状态。

## 边界与注意事项

- `container` 必须在构造前存在，并且有可见尺寸。
- `sceneId` 必须能从后端获取到场景详情；否则 SDK 会打印未获取到场景信息并停止初始化。
- 场景详情的最后一个分类会被当作地图组件来源，其余分类作为图层和控件配置。
- 组件脚本路径固定按 `${serverUrl}/${packageUrl}/${code}.umd.js` 拼接，后端返回的 `packageUrl` 和 `code` 必须可访问。
- `getSceneLayers()`、`layerHandle()`、`trigger()` 等依赖场景初始化完成；建议在 `callback` 后调用。
- `mapInstance` 是底层地图实例，二维/三维切换时会在 `mapTypeChangeCallBack` 中更新。
- 同一页面多地图会使用 `window.xuanzangWorkspace_${sceneId}` 缓存场景、交互、图标和样式模板，避免重复请求。
