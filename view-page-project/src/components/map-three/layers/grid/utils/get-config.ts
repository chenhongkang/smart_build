import { hexToRgbA } from "@/common/utils/function";

function getHexColor(color: string) {
    if (/^#[\da-f]{6}([\da-f]{2})?$/i.test(color || "")) return color.slice(0, 7);
    const rgba = /^rgba?\(([^)]+)\)$/.exec(color || "");
    if (!rgba) return color || "#ffffff";
    const channels = rgba[1].split(",").slice(0, 3).map(value => Math.max(0, Math.min(255, Number(value.trim()))));
    return `#${channels.map(value => Math.round(value).toString(16).padStart(2, "0")).join("")}`;
}

function getOpacity(color: string) {
    const hex = /^#[\da-f]{6}([\da-f]{2})?$/i.exec(color || "");
    if (hex) return hex[1] ? parseInt(hex[1], 16) / 255 : 1;
    const rgba = /^rgba?\(([^)]+)\)$/.exec(color || "");
    if (!rgba) return 1;
    const parts = rgba[1].split(",");
    return parts.length > 3 ? Math.max(0, Math.min(1, Number(parts[3].trim()))) : 1;
}

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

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

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    const { layer, dataWay, normalStyle, font, other } = reduceConfig(config.configuration);
    const { depth, gridColor, emissiveColor } = normalStyle;
    let layerLoadingEnable = false;
    return {
        layer: {
            name: layer.name
        },
        layerLoadingEnable,
        dataWay, //数据接入方式
        gridStyle: {
            depth,
            emissiveColor: getHexColor(emissiveColor)
                .slice(1)
                .match(/.{2}/g)!
                .map(channel => parseInt(channel, 16) / 255),
            emissiveOpacity: getOpacity(emissiveColor),
            color: getHexColor(gridColor),
            opacity: getOpacity(gridColor),
            fontStyle: {
                fontSize: font?.fontSize || 24,
                color: hexToRgbA(font?.fontColor || "#ffffff"),
                offsetZ: font?.fontOffsetZ ?? 1.2
            },
            config: other.config || {}
        },
        layerOptions: {
            awaken: other?.awaken === "open" // 被动唤醒
        }
    };
}
