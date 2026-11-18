import { hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common } = reduceConfig(config.configuration);
    let { timePanelX, timePanelY, backGroundColor, duration } = common;
    let panelOption = {
        timePanelX,
        timePanelY,
        colorString: hexToRgbA(backGroundColor),
        duration
    };

    return {
        layer,
        panelOption
    };
}
