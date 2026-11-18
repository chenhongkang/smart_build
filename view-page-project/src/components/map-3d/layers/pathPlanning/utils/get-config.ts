import { hexToRgbA } from "@/common/utils/function";
import { filter, cloneDeep, isBoolean } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, developer } = reduceConfig(config.configuration);
    const devCode = developer.code;
    const primitiveSetting = devCode.primitiveSetting ?? {};

    const lineOpt: any = {
        commonSetting: {
            zoom: true
        },
        visiblitySetting: {
            beginLevel: 0,
            endLevel: 24
        },
        primitiveSetting: {
            lineWidth: Number(primitiveSetting.lineWidth) || 4,
            isOutLineShow: false,
            type: "polylineCustome",
            lineColorString: primitiveSetting.lineColorString || "rgb(0,252,130)",
            heightOffset: Number(primitiveSetting.heightOffset) || 6
        },
        selectedSetting: {
            selectedColorString: "rgb(0,252,130)"
        },
        eventSetting: {
            activeChange: true,
            activeColorString: "rgb(0,252,130)",
            activeOutlineColorString: "rgb(0,252,130)",
            activeImageUrl: ""
        }
    };

    const pointOpt: any = {
        common: {
            zoom: false,
            clear: true,
            beginLevel: 0,
            endLevel: 24,
            neardis: 1000,
            nearscale: 0.6,
            fardis: 20000,
            farscale: 1,
            mouseClickEnabled: false,
            mouseOverEnabled: false,
            clampToGround: false
        },
        textStyle: {
            symbolUrl: "",
            scale: 1,
            enableText: false,
            textStyleLabel: "",
            fontStyleLabel: "",
            fillColor: "rgba(27,154,238, 1)",
            fontSize: 60,
            textStartLabel: "",
            textStartX: 0,
            textStartY: 0,
            lineLabel: "",
            matchFieldLabel: "",
            matchField: "data.field1",
            textBackground: false,
            padding: 0,
            backgroundFillColor: "rgba(27,154,238, 1)",
            borderShow: false,
            borderLineColor: "rgba(255,255,255, 1)",
            borderLineWidth: 2,
            borderRadius: 0
        },
        effectStyle: {
            effectEnabled: false,
            effect: "flashEnabled"
        },
        clusterStyle: {
            clusterEnabled: false,
            useCustomStyle: true,
            symbolUrl: "",
            scale: 1,
            fillColor: "rgba(255,255,255, 1)",
            fontSize: 28,
            textStartLabel: "",
            textStartX: 58,
            textStartY: 5,
            clusterClickFunction: "spreadAndZoom",
            clusterLimit: 1,
            threshold: 5,
            textBackground: false,
            padding: 0,
            backgroundFillColor: "rgba(27,154,238, 1)",
            borderShow: false,
            borderLineColor: "rgba(255,255,255, 1)",
            borderLineWidth: 2,
            borderRadius: 0
        }
    };

    return {
        layer: {
            name: layer.name
        },
        lineOpt,
        pointOpt,
        developer: devCode
    };
}
