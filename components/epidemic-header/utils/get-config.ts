function reduceConfig(config: Array<any>): any {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config?.configuration) return {};
    const { screen, pageHeader, topMetrics } = reduceConfig(config.configuration);
    const titleColorStyle = pageHeader.titleSingleColorType === "titleGradient"
        ? {
            backgroundImage: `linear-gradient(to bottom, ${pageHeader.titleGradientStart} 0%, ${pageHeader.titleGradientStart} 30%, ${pageHeader.titleGradientEnd} 100%)`,
            "-webkit-background-clip": "text",
            "-webkit-text-fill-color": "transparent",
        }
        : { color: pageHeader.titleColor };
    return {
        style: {
            width: `${screen.width}px`,
            height: `${screen.height}px`,
            left: `${screen.x}px`,
            top: `${screen.y}px`,
        },
        title: {
            text: pageHeader.titleText,
            style: {
                fontFamily: pageHeader.titleFontFamily,
                fontSize: `${pageHeader.titleFontSize}px`,
                fontWeight: pageHeader.titleFontWeight,
                letterSpacing: `${pageHeader.titleLetterSpacing}px`,
                ...titleColorStyle,
            },
        },
        motto: { text: pageHeader.mottoText },
        metrics: {
            valueStyle: {
                fontFamily: topMetrics.metricFontFamily,
                fontSize: `${topMetrics.metricFontSize}px`,
                fontWeight: topMetrics.metricFontWeight,
                letterSpacing: `${topMetrics.metricLetterSpacing}px`,
                color: topMetrics.metricColor,
            },
        },
    };
}
