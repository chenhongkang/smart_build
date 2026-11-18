export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, track, path, display, common, other } = reduceConfig(config.configuration);
    // 参数
    let { iconName, iconScale, iconRotate, labelScale } = style;
    iconRotate = iconRotate ? iconRotate : "disable";
    // 轨迹
    const { trackStyle, trackDuration, objLife, trackWidth, trackColor } = track;
    // 通用
    let { coordType, coordTypeZ, zoom } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.clear = true;
    common = { ...common, ...other?.config };
    // 播放控件
    const { isDynamic } = other?.config;
    let { controlX, controlY, panelWidth, shouldAnimate, multiplier, range } = display;
    shouldAnimate = isDynamic ? true : shouldAnimate;
    let control = {
        x: controlX,
        y: controlY,
        width: panelWidth
    };

    // 热力图数据
    const jsonData = {
        id: "",
        name: "轨迹图",
        coordType,
        coordTypeZ,
        trackStyle,
        trackDuration,
        trackWidth,
        duration: 0,
        iconRotate,
        objLife,
        visible: true,
        legends: [
            {
                name: "trail",
                iconName,
                iconScale,
                labelScale,
                trackColor
            }
        ],
        data: null
    };
    let { autoScale, snapSurface } = path;
    path.autoScale = typeof autoScale === "boolean" ? autoScale : autoScale === "open";
    path.snapSurface = typeof snapSurface === "boolean" ? snapSurface : snapSurface === "open";
    const pathData = {
        name: "路径",
        coordType: 0,
        coordTypeZ: 0,
        type: path.pathStyle,
        textureSpeed: path.textureSpeed,
        color: path.pathColor,
        width: path.pathWidth,
        visible: true,
        autoScale: path.autoScale,
        snapSurface: path.snapSurface ? 1 : 0,
        height: path.pathHeight
    };

    const pathPointData = {
        name: "点",
        coordType: 0,
        coordTypeZ: 0,
        visible: true,
        iconScale: path.pathIconScale,
        labelScale: 1,
        autoScale: path.autoScale,
        coordZ: path.pathHeight,
        startIconName: path.startIconName,
        endIconName: path.endIconName
    };

    return {
        layer,
        style,
        track,
        display,
        common,
        jsonData,
        pathData,
        control,
        isDynamic,
        shouldAnimate,
        pathPointData
    };
}
