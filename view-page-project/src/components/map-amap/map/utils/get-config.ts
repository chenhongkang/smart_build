export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { screen, base, center, layers, layerMenus, otherConfig, layerControl, mapStyle, mapDeveloper } = reduceConfig(config.configuration);
    const { beginLevel, endLevel, mapBeginLevel, mapEndLevel, roadEnable, buildingEnable, pointEnable, bgEnable } = mapStyle;
    const mapConfig: any = {
        mapZooms: [beginLevel, endLevel],
        baseLayerZooms: [mapBeginLevel, mapEndLevel],
        features: []
    };
    if (roadEnable === "1") {
        mapConfig.features.push("road");
    }
    if (buildingEnable === "1") {
        mapConfig.features.push("building");
    }
    if (pointEnable === "1") {
        mapConfig.features.push("point");
    }
    if (bgEnable === "1") {
        mapConfig.features.push("bg");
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
        mapConfig,
        center,
        ...layers,
        ...layerMenus,
        otherConfig,
        layerControl,
        bgStyle: {
            isShowBG: false
        },
        features: mapConfig.features,
        developer: mapDeveloper.code
    };
}
