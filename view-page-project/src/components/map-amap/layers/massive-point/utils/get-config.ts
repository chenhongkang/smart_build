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
    let { layer, pointStyle, other } = reduceConfig(config.configuration);
    const { conditionField, anchor } = pointStyle;
    const { zoom, clickEnabled } = other;
    return {
        layer,
        commonSettings: {
            zoom: zoom === "open"
        },
        dataSettings: {
            styleKey: conditionField
        },
        activeSettings: {
            anchor: anchor,
            clickEnabled: clickEnabled === "open"
        },
        styleMapping: getStyles(pointStyle)
    };
}

function getStyles(pointStyle: any) {
    const defaultStyle = {
        symbolUrl: pointStyle.symbolUrl ? getPicUrl(pointStyle.symbolUrl) : "",
        scale: pointStyle.scale
    };
    if (pointStyle.styleType === "condition") {
        let styleMapping: { default: object; [key: string]: object } = { default: {} };
        styleMapping["default"] = defaultStyle;
        const styleList = pointStyle.styleList[0];
        if (styleList && styleList.list) {
            styleList.list.forEach((item: { value: any; symbolUrl: string; scale: any }) => {
                styleMapping[item.value] = {
                    symbolUrl: item.symbolUrl ? getPicUrl(item.symbolUrl) : "",
                    scale: item.scale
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
