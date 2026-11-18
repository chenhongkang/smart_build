type IPosStyle = { top: string; left: string; right: string; bottom: string };
export const getPosition = (pos: "leftTop" | "rightTop" | "leftBottom" | "rightBottom", offset: { xoffset: number; yoffset: number }): IPosStyle => {
    const position: IPosStyle = { top: "unset", left: "unset", right: "unset", bottom: "unset" };
    const pageZoom = 1;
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

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, keyPointConfig, developer } = reduceConfig(config.configuration);
    for (let obj of [common, keyPointConfig]) {
        for (let key in obj) {
            if (obj[key] === "true") {
                obj[key] = true;
            } else if (obj[key] === "false") {
                obj[key] = false;
            }
        }
    }

    const { dataWay, relativePos, xoffset, yoffset, playTime, arrow } = common;

    const {
        showKeyPointList,
        keyrelativePos,
        keyxoffset,
        keyyoffset,
        width,
        height
    }: {
        showKeyPointList: boolean;
        keyrelativePos: "leftTop" | "rightTop" | "leftBottom" | "rightBottom";
        keyxoffset: number;
        keyyoffset: number;
        width: number;
        height: number;
    } = keyPointConfig;
    const commonConfig = {
        dataWay,
        playTime,
        arrow,
        showKeyPointList,
        style: {
            ...getPosition(relativePos, { xoffset, yoffset })
        },
        keyStyle: {
            width: `${width}px`,
            height: `${height}px`,
            ...getPosition(keyrelativePos, { xoffset: keyxoffset, yoffset: keyyoffset })
        }
    };

    const advancedConfig = {
        ...developer
    };

    return {
        layer,
        commonConfig,
        advancedConfig
    };
}
