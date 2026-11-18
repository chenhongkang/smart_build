export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, commonSettings, developer } = reduceConfig(config.configuration);
    const { opacity, maxZoom, minZoom, zIndex, blend } = commonSettings;
    return { layer, minZoom, maxZoom, commonSettings: { opacity, zIndex, blend }, developer };
}
