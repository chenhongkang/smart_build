"""按已确认的区域边界生成城市生命线悟空候选源码，不发起业务请求。"""

import hashlib
import json
import shutil
import sys
from pathlib import Path

from PIL import Image


CONTENT = {
    "LifelineHeader": ("title", "开封市城市生命线安全工程", []),
    "LifelineNav": ("selector", "监管导航", [
        ("综合监管", "comprehensive"), ("燃气监管", "gas"), ("排水防汛", "drainage"),
        ("供水监管", "water"), ("供热监管", "heat"), ("桥梁监管", "bridge"),
    ]),
    "LifelineClock": ("clock", "日期时间", []),
    "LifelineBridgeRing": ("ring", "桥梁总数", [("桥梁总数", 35, "座")]),
    "LifelineBridgeCategories": ("metrics", "桥梁结构分类", [("梁式桥", 31, "座"), ("拱桥", 1, "座"), ("其他", 3, "座")]),
    "LifelineRoadTypes": ("metrics", "道路类型", [("主干路", 12, "条"), ("次干路", 7, "条"), ("支路", 2, "条"), ("其他", 14, "条")]),
    "LifelineBridgeFacilities": ("metrics", "桥梁养护等级", [("三级养护", 24, "座"), ("四级养护", 11, "座")]),
    "LifelineInspectionTrend": ("chart", "巡检趋势", [(f"{month}月", value, "次") for month, value in enumerate((1, 1, 0, 3, 2, 1, 1, 2, 1), 1)]),
    "LifelineInspectionRecords": ("records", "巡检记录", [
        ("示例桥梁甲", "演示人员", "演示日期"), ("示例桥梁乙", "演示人员", "演示日期"),
    ]),
    "LifelineHazardProgress": ("metrics", "隐患治理进度", [("已排查", 110, "项"), ("整治中", 110, "项"), ("已完成", 97, "项")]),
    "LifelineHazardByArea": ("chart", "隐患区域柱图", [("示例区一", 47, "项"), ("示例区二", 36, "项"), ("示例区三", 43, "项")]),
    "LifelineDeviceOverview": ("metrics", "物联设备概览", [("设备总数", 59, "台"), ("在线设备", 52, "台"), ("离线设备", 7, "台")]),
    "LifelineDeviceGroups": ("metrics", "物联设备分类", [("设备类别甲", 19, "台"), ("设备类别乙", 5, "台"), ("设备类别丙", 10, "台")]),
    "LifelineAlertCategories": ("chart", "预警类型统计", [("类别甲", 30, "次"), ("类别乙", 29, "次"), ("类别丙", 19, "次")]),
    "LifelineAlertTrend": ("trend", "预警趋势分析", [("周一", 50, 47), ("周二", 59, 40), ("周三", 59, 40), ("周四", 72, 25)]),
    "LifelineAlertFilter": ("selector", "预警日期筛选", [("日", "day"), ("月", "month"), ("年", "year")]),
    "LifelineAlertList": ("alerts", "预警列表", [("演示预警", "演示时间", "演示地点")]),
}


def setting(name, value, kind="w-input", display=None, **extra):
    return {"name": name, "displayName": display or name, "value": value, "type": kind, **extra}


def defaults_for(kind, entries):
    if kind == "selector":
        return [{"name": key, "label": label, "default": i == 0} for i, (label, key) in enumerate(entries)]
    if kind == "records":
        return [{"name": f"row{i}", "label": a, "value": b, "date": c} for i, (a, b, c) in enumerate(entries, 1)]
    if kind == "alerts":
        return [{"name": f"alert{i}", "label": a, "date": b, "address": c, "imageUrl": ""} for i, (a, b, c) in enumerate(entries, 1)]
    if kind == "trend":
        return [{"name": f"point{i}", "label": label, "value": value, "previousValue": previous} for i, (label, value, previous) in enumerate(entries, 1)]
    return [{"name": f"item{i}", "label": a, "value": b, "unit": c} for i, (a, b, c) in enumerate(entries, 1)]


