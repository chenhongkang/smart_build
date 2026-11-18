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
    const { zoom, minZoom, maxZoom, filterString, layerUsageID } = general;
    const { layerUsageID: newlayerUsageID } = dataWay;
    const usageID = newlayerUsageID ?? layerUsageID;
    let layerUsage: any = filter(layerUsageInfo, { usageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};
    const {
        width,
        lineColor,
        //选中参数
        fill: selectedColor
    } = normalStyle;

    const advSettings = developer?.code;
    const height = advSettings?.height || 10;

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
        primitiveSetting: {
            lineWidth: width,
            lineColorString: hexToRgbA(lineColor),
            height
        },
        selectedSetting: {
            selectedColorString: hexToRgbA(selectedColor)
        },
        eventSetting: {
            activeChange: true,
            activeColorString: hexToRgbA(selectedColor)
        },
        advSettings: advSettings,
        normalStyle
    };
}
