import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, filter, forEach, isBoolean, mergeWith, cloneDeep } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
class ModelUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get modelStyle() {
        return this.config && getConfigs(this.config)?.modelStyle;
    }

    get modelOption() {
        return this.config && getConfigs(this.config)?.modelOption;
    }

    get layerName() {
        return `wukong-Model-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get modelLayerName() {
        return this.options?.modelLayerName;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.common?.code;
    }

    get other() {
        return this.options?.other;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (!isEmpty(nv)) {
            this.showModelLayer();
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

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    activeInteraction(featureInfo: any) {
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
    }

    clickCallback(callbackData: any) {
        const eventData = callbackData.eventData;
        if (callbackData && eventData) {
            this.activeInteraction(eventData);
        }
    }

    showModelLayer() {
        if (!this.id) return;

        this.emap.clearLayer(this.layerName);
        const { zoom } = this.common;
        const data = cloneDeep(this.cardData);
        this.emap.addPrefabModel(this.layerName, data, this.modelStyle, this.modelOption, zoom, true, this.clickCallback);
        this.init = true;
    }

    clear() {
        this.clearOther();
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearOther();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) this.showActiveLayer();
        else this.hideActiveLayer();
    }

    layerActive(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            this.showActiveLayer();
        }
        active = active ? active : this.paramInteraction;
        if (!this.init) console.log(`${this.layer.name}图层未加载`);
        let config = { type: "active", zoom: true };
        let ids = [active.id];
        if (typeof active.id == "string") ids = active.id.split(",");
        // this.interactive && (config = { ...config, ...this.interactive });
        this.emap.activeLayer(this.layerName, config, { values: ids });
    }

    layerInteration(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            return;
        }
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.paramInteraction.id) {
            this.layerActive(this.paramInteraction);
        } else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.getData(this.data);
        }
    }

    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (!this.init && this.paramInteraction?.id) {
            this.needInteration = true;
            this.getData(this.data, this.paramInteraction);
            return;
        }
        // this.layerInteration(active);
        this.layerActive(active);
    }

    layerShow() {
        this.isShow = true;
        this.emap.showLayer(this.modelLayerName);
    }
    layerHide() {
        this.isShow = false;
        this.emap.hideLayer(this.modelLayerName);
    }

    //图层恢复初始状态
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filterString = "";
        //设置为未加载
        this.init = false;
        this.layerControl(this.isShow);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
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

ModelUnity.staticData = data;
ModelUnity.staticConfig = settings;
ModelUnity.staticInteraction = interaction;
ModelUnity.getConfigs = getConfigs;

export default ModelUnity;
