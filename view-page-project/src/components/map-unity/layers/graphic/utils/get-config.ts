import { cloneDeep } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, pointStyle, effectStyle, clusterStyle, textStyle: configTextStyle, other, developer } = reduceConfig(config.configuration);
    let textStyle;
    let interactive;
    let clickZoomPot;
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
            clusterBorderRadius,
            //交互配置
            focusWithLayerHide,
            awakenWithLayerHide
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
        interactive = {
            focusWithLayerHide,
            awakenWithLayerHide
        };
        clickZoomPot = {
            isClickCenter: other.isClickCenter,
            autoZoom: other.autoZoom,
            autoZoomLevel: other.autoZoomLevel
        };
    } else {
        textStyle = cloneDeep(configTextStyle);
        clickZoomPot = {};
        interactive = {};
    }
    const sequenceAnimationStyle = developer?.code?.sequenceAnimationStyle;
    if (sequenceAnimationStyle && sequenceAnimationStyle.enabled) {
        clusterStyle.clusterEnabled = "close";
    }
    return { layer, common, textStyle, effectStyle, clusterStyle, developer, clickZoomPot, interactive };
}
