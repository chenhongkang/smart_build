import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

function getFunction(this: any, codeFunc: string) {
    try {
        const Func = Function;
        let func = new Func(`return ${codeFunc};`);
        let currentFunc = func.bind(this);
        return currentFunc();
    } catch (err) {
        console.log(err);
    }
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class FlashPointXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    get colors() {
        return this.config && getConfigs(this.config)?.colors;
    }

    get scale() {
        return this.config && getConfigs(this.config)?.scale;
    }

    get flicker() {
        return this.config && getConfigs(this.config)?.flicker;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get beginLevel() {
        return this.config && getConfigs(this.config)?.beginLevel;
    }

    get endLevel() {
        return this.config && getConfigs(this.config)?.endLevel;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getDataDefault() {
        this.getData(this.data);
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
        this.initRecCurrentV2Distribution();
    }

    dealData() {
        let cdata: Array<any> = cloneDeep(this.cardData);
        return cdata.map((item: any) => {
            return { ...item, coordinatex: item?.x, coordinatey: item?.y };
        });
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

    clickCb(featureInfo: any) {
        let point = cloneDeep(featureInfo);
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    initRecCurrentV2Distribution(): void {
        const self = this;
        this.emap.removeRecCurrentV2Layer(this.layerName);
        let recdata = this.dealData();
        const options = getFunction(this.developer?.code) || {};
        this.emap.initRecCurrentV2Distribution(
            recdata,
            this.colors,
            this.layerName,
            (info: any, event?: any) => {
                self.clickCb((event ?? info)?.graphic?.attributes);
            },
            this.scale,
            {
                flicker: this.flicker,
                ...options,
                beginLevel: this.beginLevel,
                endLevel: this.endLevel
            }
        );
        this.init = true;
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        this.emap.removeRecCurrentV2Layer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    paramInteraction: any = {};

    // 图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init && !this.needReload()) {
            // 如果不需要重新加载的，直接走onCardData的逻辑就行
            this.initRecCurrentV2Distribution();
            return;
        }
        this.getData(this.data);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        this.emap.removeRecCurrentV2Layer(this.layerName);
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.hideActiveLayer();
    }
    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });

        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }
    // 先注释荧光点的元素聚焦，此逻辑不对
    // layerFocus(active: any) {
    //     this.layerInteration(active);
    // }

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

                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteration(active);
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
            // 兼容旧版图层交互
            if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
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

FlashPointXZ2d.staticData = data;
FlashPointXZ2d.staticConfig = settings;
FlashPointXZ2d.staticInteraction = interaction;
FlashPointXZ2d.getConfigs = getConfigs;

export default FlashPointXZ2d;
