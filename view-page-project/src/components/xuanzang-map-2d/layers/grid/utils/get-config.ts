import { hexToRgbA, hexToRgbA255 } from "@/common/utils/function";
import { filter, isBoolean, isNil } from "lodash-es";

let layerUsageInfo: any = null;

interface ColorItem {
    name: string;
    fillColor: string;
}

function findLayerUsageInfo(config: Array<any>): any {
    if (!Array.isArray(config)) return;

    for (let item of config) {
        if (item.name === "layerUsageID") {
            layerUsageInfo = item.selected || item.options;
            break;
        } else {
            findLayerUsageInfo(item.value);
        }
    }
}

function getConditionStyles(sacleStyleTab: Array<any>) {
    const conditionStyles = sacleStyleTab?.map((g: any, index: number) => {
        const obj = g[`column${index + 1}`];
        const conditionStyle = {
            name: "range" + index,
            value: obj?.conditionValue,
            color: hexToRgbA(obj?.fillColor),
            fillColor: hexToRgbA(obj?.fillColor),
            euqal: obj?.conditionValue
        };
        return conditionStyle;
    });
    return conditionStyles;
}

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    if (layerUsageInfo && layerUsageInfo.length) {
        layerUsageInfo = layerUsageInfo.map((item: any) => {
            if (item.usageId && !item.usageID) item.usageID = item.usageId;
            return item;
        });
    }
    let { layer, common, defaultStyle, selectedEffect, specialAreaHighlight, other, animatedLinesOptions } = reduceConfig(config.configuration);
    let { layerUsageID, beginLevel, endLevel, zoom, zoomFactor, dataWay, zoomParamsType, zoomLevel, keyFieldName } = common;
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    let {
        customColorEnabled,
        gridFillStyle,
        beginColorStr,
        endColorStr,
        conditionColor1,
        conditionColor2,
        conditionColor3,
        conditionColor4,
        conditionColor5,
        separationField,
        outlineStyle,
        stroke,
        outlineWidth,
        textLabelShowEnabled,
        textColor,
        textHaloWidth,
        textHaloColor,
        textSize,
        isFill,
        textLevelShowEnabled,
        textBeginLevel,
        textEndLevel,
        labelFieldName,
        styleType,
        sacleStyleTab,
        conditionField
    } = defaultStyle;
    let {
        color: selColor,
        borderColor: selBorderColor,
        isFill: selIsFill,
        gridFillStyle: selGridFillStyle,
        outlineStyle: selOutlineStyle,
        outlineWidth: selOutlineWidth,
        isClickZoom,
        pointOffsetDistance,
        clickZoomLevelEnable,
        clickZoomLevel
    } = selectedEffect;
    let {
        enable: spEnable,
        gridFillStyle: spGridFillStyle,
        color: spColor,
        outlineStyle: spOutlineStyle,
        borderColor: spBorderColor,
        outlineWidth: spOutlineWidth,
        textLabelShowEnabled: spTextShow,
        textColor: spTextColor,
        textSize: spTextSize,
        textHaloWidth: spTextHaloWidth,
        textHaloColor: spTextHaloColor,
        isFill: spIsFill,
        selectedCondition
    } = specialAreaHighlight;

    textLabelShowEnabled = isBoolean(textLabelShowEnabled) ? textLabelShowEnabled : textLabelShowEnabled === "1";

    spTextShow = isBoolean(spTextShow) ? spTextShow : spTextShow === "1";

    const { filterString, geometryType, extendColor } = other?.config;
    const keyField = keyFieldName || layerUsage?.keyFieldName;
    const labelField = labelFieldName || layerUsage?.labelFieldName;
    let zoomValue: boolean | number = zoom;
    if (zoom && zoomParamsType === "auto") {
        if (zoomFactor && zoomFactor !== 1) {
            zoomValue = zoomFactor;
        }
    }
    let newConfig: any = {
        layer,
        keyFieldName: keyField,
        labelFieldName: labelField,
        commonSetting: {
            dataWay,
            zoom: zoomValue
        },
        visiblitySetting: {
            beginLevel,
            endLevel
        },
        idbSetting: {
            usageID: layerUsage?.usageID || null,
            filterKey: "", // 过滤用子id的键名路径
            filterValues: [],
            filterString,
            layerId: layerUsage.layerId
        },
        appearanceSetting: {
            outline: true,
            outlineWidth: 2,
            outlineHeight: 220,
            stroke: hexToRgbA(stroke)
        },
        style: {
            color: [100, 0, 38, 115],
            outline: {
                color: "#0000FF",
                width: outlineWidth,
                type: "simple-line",
                style: gridFillStyle
            },
            type: "simple-fill",
            style: gridFillStyle
        },
        // 高亮样式
        eventSetting: {},
        highlightStyle: {
            color: selIsFill !== "0" ? hexToRgbA255(selColor) : "rgba(0,0,0,0)",
            outline: {
                color: hexToRgbA255(selBorderColor),
                width: selOutlineWidth,
                type: "simple-line",
                style: selOutlineStyle
            },
            type: "simple-fill",
            style: selGridFillStyle
        },
        labelSetting: {
            //默认字体样式
            showLabel: textLabelShowEnabled, // 是否显示文字
            labelFieldName: layerUsage?.labelFieldName,
            font: textSize, // 文字字体大小等
            labelColorString: hexToRgbA(textColor), // 文字颜色
            labelZoomEnabled: textLevelShowEnabled,
            labelMinZoom: textBeginLevel,
            labelMaxZoom: textEndLevel
        },
        labelStyle: textLabelShowEnabled
            ? {
                  font: {
                      size: textSize
                  },
                  color: hexToRgbA255(textColor),
                  haloSize: textHaloWidth,
                  haloColor: hexToRgbA255(textHaloColor),
                  type: "text",
                  horizontalAlignment: "center",
                  angle: 0,
                  xoffset: 0,
                  yoffset: 0
              }
            : null,
        selectedSetting: {
            showLabel: spTextShow,
            colorString: spIsFill !== "0" ? spColor : "rgba(0,0,0,0)",
            font: spTextSize, // 文字字体大小等
            labelColorString: hexToRgbA(spTextColor) // 文字颜色
        },
        specialArea: spEnable,
        specialAreaStyle: spEnable
            ? {
                  color: hexToRgbA255(spIsFill !== "0" ? spColor : "rgba(0,0,0,0)"),
                  haloSize: spTextHaloWidth,
                  haloColor: hexToRgbA255(spTextHaloColor),
                  outline: {
                      color: hexToRgbA255(spBorderColor),
                      width: spOutlineWidth,
                      type: "simple-line",
                      style: spOutlineStyle
                  },
                  type: "simple-fill",
                  style: spGridFillStyle
              }
            : null,
        specialAreaLabelStyle: spTextShow
            ? {
                  font: {
                      size: spTextSize
                  },
                  color: hexToRgbA255(spTextColor),
                  haloSize: spTextHaloWidth,
                  haloColor: hexToRgbA255(spTextHaloColor),
                  type: "text"
              }
            : null,
        selectedCondition,
        clickConfig: {
            isClickZoom,
            pointOffsetDistance,
            clickZoomLevelEnable: clickZoomLevelEnable === "1" ? true : false,
            clickZoomLevel
        },
        other,
        styleType
    };

    if (styleType === "condition") {
        const condition = getConditionStyles(sacleStyleTab);
        newConfig.other = {
            ...(newConfig.other || {}),
            config: {
                ...(newConfig.other?.config || {}),
                condition,
                keyFiled: conditionField
            }
        };
    }

    if (customColorEnabled !== false && styleType === "default") {
        let cloneExtendColor: ColorItem[] = extendColor ? JSON.parse(JSON.stringify(extendColor)) : [];
        if (isFill == "0") {
            beginColorStr = "#00000000";
            endColorStr = "#00000000";
            conditionColor1 = "#00000000";
            conditionColor2 = "#00000000";
            conditionColor3 = "#00000000";
            conditionColor4 = "#00000000";
            conditionColor5 = "#00000000";
            if (cloneExtendColor && cloneExtendColor.length > 0) {
                cloneExtendColor.forEach((colorItem: ColorItem) => {
                    colorItem.fillColor = hexToRgbA("#00000000");
                });
            }
        }
        newConfig = {
            ...newConfig,
            colorSetting: {
                type: "interval"
            },
            intervalColorSetting: {
                beginColorStr: hexToRgbA(beginColorStr),
                endColorStr: hexToRgbA(endColorStr)
            },
            style: {
                color: hexToRgbA255(beginColorStr),
                outline: {
                    color: hexToRgbA255(stroke),
                    width: outlineWidth,
                    type: "simple-line",
                    style: outlineStyle
                },
                type: "simple-fill",
                style: gridFillStyle
            },
            customColor: [hexToRgbA255(beginColorStr), hexToRgbA255(endColorStr)]
        };

        if (gridFillStyle === "pentachromatic-separation" && styleType === "default") {
            const separationColor: { [index: number]: string } = {
                0: hexToRgbA(conditionColor1),
                1: hexToRgbA(conditionColor2),
                2: hexToRgbA(conditionColor3),
                3: hexToRgbA(conditionColor4),
                4: hexToRgbA(conditionColor5)
            };
            if (cloneExtendColor && cloneExtendColor.length > 0) {
                for (let i = 0; i < cloneExtendColor.length; i++) {
                    separationColor[i + 5] = cloneExtendColor[i].fillColor;
                }
            }
            newConfig = {
                ...newConfig,
                separationColor,
                separationField
            };
        }
    }

    if (zoomParamsType === "manual") {
        newConfig.option = {
            zoomLevel
        };
    }

    if (!isNil(geometryType)) {
        newConfig.option = {
            geometryType
        };
    }

    if (animatedLinesOptions.animatedLinesEnable) {
        newConfig.animatedLinesOptions = animatedLinesOptions;
    }

    return newConfig;
}
