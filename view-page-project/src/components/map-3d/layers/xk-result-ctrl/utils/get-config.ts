import { dealFontFamily, getPicUrl } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            dealFontFamily(item);
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, panelSetting, developer, rasterPointStyle, modelPointStyle, panoramaPointStyle, windowSetting } = reduceConfig(config.configuration);
    const { bottomY, leftX } = panelSetting;
    const { offsetY, offsetX } = windowSetting;
    return {
        layer,
        panelStyle: {
            left: leftX + "px",
            bottom: bottomY + "px"
        },
        modelPointStyle: {
            offsetY,
            offsetX,
            ...modelPointStyle
        },
        panoramaPointStyle: {
            offsetY,
            offsetX,
            ...panoramaPointStyle
        },
        rasterPointStyle: {
            offsetY,
            offsetX,
            ...rasterPointStyle
        },
        developer: developer.code
    };
}
