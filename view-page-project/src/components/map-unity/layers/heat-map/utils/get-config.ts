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
    let { layer, style, gradient, maxData, common } = reduceConfig(config.configuration);
    style.forceShow = true;
    let newGradient: any = {};
    forEach(gradient?.color, (item: any) => {
        // newGradient[item.percentage] = getRgbaPointOne(item.color, 1);
        let tmpColor, tmpColorArr;
        if (item.color.includes("rgb(")) {
            tmpColorArr = item.color
                .replace("rgb(", "")
                .replace(")", "")
                .split(",");
        } else if (item.color.includes("rgba(")) {
            tmpColorArr = item.color
                .replace("rgba(", "")
                .replace(")", "")
                .split(",");
        } else {
            tmpColorArr = getRgbaPointOne(item.color, 1)
                .replace("rgba(", "")
                .replace(")", "")
                .split(",");
        }
        newGradient[item.percentage] = `rgb(${tmpColorArr[0]}, ${tmpColorArr[1]}, ${tmpColorArr[2]})`;
    });
    let heatOpt = {
        ...style,
        gradient: newGradient,
        forceShow: true
    };
    let { zoom, showLegend } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.showLegend = typeof showLegend === "boolean" ? showLegend : showLegend === "show";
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
    return { layer, heatOpt, common, topPointStyle, legend };
}
