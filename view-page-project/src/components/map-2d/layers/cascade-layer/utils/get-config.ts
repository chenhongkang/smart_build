import { hexToRgbA255 } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, cascadeSet } = reduceConfig(config.configuration);
    const { maskColor, mask } = common;
    return {
        maskColor: hexToRgbA255(maskColor),
        mask,
        layer,
        cascadeSet,
        common
    };
}
