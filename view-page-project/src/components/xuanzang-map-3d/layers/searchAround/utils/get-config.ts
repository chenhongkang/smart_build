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
    let { layer, style, others, developer } = reduceConfig(config.configuration);
    const { radius, topColor, bottomColor, height } = style;
    const domeOptions = {
        layerName: "dome_circle _testLayer",
        dataSettings: {
            data: [
                {
                    id: "1",
                    center: [],
                    radius: radius,
                    innerRadius: undefined // 不传默认采用redius
                }
            ]
        },
        styleMapping: {
            default: {
                domeType: "ringScan", // ringScan pureColor
                color: hexToRgbA(topColor),
                ringScan: {
                    riseTime: 3,
                    waitTime: 1
                }
            }
        },
        advSettings: {
            heightOffset: height,
            groupNames: ["domes"],
            guiEnabled: false,
            asynConstruction: true,
            minimumClock: 0,
            maximumClock: 360,
            minimumCone: 0,
            maximumCone: 90,
            stackPartitions: 64,
            slicePartitions: 64
        }
    };
    const circleOptions = {
        layerName: "circle_dock_testLayer",
        dataSettings: {
            data: [
                {
                    id: "1",
                    center: [],
                    radius: radius * 1.06
                }
            ]
        },
        styleMapping: {
            default: {
                color: hexToRgbA(bottomColor)
            }
        },
        advSettings: {
            heightOffset: height,
            groupNames: ["dock"],
            guiEnabled: false,
            clampToGround: true,
            asynConstruction: true
        }
    };
    let newConfig: any = {
        layer,
        domeOptions,
        circleOptions,
        others,
        developer
    };
    return newConfig;
}
