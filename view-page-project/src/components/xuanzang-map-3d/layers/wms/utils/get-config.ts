export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.name === "layerUsageID") {
            if (item.selected) {
                result[item.name] = item.selected[0];
            } else {
                result[item.name] = item.value;
            }
        } else {
            result[item.name] = item.type ? item.value : reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common } = reduceConfig(config.configuration);
    return { layer, common };
}