def data_mapping(data):
    if not data:
        return []
    return [{"name": f"$[*].{field}", "value": f"$[*].{field}", "type": "number" if isinstance(value, (int, float)) and not isinstance(value, bool) else "boolean" if isinstance(value, bool) else "string", "state": "success"}
            for field, value in data[0].items()]


BASE_INDEX = '''import { Component } from "vue-property-decorator";
import BaseComponent from "@/common/mixins/component";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

const WithRender = require("./index.html");

@WithRender
@Component
class MODULE extends BaseComponent {
    getConfigs = getConfigs;

    get parsedConfig(): any {
        return this.config ? getConfigs(this.config) : {};
    }

    get view() { return this.parsedConfig.view || {}; }

    static getConfigs: (config: { configuration: any[] }) => any;
    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;

    static async loadStaticMeta() {
        if (this.staticMetaLoaded) return {
            staticConfig: this.staticConfig,
            staticData: this.staticData,
            staticInteraction: this.staticInteraction,
        };
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import("./config/settings.json"),
                import("./config/data.json"),
                import("./config/interaction.json"),
            ]).then(([settings, data, interaction]) => {
                this.staticConfig = settings.default || settings;
                this.staticData = data.default || data;
                this.staticInteraction = interaction.default || interaction;
                this.staticMetaLoaded = true;
                return {
                    staticConfig: this.staticConfig,
                    staticData: this.staticData,
                    staticInteraction: this.staticInteraction,
                };
            }).finally(() => { this.staticMetaLoading = null; });
        }
        return this.staticMetaLoading;
    }
}

MODULE.getConfigs = getConfigs;
export default MODULE;
'''

SELECTOR = '''    activeName = "";

    initDataHook() {
        const first = this.cardData.find((item: any) => item.default) || this.cardData[0];
        if (first) this.select(first);
    }

    select(item: any) {
        if (!item || this.hide) return;
        this.activeName = item.name;
        (this.interactionValues || []).forEach((action: any) => {
            if (action.interactionEnable && action.event === "click" && action.action === "component"
                && getInteraction(true, action, item)) {
                const params = getmappingPara(item, action);
                this.$bus.$emit(action.id, params);
            }
        });
    }
'''

CONFIG = '''import { getPicUrl } from "@/common/utils/function";

function reduceConfig(config: any[]): any {
    if (!Array.isArray(config)) return {};
    return config.reduce((result, item) => {
        if (item.type) result[item.name] = item.value;
        else if (Array.isArray(item.value)) result[item.name] = reduceConfig(item.value);
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    const { screen = {}, appearance = {}, bg = {} } = reduceConfig(config?.configuration || []);
    return {
        style: {
            position: "absolute", left: `${screen.x || 0}px`, top: `${screen.y || 0}px`,
            width: `${screen.width || 0}px`, height: `${screen.height || 0}px`,
        },
        view: {
            title: appearance.titleText,
            commonStyle: {
                fontFamily: appearance.titleFontFamily,
                fontSize: `${appearance.titleFontSize}px`,
                fontWeight: appearance.titleFontWeight,
                letterSpacing: `${appearance.titleLetterSpacing}px`,
                color: appearance.titleColor,
            },
            valueStyle: { color: appearance.valueColor },
            backgroundImgStyle: (() => {
                const image = bg.bgImageSource === "upload" ? bg.imageUrl : bg.onlineUrl;
                return image ? {
                    backgroundImage: `url(${getPicUrl(image)})`,
                    backgroundSize: bg.fit || "100% 100%",
                    backgroundRepeat: "no-repeat",
                } : {};
            })(),
        },
    };
}
'''

SCSS = '''.lifeline-component {
    box-sizing: border-box;
    overflow: hidden;
    color: #e5f9ff;
    font-family: "Microsoft YaHei", sans-serif;
    background-color: transparent;

    &__title { margin: 0 0 6px; font-size: 14px; color: #d6f5ff; }
    &__list { display: flex; flex-wrap: wrap; gap: 6px; }
    &__item { box-sizing: border-box; min-width: 0; padding: 4px; background-color: rgba(7, 39, 76, .5); }
    &__label { font-size: 11px; }
    &__value { font-size: 16px; font-weight: bold; color: #70dfee; }
    &__button { color: inherit; background: rgba(7, 39, 76, .7); border: 1px solid #1a7bb1; cursor: pointer; }
    &__button.is-active { color: #fff; border-color: #46d6f4; box-shadow: inset 0 0 8px #23acdb; }
    &__bar { display: block; height: 6px; max-width: 100%; background: #49cbe9; }
    &--background { overflow: visible; pointer-events: none; }
}
'''


