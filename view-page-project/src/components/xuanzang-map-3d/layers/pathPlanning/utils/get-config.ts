import { hexToRgbA } from "@/common/utils/function";
import { filter, cloneDeep, isBoolean } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, general, style, developer } = reduceConfig(config.configuration);
    const devCode = developer.code;
    const { zoom, pathType } = general;
    const { lineWidth, lineColor, heightOffset, scale } = style;

    const pointOpt = { scale };
    const lineOpt = {
        with: lineWidth,
        color: hexToRgbA(lineColor)
    };

    return {
        layer: {
            name: layer.name
        },
        zoom,
        heightOffset,
        pathType,
        lineOpt,
        pointOpt,
        developer: devCode
    };
}
