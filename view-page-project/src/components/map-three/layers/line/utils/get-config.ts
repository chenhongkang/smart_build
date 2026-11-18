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
    const { layer, dataWay, normalStyle, other } = reduceConfig(config.configuration);
    const { width, depth, lineColor } = normalStyle;
    let layerLoadingEnable = false;
    return {
        layer: {
            name: layer.name
        },
        layerLoadingEnable,
        dataWay, //数据接入方式
        lineStyle: {
            width,
            depth,
            color: hexToRgbA(lineColor)
        },
        layerOptions: {
            awaken: other?.awaken === "open" // 被动唤醒
        }
    };
}
