import { getConfigs, reduceConfig } from "./get-config";

type Point = [number, number];

function isPoint(value: any): value is Point {
    // 接口使用当前地图坐标系，投影坐标不受经纬度范围限制。
    return Array.isArray(value) && value.length >= 2 && Number.isFinite(value[0]) && Number.isFinite(value[1]);
}

export function getMigrationLineV26Options(config: any, cardData: any[]) {
    const raw = reduceConfig(config?.configuration || []) || {};
    const optionStyle = raw.optionStyle || {};
    const effectStyle = raw.effectStyle || {};
    const options = getConfigs(config);
    const defaultStyle = options.itemStyle?.normal || {};
    const conditionField = options.conditionField;
    const conditionStyles = options.conditionStyles || [];
    const lines = (Array.isArray(cardData) ? cardData : [])
        .filter(item => isPoint(item?.startPoint) && isPoint(item?.endPoint))
        .map((item, index) => {
            const value = conditionField ? item[conditionField] : undefined;
            const matched = conditionStyles.find((style: any) => style.value != null && String(style.value) === String(value));
            const style = matched || defaultStyle;
            const labelValue = options.textField ? item[options.textField] : undefined;
            return {
                id: `${item.id ?? index}:${index}`,
                startPoint: item.startPoint as Point,
                endPoint: item.endPoint as Point,
                attributes: { ...item },
                label: labelValue == null ? "" : String(labelValue),
                style: {
                    color: style.borderColor || defaultStyle.borderColor,
                    width: style.borderWidth ?? defaultStyle.borderWidth,
                    type: style.lineStyle?.type || defaultStyle.lineStyle?.type,
                    shadowColor: style.lineStyle?.shadowColor || defaultStyle.lineStyle?.shadowColor,
                    shadowBlur: style.lineStyle?.shadowBlur ?? defaultStyle.lineStyle?.shadowBlur
                }
            };
        });
    return {
        lines,
        smooth: !!optionStyle.smooth,
        zoom: !!effectStyle.zoom,
        backgroundColor: optionStyle.backgroundShow ? options.commonStyle?.backgroundColor : undefined,
        lineStyle: {
            color: defaultStyle.borderColor,
            width: defaultStyle.borderWidth,
            type: defaultStyle.lineStyle?.type,
            shadowColor: defaultStyle.lineStyle?.shadowColor,
            shadowBlur: defaultStyle.lineStyle?.shadowBlur
        },
        effect: {
            show: !!effectStyle.show,
            size: effectStyle.scaleSize,
            period: effectStyle.period,
            color: options.effect?.color,
            shadowColor: options.effect?.shadowColor,
            shadowBlur: options.effect?.shadowBlur
        },
        symbols: {
            size: optionStyle.symbolSize,
            color: defaultStyle.color,
            startType: optionStyle.startType,
            endType: optionStyle.endType
        },
        label: {
            show: optionStyle.textLabelShowEnabled === "1",
            position: optionStyle.labelPosiiton,
            fontSize: optionStyle.fontSize,
            color: optionStyle.fontColor
        }
    };
}
