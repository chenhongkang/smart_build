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
    let { layer, common, linkStyle, developer } = reduceConfig(config.configuration);

    let { layerUsageID, zoom } = common;
    let layerUsage: any = filter(layerUsageInfo, { usageID: layerUsageID });
    layerUsage = layerUsage.length > 0 ? layerUsage[0] : {};

    let { extendScale, linkColor } = linkStyle;

    let newConfig: any = {
        usageId: layerUsage?.usageID || null,
        layer,
        type: "", // 无用途参数
        clear: true, // 是否清除上一次的点击激活效果（如果不清楚，点击五个房屋最后五个房屋都会高亮）
        zoom, // 是否飞近到点击的房屋，并非飞往整个房屋图层的包围盒范围
        options: {
            clickColor: hexToRgbA(linkColor), // 高亮颜色
            layerID: layerUsage?.usageID || null, // 图层用途ID
            heightScale: extendScale, // 上浮比例
            fresnelPower: typeof developer?.code?.fresnelPower === "number" ? developer?.code?.fresnelPower : 0.1
        },
        clickCallBack: undefined,
        keyFieldName: layerUsage?.keyFieldName,
        developer
    };
    return newConfig;
}
