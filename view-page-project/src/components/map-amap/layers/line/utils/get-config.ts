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
    const { layer, general, normalStyle, selectedStyle, other } = reduceConfig(config.configuration);
    const { zoom, minZoom, maxZoom } = general;
    const {
        strokeStyle, // 填充类型
        showArrow
    } = normalStyle;

    return {
        layer: {
            name: layer.name
        },
        zoom,
        minZoom,
        maxZoom,
        showDir: showArrow === "true" ? true : false,
        strokeStyle,
        styleMapping: getStyles(normalStyle, selectedStyle),
        dataSettings: {
            styleKey: normalStyle.conditionField
        }
    };
}

function getStyles(normalStyle: any, selectedStyle: any) {
    const defaultStyle = {
        width: normalStyle.width,
        color: hexToRgbA(normalStyle.lineColor),
        activeColor: hexToRgbA(selectedStyle.selectedLineColor || normalStyle.lineColor)
    };
    if (normalStyle.lineStyleType === "condition") {
        let styleMapping: { default: object; [key: string]: object } = { default: {} };
        styleMapping["default"] = defaultStyle;
        const styleList = normalStyle.conditionStyles[0];
        if (styleList && styleList.list) {
            styleList.list.forEach((item: { value: any; lineConditionColor: any; lineConditionSelectColor: any }) => {
                styleMapping[item.value] = {
                    width: normalStyle.width,
                    color: hexToRgbA(item.lineConditionColor),
                    activeColor: hexToRgbA(item.lineConditionSelectColor)
                };
            });
        }
        return styleMapping;
    } else {
        return {
            default: defaultStyle
        };
    }
}
