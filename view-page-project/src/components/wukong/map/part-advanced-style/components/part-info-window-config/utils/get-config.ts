import { loadFontFamily } from "@/common/utils/function";
import { find, get } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            if (item.name === "fontFamily") {
                let fontFamily = find(item.options, ["value", item.value]);
                loadFontFamily(fontFamily);
            }
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { leftPanel: any[]; rightPanel: any[] }): any {
    if (!config) return {};
    const { enableLabel, themeColorLabel, titleFontLabel, propertyFontSizeColorLabel, rowCountLabel } = reduceConfig(config.leftPanel);
    const { widthAndHeightLabel, bgColorLabel, titleFontSizeColorLabel, valueFontSizeColorLabel } = reduceConfig(config.rightPanel);
    return {
        exteriorConf: {
            enable: enableLabel?.enable === "true",
            style: {
                width: `${widthAndHeightLabel?.width}px`,
                height: `${widthAndHeightLabel?.height}px`,
                color: themeColorLabel?.themeColor,
                backgroundColor: bgColorLabel?.bgColor
            }
        },
        titleConf: {
            fontStyle: {
                fontFamily: titleFontLabel?.fontFamily,
                fontWeight: titleFontLabel?.fontWeight,
                color: titleFontSizeColorLabel?.color,
                fontSize: `${titleFontSizeColorLabel?.fontSize}px`
            }
        },
        contentConf: {
            // show: infoContent?.show,
            // count: infoContent?.count,
            propertyStyle: {
                color: propertyFontSizeColorLabel?.color,
                fontSize: `${propertyFontSizeColorLabel?.fontSize}px`
            },
            valueStyle: {
                color: valueFontSizeColorLabel?.color,
                fontSize: `${valueFontSizeColorLabel?.fontSize}px`,
                rowLimit: rowCountLabel?.rowLimit === "true",
                rowCount: rowCountLabel?.rowCount
            }
        }
    };
}

export function setConfigs(config: any[], style: any) {
    if (!Array.isArray(config)) {
        return config;
    }
    config.forEach(item => {
        item.value?.forEach((it: any) => {
            if (it.valuePath) {
                let value = get(style, it.valuePath);
                if (typeof value == "boolean") value = String(value);
                if (typeof value == "string" && value.indexOf("px") > -1) value = parseInt(value);
                it.value = value;
            }
        });
    });
    return config;
}
