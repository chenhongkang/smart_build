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
    let { screen, base, center, layers, layerMenus } = reduceConfig(config.configuration);
    return {
        ...screen,
        ...base,
        style: {
            width: base?.width || screen?.width + "px",
            height: base?.height || screen?.height + "px",
            left: base?.x || screen?.x + "px",
            top: base?.y || screen?.y + "px"
        },
        base,
        center,
        ...layers,
        ...layerMenus,
        bgStyle: {
            isShowBG: base?.showBottomBg === "show",
            isShowGrid: base?.showGrid === "show",
            sizeMode: base?.bgSizeMode === "fixed" ? "fixed" : "auto",
            fixedSize: Number.isFinite(Number(base?.bgFixedSize)) && Number(base?.bgFixedSize) > 0 ? Number(base.bgFixedSize) : 100,
            autoPadding:
                base?.bgAutoPadding !== undefined && base?.bgAutoPadding !== "" && Number.isFinite(Number(base.bgAutoPadding)) && Number(base.bgAutoPadding) >= 0 ? Number(base.bgAutoPadding) : 10,
            mode: base?.bgMode === "image" ? "image" : "color",
            tintColor: base?.bgTintColor || "#0a1626",
            imageUrl: getPicUrl(base?.bgImageUrl) || ""
        }
    };
}
