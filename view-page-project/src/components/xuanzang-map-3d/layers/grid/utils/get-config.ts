// import { getPicUrl } from "@/common/utils/function";
import { hexToRgbA } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getSurfaceColors(surfaceType: string, style: any = {}, useFirstColorForPureColor = false) {
    const firstColor = style?.firstColor || style?.color;
    const pureColor = useFirstColorForPureColor ? firstColor : style?.color || firstColor;
    return {
        surfaceColor: surfaceType === "gradient" ? firstColor : pureColor,
        surfaceEndColor: surfaceType === "gradient" ? style?.secondColor || firstColor : pureColor
    };
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, gridStyle, labelStyle, other, developer } = reduceConfig(config.configuration);
    let option = {};
    let layerOption: any = {};
    //适配旧版的点位配置
    let { gridFillStyle, styleType, gridLineColor, lineWidth, color, firstColor, secondColor, conditionField, thickness, gridHeight } = gridStyle;
    const { textEnabled, textScale, textColor, fontSize, fontFamily, textOutlineColor, textOutlineWidth, textField, textBackground, textBackgroundColor, offsetX, offsetY } = labelStyle;
    const { zoom, beginHeight, endHeight, idKey, xKey, yKey } = other;
    const surfaceType = gridFillStyle === "gradient" ? "gradient" : "pureColor";
    const { surfaceColor, surfaceEndColor } = getSurfaceColors(surfaceType, { color, firstColor, secondColor });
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
                surfaceStyle: {
                    color: hexToRgbA(surfaceColor),
                    gapColor: "rgba(30, 30, 40, 0.5)",
                    hexDensity: 12,
                    hexSize: 0.87,
                    startColor: hexToRgbA(surfaceColor),
                    endColor: hexToRgbA(surfaceEndColor),
                    gradientAngle: 0,
                    gradientStartPercent: 0.3,
                    gradientEndPercent: 0.8,
                    texUrl: "",
                    textureWrap: "clamp",
                    enabledMipMap: false,
                    texRepeatX: 1,
                    texRepeatY: 1,
                    bloomIntensity: 0,
                    alphaFactor: 1.0,
                    enabledDistanceFading: false,
                    useTexColor: true,
                    isTranslucent: undefined
                },
                outlineStyle: {
                    width: lineWidth,
                    color: hexToRgbA(gridLineColor),
                    bloomEnabled: true,
                    bloomIntensity: 0,
                    heightOffsetType: "united"
                }
            },
            focus: {}
        },
        combinedMarkerStyle: {
            labelStyle: {
                id: undefined,
                textKey: textField,
                textStr: "",
                show: textEnabled,
                scale: textScale,
                color: hexToRgbA(textColor),
                fontSize: fontSize,
                fontFamily: fontFamily || "Microsoft YaHei",
                outlineColor: hexToRgbA(textOutlineColor),
                outlineWidth: textOutlineWidth,
                showBackground: textBackground === "open",
                backgroundColor: hexToRgbA(textBackgroundColor),
                backgroundUrl: "",
                backgroundPadding: [10, 5],
                pixelOffset: [offsetX, offsetY],
                pixelOffsetScaleByDistance: [1.5e2, 0.0, 8.0e6, 10.0],
                disableDepthTestDistance: Number.MAX_VALUE,
                scaleByDistance: [0, 1, 10000, 0.8],
                translucencyByDistance: [15000, 1, 50000, 1],
                distanceDisplayCondition: [0, Number.MAX_VALUE],
                heightOffset: 0
            },
            advSettings: {
                heightOffset: 0
            }
        },
        combinedOutlineStyle: {
            width: lineWidth,
            color: hexToRgbA(gridLineColor),
            heightOffsetType: "united", // perInstance united
            bloomEnabled: true,
            bloomIntensity: 0
        },
        advSettings: {
            groupNames: [],
            enabledCombinedMarker: true,
            enabledCombinedOutline: true,
            enabledCustomIdPick: false,
            guiEnabled: false,
            perFrameLoading: false,
            enabledOutline: true,
            enabledMarker: textEnabled,
            enabledStatStyle: false,
            enabledHeightTransitionEffect: true,
            heightTransitionDuration: 0.6,
            transitionTargetHeight: undefined,
            asynConstruction: true,
            heightOffset: gridHeight,
            thickness: thickness,
            surfaceType: surfaceType,
            useGammaCorrect: true,
            isFlat: false,
            heightReference: 0,
            enabledHighLightOnHover: false,
            mouseMoveThrottleLimit: 100,
            clampToGround: false,
            perPositionHeight: false
        },
        visibilitySettings: {
            enabledTransition: false
            // min: beginHeight,
            // max: endHeight
        }
    };
    const conditions = {
        styleType,
        conditionField
    };
    options.styleMapping.focus = developer?.code?.focus ? developer.code.focus : options.styleMapping.focus;
    return { layer, common, zoom, options, conditions, developer };
}
