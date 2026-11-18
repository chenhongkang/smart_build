import { getRgbaPointOne, getPicUrl, hexToRgbA } from "@/common/utils/function";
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
    let { layer, style, gradient, maxData, common, developer } = reduceConfig(config.configuration);
    let newGradient: any = {};
    forEach(gradient?.color, (item: any) => {
        newGradient[item.percentage] = getRgbaPointOne(item.color, 1);
    });
    style.renderType = style.renderType ? "line" : "";
    let heatOpt = {
        ...style,
        gradient: newGradient
    };
    let { zoom, showLegend } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.showLegend = typeof showLegend === "boolean" ? showLegend : showLegend === "show";
    common.clear = true;
    let topPointStyle, legend;
    //兼容旧版热力
    if (!common?.maxDataLength) {
        const { showLegend, legendX, legendY } = common;
        common.maxDataLength = maxData?.maxDataLength;
        topPointStyle = maxData;
        legend = { showLegend, legendX, legendY };
        topPointStyle.symbolUrl && (topPointStyle.symbolUrl = getPicUrl(topPointStyle.symbolUrl));
        topPointStyle.fillColor = hexToRgbA(topPointStyle.fillColor);
    }
    return { layer, heatOpt, common, topPointStyle, legend, developer };
}
