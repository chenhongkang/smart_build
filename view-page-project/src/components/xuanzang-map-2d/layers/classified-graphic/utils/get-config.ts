export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

function toSavedId(value: any): number | null {
    if (Number.isInteger(value)) return value;
    if (typeof value !== "string" || !/^\d+$/.test(value.trim())) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) ? id : null;
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, textStyle, clusterStyle, textLabelStyle, developer, other } = reduceConfig(config.configuration);
    let option = {};
    let layerOption: any = {};
    //适配旧版的点位配置
    if (other) {
        const { zoom, beginLevel, endLevel, clusterDistance, isClickZoom, pointOffsetDistance, showLayerFocus, activateLayerRequest, focusZoomEnable, focusZoomLevel } = other;
        textStyle = {
            ...textStyle,
            ...textLabelStyle,
            angle: 0
        };
        clusterStyle = {
            ...clusterStyle,
            clusterDistance
        };
        common = {
            usageID: toSavedId(common.layerUsageID),
            zoom,
            beginLevel,
            endLevel,
            isClickZoom,
            offsetDistance: pointOffsetDistance,
            focusZoomEnable,
            focusZoomLevel,
            selectDataSource: common.selectDataSource,
            vectorLayer: toSavedId(common.vectorLayer),
            keyIdFiled: common.keyIdFiled
        };
        option = {};
        layerOption = { showLayerFocus, activateLayerRequest };
    }
    return { layer, common, textStyle, clusterStyle, developer, option, layerOption };
}
