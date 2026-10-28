"""把指定的 3×3 单屏 HTML 转为隔离工作区中的悟空组件与页面清单。"""
import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COMPONENTS = ROOT / "components"
OUTPUT = ROOT / "eval-page"
EXPECTED = [
    ("EvalOverview", "B2024049"), ("EvalWaterLevel", "C202413-3"),
    ("EvalRanking", "B2024179"), ("EvalDimension", "B2024058-2"),
    ("EvalRegionScore", "A2025157"), ("EvalDistrictCompare", "A2025159"),
]
FRAMES = ["EvalBackground", "EvalMap", "EvalHeader", "EvalCaption"]


def group(name, fields):
    return {"name": name, "displayName": name, "warp": "w-collapse", "className": "rowTwo", "value": fields}


def field(name, label, value, kind="w-input"):
    return [
        {"name": "", "displayName": label, "value": "", "type": "w-label", "className": "w30"},
        {"name": name, "displayName": label, "value": value, "type": kind, "className": "w70"},
    ]


def title_color_fields():
    return [
        {"name": "", "displayName": "标题颜色模式", "value": "", "type": "w-label", "className": "w30"},
        {"name": "titleSingleColorType", "displayName": "标题颜色模式", "value": "titleGradient", "type": "w-slider-buttons", "needRelation": True, "className": "w70", "options": [{"name": "纯色", "value": "titleNormal"}, {"name": "渐变", "value": "titleGradient"}]},
        {**field("titleColor", "标题颜色", "#ffffff", "w-color-picker")[0], "relation": {"$&&": ["titleNormal"]}},
        {**field("titleColor", "标题颜色", "#ffffff", "w-color-picker")[1], "relation": {"$&&": ["titleNormal"]}},
        *[{**item, "relation": {"$&&": ["titleGradient"]}} for item in field("titleGradientStart", "渐变起始色", "#ffffff", "w-color-picker")],
        *[{**item, "relation": {"$&&": ["titleGradient"]}} for item in field("titleGradientEnd", "渐变结束色", "#86c6ff", "w-color-picker")],
    ]


def title_style():
    return '        titleStyle: { fontSize: pageContent?.titleFontSize + "px", ...(pageContent?.titleSingleColorType === "titleNormal" ? { color: pageContent?.titleColor, backgroundImage: "none", WebkitTextFillColor: pageContent?.titleColor } : { backgroundImage: `linear-gradient(to bottom, ${pageContent?.titleGradientStart} 0%, ${pageContent?.titleGradientStart} 30%, ${pageContent?.titleGradientEnd} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }) },'


def image_fields(source):
    return [
        *field("bgImageSource", "图片来源", "upload", "w-slider-buttons")[:-1],
        {"name": "bgImageSource", "displayName": "图片来源", "value": "upload", "type": "w-slider-buttons", "needRelation": True, "className": "w70", "options": [{"name": "本地图片", "value": "upload"}, {"name": "在线地址", "value": "onlineUrl"}]},
        {"name": "", "displayName": "本地图片", "value": "", "type": "w-label", "className": "w30", "relation": {"$&&": ["upload"]}},
        {"name": "imageUrl", "displayName": "上传图片", "value": source, "type": "w-image-upload", "className": "w70", "config": {"url": "/free/image/upload?@state=single&kind=style"}, "relation": {"$&&": ["upload"]}},
        {"name": "", "displayName": "在线地址", "value": "", "type": "w-label", "className": "w30", "relation": {"$&&": ["onlineUrl"]}},
        {"name": "onlineUrl", "displayName": "在线地址", "value": "", "type": "w-input", "className": "w70", "relation": {"$&&": ["onlineUrl"]}},
        *field("fit", "图片适配", "100% 100%", "w-select")[:-1],
        {"name": "fit", "displayName": "图片适配", "value": "100% 100%", "type": "w-select", "className": "w70", "options": [{"name": "拉伸", "value": "100% 100%"}, {"name": "覆盖", "value": "cover"}, {"name": "包含", "value": "contain"}]},
    ]


