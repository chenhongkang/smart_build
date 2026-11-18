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
    const { layer, polygonStyle } = reduceConfig(config.configuration);
    return {
        layer,
        drawType: polygonStyle.drawType,
        continuous: polygonStyle.continuous === "open",
        polygonStyle: {
            type: "esriSFS",
            style: "esriSFSSolid",
            color: hexToRgbA(polygonStyle.fillColor),
            outline: {
                type: "esriSLS",
                style: "esriSLSSolid",
                color: hexToRgbA(polygonStyle.strokeColor),
                width: polygonStyle.outlineWidth
            }
        }
    };
}
