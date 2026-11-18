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

    // 重置layerUsageInfo以避免缓存问题
    layerUsageInfo = null;
    findLayerUsageInfo(config.configuration);

    // 安全地获取配置，避免解构不存在的属性
    const reducedConfig = reduceConfig(config.configuration);
    const layer = reducedConfig.layer || {};
    const dataWay = reducedConfig.dataWay || {};
    const normalStyle = reducedConfig.normalStyle || {};
    const other = reducedConfig.other || {};
    const developer = reducedConfig.developer || {};
    const advSettings = developer?.code || {};

    const { left, bottom } = normalStyle;

    return {
        layer: {
            name: layer.name || "目录树"
        },
        dataWay,
        normalStyle: {
            left,
            bottom
        },
        interactive: other,
        advSettings
    };
}
