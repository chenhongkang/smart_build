"""从城市生命线设计图生成待确认的组件区域裁图，不生成可运行组件。"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


# 编号、编码、名称、区域(x,y,w,h)、拟用接口数、待核对的数据边界
COMPONENTS = [
    ("01", "LifelineBackground", "独立整页背景", (0, 0, 1921, 538), 0, "本页面独立背景图；适配比例须在真实页面预览校准"),
    ("02", "LifelineHeader", "标题与徽标", (11, 11, 464, 62), 0, "静态标题与装饰"),
    ("03", "LifelineNav", "顶部监管导航", (544, 17, 1102, 55), 0, "导航可切换；输出所选栏目，页面切换行为待确认"),
    ("04", "LifelineClock", "右上日期时间", (1696, 9, 220, 67), 0, "时间展示；是否可手动选择待核对"),
    ("05", "LifelineBridgeRing", "桥梁总数环图", (24, 111, 132, 126), 1, "桥梁总量及占比，单接口来源待确认"),
    ("06", "LifelineBridgeCategories", "桥梁结构分类", (151, 111, 116, 125), 1, "不同结构类别数量和占比，单接口来源待确认"),
    ("07", "LifelineRoadTypes", "道路类型", (32, 243, 236, 153), 1, "道路类型统计；若不同来源需继续拆"),
    ("08", "LifelineBridgeFacilities", "桥梁养护等级", (33, 402, 234, 125), 1, "养护等级对应数量，单接口来源待确认"),
    ("09", "LifelineInspectionTrend", "巡检趋势", (288, 108, 251, 147), 1, "月份趋势，日期标签非选择控件"),
    ("10", "LifelineInspectionRecords", "巡检记录", (288, 265, 252, 262), 1, "桥梁、巡检人、巡检时间的记录列表"),
    ("11", "LifelineHazardProgress", "隐患治理进度", (1381, 108, 252, 29), 1, "已排查、整治中、已完成三项；来源待确认"),
    ("12", "LifelineHazardByArea", "隐患区域柱图", (1380, 139, 256, 90), 1, "各行政区隐患量；与进度不同源时维持拆分"),
    ("13", "LifelineDeviceOverview", "物联设备概览", (1386, 265, 245, 111), 1, "设备总数、在线、离线；单接口来源待确认"),
    ("14", "LifelineDeviceGroups", "物联设备分类", (1385, 375, 247, 153), 1, "多类设备的总量/在线量，实际多源则继续拆"),
    ("15", "LifelineAlertCategories", "预警类型统计", (1653, 104, 257, 140), 1, "各预警类别次数与比例，单接口来源待确认"),
    ("16", "LifelineAlertTrend", "预警趋势分析", (1653, 248, 257, 127), 1, "上月与本月趋势，单接口来源待确认"),
    ("17", "LifelineAlertFilter", "预警列表日期筛选", (1741, 378, 165, 18), 0, "日/月/年默认可切换，向预警列表输出筛选条件"),
    ("18", "LifelineAlertList", "预警列表", (1652, 399, 258, 128), 1, "图片、内容、时间、事件地址的列表，单接口来源待确认"),
]


def render(source, background, output):
    if not output.is_dir():
        raise ValueError("输出目录不存在")
    targets = [output / "overview.png", output / "manifest.json"] + [
        output / f"{number}-{code}.png" for number, code, _, _, _, _ in COMPONENTS
    ]
    if any(target.exists() for target in targets):
        raise FileExistsError("评审材料已存在，请使用新的空目录")
    with Image.open(source) as opened:
        if opened.format != "PNG" or opened.size != (1921, 538):
            raise ValueError("设计图必须是 1921×538 PNG")
        design = opened.convert("RGB")
    with Image.open(background) as opened:
        if opened.format != "PNG" or opened.size != (7680, 2160):
            raise ValueError("独立背景图必须是 7680×2160 PNG")
        background_image = opened.convert("RGB").resize((1921, 538), Image.Resampling.LANCZOS)
    # 背景覆盖整个画布；设计图仅供局部参考，不把地图或业务组件叠入总览。
    overview = Image.new("RGB", (2401, 538), (3, 23, 43))
    overview.paste(background_image, (0, 0))
    draw = ImageDraw.Draw(overview)
    font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 15)
    small_font = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", 12)
    draw.text((1942, 14), "城市生命线组件拆分 · 待确认", font=font, fill=(255, 230, 155))
    draw.text((1942, 42), "底图：本页独立背景素材", font=font, fill=(129, 228, 238))
    records = []
    for number, code, name, bounds, interface_count, contract in COMPONENTS:
        crop_name = None
        x, y, width, height = bounds
        crop_name = f"{number}-{code}.png"
        if number == "01":
            background_image.save(output / crop_name)
        else:
            design.crop((x, y, x + width, y + height)).save(output / crop_name)
            draw.rectangle((x, y, x + width - 1, y + height - 1), outline=(255, 202, 79), width=2)
        draw.text((1942, 68 + (int(number) - 1) * 26), f"{number} {name}", font=small_font, fill=(255, 231, 177))
        records.append({
            "number": number, "code": code, "name": name, "bounds": list(bounds) if bounds else None,
            "reference_image": crop_name, "interface_count": interface_count,
            "parameter_sources": ["外部组件", "window.globalPara"] if interface_count else [],
            "contract": contract, "status": "基于设计图的待确认接口边界，不是运行截图",
        })
    overview.save(output / "overview.png")
    (output / "manifest.json").write_text(json.dumps({
        "source": "input-design-20261027-02/design.png",
        "canvas": [1921, 538],
        "background_source": "input-background-lifeline-20261027/background.png",
        "background_size": [7680, 2160],
        "excluded": ["中央地图及其缩放操作", "数字人（如后续页面出现）"],
        "image_type": "独立背景上的组件轮廓总览；01 为背景缩放图，02-18 为设计图局部裁图，均非运行截图",
        "components": records,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("已生成独立背景图、17 张局部参考图和背景定位总览")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("用法：python -I render_city_lifeline_review.py <设计图> <本页面独立背景图> <空输出目录>")
    render(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
