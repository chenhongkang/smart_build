import { hexToRgbA255 } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, developer } = reduceConfig(config.configuration);
    let { strokeWidth, strokeColor, fillColor, opacity } = style;
    const maskStyle = {
        strokeColor,
        strokeWeight: strokeWidth,
        fillColor,
        fillOpacity: opacity
    };
    return { layer, maskStyle, developer };
}
