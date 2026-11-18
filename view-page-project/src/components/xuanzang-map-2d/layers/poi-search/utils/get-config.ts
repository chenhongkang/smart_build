// @ts-nocheck
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, base, poiResultConfig, poiTypeConfig, developer } = reduceConfig(config.configuration);
    const { relativePos, xoffset, yoffset, maxHeight, limitCount, panelsize, backgroundColor, fontColor, showPop } = base;
    let { resultTagEnable, resultTagField, resultTagTextSize, resultTagTextColor, resultTagBgColor } = poiResultConfig;
    let { customScheme, mapExtentFilter, clickResultsClosePanelEnable, autoFoldEnable } = poiTypeConfig;
    resultTagEnable = resultTagEnable === "open";
    const width = panelsize === "mini" ? 220 : 400;
    const height = panelsize === "mini" ? 28 : 36;
    const { code } = developer;
    if (code.poiServiceArray && Array.isArray(code.poiServiceArray) && code.poiServiceArray.length > 0) {
        const { poiServiceArray } = code;
        const customSchemeTemp: any[] = [];
        poiServiceArray.forEach((item: string) => {
            const poi = customScheme.find(v => v.name === item);
            if (poi) customSchemeTemp.push(poi as any);
        });
        customScheme = customSchemeTemp;
    }
    let style = { ...getPosition(relativePos, { xoffset, yoffset }), panelsize };
    let panelStyle = { color: fontColor, backgroundColor };
    return {
        layer,
        screen: {
            width,
            height,
            x: xoffset,
            y: yoffset,
            pos: relativePos
        },
        style,
        resultStyle: {
            maxHeight: `${maxHeight - height}px`,
            color: fontColor,
            backgroundColor
        },
        poiConfig: {
            customScheme,
            limitCount,
            regionEnable: false,
            resultTagEnable,
            resultTagField,
            mapExtentFilter,
            clickResultsClosePanelEnable,
            autoFoldEnable,
            showPop: showPop === "open"
        },
        commonConfig: { ...code },
        resultTagConfig: {
            // 查询结果标签配置
            color: resultTagTextColor,
            fontSize: resultTagTextSize + "px",
            backgroundColor: resultTagBgColor
        },
        panelStyle
    };
}

export const getPosition = (pos: "leftTop" | "rightTop" | "leftBottom" | "rightBottom", offset: { xoffset: number; yoffset: number }): IPosStyle => {
    const position: any = { top: "unset", left: "unset", right: "unset", bottom: "unset" };
    const pageZoom = window.pageZoom ?? 1;
    switch (pos) {
        case "leftTop":
            position.top = `${offset.yoffset * pageZoom}px`;
            position.left = `${offset.xoffset * pageZoom}px`;
            break;
        case "rightTop":
            position.top = `${offset.yoffset * pageZoom}px`;
            position.right = `${offset.xoffset * pageZoom}px`;
            break;
        case "leftBottom":
            position.bottom = `${offset.yoffset * pageZoom}px`;
            position.left = `${offset.xoffset * pageZoom}px`;
            break;
        case "rightBottom":
            position.bottom = `${offset.yoffset * pageZoom}px`;
            position.right = `${offset.xoffset * pageZoom}px`;
            break;
    }
    return position;
};
