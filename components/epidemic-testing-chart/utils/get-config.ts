function reduceConfig(config: Array<any>): any {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config?.configuration) return {};
    const { screen, chartTheme } = reduceConfig(config.configuration);
    return {
        style: { left: `${screen.x}px`, top: `${screen.y}px`, width: `${screen.width}px`, height: `${screen.height}px` },
        panelTitle: { text: chartTheme.chartTitleText },
        chartStyle: { color: chartTheme.chartAccentColor, labelColor: chartTheme.chartLabelColor },
    };
}
