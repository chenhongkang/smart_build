# 城市生命线组件：隔离构建与本地打包

本目录独立复制必要的宿主源码、候选组件并使用自己的 `node_modules`。构建、组件 ZIP、页面 ZIP 都只写入 `D:/workspace/mcp-demo/materials/dist/`，不执行原组件库的 `config/lib.js`，也不上传或导入悟空平台。

## 已生成的产物

- `dist/<组件编码>/`：18 个 Vue 2 UMD 构建目录，含普通/压缩主文件及各自三个异步 JSON chunk。
- `dist/packages/welcon#<组件编码>#v0.0.1.zip`：18 个独立悟空组件包，根目录为 `<组件编码>/`，含 `config/`、UMD/chunk、所需 `static/resource/`。
- `dist/page_城市生命线-本地候选页面.zip`：单页页面包，画布为 1921×538，放置 18 个组件实例；`pageJson/` 与 `cardListJson/` 的定义一致，组件资源按 `card/<组件编码>/<版本>/` 展开，而非嵌套组件 ZIP。
- `dist/build-logs/`：剩余 17 个组件逐一构建的日志。

背景图作为 `LifelineBackground` 组件资源包含在组件包中；构建时检查该图的 SHA-256。地图与数字人不在本次范围。页面数据仍为候选组件自带的**演示数据**；业务接口未接通，页面级交互连线未设置，部分图形仍为占位视觉。

## 从原仓库模板创建新组件

`src/template/` 是 `D:/workspace/egova-welcon-materials/src/template/` 的隔离副本，八个基础文件由 `tests/scaffold.test.cjs` 逐字节校验。脚手架参考原仓库 `package.json` 中 `addto` 对类名、样式根类和组件编码的替换规则，但**不要在原仓库直接执行 `pnpm addto`**：它会写入原仓库 `packages/`。在本目录下执行：

```bash
node scripts/addto.cjs LifelineNewMetric
node tests/scaffold.test.cjs
```

第一条命令从隔离模板创建 `components/LifelineNewMetric/`，并同步其类名、HTML/SCSS 根类与 `config/settings.json` 的 `base.moduleName`；第二条命令校验模板内容及创建行为。已有目标会被拒绝，不自动覆盖；可选的第二参数仅允许指向 `materials/components/` 内已存在的目录。脚手架也支持原 `addto` 风格的短横线名称，但现有 `build.cjs` 和 `package.py` 只接受 `LifelineXxx` 编码，想沿用它们构建/封包请用此命名并确保目录和 `base.moduleName` 一致。生成的是空骨架，不含新业务视觉、数据接口或实际预览。新增组件的字段处理及视觉验收步骤见 `../skills/generate-wukong-comp/SKILL.md`。目前封包脚本的 `all`/`page` 仅面向现有 18 个组件，单组件封包仍要求先构建完整 UMD/chunk。

## 重新生成（不覆盖既有产物）

在已有隔离依赖与源码副本的前提下，按顺序执行：

```bash
node scripts/build.cjs LifelineHeader
python -I scripts/package.py all dist/packages
python -I scripts/package.py page ../city-lifeline-review-02/manifest.json dist/page_城市生命线-本地候选页面.zip dist/packages
python -I ../probe.py dist/page_城市生命线-本地候选页面.zip
node tests/scaffold.test.cjs
node tests/build.test.cjs
python -I tests/package_test.py
```

第一条命令用于构建单个 UMD 组件；每个其他组件同样需分别构建，打包程序会拒绝缺失的 UMD/chunk。第二条命令封装全部组件 ZIP，第三条命令装配页面包；第四条命令做离线页面结构检查，后三条命令依次执行脚手架、构建和打包回归测试。已存在的输出目录或包会被拒绝，不会自动覆盖；如需重新生成，应先人工核对旧产物，再移走旧产物。

组件 ZIP 的封装规则参考原组件库 `config/lib.js`，页面 ZIP 的字段与资源层级参考本地导出样本。页面样式取样本字段结构后改成自定义 1921×538 画布、无页面背景（背景由独立组件承载）。离线探针只检查基本结构与引用，**并不证明悟空平台导入成功、组件安装成功、真实 UMD 在宿主内渲染正常或编辑器可保存**。尚未做浏览器/宿主预览与视觉验收，平台操作需单独授权。
