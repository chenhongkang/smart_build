export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: any) {
    if (!config) return {};
    let { pointConfig, polylineConfig, polygonConfig } = config;
    let result: any = {
        pointConfig: { configuration: reduceConfig(pointConfig.configuration) },
        polylineConfig: { configuration: reduceConfig(polylineConfig.configuration) },
        polygonConfig: { configuration: reduceConfig(polygonConfig.configuration) }
    };

    return result;
}

export function updateConfigItem(item: any, newItem: any) {
    item.value?.forEach((it: any) => {
        for (let tkey in newItem) {
            if (it.name === tkey) {
                it.value = newItem[tkey];
                break;
            }
        }
    });
}

export function updateConfigData(config: Array<any>, newConfig: any) {
    if (!Array.isArray(config)) return config;
    config.forEach(item => {
        for (let key in newConfig) {
            let newItem = newConfig[key];
            if (item.name == key) {
                updateConfigItem(item, newItem);
                break;
            }
        }
    });
}
