// @ts-nocheck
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
    let { layer, common, other } = reduceConfig(config.configuration);

    const { relativePos, xoffset, yoffset, backgroundColor, iconColor, iconSize, width, height } = common;
    let itemStyle = { fontSize: `${iconSize}px`, color: hexToRgbA(iconColor) };

    return {
        layer,
        screen: {
            width,
            height,
            x: xoffset,
            y: yoffset,
            pos: relativePos
        },
        style: {
            width: `${width}px`,
            height: `${height}px`,
            backgroundColor: hexToRgbA(backgroundColor),
            ...getPosition(relativePos, { xoffset, yoffset })
        },
        itemStyle
    };
}

function getPosition(pos: "leftTop" | "rightTop" | "leftBottom" | "rightBottom", offset: { xoffset: number; yoffset: number }) {
    const position = { top: "unset", left: "unset", right: "unset", bottom: "unset" };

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
}
