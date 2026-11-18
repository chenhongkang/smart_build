import { getPicUrl, hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, labelOpt, modelOpt, imageOpt, lineOpt, arrowOpt, others, developer, traceDigStyle } = reduceConfig(config.configuration);
    let { zoom, multiplier, shouldAnimate } = common;
    let { enabledLabel, font, backgroundPaddingX, backgroundPaddingY } = labelOpt;
    let { enabledImage } = imageOpt;
    imageOpt.imageUrl = getPicUrl(imageOpt.imageUrl);
    let { enabledModel, semiMajorAxis, semiMinorAxis, ellipseColorString } = modelOpt;
    let ellipseOpt = {
        semiMajorAxis,
        semiMinorAxis,
        colorString: ellipseColorString
    };
    let { enabledPath, pathColorString, pathWidth, enabledPolyline, polylineColorString, polylineColorWidth } = lineOpt;
    let { enabledArrow } = arrowOpt;
    arrowOpt.imgName = getPicUrl(arrowOpt.imgName);
    let { developerEnable, height, polylineHeightOffset, range, controlX, controlY, panelWidth } = others;
    const isDynamic = developer?.code?.isDynamic;
    const distanceThreshold = developer?.code?.distanceThreshold ?? 4;

    let packetOpt: any = {
        multiplier,
        shouldAnimate: isDynamic ? true : shouldAnimate,
        distanceThreshold
    };
    const devPosOpt = developer?.code?.posOpt ?? {};
    const { lonKey, latKey, timeKey } = devPosOpt;

    let posOpt: any = {
        lonKey: lonKey ?? "x",
        latKey: latKey ?? "y",
        timeKey: timeKey ?? "timestamp"
    };
    if (enabledLabel) {
        labelOpt.font = font;
        labelOpt.backgroundPadding = [backgroundPaddingX, backgroundPaddingY];
        for (const key in labelOpt) {
            if (key.indexOf("Color") > -1 && key.indexOf("Label") == -1) labelOpt[key] = hexToRgbA(labelOpt[key]);
        }
    }
    let pathOpt: any = {},
        polylineOpt: any = {};
    pathOpt.colorString = hexToRgbA(pathColorString);
    pathOpt.width = pathWidth;
    polylineOpt.colorString = hexToRgbA(polylineColorString);
    polylineOpt.width = polylineColorWidth;
    let clampToGround = developer?.code?.polylineOpt?.clampToGround;
    if (clampToGround !== undefined) {
        polylineOpt.clampToGround = clampToGround;
    }
    ellipseOpt.colorString = hexToRgbA(ellipseColorString);
    let control;
    if (developerEnable) {
        packetOpt.range = isDynamic ? "CLAMPED" : range ? "LOOP_STOP" : "CLAMPED";
        control = {
            x: controlX,
            y: controlY,
            width: panelWidth
        };
        posOpt.height = height;
        posOpt.polylineHeightOffset = polylineHeightOffset;
    }

    // 第一人称视角相关
    const firstViewOpt = developer?.code?.firstViewOpt ?? {};

    let { traceDigEnable } = traceDigStyle;
    traceDigStyle.symbolUrl = getPicUrl(traceDigStyle.symbolUrl);

    return {
        firstViewOpt,
        layer,
        commonOpt: {
            zoom
        },
        packetOpt,
        posOpt,
        enabledLabel,
        labelOpt,
        enabledModel,
        modelOpt,
        enabledImage,
        imageOpt,
        enabledPath,
        pathOpt,
        enabledPolyline,
        polylineOpt,
        ellipseOpt,
        enabledEllipse: true,
        enabledArrow,
        arrowOpt,
        control,
        isDynamic,
        traceDigEnable,
        traceDigStyle
    };
}
