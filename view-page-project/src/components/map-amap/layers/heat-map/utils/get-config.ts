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
    let { layer, style, gradient, developer } = reduceConfig(config.configuration);
    let { height, radius, radiusUnit, xField, yField, valueField, getMinMaxType, minValue, maxValue, startLevel, endLevel, zoom } = style;

    let newGradient: any = {};
    forEach(gradient?.color, (item: any) => {
        newGradient[item.percentage] = item.color; // getRgbaPointOne(item.color, 1);
    });
    const commonSettings = {
        ...developer.code.commonSettings,
        zooms: [startLevel, endLevel],
        xField,
        yField,
        vField: valueField,
        zoom
    };
    const styleSetting: any = {
        ...developer.code.styleSetting,
        radius,
        unit: radiusUnit,
        height,
        gradient: newGradient
    };

    if (getMinMaxType === "custom") {
        styleSetting.min = minValue;
        styleSetting.max = maxValue;
    }
    return { layer, commonSettings, styleSetting };
}
