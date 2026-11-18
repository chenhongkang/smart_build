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
    let { layer, pointStyle, highlightStyle, useClusterStyle, clusterNum, textStyle, other, developer } = reduceConfig(config.configuration);
    const { symbolUrl, scale, pointAnchor, styleType, conditionField, styleList } = pointStyle;
    const { clusterEnabled, singleClusterEnabled, clickToExpand, useCustomStyle, symbolUrlCluster, scaleCluster, critical, cluterAnchor } = useClusterStyle;
    const { fillColor, fontSize } = clusterNum;
    const { zoom, clusterDistance, isClickZoom, focusZoomLevel, minZoom, maxZoom } = other;
    const { textEnabled, textField, textColor, textfontSize, fontWeight, textBgEnabled, bgColor } = textStyle;
    const { highlightEnabled, url, scale: highlightScale } = highlightStyle || {};
    let textStyleCache: any = undefined;
    const bgSetting = developer.code.textbackGround || {};
    if (textEnabled && textField) {
        textStyleCache = {
            enable: true,
            labelField: textField,
            fontSize: `${textfontSize}px`,
            fontWeight: fontWeight,
            color: textColor,
            backGround: {
                enable: textBgEnabled === "show",
                backgroundColor: bgColor,
                ...bgSetting
            }
        };
    }
    let contitionStyle: any = null;
    if (styleType === "condition" && conditionField) {
        const list = styleList[0].list;
        const styles: any = [];
        list.forEach((element: any) => {
            const { symbolUrl, scale, value } = element;
            if (!symbolUrl || !value) {
                return;
            }
            styles.push({
                value,
                symbolUrl: getPicUrl(symbolUrl),
                scale
            });
        });
        contitionStyle = {
            fieldName: conditionField,
            styles
        };
    }
    return {
        layer,
        commonSettings: {
            zoom: zoom === "open",
            anchor: pointAnchor,
            idKey: developer.code.keyIdFiled || "id",
            minZoom,
            maxZoom
        },
        clusterConfig: {
            enable: clusterEnabled,
            singleClusterEnabled: singleClusterEnabled === true,
            clickToExpand: clickToExpand === true,
            useCustomStyle,
            symbolUrl: symbolUrlCluster ? getPicUrl(symbolUrlCluster) : "",
            scale: scaleCluster,
            maxZoom: critical,
            textColor: fillColor,
            fontSize,
            clusterDistance,
            anchor: cluterAnchor
        },
        markStyle: {
            symbolUrl: symbolUrl ? getPicUrl(symbolUrl) : "",
            scale
        },
        highlightStyle:
            highlightEnabled === true && typeof url === "string" && url.trim()
                ? { url: getPicUrl(url.trim()), scale: typeof highlightScale === "number" && Number.isFinite(highlightScale) && highlightScale > 0 ? highlightScale : 1 }
                : undefined,
        textStyle: textStyleCache,
        contitionStyle,
        other: {
            keyIdFiled: developer.code.keyIdFiled || "id",
            isClickZoom,
            focusZoomLevel
        }
    };
}
