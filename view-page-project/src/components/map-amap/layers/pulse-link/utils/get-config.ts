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
    const { layer, commonSettings, style, pulseSetting, other, developer } = reduceConfig(config.configuration);
    const { startWidth, endWidth, heightKey, lineStyleType, customScheme, styleKey, conditionStyles } = style;
    let styleMapping: { default: object; [key: string]: object } = { default: {} };
    const lineColors: string[] = [];
    if (customScheme.length) {
        customScheme.forEach((item: any) => {
            if (item.lineColor) {
                lineColors.push(hexToRgbA(item.lineColor));
            }
        });
    }
    styleMapping.default = {
        startWidth: startWidth,
        endWidth: endWidth,
        lineColors: lineColors
    };
    if (lineStyleType === "condition" && conditionStyles.length && conditionStyles[0].list?.length) {
        const list = conditionStyles[0].list;
        list.forEach((item: { value: any; conditionCustomScheme: any }) => {
            const conditionLineColors: string[] = [];
            if (item.conditionCustomScheme.length) {
                item.conditionCustomScheme.forEach((ele: any) => {
                    if (ele.lineColor) {
                        conditionLineColors.push(hexToRgbA(ele.lineColor));
                    }
                });
            }
            styleMapping[item.value] = {
                startWidth: startWidth,
                endWidth: endWidth,
                lineColors: conditionLineColors
            };
        });
    }
    return { layer, commonSettings, styleMapping, pulseSetting, other, developer, styleKey, heightKey };
}
