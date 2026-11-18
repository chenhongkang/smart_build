import { getPicUrl } from "@/common/utils/function";
import { isNil } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getAnimationConfig(style: Record<string, any>) {
    const type = style.selectAnimationType;
    const config: Record<string, any> = { type, loop: true };
    if (type === "flash") {
        config.duration = style.flashDuration * 1000;
    } else if (type === "breath") {
        config.radius = style.breathRange;
    } else if (type === "position") {
        config.duration = style.jumpDuration * 1000;
        config.offset = style.jumpOffset;
    }
    return config;
}

function getSelectStyle(style: Record<string, any>) {
    if (!style) return {};
    const config: Record<string, any> = {
        enable: style.enableSelectStyle
    };
    if (!config.enable) {
        return config;
    }
    config.type = style.selectStyleType;
    if (config.type === "default") {
        config.scaleEnabled = style.selectScaleEnable === "scaleEnable";
        config.scaleFactor = style.selectScale;
        config.animationEnable = style.animationEnable === "useAnimation";
        if (config.animationEnable) {
            config.animation = getAnimationConfig(style);
            if (config.animation.animatedIcon) {
                config.animatedIcon = config.animation.animatedIcon;
            }
        }
    } else if (config.type === "picture") {
        const source = style.pictureSource;
        let imgUrl;
        if (source === "upload") {
            imgUrl = style.uploadImg;
        } else if (source === "library") {
            imgUrl = style.onlineImg;
        }
        imgUrl = getPicUrl(imgUrl);
        config.animatedIcon = !!(imgUrl && style.useAnimatedIcon === "true");
        if (style.pictureUsage === "overlayAnimation") {
            // 需要用animation
            config.animationEnable = true;
            config.animation = {
                type: "overlayImage",
                loop: true, // 避免缩放以后动画丢失
                imageUrl: imgUrl,
                offsetX: style.overlayImgOffsetX,
                offsetY: style.overlayImgOffsetY
            };
        } else {
            config.imgUrl = imgUrl;
        }
    }
    return config;
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, common, textStyle, uniteClusterStyle, clusterNum, textLabelStyle, selectStyle, developer, other, clusterStyle: pastClusterStyle } = reduceConfig(config.configuration);
    let option = {};
    let layerOption: any = {};
    let fullClusterStyle;
    //适配旧版的点位配置
    if (other) {
        const {
            zoom,
            beginLevel,
            endLevel,
            clusterDistance,
            isClickZoom,
            pointOffsetDistance,
            showLayerFocus,
            activateLayerRequest,
            awaken,
            focusMode,
            focusHighlight,
            zoomModel,
            focusZoomEnable,
            focusZoomLevel,
            focusAnimation,
            animate,
            initTime,
            minLevel,
            minScale,
            maxLevel,
            maxScale,
            autoZoomLevel
        } = other;
        let clickZoom: boolean = typeof isClickZoom === "boolean" ? isClickZoom : isClickZoom === "autoZoom";
        textStyle = {
            ...textStyle,
            ...textLabelStyle,
            angle: 0,
            labelZoomEnabled: textLabelStyle.textZoomEnabled === "show",
            family: textLabelStyle.fontFamily
        };
        fullClusterStyle = {
            ...pastClusterStyle,
            ...uniteClusterStyle,
            ...clusterNum,
            clusterDistance,
            clickShowSpiralPoint: uniteClusterStyle.clickShowSpiralPoint === "true" ? true : false
        };
        common = {
            zoom: typeof zoom === "boolean" ? zoom : zoom === "open",
            beginLevel,
            endLevel,
            isClickZoom: clickZoom,
            offsetDistance: pointOffsetDistance
        };
        const initAnimaiton = animate === "true" ? true : false;
        let scaleByLevel;
        if (!(isNil(minLevel) && isNil(maxLevel) && isNil(minScale) && isNil(maxScale))) {
            scaleByLevel = { min: { level: minLevel, scale: minScale }, max: { level: maxLevel, scale: maxScale } };
        }
        let animationConfig = null;
        const animationEnable = textStyle.animationEnable === "useAnimation";
        if (animationEnable) {
            animationConfig = getAnimationConfig(textStyle);
        }
        option = {
            singleSelected: true,
            layerMinZoom: beginLevel,
            layerMaxZoom: endLevel,
            initAnimaiton,
            initTime,
            scaleByLevel,
            animation: animationConfig,
            labelType: textLabelStyle.labelType,
            cavasLabelConfig: {
                letterSpacing: textLabelStyle.letterSpacing,
                enableGradient: textLabelStyle.enableGradient,
                gradientEndColor: textLabelStyle.gradientEndColor,
                enableShadow: textLabelStyle.enableShadow,
                shadowColor: textLabelStyle.shadowColor,
                shadowBlur: textLabelStyle.shadowBlur,
                shadowOffsetX: textLabelStyle.shadowOffsetX,
                shadowOffsetY: textLabelStyle.shadowOffsetY
            }
        };
        layerOption = { showLayerFocus, activateLayerRequest, awaken, focusMode, zoomModel, focusZoomEnable, focusZoomLevel, focusAnimation, autoZoomLevel };
    } else {
        fullClusterStyle = {
            ...pastClusterStyle,
            ...uniteClusterStyle,
            ...clusterNum
        };
    }
    return { layer, common, textStyle, selectStyle: getSelectStyle(selectStyle), developer: developer.code || {}, option, layerOption, clusterStyle: fullClusterStyle };
}
