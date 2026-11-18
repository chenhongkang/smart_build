import { hexToRgbA } from "@/common/utils/function";
import { cloneDeep, isBoolean } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, defaultStyle, selectedEffect, developer } = reduceConfig(config.configuration);
    let { minZoom, maxZoom, zoom } = common;
    let { isFill, styleType, conditionField, beginColorStr, endColorStr, gridFillStyle } = defaultStyle;
    let { selectedEnable } = selectedEffect;
    let newConfig: any = {
        layer,
        zoom,
        minZoom,
        maxZoom,
        dataSettings: {
            styleKey: styleType === "condition" ? conditionField : ""
        },
        styleMapping: getStyles(defaultStyle, selectedEffect),
        colorSettings: {
            colorStrategy: gridFillStyle === "unified-color" ? "Specified" : "Range",
            beginColor: isFill !== "0" ? beginColorStr : "rgba(0,0,0,0.01)",
            endColor: isFill !== "0" ? endColorStr : "rgba(0,0,0,0.01)"
        },
        activeSettings: {
            clickEnabled: selectedEnable
        }
    };

    if (selectedEnable) {
        newConfig.dataSettings.focusFieldValue = "focus";
    }

    if (developer) {
        newConfig.interactive = cloneDeep(developer);
    }

    return newConfig;
}
function getStyles(normalStyle: any, selectedEffect: any) {
    const { isFill, textLabelShowEnabled, textField, textSize, textColor, textBorderEnable, textBorderColor, textBorderWidth, textBackgroundEnable, textBackgroundColor } = normalStyle;
    const defaultStyle = {
        surfaceSettings: {
            color: isFill !== "0" ? normalStyle.unifiedColor : "rgba(0,0,0,0.01)"
        },
        outlineSettings: {
            enabled: normalStyle.outline,
            color: hexToRgbA(normalStyle.stroke),
            width: normalStyle.outlineWidth || 2
        },
        labelSettings: {
            enable: isBoolean(textLabelShowEnabled) ? textLabelShowEnabled : textLabelShowEnabled === "1", // 是否显示文字
            textKey: textField,
            textStyle: {
                fontSize: textSize,
                fillColor: hexToRgbA(textColor),
                strokeColor: textBorderEnable ? hexToRgbA(textBorderColor) : undefined,
                strokeWidth: textBorderEnable ? textBorderWidth : undefined,
                backgroundColor: textBackgroundEnable ? hexToRgbA(textBackgroundColor) : undefined
            }
        },
        advStyleSettings: {
            thickness: normalStyle.extrudedHeight
        }
    };
    let styleMapping: { default: object; [key: string]: object } = {
        default: defaultStyle
    };
    if (normalStyle.styleType === "condition") {
        const styleList = normalStyle.styleList[0];
        if (styleList && styleList.list) {
            for (let i = 0; i < styleList.list.length; i++) {
                const style = styleList.list[i];
                const {
                    isFill,
                    beginColorStr,
                    outline,
                    stroke,
                    outlineWidth,
                    textLabelShowEnabled,
                    textColor,
                    textSize,
                    textBorderEnable,
                    textBorderColor,
                    textBorderWidth,
                    textBackgroundEnable,
                    textBackgroundColor,
                    extrudedHeight
                } = style;
                styleMapping[style.value] = {
                    surfaceSettings: {
                        color: isFill !== "0" ? beginColorStr : "rgba(0,0,0,0.01)"
                    },
                    outlineSettings: {
                        enabled: outline,
                        color: hexToRgbA(stroke),
                        width: outlineWidth || 2
                    },
                    labelSettings: {
                        enable: isBoolean(textLabelShowEnabled) ? textLabelShowEnabled : textLabelShowEnabled === "1", // 是否显示文字
                        textKey: textField,
                        textStyle: {
                            fontSize: textSize,
                            fillColor: hexToRgbA(textColor),
                            strokeColor: textBorderEnable ? hexToRgbA(textBorderColor) : undefined,
                            strokeWidth: textBorderEnable ? textBorderWidth : undefined,
                            backgroundColor: textBackgroundEnable ? hexToRgbA(textBackgroundColor) : undefined
                        }
                    },
                    advStyleSettings: {
                        thickness: extrudedHeight
                    }
                };
            }
        }
    }
    if (selectedEffect && selectedEffect.selectedEnable) {
        const { isFill, color } = selectedEffect;
        const focusStyle = {
            surfaceSettings: {
                color: isFill !== "0" ? color : "rgba(0,0,0,0.01)"
            }
        };
        styleMapping["focus"] = focusStyle;
    }
    return styleMapping;
}
