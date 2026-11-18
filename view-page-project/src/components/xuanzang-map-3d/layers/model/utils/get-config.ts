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
    let { layer, common, advSettings } = reduceConfig(config.configuration);
    let { lonKey, latKey, altKey, headingKey } = common;
    const { modelScale, color, colorBlendMode, colorBlendAmount, minZoom, maxZoom, zoom } = advSettings;
    return {
        layer,
        zoom,
        keySettings: {
            lonKey,
            latKey,
            altKey,
            headingKey
        },
        advSettings: {
            scale: modelScale,
            color: hexToRgbA(color),
            colorBlendMode,
            colorBlendAmount,
            distanceDisplayCondition: [minZoom, maxZoom]
        }
    };
}
