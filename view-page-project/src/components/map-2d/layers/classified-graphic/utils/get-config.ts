export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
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
            usageID: Number.isInteger(common.layerUsageID) ? common.layerUsageID : null,
            zoom,
            beginLevel,
            endLevel,
            isClickZoom,
            offsetDistance: pointOffsetDistance,
            focusZoomEnable,
            focusZoomLevel,
            selectDataSource: common.selectDataSource,
            vectorLayer: Number.isInteger(common.vectorLayer) ? common.vectorLayer : null
        };
        option = {};
        layerOption = { showLayerFocus, activateLayerRequest };
    }
    return { layer, common, textStyle, clusterStyle, developer, option, layerOption };
}
