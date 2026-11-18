import { loadFontFamily } from "@/common/utils/function";
import { find } from "lodash-es";

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;
    return config.reduce((result, item) => {
        if (item.type) {
            if (item.name === "fontFamily") {
                let fontFamily = find(item.options, ["name", item.value]);
                loadFontFamily(fontFamily);
            }
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getConfigs(config: { configuration: any[] }): any {
    if (!config || !config.configuration) return {};
    let { layer, chartType, title, colorTheme, label, legend, chart, bgBottom, xAxis, yAxis, margin } = reduceConfig(config.configuration);
    return {
        layer,
        type: chartType.type,
        size: {
            width: chart?.width,
            height: chart?.height
        },
        bgBottom: bgBottom?.bottom,
        title: {
            name: title?.name,
            show: title.titleShow
        },
        chartOptions: {
            themeColor: colorTheme?.color,
            grid: {
                left: margin?.left,
                right: margin?.right,
                top: margin?.top,
                bottom: margin?.bottom
            },
            xAxis: {
                show: xAxis?.show,
                axisLabelFontWeight: xAxis?.axisLabelFontWeight,
                fontFamily: xAxis?.fontFamily,
                axisLabelRotate: xAxis?.axisLabelRotate,
                axisLabelFontSize: xAxis?.axisLabelFontSize,
                axisLabelColor: xAxis?.axisLabelColor,
                max: xAxis?.maxAxisLabelNum,
                interval: xAxis?.interval
            },
            yAxis: {
                show: yAxis?.show,
                axisLineShow: yAxis?.axisLine,
                axisLineWidth: yAxis?.axisLineWidth,
                axisLineColor: yAxis?.axisLineColor,
                splitLineShow: yAxis?.splitLine,
                splitLineWidth: yAxis?.splitLineWidth,
                splitLineColor: yAxis?.splitLineColor,
                splitAreaShow: yAxis?.splitArea,
                splitAreaColor: [yAxis?.splitAreaColor1, yAxis?.splitAreaColor2],
                axisLabelFontWeight: yAxis?.axisLabelFontWeight,
                fontFamily: yAxis?.fontFamily,
                axisLabelFontSize: yAxis?.axisLabelFontSize,
                axisLabelColor: yAxis?.axisLabelColor
            },
            showLabel: label?.show,
            numberPlaces: label?.numberPlaces,
            labelColor: label?.color,
            labelFontWeight: label?.fontWeight,
            labelFontSize: label?.fontSize,
            labelFontFamily: label?.fontFamily || undefined,
            showLegend: legend?.show,
            legendOrient: legend?.orient,
            legendColor: legend?.color,
            legendFontWeight: legend?.fontWeight,
            legendFontSize: legend?.fontSize,
            legendFontFamily: legend?.fontFamily || undefined,
            legendPosition: legend?.position,
            chart
        }
    };
}
