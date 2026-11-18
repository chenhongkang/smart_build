import { hexToRgbA, getPicUrl } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, layerTreeStyle, pointStyle, lineStyle, polygonStyle, developer } = reduceConfig(config.configuration);
    const { offsetX, offsetY, width, height, partAdvancedStyle } = layerTreeStyle;
    const {
        clusterEnable,
        scale,
        clusterSymbolUrl,
        clusterScale,
        clusterRadius,
        clusterMinPoints,
        clusterTextScale,
        clusterTextColor,
        clusterFontSize,
        textOffsetX,
        textOffsetY,
        pointZoom
    } = pointStyle;
    const { lineWidth, type, lineColor, duration, trailSize, trailColorString, dashLength, lineZoom } = lineStyle;
    const { gridFillStyle, firstColor, secondColor, thickness, gridHeight, gridLineColor, polyLineWidth, polygonZoom } = polygonStyle;
    const pointOptions = {
        layerName: "",
        dataSettings: {
            data: [],
            idKey: "id",
            lonKey: "x",
            latKey: "y",
            styleKey: "subUniqueCode"
        },
        styleMapping: {
            default: {
                billboardStyle: {
                    image: "",
                    show: true,
                    scale: scale
                },
                pointStyle: {
                    show: false
                }
            },
            focus: {},
            cluster: {
                billboardStyle: {
                    image: getPicUrl(clusterSymbolUrl),
                    show: true,
                    scale: clusterScale
                },
                labelStyle: {
                    show: true,
                    scale: clusterTextScale,
                    color: clusterTextColor,
                    fontSize: clusterFontSize,
                    pixelOffset: [textOffsetX, textOffsetY],
                    showBackground: false
                }
            }
        },
        clusterOptions: {
            minPoints: clusterMinPoints,
            radius: clusterRadius,
            extent: 512,
            nodeSize: 64,
            log: false,
            generateId: false,
            enabledBillboard: true,
            enabledLabel: true,
            enabledPoint: false,
            useDefaultStyle: false,
            styleKey: "cluster"
        },
        advSettings: {
            enabledCluster: clusterEnable === "open",
            enabledLabel: false,
            enabledPoint: false,
            enabledBillboard: true
        }
    };
    let defaultStyle: any;
    if (type === "colorLine") {
        // 普通线
        defaultStyle = {
            styleType: "normal",
            color: hexToRgbA(lineColor)
        };
    } else if (type === "trailLine") {
        // 流光线
        defaultStyle = {
            styleType: "shadeTrail",
            color: hexToRgbA(lineColor),
            trailColor: hexToRgbA(trailColorString),
            duration: duration,
            trailSize: trailSize
        };
    } else if (type === "dash") {
        // 虚线
        defaultStyle = {
            color: hexToRgbA(lineColor),
            dashLength: dashLength,
            styleType: "dash"
        };
    }
    const lineOptions = {
        layerName: "",
        dataSettings: {
            data: {},
            idKey: "id"
        },
        styleMapping: {
            default: defaultStyle
        },
        advSettings: {
            width: lineWidth,
            clampToGround: true,
            guiEnabled: false,
            enableFeatureCombined: false,
            asynConstruction: true
        }
    };

    const polygonOptions = {
        layerName: "",
        dataSettings: {
            data: {},
            idKey: "id"
        },
        styleMapping: {
            default: {
                surfaceStyle: {
                    color: firstColor,
                    gapColor: "rgba(30, 30, 40, 0.5)",
                    hexDensity: 12,
                    hexSize: 0.87,
                    startColor: firstColor,
                    endColor: secondColor,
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
                    color: gridLineColor,
                    bloomEnabled: true,
                    bloomIntensity: 0,
                    heightOffsetType: "united"
                }
            },
            focus: {}
        },
        combinedOutlineStyle: {
            width: polyLineWidth,
            color: gridLineColor,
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
            enabledMarker: false,
            enabledStatStyle: false,
            enabledHeightTransitionEffect: true,
            heightTransitionDuration: 0.6,
            transitionTargetHeight: undefined,
            asynConstruction: true,
            heightOffset: gridHeight,
            thickness: thickness,
            surfaceType: gridFillStyle,
            useGammaCorrect: true,
            isFlat: false,
            heightReference: 0,
            enabledHighLightOnHover: false,
            mouseMoveThrottleLimit: 100,
            clampToGround: false,
            perPositionHeight: false
        }
    };
    const panelBaseConfig = {
        offsetX,
        offsetY,
        width,
        height
    };
    developer = { ...developer.code, pointZoom, lineZoom, polygonZoom };
    return { layer, panelBaseConfig, partAdvancedStyle, pointOptions, lineOptions, polygonOptions, developer };
}
