import { getPicUrl, hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

function normalizeOffsetHeading(offsetHeading: any) {
    if (offsetHeading === null || offsetHeading === undefined || (typeof offsetHeading === "string" && offsetHeading.trim() === "")) return 180;
    const value = Number(offsetHeading);
    return Number.isFinite(value) ? value : 180;
}

function normalizeModelType(modelType: any): string {
    if (modelType === null || modelType === undefined) return "";
    return String(modelType).trim();
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, labelOpt, modelOpt, imageOpt, lineOpt, others, developer } = reduceConfig(config.configuration);
    let { zoom, multiplier, shouldAnimate, viewType } = common;
    let { enabledLabel, text, testScale, fontSize, fillColorString, showBackground, backgroundColorString, backgroundPaddingX, backgroundPaddingY, textOffsetX, textOffsetY } = labelOpt;
    let { enabledImage, imageUrl, imageScale } = imageOpt;
    imageUrl = getPicUrl(imageOpt.imageUrl);
    let { enabledModel, modelType, modelScale, offsetHeading } = modelOpt;
    let { enabledPath, clampToGround, pathColorString, pathWidth, enabledPolyline, polylineColorString, polylineWidth } = lineOpt;
    let { height, polylineHeightOffset, enabledLoop, controlX, controlY, panelWidth } = others;
    const modelOffsetHeading = normalizeOffsetHeading(offsetHeading);
    const customModelType = normalizeModelType(developer?.code?.customModelType);
    const defaultModelType = normalizeModelType(modelType);
    const effectiveModelType = customModelType || defaultModelType || "jc";

    const { lonKey, latKey, timeKey } = others;
    const options = {
        layerName: "TraceLayer",
        dataSettings: {
            data: [],
            lonKey: lonKey ?? "x",
            latKey: latKey ?? "y",
            timeKey: timeKey ?? "timestamp"
        },
        pathSettings: {
            width: pathWidth,
            color: hexToRgbA(pathColorString)
        },
        polylineSettings: {
            width: polylineWidth,
            color: hexToRgbA(polylineColorString),
            heightOffset: polylineHeightOffset,
            clampToGround: clampToGround
        },
        modelSettings: {
            url: "/" + effectiveModelType + ".glb",
            scale: modelScale,
            distanceDisplayCondition: [0, 6000]
        },
        pointSettings: {
            pixelSize: 16,
            color: "rgba(255,182,0,1)",
            distanceDisplayCondition: [12000, Infinity]
        },
        labelSettings: {
            text: text,
            scale: testScale,
            fillColor: hexToRgbA(fillColorString),
            fontSize: fontSize,
            pixelOffset: [textOffsetX, textOffsetY],
            showBackground: showBackground,
            backgroundColor: hexToRgbA(backgroundColorString),
            backgroundPadding: [backgroundPaddingX, backgroundPaddingY],
            distanceDisplayCondition: [6000, 12000]
        },
        billboardSettings: {
            scale: imageScale,
            url: imageUrl,
            pixelOffset: [0, -20],
            distanceDisplayCondition: [6000, 12000]
        },
        advSettings: {
            groupNames: [],
            isStop: !shouldAnimate,
            speed: multiplier,
            enabledLoop: enabledLoop,
            viewType: viewType ? "firstPersonView" : "freeView",
            keepAnimation: false,
            heightOffset: height,
            enabledModel: enabledModel,
            enabledPath: enabledPath,
            enabledPolyline: enabledPolyline,
            enabledPoint: false,
            enabledLabel: enabledLabel,
            enabledBillboard: enabledImage,
            useDataHPR: false,
            hprFixedType: "pitchAndRollFixed",
            offsetSeconds: 0,
            offsetHeading: modelOffsetHeading,
            offsetPitch: 0,
            offsetRoll: 0,
            hasAttitudePitch: false, // 星楑专用
            isRollReversed: true, // 星楑专用,用户roll值是否取反
            enabledQuickSpinCheck: false,
            quickSpinThreshold: 45,
            quickSpinSpeed: 180, // 快速转角时每秒旋转角度
            quickSpinStartTimeOffset: 0,
            quickSpinEndTimeOffset: 0
        },
        visibilitySettings: {
            min: Number.NEGATIVE_INFINITY,
            max: Number.POSITIVE_INFINITY,
            enabledTransition: true
        }
    };

    const control = {
        x: controlX,
        y: controlY,
        width: panelWidth
    };

    return {
        layer,
        zoom,
        options,
        control
    };
}
