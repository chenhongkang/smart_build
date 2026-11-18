# view-page-project

`view-page-project` 是从主工程中抽取的独立 `view` 预览页项目，仅保留 `view` 页面渲染链路。

## 启动

```bash
pnpm install
pnpm serve
```

默认地址: `http://127.0.0.1:8010/#/view?id=页面ID&project=项目ID`

## 说明

- 该项目只保留 `view` 页面路由和运行依赖。
- 为保证可安装，原私有依赖 `@egova/amap` 已用本地 stub 替代。
- 如果你的页面依赖高德地图能力，请将 `stubs/egova-amap` 替换为真实 SDK 包。
