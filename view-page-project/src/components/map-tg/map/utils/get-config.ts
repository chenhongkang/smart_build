export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { screen, base, center, layers, layerMenus, layerControl } = reduceConfig(config.configuration);
    if (center.mapCenter && center.mapCenter !== "") {
        const cameraInfo = JSON.parse(center.mapCenter);
        center.x = center.x || cameraInfo.x;
        center.y = center.y || cameraInfo.y;
        center.coordZ = center.coordZ || cameraInfo.coordZ;
        center.centerCoord = [center.x, center.y];
    }
    return {
        ...screen,
        ...base,
        style: {
            width: base?.width || screen?.width + "px",
            height: base?.height || screen?.height + "px",
            left: base?.x || screen?.x + "px",
            top: base?.y || screen?.y + "px"
        },
        base,
        center,
        ...layers,
        ...layerMenus,
        layerControl,
        bgStyle: {
            isShowBG: false
        }
    };
}
