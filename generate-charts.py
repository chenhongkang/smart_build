"""生成设计图中的离线演示图表组件；数值为合成示例。"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "components"
SAMPLES = [
    ("epidemic-case-chart", "EpidemicCaseChart", "阳性病例基本情况", (49, 645, 385, 243),
     [{"name": "demo-a", "label": "小院镇", "value": 60, "secondary": 22},
      {"name": "demo-b", "label": "双街镇", "value": 3, "secondary": 1},
      {"name": "demo-c", "label": "西堤头镇", "value": 1, "secondary": 1}]),
    ("epidemic-testing-chart", "EpidemicTestingChart", "核酸筛查情况", (1476, 602, 409, 257),
     [{"name": "demo-a", "label": "5.16", "value": 96},
      {"name": "demo-b", "label": "5.17", "value": 96},
      {"name": "demo-c", "label": "5.18", "value": 95},
      {"name": "demo-d", "label": "5.19", "value": 58}]),
]


def fields(items):
    return [{"name": name, "displayName": label, "type": kind, "value": value}
            for name, label, kind, value in items]


def settings(item):
    slug, name, title, (x, y, width, height), rows = item
    return {"base": {"moduleName": name, "version": "v0.0.1", "developer": "mcp-demo",
                     "moduleText": title, "updateContent": "合成数据演示版本", "systemVersion": "v1.8.0", "plugins": []},
            "configuration": [
                {"name": "screen", "displayName": "位置和尺寸", "warp": "w-item", "value": fields([
                    ("x", "X", "w-input-number", x), ("y", "Y", "w-input-number", y),
                    ("width", "宽度", "w-input-number", width), ("height", "高度", "w-input-number", height)])},
                {"name": "chartTheme", "displayName": "图表样式", "warp": "w-item", "value": fields([
                    ("chartTitleText", "标题", "w-input", title),
                    ("chartAccentColor", "图形颜色", "w-color-picker", "#1CE5ED"),
                    ("chartLabelColor", "坐标文字颜色", "w-color-picker", "#E5F7FF")])},
            ]}


CONFIG = '''function reduceConfig(config: Array<any>): any {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config?.configuration) return {};
    const { screen, chartTheme } = reduceConfig(config.configuration);
    return {
        style: { left: `${screen.x}px`, top: `${screen.y}px`, width: `${screen.width}px`, height: `${screen.height}px` },
        panelTitle: { text: chartTheme.chartTitleText },
        chartStyle: { color: chartTheme.chartAccentColor, labelColor: chartTheme.chartLabelColor },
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
    get chartStyle() { return this.parsedConfig.chartStyle || {}; }
    get maxValue() { return Math.max(100, ...this.cardData.map(item => Number(item.value) || 0)); }
    get points() {
        const count = this.cardData.length;
        return this.cardData.map((item, index) =>
            `${count > 1 ? index * 360 / (count - 1) : 180},${180 - 150 * Math.max(0, Number(item.value) || 0) / this.maxValue}`
        ).join(" ");
    }
    barHeight(value: number) { return `${Math.max(0, Number(value) || 0) / this.maxValue * 140}px`; }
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

BAR = '''<article class="epidemic-case-chart" :style="style"><h3>{{ panelTitle.text }}</h3>
    <div class="plot"><div class="column" v-for="(item, index) in cardData" :key="item.name || index">
        <div class="bars"><span class="bar" :style="{height: barHeight(item.value), background: chartStyle.color}"></span>
        <span class="bar secondary" :style="{height: barHeight(item.secondary)}"></span></div>
        <span class="caption">{{ item.label }}</span>
    </div></div>
</article>
'''

LINE = '''<article class="epidemic-testing-chart" :style="style"><h3>{{ panelTitle.text }}</h3>
    <div class="plot"><svg viewBox="0 0 360 190" preserveAspectRatio="none" aria-label="演示筛查趋势">
        <polyline :points="points" :stroke="chartStyle.color" fill="none" stroke-width="3"></polyline>
    </svg><div class="labels"><span v-for="(item, index) in cardData" :key="item.name || index">{{ item.label }}</span></div></div>
</article>
'''


def css(slug):
    common = f'''.{slug} {{
    position: absolute; box-sizing: border-box; overflow: hidden; padding: 12px;
    color: #ecf9ff; border: 1px solid rgba(36, 206, 231, .6); background: rgba(0, 29, 50, .88);
    font-family: "Microsoft YaHei", sans-serif;
    h3 {{ font-size: 19px; margin: 0 0 10px; padding-bottom: 7px; border-bottom: 2px solid #12cbe6; }}
'''
    if slug == "epidemic-case-chart":
        return common + '''    .plot { display: flex; align-items: end; justify-content: space-around; height: 180px; }
    .column { flex: 1; display: flex; flex-direction: column; align-items: center; }
    .bars { height: 145px; display: flex; align-items: end; gap: 5px; }
    .bar { width: 11px; border-radius: 5px 5px 0 0; }
    .secondary { background: #6a9deb; } .caption { font-size: 12px; margin-top: 6px; }
}\n'''
    return common + '''    .plot { height: 170px; } svg { display: block; width: 100%; height: 150px; }
    .labels { display: flex; justify-content: space-between; font-size: 12px; }
}\n'''


def main():
    for item in SAMPLES:
        slug, name, title, bounds, rows = item
        root = ROOT / slug
        keys = ("name", "label", "value", "secondary")
        data = {"data": rows, "dataMapping": [
            {"name": f"$[*].{key}", "value": f"$[*].{key}", "type": "string", "state": "success"}
            for key in keys if any(key in row for row in rows)]}
        output = {
            root / "config/settings.json": json.dumps(settings(item), ensure_ascii=False, indent=2) + "\n",
            root / "config/data.json": json.dumps(data, ensure_ascii=False, indent=2) + "\n",
            root / "config/interaction.json": json.dumps({"name": "events", "displayName": "交互事件列表", "type": "array", "value": []}, ensure_ascii=False, indent=2) + "\n",
            root / "utils/get-config.ts": CONFIG, root / "index.ts": COMPONENT.replace("CLASS", name),
            root / "index.html": BAR if slug == "epidemic-case-chart" else LINE,
            root / "index.scss": css(slug),
        }
        if any(file.exists() for file in output):
            raise FileExistsError(f"已有组件文件，拒绝覆盖：{root}")
        for file, content in output.items():
            with file.open("x", encoding="utf-8") as handle:
                handle.write(content)
        print(f"候选图表组件已生成：{name}")


if __name__ == "__main__":
    main()
