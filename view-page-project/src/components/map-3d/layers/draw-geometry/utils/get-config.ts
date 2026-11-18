import { hexToRgbA } from "@/common/utils/function";
export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, polygonStyle } = reduceConfig(config.configuration);
    return {
        layer,
        drawType: polygonStyle.drawType,
        continuous: polygonStyle.continuous === "open",
        polygonStyle: {
            color: rgbaToArray(hexToRgbA(polygonStyle.fillColor))
        }
    };
}

function rgbaToArray(color: any) {
    let arr = [];
    const str = color.slice(5);
    const str1 = str.slice(0, str.length - 1);
    arr = str1.split(",");
    arr[3] = parseFloat(arr[3]) * 255 + "";
    const intArray = arr.map((item: string) => parseInt(item));
    return intArray;
}
