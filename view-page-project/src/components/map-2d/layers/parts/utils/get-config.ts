export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, developer } = reduceConfig(config.configuration);
    return { layer, developer };
}

export function updateConfigItem(config: any, paths: any, index: any, value: any) {
    if (index >= paths.length - 1) {
        if (Object.prototype.toString.call(config) == "[object Object]") {
            config[paths[index]] = value;
            return;
        } else if (Object.prototype.toString.call(config) == "[object String]") {
            config = value;
            return;
        }
    }
    config.forEach((item: any) => {
        if (item.name == paths[index]) {
            updateConfigItem(item.value, paths, ++index, value);
        }
    });
}

export function updateConfigData(config: Array<any>, pathStr: any, value: any) {
    if (!Array.isArray(config) || !pathStr) return config;

    const paths = pathStr.split(".");
    updateConfigItem(config, paths, 0, value);
}
