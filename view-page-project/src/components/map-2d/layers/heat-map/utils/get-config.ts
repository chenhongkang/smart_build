import { getRgbaPointOne } from "@/common/utils/function";
import { forEach } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, gradient, common, other } = reduceConfig(config.configuration);
    let newGradient: any = {};
    forEach(gradient?.color, (item: any) => {
        newGradient[item.percentage] = getRgbaPointOne(item.color);
    });
    let heatOpt = {
        ...style,
        gradient: newGradient
    };
    common = { ...common, ...other?.config };
    return { layer, heatOpt, common };
}
