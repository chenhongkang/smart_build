import { getRgbaPointOne, hexToRgbA } from "@/common/utils/function";
import { forEach } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, gradient, common, visibilitySettings, other, developer } = reduceConfig(config.configuration);
    let newGradient: any = {};
    forEach(gradient?.color, (item: any) => {
        newGradient[item.percentage] = getRgbaPointOne(item.color, 1);
    });
    const { backgroundColor, radius, opacity, minOpacity, maxOpacity, blur, xField, yField, valueField } = style;
    const { canvasWidth, radiusScale, clampToGround, wireFrame, type, heightOffset } = other;
    const heatOpt = {
        dataSettings: {
            lonKey: xField,
            latKey: yField,
            valKey: valueField
        },
        styleSettings: {
            backgroundColor: hexToRgbA(backgroundColor),
            radius,
            gradient: newGradient,
            opacity,
            minOpacity,
            maxOpacity,
            blur,
            xField,
            yField,
            valueField
        },
        advSettings: {
            canvasWidth,
            radiusScale,
            clampToGround,
            wireFrame,
            type,
            heightOffset
        }
    };
    let { zoom, showLegend } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.showLegend = typeof showLegend === "boolean" ? showLegend : showLegend === "show";
    const { showLegend: showLegendEx, legendX, legendY } = common;
    const legend = { showLegend: showLegendEx, legendX, legendY };
    return { layer, heatOpt, common, legend, developer };
}
