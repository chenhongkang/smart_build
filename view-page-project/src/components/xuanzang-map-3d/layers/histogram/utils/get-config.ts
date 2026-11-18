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
    const { layer, style, labelStyle, statisticalStyle, common, developer } = reduceConfig(config.configuration);
    const { zoom, mouseOverEnable, enabledGrow, growDuration, heightOffset } = common;
    const { minHeight, maxHeight } = statisticalStyle;
    const { color, type, size, hColor, spacing } = style;
    const { nameEnable, fontSize, textColor, showBackground, backgroundColor, pixelOffsetY } = labelStyle;

    return {
        layer,
        common: {
            heightOffset,
            enabledGrow,
            growDuration,
            zoom,
            mouseOverEnable: typeof mouseOverEnable === "boolean" ? mouseOverEnable : mouseOverEnable === "mouseOver"
        },
        barStyle: { color: hexToRgbA(color), size, type, hColor: hexToRgbA(hColor), spacing },
        labelStyle: { show: nameEnable, fontSize, color: hexToRgbA(textColor), showBackground, backgroundColor: hexToRgbA(backgroundColor), pixelOffset: [0, pixelOffsetY] },
        statisticalStyle: { minHeight, maxHeight },
        developer: developer.code
    };
}
