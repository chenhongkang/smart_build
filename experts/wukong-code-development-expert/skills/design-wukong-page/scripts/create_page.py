#!/usr/bin/env python3
"""Generate one lightweight dashboard HTML that references shared site assets."""

from __future__ import annotations

import argparse
import re
from html import escape
from pathlib import Path


SKILL_ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = SKILL_ROOT / "assets"
OUTPUT_DIR = SKILL_ROOT / "已生成页面"
MENU_NAMES = ("燃气监管", "供热监管", "供水监管", "综合态势", "排水监管", "污水监管", "道路桥梁")


def normalize_screen(value: str) -> str:
    aliases = {"single": "single", "单屏": "single", "double": "double", "双屏": "double", "双排": "double"}
    try:
        return aliases[value.strip().lower()]
    except KeyError as exc:
        raise argparse.ArgumentTypeError("screen必须是single/单屏或double/双屏") from exc


def normalize_style(value: str) -> int:
    value = value.strip().lower().replace("风格", "").replace("style-", "")
    if value not in {"1", "2", "3"}:
        raise argparse.ArgumentTypeError("style必须是1、2或3")
    return int(value)


def normalize_layout(value: str) -> str:
    value = value.strip().lower().replace("×", "x")
    if not re.fullmatch(r"\d+x\d+", value):
        raise argparse.ArgumentTypeError("layout格式应为LxR，例如3x5")
    return value


def validate_layout(screen: str, layout: str) -> None:
    left, right = (int(item) for item in layout.split("x"))
    allowed = range(1, 4) if screen == "single" else range(2, 7)
    if left not in allowed or right not in allowed:
        limits = "1至3" if screen == "single" else "2至6"
        raise SystemExit(f"{screen}布局左右卡片数都必须在{limits}之间")


def safe_filename(name: str) -> str:
    name = name.strip()
    if name.lower().endswith(".html"):
        name = name[:-5]
    if not name or name in {".", ".."} or Path(name).name != name or "/" in name or "\\" in name:
        raise SystemExit("name必须是不含路径分隔符的页面文件名")
    return f"{name}.html"


def rewrite_shared_paths(html: str) -> str:
    html = re.sub(r'href="(style\.css|double\.css)"', r'href="../assets/\1"', html)
    html = re.sub(r'src="(?!https?:|data:|\.\./assets/)([^"]+)"', r'src="../assets/\1"', html)
    return html


def build_menu(names: list[str], active: str | None) -> str:
    if active and not names:
        raise SystemExit("指定menu-active时必须同时提供menu列表")
    if not names:
        return ""
    if len(names) > 7 or len(set(names)) != len(names) or any(name not in MENU_NAMES for name in names):
        raise SystemExit("menu只允许从7个公共菜单中选择1至7个且不能重复")
    if active and active not in names:
        raise SystemExit("menu-active必须是menu列表中的一项")
    base = [0, 1, 2, 3, 2, 1, 0] if len(names) % 2 else [0, 1, 2, 2, 1, 0]
    start = (len(base) - len(names)) // 2
    levels = base[start : start + len(names)]
    items = []
    for name, level in zip(names, levels):
        active_class = " is-active" if name == active else ""
        current = ' aria-current="page"' if name == active else ""
        root = "../assets/通用素材/底部菜单"
        items.append(
            f'        <button class="bottom-menu__item menu-level-{level}{active_class}" type="button" aria-label="{name}"{current}>'
            f'<img class="bottom-menu__state bottom-menu__state--idle" src="{root}/{name}-未点击.png" alt="">'
            f'<img class="bottom-menu__state bottom-menu__state--active" src="{root}/{name}-点击.png" alt=""></button>'
        )
    return '      <nav class="bottom-menu" aria-label="大屏业务菜单">\n' + "\n".join(items) + "\n      </nav>\n"


def build_html(screen: str, style: int, layout: str, title: str, menu: list[str] | None = None, menu_active: str | None = None) -> str:
    if style == 3 and screen != "single":
        raise SystemExit("风格3目前仅支持单屏")
    template = SITE_DIR / ("index.html" if screen == "single" else "double.html")
    html = rewrite_shared_paths(template.read_text(encoding="utf-8"))
    if style == 3:
        html = html.replace(
            '<link rel="stylesheet" href="../assets/style.css">',
            '<link rel="stylesheet" href="../assets/style.css">\n  <link rel="stylesheet" href="../assets/style3.css">',
            1,
        )
        html = re.sub(
            r'\s*<img class="dashboard__layer dashboard__theme dashboard__theme--style-[12]"[^>]*>',
            "",
            html,
        )
        html = html.replace(
            '<header class="dashboard__header">',
            '<img class="dashboard__layer dashboard__theme dashboard__theme--style-3" src="../assets/单屏-深蓝-风格3/单屏主题-深蓝3.svg" alt="">\n      <header class="dashboard__header">',
            1,
        )
    html = re.sub(
        r'(<article\s+class=["\']data-card["\']>\s*<h2>.*?</h2>)(\s*</article>)',
        r'\1<div class="card-content"></div>\2',
        html,
        flags=re.S,
    )
    body_class = f"style-{style} layout-{layout}"
    if screen == "double":
        body_class = f"screen-double {body_class}"
    html = re.sub(r'<body class="[^"]*">', f'<body class="{body_class}">', html, count=1)
    safe_title = escape(title, quote=False)
    html = re.sub(r"<title>.*?</title>", f"<title>{safe_title}</title>", html, count=1)
    html = re.sub(r"<h1>.*?</h1>", f"<h1>{safe_title}</h1>", html, count=1)
    menu_html = build_menu(menu or [], menu_active)
    if menu_html:
        html = html.replace("    </section>\n  </main>", menu_html + "    </section>\n  </main>", 1)
    html = html.replace("</head>", '  <style id="page-style">\n    /* 页面专属样式写在这里；不要复制共享资源。 */\n  </style>\n</head>', 1)
    html = html.replace("</body>", '  <script id="page-script">\n    // 页面专属交互写在这里。\n  </script>\n</body>', 1)
    return html


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screen", type=normalize_screen, default="single")
    parser.add_argument("--style", type=normalize_style, default=1)
    parser.add_argument("--layout", type=normalize_layout, default="3x3")
    parser.add_argument("--name", required=True, help="输出文件名，不含目录")
    parser.add_argument("--title", default="可视化数据大屏")
    parser.add_argument("--menu", help="按显示顺序传入逗号分隔的底部菜单；省略时不生成菜单")
    parser.add_argument("--menu-active", help="指定一个默认高亮菜单；省略时全部为未点击状态")
    parser.add_argument("--overwrite", action="store_true")
    args = parser.parse_args()

    validate_layout(args.screen, args.layout)
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    output = OUTPUT_DIR / safe_filename(args.name)
    if output.exists() and not args.overwrite:
        raise SystemExit(f"文件已存在：{output}；需要重建时添加--overwrite")
    menu = [item.strip() for item in args.menu.split(",") if item.strip()] if args.menu else []
    output.write_text(build_html(args.screen, args.style, args.layout, args.title, menu, args.menu_active), encoding="utf-8")
    print(output)


if __name__ == "__main__":
    main()
