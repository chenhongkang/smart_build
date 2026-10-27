# materials 隔离打包与本地预览设计

受众：在 mcp-demo 制作悟空组件的开发人员。用户已确认方案 1：仅在 `D:/workspace/mcp-demo/materials` 建立隔离框架；本轮“发布”指本地生成发布包，不向悟空平台上传、安装或导入。

## 目录与边界

- `materials/` 放置 CLI、配置、测试及预览；`materials/workspace/` 是独立 Vue CLI 工作区，`materials/dist/` 放构建后的组件与 ZIP，`materials/preview/` 放本地预览页面。
- 原组件库仅作为只读输入；不运行原库 `config/lib.js`、`pnpm lib*` 或 `pnpm install`。其脚本会编辑 node_modules、删除旧输出并写原库缓存。
- 工作区根据必要文件显式复制受控源文件和原库依赖文件到 mcp-demo；不能通过软链接/Node 模块解析隐式回退至原库。所有写入（包括缓存）位于 mcp-demo。对原库依赖为只读前提作检查；若不可隔离则失败并告知用户，不降级为从原库构建。

## 编译、打包、预览

1. CLI 接收 `city-lifeline-components-01/<Code>` 作为组件输入，从 settings 校验 `moduleName/version/developer/screen`；先构建一个最简单组件作为烟测，再批量扩展。Webpack 配置与 Vue 2.7/CLI 4 的装饰器、HTML loader、SCSS、宿主全局 external、异步 JSON chunk 一致；基类与关联源码置于独立工作区。命令拒绝越过 mcp-demo 的不可信输入路径、重复输出及版本冲突。
2. 生成 `materials/dist/<Code>/<Code>.umd.min.js`、异步 chunk、config JSON 及 `static/resource`；生成 `materials/dist/welcon#<Code>#<version>.zip`。校验 ZIP 根目录、代码和版本、资源完整性；失败不得留下看似成功的包。编译产物不是发布到平台。
3. 在本地预览页面加载 UMD 与宿主所需依赖/适配对象及演示数据；单个组件先 smoke test，完整 18 组件在同一画布校对。预览中的模拟数据及宿主适配明确标识，不等同悟空编辑器预览、接口联通或视觉验收。

## 非目标与验证

- 不接入真实业务接口、不生成地图或数字人、不自动发布到外部服务；页面交互是否完成端到端接线须另验。
- 自动测试覆盖路径隔离、配置、失败行为、ZIP 条目与静态资源；真实浏览器预览只有在依赖、浏览器工具可用时声称通过。每个阶段分别说明测试、构建、浏览器及宿主未验证项。
