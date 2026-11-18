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
    let { layer, common, defaultStyle, selectedEffect, specialAreaHighlight, others, developer } = reduceConfig(config.configuration);
    let { layerUsageID, beginLevel, endLevel, textScale, zoom, filterString, dataWay } = common;
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    let {
        styleType,
        conditionType,
        conditionField,
        customColorEnabled,
        beginColorStr,
        endColorStr,
        outline,
        outlineWidth,
        stroke,
        textLabelShowEnabled,
        textColor,
        textSize,
        textBorderEnable,
        textBorderColor,
        textBorderWidth,
        textBackgorundEnabel,
        textBackgorundColor,
        extrudedHeight,
        isFill,
        gridFillStyle,
        conditionColor1,
        conditionColor2,
        conditionColor3,
        conditionColor4,
        conditionColor5,
        separationField,
        textField
    } = defaultStyle;
    let {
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
        isFill: selIsFill,
        weak,
        weakRatio,
        weakOutLine,
        selectedEnable
    } = selectedEffect;
    if (!selectedEnable) {
        weak = false;
        weakOutLine = false;
    }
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
    let zoomSetting: any = {};
    if (developer.code && developer.code.zoomSetting) {
        zoomSetting = developer.code.zoomSetting;
    }
    const appearanceSetting = developer.code.appearanceSetting || {};
    let newConfig: any = {
        layer,
        dataWay,
        commonSetting: {
            zoom,
            pitch: -90,
            ...zoomSetting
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
            outlineHeight: extrudedHeight,
            stroke: hexToRgbA(stroke),
            extrudedHeight: extrudedHeight,
            height: 0,
            ...appearanceSetting
        },
        heightDynamicSetting: {
            minHeight: 0,
            maxHeight: 0,
            duration: 0
        },
        eventSetting: {
            heightDynamicEffect: isBoolean(float) ? float : float === "1",
            mouseClickEnabled: true,
            activeColorChange: selectedEnable, // 点击后是否改变颜色
            activeLabelChange: selectedEnable, // 点击后是否改变文字
            activeColorString: selIsFill !== "0" ? hexToRgbA(color) : "rgba(0,0,0,0.001)",
            activeOutlineColorString: hexToRgbA(borderColor),
            showLabel: isBoolean(selTextShow) ? selTextShow : selTextShow === "1",
            font: selTextSize, // 文字字体大小等
            labelColorString: hexToRgbA(selTextColor), // 文字颜色
            labelScale: textScale, // 文字缩放比
            stroke: selTextBorderEnable, // 是否显示描边
            strokeWidth: selTextBorderWidth, // 描边线宽
            strokeColorString: hexToRgbA(selTextBorderColor), // 描边颜色
            weakDynamicEffect: weak === "1", //点击后，未选中的元素是否弱化
            weakRatio: weakRatio, //弱化比例，0~1之间
            weakOutLine: weakOutLine === "1"
        },
        labelSetting: {
            //默认字体样式
            showLabel: isBoolean(textLabelShowEnabled) ? textLabelShowEnabled : textLabelShowEnabled === "1", // 是否显示文字
            labelFieldName: textField || layerUsage?.labelFieldName,
            font: textSize, // 文字字体大小等
            labelColorString: hexToRgbA(textColor), // 文字颜色
            labelScale: textScale, // 文字缩放比
            stroke: textBorderEnable, // 是否显示描边
            strokeWidth: textBorderWidth, // 描边线宽
            strokeColorString: hexToRgbA(textBorderColor) // 描边颜色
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
        conditionStyleSetting: {
            styleType,
            conditionType,
            conditionField
        },
        specialArea: enable,
        keyFieldName: layerUsage?.keyFieldName,
        useSeparation: false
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
    if (gridFillStyle === "pentachromatic-separation") {
        const separationColor: { [index: number]: string } = {
            0: hexToRgbA(conditionColor1),
            1: hexToRgbA(conditionColor2),
            2: hexToRgbA(conditionColor3),
            3: hexToRgbA(conditionColor4),
            4: hexToRgbA(conditionColor5)
        };
        newConfig = {
            ...newConfig,
            separationColor,
            separationField,
            useSeparation: true
        };
    }

    //兼容旧版配置（未删除customColorEnabled配置）
    if (customColorEnabled !== false) {
        newConfig = {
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
            if (gridFillStyle === "pentachromatic-separation") {
                newConfig.separationColor = {
                    0: "rgba(0,0,0,0.001)",
                    1: "rgba(0,0,0,0.001)",
                    2: "rgba(0,0,0,0.001)",
                    3: "rgba(0,0,0,0.001)",
                    4: "rgba(0,0,0,0.001)"
                };
            }
        }
    }
    if (developer) {
        newConfig.interactive = cloneDeep(developer);
    }
    // 兼容旧版没有others配置的情况
    if (others) {
        newConfig.others = cloneDeep(others);
        newConfig.clickZoomPot = {
            isClickCenter: others.isClickCenter,
            autoZoom: others.autoZoom,
            autoZoomLevel: others.autoZoomLevel
        };
    } else {
        newConfig.clickZoomPot = {};
    }
    return newConfig;
}
