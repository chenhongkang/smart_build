import { getPicUrl } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    const { layer, common, developer } = reduceConfig(config.configuration);
    let { height, texture, textureUrl, flowSpeed, wallColorString, zoom, textureUrlType } = common;
    if (typeof common.height !== "number") {
        common.height = 200;
    }
    const imageUrl = textureUrlType === "uploadFromLocal" ? getPicUrl(texture) : getPicUrl(textureUrl);
    return { layer, height, flowSpeed, wallColorString, zoom, imageUrl };
}