def template(kind):
    outer = '<section class="lifeline-component" :style="style">'
    title = '<h2 class="lifeline-component__title" :style="view.commonStyle">{{ view.title }}</h2>'
    if kind == "background":
        return '<div class="lifeline-component lifeline-component--background" :style="[style, view.backgroundImgStyle]"></div>\n'
    if kind == "title":
        return outer + '<h1 :style="view.commonStyle">{{ view.title }}</h1></section>\n'
    if kind == "clock":
        return outer + title + '<time>{{ nowText }}</time></section>\n'
    if kind == "selector":
        return outer + title + '<nav class="lifeline-component__list"><button v-for="item in cardData" :key="item.name" type="button" class="lifeline-component__button" :class="{\'is-active\': item.name === activeName}" @click="select(item)">{{ item.label }}</button></nav></section>\n'
    if kind == "records":
        return outer + title + '<div v-for="item in cardData" :key="item.name" class="lifeline-component__item"><span>{{ item.label }}</span> <span>{{ item.value }}</span> <time>{{ item.date }}</time></div></section>\n'
    if kind == "alerts":
        return outer + title + '<div v-for="item in cardData" :key="item.name" class="lifeline-component__item"><span>{{ item.label }}</span> <time>{{ item.date }}</time> <span>{{ item.address }}</span></div></section>\n'
    if kind in ("chart", "trend"):
        value = '<span class="lifeline-component__bar" :style="{ width: Math.max(0, Math.min(100, Number(item.value) || 0)) + \'%\' }"></span>'
        previous = '<span v-if="item.previousValue !== undefined">上期 {{ item.previousValue }}</span>' if kind == "trend" else ''
        return outer + title + '<div v-for="item in cardData" :key="item.name" class="lifeline-component__item"><span class="lifeline-component__label">{{ item.label }}</span> ' + value + '<span :style="view.valueStyle">{{ item.value }}</span>' + previous + '</div></section>\n'
    return outer + title + '<div class="lifeline-component__list"><div v-for="item in cardData" :key="item.name" class="lifeline-component__item"><div class="lifeline-component__label">{{ item.label }}</div><strong class="lifeline-component__value" :style="view.valueStyle">{{ item.value }}</strong> {{ item.unit }}</div></div></section>\n'


