export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, iconStyle, textStyle, other, developer } = reduceConfig(config.configuration);
    // iconStyle
    const { iconName, scale: iconScale } = iconStyle;

    // textStyle
    const { enableText, fillColor, scale: labelScale, matchField } = textStyle;

    // other
    const { autoScale } = other;

    // developer
    const { code } = developer;

    const jsonData = {
        id: "",
        name: "地标图层",
        coordType: 0,
        coordTypeZ: 0,
        autoScale: autoScale,
        visible: true,
        legends: [
            {
                name: "defaultMarkStyle",
                color: fillColor,
                iconName: iconName,
                iconScale: iconScale,
                labelScale: labelScale
            }
        ],
        data: null
    };

    return { layer, iconStyle, textStyle, other, developer: code, jsonData };
}
