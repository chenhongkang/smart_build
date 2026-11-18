import { getPicUrl, hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, common, baseStyle, advStyle } = reduceConfig(config.configuration);
    const { zoom } = common;
    const { wallType, baseColor, height, heightOffset, edgeSampleDensity, alphaFactor, textureUrlType, texture, textureUrl } = baseStyle;
    const { animationEnable, animationDuration, laserColor, laserIntensity, laserWidthPercent, clampToGround } = advStyle;

    let imageUrl;
    if (wallType === "texture") {
        imageUrl = textureUrlType === "uploadFromLocal" ? getPicUrl(texture) : getPicUrl(textureUrl);
    }

    const options = {
        styleMapping: {
            default: {
                baseColor: hexToRgbA(baseColor),
                texture: imageUrl,
                heightOffset,
                height,
                edgeSampleDensity,
                alphaFactor
            }
        },
        advSettings: {
            asynConstruction: true,
            wallType,
            animationEnable,
            animationDuration,
            laserColor: hexToRgbA(laserColor),
            laserIntensity,
            laserWidthPercent,
            clampToGround
        }
    };
    return { layer, options, zoom };
}
