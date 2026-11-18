import { hexToRgbA255 } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, style, textStyle, other, developer } = reduceConfig(config.configuration);
    const { nameField, valueField, heightParams, unit, sideNumber, radius, topColor, sideTopColor, sideBottomColor, altitude, shininess, opacity, cullface } = style;
    const { textWidth, textHeight, fontColor, fontSize } = textStyle;
    const { minLevel, maxLevel, acceptLight, depthTest } = other;
    const baseStyle = {
        nameField,
        heightField: valueField,
        heightParams,
        unit,
        sideNumber,
        topColor,
        sideTopColor,
        sideBottomColor,
        radius,
        altitude
    };
    const fontStyle = {
        width: textWidth,
        height: textHeight,
        fontColor,
        fontSize
    };
    const advSettings = {
        shininess,
        opacity,
        acceptLight,
        cullface,
        depth: depthTest,
        style: { ...baseStyle },
        textStyle: { ...fontStyle }
    };
    const commonSettings = {
        minLevel,
        maxLevel
    };
    return { layer, advSettings, commonSettings, developer };
}
