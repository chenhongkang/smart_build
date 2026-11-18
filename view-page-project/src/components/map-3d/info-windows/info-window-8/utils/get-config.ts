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
    const { infoExterior, infoTheme, infoTitle, infoClose, infoImage, infoContent, infoButton, bgImage, arrowImage } = reduceConfig(config.configuration);
    return {
        bgImageStyle: {
            ...(bgImage.bgImageUrl
                ? {
                      backgroundImage: `url(${getPicUrl(bgImage.bgImageUrl)})`,
                      backgroundSize: bgImage.fillingType
                  }
                : {})
        },
        arrowStyle: {
            ...(arrowImage.bgImageUrl
                ? {
                      backgroundImage: `url(${getPicUrl(arrowImage.bgImageUrl)})`,
                      backgroundSize: arrowImage.fillingType
                  }
                : {}),
            width: arrowImage.width + "px",
            height: arrowImage.height + "px",
            top: arrowImage.top + "%",
            left: arrowImage.left + "%"
        },
        exteriorConf: {
            style: {
                width: `${infoExterior?.width}px`,
                height: `${infoExterior?.height}px`,
                color: infoTheme?.themeColor,
                flexFlow: infoImage?.layout
            }
        },
        titleConf: {
            show: infoTitle?.show,
            marginStyle: {
                height: `${infoTitle?.titleHeight}px`,
                lineHeight: `${infoTitle?.titleHeight}px`,
                marginTop: `${infoTitle?.marginTop}px`,
                marginBottom: `${infoTitle?.marginBottom}px`,
                marginLeft: `${infoTitle?.marginLeft}px`,
                marginRight: `${infoTitle?.marginRight}px`
            },
            bgStyle: {
                display: infoTitle?.titleBgShow ? "block" : "none",
                width: infoTitle?.titleBgWidth + "%",
                height: infoTitle?.titleBgHeight + "px",
                ...(infoTitle.bgImageUrl
                    ? {
                          backgroundImage: `url(${getPicUrl(infoTitle.bgImageUrl)})`,
                          backgroundSize: infoTitle.fillingType,
                          backgroundRepeat: "no-repeat"
                      }
                    : {})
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
            filterEmpty: infoContent?.filterEmpty,
            contentMode: infoContent?.contentMode,
            propertyStyle: {
                display: infoContent?.propertyShow ? "inline-block" : "none",
                marginRight: infoContent?.marginRight + "px",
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
            },
            fieldContainerStyle: {
                marginBottom: infoContent?.marginBottom + "px"
            },
            contentContainerStyle: {
                height: infoContent?.contentHeight + "px",
                overflowY: "auto"
            }
        },
        buttonConf: {
            show: infoButton?.show,
            count: infoButton?.count,
            buttonGroupStyle: {
                marginTop: `${infoButton?.marginTop}px`
            },
            buttonStyle: {
                width: `${infoButton?.width}px`,
                height: `${infoButton?.height}px`,
                lineHeight: `${infoButton?.height}px`,
                fontFamily: infoButton?.fontFamily,
                fontWeight: infoButton?.fontWeight,
                color: infoButton?.color,
                fontSize: `${infoButton?.fontSize}px`,
                backgroundColor: infoButton?.bgColor,
                ...(infoButton?.border ? { border: `${infoButton?.borderWidth}px ${infoButton?.borderType} ${infoButton?.borderColor}` } : {})
            },
            iconList: infoButton?.iconList.map((item: any) => ({
                icon: item.icon,
                style: {
                    color: item.color
                }
            }))
        }
    };
}
