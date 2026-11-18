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
    let { layer, imageStyle, other, developer } = reduceConfig(config.configuration);
    const { imageUrl, minLevel, maxLevel } = imageStyle;

    const { zoom, zoomOffest } = other;
    return {
        layer,
        commonSettings: {
            url: getPicUrl(imageUrl),
            zoom: zoom === "open",
            zooms: [minLevel, maxLevel],
            offset: zoomOffest,
            ...developer.code
        }
    };
}
