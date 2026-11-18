import { getPicUrl } from "@/common/utils/function";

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
    const { layer, normalStyle, textStyle, other, font } = reduceConfig(config.configuration);
    let layerLoadingEnable = false;
    return {
        layer: {
            name: layer.name
        },
        layerLoadingEnable,
        graphicStyle: {
            scale: normalStyle.scale,
            color: normalStyle.color,
            depth: normalStyle.depth,
            picSrc: normalStyle.uploadType === "localUpload" ? `${getPicUrl(normalStyle.localUploadImage)}` : `${getPicUrl(normalStyle.onlineMaterialUrl)}`
        },
        textStyle: `
            'font-size': ${textStyle?.textFontSize + "px"};
            'font-family': ${textStyle?.textFontFamily};
            'font-weight': ${textStyle?.textFontWeight};
            color: ${textStyle?.textColor};
            transform: translate(${textStyle?.transformX}px, ${textStyle?.transformY}px) scale(${textStyle?.scale})
        `,
        textShow: textStyle?.textShow,
        layerOptions: {
            awaken: other?.awaken === "open" // 被动唤醒
        }
    };
}
