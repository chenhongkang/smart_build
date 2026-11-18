import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, isBoolean, mergeWith, forEach, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { getMigrationLineV26Options } from "./utils/mapv26";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class MigrationLineXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    renderRevision: number = 0;
    renderQueue: Promise<any> = Promise.resolve();
    openedPopups: any[] = [];

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    get layerName() {
        return `wukong-MigrationLine2d-${this.id}`;
    }

    get gisLayerName() {
        return `chartLayer${this.layerName}`;
    }

    get options() {
        return { ...getConfigs(this.config) };
    }

    get effect() {
        return this.options?.effect;
    }

    get itemStyle() {
        return this.options?.itemStyle;
    }

    get commonStyle() {
        return this.options?.commonStyle;
    }

    get developer() {
        return this.options?.developer;
    }

    get textField() {
        return this.options?.textField;
    }

    get conditionField() {
        return this.options?.conditionField || "";
    }

    get conditionStyles() {
        return this.options?.conditionStyles || [];
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (!this.isShow && this.isViewMode && (this.isMapv26 || this.init)) {
            if (this.isMapv26) this.init = false;
            return;
        }
        if (this.isMapv26) {
            this.showMigrationLineMapv26();
        } else {
            this.showPolylineMoveMap();
        }
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    dealData() {
        let dataCache: Array<any> = [];
        let infoOpts: any = cloneDeep(this.developer?.code) || {};
        for (const key in infoOpts) {
            infoOpts[key]["data"] = [];
        }
        let geoCoord: any = {};
        this.cardData.forEach((item: any, index: number) => {
            if (!item.startPoint || !item.endPoint) {
                console.warn("迁徙线数据格式不对");
                return;
            }
            const startName = item.startName || `startPoint${index}`;
            const endName = item.endName || `endPoint${index}`;
            geoCoord[startName] = cloneDeep(item.startPoint);
            geoCoord[endName] = cloneDeep(item.endPoint);
            let labelText = this.textField && item[this.textField] ? item[this.textField] : "";
            if (item.customStyle && infoOpts[item.customStyle]) {
                infoOpts[item.customStyle]["data"].push([{ name: startName, labelText: labelText, ...item }, { name: endName }]);
            } else {
                dataCache.push([{ name: startName, labelText: labelText, ...item }, { name: endName }]);
            }
        });

        let series = [];
        for (const key in infoOpts) {
            if (infoOpts[key]["data"].length > 0) {
                const customEffect = infoOpts[key]["effect"] || this.effect;
                const customItemStyle = infoOpts[key]["itemStyle"] || this.itemStyle;
                const seriesItem = {
                    type: "map",
                    hoverable: false,
                    mapType: "none",
                    data: [],
                    markLine: {
                        symbol: this.commonStyle.symbol,
                        symbolSize: this.commonStyle.symbolSize,
                        effect: cloneDeep(customEffect),
                        itemStyle: cloneDeep(customItemStyle),
                        smooth: this.commonStyle.smooth,
                        data: infoOpts[key]["data"]
                    }
                };
                series.push(seriesItem);
            }
        }
        if (dataCache.length > 0) {
            if (this.conditionField !== "" && this.conditionStyles.length > 0) {
                dataCache.forEach((item: any) => {
                    const conditionStyle = this.conditionStyles.find((it: { value: any }) => it.value === item[0][this.conditionField]);
                    const cItemStyle = cloneDeep(this.itemStyle);
                    const itemStyle = { ...cItemStyle.normal, ...conditionStyle };
                    const seriesItem = {
                        type: "map",
                        hoverable: false,
                        mapType: "none",
                        data: [],
                        markLine: {
                            symbol: this.commonStyle.symbol,
                            symbolSize: this.commonStyle.symbolSize,
                            effect: cloneDeep(this.effect),
                            itemStyle: { normal: itemStyle },
                            smooth: this.commonStyle.smooth,
                            data: [item]
                        }
                    };
                    series.push(seriesItem);
                });
            } else {
                const seriesItem = {
                    type: "map",
                    hoverable: false,
                    mapType: "none",
                    data: [],
                    markLine: {
                        symbol: this.commonStyle.symbol,
                        symbolSize: this.commonStyle.symbolSize,
                        effect: cloneDeep(this.effect),
                        itemStyle: cloneDeep(this.itemStyle),
                        smooth: this.commonStyle.smooth,
                        data: dataCache
                    }
                };
                series.push(seriesItem);
            }
        }

        return { geoCoord, series };
    }

    dealOptions() {
        const datas = this.dealData();
        const option = {
            backgroundColor: this.commonStyle.backgroundColor,
            title: {
                show: false
            },
            tooltip: {
                show: false
            },
            legend: {
                show: false,
                selectedMode: "single",
                data: []
            },
            geoCoord: datas.geoCoord,
            series: datas.series
        };
        return option;
    }

    clickCb(info: any) {
        const attrs = info[0];
        const mapPoint = attrs.event.mapPoint;
        const name = attrs.name;
        const point = {
            layerType: "MigrationLine2d",
            layerName: this.layerName,
            ...attrs.data
        };
        point.x = mapPoint.x;
        point.y = mapPoint.y;
        point.name = name;
        this.dispatchInteraction(point);
    }

    clickMapv26(info: any) {
        const point = {
            layerType: "MigrationLine2d",
            layerName: this.layerName,
            ...info.attributes,
            x: info.coordinate?.[0],
            y: info.coordinate?.[1],
            name: info.attributes?.startName || info.id
        };
        this.dispatchInteraction(point);
    }

    dispatchInteraction(point: any) {
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => {
            if (!this.openedPopups.some(popup => popup.id === item.id)) this.openedPopups.push(item);
            this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item));
        });
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    showPolylineMoveMap() {
        this.emap.addChart2d(this.dealOptions(), this.commonStyle.zoom, this.clickCb, this.layerName, 0, 24);
        this.init = true;
    }

    showMigrationLineMapv26() {
        const revision = ++this.renderRevision;
        // 基类的数据请求也会设置 init，地图图层需以实际渲染完成为准。
        this.init = false;
        const options = getMigrationLineV26Options(this.config, this.cardData);
        this.renderQueue = this.renderQueue
            .catch(() => undefined)
            .then(async () => {
                if (revision !== this.renderRevision || (<any>this)._isDestroyed) return;
                if (!options.lines.length) {
                    await this.emap.removeMigrationLineLayer(this.layerName);
                    if (revision === this.renderRevision) this.init = false;
                    return;
                }
                await this.emap.showMigrationLineLayer(this.layerName, { ...options, onClick: (info: any) => this.clickMapv26(info) });
                if (revision === this.renderRevision && !(<any>this)._isDestroyed) this.init = true;
            })
            .catch((error: any) => {
                if (revision === this.renderRevision) this.init = false;
                console.error("迁徙线图层加载失败", error);
            });
    }

    clear() {
        if (this.isMapv26) {
            ++this.renderRevision;
            this.init = false;
            this.renderQueue = this.renderQueue
                .catch(() => undefined)
                .then(() => this.emap.removeMigrationLineLayer(this.layerName))
                .catch((error: any) => console.error("迁徙线图层移除失败", error));
        } else {
            this.emap.removeLayer(this.gisLayerName);
        }
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearOther() {
        const popupList = [...this.openedPopups, ...this.getPopupList({})];
        this.openedPopups = [];
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        // 顺带修复显隐不生效问题
        if (!this.init || this.needReload()) {
            this.getData(this.data, this.paramInteraction);
        } else if (this.isMapv26) {
            this.renderQueue = this.renderQueue
                .catch(() => undefined)
                .then(() => this.emap.changeLayerVisible(this.layerName, true))
                .catch((error: any) => console.error("迁徙线图层显示失败", error));
        } else {
            this.showPolylineMoveMap();
        }
    }
    hideActiveLayer() {
        // 如果不需要重新加载，也需要清除定时器
        if (this.isMapv26) {
            ++this.renderRevision;
            this.renderQueue = this.renderQueue
                .catch(() => undefined)
                .then(() => this.emap.changeLayerVisible(this.layerName, false))
                .catch((error: any) => console.error("迁徙线图层隐藏失败", error));
            this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        } else {
            this.clear();
        }
        this.clearOther();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        this.paramInteraction = {};
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.hideActiveLayer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.filterString = "";
        this.init = false;
        this.layerControl(this.isShow);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                },
                this
            );
        }
        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
        }
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearOther();
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

MigrationLineXZ2d.staticData = data;
MigrationLineXZ2d.staticConfig = settings;
MigrationLineXZ2d.staticInteraction = interaction;
MigrationLineXZ2d.getConfigs = getConfigs;

export default MigrationLineXZ2d;
