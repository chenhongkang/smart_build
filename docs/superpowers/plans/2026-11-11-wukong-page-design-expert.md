# 悟空页面设计专家规范包 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按产品方案 4.1.1 创建运行环境无关、内容可执行的页面设计专家规范包。

**Architecture:** 专家包放在 `experts/wukong-page-design-expert/`，按角色、执行技能、专项规则、维护文档与知识来源拆分。任务产物只定义契约，不在专家包内创建任务空间、伪造确认或对接平台接口。

**Tech Stack:** Markdown 静态规范，零运行时依赖。

**Spec:** `docs/悟空智能大屏全流程产品设计方案.md` 第 4.1 节（尤其 4.1.1–4.1.3）。

## Global Constraints

- 严格创建 4.1.1 目录树；`internal-docs/handle-data` 和 `internal-docs/handoff-interaction` 不加扩展名。
- 全文使用简体中文；未知的注册方式、接口、库存、权限和确认记录均不得宣称已实现。
- 不创建 4.1.2 的单次任务空间；其产物文件只在 `output-contract.md` 中定义逻辑格式。
- 不修改现有技能和产品方案，不安装依赖、不上传、不导入、不提交 Git。

---

### Task 1: 角色、执行步骤与入口说明

**Files:**
- Create: `experts/wukong-page-design-expert/agents/wukong-page-design-expert.md`
- Create: `experts/wukong-page-design-expert/skills/wukong-page-design/SKILL.md`
- Create: `experts/wukong-page-design-expert/README.md`

**Interfaces:**
- Consumes: 产品方案 4.1.1–4.1.3；无可调用平台工具的前提。
- Produces: 专家职责与意图路由、8 步流程与停机条件、包安装/接入说明。

- [ ] **Step 1: 写角色文件**：明确完整生成/局部改造适用、已有页面包直导跳过、不得做视觉稿/组件代码/问数接口，也不得替用户作确认；工具不可用与证据不足不得伪称成功。
- [ ] **Step 2: 写 SKILL.md**：按接收、澄清、设计库、复用路径、知识补充、组件匹配/草图、业务确认、冻结交接的顺序规定输入、输出、阻塞和回退。
- [ ] **Step 3: 写 README.md**：介绍文件角色、跨运行环境的手动加载/注册需求、任务产物不在包中保存、最简使用示例。
- [ ] **Step 4: 检查**：三文件均存在且角色边界、确认关口一致；不出现假定平台已连接的断言。

### Task 2: 澄清、案例和组件选型规则

**Files:**
- Create: `experts/wukong-page-design-expert/skills/wukong-page-design/references/clarification.md`
- Create: `experts/wukong-page-design-expert/skills/wukong-page-design/references/case-matching.md`
- Create: `experts/wukong-page-design-expert/skills/wukong-page-design/references/component-matching.md`

**Interfaces:**
- Consumes: Task 1 的技能流程。
- Produces: 关键澄清问题、页面包/设计图/案例的区分规则、组件版本/权限/能力证据及待开发标记规则。

- [ ] **Step 1: 写 clarification.md**：列资料与画布/屏型/地图/指标/口径/交互/刷新必问项，以及冲突、演示数据、敏感资料的处理方式。
- [ ] **Step 2: 写 case-matching.md**：明确资产种类、查询失败与无匹配的区别、候选的来源及复用差异、用户决策条件。
- [ ] **Step 3: 写 component-matching.md**：逐区域核对组件编码、版本、授权、配置与数据能力，按已验证候选/待复核/待开发分类；不将 UI 模板当成组件。
- [ ] **Step 4: 检查**：三文件能独立指引专家记录证据，并与技能步骤一致。

### Task 3: 输出契约、交接规则与知识来源

**Files:**
- Create: `experts/wukong-page-design-expert/skills/wukong-page-design/references/output-contract.md`
- Create: `experts/wukong-page-design-expert/internal-docs/handle-data`
- Create: `experts/wukong-page-design-expert/internal-docs/handoff-interaction`
- Create: `experts/wukong-page-design-expert/knowledge/README.md`

**Interfaces:**
- Consumes: Task 2 的证据类型与 4.1.2 的产物目录。
- Produces: 逻辑产物的字段、版本/摘要/确认来源与交接验收条件，页面组件间的业务交互契约，以及知识条目引用政策。

- [ ] **Step 1: 写 output-contract.md**：逐个列出单次任务的逻辑产物及职责；给出 `region-components.json`、`design-handoff.json` 的建议字段。有任务服务时引用其核验记录；没有时保存当前对话中用户对指定版本和范围的明确确认，标明来源及未经平台身份核验，不依赖统一任务服务。
- [ ] **Step 2: 写 handle-data**：明确来源引用、指标口径、隐私、资料可读性、未知数据与演示数据的处理；输入不强制来自任务服务。
- [ ] **Step 3: 写 handoff-interaction**：规定页面组件之间的触发区域、触发方式与传递字段、目标区域、预期联动、依据和未决项；仅在需求或证据明确时记录，不把业务联动要求冒称宿主事件已接线。用户版本确认与专家间交接由角色流程及 `output-contract.md` 负责。
- [ ] **Step 4: 写 knowledge/README.md**：审核、授权、时效、版本、地域、引用和失效回退规则；不存敏感正文和平台凭据。
- [ ] **Step 5: 验证**：核对目录与指定文件精确匹配、相对链接能定位、说明不会把未验证能力当已实现；用 `git status --short` 和 `git diff --check` 检查改动，不提交。
