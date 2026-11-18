import { hexToRgbA } from "@/common/utils/function";
import { filter, cloneDeep, isBoolean } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, other, developer } = reduceConfig(config.configuration);
    let { staticLayerName, mapClickEnabled } = common;
    let newConfig: any = {
        layer,
        staticLayerName,
        mapClickEnabled,
        other,
        developer
    };
    return newConfig;
}
