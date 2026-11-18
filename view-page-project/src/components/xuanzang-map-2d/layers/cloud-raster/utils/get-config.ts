import { hexToRgbA } from "@/common/utils/function";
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
    let { layer, gradient, common, other } = reduceConfig(config.configuration);

    let newGradient: { percent: number; rgba: unknown }[] = [];
    forEach(gradient?.color, (item: any) => {
        newGradient.push({ percent: item.percentage, rgba: hexToRgbA(item.color) });
    });
    newGradient.sort((a, b) => a.percent - b.percent);

    let cloudRasterOpt = {
        gradient: newGradient
    };
    common = { ...common, ...other?.config, coordType: other?.coordType ?? "", coordParams: other?.coordParams ?? "" };
    return { layer, cloudRasterOpt, common };
}
