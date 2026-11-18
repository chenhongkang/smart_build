import { getPicUrl, hexToRgbA } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, textStyle, developer, other } = reduceConfig(config.configuration);
    const { zoom } = other;
    const common = {
        zoom
    };
    const customScheme: any = {};
    const styleList = textStyle.styleList;
    if (styleList.length > 0) {
        const styles = styleList[0].list;
        styles.forEach((item: any) => {
            const { playTag, symbolUrl, scale, fillColor, outlineColor, outlineWidth, pointSize } = item;
            if (item.styleType === "color") {
                customScheme[playTag] = {
                    color: hexToRgbA(fillColor),
                    size: pointSize,
                    outline: {
                        color: hexToRgbA(outlineColor),
                        width: outlineWidth || 0.1
                    }
                };
            } else {
                customScheme[playTag] = {
                    symbolUrl: getPicUrl(symbolUrl),
                    scale: scale
                };
            }
        });
    }

    return { layer, common, customScheme, developer };
}
