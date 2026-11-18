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
    const { layer, commonSettings, style, other, developer } = reduceConfig(config.configuration);
    const { lineWidth, headColor, trailColor, lineStyleType, styleKey, conditionStyles } = style;
    let styleMapping: { default: object; [key: string]: object } = { default: {} };
    styleMapping.default = {
        lineWidth: lineWidth,
        headColor: hexToRgbA(headColor),
        trailColor: hexToRgbA(trailColor)
    };
    if (lineStyleType === "condition" && conditionStyles.length && conditionStyles[0].list?.length) {
        const list = conditionStyles[0].list;
        list.forEach((item: { value: any; headConditionColor: any; trailConditionColor: any }) => {
            styleMapping[item.value] = {
                lineWidth: lineWidth,
                headColor: hexToRgbA(item.headConditionColor),
                trailColor: hexToRgbA(item.trailConditionColor)
            };
        });
    }
    const { interval, duration } = commonSettings;
    commonSettings.interval = 1 / interval;
    commonSettings.duration = duration * 1000;
    return { layer, commonSettings, styleMapping, other, developer, styleKey };
}
