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
    const devCode = developer?.code;

    const textStyle = {
        symbolUrl: devCode.symbolUrl || "cartrace_zhatu_green.png",
        textBackground: false,
        padding: 0,
        borderShow: false,
        fontWeight: "normal",
        fillColor: "rgba(27,154,238, 1)",
        flashEnabled: false,
        fontFamily: "Helvetica",
        fontSize: 60,
        enableText: false,
        matchField: ""
    };

    const common = {
        zoom: devCode.zoom || false,
        clear: false,
        beginLevel: 0,
        endLevel: 24,
        scale: 1,
        neardis: 100,
        nearscale: 2,
        fardis: 2000,
        farscale: 1,
        duration: Number(devCode.duration) || 2,
        zoomLevel: Number(devCode.zoomLevel) || -1
    };

    const effectStyle = {
        effectEnabled: false
    };

    return {
        layer: {
            name: layer.name
        },
        textStyle,
        common,
        effectStyle,
        developer: devCode
    };
}
