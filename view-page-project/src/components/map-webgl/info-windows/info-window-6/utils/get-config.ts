import { loadFontFamily } from "@/common/utils/function";
import { find } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            if (item.name.includes("ontFamily")) {
                let fontFamily = find(item.selected || item.options, ["value", item.value]);
                loadFontFamily(fontFamily);
                result[`${item.name}-font`] = fontFamily;
            }
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }): any {
    if (!config || !config.configuration) return {};
    const { infoExterior, infoTheme, infoClose, infoContent, infoButton } = reduceConfig(config.configuration);
    return {
        exteriorConf: {
            enable: infoExterior?.enable,
            style: {
                width: `${infoExterior?.width}px`,
                height: `${infoExterior?.height}px`,
                color: infoTheme?.themeColor
            }
        },
        borderConf: {
            themeColor: infoTheme?.themeColor,
            maskFillColor: infoTheme?.maskFillColor,
            borderColor: infoTheme?.borderColor,
            borderStrokeColor: infoTheme?.borderStrokeColor,
            borderFillColor: infoTheme?.borderFillColor
        },
        closeConf: {
            show: infoClose?.show,
            style: { top: `${infoClose?.top}px`, right: `${infoClose?.right}px`, "--icon-fontSize": `${infoClose?.fontSize}px` }
        },
        contentConf: {
            show: infoContent?.show,
            count: infoContent?.count,
            contentStyle: {
                marginBottom: infoContent?.marginBottom + "px"
            },
            propertyStyle: {
                display: infoContent?.propertyShow ? "inline-block" : "none",
                fontFamily: infoContent?.fieldFontFamily,
                font: infoContent?.["fieldFontFamily-font"],
                fontWeight: infoContent?.propertyFontWeight,
                color: infoContent?.propertyColor,
                fontSize: `${infoContent?.propertyFontSize}px`
            },
            valueStyle: {
                fontFamily: infoContent?.valueFontFamily,
                font: infoContent?.["valueFontFamily-font"],
                fontWeight: infoContent?.valueFontWeight,
                color: infoContent?.valueColor,
                fontSize: `${infoContent?.valueFontSize}px`
            }
        },
        buttonConf: {
            show: infoButton?.show,
            count: infoButton?.count,
            buttonStyle: {
                width: `${infoButton?.width}px`,
                height: `${infoButton?.height}px`,
                fontFamily: infoButton?.fontFamily,
                font: infoButton?.["fontFamily-font"],
                fontWeight: infoButton?.fontWeight,
                color: infoButton?.color,
                fontSize: `${infoButton?.fontSize}px`,
                backgroundColor: infoButton?.bgColor,
                ...(infoButton?.border ? { border: `${infoButton?.borderWidth}px ${infoButton?.borderType} ${infoButton?.borderColor}` } : {})
            }
        }
    };
}
