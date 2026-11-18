import { getPicUrl } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, pointStyle, textStyle, other, developer } = reduceConfig(config.configuration);
    const { styleType, symbolUrl, bgColor, borderColor, borderWidth, pointSizeW, pointSizeH, unit, altitude, animate, duration, pictureType } = pointStyle;
    const { zoom, textBeginLevel, textEndLevel } = other;
    const { textEnabled, textField, textColor, textfontSize, fontDirection, offsetX, offsetY, textBgEnabled, backgroundColor, textBorderColor, textBorderWidth } = textStyle;
    const otherTextStyle = developer.code.textStyle || {};
    const markStyle: any = {
        texture: "",
        size: [pointSizeW, pointSizeH],
        color: bgColor,
        altitude,
        borderWidth,
        borderColor,
        unit,
        animate: false,
        duration
    };
    if (styleType === "picture") {
        let pictureUrl = symbolUrl;
        if (pictureType !== "custom") {
            pictureUrl = `./static/images/${pictureType}.png`;
        }
        markStyle.texture = getPicUrl(pictureUrl);
        markStyle.animate = animate === "open";
    }
    let newTextStyle: any = null;
    if (textEnabled && textField) {
        newTextStyle = {
            labelFieldName: textField,
            direction: fontDirection,
            offset: [offsetX, offsetY],
            labelSetting: {
                fontSize: textfontSize,
                fillColor: textColor,
                ...otherTextStyle
            }
        };
        if (textBgEnabled === "show") {
            newTextStyle.labelSetting = {
                ...newTextStyle.labelSetting,
                backgroundColor,
                borderColor: textBorderColor,
                borderWidth: textBorderWidth
            };
        }
    }
    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            zooms: [textBeginLevel, textEndLevel]
        },
        markStyle,
        textStyle: newTextStyle
    };
}
