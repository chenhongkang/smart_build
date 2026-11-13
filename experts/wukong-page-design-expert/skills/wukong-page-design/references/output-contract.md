# 页面设计产物与交接契约

此处定义**单次任务的逻辑产物**，不在专家包中创建任务目录；可保存在独立工作区或受控存储。有任务 ID 时采用 `<task-id>/page-design/<version>/`，没有任务服务时可用会话标识与版本管理产物，但不得伪造任务 ID。只记录实际产生的引用和核实过的事实，不建空占位冒充已检索或已确认。每版保留产物、直接依赖和摘要，旧版可供追溯；对话确认不等于平台审计。

| 路径 | 最低内容与状态 |
| --- | --- |
| `input/source-manifest.json` | 用户需求、数据清单、专题材料的受控引用、来源、版本、必要摘要和可读/授权状态，不复制敏感原文 |
| `clarification/answers.md` | 目标、屏型/画布/地图、指标、口径、交互和刷新回答；区分已确认、待确认、仅演示 |
| `clarification/open-issues.md` | 缺失、冲突、受影响区域、解决责任及阻塞状态 |
| `evidence/case-matches.md` | 设计库资产 ID、类型、版本、权限、匹配与差异；查询失败单独记录 |
| `evidence/component-matches.md` | 各区域候选组件的真实编码/版本、环境、配置/数据能力、授权证据及选择理由 |
| `evidence/knowledge-citations.md` | 实际检索到且可引用的条目 ID、版本、适用范围和理由；没有检索则说明状态 |
| `design/business-brief.md` | 业务目标、受众、区域职责、指标与单位/口径、已确认文案、数据需求及组件联动表：源区域/触发点、传递字段、目标区域、预期效果、依据和待确认项；按 `../../../internal-docs/handoff-interaction` 描述业务需求而非已接线事实 |
| `design/layout-sketch.md` | 可审阅的区域布局草图、位置关系、单双屏/画布/地图位置及边界说明；非视觉稿 |
| `design/region-components.json` | 逐区域 ID、职责、选定现有组件的真实编码/版本或待开发原因、证据及未核验项 |
| `design/interface-requirements.md` | 固定产物：逐区域业务层数据/接口需求草案——所需字段形态、建议数据形态（统计/表格/图表/点位/视频流）、每组件最多一个接口的约束、参数来源约束（外部组件或经宿主核验的 `window.globalPara`）、刷新要求；只描述需求，不虚构接口地址/编码/参数格式；取数逻辑、单位、口径未确认的项标待确认并列出硬缺口（如地图底图、视频流来源）。真实问数接口仍不在本阶段创建，由页面导入后悟空编辑器配置 |
| `design/reuse-assessment.md` | 整页复用/局部改造/新建决策、保留与改造范围、配置/口径风险及用户待决项 |
| `handoff/design-handoff.json` | 已确认业务版本及摘要、页面特性、区域与联动要求、产物/证据引用、未决项和确认来源；有服务用服务记录，无服务用当前对话中指定版本的明确确认 |

## 建议的结构化字段（联调时定稿）

`region-components.json`：`designVersion`、`regions[]`，有服务任务 ID 时记录 `taskId`；每个区域至少有 `regionId`、`responsibility`、`status`（`selected`／`needs-technical-review`／`needs-development`／`search-unavailable`）、`evidenceRefs`、`proposedFields`、`constraints`。`selected` 另含 `componentCode`、`componentVersion`、`source`；`needs-development` 另含 `gapReason`，不生成虚构编码；有真实但未经复核的候选才在 `needs-technical-review` 记录候选编码和未验证项。`search-unavailable` 记录检索失败及受影响范围，不能写成“无匹配”。联动记录通过 `regionId` 指向源/目标区域，缺少可核验组件编码时不冒填；若关键区域处于待复核或检索不可用，评审时明确阻塞或条件，不能作为确认可用的组件交接。

`design-handoff.json`：`designVersion`、`artifactDigest`、`confirmationSource`（`task-service`／`conversation`）、`confirmationRef`、`confirmationScope`、`verificationLevel`、`pageFeatures`、`regionRefs`、`interactionRefs`、`caseRefs`、`knowledgeRefs`、`openIssues`、`reuseDecisionRef`；有任务 ID 时记录 `taskId`。`confirmationRef` 必须能定位针对**当前版本、当前产物摘要及确认范围**的明确确认：有任务服务时引用经其核验的确认记录，`verificationLevel` 按实际核验能力标注；没有任务服务时引用当前对话中的确认消息及会话标识，记录展示给用户的版本/摘要、用户明确同意的范围，`verificationLevel` 标为“对话确认，未经平台身份核验”。不复制敏感对话全文，也不把对话确认冒称平台审计。无法定位当前版明确确认时，不得创建标记“已确认”的交接文件；产物或范围变更后须重新确认。上述字段是建议契约，不代表已有任务服务或接口。

## 交接验收

UI 专家不查聊天记录即可定位当前已确认版本的目标、区域、画布与地图、文案、指标含义、案例依据、复用范围、组件间联动业务要求，以及每个区域选定的悟空组件编码/版本、待开发原因或明确的检索/技术复核限制；确认来源、范围和核验级别也须在交接记录中可见。逐区域的数据/接口需求草案（`design/interface-requirements.md`）须可见，供数据提供方补齐取数逻辑、代码专家配置接口时对照。待确认的数据口径与检索限制明确可见，不能将待复核组件说成已可用。代码专家对组件实际可用性和宿主事件接线另行复核。没有当前版明确确认、证据引用失效、关键页面特性或映射模糊时不交接，退回页面设计专家处理；真实问数接口不在本阶段产物内，由页面导入后在悟空编辑器配置。