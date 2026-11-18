import { hexToRgbA, hexToRgbA255 } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, developer } = reduceConfig(config.configuration);
    const { zoom, clickEnable, infowindowType, clickColor } = common;
    const fieldMapping = developer.code.fieldMapping || {};
    const setting = {
        zoom,
        clickEnable: clickEnable === "click",
        infowindowType,
        clickColor: hexToRgbA(clickColor),
        fieldMapping
    };
    return { layer, common: setting };
}
