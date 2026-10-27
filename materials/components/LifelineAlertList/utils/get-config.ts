import { getPicUrl } from "@/common/utils/function";

function reduceConfig(config: any[]): any {
    if (!Array.isArray(config)) return {};
    return config.reduce((result, item) => {
        if (item.type) result[item.name] = item.value;
        else if (Array.isArray(item.value)) result[item.name] = reduceConfig(item.value);
        return result;
    }, {} as any);
}

export function getConfigs(config: { configuration: any[] }) {
    const { screen = {}, appearance = {}, bg = {} } = reduceConfig(config?.configuration || []);
    return {
        style: {
            position: "absolute", left: `${screen.x || 0}px`, top: `${screen.y || 0}px`,
            width: `${screen.width || 0}px`, height: `${screen.height || 0}px`,
        },
        view: {
            title: appearance.titleText,
            commonStyle: {
                fontFamily: appearance.titleFontFamily,
                fontSize: `${appearance.titleFontSize}px`,
                fontWeight: appearance.titleFontWeight,
                letterSpacing: `${appearance.titleLetterSpacing}px`,
                color: appearance.titleColor,
            },
            valueStyle: { color: appearance.valueColor },
            backgroundImgStyle: (() => {
                const image = bg.bgImageSource === "upload" ? bg.imageUrl : bg.onlineUrl;
                return image ? {
                    backgroundImage: `url(${getPicUrl(image)})`,
                    backgroundSize: bg.fit || "100% 100%",
                    backgroundRepeat: "no-repeat",
                } : {};
            })(),
        },
    };
}
