export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, common, modelFloatStyle, developer } = reduceConfig(config.configuration);
    let { clear, clickEnable } = common;
    common.clear = clear === "true" ? true : false;
    common.clickEnable = typeof clickEnable === "boolean" ? clickEnable : clickEnable === "click";
    return { layer, style, common, modelFloatStyle, developer };
}
