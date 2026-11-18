import { hexToRgbA } from "@/common/utils/function";
import { isNil } from "lodash-es";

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

    let colors = style?.colors.map((c: any) => {
        return hexToRgbA(c?.color);
    });
    let scale = style.scale;
    let flicker = true;

    let { beginLevel, endLevel } = style;

    if (!isNil(style.flickerEnabled)) flicker = style.flickerEnabled === "open";

    return { layer, colors, scale, flicker, developer, beginLevel, endLevel };
}
