import { hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, effectStyle, optionStyle, webGlLineStyle, developer } = reduceConfig(config.configuration);
    const { show, scaleSize, period, effectColor: color, shadowColor, shadowBlur, zoom } = effectStyle;
    const effect = {
        show,
        scaleSize,
        period,
        color: hexToRgbA(color),
        shadowColor: hexToRgbA(shadowColor),
        shadowBlur
    };
    const {
        webGlLineEnabled,
        mainSize,
        tailLength,
        flowSpeed,
        webglLineWidth,
        curveFactor,
        particleColor,
        particleGlowColor,
        enableGradient,
        webGlLineColor,
        startColor,
        centerColor,
        endColor,
        beginLevel,
        endLevel
    } = webGlLineStyle;
    const {
        backgroundShow,
        backgroundColor,
        symbolSize,
        symbolColor,
        startType,
        endType,
        smooth,
        borderWidth,
        lineType,
        borderColor,
        textLabelShowEnabled,
        labelPosiiton,
        fontSize,
        fontColor,
        textField,
        lineStyleType
    } = optionStyle;
    const itemStyle = {
        normal: {
            color: hexToRgbA(symbolColor),
            borderWidth: borderWidth,
            borderColor: hexToRgbA(borderColor),
            lineStyle: {
                shadowColor: hexToRgbA(optionStyle.shadowColor),
                shadowBlur: optionStyle.shadowBlur,
                type: lineType
            },
            label: {
                show: false,
                formatter: function(param: any) {
                    return param.data?.labelText;
                },
                position: labelPosiiton,
                textStyle: {
                    color: fontColor,
                    fontSize: fontSize
                }
            }
        }
    };
    if (textLabelShowEnabled === "1") {
        itemStyle.normal.label.show = true;
    } else {
        itemStyle.normal.label.show = false;
    }
    const commonStyle = {
        backgroundColor: backgroundShow ? hexToRgbA(backgroundColor) : "rgba(220,220,220,0)",
        symbolSize,
        symbol: [startType, endType],
        smooth,
        zoom
    };
    let newConfig: any = {
        layer,
        effect,
        itemStyle,
        commonStyle,
        developer,
        textField
    };
    if (lineStyleType === "condition") {
        const { conditionField, conditionStyles } = optionStyle;
        newConfig.conditionField = conditionField;
        const stylesList = conditionStyles[0]?.list;
        let styles: any[] = [];
        if (stylesList && stylesList.length > 0) {
            stylesList.forEach((item: any) => {
                const { value, conditionBorderWidth, conditionLineType, conditionBorderColor, conditionShadowColor, conditionShadowBlur } = item;
                const sList = {
                    value,
                    borderWidth: conditionBorderWidth,
                    borderColor: hexToRgbA(conditionBorderColor),
                    lineStyle: {
                        shadowColor: hexToRgbA(conditionShadowColor),
                        shadowBlur: conditionShadowBlur,
                        type: conditionLineType
                    }
                };
                styles.push(sList);
            });
        }
        newConfig.conditionStyles = styles;
    }
    const webGlLineParams = {
        lineParams: {
            particleColors: {
                particleColor: hexToRgbA(particleColor),
                particleGlowColor: hexToRgbA(particleGlowColor)
            },
            curveColors: {
                singleColor: hexToRgbA(webGlLineColor),
                startColor: hexToRgbA(startColor),
                centerColor: hexToRgbA(centerColor),
                endColor: hexToRgbA(endColor)
            },
            particle: {
                mainSize: mainSize,
                tailLength,
                speed: Number(flowSpeed) / 1000
            },
            curve: {
                lineWidth: Number(webglLineWidth) / 100,
                enableGradient: enableGradient,
                curveFactor: Number(curveFactor) / 10
            }
        },
        layerOptions: {
            minZoom: beginLevel,
            maxZoom: endLevel,
            id: "migrationLinesLayer",
            zoom
        }
    };
    if (developer.code?.webGlLineParams?.lineParams?.particle) {
        webGlLineParams.lineParams.particle = {
            ...webGlLineParams.lineParams.particle,
            ...developer.code.webGlLineParams.lineParams.particle
        };
    }
    if (developer.code?.webGlLineParams?.lineParams?.curve) {
        webGlLineParams.lineParams.curve = {
            ...webGlLineParams.lineParams.curve,
            ...developer.code.webGlLineParams.lineParams.curve
        };
    }
    if (webGlLineEnabled) {
        newConfig.webGlLineEnabled = webGlLineEnabled;
        newConfig.webGlLineParams = webGlLineParams;
    }
    return newConfig;
}
