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
    let { serverUrl, flyEnable, pathOpt, pointOpt, toolBottom, toolRight, searchRadius } = developer.code;
    if (typeof toolBottom !== "number") {
        toolBottom = 100;
    }
    if (typeof toolRight !== "number") {
        toolRight = 100;
    }
    if (typeof searchRadius !== "number") {
        searchRadius = 10000;
    }
    return { layer, serverUrl, flyEnable, pathOpt, pointOpt, toolBottom, toolRight, searchRadius };
}
