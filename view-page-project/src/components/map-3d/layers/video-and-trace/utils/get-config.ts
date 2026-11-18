import { getPicUrl, hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

function getTraceOption() {
    return {
        firstViewOpt: {
            firstViewEnabled: false, // 是否使用第一人称
            headingOffset: -90,
            pitch: -40,
            range: 2000
        },
        commonOpt: {
            zoom: false,
            tickCallback: null
        },
        packetOpt: {
            multiplier: 1.1, // 动画播放速度
            shouldAnimate: false, // 动画是否开始，或者停止;不播放动画，根据视频进度来移动位置
            distanceThreshold: 0.1, // 用来判断距离过近点得阈值，米；相距小于该值得两点被判定为相似点，可能会被合并
            range: "CLAMPED", // 动画达到终点时时钟的表现；UNBOUNDED：时钟继续计时；CLAMPED：时钟停止；LOOP_STOP：时钟回到起点
            id: "videoTrace", // 图层id
            keepAnimation: true
        },
        posOpt: {
            lonKey: "x", // 经度关键字
            latKey: "y", // 纬度关键字
            timeKey: "time", // 时间关键字
            zKey: "z", // 时间关键字
            height: 1, // 一般位置的高度
            polylineHeightOffset: -0.1
        },
        enabledLabel: false,
        labelOpt: {
            enabledLabel: true,
            textLabel: "",
            text: "",
            fontLabel: "",
            font: 30,
            fillColorLabel: "",
            fillColorString: "rgba(255,255,0,1)",
            outlineColorStringLabel: "",
            outlineColorString: "rgba(0,255,0,1)",
            showBackground: true,
            backgroundColorStringLabel: "",
            backgroundColorString: "rgba(50,50,50,1)",
            backgroundPaddingLabel: "",
            backgroundPaddingX: 7,
            backgroundPaddingY: 5,
            backgroundPadding: [7, 5]
        },
        enabledModel: true, // 是否添加model，以及模型配置项
        modelOpt: {
            modelTypeLabel: "",
            modelType: "drone",
            scaleLabel: "",
            scale: 5,
            semiAxisLabel: "",
            semiMajorAxis: 10,
            semiMinorAxis: 10,
            ellipseColorStringLabel: "",
            ellipseColorString: "#FFFF00FF",
            keepUp: true // 保持模型方向
        },
        enabledPath: true, // 已走轨迹线
        pathOpt: {
            colorString: "rgba(51, 204, 255, 1)",
            width: 6
        },
        enabledPolyline: false, // 迹线
        polylineOpt: {
            colorString: "rgba(255, 155, 0, 1)",
            width: 2,
            clampToGround: false
        },
        enabledEllipse: false, // 底座显示
        ellipseOpt: {
            semiMajorAxis: 20,
            semiMinorAxis: 20,
            colorString: "rgba(255,255,0,1)"
        },
        enabledArrow: false, // 指示线显示
        arrowOpt: {
            imgName: "arrow.png",
            semiMajorAxis: 3, // 长轴半径
            semiMinorAxis: 3, // 短轴半径
            height: 1, // 箭头高度
            heightReference: "NONE", // NONE || CLAMP_TO_GROUND || RELATIVE_TO_GROUND
            zIndex: 4,
            posOffset: 10, // 箭头向前的偏移量
            rotation: 180 // 箭头旋转角度
        },
        isDynamic: false,
        enabledEvent: false,
        eventOpt: {
            posPoints: [],
            posThreshold: 10,
            posListener: null
        }
    };
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, traceSetting, panelSetting, developer, startPointStyle, routePointStyle, routeLineStyle } = reduceConfig(config.configuration);
    const { pathColorString, pathWidth, polylineColorString, polylineColorWidth } = traceSetting;
    const { bottomY, leftX } = panelSetting;
    const { xkServer, posOpt, flvUrl, aiUrl, userParams, showInfoPanel, showDownloadBtn, videoTypeControl } = developer.code;
    const traceStyle = getTraceOption();
    traceStyle.pathOpt.colorString = hexToRgbA(pathColorString);
    traceStyle.pathOpt.width = pathWidth;
    traceStyle.polylineOpt.colorString = hexToRgbA(polylineColorString);
    traceStyle.polylineOpt.width = polylineColorWidth;
    traceStyle.posOpt = posOpt;
    return {
        layer,
        traceOption: traceStyle,
        panelStyle: {
            left: leftX + "px",
            bottom: bottomY + "px"
        },
        backendServer: {
            xkServer,
            flvUrl,
            aiUrl: aiUrl || flvUrl
        },
        layerStyle: {
            startPointStyle,
            routePointStyle,
            routeLineStyle
        },
        userParams,
        showInfoPanel,
        showDownloadBtn,
        videoTypeControl
    };
}