def write_json(target, data):
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def generate(manifest_path, background, output):
    reference_manifest = Path(__file__).resolve().parent / "city-lifeline-review-02" / "manifest.json"
    if manifest_path.resolve() != reference_manifest.resolve():
        raise ValueError("仅接受此页面已确认的拆分清单")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("background_source") != "input-background-lifeline-20261027/background.png":
        raise ValueError("评审清单未核验此页面的独立背景")
    expected_background = Path(__file__).resolve().parent / manifest["background_source"]
    if hashlib.sha256(background.read_bytes()).hexdigest() != hashlib.sha256(expected_background.read_bytes()).hexdigest():
        raise ValueError("提供的背景与本页面独立背景不一致")
    with Image.open(background) as image:
        if image.format != "PNG" or image.size != (7680, 2160):
            raise ValueError("本页面背景必须是 7680×2160 PNG")
        image.verify()
    if not output.is_dir():
        raise ValueError("输出目录不存在")
    items = manifest["components"]
    if len(items) != 18 or set(item["code"] for item in items) != {"LifelineBackground", *CONTENT}:
        raise ValueError("确认清单与候选组件定义不一致")
    if any((output / item["code"]).exists() for item in items):
        raise FileExistsError("组件目录已存在，请使用新的输出目录")
    for item in items:
        code = item["code"]
        kind, title, entries = CONTENT.get(code, ("background", "", []))
        x, y, width, height = item["bounds"]
        root = output / code
        (root / "config").mkdir(parents=True)
        (root / "utils").mkdir()
        screen = [setting("x", x, "w-input-number", "X"), setting("y", y, "w-input-number", "Y"),
                  setting("width", width, "w-input-number", "宽度"), setting("height", height, "w-input-number", "高度")]
        appearance = [setting("titleText", title, display="标题"),
                      setting("titleFontFamily", "auto", "w-select", "字体", **{"$interface": True, "options": []}),
                      setting("titleFontSize", 15, "w-input-number", "字号"),
                      setting("titleFontWeight", "normal", "w-select", "字重", options=[{"name": "常规", "value": "normal"}, {"name": "粗体", "value": "bold"}]),
                      setting("titleLetterSpacing", 0, "w-input-number", "字间距"),
                      setting("titleColor", "#DBF7FF", "w-color-picker", "标题颜色"),
                      setting("valueColor", "#55E1ED", "w-color-picker", "数值颜色")]
        config = [{"name": "screen", "displayName": "位置与尺寸", "warp": "w-item", "value": screen},
                  {"name": "appearance", "displayName": "文字样式", "warp": "w-item", "value": appearance}]
        if kind == "background":
            config.append({"name": "bg", "displayName": "背景图片", "warp": "w-item", "value": [
                setting("bgImageSource", "upload", "w-slider-buttons", "图片来源", needRelation=True,
                        options=[{"name": "在线地址", "value": "onlineUrl"}, {"name": "本地上传", "value": "upload"}]),
                setting("onlineUrl", "", "w-input", "图片地址", relation={"$&&": ["onlineUrl"]}),
                setting("imageUrl", "./static/resource/background.png", "w-image-upload", "上传图片", relation={"$&&": ["upload"]},
                        config={"url": "/free/image/upload?@state=single&kind=style"}),
                setting("fit", "100% 100%", "w-select", "填充方式", options=[{"name": "拉伸", "value": "100% 100%"}, {"name": "覆盖", "value": "cover"}, {"name": "包含", "value": "contain"}]),
            ]})
            (root / "assets").mkdir()
            (root / "assets" / "resource").mkdir()
            shutil.copyfile(background, root / "assets" / "background.png")
            shutil.copyfile(background, root / "assets" / "resource" / "background.png")
        defaults = defaults_for(kind, entries)
        write_json(root / "config" / "settings.json", {"base": {
            "moduleName": code, "version": "v0.0.1", "developer": "mcp-demo", "moduleText": item["name"],
            "updateContent": "候选源码，未构建", "systemVersion": "v1.8.0", "plugins": [],
        }, "configuration": config})
        write_json(root / "config" / "data.json", {"data": defaults, "dataMapping": data_mapping(defaults)})
        interaction = json.loads((Path(__file__).resolve().parent / "interaction-selector-template.json").read_text(encoding="utf-8")) if kind == "selector" else {"name": "events", "displayName": "交互事件列表", "type": "array", "value": []}
        write_json(root / "config" / "interaction.json", interaction)
        index = BASE_INDEX.replace("MODULE", code)
        if kind == "selector":
            index = 'import { getInteraction, getmappingPara } from "@/common/utils/function";\n' + index
            index = index.replace("    get view()", SELECTOR + "\n    get view()")
        if kind == "clock":
            index = index.replace("    get view()", '    nowText = "";\n    private timer: any = null;\n\n    mounted() {\n        super.mounted();\n        this.updateClock();\n        this.timer = setInterval(() => this.updateClock(), 1000);\n    }\n\n    beforeDestroy() { if (this.timer) clearInterval(this.timer); }\n\n    updateClock() { this.nowText = new Date().toLocaleString("zh-CN"); }\n\n    get view()')
        (root / "index.ts").write_text(index, encoding="utf-8")
        (root / "utils" / "get-config.ts").write_text(CONFIG, encoding="utf-8")
        (root / "index.html").write_text(template(kind), encoding="utf-8")
        (root / "index.scss").write_text(SCSS, encoding="utf-8")
    print("已生成 18 个候选组件源码；未构建、未接接口、未上传")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        raise SystemExit("用法：python -I generate_lifeline_components.py <确认清单> <独立背景> <空输出目录>")
    generate(Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]))
