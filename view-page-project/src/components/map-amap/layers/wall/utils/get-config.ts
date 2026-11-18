import { getPicUrl } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, wallStyle } = reduceConfig(config.configuration);
    const { zoom, wallHeight, bottomColor, topColor } = wallStyle;

    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            wallHeight,
            topColor,
            bottomColor
        }
    };
}
