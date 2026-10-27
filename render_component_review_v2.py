"""生成按数据接口边界拆分的设计图参考裁图；不是组件运行截图。"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


# 编号、组件编码、名称、设计图近似边界、接口数、角色说明
COMPONENTS = [
    ("01", "EpidemicPageBackground", "页面装饰背景", (0, 0, 1920, 1080), 0, "仅深蓝底色和外围装饰；地图/数字人及其像素不得作为背景资产"),
    ("02", "EpidemicHeader", "页眉标题与口号", (191, 14, 1070, 68), 0, "静态文案与装饰"),
    ("03", "EpidemicTopMetrics", "顶部六项指标", (668, 91, 583, 60), 1, "六项指标须由单次接口响应提供；否则按真实接口再拆"),
    ("04", "EpidemicDateSelector", "左侧日期选择", (164, 102, 169, 29), 0, "独立交互组件；由页面事件向下游传递日期，不自行请求业务接口"),
    ("05", "EpidemicFlowTab", "流调口径切换", (340, 169, 118, 29), 0, "流调/区域切换为独立交互组件；输出选中口径"),
    ("06", "EpidemicFlowRing", "流调总量与分类环图", (51, 216, 405, 147), 1, "总量及分类比例须由同一接口响应提供；否则继续拆分"),
    ("07", "EpidemicFlowMetrics", "流调去向与管控指标", (64, 392, 362, 218), 1, "六项流向/管控指标按单接口返回；实际接口分开时继续拆"),
    ("08", "EpidemicIsolationStats", "集中隔离管控", (1486, 144, 377, 201), 1, "三项隔离统计"),
    ("09", "EpidemicRoadStats", "道路封控", (1486, 355, 378, 244), 1, "警力及封控指标；接口不同则继续拆"),
    ("10", "EpidemicCaseChart", "左下病例柱图", (50, 645, 382, 245), 1, "双系列图表需由单接口提供相同维度的值"),
    ("11", "EpidemicTestingChart", "右下筛查趋势", (1480, 608, 384, 255), 1, "单一趋势数据源"),
    ("12", "EpidemicBottomMetrics", "中央下方横向指标", (499, 764, 926, 60), 1, "七项指标须由单接口响应提供；否则继续拆"),
    ("13", "EpidemicCaseTimeline", "阳性确诊每日动态", (466, 840, 481, 239), 1, "左栏事件；默认文案须使用合成数据"),
    ("14", "EpidemicCampusTimeline", "阳性校园处置动态", (959, 840, 492, 239), 1, "右栏事件；标题与接口语义待确认，默认文案须使用合成数据"),
]


def font(size):
    return ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", size)


def safe_image(image):
    # 截图正文可能涉及个人健康信息；遮挡其全域，包含上缘日期和首条内容。
    ImageDraw.Draw(image).rectangle((451, 877, 1469, 1079), fill=(3, 23, 43))
    return image


def render(source, output, background=None):
    if not output.is_dir():
        raise ValueError("输出目录不存在")
    targets = [output / "manifest.json", output / "overview.png"]
    targets += [output / f"{number}-{code}.png" for number, code, *_ in COMPONENTS]
    if any(target.exists() for target in targets):
        raise FileExistsError("评审文件已存在，请使用新的空目录")
    with Image.open(source) as image:
        if image.format != "JPEG" or image.size != (1920, 1080):
            raise ValueError("设计图必须是 1920×1080 JPEG")
        safe = safe_image(image.convert("RGB"))
    if background is not None:
        with Image.open(background) as image:
            if image.format != "PNG" or image.size != (3840, 2160):
                raise ValueError("整页背景必须是 3840×2160 PNG")
            background_image = image.convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
    else:
        background_image = None
    # 总览只在独立背景上画区域框，不叠加含地图的设计图像素。
    overview = Image.new("RGB", (2400, 1080), (3, 23, 43))
    if background_image is not None:
        overview.paste(background_image, (0, 0))
    draw = ImageDraw.Draw(overview)
    draw.text((1940, 18), "组件拆分 / 独立背景与区域定位", font=font(20), fill=(255, 230, 165))
    draw.text((1940, 56), "地图与数字人不实现", font=font(17), fill=(125, 223, 240))
    records = []
    for number, code, title, (x, y, width, height), interface_count, purpose in COMPONENTS:
        name = f"{number}-{code}.png"
        if number == "01":
            if background_image is None:
                placeholder = Image.new("RGB", (width, height), (3, 23, 43))
                placeholder_draw = ImageDraw.Draw(placeholder)
                placeholder_draw.rectangle((24, 88, 465, 980), outline=(24, 143, 164), width=2)
                placeholder_draw.rectangle((1452, 88, 1894, 980), outline=(24, 143, 164), width=2)
                placeholder_draw.text((700, 520), "背景占位：需独立装饰素材", font=font(23), fill=(125, 223, 240))
                placeholder.save(output / name)
            else:
                background_image.save(output / name)
        else:
            safe.crop((x, y, x + width, y + height)).save(output / name)
        if number != "01":
            draw.rectangle((x, y, x + width - 1, y + height - 1), outline=(255, 197, 61), width=2)
        row = int(number) - 1
        draw.text((1940, 101 + row * 39), f"{number}  {title}", font=font(17), fill=(255, 231, 178))
        records.append({
            "number": number, "code": code, "name": title, "bounds": [x, y, width, height],
            "reference_image": name, "interface_count": interface_count,
            "parameter_sources": ["外部组件", "window.globalPara"] if interface_count else [],
            "purpose": purpose, "redacted": number in ("13", "14"),
            "status": "待确认拆分；背景为用户提供的独立素材或占位示意，其余为设计图裁图，均非组件运行截图",
        })
    overview.save(output / "overview.png")
    (output / "manifest.json").write_text(json.dumps({
        "source": "input-image-20261027/design.jpg",
        "image_type": "总览为独立背景加区域框；组件 02-14 为设计图裁切（均非组件运行截图）",
        "excluded": ["地图", "数字人"],
        "background_source": "input-background-20261027/background.png" if background_image is not None else None,
        "notice": "总览仅展示独立背景与区域标记，不含原设计图的地图；动态局部裁图遮挡事件正文。01 使用单独提供的背景素材或占位。",
        "components": records,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("已生成 14 个组件边界参考图和整页目录")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        raise SystemExit("用法：python -I render_component_review_v2.py <设计图> <空输出目录> [独立背景图]")
    render(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]) if len(sys.argv) == 4 else None)
