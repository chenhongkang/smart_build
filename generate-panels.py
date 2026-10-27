"""生成非地图、非数字人候选组件；事件文本只使用合成演示数据。"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "components"
PANELS = [
    ("epidemic-left-stats", "EpidemicLeftStats", "流调管控情况", (46, 91, 423, 526), [
        ("累计流调人数", 1643, "人", "summary"), ("确诊人员", 408, "人", "category"),
        ("次密接人员", 802, "人", "category"), ("其他人群", 433, "人", "category"),
        ("转入小区", 222, "个", "metric"), ("转入外省", 7, "个", "metric"),
        ("我区管控", 1414, "人", "metric"), ("集中隔离", 839, "人", "metric"),
        ("居家隔离", 575, "人", "metric"),
    ]),
    ("epidemic-right-stats", "EpidemicRightStats", "集中隔离管控情况", (1455, 92, 431, 510), [
        ("区内隔离点接收", 980, "人", "isolation"), ("转运至市其他区隔离点", 13283, "人", "isolation"),
        ("区内隔离点转出阳性", 29, "人", "isolation"), ("分隔警力", 2683, "人", "road"),
        ("市局警力", 527, "人", "road"), ("封堵主路", 61, "处", "road"),
        ("封堵小路", 283, "处", "road"),
    ]),
    ("epidemic-timeline", "EpidemicTimeline", "阳性确诊每日动态", (451, 839, 1018, 240), [
        ("阳性确诊每日动态", "演示事件 A（合成数据）", "2022-05-15", "case"),
        ("阳性确诊每日动态", "演示事件 B（合成数据）", "2022-05-16", "case"),
        ("阳性核酸复查情况", "演示事件 C（合成数据）", "2022-05-15", "recheck"),
        ("阳性核酸复查情况", "演示事件 D（合成数据）", "2022-05-16", "recheck"),
    ]),
    ("epidemic-bottom-metrics", "EpidemicBottomMetrics", "底部管控指标", (500, 763, 925, 62), [
        ("到控区", 15, "个", ""), ("管控区", 5, "个", ""),
        ("防范区", "全区", "", ""), ("卡口", 61, "个", ""),
        ("隔离点", 39, "个", ""), ("隔离房间", 2625, "间", ""),
        ("剩余房间", 592, "间", ""),
    ]),
]


def field(name, title, kind, value):
    return {"name": name, "displayName": title, "type": kind, "value": value}


def settings(info):
    slug, name, title, (x, y, width, height), items = info
    return {
        "base": {"moduleName": name, "version": "v0.0.1", "developer": "mcp-demo",
                 "moduleText": title, "updateContent": "演示版本", "systemVersion": "v1.8.0", "plugins": []},
        "configuration": [
            {"name": "screen", "displayName": "位置和尺寸", "warp": "w-item", "value": [
                field("x", "X", "w-input-number", x), field("y", "Y", "w-input-number", y),
                field("width", "宽度", "w-input-number", width),
                field("height", "高度", "w-input-number", height)]},
            {"name": "panelTitle", "displayName": "区域标题", "warp": "w-item", "value": [
                field("panelTitleText", "标题文案", "w-input", title),
                field("panelTitleFontSize", "标题字号", "w-input-number", 20),
                field("panelTitleColor", "标题颜色", "w-color-picker", "#F2FCFF")]},
            {"name": "panelValue", "displayName": "数值样式", "warp": "w-item", "value": [
                field("panelValueFontSize", "数值字号", "w-input-number", 19),
                field("panelValueColor", "数值颜色", "w-color-picker", "#1DE3EB")]},
        ],
    }


def data(info):
    slug, name, title, bounds, source = info
    if slug == "epidemic-timeline":
        items = [{"name": f"demo-{index}", "label": label, "value": value, "date": date, "group": group}
                 for index, (label, value, date, group) in enumerate(source)]
    else:
        items = [{"name": f"demo-{index}", "label": label, "value": value, "unit": unit, "group": group}
                 for index, (label, value, unit, group) in enumerate(source)]
    keys = ("name", "label", "value", "unit", "date", "group")
    mapping = [{"name": f"$[*].{key}", "value": f"$[*].{key}", "type": "string", "state": "success"}
               for key in keys if any(key in item for item in items)]
    return {"data": items, "dataMapping": mapping}


GET_CONFIG = '''function reduceConfig(config: Array<any>): any {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config?.configuration) return {};
    const { screen, panelTitle, panelValue } = reduceConfig(config.configuration);
    return {
        style: { left: `${screen.x}px`, top: `${screen.y}px`,
            width: `${screen.width}px`, height: `${screen.height}px` },
        panelTitle: { text: panelTitle.panelTitleText,
            style: { fontSize: `${panelTitle.panelTitleFontSize}px`, color: panelTitle.panelTitleColor } },
        valueStyle: { fontSize: `${panelValue.panelValueFontSize}px`, color: panelValue.panelValueColor },
    };
}
'''


COMPONENT = '''import { Component } from "vue-property-decorator";
import BaseComponent from "@/common/mixins/component";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

const WithRender = require("./index.html");

@WithRender
@Component
class CLASS extends BaseComponent {
    getConfigs = getConfigs;
    get parsedConfig(): any { return this.config ? getConfigs(this.config) : {}; }
    get panelTitle() { return this.parsedConfig.panelTitle || {}; }
    get valueStyle() { return this.parsedConfig.valueStyle || {}; }

    static getConfigs: (config: { configuration: any[] }) => any;
    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;
    static async loadStaticMeta() {
        if (this.staticMetaLoaded) {
            return { staticConfig: this.staticConfig, staticData: this.staticData,
                staticInteraction: this.staticInteraction };
        }
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import("./config/settings.json"), import("./config/data.json"),
                import("./config/interaction.json"),
            ]).then(([settings, data, interaction]) => {
                this.staticConfig = settings.default || settings;
                this.staticData = data.default || data;
                this.staticInteraction = interaction.default || interaction;
                this.staticMetaLoaded = true;
                return { staticConfig: this.staticConfig, staticData: this.staticData,
                    staticInteraction: this.staticInteraction };
            }).finally(() => { this.staticMetaLoading = null; });
        }
        return this.staticMetaLoading;
    }
}

CLASS.getConfigs = getConfigs;
export default CLASS;
'''


def markup(slug):
    if slug == "epidemic-left-stats":
        body = '''<h3 :style="panelTitle.style">{{ panelTitle.text }}</h3>
    <div class="summary" v-for="(item, index) in cardData.filter(row => row.group === 'summary')" :key="item.name || index"><span>{{ item.label }}</span><strong :style="valueStyle">{{ item.value }}</strong></div>
    <div class="category" v-for="(item, index) in cardData.filter(row => row.group === 'category')" :key="item.name || index"><span>{{ item.label }}</span><strong :style="valueStyle">{{ item.value }}</strong></div>
    <div class="metric-grid"><div class="metric" v-for="(item, index) in cardData.filter(row => row.group === 'metric')" :key="item.name || index"><strong :style="valueStyle">{{ item.value }}</strong><span>{{ item.label }}</span></div></div>'''
    elif slug == "epidemic-right-stats":
        body = '''<section v-for="group in ['isolation', 'road']" :key="group">
        <h3 :style="panelTitle.style">{{ group === 'road' ? '道路封控情况' : panelTitle.text }}</h3>
        <div class="row" v-for="(item, index) in cardData.filter(row => row.group === group)" :key="item.name || index"><span>{{ item.label }}</span><strong :style="valueStyle">{{ item.value }}<small>{{ item.unit }}</small></strong></div>
    </section>'''
    elif slug == "epidemic-timeline":
        body = '''<section v-for="group in ['case', 'recheck']" :key="group">
        <h3 :style="panelTitle.style">{{ group === 'recheck' ? '阳性核酸复查情况' : panelTitle.text }}</h3>
        <div class="event" v-for="(item, index) in cardData.filter(row => row.group === group)" :key="item.name || index"><strong :style="valueStyle">{{ item.date }}</strong><span>{{ item.value }}</span></div>
    </section>'''
    else:
        body = '''<div class="metric" v-for="(item, index) in cardData" :key="item.name || index"><span>{{ item.label }}</span><strong :style="valueStyle">{{ item.value }}<small>{{ item.unit }}</small></strong></div>'''
    return f'<article class="{slug}" :style="style">\n    {body}\n</article>\n'


def styles(slug):
    common = f'''.{slug} {{
    position: absolute; box-sizing: border-box; padding: 14px 16px; overflow: hidden;
    color: #eaf9ff; background: rgba(2, 24, 42, .82); border: 1px solid rgba(64, 209, 237, .43);
    font-family: "Microsoft YaHei", sans-serif;
    h3 {{ margin: 0 0 10px; font-size: 19px; border-bottom: 1px solid #12bfe1; }}
    small {{ margin-left: 2px; font-size: 12px; }}
'''
    specifics = {
        "epidemic-left-stats": '''    .summary { display: flex; flex-direction: column; align-items: center; padding: 20px; border: 6px solid #16ddec; border-radius: 70px; width: 140px; margin-bottom: 10px; }
    .summary strong { font-size: 27px; } .category, .metric { display: flex; justify-content: space-between; margin: 7px 0; }
    .metric-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 22px; }
    .metric { flex-direction: column; align-items: center; border-bottom: 1px solid #24748d; }
''',
        "epidemic-right-stats": '''    section + section { margin-top: 16px; }
    .row { display: flex; justify-content: space-between; align-items: center; padding: 12px 8px; border-bottom: 1px solid #175b77; }
''',
        "epidemic-timeline": '''    display: flex; gap: 30px; background: rgba(1, 16, 29, .94);
    section { flex: 1; min-width: 0; } h3 { text-align: center; }
    .event { display: flex; flex-direction: column; margin: 13px 0; padding-left: 9px; border-left: 3px solid #1cb8d6; font-size: 14px; }
''',
        "epidemic-bottom-metrics": '''    display: flex; padding: 4px 12px; background: rgba(1, 24, 40, .94);
    .metric { display: flex; flex: 1; flex-direction: column; align-items: center; justify-content: center; border-right: 1px solid #24748d; }
    .metric:last-child { border-right: 0; } .metric span { font-size: 12px; }
''',
    }
    return common + specifics[slug] + '}\n'


def main():
    for info in PANELS:
        slug, name, title, bounds, items = info
        root = ROOT / slug
        entries = {
            root / "config/settings.json": json.dumps(settings(info), ensure_ascii=False, indent=2) + "\n",
            root / "config/data.json": json.dumps(data(info), ensure_ascii=False, indent=2) + "\n",
            root / "config/interaction.json": json.dumps({"name": "events", "displayName": "交互事件列表", "type": "array", "value": []}, ensure_ascii=False, indent=2) + "\n",
            root / "utils/get-config.ts": GET_CONFIG,
            root / "index.ts": COMPONENT.replace("CLASS", name),
            root / "index.html": markup(slug), root / "index.scss": styles(slug),
        }
        if any(file.exists() for file in entries):
            raise FileExistsError(f"已有组件文件，拒绝覆盖：{root}")
        for file, content in entries.items():
            with file.open("x", encoding="utf-8") as handle:
                handle.write(content)
        print(f"候选组件已生成：{name}")


if __name__ == "__main__":
    main()
