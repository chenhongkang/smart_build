import { loadFontFamily, getPicUrl } from "@/common/utils/function";
import { find } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            if (item.name === "fontFamily") {
                let fontFamily = find(item.options, ["value", item.value]);
                loadFontFamily(fontFamily);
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
    const { infoExterior, infoTheme, infoTitle, infoClose, infoImage, infoContent, infoButton, footerLineStyle, bgImage } = reduceConfig(config.configuration);
    return {
        bgImageStyle: {
            backgroundImage: bgImage.bgImageUrl ? `url(${getPicUrl(bgImage.bgImageUrl)})` : "url('wukong/egovamap/info-window/assets/images/xkbg.png')",
            backgroundSize: bgImage.fillingType || "contain"
        },
        exteriorConf: {
            enable: infoExterior?.enable,
            style: {
                width: `${infoExterior?.width}px`,
                height: `${infoExterior?.height}px`,
                color: infoTheme?.themeColor,
                backgroundColor: infoTheme?.bgColor,
                flexFlow: infoImage?.layout
            }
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
        closeStyle: {
            top: `${infoClose?.top}px`,
            right: `${infoClose?.right}px`,
            "--icon-fontSize": `${infoClose?.fontSize}px`
        },
        imageConf: {
            show: infoImage?.show,
            placeholderImg: infoImage?.placeholderImage,
            style: {
                width: `${infoImage?.width}px`,
                height: `${infoImage?.height}px`,
                "object-fit": infoImage?.fillingType,
                ...(infoImage?.border ? { border: `${infoImage?.borderWidth}px ${infoImage?.borderType} ${infoImage?.borderColor}` } : {})
            }
        },
        contentConf: {
            show: infoContent?.show,
            count: infoContent?.count,
            propertyStyle: {
                display: infoContent?.propertyShow ? "inline-block" : "none",
                fontFamily: infoContent?.FontFamily,
                fontWeight: infoContent?.propertyFontWeight,
                color: infoContent?.propertyColor,
                fontSize: `${infoContent?.propertyFontSize}px`
            },
            valueStyle: {
                fontFamily: infoContent?.FontFamily,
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
                fontWeight: infoButton?.fontWeight,
                color: infoButton?.color,
                fontSize: `${infoButton?.fontSize}px`,
                backgroundColor: infoButton?.bgColor,
                ...(infoButton?.border ? { border: `${infoButton?.borderWidth}px ${infoButton?.borderType} ${infoButton?.borderColor}` } : {})
            }
        },
        footerLineStyle: {
            ...(footerLineStyle?.show ? {} : { display: "none" }),
            "--footer-line-height": `${footerLineStyle?.height}px`
        }
    };
}
