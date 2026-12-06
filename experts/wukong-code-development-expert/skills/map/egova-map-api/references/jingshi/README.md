# 晶石 SDK 接口参考入口

## 范围和证据基线

1. 本目录面向 AI 生成正确的晶石浏览器 SDK 调用，不是 Unity 引擎服务端完整协议，也不承诺全部方法可用。
2. 事实源为 `unitysite` 仓库，commit `1153848b4bb5bf954e798c9531d728b6022bd710`，提交日期 `2026-09-16`。各文档的 `src/...:行号` 均相对此仓库，指向该 commit，不相对本技能仓库。
3. `package.json:2-7` 中根包版本 `0.1.0` 不是晶石产品版本。本文未推断产品版本或服务端版本。
4. 旧参考仅用作主题覆盖索引；方法行为以当前实现、继承覆盖、序列化和回调链为准。仅做静态校对，未安装依赖、构建 SDK 或连接运行时。
5. 所有大写占位变量（例如 `EU3D_SERVER_URL`、`POINT_X`、`LAYER_ID`）均由接入方替换；不包含可用服务地址、凭证、个人路径或真实业务数据。坐标系和资源可达性由场景提供方确认，不能从参数名推断。

## 渐进阅读

| 问题 | 首选文件 | 下一步 |
| --- | --- | --- |
| 初次接入、ready、实例释放 | [init-lifecycle.md](init-lifecycle.md) | [invocation-examples.md](invocation-examples.md) 第 1 节 |
| Promise 到底返回什么、回调为什么丢失 | [common-types.md](common-types.md) | 对应能力文件 |
| 飞行定位、相机、图层显隐和清理 | [view-layer.md](view-layer.md) | 调用示例第 2、6 节 |
| 普通点、业务点、线面、热力、轨迹 | [render-layers.md](render-layers.md) | 调用示例第 3、4、5 节 |
| 模型、BIM、prefab 参数和拾取 | [model-bim.md](model-bim.md) | 核实运行时枚举和资源 |
| 量算、交互绘制、管线、空间分析 | [analysis-tools.md](analysis-tools.md) | 区分命令启动与结果回调 |
| 天气区域、告警、扫描、环境和灯光 | [effects-environment.md](effects-environment.md) | 调用示例第 7 节 |
| 鼠标、相机事件、工具箱和信息窗 | [events-ui.md](events-ui.md) | 回调注册与释放限制 |
| 悟空/CIM/业务兼容接口或旧页面迁移 | [business-compat.md](business-compat.md) | 回查实际继承实现 |

先读入口和目标能力文件；仅在需要共享类型或完整调用链时再读公共类型、示例。不要一次载入所有文档。

## 入口与继承

| 入口 | 导出与能力 |
| --- | --- |
| `build:sdk-unity` | 入口 `src/sdk/Main.ts`；提供静态 `getInstance`，返回 `EU3DSDKUNITY` |
| `build:sdk` | 入口 `src/sdk/EU3DSDK_WK.ts`；导出类，不能假定存在 Main 的静态工厂 |
| 工厂与实例继承 | `Main.getInstance(...)` 创建实例；实例继承链为 `EU3DSDKUNITY → EU3DSDKWK → EU3DSDKBIZ → EU3DSDK`，Main 本身不是实例基类 |

证据：`package.json:6-11`、`src/sdk/Main.ts:1-21`、`src/sdk/EU3DSDK_UNITY.ts:13-15`、`src/sdk/EU3DSDK_WK.ts:1-13`、`src/sdk/EU3DSDK_BIZ.ts:1-39`。

`Point`、`HeatMap`、`TracePoint` 在基类仅抛出未实现异常，只有 UNITY 层提供对应实现。不能把 `build:sdk` 产物视为 `build:sdk-unity` 的等价替代。证据：`src/sdk/EU3DSDK.ts:66-74`、`src/sdk/EU3DSDK_UNITY.ts:21-159`。

## 生成调用前的检查

1. 检查所用产物入口、方法大小写、实例是否 ready。
2. 区分业务数组、GeoJSON、热力点数组；不要一律包装成 GeoJSON。
3. 查明参数位置、`zoom/clear` 顺序和回调所在位置；`Area` 第七参是布尔值。
4. 先看方法体是否 `return this.callMap(...)`。`void`、`{}`、`Promise<void>` 和返回引擎数据不是同一件事。
5. `callMap` 成功值是响应的 `data`，不是 Result 包络；普通 JS 函数不能直接跨 JSON 通道。
6. 样式字典使用普通对象，不用 `new Map().set(...)`。回调必须交给已实现注册逻辑的公开方法。
7. 不把空实现、源码注释声称的能力或演示页面错例升级为已验证能力。

## 重点覆盖与明确缺口

已展开初始化、传输/返回/回调、定位重载、点线面/业务点/热力、模型/BIM、分析工具、环境、事件和业务兼容；补入 `weatherArea`、`securityAlert`、`updateIconLayerField`、`updateIconLayerDynamicField`。航线、空域、北斗提供已核验调用入口与数据限制，不伪造所有 `any` 的结构。

以下需接入方或主代理继续验证：引擎命令实际支持范围、飞行完成回调时序、各分析回调载荷、外部 `egovadte_api` 的准确依赖版本和完整类型、资源路径与场景坐标系、释放后的监听/回调残留。

## 旧 bundle 不可作当前契约

`project/yizhuang/public/lib/EU3DSDK.umd.js:6221-6224` 的旧 `zoomToLayer(layerName, para)` 无返回，仅透传；当前 `src/sdk/EU3DSDK.ts:995-1011` 是对象/位置重载并返回请求 Promise。该对照足以证明旧 bundle 与当前源码不能混用。也不要从旧 bundle 的同名方法推断当前行为。
