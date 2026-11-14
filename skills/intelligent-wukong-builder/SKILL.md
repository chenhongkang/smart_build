---
name: intelligent-wukong-builder
description: Use when the user wants to build a Wukong large-screen page end to end, from an HTML preview and explicit visual confirmation through editable components, component ZIPs, and a local page ZIP.
---

# 智能搭建专家

本技能编排相邻的 `design-wukong-page/`、`split-wukong-page/`，以及悟空页面生成专家包内的 `skills/generate-wukong-page/`；分发时须一并提供该专家包及其固化资源。在当前仓库中先以本技能文件所在目录的父目录定位技能集合，再以仓库根目录定位 `experts/wukong-page-generation-expert/skills/generate-wukong-page/`；若环境只分发部分目录，需由运行环境提供实际注册位置并核对可读性。输出写入任务隔离工作区，不假设作者电脑的路径。既有页面或组件不自动覆盖。

## 预览与确认

1. 先使用 `design-wukong-page/` 生成 HTML 预览，遵守其完整规则与输入素材边界；该技能当前在 `SKILL.md` 中声明的内部调用名是 `build-deep-blue-single-screen`。在支持技能调用的环境按**实际注册名称**触发；若该目录尚未注册，明确指出需要安装或注册，不能假称已调用。不得因为其他项目的历史限制而删掉当前页面要求的地图、图形或业务文本。
2. 给出具体 HTML 页面及直接依赖资源的预览位置，列明画布、设计依据、在线依赖和无法复现的部分；不能以文件存在代替视觉验收。要求用户明确确认样式；修改意见先回到预览阶段。**用户明确确认**之前停止，不开始拆分组件、构建或封包。

## 拆分组件与本地打包

3. 样式确认后，使用 `split-wukong-page/` 拆分确认版 HTML 及其直接依赖素材，按该技能形成组件边界、接口与交互契约，并编制页面清单：页面 `title`、`canvas`，组件的 PascalCase `code`、`name` 和 `[x,y,width,height]`；新组件创建后用生成的带唯一标识的实际编码与名称更新清单，允许相同编码的多个页面实例，按清单顺序确定叠放层级。对照预览检查文案、字体、图形、地图和演示数据，不得从别的设计图补内容。对在线资源注明联网要求。
4. 使用 `experts/wukong-page-generation-expert/skills/generate-wukong-page/` 的模板、配置三层规范及隔离工作区逐个创建、实现、验证并构建组件。记录脚手架生成的带唯一标识的实际组件编码并贯穿清单、构建和封包；同一组件多次复用不重新生成编码。每个业务组件最多一个接口，参数只能来自外部组件或 `window.globalPara`；没有接口资料时保留可辨认的静态演示数据，不捏造接口。检查配置态、展示态、加载态、空态以及组件包资源路径。执行命令时说明用途。
5. 在组件技能的 `workspace/` 内运行 `scripts/package-component.py` 封装每个已构建组件；组件 ZIP 集中放在一个新输出目录，核验版本与清单一致。参照该专家包内 `skills/generate-wukong-page/references/page-manifest.json` 写本页清单，再运行 `scripts/package-page.py <页面清单.json> <组件ZIP目录> <page_页面名称.zip>` 生成本地页面 ZIP，仅最外层 ZIP 文件名以 `page_` 开头，内部页面名称不变。该工具只读取组件 ZIP，不依赖原组件库、原始样本或作者下载目录；拒绝覆盖已有输出。
6. 验收依次记录：预览视觉、组件源码、组件构建、组件 ZIP、页面 ZIP 的 JSON/资源/CRC、悟空宿主视觉、编辑器回填、平台导入。**未验证**项目逐项标注，尤其不能把本地打包成功说成平台导入成功。宿主连接超时是连接失败，不是未配置；如需真实上传或导入，先单独取得授权再执行。如果需要安装依赖、上传、导入平台、提交 Git，先询问用户再执行操作。
