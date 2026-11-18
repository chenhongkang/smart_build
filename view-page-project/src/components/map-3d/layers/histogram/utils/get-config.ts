import { hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, common, developer } = reduceConfig(config.configuration);
    let { zoom, clear, clickEnable, clickColor, mouseOverEnable, mouseOverColor } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.clear = typeof clear === "boolean" ? clear : clear === "clear";
    common.clickEnable = typeof clickEnable === "boolean" ? clickEnable : clickEnable === "click";
    common.mouseOverEnable = typeof mouseOverEnable === "boolean" ? mouseOverEnable : mouseOverEnable === "mouseOver";
    common.clickColor && (common.clickColor = hexToRgbA(clickColor));
    common.mouseOverColor && (common.mouseOverColor = hexToRgbA(mouseOverColor));
    let { code } = developer;
    let { colorSetting, keySetting } = code;
    let { color } = style;
    color = hexToRgbA(color);
    if (colorSetting.length) {
        color = colorSetting;
    }
    const dataStyle = {
        ...style,
        color,
        keySetting
    };

    const commonStyle = {
        ...common,
        type: style.type,
        scale: style.scale,
        labelColor: style.nameColor ? style.nameColor.slice(0, 7) : null,
        labelSize: style.nameSize ? style.nameSize : 0,
        labelBackgroundColor: style.nameBackgroundColor ? hexToRgbA(style.nameBackgroundColor) : null
    };
    return { layer, commonStyle, dataStyle, code };
}
