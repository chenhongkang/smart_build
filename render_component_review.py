"""从设计图生成组件范围参考图；输出不是组件运行截图。"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


COMPONENTS = [
    ("01", "EpidemicHeader", "页眉与顶部指标", (190, 14, 1540, 146), "epidemic-header"),
    ("02", "EpidemicLeftStats", "左侧流调统计", (46, 91, 423, 526), "epidemic-left-stats"),
    ("03", "EpidemicRightStats", "右侧隔离与道路统计", (1455, 92, 431, 510), "epidemic-right-stats"),
    ("04", "EpidemicTimeline", "底部动态列表", (451, 839, 1018, 240), "epidemic-timeline"),
    ("05", "EpidemicBottomMetrics", "底部横向指标", (500, 763, 925, 62), "epidemic-bottom-metrics"),
    ("06", "EpidemicCaseChart", "左下病例柱图", (49, 645, 385, 243), "epidemic-case-chart"),
    ("07", "EpidemicTestingChart", "右下筛查趋势", (1476, 602, 409, 257), "epidemic-testing-chart"),
]


def font(size):
    return ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", size)


def mask_timeline(image):
    # 只保留设计区域标题，遮挡截图中可能涉及个人的事件正文。
    draw = ImageDraw.Draw(image)
    draw.rectangle((451, 901, 1468, 1079), fill=(3, 23, 43))
    return image


def render(source, output):
    if not output.is_dir():
        raise ValueError("输出目录不存在")
    targets = [output / "overview.png", output / "manifest.json"]
    targets.extend(output / f"{number}-{slug}.png" for number, _, _, _, slug in COMPONENTS)
    if any(target.exists() for target in targets):
        raise FileExistsError("评审文件已存在，请使用新的空目录")
    with Image.open(source) as opened:
        if opened.format != "JPEG" or opened.size != (1920, 1080):
            raise ValueError("设计图必须是 1920×1080 的 JPEG")
        original = opened.convert("RGB")
    safe = mask_timeline(original.copy())
    overview = safe.copy()
    draw = ImageDraw.Draw(overview, "RGBA")
    records = []
    for number, code, title, (x, y, width, height), slug in COMPONENTS:
        crop_name = f"{number}-{slug}.png"
        safe.crop((x, y, x + width, y + height)).save(output / crop_name)
        draw.rectangle((x, y, x + width - 1, y + height - 1), outline=(255, 197, 61, 230), width=3)
        label_width = 54
        draw.rectangle((x, y, x + label_width, y + 29), fill=(7, 34, 57, 240))
        draw.text((x + 8, y + 2), number, font=font(18), fill=(255, 240, 173, 255))
        records.append({
            "number": number, "code": code, "name": title, "bounds": [x, y, width, height],
            "source_directory": f"components/{slug}/", "reference_image": crop_name,
            "status": "候选源码，未运行验证", "redacted": slug == "epidemic-timeline",
        })
    overview.save(output / "overview.png")
    manifest = {
        "source": "input-image-20261027/design.jpg",
        "image_type": "设计图区域裁切（非组件运行截图）",
        "excluded": ["地图", "数字人"],
        "notice": "底部动态事件正文已遮挡；默认事件使用合成演示数据。",
        "components": records,
    }
    (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("已生成 1 张范围总览、7 张局部参考图和组件清单")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("用法：python -I render_component_review.py <设计图> <空输出目录>")
    render(Path(sys.argv[1]), Path(sys.argv[2]))
