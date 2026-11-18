export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, layerTreeStyle, developer } = reduceConfig(config.configuration);
    const { offsetX, offsetY, width, height, partAdvancedStyle } = layerTreeStyle;
    const panelBaseConfig = {
        offsetX,
        offsetY,
        width,
        height
    };
    return { layer, panelBaseConfig, partAdvancedStyle, developer };
}
