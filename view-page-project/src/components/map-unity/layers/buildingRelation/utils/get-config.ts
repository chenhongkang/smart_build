import { hexToRgbA } from "@/common/utils/function";
import { filter, cloneDeep, isBoolean } from "lodash-es";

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

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    // 读取settings.json内容
    let { layer, common, style, developer } = reduceConfig(config.configuration);

    let { keyFieldName } = common;
    let { styleConditionField } = style;

    let newConfig: any = {
        layer,
        keyFieldName,
        styleConditionField,
        style,
        options: {},
        developer
    };
    return newConfig;
}
