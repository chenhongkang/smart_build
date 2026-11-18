import { hexToRgbA } from "@/common/utils/function";
import { filter } from "lodash-es";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};

    const { layer, developer } = reduceConfig(config.configuration);
    const devCode = developer?.code;

    const textStyle = {
        symbolUrl: devCode.symbolUrl || "images/point/record.png",
        scale: devCode.scale || 1.0,
        textBackground: false,
        padding: 0,
        borderShow: false,
        fontWeight: "normal",
        fillColor: "rgba(27,154,238, 1)",
        flashEnabled: false,
        fontFamily: "Helvetica",
        fontSize: 60,
        enableText: false,
        matchField: ""
    };

    const common = {
        zoom: devCode.zoom || false,
        clear: false,
        beginLevel: 0,
        endLevel: 24,
        scale: 1,
        neardis: 100,
        nearscale: 2,
        fardis: 2000,
        farscale: 1,
        duration: Number(devCode.duration) || 2,
        zoomLevel: Number(devCode.zoomLevel) || -1
    };

    const clusterStyle = {
        clusterEnabled: false
    };

    const depthSettings = {
        depthTestType: 0,
        thresholdDistance: 1000
    };

    const effectStyle = {
        effectEnabled: false
    };

    const modelOpt = {
        modelEnabled: devCode.modelEnabled || false,
        symbolName: devCode.modelSymbolName || "car"
    };

    return {
        layer: {
            name: layer.name
        },
        textStyle,
        common,
        clusterStyle,
        depthSettings,
        effectStyle,
        modelOpt,
        developer: devCode
    };
}
