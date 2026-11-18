import { hexToRgbA, hexToRgbaArray } from "@/common/utils/function";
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
    const { layer, dataWay, general, normalStyle, selectedStyle, other, animatedStyleConfig } = reduceConfig(config.configuration);
    const { zoom, minZoom, maxZoom } = general;
    const { layerUsageID } = dataWay;
    const {
        width,
        lineStyle, // 填充类型
        lineColor,
        showArrow,
        minArrowLevel,
        maxArrowLevel
    } = normalStyle;
    const { selectedLineColor } = selectedStyle;
    const style = { color: hexToRgbA(lineColor), width, style: lineStyle };
    const hStyle = { color: hexToRgbA(selectedLineColor), width, style: lineStyle };
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    let layerLoadingEnable = false;
    let enableCondition = false;
    let options: any = {
        minZoom: minZoom,
        maxZoom: maxZoom,
        showArrow: showArrow === "true" ? true : false,
        inverse: true,
        minArrowLevel,
        maxArrowLevel
    };
    const { animatedLinesEnable, animatedSpeed, animatedLength, animatedCycle, animatedWidth, animatedMinZoom, animatedMaxZoom, animatedLineColor } = animatedStyleConfig;

    const animatedLinesOptions = {
        speed: animatedSpeed,
        length: animatedLength,
        cycle: animatedCycle,
        width: animatedWidth,
        minZoom: animatedMinZoom,
        maxZoom: animatedMaxZoom,
        color: hexToRgbaArray(animatedLineColor)
    };
    if (other && other.config) {
        layerLoadingEnable = other.config.layerLoadingEnable || false;
        enableCondition = other.config.enableCondition || false;
        if (other.config.zIndex) options.zIndex = Number(other.config.zIndex);

        if (Array.isArray(other.config.where)) {
            options.where = other.config.where;
        } else {
            options.where = []; // 默认空数组
        }
    } else {
        options.where = []; // 默认空数组
    }
    if (normalStyle.lineStyleType === "condition" || enableCondition) {
        options.conditionField = normalStyle.conditionField || other?.config?.conditionField || "";
        const styleList = normalStyle.conditionStyles?.[0]?.list;
        let conditionStyles: any[] = [];
        if (Array.isArray(styleList) && styleList.length > 0) {
            conditionStyles = styleList.map((item: any) => {
                const { value, lineConditionColor, lineConditionSelectColor } = item;
                return {
                    value,
                    color: lineConditionColor ? hexToRgbA(lineConditionColor) : undefined,
                    hcolor: lineConditionSelectColor ? hexToRgbA(lineConditionSelectColor) : undefined
                };
            });
        } else if (Array.isArray(other?.config?.conditionStyles)) {
            conditionStyles = other.config.conditionStyles.map((item: any) => ({
                ...item,
                color: item.color ? hexToRgbA(item.color) : undefined,
                hcolor: item.hcolor ? hexToRgbA(item.hcolor) : undefined
            }));
        }
        options.conditionStyles = conditionStyles;
    }

    return {
        layer: {
            name: layer.name
        },
        usageID: Number.isInteger(layerUsageID) ? layerUsageID : null,
        keyFieldName: layerUsage?.keyFieldName,
        layerLoadingEnable,
        pgEnable: other?.config?.pgEnable ?? false,
        sortBy: other?.config?.sortBy ?? "gid",
        outFields: other?.config?.outFields ?? [],
        zoom,
        dataWay, //数据接入方式
        options,
        symbol: {
            type: "simple-line",
            color: style.color || "lightblue",
            width: `${style.width || 2}px`,
            style: style.style || "short-dot"
        },
        hsymbol: {
            type: "simple-line",
            color: hStyle.color || "lightblue",
            width: `${hStyle.width || 2}px`,
            style: hStyle.style || "short-dot"
        },
        singleSelected: true,
        renderCanvas: other?.config?.renderCanvas || false,
        layerOptions: {
            focusWithLayerHide: other?.focusWithLayerHide, // 元素聚焦
            awakenWithLayerHide: other?.awakenWithLayerHide // 被动唤醒
        },
        animatedLinesEnable,
        animatedLinesOptions
    };
}
