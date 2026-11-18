import { hexToRgbA } from "@/common/utils/function";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        result[item.name] = item.type ? item.value : reduceConfig(item.value);
        return result;
    }, {});
}

let layerUsageInfo: any = null;
function findLayerUsageInfo(config: Array<any>): any {
    if (!Array.isArray(config)) return;

    for (let item of config) {
        if (item.name === "layerUsageID") {
            layerUsageInfo = item.selected || item.options;
            break;
        } else {
            findLayerUsageInfo(item.value);
        }
    }
}

export function getConfigs(config: { configuration: any[] }) {
    if (!config || !config.configuration) return {};
    findLayerUsageInfo(config.configuration);
    const { layer, normalStyle, circleStyle, other, font } = reduceConfig(config.configuration);
    let layerLoadingEnable = false;
    return {
        layer: {
            name: layer.name
        },
        layerLoadingEnable,
        barStyle: normalStyle,
        fontShow: font?.show,
        fontStyleList: font?.styleTab.map((item: any, index: number) => {
            return {
                name: item[`column${index + 1}`]?.name,
                style: Object.entries({
                    "font-weight": item[`column${index + 1}`]?.fontWeight,
                    "font-family": item[`column${index + 1}`]?.fontFamily,
                    "font-size": item[`column${index + 1}`]?.fontSize + "px",
                    padding: "0 3px",
                    transform: `translate(${item[`column${index + 1}`].offsetX}px, ${item[`column${index + 1}`].offsetY}px)`,
                    ...(item[`column${index + 1}`]?.colorType === "normal"
                        ? {
                              color: item[`column${index + 1}`]?.color
                          }
                        : {
                              "background-image":
                                  item[`column${index + 1}`]?.gradientType === "radial"
                                      ? `radial-gradient(${item[`column${index + 1}`]?.gradientStart}, ${item[`column${index + 1}`]?.gradientEnd})`
                                      : `linear-gradient(to ${item[`column${index + 1}`]?.gradientType}, ${item[`column${index + 1}`]?.gradientStart} 0%, ${
                                            item[`column${index + 1}`]?.gradientStart
                                        } 30%, ${item[`column${index + 1}`]?.gradientEnd} 100%)`,
                              "background-clip": "text",
                              "-webkit-text-fill-color": "transparent"
                          }),
                    ...(item[`column${index + 1}`]?.shadowRadio === "shadowOpen"
                        ? {
                              filter: `drop-shadow(${item[`column${index + 1}`]?.shadowOffsetX}px ${item[`column${index + 1}`]?.shadowOffsetY}px ${item[`column${index + 1}`]?.shadowBlurRadius}px ${
                                  item[`column${index + 1}`]?.shadowColor
                              })`
                          }
                        : {})
                })
                    .map(([key, value]) => key + ":" + value)
                    .join(";")
            };
        }),
        fontBgStyle: Object.entries({
            height: font?.bgHeight + "px",
            padding: `${font?.paddingTop}px ${font?.paddingRight}px ${font?.paddingBottom}px ${font?.paddingLeft}px`,
            "border-radius": `${font?.borderRadioLT}px ${font?.borderRadioRT}px ${font?.borderRadioRB}px ${font?.borderRadioLB}px`,
            transform: `translate(${font?.offsetX}%, ${font?.offsetY}%)`,
            "background-color": font?.bgColor,
            // display: "flex",
            "justify-content": "space-between",
            "align-items": "center"
        })
            .map(([key, value]) => key + ":" + value)
            .join(";"),
        circleStyle,
        layerOptions: {
            awaken: other?.awaken === "open" // 被动唤醒
        }
    };
}
