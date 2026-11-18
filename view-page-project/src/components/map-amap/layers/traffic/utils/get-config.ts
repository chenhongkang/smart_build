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
    const { layer, common, other, developer } = reduceConfig(config.configuration);
    const { minZoom, maxZoom } = other;
    const commonSettings = {
        ...common,
        minZoom,
        maxZoom
    };
    return { layer, commonSettings, developer };
}
