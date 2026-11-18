import { getPicUrl, hexToRgbA } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

const advOptionGroups: { [name: string]: string[] } = {
    common: ["zoomLevel", "clampToGround"],
    modelOpt: ["modelAutoScale"],
    firstViewOpt: ["firstView_useModelHeading", "firstView_damping"],
    iconOpt: ["startIconScale", "endIconScale"],
    panelOpt: ["useEnginePanel", "EnginePanelLeft", "EnginePanelBottom", "dashboardData"],
    waypointOpt: ["waypointAlwaysVisible", "waypointDistance", "waypointOffsetX", "waypointIconSize", "waypointStateField"],
    waypointWindowOpt: ["waypointShowWindow", "waypointTitleField", "waypointImageField", "waypointInfo"],
    stateOpt: ["stateShow", "stateLabelText"]
};

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const groups = reduceConfig(config.configuration);
    let { layer, common, labelOpt, modelOpt, lineOpt, arrowOpt, developer, others, firstViewOpt, panelOpt } = groups;
    let { zoom, multiplier, shouldAnimate, zoomPitch } = common;
    let { enabledLabel, font, backgroundPaddingX, backgroundPaddingY } = labelOpt;
    let { enabledModel, semiMajorAxis, semiMinorAxis, ellipseColorString } = modelOpt;

    let enabledEllipse = modelOpt?.enabledEllipse === "1" ? true : false; // 游戏引擎新增参数
    let ellipseOpt = {
        semiMajorAxis,
        semiMinorAxis,
        colorString: ellipseColorString,

        scale: 1 // 游戏引擎新增参数
    };
    let { enabledPath, pathColorString, pathWidth, enabledPolyline, polylineColorString, polylineColorWidth, lineStyleSelected } = lineOpt;
    let { enabledArrow } = arrowOpt;
    arrowOpt.imgName = getPicUrl(arrowOpt.imgName);
    let { developerEnable, height, polylineHeightOffset, range } = developer;
    let packetOpt: any = {
        multiplier,
        shouldAnimate
    };
    let posOpt: any = {
        lonKey: "x",
        latKey: "y",
        timeKey: "timestamp"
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
    ellipseOpt.colorString = hexToRgbA(ellipseColorString);
    polylineOpt.type = lineStyleSelected;
    let control;
    if (developerEnable) {
        packetOpt.range = range ? "LOOP_STOP" : "CLAMPED";
        posOpt.height = height;
        posOpt.polylineHeightOffset = polylineHeightOffset;
    }
    if (panelOpt || developerEnable) {
        control = {
            x: panelOpt?.controlX ?? developer.controlX,
            y: panelOpt?.controlY ?? developer.controlY,
            width: panelOpt?.panelWidth ?? developer.panelWidth
        };
    }
    const newOpt: any = {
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
        enabledPath,
        pathOpt,
        enabledPolyline,
        polylineOpt,
        ellipseOpt,
        enabledEllipse,
        enabledArrow,
        arrowOpt,
        control
    };
    const code = others?.code || {};
    newOpt.viewOpt = {
        firstView: !!(firstViewOpt?.firstView ?? code.firstView),
        firstView_distance: firstViewOpt?.distance ?? code.distance ?? 40,
        firstView_heading: firstViewOpt?.heading ?? code.heading ?? 0,
        firstView_pitch: firstViewOpt?.pitch ?? code.pitch ?? 30
    };
    if (newOpt.viewOpt.firstView && packetOpt.shouldAnimate) newOpt.viewOpt.viewLock = true;
    if (typeof zoomPitch === "number" && zoom) {
        newOpt.viewOpt.zoomPitch = zoomPitch;
    }
    if (others?.code) {
        if (code.passingHeatColor && Array.isArray(code.passingHeatColor) && code.passingHeatColor.length === 3) {
            newOpt.pathOpt.passingHeatColor = code.passingHeatColor;
        }
        pathOpt.useHeatColor = code.useHeatColor;

        if (code?.modelType && modelOpt.customModelType === undefined) {
            newOpt.modelOpt.modelType = code?.modelType;
        }

        if (code?.viewSettingOptions) {
            newOpt.viewSettingOptions = code.viewSettingOptions;
        }
    }

    // 兼容旧页面的高级配置；可视化配置优先，保留 false、0 和空字符串。
    newOpt.advOpt = { ...code.advOpt };
    delete newOpt.advOpt.waypointIconUrlDict;
    // 途径点数据在绘制时直接读取图层数据中的 keyPoints。
    delete newOpt.advOpt.waypointData;
    // 兼容弹窗参数仍保存在途径点分组中的旧配置。
    advOptionGroups.waypointWindowOpt.forEach(key => {
        if (groups.waypointOpt?.[key] !== undefined) newOpt.advOpt[key] = groups.waypointOpt[key];
    });
    Object.entries(advOptionGroups).forEach(([name, keys]) => {
        keys.forEach(key => {
            if (groups[name]?.[key] !== undefined) newOpt.advOpt[key] = groups[name][key];
        });
    });
    if (modelOpt.customModelType !== undefined) {
        newOpt.advOpt.modelType = modelOpt.customModelType || modelOpt.modelType;
        newOpt.advOpt.scale = modelOpt.scale;
    }

    return newOpt;
}

// 图层升级先保留同名字段，再将旧高级配置中的参数迁移到新增控件。
export function migrateConfig(previous: { configuration: any[] }, current: { configuration: any[] }) {
    const oldGroups = reduceConfig(previous.configuration);
    const options = getConfigs(previous);
    const advOpt = options.advOpt;
    const values: any = {};
    Object.entries(advOptionGroups).forEach(([name, keys]) => {
        values[name] = {};
        keys.forEach(key => (values[name][key] = advOpt[key]));
    });
    Object.assign(values.firstViewOpt, {
        firstView: options.viewOpt.firstView,
        distance: options.viewOpt.firstView_distance,
        heading: options.viewOpt.firstView_heading,
        pitch: options.viewOpt.firstView_pitch
    });
    Object.assign(values.panelOpt, {
        controlX: oldGroups.developer?.controlX,
        controlY: oldGroups.developer?.controlY,
        panelWidth: oldGroups.developer?.panelWidth
    });
    Object.assign(values.modelOpt, {
        customModelType: advOpt.modelType || oldGroups.others?.code?.modelType || "",
        scale: advOpt.scale || oldGroups.modelOpt?.scale
    });
    current.configuration.forEach(group => {
        group.value.forEach((field: any) => {
            const value = values[group.name]?.[field.name];
            const legacyScale = group.name === "modelOpt" && field.name === "scale" && oldGroups.modelOpt?.customModelType === undefined;
            if (value !== undefined && (oldGroups[group.name]?.[field.name] === undefined || legacyScale)) {
                field.value = cloneDeep(value);
            }
        });
    });
    const code = current.configuration.find(group => group.name === "others")?.value.find((field: any) => field.name === "code")?.value;
    if (code) {
        ["firstView", "distance", "heading", "pitch", "modelType"].forEach(key => delete code[key]);
        if (code.advOpt) {
            Object.values(advOptionGroups).forEach(keys => keys.forEach(key => delete code.advOpt[key]));
            delete code.advOpt.modelType;
            delete code.advOpt.scale;
            delete code.advOpt.waypointIconUrlDict;
            delete code.advOpt.waypointData;
            if (Object.keys(code.advOpt).length === 0) delete code.advOpt;
        }
    }
    return current;
}
