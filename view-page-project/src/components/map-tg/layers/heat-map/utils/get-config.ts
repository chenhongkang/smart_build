import { getRgbaPointOne, getPicUrl, hexToRgbA } from "@/common/utils/function";
import { forEach } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    let { layer, style, color, maxData, common, other } = reduceConfig(config.configuration);
    // 样式
    const { heatType, transparency, height, radius } = style;
    // 配色
    const colorMin = exchangeColor(color.colorMin);
    const colorMax = exchangeColor(color.colorMax);
    // 参数
    let heatOpt = {
        ...style,
        color
    };
    // 通用
    let { zoom, autoLevel, coordType, coordTypeZ, maxValue, minValue } = common;
    common.zoom = typeof zoom === "boolean" ? zoom : zoom === "open";
    common.clear = true;
    common = { ...common, ...other?.config };
    // 热力图数据
    const jsonData = {
        id: "",
        name: "热力图",
        coordType,
        coordTypeZ,
        coordZ: height,
        type: heatType,
        alpha: transparency / 100,
        colorMax,
        colorMin,
        valueMax: Number(maxValue),
        valueMin: Number(minValue),
        radius,
        autoLevel,
        visible: true,
        data: null
    };
    // 顶峰点位
    const { iconName, iconScale, fillColor, labelScale, autoScale } = maxData;
    // 峰值点位数据
    const jsonPointData = {
        id: "",
        name: "峰值点图层",
        coordType,
        coordTypeZ,
        autoScale,
        visible: true,
        legends: [
            {
                name: "topPointStyle",
                color: fillColor,
                iconName,
                iconScale,
                labelScale
            }
        ],
        data: null
    };

    return { layer, heatOpt, maxData, common, jsonData, jsonPointData };
}

function exchangeColor(str: string) {
    let color: string = str || "";
    if (color.includes("rgb") || color.includes("rgba")) {
        color = changeRgbaToHex(color);
    }
    return color;
}

function changeRgbaToHex(str: string) {
    const colorArr = str.match(/(0\.)?\d+/g);
    const color = colorArr?.map((ele: any, index, array) => {
        if (index === array.length - 1) {
            return;
        }
        return Number.parseFloat(ele)
            .toString(16)
            .padStart(2, "0");
    });
    return `#${color?.join("")}`;
}
