import { getPicUrl } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, clusterSet, pointStyle, clusterStyle, clusterNum, textLabelStyle, selectStyle, other } = reduceConfig(config.configuration);
    const style: any = {
        layer,
        common: {
            beginLevel: other.beginLevel,
            endLevel: other.endLevel,
            isClickZoom: other.isClickZoom,
            pointOffsetDistance: other.pointOffsetDistance,
            zoom: other.zoom === "open"
        },
        customScheme: clusterSet.customScheme,
        pointStyle: {
            symbolUrl: getPicUrl(pointStyle.symbolUrl),
            scale: pointStyle.scale
        },
        clusterStyle: {
            symbolUrl: getPicUrl(clusterStyle.symbolUrl),
            scale: clusterStyle.scale
        },
        clusterTextStyle: {
            color: clusterNum.fillColor,
            fontWeight: clusterNum.fontWeight,
            fontSize: clusterNum.fontSize,
            xoffset: clusterNum.xoffset,
            yoffset: clusterNum.yoffset
        },
        textStyle: {
            enableText: textLabelStyle.enableText,
            color: textLabelStyle.fillColor,
            fontWeight: textLabelStyle.fontWeight,
            fontSize: textLabelStyle.fontSize,
            xoffset: textLabelStyle.xoffset,
            yoffset: textLabelStyle.yoffset,
            matchField: textLabelStyle.matchField
        },
        selectStyle: {
            enableSelectStyle: selectStyle.enableSelectStyle,
            symbolUrl: getPicUrl(selectStyle.symbolUrl),
            scale: selectStyle.scale
        }
    };
    return style;
}
