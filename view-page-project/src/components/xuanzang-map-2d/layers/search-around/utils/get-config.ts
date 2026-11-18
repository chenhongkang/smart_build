export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, developer, base, btnStyle } = reduceConfig(config.configuration);
    const awaken = base?.awaken;
    const enableLeftClick = base?.enableLeftClick === true || base?.enableLeftClick === "open";
    let newConfig: any = {
        layer,
        awaken,
        enableLeftClick,
        btnStyle,
        developer
    };
    return newConfig;
}
