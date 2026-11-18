import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, assignIn, forEach, isEmpty, debounce, mergeWith, isEqual } from "lodash-es";
import { getLegendPosition, getRgbaPointOne, getDynamicData, getStaticData, compareLowerCase } from "@/common/utils/function";
import * as echarts from "echarts";
import { getConfigs } from "./utils/get-config";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class ChartLayer extends Mixins(MapLayerBase) {
    @Prop({ default: () => ({}) }) popupPara!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    // 默认不加显示，只在被加载一次后显示
    actived: boolean = this.$route.name !== "view";

    oldConfig: any = undefined;

    cardData: any = {};

    option: any = {
        color: [],
        tooltip: {
            show: true
        },
        grid: {
            containLabel: true
        },
        xAxis: [],
        yAxis: [],
        series: [],
        legend: {}
    };

    type: string = "bar";
    tempConfig: any = undefined;

    static defaultOption: any = {
        color: [],
        tooltip: {
            show: true
        },
        grid: {
            containLabel: true
        },
        xAxis: [],
        yAxis: [],
        series: [],
        legend: {}
    };

    get layerName() {
        return `wukong-${this.id}`;
    }

    created() {
        this.onEventBus();
    }

    // 会和data一起发生改变
    @Watch("config", { immediate: true, deep: true })
    onConfig(nv: any) {
        if (isEqual(nv, this.oldConfig)) return;
        this.oldConfig = cloneDeep(nv);
        this.tempConfig = getConfigs(this.config);
        this.type = this.tempConfig.type;
        if (!this.isValidData()) return;
        this.updateOptions();
        if (!this.actived) return;
        this.debouncedShowLayer();
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.pageLayerRequest) this.fetchData(nv);
    }

    @Watch("cardData", { immediate: true })
    watchCardData() {
        if (!this.isValidData()) {
            this.$message.warn("没有数据！", 1);
            return;
        }
        this.updateSeries();
        // 刷新配置
        this.updateOptions();
        if (!this.actived) return;
        if (!this.isShow && this.isViewMode) {
            return;
        }
        this.debouncedShowLayer();
    }

    isValidData() {
        if (!this.cardData) return false;
        // 数组
        if (Array.isArray(this.cardData)) {
            // 空
            if (this.cardData?.length === 0) return false;
            if (this.cardData[0]?.data && this.cardData[0]?.data?.length == 0) return false;
        }
        return true;
    }

    debouncedShowLayer: Function = debounce(this.showLayer, 600);

    showLayer() {
        if (!this.option) return;
        // data, grid
        // type: bar pie
        // console.log("showLayer");
        const options = cloneDeep(this.option);
        options.id = this.layerName;
        if (this.type === "bar") {
            this.emap.addBarChart(options);
        } else {
            delete options.grid;
            delete options.xAxis;
            delete options.yAxis;
            this.emap.addChart4(options, { lazyUpdate: true, silent: true });
        }
    }

    removeLayer() {
        this.emap.clearAllGraphics();
    }

    checkDefault(type: string): void {
        if (isEmpty(this.option.series)) {
            this.option.series = [{ name: "", type: type, data: [] }];
        }
        if (type === "pie") return;

        if (isEmpty(this.option.xAxis)) {
            this.option.xAxis = [
                {
                    type: "category",
                    data: [],
                    nameGap: 5,
                    axisLabel: {
                        color: "#fff",
                        fontSize: 12
                    }
                }
            ];
        }
        if (isEmpty(this.option.yAxis)) {
            this.option.yAxis = [
                {
                    type: "value",
                    axisLabel: {
                        color: "#fff",
                        fontSize: 12
                    }
                }
            ];
        }
    }

    updateOptions() {
        this.removeLayer();
        if (isEmpty(this.tempConfig)) return;
        const config = this.tempConfig;
        const {
            xAxis,
            yAxis,
            themeColor,
            showLabel,
            labelColor,
            labelFontWeight,
            labelFontSize,
            labelFontFamily,
            showLegend,
            legendOrient,
            legendColor,
            legendFontWeight,
            legendFontSize,
            legendFontFamily,
            legendPosition,
            chart,
            grid
        } = config.chartOptions;
        const { type, size, title } = config;
        const isPie = type === "pie";
        this.option.title = {
            show: title.show,
            text: title.name,
            left: "center",
            top: 0,
            textStyle: {
                fontSize: 14,
                color: "#fff"
            }
        };
        this.option.legend = assignIn(this.option.legend, {
            show: showLegend,
            orient: legendOrient,
            textStyle: {
                color: legendColor,
                fontWeight: legendFontWeight,
                fontSize: legendFontSize,
                fontFamily: legendFontFamily
            },
            ...(isPie ? {} : { itemWidth: 0, itemHeight: 0 }),
            ...getLegendPosition(legendPosition)
        });

        switch (this.option.legend.top) {
            case "top":
                this.option.grid.top = "15%";
                this.option.grid.bottom = "5%";
                break;
            case "bottom":
                this.option.grid.top = "5%";
                this.option.grid.bottom = "15%";
                break;
        }

        this.checkDefault(type);

        const sortedThemeColor = [...themeColor]?.sort((a: any, b: any) => a.result - b.result);
        const colorArray = sortedThemeColor?.map((g: any) => g.color);
        const colorThresholdArray = sortedThemeColor?.map((g: any) => g.result);
        this.option.color = colorArray;
        this.option.grid = assignIn(this.option.grid, {
            width: size.width,
            height: size.height,
            left: grid.left,
            right: grid.right,
            top: grid.top,
            bottom: grid.bottom
        });
        if (!isPie) {
            this.option.xAxis.forEach((item: any) => {
                assignIn(item, {
                    show: xAxis.show,
                    axisLine: {
                        show: xAxis.show
                    },
                    axisLabel: {
                        fontFamily: xAxis.fontFamily,
                        rotate: xAxis?.axisLabelRotate,
                        fontSize: xAxis.axisLabelFontSize,
                        fontWeight: xAxis.axisLabelFontWeight,
                        color: xAxis.axisLabelColor,
                        interval: xAxis.interval
                    }
                });
            });

            this.option.yAxis.forEach((item: any) => {
                assignIn(item, {
                    show: yAxis.show,
                    min: this.option.ymin,
                    max: this.option.ymax,
                    axisLine: {
                        show: yAxis.axisLineShow
                    },
                    splitLine: {
                        show: yAxis.splitLineShow,
                        lineStyle: {
                            color: yAxis.splitLineColor,
                            width: yAxis.splitLineWidth
                        }
                    },
                    splitArea: {
                        show: yAxis.splitAreaShow,
                        areaStyle: {
                            color: yAxis.splitAreaColor
                        }
                    },
                    axisLabel: {
                        fontFamily: yAxis.fontFamily,
                        fontSize: yAxis.axisLabelFontSize,
                        fontWeight: yAxis.axisLabelFontWeight,
                        color: yAxis.axisLabelColor
                    }
                });
            });
        }
        this.option.series?.forEach((item: any, index: number) => {
            item.itemStyle = {};
            const palette = cloneDeep(colorArray);
            if (isPie) {
                // 使用高来调整饼图外半径
                item.radius = size.width >= size.height ? Math.floor(size.height / 2) : [Math.floor(size.width / 2), Math.round(size.height / 2)];
            }

            if (chart.gradient) {
                //饼状图、柱状图
                item.itemStyle = this.updateGradient(item, colorThresholdArray, palette);
            } else if (!isPie) {
                //柱状图
                item.itemStyle.color = function(...args: any[]) {
                    const params = args[0];
                    let idx = colorThresholdArray.findIndex((ct: any) => params.value <= ct);
                    if (idx == -1) {
                        idx = colorThresholdArray.length - 1;
                    }
                    return palette[idx];
                };
            }
            item.label = assignIn(item.label, {
                show: showLabel,
                color: labelColor,
                fontWeight: labelFontWeight,
                fontSize: labelFontSize,
                fontFamily: labelFontFamily,
                position: "top"
            });
        });
    }

    fetchData(nv: any) {
        if (compareLowerCase(nv?.type, "StaticData")) {
            this.cardData = getStaticData(nv, { ...this.popupPara, ...this.paramInteraction });
        } else if (compareLowerCase(nv?.type, "DynamicData")) {
            getDynamicData({
                that: this,
                data: nv,
                para: { ...this.popupPara, ...this.paramInteraction },
                cb: (resData: any, responseData: any) => {
                    this.cardData = resData;
                    this.responseData = responseData;
                }
            });
        }
    }

    updateGradient(item: any, colorThresholdArray: any, colorPalette: any) {
        return assignIn({}, item.itemStyle, {
            color: (...args: any[]) => {
                const params = args[0];
                let idx = colorThresholdArray.findIndex((ct: any) => params.value <= ct);
                if (idx == -1) {
                    idx = colorThresholdArray.length - 1;
                }
                const color = colorPalette[idx];
                return new echarts.graphic.LinearGradient(0, 1, 0, 0, [
                    { offset: 0, color: getRgbaPointOne(color, 0.2) },
                    { offset: 1, color: getRgbaPointOne(color, 1) }
                ]);
            }
        });
    }

    updateSeries() {
        if (isEmpty(this.option)) return;
        let dataList: any = cloneDeep(this.cardData);
        let cdata = dataList[0];
        let geoCoordinateList: any = {};
        let seriesList: Array<any> = [];
        this.option.series = [];
        const isBar = this.type === "bar";
        this.option.ymax = cdata?.ymax;
        this.option.ymin = cdata?.ymin;
        forEach(cdata?.data, (item: any, idx: number) => {
            let series: any = {
                name: item.name,
                type: this.type,
                // barWidth: "12",
                data: item?.value || []
            };

            seriesList[idx] = cloneDeep(series);

            // 坐标
            geoCoordinateList[item.name] = cloneDeep(item.coordinate);
        });

        if (isBar) {
            let xAxisList = cloneDeep(this.option.xAxis);
            this.option.legend.data = [];
            forEach(cdata?.data, (item: any, idx: number) => {
                // 柱状图的图例应为每个series的name，但是在此处无意义
                this.option.legend.data[idx] = {
                    name: item?.name || ""
                };
                if (!xAxisList[idx]) {
                    xAxisList[idx] = {};
                }
                xAxisList[idx].data = item.value?.map((g: any) => g.name) || [];
            });
            this.option.xAxis = xAxisList;
        }

        this.option = assignIn(cloneDeep(this.option), {
            geoCoord: geoCoordinateList,
            series: seriesList
        });
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.emap.showLayer(this.layerName);
    }

    hideActiveLayer() {
        this.emap.hideLayer(this.layerName);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        //active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    paramInteraction = {};

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    this.layerControl(active);

                    // eslint-disable-next-line prefer-rest-params
                    if (active) {
                        // 默认不加载
                        if (!this.actived) {
                            this.actived = true;
                        }
                        if (this.needReload()) {
                            this.fetchData(this.data);
                        } else {
                            this.showLayer();
                        }
                    } else {
                        this.clearDataTimer();
                        this.removeLayer();
                    }
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                    }
                },
                this
            );
        });
    }

    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => { style: { width: string; height: string; left: string; top: string; zIndex: any }; title: any };
}

ChartLayer.staticData = {};
ChartLayer.staticConfig = {};
ChartLayer.getConfigs = getConfigs;
export default ChartLayer;
