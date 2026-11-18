import { hexToRgbA } from "@/common/utils/function";
import { filter, cloneDeep, isBoolean } from "lodash-es";

let layerUsageInfo: any = null;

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

function getRegionType(usageID: number): any {
    switch (usageID) {
        case 5610:
            return 2;
        case 5611:
            return 3;
        case 5612:
            return 4;
        default:
            return undefined;
    }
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
    let { layer, common, defaultStyle, selectedEffect, specialAreaHighlight, other, developer } = reduceConfig(config.configuration);
    const code = developer?.code;
    let { layerUsageID, beginLevel, endLevel, textScale, zoom, filterString, zoomParamsType, zoomLevel, zoomPitch, dataWay } = common;
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    let regionType = getRegionType(layerUsage?.usageID);
    let {
        customColorEnabled,
        beginColorStr,
        endColorStr,
        outline,
        outlineWidth,
        stroke,
        gridHeight,
        textLabelShowEnabled,
        textColor,
        textSize,
        textBorderEnable,
        textBorderColor,
        textBorderWidth,
        textBackgorundEnabel,
        textBackgorundColor,
        isFill,
        fillType,
        conditionColor1,
        conditionColor2,
        conditionColor3,
        conditionColor4,
        conditionColor5
    } = defaultStyle;
    let {
        enableHighlight,
        color,
        borderColor,
        textLabelShowEnabled: selTextShow,
        textColor: selTextColor,
        textSize: selTextSize,
        textBorderEnable: selTextBorderEnable,
        textBorderColor: selTextBorderColor,
        textBorderWidth: selTextBorderWidth,
        textBackgorundEnabel: selTextBGEnabel,
        textBackgorundColor: selBGColor,
        float,
        floatHeight,
        floatDuration,
        isFill: selIsFill
    } = selectedEffect;
    let {
        enable,
        color: spColor,
        textLabelShowEnabled: spTextShow,
        textColor: spTextColor,
        textSize: spTextSize,
        textBorderEnable: spTextBorderEnable,
        textBorderColor: spTextBorderColor,
        textBorderWidth: spTextBorderWidth,
        textBackgorundEnabel: spTextBGEnabel,
        textBackgorundColor: spBGColor,
        isFill: spIsFill
    } = specialAreaHighlight;
    let newConfig: any = {
        layer,
        dataWay,
        commonSetting: {
            zoom,
            pitch: -85,
            clear: true // 游戏引擎新增参数
        },
        visiblitySetting: {
            visible: true, // pass
            beginLevel,
            endLevel
        },
        idbSetting: {
            usageID: layerUsage?.usageID || null,
            filterKey: "", // 过滤用子id的键名路径
            filterValues: [],
            enabled: false,
            filterString
        },
        appearanceSetting: {
            outline: outline,
            outlineWidth: outlineWidth || 2,
            outlineHeight: 220,
            stroke: hexToRgbA(stroke),
            extrudedHeight: 220,
            height: gridHeight,

            type: fillType === 3 ? 0 : fillType, // 游戏引擎新增参数,网格样式,0, 1, 2, 3,如果是4，则强制改为0
            outlineIntensity: undefined // 游戏引擎新增参数,边线亮度
        },
        heightDynamicSetting: {
            minHeight: 0,
            maxHeight: 0,
            duration: 0
        },
        eventSetting: {
            heightDynamicEffect: isBoolean(float) ? float : float === "1",
            mouseClickEnabled: true,
            activeColorChange: true,
            activeColorString: selIsFill !== "0" ? hexToRgbA(color) : "rgba(0,0,0,0.001)",
            activeOutlineColorString: hexToRgbA(borderColor),

            enableHighlight,
            showLabel: isBoolean(selTextShow) ? selTextShow : selTextShow === "1",
            font: selTextSize, // 文字字体大小等
            labelColorString: hexToRgbA(selTextColor), // 文字颜色
            labelScale: textScale, // 文字缩放比
            stroke: selTextBorderEnable, // 是否显示描边
            strokeWidth: selTextBorderWidth, // 描边线宽
            strokeColorString: hexToRgbA(selTextBorderColor), // 描边颜色

            mouseHoverEnabled: false // 游戏引擎新增参数，是否启用鼠标移入激活
            // activeOutlineColorChange: true // 游戏引擎新增参数，点击线是否变色，默认随activeColorChange
        },
        labelSetting: {
            //默认字体样式
            showLabel: isBoolean(textLabelShowEnabled) ? textLabelShowEnabled : textLabelShowEnabled === "1", // 是否显示文字
            labelFieldName: layerUsage?.labelFieldName ? layerUsage?.labelFieldName : code?.labelFieldName,
            font: textSize, // 文字字体大小等
            labelColorString: hexToRgbA(textColor), // 文字颜色
            labelScale: textScale, // 文字缩放比
            stroke: textBorderEnable, // 是否显示描边
            strokeWidth: textBorderWidth, // 描边线宽
            strokeColorString: hexToRgbA(textBorderColor), // 描边颜色

            imageUrl: undefined // 游戏引擎新增参数，注记背景图片
        },
        selectedSetting: {
            showLabel: isBoolean(spTextShow) ? spTextShow : spTextShow === "1",
            colorString: spIsFill !== "0" ? hexToRgbA(spColor) : "rgba(0,0,0,0.001)",
            font: spTextSize, // 文字字体大小等
            labelColorString: hexToRgbA(spTextColor), // 文字颜色
            labelScale: textScale, // 文字缩放比
            stroke: spTextBorderEnable, // 是否显示描边
            strokeWidth: spTextBorderWidth, // 描边线宽
            strokeColorString: hexToRgbA(spTextBorderColor) // 描边颜色
        },
        specialArea: enable,
        keyFieldName: layerUsage?.keyFieldName ? layerUsage?.keyFieldName : code?.keyFieldName
    };
    selTextBGEnabel && (newConfig.eventSetting.labelBackgroundColorString = hexToRgbA(selBGColor));
    textBackgorundEnabel && (newConfig.labelSetting.labelBackgroundColorString = hexToRgbA(textBackgorundColor));
    spTextBGEnabel && (newConfig.selectedSetting.labelBackgroundColorString = hexToRgbA(spBGColor));
    if (float) {
        newConfig.heightDynamicSetting = {
            minHeight: 0,
            maxHeight: floatHeight,
            duration: floatDuration
        };
    }

    //兼容旧版配置（未删除customColorEnabled配置）
    if (customColorEnabled !== false) {
        newConfig = {
            regionType,
            ...newConfig,
            colorSetting: {
                type: "interval"
            },
            intervalColorSetting: {
                beginColorStr: hexToRgbA(beginColorStr),
                endColorStr: hexToRgbA(endColorStr)
            }
        };
        if (isFill === "0") {
            //无填充则传入透明度为0
            newConfig.intervalColorSetting = {
                beginColorStr: "rgba(0,0,0,0.001)",
                endColorStr: "rgba(0,0,0,0.001)"
            };
        }
    }
    if (other) {
        newConfig.interactive = cloneDeep(other);
    }
    if (code && code.zoomSettings) {
        const { pitch, level } = code.zoomSettings;
        newConfig.commonSetting.pitch = pitch ?? -85;
        newConfig.commonSetting.level = level ?? 0;
    }
    if (zoomParamsType === "manual") {
        if (zoomLevel < beginLevel) {
            newConfig.commonSetting.zoomLevel = beginLevel;
        } else if (zoomLevel > endLevel) {
            newConfig.commonSetting.zoomLevel = endLevel;
        } else {
            newConfig.commonSetting.zoomLevel = zoomLevel ?? 12;
        }
        newConfig.commonSetting.pitch = zoomPitch ?? -85;
    }
    if (code && code.labelSetting) {
        newConfig.labelSetting = {
            ...newConfig.labelSetting,
            ...code.labelSetting
        };
        const { textBackground, borderShow } = code.labelSetting;
        newConfig.labelSetting.textBackground = textBackground ?? true;
        newConfig.labelSetting.borderShow = borderShow ?? true;
    }
    newConfig.developer = code;
    newConfig.conditionColorSettings = {
        fillType,
        conditionColor1,
        conditionColor2,
        conditionColor3,
        conditionColor4,
        conditionColor5
    };
    return newConfig;
}
