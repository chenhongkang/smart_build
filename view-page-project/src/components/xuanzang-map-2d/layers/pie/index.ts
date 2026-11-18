import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith, isBoolean } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara, hexToRgbA } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CirclePieXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    loadData: any = []; //加载的点位数据
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    needFilter: boolean = false; //点位展示过滤

    infoWindowIds: any[] = [];
    renderRevision: number = 0;
    renderTask: Promise<void> = Promise.resolve();

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get other() {
        return this.config && getConfigs(this.config)?.other;
    }

    get layerName() {
        return `chartLayer${this.id}`;
    }

    get keyIdFiled() {
        return (this.config && getConfigs(this.config)?.other?.code?.id) || "id";
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.layerLoad() && this.isViewMode) {
            return;
        }
        this.addCircleChart();
    }

    layerLoad() {
        // needInteration=true时是被动聚焦，则不论图层显隐与否都需要展示数据
        return this.needInteration || this.isShow;
    }

    dealData() {
        let self = this;
        let cdata: Array<any> = cloneDeep(this.cardData);
        return cdata.map((item: any, index: number) => {
            let fieldArr = self.textStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue, objectID: item.id || `${index + 1}` };
        });
    }

    dealOptions() {
        let { color, minRadius, rangeRadius, showLabel, labelColor, fontWeight, fontSize, animationType, offsetX, offsetY } = this.textStyle;
        let { zoom, minZoom, maxZoom, normalLabel, tooltipNormalLabel } = this.other;
        color = hexToRgbA(color);
        labelColor = hexToRgbA(labelColor);
        let cdata = cloneDeep(this.cardData);
        const Func = Function;
        typeof normalLabel == "string" && (normalLabel = new Func(`return ${normalLabel}`)());
        if (tooltipNormalLabel && typeof tooltipNormalLabel == "string") {
            tooltipNormalLabel = new Func(`return ${tooltipNormalLabel}`)();
        }
        const showCircleEffect = animationType === "0" ? false : true;
        if (showLabel === "hide") {
            normalLabel = () => ``;
            tooltipNormalLabel = false;
        }
        const param: any = {
            zoom: typeof zoom === "boolean" ? zoom : zoom === "open",
            minRadius,
            rangeRadius,
            labelColor,
            normalLabel,
            tooltipNormalLabel,
            fontWeight,
            fontSize,
            showCircleEffect,
            offsetX,
            offsetY
        };
        return {
            data: cdata,
            color,
            param,
            minZoom,
            maxZoom
        };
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

    clickCb(featureInfo: any, legacyInfo?: any) {
        const idata = (Array.isArray(featureInfo) ? featureInfo : legacyInfo)?.[0]?.data;
        if (!idata) return;
        let point = { ...idata, ...idata?.attr };
        this.centerPoint(point);
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData);
            if (!this.infoWindowIds.includes(item.id)) this.infoWindowIds.push(item.id);
        });
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    addCircleChart(): void {
        const revision = ++this.renderRevision;
        let { data: idata, color, param, minZoom, maxZoom } = this.dealOptions();
        let positions: Array<any> = (this.loadData = cloneDeep(idata));
        if (this.needFilter) {
            positions = this.loadData.filter((p: any) => p[this.keyIdFiled] == this.paramInteraction?.id);
            param.zoom = false; //元素聚焦时-数据经过过滤时不zoom
        }
        if (positions.length === 0) {
            this.needInteration = false;
            this.removeCircleChart();
            this.init = !this.isMapv26;
            return;
        }
        const addChart = () => this.emap.addCircleChart(this.name, positions, color, param, this.id, minZoom, maxZoom, (info: any, legacyInfo?: any) => this.clickCb(info, legacyInfo));
        if (this.isMapv26) {
            // 基类拿到数据时就会置 init=true，新引擎还需要等待地图实际创建成功。
            this.init = false;
            this.renderTask = this.renderCircleChartMapv26(addChart, revision);
            return;
        }
        addChart();
        this.finishCircleChart();
    }

    async renderCircleChartMapv26(addChart: () => Promise<boolean>, revision: number) {
        try {
            const success = await addChart();
            if (revision !== this.renderRevision || (<any>this)._isDestroyed) return;
            if (!success) {
                this.init = false;
                this.needInteration = false;
                return;
            }
            // MapV26 重建圆饼会保留旧隐藏标记，显示或被动唤醒时显式恢复。
            if (this.layerLoad() || !this.isViewMode) await this.emap.showLayer(this.layerName);
            if (revision !== this.renderRevision || (<any>this)._isDestroyed) return;
            this.finishCircleChart();
        } catch (error) {
            if (revision === this.renderRevision && !(<any>this)._isDestroyed) {
                this.init = false;
                this.needInteration = false;
            }
            console.error("圆饼图层创建失败:", error);
        }
    }

    finishCircleChart() {
        // 判断聚焦标识符，如果需要，则进行前面未完成的聚焦
        if (this.other?.awaken == "open" && this.needInteration) {
            this.needInteration = false;
            //防止图层未加载的情况定位
            this.emitClickLayer(this.paramInteraction?.id);
        }
        this.init = true;
    }

    removeCircleChart() {
        if (this.isMapv26) {
            ++this.renderRevision;
            this.init = false;
        }
        this.emap.removeLayer(this.layerName);
    }

    clear() {
        this.removeCircleChart();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    emitClickLayer(id: any) {
        let emitPoint: Array<any> = this.loadData.filter((p: any) => p[this.keyIdFiled] == id);
        if (emitPoint.length == 0) {
            console.error(`未找到图层${this.name}中${this.keyIdFiled}为${id}的要素!`);
            return;
        }
        this.clickCb([{ data: emitPoint[0] }]);
    }

    centerPoint(point: { x: number; y: number }) {
        if (this.other?.isClickZoom === "autoZoom") {
            const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
            const { x, y } = point;
            this.emap.centerAndZoom(x, y, center2d[2]);
        }
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        // 第一次初始化是通过图层控制菜单控制的...
        if (!this.init || this.needReload()) {
            this.getData(this.data);
        } else {
            this.emap.showLayer(this.layerName);
        }
        this.needFilter = false;
    }

    hideActiveLayer() {
        this.clearDataTimer();
        // 非标准图层，只能删除图层
        if (this.needReload()) {
            this.removeCircleChart();
        } else {
            this.emap.hideLayer(this.layerName);
        }
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.needInteration = false;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerFocus() {
        const { awaken, focusMode } = this.other;
        let awakenFocus: boolean = typeof awaken !== "undefined" && awaken == "open" && !this.isShow;
        if (awakenFocus && this.paramInteraction?.id) {
            this.needInteration = true;
            focusMode === "stay" && (this.needFilter = true);
            this.getData(this.data, this.paramInteraction);
            return;
        }
        this.emitClickLayer(this.paramInteraction?.id);
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.other;
        if (typeof awaken !== "undefined" && awaken == "close" && !this.isShow) return;
        this.needFilter = false;
        this.isShow = true;
        this.needInteration = false;
        this.getData(this.data, this.paramInteraction);
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.needFilter = false;
        this.needInteration = false;
        this.layerControl(this.isShow);
    }

    layerShow() {
        this.isShow = true;
        this.needFilter = false;
        this.needInteration = false;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.needInteration = false;
        this.init = false;
        this.clearDataTimer();
        this.removeCircleChart();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                },
                this
            );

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
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    clearInfoWindow() {
        this.infoWindowIds.forEach((id: any) => this.emap.hideInfoWindowEx(id));
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
        this.clearInfoWindow();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CirclePieXZ2d.staticData = data;
CirclePieXZ2d.staticConfig = settings;
CirclePieXZ2d.staticInteraction = interaction;
CirclePieXZ2d.getConfigs = getConfigs;

export default CirclePieXZ2d;
