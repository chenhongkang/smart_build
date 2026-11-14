# 页面开发产物与分层验收契约

此处定义**单次任务的逻辑产物**，不在专家包内建立任务目录。任务服务存在时可采用 `<task-id>/code-development/<version>/`，否则用会话标识与版本管理包外受控产物，不伪造任务 ID。只记录实际生成的文件和可访问的受控引用；未形成的源码、ZIP、宿主记录不创建空占位。

| 逻辑路径 | 最低内容 |
| --- | --- |
| `input/confirmed-source.json` | 业务/UI 或整页复用原包的确认版、摘要、范围、可读引用、直接依赖和未决项；无 UI 路径注明已确认的免视觉理由 |
| `assessment/region-components.json` | 区域 ID、原选择编码/版本、目标环境核验状态、复用或确认缺口决定及证据、改造后的确认引用 |
| `assessment/reuse-verification.md` | 逐区域真实安装/可导入、授权、字段、数据/交互及版本核验；检索失败单列 |
| `assessment/gap-proposal.md` | 替换/改造/新增差异、原包保留范围、影响和当前版确认结果；无缺口时可注明无，不伪造批准 |
| `contract/page-manifest.json` | 页面标题、画布、有序组件实例和位置；仅在进入实际装配路径时写入兼容基础清单 |
| `contract/data-interaction.json` | 各实例业务字段、接口数量/参数来源、刷新与交互、演示状态和未接线项 |
| `components/<实际组件编码>/source/`、`build/`、`package/` | 仅新增或确认改造组件的源码与资源、真实构建记录/产物和组件 ZIP/版本/摘要；未生成的不创建 |
| `page/assembly-record.md`、`page/page_<页面名称>.zip` | 装配路径、复用引用、差异与实际本地页面 ZIP；整页复用只引用原包，不冒充新包 |
| `validation/component-checks.md`、`page-checks.md`、`open-issues.md` | 分层结果、可复现证据、失败原因、受影响范围、未验证项与恢复方式 |
| `validation/render-checks.md`、`validation/screenshots/` | 面向用户展示的 HTML 在交付前的本地渲染核验：页面版本/摘要、浏览器与视口、自包含性与资源可用性、几何布局（越界/零尺寸/重叠/覆盖层父容器）、实际截图路径、保留的外部依赖与占位兜底、结论；改版须重跑 |
| `validation/preview-auth.md` | 开发完成后、悟空受保护页面预览前的鉴权关口记录：目标环境、页面/包版本、校验时间、用户及预览权限核验结论、HTTP 401 或其他错误分类、受影响范围和恢复方式；不记录 token 与敏感用户信息 |
| `handoff/code-handoff.json` | 来源确认版、映射证据、实际产物/摘要、预览鉴权及分层验证结果、未决项和导入准备状态；不代替上传批准 |

## 结构化建议（接入时定稿）

`confirmed-source.json`：`sourceVersions`、`sourceDigests`、`confirmationSource`（`task-service`／`conversation`）、`confirmationRef`、`confirmationScope`、`verificationLevel`、`artifactRefs`、`openIssues`；有真实任务 ID 时才记录 `taskId`。对话确认须可定位当前会话中用户明确同意的指定版本、摘要及范围，不复制敏感全文，也不冒称平台核验。

`region-components.json`：`developmentVersion`、`targetEnvironment`、`regions[]`；每区记录 `regionId`、`originalCode`/`originalVersion`（没有真实编码则留空并解释）、`decision`（`reuse-verified`／`needs-technical-review`／`search-unavailable`／`gap-confirmed`）、`evidenceRefs`、`confirmationRef`（需要改变映射时）、`unverifiedItems`。复用与新开发的实际包/编码引用分开，不给缺口填虚构编码。