def update_settings(folder, code, label, bounds, groups, passive=False):
    path = folder / "config/settings.json"
    settings = json.loads(path.read_text(encoding="utf-8"))
    settings["base"].update({"moduleText": label, "developer": "mcp-demo", "updateContent": "根据指定 HTML 还原"})
    settings["configuration"].append(group("页面内容", groups))
    for section in settings["configuration"]:
        if section["name"] == "screen":
            for item in section["value"]:
                if item["name"] in ("x", "y", "width", "height"):
                    item["value"] = bounds[("x", "y", "width", "height").index(item["name"])]
        if passive and section["name"] == "noDataConfig":
            section["value"][0]["value"] = False
    path.write_text(json.dumps(settings, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_data(folder, values):
    content = {"data": [values], "dataMapping": [
        {"name": "$[*]." + key, "value": "$[*]." + key, "type": "string" if isinstance(value, str) else "object", "state": "success"}
        for key, value in values.items()
    ]}
    (folder / "config/data.json").write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def component_source(code, fallback):
    original = (COMPONENTS / code / "index.ts").read_text(encoding="utf-8")
    needle = "    getConfigs = getConfigs;"
    addition = "\n\n    get displayData(): any {\n        return this.cardData?.[0] || " + json.dumps(fallback, ensure_ascii=False) + ";\n    }"
    assert original.count(needle) == 1
    (COMPONENTS / code / "index.ts").write_text(original.replace(needle, needle + addition), encoding="utf-8")


def write_view(folder, code, markup, css, values, groups, bounds, label, passive=False):
    update_settings(folder, code, label, bounds, groups, passive)
    write_data(folder, values)
    component_source(code, values)
    template = '<article class="' + code + '" :style="style">\n    <TreasureDataLoading v-if="getShowLoading()" :config="loadingDataConfig"></TreasureDataLoading>\n    <TreasureNoData v-else-if="isShowNoData" :config="noDataConfig"></TreasureNoData>\n    <div v-else class="container">' + markup + '</div>\n</article>\n'
    (folder / "index.html").write_text(template, encoding="utf-8")
    (folder / "index.scss").write_text('@charset "UTF-8";\n.' + code + ' {\n  @include size;\n  overflow: hidden;\n  font-family: "DIN Alternate", "Microsoft YaHei", sans-serif;\n  .container { width: 100%; height: 100%; position: relative; overflow: hidden; }\n' + css + '\n}\n', encoding="utf-8")


def inline_fonts(css, token):
    rules = '\n'.join(line for line in css.splitlines() if f'[data-component="{token}"]' in line)
    rules += '\nfont-family:"DIN Alternate"'
    faces = re.findall(r'@font-face\{[^}]+\}', css)
    return '\n'.join(face for face in faces if re.search(
        r'(?<![\w-])' + re.escape(re.search(r'font-family:("[^"]+"|[\w]+)', face).group(1).strip('"')) + r'(?![\w-])', rules
    ))


def bind_text(markup):
    values = []
    def replace(match):
        tag, attrs, value = match.groups()
        if not value.strip():
            return match.group(0)
        offset = len(values)
        values.append(value)
        return f'<{tag}{attrs or ""}>{{{{displayData.text[{offset}]}}}}'
    markup = re.sub(r'<(p|span|b|h1)(\s[^>]*)?>([^<>]+)(?=<)', replace, markup)
    return markup, values


def card(folder, code, token, label, bounds, original, css, font_rules, asset):
    entries = re.findall(r'<article class="data-card"><h2>(.*?)</h2>(.*?)(?=</article>)', original, re.S)
    entry = next(section for title, section in entries if f'data-component="{token}"' in section)
    start = entry.index('<div data-component=')
    content = entry[start:]
    content = re.sub(r' data-count-up=""| data-chart-state="pending"', '', content)
    content = content[:content.rfind('</div></div>')] + '</div>' if content.endswith('</div></div>') else content
    content, texts = bind_text(content)
    content = content.replace('data-motion="off"', '')
    artwork_rules = []
    for line in css.splitlines():
        if f'[data-component="{token}"]' in line or re.match(r'@keyframes\s*' + re.escape({"B2024049": "b2024049", "C202413-3": "c2024133", "B2024179": "b2024179", "B2024058-2": "b20240582", "A2025157": "A2025157", "A2025159": "A2025159"}[token]), line):
            artwork_rules.append(line)
    # The source chart is a fixed composition; data text is updated through the host,
    # while fills/columns below are bound to numerical samples when present.
    extra_values = {}
    if token == "A2025157":
        widths = re.findall(r'--fill-width:([\d.]+)%', content)
        extra_values["widths"] = [float(x) for x in widths]
        def bar(match):
            idx = bar.count
            bar.count += 1
            return f':style="{{ top: \'{match.group(1)}\', \'--fill-width\': displayData.widths[{idx}] + \'%\' }}"'
        bar.count = 0
        content = re.sub(r'style="top:([\d.]+%);--fill-width:[\d.]+%"', bar, content)
    if token == "A2025159":
        extra_values["columnHeights"] = [float(x) for x in re.findall(r'<rect class="districtbar-column"[^>]*\bheight="([\d.]+)"', content)]
        def column(match):
            idx = column.count
            column.count += 1
            return match.group(1) + ':height="displayData.columnHeights[' + str(idx) + ']"' + match.group(2)
        column.count = 0
        content = re.sub(r'(<rect class="districtbar-column"[^>]*?)\bheight="[\d.]+"([^>]*>)', column, content)
        for index, height in enumerate(extra_values["columnHeights"]):
            column_pattern = r'(<rect class="districtbar-column"[^>]*?)\by="[\d.]+"(?=[^>]*:height="displayData.columnHeights\[' + str(index) + r'\]")'
            content, count = re.subn(column_pattern, lambda match: match.group(1) + f':y="416 - displayData.columnHeights[{index}]"', content)
            assert count == 1 and height > 0, (token, index)
    if token == "B2024058-2":
        content = content.replace('role="img"', 'role="group"')
    root_rule = f'[data-component="{token}"]{{'
    artwork_rules = [line.replace(root_rule, root_rule + 'background:transparent;') if line.startswith(root_rule) else line for line in artwork_rules]
    image = './static/resource/card-bg.png'
    markup = f'<h2 :style="parsedConfig.titleStyle">{{{{parsedConfig.title}}}}</h2><div class="card-content"><div class="eval-visual">{content}</div></div>'
    visual_width = re.search(r'--design-width:(\d+)px;--design-ratio:(\d+/\d+)', entry)
    assert visual_width, token
    width, ratio = visual_width.groups()
    visual_css = '\n'.join([
        '  .container { background-color: #031d3e; background-position: center; background-repeat: no-repeat; }',
        '  h2 { position:absolute;z-index:2;top:4px;left:44px;margin:0;line-height:28px;white-space:nowrap; }',
        '  .card-content {position:absolute;top:60px;right:20px;bottom:20px;left:20px;display:flex;align-items:center;justify-content:center;overflow:hidden;container-type:size;}',
        f'  .eval-visual {{ width:min(100%,{width}px,calc(100cqh * ({ratio}))); max-height:100%; flex:none; }}',
        '  .eval-visual > [data-component] {width:100%;max-width:100%;background:transparent;}',
        *artwork_rules,
    ])
    group_fields = [*field('titleText', '卡片标题', label), *field('titleFontSize', '标题字号', 22, 'w-input-number'),
                    *title_color_fields(), *image_fields(image)]
    shutil.copy2(asset, folder / 'assets/resource/card-bg.png')
    write_view(folder, code, markup, visual_css, {"text": texts, **extra_values}, group_fields, bounds, label)
    style_path = folder / 'index.scss'
    style_path.write_text(style_path.read_text(encoding='utf-8').replace('@charset "UTF-8";\n', '@charset "UTF-8";\n' + font_rules + '\n', 1), encoding='utf-8')
    config = folder / "utils/get-config.ts"
    source = config.read_text(encoding="utf-8")
    source = source.replace('        ...screen,', '        ...screen,\n        title: pageContent?.titleText,\n' + title_style() + '\n        backgroundImgStyle: { backgroundImage: `url(${pageContent?.bgImageSource === "upload" ? pageContent?.imageUrl : pageContent?.onlineUrl})`, backgroundSize: pageContent?.fit },')
    source = source.replace('select } = reduceConfig', 'select, 页面内容: pageContent } = reduceConfig')
    config.write_text(source, encoding="utf-8")
    html_path = folder / 'index.html'
    html_path.write_text(html_path.read_text(encoding='utf-8').replace('<div v-else class="container">', '<div v-else class="container" :style="parsedConfig.backgroundImgStyle">'), encoding='utf-8')


def run(html):
    original = html.read_text(encoding="utf-8")
    if len(re.findall(r'<article class="data-card">', original)) != 6 or '<body class="style-1 layout-3x3">' not in original:
        raise ValueError('HTML 不是预期的风格1-3x3结构')
    css = original.split('<style id="page-style">', 1)[1].split('</style>', 1)[0]
    assets = html.parent.parent / 'assets'
    base = assets / '单屏-深蓝-风格1'
    theme = base / '背景底图-风格1.png'
    card_bg = base / '单屏卡片-深蓝1-1.png'
    # Resolve names from actual HTML/CSS, rather than treating an unrelated image as reference.
    theme = assets / re.search(r'class="dashboard__layer dashboard__theme dashboard__theme--style-1" src="\.\./assets/([^"]+)', original).group(1)
    common_css = (assets / 'style.css').read_text(encoding='utf-8')
    card_bg = assets / re.search(r'--card-small:\s*url\("\.\/([^"]+)"\)', common_css).group(1)
    assert theme.is_file() and card_bg.is_file()
    codes = FRAMES + [code for code, _ in EXPECTED]
    existing = [code for code in codes if (COMPONENTS / code).exists()]
    if OUTPUT.exists() or existing not in ([], codes[:-1]):
        raise FileExistsError('目标组件或页面清单已存在；为避免覆盖，停止生成')
    resume = existing == codes[:-1] and not OUTPUT.exists()
    if resume and (COMPONENTS / 'EvalRegionScore' / 'index.html').read_text(encoding='utf-8') != (ROOT / 'src/template/index.html').read_text(encoding='utf-8').replace('class="template"', 'class="EvalRegionScore"'):
        raise FileExistsError('断点组件内容已修改，不自动覆盖')
    manifest = {"title": "城市运行管理综合评价", "canvas": [1920, 1080], "components": []}
    frames = [
        ("EvalMap", "在线地图", [0, 0, 1920, 1080]),
        ("EvalBackground", "风格1背景", [0, 0, 1920, 1080]),
        ("EvalHeader", "页面标题及摘要", [0, 0, 1920, 80]),
        ("EvalCaption", "中央说明", [480, 80, 960, 72]),
    ]
    bounds = [[30, 80 + i * 329, 460, 314] for i in range(3)] + [[1430, 80 + i * 329, 460, 314] for i in range(3)]
    names = [title for title, _ in re.findall(r'<article class="data-card"><h2>(.*?)</h2>(.*?)(?=</article>)', original, re.S)]
    manifest['components'] = [{"code": code, "name": name, "bounds": rect} for code, name, rect in frames] + [
        {"code": code, "name": name, "bounds": rect} for (code, _), name, rect in zip(EXPECTED, names, bounds)]
    for code in codes:
        if resume and code != 'EvalRegionScore':
            continue
        if not (COMPONENTS / code).exists():
            result = subprocess.run(['node', str(ROOT / 'scripts/addto.cjs'), code], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
            if result.returncode:
                raise RuntimeError(result.stderr or result.stdout)
        folder = COMPONENTS / code
        if code == 'EvalBackground':
            shutil.copy2(theme, folder / 'assets/resource/theme.png')
            source = './static/resource/theme.png'
            markup = '<div class="backdrop" :style="parsedConfig.backgroundImgStyle"></div>'
            css_text = ' .backdrop {width:100%;height:100%;pointer-events:none;} '
            groups = image_fields(source)
            values = {"enabled": True}
            write_view(folder, code, markup, css_text, values, groups, [0, 0, 1920, 1080], '风格1背景', True)
            config = folder / 'utils/get-config.ts'
            text = config.read_text(encoding='utf-8').replace('select } = reduceConfig', 'select, 页面内容: pageContent } = reduceConfig')
            text = text.replace('        ...screen,', '        ...screen,\n        backgroundImgStyle: { backgroundImage: `url(${pageContent?.bgImageSource === "upload" ? pageContent?.imageUrl : pageContent?.onlineUrl})`, backgroundSize: pageContent?.fit },')
            config.write_text(text, encoding='utf-8')
        elif code == 'EvalMap':
            url = re.search(r'<iframe[^>]+src="([^"]+)"', original).group(1)
            markup = '<iframe class="map" :src="parsedConfig.mapOnlineUrl" title="中国地图" loading="eager" referrerpolicy="strict-origin-when-cross-origin"></iframe>'
            css_text = ' .map {position:absolute;top:50%;left:50%;width:133.333333%;height:100%;transform:translate(-50%,-50%);border:0;background:#020b19;} '
            write_view(folder, code, markup, css_text, {"enabled": True}, field('mapOnlineUrl', '地图在线地址', url), [0, 0, 1920, 1080], '在线地图', True)
            config = folder / 'utils/get-config.ts'
            config.write_text(config.read_text(encoding='utf-8').replace('select } = reduceConfig', 'select, 页面内容: pageContent } = reduceConfig').replace('        ...screen,', '        ...screen,\n        mapOnlineUrl: pageContent?.mapOnlineUrl,'), encoding='utf-8')
        elif code == 'EvalHeader':
            title = re.search(r'<header class="dashboard__header"><h1>(.*?)</h1></header>', original).group(1)
            markup = '<div class="left"><span>{{displayData.label}}</span><strong>{{displayData.participants}}</strong><span>{{displayData.unit}}</span><span>{{displayData.scoreLabel}}</span><strong>{{displayData.score}}</strong><span>{{displayData.scoreUnit}}</span></div><h1 :style="parsedConfig.titleStyle">{{parsedConfig.title}}</h1><div class="right">{{displayData.period}}</div>'
            css_text = ' .container {color:#b0cfe7;} .left,.right {position:absolute;top:24px;font-size:14px;} .left {left:40px;display:flex;gap:6px;} .left strong {color:white;font-size:24px;margin-right:18px;} .right {right:40px;} h1 {position:absolute;left:50%;top:12px;transform:translateX(-50%);white-space:nowrap;margin:0;font-weight:400;} '
            values = {"label": "参评对象", "participants": "32", "unit": "家", "scoreLabel": "综合得分", "score": "87.4", "scoreUnit": "分", "period": "评价周期：2026年10月"}
            groups = [*field('titleText', '页面标题', title), *field('titleFontSize', '标题字号', 39, 'w-input-number'), *title_color_fields()]
            write_view(folder, code, markup, css_text, values, groups, [0, 0, 1920, 80], '页面标题及摘要')
            config = folder / 'utils/get-config.ts'
            config.write_text(config.read_text(encoding='utf-8').replace('select } = reduceConfig', 'select, 页面内容: pageContent } = reduceConfig').replace('        ...screen,', '        ...screen,\n        title: pageContent?.titleText,\n' + title_style()), encoding='utf-8')
        elif code == 'EvalCaption':
            caption = re.search(r'<div class="dashboard__center-caption">(.*?)</div>', original).group(1)
            markup = '<p :style="parsedConfig.captionStyle">{{parsedConfig.captionText}}</p>'
            css_text = ' p {margin:0;text-align:center;white-space:nowrap;padding-top:0;font-weight:600;} '
            write_view(folder, code, markup, css_text, {"enabled": True}, [*field('captionText', '中央说明', caption), *field('captionFontSize', '文字字号', 18, 'w-input-number'), *field('captionColor', '文字颜色', '#c6ecff', 'w-color-picker')], [480, 80, 960, 72], '中央说明', True)
            config = folder / 'utils/get-config.ts'
            config.write_text(config.read_text(encoding='utf-8').replace('select } = reduceConfig', 'select, 页面内容: pageContent } = reduceConfig').replace('        ...screen,', '        ...screen,\n        captionText: pageContent?.captionText,\n        captionStyle: { fontSize: pageContent?.captionFontSize + "px", color: pageContent?.captionColor },'), encoding='utf-8')
        else:
            index = [pair[0] for pair in EXPECTED].index(code)
            card(folder, code, EXPECTED[index][1], names[index], bounds[index], original, css, inline_fonts(css, EXPECTED[index][1]), card_bg)
    OUTPUT.mkdir()
    (OUTPUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (OUTPUT / 'README.md').write_text('# 单屏综合评价：从 HTML 生成\n\n唯一页面依据：用户指定的“综合评价-单屏-风格1-3x3.html”及其直接引用的 assets/style.css、字体和背景 PNG。演示数据保持 HTML 原值，未接真实业务接口。\n\n生成脚本：`python -I scripts/generate_eval.py <HTML绝对路径>`；目标存在时拒绝覆盖。页面清单：`eval-page/manifest.json`。地图仍为源 HTML 中的第三方 iframe，浏览器须能访问该站点且允许嵌入；卡片标题与演示图形沿用源 HTML。\n\n组件与页面只写在隔离工作区；ZIP 构建和本地结构校验不等于在悟空宿主中完成视觉、回填和导入验收。\n', encoding='utf-8')
    print('生成 10 个组件及页面清单：' + str(OUTPUT / 'manifest.json'))


def check(html):
    manifest = json.loads((OUTPUT / 'manifest.json').read_text(encoding='utf-8'))
    assert manifest['canvas'] == [1920, 1080]
    assert len(manifest['components']) == 10
    for item in manifest['components']:
        folder = COMPONENTS / item['code']
        for name in ('index.ts', 'index.html', 'index.scss', 'config/settings.json', 'config/data.json', 'config/interaction.json', 'assets/resource/cover.png'):
            assert (folder / name).is_file(), folder / name
    assert hashlib.sha256(html.read_bytes()).hexdigest() == (OUTPUT / 'html.sha256').read_text(encoding='ascii').strip()
    print('页面来源及 10 个组件文件校验通过')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--finish', action='store_true')
    parser.add_argument('html', type=Path)
    args = parser.parse_args()
    if args.check:
        check(args.html)
    elif args.finish:
        if hashlib.sha256(args.html.read_bytes()).hexdigest() != (OUTPUT / 'html.sha256').read_text(encoding='ascii').strip():
            raise ValueError('HTML 来源已变化，拒绝续生成')
        code, token = EXPECTED[-1]
        folder = COMPONENTS / code
        if folder.exists():
            skeleton = (ROOT / 'src/template/index.html').read_text(encoding='utf-8').replace('class="template"', f'class="{code}"')
            if (folder / 'index.html').read_text(encoding='utf-8') != skeleton:
                raise FileExistsError('最后一个组件已修改，不覆盖')
        manifest = json.loads((OUTPUT / 'manifest.json').read_text(encoding='utf-8'))
        item = next(entry for entry in manifest['components'] if entry['code'] == code)
        original = args.html.read_text(encoding='utf-8')
        css = original.split('<style id="page-style">', 1)[1].split('</style>', 1)[0]
        assets = args.html.parent.parent / 'assets'
        common_css = (assets / 'style.css').read_text(encoding='utf-8')
        card_bg = assets / re.search(r'--card-small:\s*url\("\.\/([^"]+)"\)', common_css).group(1)
        if not folder.exists():
            result = subprocess.run(['node', str(ROOT / 'scripts/addto.cjs'), code], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
            if result.returncode:
                raise RuntimeError(result.stderr or result.stdout)
        card(folder, code, token, item['name'], item['bounds'], original, css, inline_fonts(css, token), card_bg)
        print('续生成：' + code)
    else:
        run(args.html)
        (OUTPUT / 'html.sha256').write_text(hashlib.sha256(args.html.read_bytes()).hexdigest() + '\n', encoding='ascii')


if __name__ == '__main__':
    main()
