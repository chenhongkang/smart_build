import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { filterPolygonData } from "./utils/filter-data";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class GridAMap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;

    focusInteraction: boolean = false;
    needFilter: boolean = false; // 元素聚焦其他元素隐藏
    requestShow: boolean = false;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get others() {
        return this.config && getConfigs(this.config)?.others;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get clickZoomPot() {
        return this.config && getConfigs(this.config)?.clickZoomPot;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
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
        this.showGridLayer();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }
    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getMoveInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "mouseOver", it, idata));
    }

    getMoveComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "mouseOver", it, cpdata));
    }

    getMovePopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "mouseOver", it, pdata));
    }

    clickCb(evt: any) {
        const { position, properties } = evt || {};
        let info: any = {
            layerType: "grid3d",
            layerName: this.layerName,
            x: position?.lng,
            y: position?.lat,
            ...properties
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
    }

    showGridLayer() {
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
        const params = cloneDeep(this.options);
        try {
            params.dataSettings.data = cloneDeep(filterPolygonData(this.cardData, this.paramInteraction?.filterString));
        } catch (error) {
            console.error("高德面图层过滤失败", this.layerName, error);
            params.dataSettings.data = [];
        }
        params.layerName = this.layerName;
        params.eventSettings = {
            mouseClickCallback: (info: any) => {
                this.clickCb(info);
            },
            loadedCallback: () => {
                if (this.focusInteraction) {
                    this.layerActive();
                }
            }
        };
        this.emap.addPolygon(params);
        this.init = true;
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearInfoWindow() {
        this.emap.closeInfoWindow(this.layerName);
    }

    paramInteraction: any = {};

    // 图层交互
    layerInteraction(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) this.layerFocus();
        // 交互根据条件加载图层的情况
        if (!active.id) this.layerRequest();
    }

    showActiveLayer() {
        if (this.init) {
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearInfoWindow();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) this.showActiveLayer();
        else this.hideActiveLayer();
    }

    // 图层恢复初始状态
    layerReset() {
        // 条件置空
        this.paramInteraction = {};
        if (this.isShow) this.showGridLayer();
        // 设置为未加载
        this.init = false;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 图层请求数据
    layerRequest() {
        this.isShow = true;
        if (this.init) this.showGridLayer();
        this.getData(this.data, this.paramInteraction);
    }

    // 元素聚焦
    layerFocus() {
        if (!this.isShow) {
            this.focusInteraction = true;
            this.needFilter = true;
            this.layerShow();
        } else {
            this.layerActive();
        }
    }
    layerActive() {
        let keyFieldName = this.paramInteraction?.filterKey ?? this.options?.interactive?.code?.idKey;
        const option = { layerName: this.layerName, idKey: keyFieldName, id: this.paramInteraction.id, callback: this.clickCb };
        this.emap.clickLayerElement(option);
    }

    layerShow() {
        this.isShow = true;
        this.requestShow = true;
        this.needFilter = false;

        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;

        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    onEventBus() {
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteraction(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInteractionBus(info, other, item);
                },
                this
            );
        });
    }

    onInteractionBus(info: any, other: any, item: any) {
        this.focusInteraction = false;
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
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GridAMap.staticData = data;
GridAMap.staticConfig = settings;
GridAMap.staticInteraction = interaction;
GridAMap.getConfigs = getConfigs;

export default GridAMap;
