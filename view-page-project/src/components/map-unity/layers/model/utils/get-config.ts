export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, modelStyle, developer } = reduceConfig(config.configuration);
    let { modelLayerName } = layer;
    let { zoom, beginLevel, endLevel, height } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    let newConfig: any = {
        layer,
        modelLayerName,
        common,
        modelStyle: { default: { modelType: modelStyle.modelType, scale: modelStyle.scale } },
        modelOption: { beginLevel, endLevel, height },
        developer
    };
    return newConfig;
}
