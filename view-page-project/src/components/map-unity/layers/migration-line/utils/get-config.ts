import { hexToRgbA } from "@/common/utils/function";
import { filter } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

let layerUsageInfo: any = null;
function findLayerUsageInfo(config: Array<any>): any {
    if (!Array.isArray(config)) return;

    for (let item of config) {
        if (item.name === "layerUsageID") {
            layerUsageInfo = item.selected || item.options;
            break;
        } else {
            findLayerUsageInfo(item.value);
        }
    }
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    const { layer, dataWay, general, normalStyle, other, developer } = reduceConfig(config.configuration);
    const { zoom, minZoom, maxZoom } = general;
    const { layerUsageID: newlayerUsageID, filterString } = dataWay;
    const usageID = newlayerUsageID;
    let layerUsage: any = filter(layerUsageInfo, { usageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    const { lineWidth, lineColor, lineIntensity, curveFactor } = normalStyle;

    const advSettings = developer?.code;

    return {
        layer: {
            name: layer.name
        },
        dataWay,
        usageID: Number.isInteger(usageID) ? usageID : null,
        filterString,
        keyFieldName: layerUsage?.keyFieldName,
        interactive: other,
        commonSetting: {
            zoom
        },
        visiblitySetting: {
            beginLevel: minZoom,
            endLevel: maxZoom
        },
        primitiveSetting: [
            {
                id: "default",
                lineWidth: lineWidth,
                lineColor: hexToRgbA(lineColor),
                lineIntensity: lineIntensity,
                curveFactor,
                ...advSettings
            }
        ]
    };
}
