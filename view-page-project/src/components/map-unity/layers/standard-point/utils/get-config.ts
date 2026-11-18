import { getPicUrl } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

interface PointOptions {
    [key: string]: any;
}

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

function hexToNormalizedRGBA(hex: string) {
    // 支持 #RGB、#RGBA、#RRGGBB、#RRGGBBAA
    let h = hex.replace("#", "");

    if (h.length === 3)
        h =
            h
                .split("")
                .map(c => c + c)
                .join("") + "ff";
    if (h.length === 4)
        h = h
            .split("")
            .map(c => c + c)
            .join("");
    if (h.length === 6) h += "ff";
    if (h.length !== 8) throw new Error("Invalid hex");

    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const a = parseInt(h.slice(6, 8), 16) / 255;

    return `rgba(${r},${g},${b},${a})`;
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, layerBaseOption, zoomSettings, bizDistanceOption, farPointStyle, midPointStyle, nearPointStyle, bizClusterSettings, developer } = reduceConfig(config.configuration);
    const developerCode = developer.code;
    const pointOpt: PointOptions = developerCode;

    const { styleMapping, commonSettings, clusterSettings, advSettings } = pointOpt;
    if (styleMapping) {
        for (let k in styleMapping) {
            if (styleMapping[k].markerSettings.useDevMarker === true) {
                // 预留配置，可以使得高级配置优先级更高，默认使用配置的图片
                continue;
            }
            //暂时仅支持k=default：配置项中的内容都用于更新default样式
            if (k !== "default") continue;
            //todo:通用配置项
            // styleMapping[k].commonSettings.zoom=layerBaseOption.zoom;
            // styleMapping[k].commonSettings.clear=layerBaseOption.clear;
            commonSettings.beginLevel = layerBaseOption.beginLevel;
            commonSettings.endLevel = layerBaseOption.endLevel;

            //远近距离及比例设置
            styleMapping[k].nearFarScalar.farDis = bizDistanceOption.fardis;
            styleMapping[k].nearFarScalar.farValue = bizDistanceOption.farscale;
            styleMapping[k].nearFarScalar.nearDis = bizDistanceOption.neardis;
            styleMapping[k].nearFarScalar.nearValue = bizDistanceOption.nearscale;
            //基础设置
            styleMapping[k].advStyleSettings.scale = layerBaseOption.scale;
            styleMapping[k].advStyleSettings.heightOffset = layerBaseOption.heightOffset;
            advSettings.depthTestType = layerBaseOption.zTest ? "on" : "off";
            advSettings.collisionEnabled = layerBaseOption.collisionEnabled;
            advSettings.waveEnabled = layerBaseOption.waveEnabled;
            advSettings.waveColor = layerBaseOption.waveColor;

            //图标-图标闪烁-文本 当作一个整体
            //图标样式
            styleMapping[k].enabled = true;
            const symbolUrl = midPointStyle.symbolUrl;
            styleMapping[k].markerSettings.imageUrl = getPicUrl(symbolUrl);
            styleMapping[k].markerSettings.scale = midPointStyle.markScale;
            styleMapping[k].markerSettings.offsetX = midPointStyle.offsetX;
            styleMapping[k].markerSettings.offsetY = midPointStyle.offsetY;
            //图标闪烁有关配置
            styleMapping[k].advStyleSettings.flashEnabled = midPointStyle.flashType === "2" ? false : true;
            styleMapping[k].advStyleSettings.flashType = midPointStyle.flashType;
            styleMapping[k].advStyleSettings.flashEndApha = midPointStyle.flashEndAlpha;
            styleMapping[k].advStyleSettings.flashDuration = midPointStyle.flashDuration;
            //todo:显示范围属性含义不清晰
            //advSettings.showRangeEnabled=false;

            //标注设置
            styleMapping[k].labelSettings.enabled = midPointStyle.labelDisplayType === "Hide" ? false : true;
            if (midPointStyle.labelDisplayType === "Range") {
                styleMapping[k].labelSettings.range.x = midPointStyle.labelRangeX;
                styleMapping[k].labelSettings.range.y = midPointStyle.labelRangeY;
            }
            styleMapping[k].labelSettings.pivot = midPointStyle.labelPivot;
            //styleMapping[k].labelSettings.offset={x:midPointStyle.labelOffsetX,y:midPointStyle.labelOffsetY};
            styleMapping[k].labelSettings.textWarpping = midPointStyle.labelTextWrapping;
            styleMapping[k].labelSettings.sizeAutoFit = midPointStyle.labelSizeAutoFit;
            styleMapping[k].labelSettings.contentSettings[0].contentType = midPointStyle.labelContentType;
            styleMapping[k].labelSettings.contentSettings[0].content = midPointStyle.labelText;
            styleMapping[k].labelSettings.contentSettings[0].fontSize = midPointStyle.labelContentFontSize;
            styleMapping[k].labelSettings.contentSettings[0].color = midPointStyle.labelContentColor;

            //远处荧光点样式
            advSettings.fluoEnabled = farPointStyle.distanceStyleType === "Fluo" ? true : false;
            styleMapping[k].distanceStyleSettings.type = farPointStyle.distanceStyleType;
            styleMapping[k].distanceStyleSettings.twinkleSpeed = farPointStyle.fluoTwinkleSpeed;
            styleMapping[k].distanceStyleSettings.scale = farPointStyle.fluoSize;
            //todo:color格式待统一为十六进制或标准rgba格式
            styleMapping[k].distanceStyleSettings.color = farPointStyle.fluoColor; // hexToNormalizedRGBA(farPointStyle.fluoColor);
            styleMapping[k].distanceStyleSettings.intensity = farPointStyle.fluoIntensity;

            //近处样式
            advSettings.modelEnabled = nearPointStyle.modelEnabled;
            styleMapping[k].advStyleSettings.modelType = nearPointStyle.modelType;
            advSettings.infoWindowEnabled = nearPointStyle.infoWindowEnabled;
            advSettings.progressEnabled = nearPointStyle.progressEnabled;

            // 新增面板字段在旧图层中可能不存在，此时保留高级配置。
            const progressBarSettings = styleMapping[k].advStyleSettings.progressBarSettings || {};
            const progressBarFields = ["progressBarWidth", "progressBarHeight", "progressBarOffsetX", "progressBarOffsetY", "progressBarField"];
            if (progressBarFields.some(name => nearPointStyle[name] !== undefined)) {
                styleMapping[k].advStyleSettings.progressBarSettings = {
                    ...progressBarSettings,
                    size: {
                        ...progressBarSettings.size,
                        width: nearPointStyle.progressBarWidth ?? progressBarSettings.size?.width,
                        height: nearPointStyle.progressBarHeight ?? progressBarSettings.size?.height
                    },
                    offsetX: nearPointStyle.progressBarOffsetX ?? progressBarSettings.offsetX,
                    offsetY: nearPointStyle.progressBarOffsetY ?? progressBarSettings.offsetY,
                    progressField: nearPointStyle.progressBarField ?? progressBarSettings.progressField
                };
            }

            const infoWindowFields = nearPointStyle.infoWindowFields;
            if (infoWindowFields && typeof infoWindowFields === "object" && !Array.isArray(infoWindowFields) && Object.values(infoWindowFields).every(value => typeof value === "string")) {
                pointOpt.popupSettings = {
                    ...pointOpt.popupSettings,
                    keys: Object.keys(infoWindowFields),
                    values: Object.values(infoWindowFields)
                };
            }

            //聚类设置
            // clusterSettings.clusterEnabled = bizClusterSettings.clusterEnabled;
            // if (bizClusterSettings.clusterStyleField !== '') {
            //     clusterSettings.styleKeyValue = bizClusterSettings.clusterStyleField;
            // }
            // clusterSettings.numberThreshold = bizClusterSettings.clusterParameter;
        }
    }

    const clickZoomPot = {
        isClickCenter: zoomSettings.isClickCenter,
        autoZoom: zoomSettings.autoZoom,
        autoZoomLevel: zoomSettings.autoZoomLevel
    };

    const awaken = layerBaseOption.awaken;
    const zoomOnDrawLayer = layerBaseOption.zoom;

    return { layer, pointOpt, clickZoomPot, awaken, zoomOnDrawLayer };
}
