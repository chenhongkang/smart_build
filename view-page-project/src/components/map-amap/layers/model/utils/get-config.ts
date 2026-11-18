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
    let { layer, modelStyle, other, developer } = reduceConfig(config.configuration);
    const { modelUrl, scale, xAngle, yAngle, zAngle } = modelStyle;
    const { threeUrl = "/static/amap/three.min.js", gltfLoaderUrl = "/static/amap/GLTFLoader.js" } = developer.code;

    const { zoom } = other;
    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            threeUrl: getPicUrl(threeUrl),
            gltfLoaderUrl: getPicUrl(gltfLoaderUrl)
        },
        modelSetting: {
            modelUrl: getPicUrl(modelUrl),
            rotation: {
                xAngle,
                yAngle,
                zAngle
            },
            scale
        },
        developer: developer.code
    };
}
