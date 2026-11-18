import { hexToRgbA } from "@/common/utils/function";
import { filter } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

let layerUsageInfo: any = null;
function findLayerUsageInfo(config: Array<any>): any {
    if (!Array.isArray(config)) return;

    for (let item of config) {
        if (item.name === "layerUsageID") {
            layerUsageInfo = item.selected || item.options;
            break;
        } else {
            findLayerUsageInfo(item.value);
        }
    }
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    const { layer, dataWay, general, normalStyle, selectedStyle, other } = reduceConfig(config.configuration);
    const { zoom, minZoom, maxZoom } = general;
    const { layerUsageID, filterString } = dataWay;
    const {
        width,
        lineStyle, // 填充类型
        lineColor,
        showArrow,
        arrowFillColor
    } = normalStyle;
    const { selectedLineColor } = selectedStyle;
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    let layerLoadingEnable = false;
    let enableCondition = false;
    let animatedLinesEnable = false;
    let animatedLinesOptions = {};
    let minArrowLevel = 4;
    let maxArrowLevel = 10;
    let options: any = {
        minZoom: minZoom,
        maxZoom: maxZoom,
        showArrow: showArrow === "true" ? true : false,
        inverse: true
    };
    if (other && other.config) {
        layerLoadingEnable = other.config.layerLoadingEnable || false;
        enableCondition = other.config.enableCondition || false;
        animatedLinesEnable = other.config.animatedLinesEnable || false;
        animatedLinesOptions = other.config.animatedLinesOptions || {};
        minArrowLevel = other.config.minArrowLevel || 4;
        maxArrowLevel = other.config.maxArrowLevel || 10;
    }
    if (normalStyle.lineStyleType === "condition" || enableCondition) {
        options.conditionField = normalStyle.conditionField || other.config.conditionField || "";
        const styleList = normalStyle.conditionStyles[0]?.list;
        let conditionStyles: any[] = [];
        if (styleList && styleList.length > 0) {
            styleList.forEach((item: any) => {
                const { value, lineConditionColor, lineConditionSelectColor } = item;
                conditionStyles.push({
                    value,
                    color: lineConditionColor,
                    hcolor: lineConditionSelectColor
                });
            });
        }
        options.conditionStyles = conditionStyles || other.config.conditionStyles;
    }

    if (other?.config?.zIndex) {
        options.zIndex = Number(other.config.zIndex);
    }
    return {
        layer: {
            name: layer.name
        },
        usageID: Number.isInteger(layerUsageID) ? layerUsageID : null,
        filterString: filterString,
        keyFieldName: layerUsage?.keyFieldName,
        layerLoadingEnable,
        zoom,
        dataWay, //数据接入方式
        options,
        style: {
            width: width,
            style: lineStyle,
            color: hexToRgbA(lineColor)
        },
        hStyle: {
            width: width,
            style: lineStyle,
            color: hexToRgbA(selectedLineColor)
        },
        singleSelected: true,
        renderCanvas: other?.config?.renderCanvas || false,
        layerOptions: {
            focusWithLayerHide: other?.focusWithLayerHide, // 元素聚焦
            awakenWithLayerHide: other?.awakenWithLayerHide // 被动唤醒
        },
        animatedLinesEnable,
        animatedLinesOptions,
        arrowFill: hexToRgbA(arrowFillColor),
        minArrowLevel,
        maxArrowLevel
    };
}
