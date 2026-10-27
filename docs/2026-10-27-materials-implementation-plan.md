# materials 隔离构建 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `D:/workspace/mcp-demo/materials` 建立组件隔离构建、本地 ZIP 发布包和真实 UMD 本地预览。

**Architecture:** 独立工作区不执行原库脚本；只读复制依赖和必需源码。先用单组件证实真实 UMD，再扩展资源、ZIP 和预览；每一步失败时拒绝声称可发布。

**Tech Stack:** Node 16、pnpm 8、Vue 2.7、Vue CLI 4、TypeScript 4.2、Sass、Python 3 unittest/zipfile。

**Spec:** [materials 隔离打包与本地预览设计](2026-10-27-materials-build-design.md)

## Global Constraints

- 所有新代码、依赖、缓存和产物只允许写入 `D:/workspace/mcp-demo`；原库只读，不执行 `config/lib.js`。
- 不上传、安装或导入组件到平台；“发布”为生成本地 ZIP。
- 不覆盖现有 ZIP 或 18 组件候选源码；不让构建失败留下可误认的有效 ZIP。
- 地图/数字人及真实业务接口不在本次范围；本地预览不冒充悟空平台回验。

## 文件职责

- `materials/package.json`、`materials/vue.config.js`、`materials/babel.config.js`、`materials/tsconfig.json`：独立编译环境及 loader/external/别名，取消原库 HardSource 和原库相对路径。
- `materials/scripts/prepare.cjs`：校验源路径、复制受控源文件与依赖至 materials，记录指纹并在修改前拒绝覆盖。
- `materials/scripts/build.cjs`：校验组件配置、在隔离 cwd 调用 CLI、检查输出；不触发平台请求。
- `materials/scripts/package.cjs`：从有效构建产物复制 config/resource 并封装原库兼容 ZIP，检查条目与版本。
- `materials/preview/`：本地 UMD 加载、画布与模拟数据注入；浏览器适配与平台运行分开。
- `materials/tests/`：路径、构建、ZIP 及预览回归；`materials/README.md` 说明命令和未验证项。

---

### Task 1: 单组件隔离工作区与真实 UMD 烟测

**Files:** Create `materials/package.json`, `materials/vue.config.js`, `materials/babel.config.js`, `materials/tsconfig.json`, `materials/scripts/prepare.cjs`, `materials/scripts/build.cjs`, `materials/tests/build.test.cjs`, `materials/README.md`.

**Interfaces:** `node materials/scripts/prepare.cjs --source <readonly-repo>` 仅复制并检查；`node materials/scripts/build.cjs <Code>` 校验 `city-lifeline-components-01/<Code>`，输出 `materials/dist/<Code>/<Code>.umd.min.js` 及所有异步 chunks；拒绝同名输出。

- [ ] **Step 1:** 写失败测试：提供越界目录、已存在输出、缺 `settings.base.moduleName` 时返回非零且不写原库；要求单组件生成有效 UMD 与异步 JSON chunks。
- [ ] **Step 2:** 用 `node --test materials/tests/build.test.cjs` 确认因构建工具缺失/产物缺失而失败。
- [ ] **Step 3:** 建 materials 的独立依赖树、隔离 loader/别名并复制原库只读基类与关联源码；不得使用指向原库的 node_modules 软链接。CLI 使用 `--target lib --formats umd-min,umd`，输出只进入 materials；不调用原库 `config/lib.js`。
- [ ] **Step 4:** 运行同一测试及单个候选组件 build，检查 UMD、JSON chunks 的入口与 external；编译失败据报错修正隔离源文件/配置，不要修改原库或绕过测试。

### Task 2: 本地组件包组装及资源核对

**Files:** Create `materials/scripts/package.cjs`, `materials/tests/package.test.cjs`; modify `materials/README.md`.

**Interfaces:** `node materials/scripts/package.cjs <Code>` 只消费 Task 1 已完成的 `materials/dist/<Code>/` 和候选源码，生成 `materials/dist/welcon#<Code>#<version>.zip`，根目录为 `<Code>/`。

- [ ] **Step 1:** 写失败测试：缺少 UMD/chunks、已有 ZIP、配置 moduleName/version 不一致、资源路径错误均返回非零；背景 ZIP 必含 `static/resource/background.png` 且 SHA-256 与用户输入一致。
- [ ] **Step 2:** 用 `node --test materials/tests/package.test.cjs` 确认失败理由是缺少打包逻辑。
- [ ] **Step 3:** 复制 config 与 assets/resource、从 screen 派生 base 的 x/y/width/height，使用临时文件写 ZIP 并检查唯一条目；成功后原子移动到未占用目标，不删除旧包。
- [ ] **Step 4:** 运行包单测并对实际 UMD 构建产物生成一个 ZIP，列出条目、检查背景资源，记录构建信息；不上传平台。

### Task 3: 本地 UMD 预览与 18 组件校验

**Files:** Create `materials/preview/index.html`, `materials/preview/preview.js`, `materials/scripts/preview.cjs`, `materials/tests/preview.test.cjs`; modify `materials/README.md`.

**Interfaces:** `node materials/scripts/preview.cjs <Code|all>` 从已编译 dist 启动回环本地静态服务，按画布坐标加载 UMD、配置/数据、宿主依赖适配与资源；加载失败显示明确错误，不改写素材或请求平台。

- [ ] **Step 1:** 写失败测试：端口只绑定 127.0.0.1、禁止越界目录读取、缺产物时不能报“预览成功”，真实 UMD 加载和组件挂载必须可观察。
- [ ] **Step 2:** 运行 `node --test materials/tests/preview.test.cjs` 看预期失败。
- [ ] **Step 3:** 实现静态服务、UMD 与 Vue 宿主依赖注入；按单组件→18 组件分阶段验证。若宿主依赖无法本地模拟，明确标为兼容性检查受阻，不输出伪造运行截图。
- [ ] **Step 4:** 运行全部测试、真实 UMD 构建、ZIP 校验和浏览器预览（浏览器工具可用时），在 README 分别记录成功/失败/未验证项；不将本地预览视为悟空编辑器安装验证。

## 手动自检

- [ ] 对照设计文档检查每条约束都有任务覆盖，尤其原库只读、异步 chunks、背景、不可覆盖与本地预览。
- [ ] 扫描计划与代码，无 `TBD`、隐性写回原库、自动上传平台。
- [ ] 确认各任务产物接口在后续任务一致。
