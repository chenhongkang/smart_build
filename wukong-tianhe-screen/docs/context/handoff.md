# 交接单 · 天河区城市管理运行大屏

| 项 | 值 |
| --- | --- |
| 项目标识 | `tianhe-screen`（英文短横线命名） |
| 页面地址 | `/tianhe-screen/overview` |
| 目标 | 按吴忠生命线参考页样式，搭建 1920×1080 单屏天河城市管理运行大屏骨架；中央为全屏地图设计，数据待资料回填 |
| 骨架来源 | `D:/workspace/mcp-demo/wukong-screen-preview`（只读模板副本，未回写） |
| 设计基线 | V1.0 见 `artifacts/design-v1.0/`；V1.1 见 `artifacts/design-v1.1/`；V1.2 见 `artifacts/design-v1.2/`，2026-12-06 |
| 当前状态 | V1.2：悟能接口已对接人员/车辆/案件，设施/告警/视频无对应接口保持空态；玄藏地图框架就绪，待真实服务地址与场景 UID |
| 已验证项 | typecheck 通过；npm test 11/11 通过；npm run build 通过；V1.0.1 三处溢出修复复核通过；V1.1 六卡布局截图核验通过；玄藏 iframe 分支加载验证通过；V1.2 本地 mock 取数与空态截图核验通过 |
| 阻塞点 | 生产 `wunengUrl` 与鉴权未提供（本地仅 mock 验证）；玄藏场景 UID 未提供（工作区现成 UID 已失效）；模板鉴权依赖后端，本地预览使用独立 `preview.html` 入口 |
| 源码 ZIP | `D:/workspace/mcp-demo/wukong-tianhe-screen-source-v1.2.zip`（已排除 node_modules/dist/.git）；旧版 v1.0/v1.0.1/v1.1 保留备查 |
| 本地预览 | `npm run dev` 后访问 `/preview.html`；带场景 UID 时 `?sceneUid=<uid>`；模拟悟能取数用 `?wunengUrl=http%3A%2F%2F127.0.0.1%3A5199`；平台路由为 `/tianhe-screen/overview` |
| 下一步 | 配置生产 `wunengUrl` 并核对区划/车辆类型/视频来源命名；拿到玄藏场景 UID/token 后联调底图与点位叠加 |

## 页面清单

| 页面 | 路由 | 说明 |
| --- | --- | --- |
| 天河大屏总览 | `/tianhe-screen/overview` | 单屏 1920×1080，顶部标题栏、左3右3卡片、中央全屏地图、底部专题导航 |

## 产物索引

- `docs/context/artifacts/design-v1.0/需求确认单.md` —— 开工依据
- `docs/context/artifacts/design-v1.0/专题数据清单.md` —— 字段台账与交互设计
- `docs/context/artifacts/design-v1.0/页面框架图.html` —— 四色分区框架图
- `docs/context/artifacts/design-v1.0/澄清纪要.md` —— 用户裁决与未决项
- `docs/context/artifacts/design-v1.1/天河可视化大屏指标表单.xlsx` —— 用户提供的数据清单原件
- `docs/context/artifacts/design-v1.1/数据回填说明.md` —— 9 项指标到卡片的映射与空态说明
- `docs/context/artifacts/design-v1.1/玄藏地图接入说明.md` —— 场景 UID 机制、验证状态与研发配合项
- `docs/context/artifacts/design-v1.2/悟能接口对接说明.md` —— 可接/不可接指标映射、配置方式、验证与待确认项

## 待确认项（与确认单 U1–U5 一致）

1. 生产 `wunengUrl`、区划 ID、车辆类型与视频识别来源命名；设施/告警/视频是否有其他可授权接口。
2. 玄藏场景 UID 与鉴权；确认走 `/free` 还是 `/unity`，并提供点位图层与坐标口径。
3. 底部导航文案与二级菜单。
4. 告警等级配色与办结率算法。
5. 是否接真实接口（人员/车辆/案件已按悟能原文接好，待填服务地址联调）。

## 边界声明

- 页面保留指标表单空态 `—`；人员/车辆/案件已具备悟能取数能力，但当前**未接生产服务**，验证仅基于本地 mock。
- 未进行悟空平台身份核验、预览权限核验或导入；本地构建成功不等于平台可用。
- 未上传、未导入、未提交 Git。
