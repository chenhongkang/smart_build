import { dealFontFamily, getNoDataConfig, getLoadingConfig } from "@/common/utils/function";

function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            dealFontFamily(item);
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { screen, renderType, refreshDataEnable, noDataConfig, loadingDataConfig, select, 页面内容: pageContent } = reduceConfig(config.configuration);
    return {
        ...screen,
        title: pageContent?.titleText,
        titleStyle: { fontSize: pageContent?.titleFontSize + "px", ...(pageContent?.titleSingleColorType === "titleNormal" ? { color: pageContent?.titleColor, backgroundImage: "none", WebkitTextFillColor: pageContent?.titleColor } : { backgroundImage: `linear-gradient(to bottom, ${pageContent?.titleGradientStart} 0%, ${pageContent?.titleGradientStart} 30%, ${pageContent?.titleGradientEnd} 100%)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }) },
        backgroundImgStyle: { backgroundImage: `url(${pageContent?.bgImageSource === "upload" ? pageContent?.imageUrl : pageContent?.onlineUrl})`, backgroundSize: pageContent?.fit },
        renderType: renderType.type,
        refreshDataEnable: refreshDataEnable?.enable,
        style: {
            width: screen?.width + "px",
            height: screen?.height + "px",
            left: screen?.x + "px",
            top: screen?.y + "px",
        },
        interactiveType: select?.interactiveType,
        isActive: select?.show,
        noDataConfig: {
            show: noDataConfig?.show,
            ...((noDataConfig?.noData ? noDataConfig?.noData : getNoDataConfig?.(noDataConfig)) ?? {}),
        },
        loadingDataConfig: {
            show: loadingDataConfig?.show,
            ...((loadingDataConfig?.loadingData ? loadingDataConfig?.loadingData : getLoadingConfig?.(loadingDataConfig)) ?? {}),
        },
    };
}
