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
    const { symbolUrl, scale, pointAnchor, imageEnabled } = pointStyle;

    const { zoom, isClickZoom, focusZoomLevel, allowCollision } = other;
    const { textEnabled, textField, fontDirection, offsetX, offsetY, textColor, fontSize, strokeColor, strokeWidth, borderColor, borderWidth, fold, textBgEnabled, bgColor } = textStyle;
    const labelPointParams: any = {};
    if (symbolUrl && imageEnabled) {
        labelPointParams.markStyle = { symbolUrl: getPicUrl(symbolUrl), scale, anchor: pointAnchor };
    }
    if (textEnabled && textField) {
        labelPointParams.textStyle = {
            labelFieldName: textField,
            direction: fontDirection,
            offset: [offsetX, offsetY],
            style: {
                fillColor: textColor,
                fontSize,
                fold: fold === "yes"
            }
        };
        if (strokeWidth > 0) {
            labelPointParams.textStyle.style.strokeColor = strokeColor;
            labelPointParams.textStyle.style.strokeWidth = strokeWidth;
        }
        if (borderWidth > 0) {
            labelPointParams.textStyle.style.borderColor = borderColor;
            labelPointParams.textStyle.style.borderWidth = borderWidth;
        }
        if (textBgEnabled === "show") {
            labelPointParams.textStyle.style.backgroundColor = bgColor;
        }
    }

    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            allowCollision: allowCollision === "open"
        },
        labelPointParams,
        other: {
            keyIdFiled: developer.code.keyIdFiled || "id",
            isClickZoom,
            focusZoomLevel
        }
    };
}
