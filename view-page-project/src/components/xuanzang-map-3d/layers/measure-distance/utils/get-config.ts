export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result: any, item: any) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const values = reduceConfig(config.configuration);
    return {
        layer: values.layer || {},
        enabled: values.functionSetting?.enabled !== false,
        keepResult: values.functionSetting?.keepResult !== false,
        maxHistory: values.functionSetting?.maxHistory,
        maxPoints: values.functionSetting?.maxPoints,
        pointStyle: values.pointStyle || {},
        lineStyle: values.lineStyle || {},
        labelContent: values.labelContent || {},
        labelTextStyle: values.labelTextStyle || {},
        labelBoxStyle: values.labelBoxStyle || {}
    };
}
