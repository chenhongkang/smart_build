import { traverseDealFontFamily, reduceConfig, getPicUrl, getNoDataConfig, getLoadingConfig } from "@/common/utils/function";

export function getConfigs(config: any) {
    if (!config) return {};
    const reducedConfig = Array.isArray(config?.configuration) ? reduceConfig(config.configuration) : traverseDealFontFamily(config?.configuration ?? config);
    let { screen, slides, compBg, itemBg, decoration, dataOption, selectSetting, noDataConfig, loadingDataConfig, renderType, refreshDataEnable } = reducedConfig;
    let swiperItemWidth = (screen?.width - compBg?.paddingLeft - compBg?.paddingRight - slides?.margin * slides?.column - compBg?.borderWidth * 2) / slides?.column;
    let swiperItemHeight = (screen?.height - compBg?.paddingTop - compBg?.paddingBottom - slides?.margin * slides?.row - compBg?.borderWidth * 2) / slides?.row;
    return {
        ...screen,
        renderType: renderType?.type,
        refreshDataEnable: refreshDataEnable?.enable,
        interactiveType: selectSetting?.interactiveType,
        style: {
            width: screen?.width + "px",
            height: screen?.height + "px",
            left: screen?.x + "px",
            top: screen?.y + "px",
        },
        swiper: {
            row: slides?.row,
            column: slides?.column,
            time: slides?.time * 1000,
            isLoop: slides?.isLoop === "open",
            direction: slides?.direction,
            space: slides?.margin,
        },
        bgOption: {
            paddingStyle: {
                paddingTop: compBg?.paddingTop + "px",
                paddingRight: compBg?.paddingRight + "px",
                paddingBottom: compBg?.paddingBottom + "px",
                paddingLeft: compBg?.paddingLeft + "px",
            },
            borderStyle: {
                ...(compBg?.showBorder === "borderShow"
                    ? {
                          borderStyle: compBg?.lineshape,
                          borderWidth: compBg?.borderWidth + "px",
                          borderRadius: compBg?.borderRadius + "px",
                          ...(compBg?.borderStyle === "borderNormal"
                              ? {
                                    borderColor: compBg?.borderColor,
                                }
                              : {
                                    borderImage: `linear-gradient(${compBg?.borderGradientDirection} ,${compBg?.borderGradientStart}, ${compBg?.borderGradientEnd}) 1`,
                                }),
                      }
                    : {}),
            },
            backgroundStyle: {
                ...(compBg?.showBackground === "bgShow"
                    ? {
                          ...(compBg?.chooseBgColor === "bgNormal"
                              ? {
                                    backgroundColor: compBg?.bgColor,
                                }
                              : {
                                    ...(compBg?.chooseBgColor === "bgGradient"
                                        ? {
                                              backgroundImage: `linear-gradient(to bottom, ${compBg?.bgGradientStart}, ${compBg?.bgGradientEnd})`,
                                          }
                                        : {
                                              backgroundImage: `url(${getPicUrl(compBg?.bgImageSource === "upload" ? compBg?.imageUrl : compBg?.onlineUrl)})`,
                                              backgroundRepeat: "no-repeat",
                                              backgroundSize: compBg?.fit,
                                          }),
                                }),
                      }
                    : {}),
            },
            lineStyle: {
                borderStyle: compBg?.lineShape,
                borderColor: compBg?.lineColor,
                color: compBg?.lineColor,
                lineWidth: compBg?.lineWidth,
            },
            lineContainerStyle: {
                display: compBg?.showLine === "lineShow" ? "block" : "none",
                width: `calc(100% - ${compBg?.paddingLeft + compBg?.paddingRight}px)`,
                height: `calc(100% - ${compBg?.paddingTop + compBg?.paddingBottom}px)`,
            },
        },
        itemBgOption: itemBg?.show
            ? {
                  borderStyle: {
                      ...(itemBg?.showBorder === "borderShow"
                          ? {
                                borderStyle: itemBg?.lineshape,
                                borderWidth: itemBg?.borderWidth + "px",
                                borderRadius: itemBg?.borderRadius + "px",
                                ...(itemBg?.borderStyle === "borderNormal"
                                    ? {
                                          borderColor: itemBg?.borderColor,
                                      }
                                    : {
                                          borderImage: `linear-gradient(${itemBg?.borderGradientDirection} ,${itemBg?.borderGradientStart}, ${itemBg?.borderGradientEnd}) 1`,
                                      }),
                            }
                          : {}),
                  },
                  backgroundStyle: {
                      ...(itemBg?.showBackground === "bgShow"
                          ? {
                                ...(itemBg?.chooseBgColor === "bgNormal"
                                    ? {
                                          backgroundColor: itemBg?.bgColor,
                                      }
                                    : {
                                          ...(itemBg?.chooseBgColor === "bgGradient"
                                              ? {
                                                    backgroundImage: `linear-gradient(to bottom, ${itemBg?.bgGradientStart}, ${itemBg?.bgGradientEnd})`,
                                                }
                                              : {
                                                    backgroundImage: `url(${getPicUrl(itemBg?.bgImageSource === "upload" ? itemBg?.imageUrl : itemBg?.onlineUrl)})`,
                                                }),
                                      }),
                            }
                          : {}),
                  },
                  backgroundImgStyle:
                      itemBg?.chooseBgColor === "bgImg"
                          ? {
                                backgroundRepeat: "no-repeat",
                                backgroundSize: itemBg?.fit,
                            }
                          : {},
                  diffPicOption: {
                      useDiffPic: itemBg?.bgImageType === "diffPic",
                      useOrderType: itemBg?.bgMapType === "byOrder",
                      orderOption: itemBg?.orderPicSrc,
                      picStatusKey: itemBg?.picStatusKey,
                      mapOption: itemBg?.statusPicMap,
                  },
              }
            : {},
        decrationOption: {
            picStyle: {
                width: (decoration?.picWidth / 100) * swiperItemWidth + "px",
                height: (decoration?.picHeight / 100) * swiperItemHeight + "px",
                left: (decoration?.picLeft / 100) * swiperItemWidth + "px",
                top: (decoration?.picTop / 100) * swiperItemHeight + "px",
                ...(decoration?.isRotate === "openRotate"
                    ? {
                          animationDuration: decoration?.rotateDuration + "s",
                          animationDirection: decoration?.rotateDirection,
                      }
                    : {}),
                ...(decoration?.bgImageType === "samePic"
                    ? {
                          backgroundImage: `url(${getPicUrl(decoration?.bgImageSource === "upload" ? decoration?.imageUrl : decoration?.onlineUrl)})`,
                      }
                    : {}),
            },
            picOption: {
                show: decoration?.showPic && decoration?.show,
                picRotateClass: decoration?.isRotate === "openRotate" ? "rotate" : "",
                useDiffPic: decoration?.bgImageType === "diffPic",
                useOrderType: decoration?.bgMapType === "byOrder",
                orderOption: decoration?.orderPicSrc,
                picStatusKey: decoration?.picStatusKey,
                mapOption: decoration?.statusPicMap,
            },
            iconStyle: {
                left: (decoration?.iconLeft / 100) * swiperItemWidth + "px",
                top: (decoration?.iconTop / 100) * swiperItemHeight + "px",
                ...(decoration?.chooseIconColor === "iconSingle"
                    ? {
                          ...(decoration?.iconSingleColorType === "iconNormal"
                              ? {
                                    color: decoration?.iconColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${decoration?.iconGradientStart} 0%, ${decoration?.iconGradientStart} 30%, ${decoration?.iconGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
            },
            iconOption: {
                show: decoration?.showIcon && decoration?.show,
                iconDetailList: decoration?.iconTable,
                useCustomIcon: decoration?.chooseIconColor === "iconCustom",
                useOrderType: decoration?.iconMapType === "byOrderIcon",
                orderOption: decoration?.orderIconColor,
                iconStatusKey: decoration?.iconStatusKey,
                mapOption: decoration?.statusIconMap,
            },
        },
        titleOption: {
            containerStyle: {
                left: (dataOption?.titleLeft / 100) * swiperItemWidth + "px",
                top: (dataOption?.titleTop / 100) * swiperItemHeight + "px",
                width: dataOption?.titleWidth + "px",
                textAlign: dataOption?.titleRowAlign,
                ...(dataOption?.isOpenMarquee === "openMarquee"
                    ? {
                          overflow: "hidden",
                      }
                    : {}),
            },
            commonStyle: {
                fontSize: dataOption?.titleFontSize + "px",
                fontFamily: dataOption?.titleFontFamily,
                fontWeight: dataOption?.titleFontWeight,
                letterSpacing: dataOption?.titleLetterSpacing + "px",
                maxWidth: dataOption?.titleWidth + "px",
                ...(dataOption?.isOpenMarquee === "openMarquee"
                    ? {
                          animation: `marquee ${dataOption?.marqueeSpeed}s linear infinite`,
                      }
                    : {
                          display: "-webkit-box",
                          overflow: "hidden",
                          whiteSpace: "unset",
                          "-webkit-line-clamp": dataOption?.lineClamp, //行数
                          "-webkit-box-orient": "vertical",
                      }),
            },
            colorStyle: {
                ...(dataOption?.chooseTitleColor === "titleSingle"
                    ? {
                          ...(dataOption?.titleSingleColorType === "titleNormal"
                              ? {
                                    color: dataOption?.titleColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${dataOption?.titleGradientStart} 0%, ${dataOption?.titleGradientStart} 30%, ${dataOption?.titleGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
            },
            shadowStyle:
                dataOption?.titleShadowShow === "titleShadowShow"
                    ? {
                          textShadow: `${dataOption?.titleShadowOffsetX}px ${dataOption?.titleShadowOffsetY}px ${dataOption?.titleShadowBlurRadius}px ${dataOption?.titleShadowColor}`,
                          ...(dataOption?.titleRowAlign === "center"
                              ? {
                                    left: "50%",
                                    transform: "translateX(-50%)",
                                }
                              : {
                                    ...(dataOption?.titleRowAlign === "right"
                                        ? {
                                              right: 0,
                                          }
                                        : {}),
                                }),
                      }
                    : {},
            show: dataOption?.show && dataOption?.showTitle,
            useCustom: dataOption?.chooseTitleColor === "titleCustom",
            useOrderType: dataOption?.titleMapType === "byOrderTitle",
            orderOption: dataOption?.orderTitleColor,
            statusKey: dataOption?.titleStatusKey,
            mapOption: dataOption?.statusTitleMap,
        },
        infoOption: {
            containerStyle: {
                left: (dataOption?.valueLeft / 100) * swiperItemWidth + "px",
                top: (dataOption?.valueTop / 100) * swiperItemHeight + "px",
            },
            valueStyle: {
                fontSize: dataOption?.valueFontSize + "px",
                fontFamily: dataOption?.valueFontFamily,
                fontWeight: dataOption?.valueFontWeight,
                verticalAlign: dataOption?.valueVerticalAlign,
                ...(dataOption?.valueShadowShow === "valueShadowShow"
                    ? {
                          "--offset-x": `${dataOption?.valueShadowOffsetX}px`,
                          "--offset-y": `${dataOption?.valueShadowOffsetY}px`,
                          "--blur-radius": `${dataOption?.valueShadowBlurRadius}px`,
                          "--shadow-color": `${dataOption?.valueShadowColor}`,
                      }
                    : {}),
            },
            valueColorStyle: {
                ...(dataOption?.chooseValueColor === "valueSingle"
                    ? {
                          ...(dataOption?.valueSingleColorType === "valueNormal"
                              ? {
                                    color: dataOption?.valueColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${dataOption?.valueGradientStart} 0%, ${dataOption?.valueGradientStart} 30%, ${dataOption?.valueGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
            },
            valueOption: {
                show: dataOption?.show && dataOption?.showValue,
                useCustom: dataOption?.chooseValueColor === "valueCustom",
                useOrderType: dataOption?.valueMapType === "byOrderValue",
                colorWithTitle: dataOption?.chooseValueColor === "valueWithTitle",
                orderOption: dataOption?.orderValueColor,
                statusKey: dataOption?.valueStatusKey,
                mapOption: dataOption?.statusValueMap,
                openAnimation: dataOption?.valueOpenAnimate === "valueAnimateOpen",
            },
            totalStyle: {
                fontSize: dataOption?.totalFontSize + "px",
                fontFamily: dataOption?.totalFontFamily,
                fontWeight: dataOption?.totalFontWeight,
                verticalAlign: dataOption?.totalVerticalAlign,
                ...(dataOption?.chooseTotalColor === "totalSingle"
                    ? {
                          ...(dataOption?.totalSingleColorType === "totalNormal"
                              ? {
                                    color: dataOption?.totalColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${dataOption?.totalGradientStart} 0%, ${dataOption?.totalGradientStart} 30%, ${dataOption?.totalGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
                ...(dataOption?.totalShadowShow === "totalShadowShow"
                    ? {
                          "--offset-x": `${dataOption?.totalShadowOffsetX}px`,
                          "--offset-y": `${dataOption?.totalShadowOffsetY}px`,
                          "--blur-radius": `${dataOption?.totalShadowBlurRadius}px`,
                          "--shadow-color": `${dataOption?.totalShadowColor}`,
                      }
                    : {}),
            },
            totalOption: {
                show: dataOption?.show && dataOption?.showTotal,
                useCustom: dataOption?.chooseTotalColor === "totalCustom",
                useOrderType: dataOption?.totalMapType === "byOrderTotal",
                colorWithValue: dataOption?.chooseTotalColor === "totalWithValue",
                orderOption: dataOption?.orderTotalColor,
                statusKey: dataOption?.totalStatusKey,
                mapOption: dataOption?.statusTotalMap,
                openAnimation: dataOption?.totalOpenAnimate === "totalAnimateOpen",
            },
            splitStyle: {
                width: dataOption?.splitWidth + "px",
            },
            splitOption: {
                text: dataOption?.splitText,
            },
            unitStyle: {
                fontSize: dataOption?.unitFontSize + "px",
                fontFamily: dataOption?.unitFontFamily,
                fontWeight: dataOption?.unitFontWeight,
                verticalAlign: dataOption?.unitVerticalAlign,
                ...(dataOption?.chooseUnitColor === "unitSingle"
                    ? {
                          ...(dataOption?.unitSingleColorType === "unitNormal"
                              ? {
                                    color: dataOption?.unitColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${dataOption?.unitGradientStart} 0%, ${dataOption?.unitGradientStart} 30%, ${dataOption?.unitGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
                ...(dataOption?.unitShadowShow === "unitShadowShow"
                    ? {
                          "--offset-x": `${dataOption?.unitShadowOffsetX}px`,
                          "--offset-y": `${dataOption?.unitShadowOffsetY}px`,
                          "--blur-radius": `${dataOption?.unitShadowBlurRadius}px`,
                          "--shadow-color": `${dataOption?.unitShadowColor}`,
                      }
                    : {}),
            },
            unitOption: {
                show: dataOption?.show && dataOption?.showUnit,
                useCustom: dataOption?.chooseUnitColor === "unitCustom",
                useOrderType: dataOption?.unitMapType === "byOrderUnit",
                colorWithValue: dataOption?.chooseUnitColor === "unitWithValue",
                orderOption: dataOption?.orderUnitColor,
                statusKey: dataOption?.unitStatusKey,
                mapOption: dataOption?.statusUnitMap,
                openAnimation: dataOption?.unitOpenAnimate === "unitAnimateOpen",
            },
            rowAlign: dataOption?.valueRowAlign,
        },
        percentOption: {
            containerStyle: {
                left: (dataOption?.percentLeft / 100) * swiperItemWidth + "px",
                top: (dataOption?.percentTop / 100) * swiperItemHeight + "px",
            },
            style: {
                fontSize: dataOption?.percentFontSize + "px",
                fontFamily: dataOption?.percentFontFamily,
                fontWeight: dataOption?.percentFontWeight,
                verticalAlign: dataOption?.percentVerticalAlign,
                ...(dataOption?.choosePercentColor === "percentSingle"
                    ? {
                          ...(dataOption?.percentSingleColorType === "percentNormal"
                              ? {
                                    color: dataOption?.percentColor,
                                }
                              : {
                                    backgroundImage: `linear-gradient(to bottom, ${dataOption?.percentGradientStart} 0%, ${dataOption?.percentGradientStart} 30%, ${dataOption?.percentGradientEnd} 100%)`,
                                    "-webkit-background-clip": "text",
                                    "-webkit-text-fill-color": "transparent",
                                }),
                      }
                    : {}),
                ...(dataOption?.percentShadowShow === "percentShadowShow"
                    ? {
                          "--offset-x": `${dataOption?.percentShadowOffsetX}px`,
                          "--offset-y": `${dataOption?.percentShadowOffsetY}px`,
                          "--blur-radius": `${dataOption?.percentShadowBlurRadius}px`,
                          "--shadow-color": `${dataOption?.percentShadowColor}`,
                      }
                    : {}),
            },
            show: dataOption?.show && dataOption?.showPercent,
            useCustom: dataOption?.choosePercentColor === "percentCustom",
            useOrderType: dataOption?.percentMapType === "byOrderPercent",
            colorWithValue: dataOption?.choosePercentColor === "percentWithValue",
            orderOption: dataOption?.orderPercentColor,
            statusKey: dataOption?.percentStatusKey,
            mapOption: dataOption?.statusPercentMap,
            openAnimation: dataOption?.percentOpenAnimate === "percentAnimateOpen",
            rowAlign: dataOption?.percentRowAlign,
        },
        tendencyOption: {
            upArrowOption: {
                className: dataOption?.upArrowIconInput,
                style: {
                    fontSize: dataOption?.upArrowIconSize + "px",
                    "-webkit-background-clip": "text",
                    "-webkit-text-fill-color": "transparent",
                    backgroundImage: `linear-gradient(to bottom ,${dataOption?.iconUpGradientStart}, ${dataOption?.iconUpGradientEnd})`,
                },
            },
            equalOption: {
                className: dataOption?.equalIconInput,
                style: {
                    fontSize: dataOption?.equalIconSize + "px",
                    "-webkit-background-clip": "text",
                    "-webkit-text-fill-color": "transparent",
                    backgroundImage: `linear-gradient(to bottom ,${dataOption?.iconEqualGradientStart}, ${dataOption?.iconEqualGradientEnd})`,
                },
            },
            downArrowOption: {
                className: dataOption?.downArrowIconInput,
                style: {
                    fontSize: dataOption?.downArrowIconSize + "px",
                    "-webkit-background-clip": "text",
                    "-webkit-text-fill-color": "transparent",
                    backgroundImage: `linear-gradient(to bottom ,${dataOption?.iconDownGradientStart}, ${dataOption?.iconDownGradientEnd})`,
                },
            },
            byData: dataOption?.show && dataOption?.showTendency && dataOption?.tendencyType === "data",
            byPercent: dataOption?.show && dataOption?.showTendency && dataOption?.tendencyType === "percent",
        },
        noDataConfig: {
            show: noDataConfig?.show,
            ...((noDataConfig?.noData ? noDataConfig?.noData : getNoDataConfig?.(noDataConfig)) ?? {}),
        },
        loadingDataConfig: {
            show: loadingDataConfig?.show,
            ...((loadingDataConfig?.loadingData ? loadingDataConfig?.loadingData : getLoadingConfig?.(loadingDataConfig)) ?? {}),
        },
        isActive: selectSetting?.show,
        selectOption: {
            borderStyle:
                selectSetting?.showBorder === "borderShow"
                    ? selectSetting?.borderStyle === "borderNormal"
                        ? {
                              borderRadius: selectSetting?.borderRadius + "px",
                              borderWidth: selectSetting?.width + "px",
                              borderStyle: selectSetting?.lineshape,
                              borderColor: selectSetting?.borderColor,
                          }
                        : {
                              borderRadius: selectSetting?.borderRadius + "px",
                              borderStyle: selectSetting?.lineshape,
                              borderWidth: selectSetting?.width + "px",
                              borderImage: `linear-gradient(${selectSetting?.gradientDirection} ,${selectSetting?.borderGradientStart}, ${selectSetting?.borderGradientEnd})`,
                          }
                    : {},
            backgroundStyle: {
                ...(selectSetting?.showBackground === "bgShow"
                    ? {
                          ...(selectSetting?.chooseBgColor === "bgNormal"
                              ? {
                                    backgroundColor: selectSetting?.bgColor,
                                }
                              : {
                                    ...(selectSetting?.chooseBgColor === "bgGradient"
                                        ? {
                                              backgroundImage: `linear-gradient(to bottom, ${selectSetting?.bgGradientStart}, ${selectSetting?.bgGradientEnd})`,
                                          }
                                        : {
                                              backgroundImage: `url(${getPicUrl(selectSetting?.bgImageSource === "upload" ? selectSetting?.imageUrl : selectSetting?.onlineUrl)})`,
                                          }),
                                }),
                      }
                    : {}),
            },
            backgroundImgStyle:
                selectSetting?.chooseBgColor === "bgImg"
                    ? {
                          backgroundRepeat: "no-repeat",
                          backgroundSize: selectSetting?.fit,
                      }
                    : {},
            diffPicOption: {
                useDiffPic: selectSetting?.bgImageType === "diffPic",
                useOrderType: selectSetting?.bgMapType === "byOrder",
                orderOption: selectSetting?.orderPicSrc,
                picStatusKey: selectSetting?.picStatusKey,
                mapOption: selectSetting?.statusPicMap,
            },
            open: selectSetting?.show,
        },
        hoverOption: {
            open: selectSetting?.openHover === "open",
            style: {
                cursor: "pointer",
            },
        },
    };
}
