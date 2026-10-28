# 单屏综合评价：从 HTML 生成

唯一页面依据：用户指定的“综合评价-单屏-风格1-3x3.html”及其直接引用的 assets/style.css、字体和背景 PNG。演示数据保持 HTML 原值，未接真实业务接口。

生成脚本：`python -I scripts/generate_eval.py <HTML绝对路径>`；目标存在时拒绝覆盖。页面清单：`eval-page/manifest.json`。地图仍为源 HTML 中的第三方 iframe，浏览器须能访问该站点且允许嵌入；卡片标题与演示图形沿用源 HTML。

六张卡片的字体声明直接来自 HTML 内嵌字体；标题的 `titleSingleColorType` 默认为渐变，`titleGradientStart` / `titleGradientEnd` 决定渐变色，切换到纯色后使用 `titleColor`。这些字段在配置转译层生成文字样式；卡片图片来源与适配方式也由配置转译层处理。柱图柱高变化时保持原 HTML 的 416 像素底线。

最新本地产物位于 `dist/eval-title-20261028/`，其中 `eval-packages/` 包含十个组件 ZIP，页面 ZIP 为 `page_城市运行管理综合评价-单屏-风格1-3x3.zip`。旧 `dist/` 产物不覆盖，仅用于追溯。

组件与页面只写在隔离工作区；ZIP 构建和本地结构校验不等于在悟空宿主中完成视觉、回填和导入验收。Chrome DevTools MCP 在本次验证中连接超时，尚未执行宿主视觉与配置回填验收。
