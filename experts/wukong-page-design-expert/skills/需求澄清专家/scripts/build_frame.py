#!/usr/bin/env python3
"""Build a low-fidelity page framework diagram (HTML) from a JSON config.

Usage:
    python build_frame.py config.json [--out 页面框架图.html]

Config schema:
{
  "title": "项目名",
  "resolution": "1920x1080",
  "ksis": {"hint": "optional"},
  "map": {"enabled": true, "label": "三维地图 · 全国 → 广东省"},
  "kpi": [{"id": "KPI-1", "name": "事件总量", "unit": "件"}],
  "columns": {
    "left":  [{"id": "CARD-1", "title": "事件趋势", "chart": "折线", "metrics": ["KPI-2"]}],
    "right": [{"id": "CARD-4", "title": "区县排行", "chart": "排行", "metrics": ["KPI-3"]}]
  },
  "bottom": [{"id": "BAR-1", "title": "滚动事件流", "chart": "列表", "metrics": []}]
}

The output expresses structure only: regions, card count, which metrics each card
carries, suggested chart type. No visual design.
"""

import argparse
import html
import json
import sys
from pathlib import Path

DEFAULT_CONFIG = {
    "title": "未命名专题",
    "resolution": "1920x1080",
    "map": {"enabled": True, "label": "地图区（类型待确认）"},
    "kpi": [],
    "columns": {"left": [], "right": []},
    "bottom": [],
}

STYLE = """
*{box-sizing:border-box}
body{margin:0;background:#eef1f5;font-family:"Microsoft YaHei","Noto Sans SC",sans-serif;color:#1f2937}
.stage-wrap{position:fixed;inset:0;display:grid;place-items:center;overflow:hidden}
.stage{width:var(--w);height:var(--h);background:#fff;border:1px solid #c9d1dc;transform-origin:center center;
  display:flex;flex-direction:column;padding:16px;gap:10px}
.topbar{display:flex;align-items:center;justify-content:space-between;padding-bottom:8px;border-bottom:2px solid #1f2937}
.topbar h1{margin:0;font-size:26px;font-weight:700;letter-spacing:1px}
.topbar .meta{font-size:12px;color:#5b6674}
.kpi-row{display:grid;grid-template-columns:repeat(var(--kpi-cols),1fr);gap:10px}
.kpi{border:1px dashed #8f9bab;border-radius:4px;padding:8px 10px;background:#fafbfc}
.kpi .id{font-size:10px;color:#8f9bab;letter-spacing:.5px}
.kpi .name{font-size:14px;font-weight:700;margin-top:2px}
.kpi .unit{font-size:11px;color:#5b6674}
.main{flex:1;display:grid;grid-template-columns:var(--col-w) 1fr var(--col-w);gap:10px;min-height:0}
.col{display:flex;flex-direction:column;gap:10px;min-height:0}
.card{border:1px dashed #8f9bab;border-radius:4px;padding:9px 10px;background:#fafbfc;display:flex;flex-direction:column;gap:6px;flex:1;min-height:0;overflow:hidden}
.card .head{display:flex;align-items:baseline;justify-content:space-between;gap:6px}
.card .title{font-size:13px;font-weight:700}
.card .chart{font-size:10px;color:#fff;background:#5b6674;border-radius:3px;padding:1px 6px;white-space:nowrap}
.card .id{font-size:10px;color:#8f9bab}
.card .slot{flex:1;border:1px solid #e2e7ee;border-radius:3px;background:repeating-linear-gradient(45deg,#fff,#fff 6px,#f4f6f9 6px,#f4f6f9 12px);
  display:grid;place-items:center;font-size:11px;color:#8f9bab;min-height:36px}
.card .metrics{font-size:11px;color:#3b4657;display:flex;flex-wrap:wrap;gap:4px}
.card .metrics span{border:1px solid #c9d1dc;border-radius:3px;padding:1px 5px;background:#fff}
.center{border:1px dashed #8f9bab;border-radius:4px;background:#fafbfc;display:grid;place-items:center;position:relative;min-height:0}
.center .label{font-size:15px;font-weight:700;color:#3b4657;text-align:center;line-height:1.9}
.center .tag{position:absolute;top:8px;left:10px;font-size:10px;color:#8f9bab}
.center .off{font-size:12px;color:#a4343c;font-weight:400;display:block;margin-top:6px}
.bottom{display:grid;grid-template-columns:repeat(var(--bot-cols),1fr);gap:10px}
.bottom .card{flex:none;min-height:64px}
.legend{margin-top:2px;font-size:11px;color:#5b6674;display:flex;gap:16px;flex-wrap:wrap}
.legend b{font-weight:700;color:#1f2937}
"""

SCRIPT = """
(function(){
  var stage=document.querySelector('.stage');
  var w=parseFloat(getComputedStyle(stage).getPropertyValue('--w'));
  var h=parseFloat(getComputedStyle(stage).getPropertyValue('--h'));
  function fit(){
    var s=Math.min(window.innerWidth/w, window.innerHeight/h)*0.9;
    stage.style.transform='scale('+s+')';
  }
  window.addEventListener('resize',fit);fit();
})();
"""