`code-handoff.json`：`developmentVersion`、`artifactDigest`、`sourceRefs`、`confirmationSource`、`confirmationRef`、`confirmationScope`、`verificationLevel`、`regionDecisionRefs`、`manifestRef`（实际装配时）、`dataInteractionRef`、`componentPackageRefs`（仅实际生成）、`pagePackageRef`/`pagePackageDigest`（仅实际生成）、`originalPageRef`（整页复用时）、`previewAuthRef`、`previewAuthStatus`（`passed`／`auth-401`／`permission-denied`／`invalid-response`／`auth-unavailable`／`not-checked`）、`validationRefs`、`openIssues`、`readiness`；有任务 ID 时记录 `taskId`。`readiness` 区分 `blocked`、`awaiting-platform-verification`、`local-package-validated` 与 `original-package-verified`；后两项**仅表示本地页面包或原包的校验层级**，不是“可预览”或“可导入”的标志。预览许可仅在当前环境/会话/页面/版本的 `previewAuthStatus=passed` 时成立；401、权限不足、响应无效或连接失败时 `readiness=blocked`，`previewAuthStatus=not-checked` 时保持 `awaiting-platform-verification`（若装配或确认本身不成立则为 `blocked`）。鉴权通过且预览实际完成也不表示平台导入已批准或成功。映射或包变动需更新版本/摘要，旧确认和校验结果不能用于新版。

## 分层校验

1. 新/改造组件：源码与素材授权/安全、配置态/展示态/加载态/空态、可编辑文案与数值、0/1 接口约束、明确热点与参数；再验证构建产物、组件 ZIP 结构和 CRC。每层保留所用工具、版本、输入摘要和实际结果。
2. 页面：基础清单中区域与编码、版本、层级和位置对照确认版；检查页面 ZIP 的 JSON、资源路径和 CRC，核对实例数据与独立交互契约。整页复用则核验原包的可读性、版本、授权和未改范围，不能伪造重新封包校验记录。
3. 本地渲染核验（交付给用户查看前必做，见 [本地渲染核验](rendering-validation.md)）：用目标交付文件本身渲染并截图，检查自包含性（相对资源是否存在、CSS 内联后 `url()` 资源是否同样内联）、资源可用性（图片 `naturalWidth`、视频 `readyState`）、几何布局（越界、零尺寸、关键块重叠、百分比覆盖层的定位父容器是否为页面根节点）与视觉对照设计稿。以 `scripts/verify_page.py` 实际输出留证，非 0 返回码不得交付；外部依赖须事先测通，不可达时改用本地兜底并标注缺口。字符串计数、文件存在或替换成功不能作为本层通过证据。
4. 通过适用本地校验、**加载受保护悟空页面资源或提供预览入口前**进行预览鉴权：按 `../../../internal-docs/workflow.md` 核对当前会话的有效用户、目标页面预览权限与可判定的请求状态。仅 HTTP 请求成功且权限已证实时记录 `passed`；HTTP 401 记 `auth-401`，403/无权限记 `permission-denied`，响应无效记 `invalid-response`，网络/服务异常记 `auth-unavailable`。后四种情况均禁止预览、记录阻断并指定重新登录/授权或修复连接后的同版重试；不能因封装方法吞掉异常、已有 token 或静态 Demo 可见就放行。权限判定细节须在目标环境核验，未核验视为不通过。
5. 鉴权通过后才可执行悟空宿主预览；编辑器字段修改/保存重开、平台导入是独立层：有实际环境和权限才执行并留证；未执行或失败逐项标记，不能由本地测试推断。未验证已安装组件无包引用或原包局部改造时，`readiness` 保持阻塞/待平台验证，不触发上传。静态 HTML Demo 的设计审阅不等于受保护悟空页面预览。

导入方不查聊天记录就能定位确认输入、每区复用或新开发的证据、真实页面包（如有）、预览鉴权结果、数据/交互要求及所有未验证项。未获当前版本明确确认、关键组件能力/授权不明、必要 ZIP 不存在或校验失败时不标可交接导入；预览鉴权失败时即使包已通过本地校验也不标导入就绪。返回对应专家或继续联调；真实导入授权、目标分组与问数绑定另行处理。
