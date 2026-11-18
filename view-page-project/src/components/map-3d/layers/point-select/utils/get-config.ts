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

    let showDefaultIcon, imgUrl;
    if (other?.showDefault === "none") {
        showDefaultIcon = false;
    } else if (other?.showDefault === "default") {
        showDefaultIcon = true;
        imgUrl = null;
    } else if (other?.showDefault === "custom") {
        showDefaultIcon = true;
        imgUrl = developer?.code?.imgUrl || null;
    }

    const selectOpt = {
        zoom: other?.isZoom,
        showDefaultIcon,
        imgUrl
    };

    return { layer, common, other, developer, selectOpt };
}