def esc(value):
    return html.escape(str(value), quote=True)


def card_html(item, extra_class=""):
    card = item or {}
    metrics = card.get("metrics") or []
    metric_html = "".join("<span>%s</span>" % esc(m) for m in metrics) or "<span>（未分配指标）</span>"
    chart = card.get("chart") or "待定"
    return (
        '<div class="card %s">'
        '<div class="head"><span class="title">%s</span>'
        '<span class="chart">%s</span></div>'
        '<div class="id">%s</div>'
        '<div class="slot">图表占位</div>'
        '<div class="metrics">%s</div>'
        "</div>"
    ) % (
        extra_class,
        esc(card.get("title") or "未命名卡片"),
        esc(chart),
        esc(card.get("id") or ""),
        metric_html,
    )


def build_html(config):
    resolution = str(config.get("resolution") or "1920x1080").lower().replace("×", "x")
    try:
        width, height = [int(part) for part in resolution.split("x")[:2]]
    except ValueError:
        width, height = 1920, 1080

    kpi_items = config.get("kpi") or []
    left = (config.get("columns") or {}).get("left") or []
    right = (config.get("columns") or {}).get("right") or []
    bottom = config.get("bottom") or []
    map_cfg = config.get("map") or {}

    kpi_html = ""
    if kpi_items:
        kpi_html = '<div class="kpi-row" style="--kpi-cols:%d">%s</div>' % (
            max(1, min(len(kpi_items), 8)),
            "".join(
                '<div class="kpi"><div class="id">%s</div><div class="name">%s</div><div class="unit">%s</div></div>'
                % (
                    esc(item.get("id") or ""),
                    esc(item.get("name") or ""),
                    esc(item.get("unit") or ""),
                )
                for item in kpi_items
            ),
        )

    if map_cfg.get("enabled", True):
        center_inner = (
            '<div class="tag">中央主视觉</div>'
            '<div class="label">%s<div style="font-size:12px;font-weight:400;color:#5b6674">'
            "地图层 / 数字孪生 / 大趋势图 —— 按确认单占位</div></div>"
        ) % esc(map_cfg.get("label") or "地图区")
    else:
        center_inner = (
            '<div class="tag">中央主视觉</div>'
            '<div class="label">非地图主视觉<span class="off">%s</span></div>'
        ) % esc(map_cfg.get("label") or "大趋势图 / 数字孪生 / 视频墙")

    center_html = '<div class="center">%s</div>' % center_inner
    left_html = "".join(card_html(item) for item in left) or '<div class="card"><div class="slot">左侧无卡片</div></div>'
    right_html = "".join(card_html(item) for item in right) or '<div class="card"><div class="slot">右侧无卡片</div></div>'

    bottom_html = ""
    if bottom:
        bottom_html = '<div class="bottom" style="--bot-cols:%d">%s</div>' % (
            max(1, min(len(bottom), 6)),
            "".join(card_html(item) for item in bottom),
        )

    col_width = "22%" if left or right else "0%"
    legend = (
        '<div class="legend"><span><b>说明</b></span>'
        "<span>虚线框=结构占位，不代表视觉设计</span>"
        "<span>灰条=建议图表类型</span>"
        "<span>指标编号对应《专题数据清单》序号</span></div>"
    )

    return (
        "<!DOCTYPE html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\">"
        "<title>%s · 页面框架图</title><style>:root{--w:%dpx;--h:%dpx;--col-w:%s}%s</style></head>"
        "<body><div class=\"stage-wrap\"><div class=\"stage\">"
        "<div class=\"topbar\"><h1>%s</h1><div class=\"meta\">页面框架图 · %dx%d · 结构占位</div></div>"
        "%s<div class=\"main\"><div class=\"col\">%s</div>%s<div class=\"col\">%s</div></div>"
        "%s%s</div></div><script>%s</script></body></html>"
    ) % (
        esc(config.get("title") or "页面框架图"),
        width,
        height,
        col_width,
        STYLE,
        esc(config.get("title") or "未命名专题"),
        width,
        height,
        kpi_html,
        left_html,
        center_html,
        right_html,
        bottom_html,
        legend,
        SCRIPT,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("config")
    parser.add_argument("--out", default="页面框架图.html")
    args = parser.parse_args()

    config_path = Path(args.config)
    if not config_path.exists():
        sys.exit("config not found: %s" % config_path)

    config = json.loads(config_path.read_text(encoding="utf-8"))
    merged = dict(DEFAULT_CONFIG)
    merged.update(config)
    if "columns" in config:
        merged["columns"] = {
            "left": (config["columns"] or {}).get("left") or [],
            "right": (config["columns"] or {}).get("right") or [],
        }

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(build_html(merged), encoding="utf-8")

    cards = len(merged.get("kpi") or []) + len(merged["columns"]["left"]) + len(merged["columns"]["right"]) + len(merged.get("bottom") or [])
    print("OK blocks=%d -> %s" % (cards, out_path))


if __name__ == "__main__":
    main()
