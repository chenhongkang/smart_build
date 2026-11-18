import { cloneDeep, filter } from "lodash-es";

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

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    let { layer, common, pointStyle, clusterStyle, textStyle: configTextStyle, other, developer } = reduceConfig(config.configuration);
    let textStyle;
    pointStyle.customScheme = {
        typeFieldName: developer?.code?.typeFieldName || "objClass", // "objClass", // 指定匹配关键字
        mappedValues: pointStyle.customScheme
    };

    let layerUsage: any = filter(layerUsageInfo, { usageID: common.layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};

    if (other) {
        //适配旧版的点位配置
        const {
            zoom,
            clear,
            clusterClickFunction,
            beginLevel,
            endLevel,
            clusterLimit,
            threshold,
            neardis,
            nearscale,
            fardis,
            farscale,
            textBackground,
            padding,
            backgroundFillColor,
            borderShow,
            borderLineColor,
            borderLineWidth,
            borderRadiusEnable,
            borderRadius,
            clusterTextBackground,
            clusterPadding,
            clusterBackgroundFillColor,
            clusterBorderShow,
            clusterBorderLineColor,
            clusterNorderLineWidth,
            clusterBorderRadiusEnable,
            clusterBorderRadius
        } = other || {};
        textStyle = {
            ...pointStyle,
            ...configTextStyle,
            textBackground,
            padding,
            backgroundFillColor,
            borderShow,
            borderLineColor,
            borderLineWidth,
            borderRadius: borderRadiusEnable ? borderRadius : 0
        };
        common = {
            zoom,
            clear,
            beginLevel,
            endLevel,
            neardis,
            nearscale,
            fardis,
            farscale,
            scale: textStyle.scale ? textStyle.scale : 1.0
        };
        clusterStyle = {
            ...clusterStyle,
            clusterClickFunction,
            clusterLimit,
            threshold,
            textBackground: clusterTextBackground,
            padding: clusterPadding,
            backgroundFillColor: clusterBackgroundFillColor,
            borderShow: clusterBorderShow,
            borderLineColor: clusterBorderLineColor,
            borderLineWidth: clusterNorderLineWidth,
            borderRadius: clusterBorderRadiusEnable ? clusterBorderRadius : 0
        };
    } else {
        textStyle = cloneDeep(configTextStyle);
    }
    return { layer, common, textStyle, clusterStyle, developer, usageID: layerUsage?.usageID || null };
}
