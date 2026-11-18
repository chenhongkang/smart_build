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
    const { layer, dataWay, general, normalStyle, selectedStyle, hoverStyle } = reduceConfig(config.configuration);
    const { zoom, minZoom, maxZoom } = general;
    let { hoverEnabled, hoverLineColor, hoverShowBorder, hoverBorderRatio, hoverBorderColor } = hoverStyle;
    if (isNaN(Number(hoverBorderRatio)) || hoverShowBorder !== "showBorder") {
        hoverBorderRatio = 0;
    }
    hoverBorderRatio = hoverBorderRatio / 2 / 100;

    let {
        width,
        type, // 填充类型
        lineColor,
        textureType, // 纹理类型
        textureStyle, // 纹理样式
        textureColor,
        texture, // 纹理图片地址
        textureUrl,
        textureDensity, // 纹理密度
        texturePeriod, // 流动速度
        enableBorder,
        borderWidth,
        borderColor,
        textureUrlType,
        //选中效果参数
        fill: selectedColor,
        // lineWidth: selectedLineWidth,
        selectedTexture, // 纹理图片地址
        selectedTextureUrl,
        // enableSelectedLineBorder,
        // borderWidth: selectedBorderWidth,
        borderColor: selectedBorderColor,
        textureUrlTypeForFocus,
        reverse,
        showDirection,
        volumeDirectionSpeed,
        directionWidth,
        moveColorString,
        weak,
        weakRatio
    } = normalStyle;

    if (selectedStyle) {
        selectedColor = selectedStyle.fill;
        texture = selectedStyle.selectedTexture;
        textureUrl = selectedStyle.selectedTextureUrl;
        borderColor = selectedStyle.selectedBorderColor;
        textureUrlTypeForFocus = selectedStyle.textureUrlTypeForFocus;
    }

    let baseSetting: any;
    const hasBorder = enableBorder === "withBorder";
    const IsReverse = reverse === "enableReverse";
    const IsShowDirection = showDirection === "enableShowDirection";
    let outlineSetting = hasBorder
        ? {
              outlineColorString: hexToRgbA(borderColor),
              outlineWidth: borderWidth
          }
        : {};
    if (type === "colorLine") {
        // 纯色
        const _type = hasBorder
            ? "PolylineOutline" // 带边框的线
            : "polylineCustome"; // 纯色填充
        baseSetting = {
            type: "polylineCustome",
            lineColorString: hexToRgbA(lineColor),
            imageUrl: undefined
        };
    } else if (type === "textureLine") {
        if (textureType === "textureDefault") {
            baseSetting = {
                type: "polylineCustome", // 纹理线
                imageUrl: textureStyle,
                lineColorString: hexToRgbA(textureColor),
                mergeLineColor: true // 纹理颜色
            };
        } else {
            baseSetting = {
                type: "polylineCustome", // 图片纹理线
                imageUrl: textureUrlType === "uploadFromLocal" ? getPicUrl(texture) : getPicUrl(textureUrl)
            };
        }
        baseSetting.repeatX = textureDensity;
        baseSetting.period = texturePeriod;
    } else if (type === "volumeLine") {
        baseSetting = {
            type: "volume", // 体类型
            reverse: IsReverse,
            showDirection: IsShowDirection,
            lineColorString: hexToRgbA(lineColor),
            moveColorString: hexToRgbA(moveColorString),
            volumeDirectionSpeed: volumeDirectionSpeed,
            directionWidth: directionWidth,
            volumeRadius: width
        };
    }

    return {
        layer: {
            name: layer.name
        },
        dataWay,
        usageID: Number.isInteger(general.layerUsageID) ? general.layerUsageID : null,
        commonSetting: {
            zoom
        },
        visiblitySetting: {
            beginLevel: minZoom,
            endLevel: maxZoom
        },
        primitiveSetting: {
            lineWidth: width,
            isOutLineShow: hasBorder,
            ...baseSetting,
            ...outlineSetting
        },
        selectedSetting: {
            selectedColorString: hexToRgbA(selectedColor)
        },
        eventSetting: {
            activeChange: true,
            activeColorString: hexToRgbA(selectedColor),
            activeOutlineColorString: hexToRgbA(selectedBorderColor),
            activeImageUrl: textureUrlTypeForFocus === "uploadFromLocalForFocus" ? getPicUrl(selectedTexture) : getPicUrl(selectedTextureUrl),
            hoverEnabled,
            hoverColorString: hoverLineColor || "#FFFFFFFF",
            hoverOutlineColorString: hoverBorderColor || "#FFFFFFFF",
            hoverBorderRatio,
            weakDynamicEffect: weak,
            weakRatio: weakRatio
        }
    };
}
