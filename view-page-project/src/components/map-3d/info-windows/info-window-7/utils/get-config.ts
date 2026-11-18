import { loadFontFamily } from "@/common/utils/function";
import { find } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            if (item.name.includes("ontFamily")) {
                let fontFamily = find(item.selected || item.options, ["value", item.value]);
                loadFontFamily(fontFamily);
                result[`${item.name}-font`] = fontFamily;
            }
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }): any {
    if (!config || !config.configuration) return {};
    const { infoExterior, infoTheme, infoClose, infoTitle, infoContent, infoButton } = reduceConfig(config.configuration);
    return {
        exteriorConf: {
            enable: infoExterior?.enable,
            style: {
                width: `${infoExterior?.width}px`,
                height: `${infoExterior?.height}px`,
                color: infoTheme?.themeColor
            }
        },
        borderConf: {
            themeColor: infoTheme?.themeColor,
            maskFillColor: infoTheme?.maskFillColor,
            borderColor: infoTheme?.borderColor,
            borderStrokeColor: infoTheme?.borderStrokeColor,
            borderFillColor: infoTheme?.borderFillColor
        },
        closeConf: {
            show: infoClose?.show,
            style: { top: `${infoClose?.top}px`, right: `${infoClose?.right}px`, "--icon-fontSize": `${infoClose?.fontSize}px` }
        },
        titleConf: {
            show: infoTitle?.show,
            bgStyle: {
                width: infoTitle?.titleBgShow ? infoTitle?.titleBgWidth : 0
            },
            fontStyle: {
                fontFamily: infoTitle?.fontFamily,
                fontWeight: infoTitle?.fontWeight,
                color: infoTitle?.color,
                fontSize: `${infoTitle?.fontSize}px`
            },
            strokeStyle: {
                ...(infoTitle?.strokeShow
                    ? {
                          "--stroke-width": `${infoTitle?.strokeWidth}px`,
                          "--stroke-color": infoTitle?.strokeColor
                      }
                    : {})
            },
            gradientStyle: {
                ...(infoTitle?.gradientShow
                    ? {
                          "background-image":
                              infoTitle?.gradientType === "radial"
                                  ? `radial-gradient(${infoTitle?.gradientStart}, ${infoTitle?.gradientEnd})`
                                  : `linear-gradient(to ${infoTitle?.gradientType}, ${infoTitle?.gradientStart} 0%, ${infoTitle?.gradientStart} 30%, ${infoTitle?.gradientEnd} 100%)`,
                          "-webkit-background-clip": "text",
                          "-webkit-text-fill-color": "transparent"
                      }
                    : {})
            },
            shadowStyle: {
                ...(infoTitle?.shadowShow
                    ? {
                          "text-shadow": `${infoTitle?.shadowOffsetX}px ${infoTitle?.shadowOffsetY}px ${infoTitle?.shadowBlurRadius}px ${infoTitle?.shadowColor}`
                      }
                    : {})
            }
        },
        contentConf: {
            show: infoContent?.show,
            count: infoContent?.count,
            propertyStyle: {
                display: infoContent?.propertyShow ? "inline-block" : "none",
                fontFamily: infoContent?.fieldFontFamily,
                font: infoContent?.["fieldFontFamily-font"],
                fontWeight: infoContent?.propertyFontWeight,
                color: infoContent?.propertyColor,
                fontSize: `${infoContent?.propertyFontSize}px`
            },
            valueStyle: {
                fontFamily: infoContent?.valueFontFamily,
                font: infoContent?.["valueFontFamily-font"],
                fontWeight: infoContent?.valueFontWeight,
                color: infoContent?.valueColor,
                fontSize: `${infoContent?.valueFontSize}px`
            }
        },
        buttonConf: {
            show: infoButton?.show,
            count: infoButton?.count,
            buttonStyle: {
                width: `${infoButton?.width}px`,
                height: `${infoButton?.height}px`,
                fontFamily: infoButton?.fontFamily,
                font: infoButton?.["fontFamily-font"],
                fontWeight: infoButton?.fontWeight,
                color: infoButton?.color,
                fontSize: `${infoButton?.fontSize}px`,
                backgroundColor: infoButton?.bgColor,
                ...(infoButton?.border ? { border: `${infoButton?.borderWidth}px ${infoButton?.borderType} ${infoButton?.borderColor}` } : {})
            }
        }
    };
}
