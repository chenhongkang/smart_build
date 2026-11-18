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
    let { layer, common, defaultStyle, other } = reduceConfig(config.configuration);
    let { layerUsageID, filterString, zoom, dataWay, zoomParamsType, zoomLevel } = common;

    let { expand, gridFillStyle, isFill, fillColor, outlineStyle, strokeColor, outlineWidth } = defaultStyle;
    const maskStyle = {
        type: "simple-fill",
        style: gridFillStyle,
        color: isFill === "1" ? hexToRgbA255(fillColor) : "rgba(247, 255, 0, 0.5)",
        outline: {
            type: "simple-line",
            style: outlineStyle,
            color: hexToRgbA255(strokeColor),
            width: outlineWidth
        }
    };
    let newConfig: any = {
        layerID: layerUsageID,
        layer,
        dataWay,
        maskStyle,
        where: filterString,
        zoom,
        expand
    };

    if (zoomParamsType === "manual") {
        newConfig.zoomLevel = zoomLevel;
    }
    return { ...other?.config, ...newConfig };
}
