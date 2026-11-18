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
    let { layer, radarStyle } = reduceConfig(config.configuration);
    const { zoom, radius, pictureType, btnText, symbolUrl, duration } = radarStyle;
    const radar: any = {
        duration
    };
    let pictureUrl = symbolUrl;
    if (pictureType !== "custom") {
        pictureUrl = `./static/images/${pictureType}.png`;
    }
    radar.imageUrl = getPicUrl(pictureUrl);

    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            radius,
            radar
        },
        btnSetting: {
            btnText
        }
    };
}
