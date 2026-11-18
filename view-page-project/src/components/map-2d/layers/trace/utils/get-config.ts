export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, pointSetting, common, panelSetting, developer } = reduceConfig(config.configuration);
    for (let obj of [pointSetting, common]) {
        for (let key in obj) {
            if (obj[key] === "true") {
                obj[key] = true;
            } else if (obj[key] === "false") {
                obj[key] = false;
            }
        }
    }
    let controlX = undefined;
    let controlY = undefined;
    let panelStyle = undefined;
    let pointcolor = undefined;
    let queryrec = undefined;
    let showPoints = undefined;
    let defaultDate = undefined;
    if (pointSetting !== undefined && panelSetting !== undefined) {
        if (pointSetting.pointEnabled) {
            pointcolor = pointSetting.pointcolor;
            queryrec = pointSetting.queryrec;
            showPoints = pointSetting.showPoints;
        }
        controlX = panelSetting.controlX;
        controlY = panelSetting.controlY;
        panelStyle = panelSetting.panelStyle;
        defaultDate = panelSetting.defaultDate || "TODAY";
    }
    let { commonEnabled, symbolPic, linestartcolor, lineendcolor, linehighcolor, drawlinewidth, address, showHeatMap, nosignalLabel, arrow, zoom } = common;
    if (commonEnabled === false) {
        symbolPic = "walk.png";
        linestartcolor = "#B8B8B8FF";
        lineendcolor = "#3589EBFF";
        linehighcolor = "#F58022FF";
        drawlinewidth = undefined;
        address = undefined;
        showHeatMap = undefined;
        nosignalLabel = undefined;
        arrow = undefined;
    }
    if (common.pointcolor) {
        pointcolor = common.pointcolor;
    }
    let options = {
        controlX,
        controlY,
        layer,
        symbolPic,
        linestartcolor,
        lineendcolor,
        linehighcolor,
        drawlinewidth,
        pointcolor,
        queryrec,
        showPoints,
        address,
        showHeatMap,
        nosignalLabel,
        arrow,
        panelStyle,
        defaultDate,
        zoom
    };
    const { opt } = developer;
    const control = {
        x: controlX,
        y: controlY
    };
    return {
        options,
        optex: opt,
        control,
        layer
    };
}
