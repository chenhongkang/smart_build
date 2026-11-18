#!/usr/bin/env python3
"""Extract card components from the bundled single-file component library."""
from __future__ import annotations

import re
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = ROOT / "已生成页面/燃气业务-单屏-风格1-3x3.html"
COMPONENTS = ROOT / "assets/可视化组件.html"


@lru_cache(maxsize=1)
def library_source() -> str:
    return COMPONENTS.read_text(encoding="utf-8")


def shared_styles() -> str:
    """Include the library's embedded fonts once per generated page."""
    return style_by_id("shared-fonts")


def style_by_id(style_id: str) -> str:
    match = re.search(r'<style\b[^>]*id="' + re.escape(style_id) + r'"[^>]*>(.*?)</style>', library_source(), re.S)
    if not match:
        raise ValueError(f"组件库缺少样式：{style_id}")
    return match.group(1)


def component_layout(selector: str) -> str:
    return f"""
    {selector} {{ position:relative;container-type:size;display:flex;align-items:center;
      justify-content:center;width:100%;height:100%;min-width:0;min-height:0; }}
    {selector} > [data-component] {{
      width:min(100%,var(--design-width),calc(100cqh * var(--design-ratio)));
      max-width:100%;flex:none;background:transparent; }}
    """


def extract_component(component_id: str, scope: str) -> tuple[str, str]:
    """Return only the selected component markup and its scoped CSS.

    The library uses data-component selectors; no gallery DOM or external
    component pages are needed. These example components are static displays.
    """
    source = library_source()
    match = re.search(r'<!-- BEGIN ' + re.escape(component_id) + r' -->(.*?)<!-- END ' + re.escape(component_id) + r' -->', source, re.S)
    if not match:
        raise ValueError(f"组件库中不存在组件：{component_id}")
    preview = re.search(r'<div class="component-card__preview">(.*)</div>\s*</article>\s*$', match.group(1), re.S)
    if not preview:
        raise ValueError(f"组件预览结构无法识别：{component_id}")
    markup = preview.group(1).strip()
    # Avoid collisions between SVG/label IDs across cards.
    ids = re.findall(r'\bid="([^"]+)"', markup)
    styles = style_by_id(f"style-{component_id}")
    for element_id in ids:
        renamed = f"{scope}-{element_id}"
        markup = markup.replace(f'id="{element_id}"', f'id="{renamed}"')
        markup = markup.replace(f'#{element_id})', f'#{renamed})')
        markup = markup.replace(f'href="#{element_id}"', f'href="#{renamed}"')
        markup = markup.replace(f'aria-labelledby="{element_id}"', f'aria-labelledby="{renamed}"')
        styles = styles.replace(f'#{element_id})', f'#{renamed})')
    return styles, markup


def main() -> None:
    page = PAGE.read_text(encoding="utf-8")
    entries = {
        "B2024049": "燃气企业分类数据，组件编号A202509",
        "D202409-1": "供气量386.67万立方米，LNG补气量17.09万立方米，组件编号A202545",
        "C202413-3": "阀门设备三指标，组件编号A202518",
        "B2024179": "component",
        "C202432-2": "随瓶安检指标，组件编号A202546",
        "B2024058-3": "安全指数1000",
    }
    for old, new in zip(
        ("左侧标题1", "左侧标题2", "左侧标题3", "右侧标题1", "右侧标题2", "右侧标题3"),
        ("燃气企业规模", "供气能力与补气", "阀门设备状态", "设备在线监测", "安全巡检告警", "燃气安全指数"),
    ):
        page = page.replace(old, new)
    all_styles = [shared_styles()]
    # Fill the six card-content hosts in DOM order.
    for index, (name, _description) in enumerate(entries.items(), start=1):
        scope = f"zci{index}"
        styles, markup = extract_component(name, scope)
        all_styles.append(f"/* {name} */\n{styles}")
        replacement = f'<div class="card-content zart-inline zart-inline--static zart-inline--{index}">{markup}</div>'
        page = page.replace('<div class="card-content"></div>', replacement, 1)
    injected = '<style id="zart-inline-styles">\n' + '\n'.join(all_styles) + '\n</style>'
    overrides = '<style id="zart-inline-overrides">' + component_layout('.zart-inline--static') + '</style>'
    page = page.replace('</head>', injected + '\n' + overrides + '\n</head>', 1)
    page = re.sub(r'<script id="page-script">.*?</script>', '<script id="page-script">/* 静态 div 组件已在生成阶段内嵌。 */</script>', page, flags=re.S)
    PAGE.write_text(page, encoding="utf-8")
    print(PAGE)


if __name__ == "__main__":
    main()
