import { hexToRgbA, getPicUrl } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, dataWay, general, normalStyle, selectedStyle, bloomStyle, other } = reduceConfig(config.configuration);
    const { zoom, idKey } = general;
    const { bloomEnabled, bloomIntensity } = bloomStyle;

    let {
        width,
        type, // 填充类型
        lineColor,
        texture, // 纹理图片地址
        textureUrl,
        textureUrlType,
        //选中效果参数
        fill: selectedColor,
        textureUrlTypeForFocus,
        duration,
        trailSize,
        trailColorString,
        dashLength
    } = normalStyle;

    if (selectedStyle) {
        selectedColor = selectedStyle.fill;
        texture = selectedStyle.selectedTexture;
        textureUrl = selectedStyle.selectedTextureUrl;
        textureUrlTypeForFocus = selectedStyle.textureUrlTypeForFocus;
    }

    let defaultStyle: any;
    if (type === "colorLine") {
        // 普通线
        defaultStyle = {
            styleType: "normal",
            color: hexToRgbA(lineColor)
        };
    } else if (type === "textureLine") {
        // 纹理线
        defaultStyle = {
            styleType: "texTrail",
            color: hexToRgbA(lineColor),
            texUrl: textureUrlType === "uploadFromLocal" ? getPicUrl(texture) : getPicUrl(textureUrl),
            alphaFactor: 1,
            depthTest: true
        };
    } else if (type === "trailLine") {
        // 流光线
        defaultStyle = {
            styleType: "shadeTrail",
            color: hexToRgbA(lineColor),
            trailColor: hexToRgbA(trailColorString),
            duration: duration,
            trailSize: trailSize
        };
    } else if (type === "dash") {
        // 虚线
        defaultStyle = {
            color: hexToRgbA(lineColor),
            dashLength: dashLength,
            styleType: "dash"
        };
    }
    defaultStyle.bloomEnabled = bloomEnabled;
    defaultStyle.bloomIntensity = bloomIntensity;

    return {
        layer: {
            name: layer.name
        },
        dataWay,
        usageID: Number.isInteger(general.layerUsageID) ? general.layerUsageID : null,
        zoom,
        opt: {
            dataSettings: {
                idKey
            },
            styleMapping: {
                default: defaultStyle,
                focus: {
                    color: hexToRgbA(selectedColor)
                }
            },
            advSettings: {
                width,
                clampToGround: true,
                guiEnabled: false,
                enableFeatureCombined: false,
                asynConstruction: true
            }
        },
        ...other?.config
    };
}
