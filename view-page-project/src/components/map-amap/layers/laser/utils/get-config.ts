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
    const { layer, commonSettings, style, other, developer } = reduceConfig(config.configuration);
    const { colorStrategy, customScheme } = style;
    const colorRange: string[] = [];
    if (customScheme.length) {
        customScheme.forEach((item: any) => {
            if (item.lineColor) {
                colorRange.push(hexToRgbA(item.lineColor));
            }
        });
    }
    const colorSettings = {
        colorStrategy: colorStrategy,
        colorRange: colorRange
    };
    return { layer, commonSettings, colorSettings, style, other, developer };
}
