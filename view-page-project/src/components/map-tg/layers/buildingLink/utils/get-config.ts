export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    // 读取settings.json内容
    let { layer, common, developer } = reduceConfig(config.configuration);
    let { zoom } = common;

    let newConfig: any = {
        layer,
        type: "", // 无用途参数
        clear: true, // 是否清除上一次的点击激活效果（如果不清楚，点击五个房屋最后五个房屋都会高亮）
        zoom, // 是否飞近到点击的房屋，并非飞往整个房屋图层的包围盒范围
        options: {},
        clickCallBack: undefined,
        developer
    };
    return newConfig;
}
