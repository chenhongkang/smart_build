import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { filter, forEach, mergeWith, isArray, cloneDeep } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class GraphicAmap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap: any;
    @Prop() sort!: any;
    @Prop() infoWindowData!: any;

    infoWindowIds: any[] = [];
    needInteration = false;
    activeID: number | string = "";
    private pointLoadingPromise: Promise<any> | null = null;
    private pointRenderVersion = 0;

    get layerName() {
        return `wukong-amap-${this.id}`;
    }

    get layerConfig() {
        return this.config && getConfigs(this.config);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.isShow && this.isViewMode) {
            this.init = false;
            return;
        }
        return this.showMultiObjectCurrentPosition();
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

    clickCb(info: any, skipZoom = false) {
        if (!info || typeof info !== "object" || isArray(info)) return;
        const point = { ...info, layerName: this.layerName };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        if (!skipZoom) this.clickZoomCenter(point);
    }

    clickZoomCenter(point: any) {
        const { isClickZoom, focusZoomLevel } = this.layerConfig.other || {};
        if (isClickZoom !== "autoZoom") {
            return;
        }
        const options: any = {
            x: point.x,
            y: point.y
        };
        if (focusZoomLevel >= 0) {
            options.zoom = focusZoomLevel;
        }
        this.emap.setZoomAndCenter(options);
    }

    async showMultiObjectCurrentPosition() {
        const renderVersion = ++this.pointRenderVersion;
        this.clearInfoWindow();
        const dataCache = cloneDeep(this.cardData);
        const params: any = {
            data: dataCache,
            layerName: this.layerName,
            commonSettings: this.layerConfig.commonSettings,
            clusterConfig: this.layerConfig.clusterConfig,
            markStyle: this.layerConfig.markStyle,
            highlightStyle: this.layerConfig.highlightStyle,
            textStyle: this.layerConfig.textStyle,
            contitionStyle: this.layerConfig.contitionStyle
        };
        if (this.needInteration) {
            params.commonSettings.zoom = false;
        }
        params.commonSettings.clickCallBack = this.clickCb;
        const loading = Promise.resolve(this.emap.addPoint(params));
        this.pointLoadingPromise = loading;
        try {
            await loading;
        } finally {
            if (this.pointLoadingPromise === loading) this.pointLoadingPromise = null;
        }
        if (renderVersion !== this.pointRenderVersion) return;
        this.init = true;
        if (this.needInteration) {
            this.emitClickLayer(this.activeID);
        }
    }

    removeLayer() {
        this.pointRenderVersion++;
        this.pointLoadingPromise = null;
        this.needInteration = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
        this.clearInfoWindow();
    }

    clearInfoWindow() {
        this.emap.closeInfoWindow(this.layerName);
    }
    paramInteraction: any = {};
    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else this.getData(this.data);
    }

    hideActiveLayer() {
        const loading = this.pointLoadingPromise;
        this.pointRenderVersion++;
        this.pointLoadingPromise = null;
        this.needInteration = false;
        this.clearDataTimer();
        if (loading) {
            // 销毁尚未完成的SDK show，避免图片加载结束后重新显示或聚焦。
            this.emap.removeLayer(this.layerName);
            this.init = false;
        } else {
            this.emap.clearLayer(this.layerName);
        }
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    //元素聚焦
    layerFocus() {
        this.needInteration = true;
        if (!this.isShow || (!this.init && !this.pointLoadingPromise)) {
            this.isShow = true;
            this.getData(this.data, this.paramInteraction);
            return;
        }
        if (!this.pointLoadingPromise) this.emitClickLayer(this.activeID);
    }

    focusPoint(id: string | number, idKey?: string): boolean {
        if (this.pointLoadingPromise || (typeof id !== "string" && typeof id !== "number") || typeof this.emap?.focusPoint !== "function") return false;
        const key = idKey || this.paramInteraction?.filterKey || this.layerConfig.other?.keyIdFiled || "id";
        const point = (this.cardData || []).find((item: any) => item[key] == id);
        if (!point) return false;
        const focusZoomLevel = this.layerConfig.other?.focusZoomLevel;
        const zoom = typeof focusZoomLevel === "number" && Number.isFinite(focusZoomLevel) ? focusZoomLevel : -1;
        const focused = this.emap.focusPoint({ layerName: this.layerName, id: point[key], idKey: key, zoom }) === true;
        if (focused) {
            this.isShow = true;
            this.init = true;
        }
        return focused;
    }

    clearPointHighlight(): boolean {
        return typeof this.emap?.clearPointHighlight === "function" && this.emap.clearPointHighlight(this.layerName) === true;
    }

    emitClickLayer(id: any) {
        const keyIdFiled = this.paramInteraction?.filterKey || this.layerConfig.other?.keyIdFiled || "id";
        let emitPoint: Array<any> = this.cardData.filter((p: any) => p[keyIdFiled] == id);
        if (emitPoint.length === 0) {
            console.info(`未找到图层${keyIdFiled}为${id}的要素!`);
            this.needInteration = false;
            return;
        }
        const focused = this.layerConfig.highlightStyle ? this.focusPoint(emitPoint[0][keyIdFiled], keyIdFiled) : false;
        this.clickCb(emitPoint[0], focused);
        this.needInteration = false;
    }

    //图层恢复初始状态
    layerReset() {
        this.pointRenderVersion++;
        this.needInteration = false;
        this.activeID = "";
        this.clearPointHighlight();
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.hideActiveLayer();
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInterationBus(info, other, item);
                },
                this
            );
        });
    }

    onInterationBus(info: any, other: any, item: any) {
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        this.activeID = this.paramInteraction?.id;
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
        }
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.removeLayer();
        this.clearDataTimer();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GraphicAmap.staticData = data;
GraphicAmap.staticConfig = settings;
GraphicAmap.staticInteraction = interaction;
GraphicAmap.getConfigs = getConfigs;

export default GraphicAmap;
