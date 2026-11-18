import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, filter, isArray, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import HeatMapLegened from "./legend";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { HeatMapLegened }
};

@WithRender
@Component(componentOpts)
class HeatMap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    showLegend: boolean = false;
    paramInteraction: any = {};

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get heatOpt() {
        return this.config && getConfigs(this.config)?.heatOpt;
    }

    get topPointStyle() {
        return this.config && getConfigs(this.config)?.topPointStyle;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get topGraphicLayerName() {
        return `${this.layerName}-top-graphic`;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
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
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (!isEmpty(nv)) {
            this.showHeatImage();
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

    clickCb(featureInfo: any) {
        let point = { ...featureInfo[0], ...featureInfo[1] };
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    showHeatImage() {
        if (!this.id) return;
        this.emap.clearLayer(this.layerName);
        this.emap.clearLayer(this.topGraphicLayerName);
        this.removeBindEvents();
        const option = {
            commonOpt: this.common,
            heatOpt: this.heatOpt
        };
        if (this.developer?.code?.dynamicRadius) {
            option.heatOpt.dynamicRadius = this.developer?.code?.dynamicRadius;
        }
        if (this.developer?.code?.dynamicLevel) {
            option.heatOpt.dynamicLevel = this.developer?.code?.dynamicLevel;
        }

        this.emap.showHeatImage3D_BI(this.layerName, cloneDeep(this.cardData), option);
        this.bindEvents();
        this.init = true;
    }

    dealData(topData: any[]) {
        let tdata: Array<any> = cloneDeep(topData);
        return tdata.map((item: any) => {
            let fieldArr = this.topPointStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue };
        });
    }

    bindEvents() {
        if (!this.topPointStyle?.enabled) return;
        this.emap.bindEvent("showHeatImage3DCallback", ({ args }: any) => {
            if (!args) return;
            const dmdata = this.dealData(args[0]);
            this.emap.drawPoints(this.topGraphicLayerName, dmdata, { textStyle: this.topPointStyle });
        });
        this.emap.bindEvent(`showMultiObjectCurrentPositionClick${this.topGraphicLayerName}`, (info: any) => {
            this.clickCb(info?.args);
        });
    }

    removeBindEvents() {
        this.emap.removeEventBind("showHeatImage3DCallback");
        this.emap.removeEventBind(`showMultiObjectCurrentPositionClick${this.topGraphicLayerName}`);
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.emap.clearLayer(this.topGraphicLayerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
                this.emap.showLayer(this.topGraphicLayerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.emap.clearLayer(this.layerName);
            this.emap.clearLayer(this.topGraphicLayerName);
        } else {
            this.emap.hideLayer(this.layerName);
            this.emap.hideLayer(this.topGraphicLayerName);
        }
        this.showLegend = false;
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.showLegend = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 暂不支持元素聚焦
    // layerFocus(info: any, item: any) {
    //     this.getData(this.data, item?.mapping);
    // }
    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        if (typeof awaken !== "undefined" && awaken == "close" && !this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.showLegend = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.showLegend = false;
        this.emap.clearLayer(this.layerName);
        this.emap.clearLayer(this.topGraphicLayerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteration(active);
                },
                this
            );
        }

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

HeatMap.staticData = data;
HeatMap.staticConfig = settings;
HeatMap.staticInteraction = interaction;
HeatMap.getConfigs = getConfigs;

export default HeatMap;
