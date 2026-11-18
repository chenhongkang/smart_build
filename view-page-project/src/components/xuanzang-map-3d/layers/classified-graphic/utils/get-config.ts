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
    let { layer, common, iconStyle, pointStyle, labelStyle, clusterStyle, other, developer } = reduceConfig(config.configuration);
    let option = {};
    let layerOption: any = {};
    //适配旧版的点位配置
    let { iconEnabled, symbolUrl, scale, styleType, conditionField } = iconStyle;
    const { pointEnabled, pixelSize, pointColor, outlineColor, outlineWidth } = pointStyle;
    const { textEnabled, textScale, textColor, fontSize, textOutlineColor, textOutlineWidth, textField, textBackground, textBackgroundColor, offsetX, offsetY } = labelStyle;
    let {
        clusterEnabled,
        useCustomStyle,
        clusterSymbolUrl,
        clusterScale,
        clusterRadius,
        beginLevel,
        endLevel,
        clusterMinPoints,
        clusterBillboard,
        clusterLabelText,
        clusterPoint,
        clusterTextScale,
        clusterTextColor,
        clusterFontSize,
        textOffsetX,
        textOffsetY
    } = clusterStyle;
    const { zoom, beginHeight, endHeight, idKey, xKey, yKey } = other;
    symbolUrl = getPicUrl(symbolUrl);
    clusterSymbolUrl = getPicUrl(clusterSymbolUrl);
    const options = {
        layerName: "",
        dataSettings: {
            data: [],
            idKey,
            lonKey: xKey,
            latKey: yKey
        },
        styleMapping: {
            default: {
                billboardStyle: {
                    image: symbolUrl,
                    show: iconEnabled,
                    scale: scale
                },
                pointStyle: {
                    show: pointEnabled,
                    color: pointColor,
                    pixelSize: pixelSize,
                    outlineColor: outlineColor,
                    outlineWidth: outlineWidth
                },
                labelStyle: {
                    textKey: textField,
                    show: textEnabled,
                    scale: textScale,
                    color: textColor,
                    fontSize: fontSize,
                    outlineColor: textOutlineColor,
                    outlineWidth: textOutlineWidth,
                    showBackground: textBackground === "open",
                    backgroundColor: textBackgroundColor,
                    pixelOffset: [offsetX, offsetY]
                }
            },
            focus: {},
            cluster: {
                billboardStyle: {
                    image: clusterSymbolUrl,
                    show: clusterEnabled,
                    scale: clusterScale
                },
                labelStyle: {
                    show: clusterLabelText === "open",
                    scale: clusterTextScale,
                    color: clusterTextColor,
                    fontSize: clusterFontSize,
                    pixelOffset: [textOffsetX, textOffsetY]
                }
            }
        },
        clusterOptions: {
            minZoom: beginLevel,
            maxZoom: endLevel,
            minPoints: clusterMinPoints,
            radius: clusterRadius,
            extent: 512,
            nodeSize: 64,
            log: false,
            generateId: false,
            enabledBillboard: clusterBillboard === "open",
            enabledLabel: clusterLabelText === "open",
            enabledPoint: clusterPoint === "open",
            useDefaultStyle: useCustomStyle,
            styleKey: "cluster"
        },
        advSettings: {
            enabledCluster: clusterEnabled,
            enabledLabel: textEnabled,
            enabledPoint: pointEnabled,
            enabledBillboard: iconEnabled
        },
        visibilitySettings: {
            // min: beginHeight,
            // max: endHeight
        }
    };
    const conditions = {
        styleType,
        conditionField
    };
    return { layer, common, zoom, options, conditions, developer };
}
