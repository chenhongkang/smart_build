export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, developer } = reduceConfig(config.configuration);
    let { serverUrl, wsOpt, showManual } = developer.code;

    return {
        layer: layer,
        serverUrl: serverUrl,
        wsOpt: wsOpt,
        showManual: showManual
    };
}
