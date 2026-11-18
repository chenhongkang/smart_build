import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, mergeWith, debounce, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { getStaticData, getPicUrl, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class HeatMap2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    paramInteraction: any = {};

    //只传参不请求
    showIsRequest: any;

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get heatOpt() {
        return this.config && getConfigs(this.config)?.heatOpt;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get interactionValues() {
        return this.interaction?.value || [];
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
            this.loadDataState(false);
            return;
        }
        this.showHeatImage();
    }

    // 获取data、最大最小值
    dealData(option: any) {
        const valueField = option.valueField;
        let min = Number(option.minValue || 0);
        let max = Number(option.maxValue || 0);
        const getMinMaxType = option.getMinMaxType;
        const data = cloneDeep(this.cardData);
        if (getMinMaxType === "auto") {
            // 自动计算最大值,最小值必须设为0
            min = 0;
            max = 0;
            data.forEach((item: any) => {
                let value = item[valueField];
                if (value && typeof value === "number") {
                    value > max && (max = value);
                }
            });
        }

        if (min === 0) {
            return { min, max, data };
        }

        data.forEach((item: any) => {
            let value = item[valueField];
            if (value && typeof value === "number") {
                value -= min;
                value < 0 && (value = 0);
                item[valueField] = value;
            }
        });
        return { min: 0, max: max - min, data };
    }

    showHeatImage() {
        this.emap.removeLayer(this.layerName);
        if (!this.id) return;
        if (isEmpty(this.cardData)) return;

        this.heatOpt.symbolType = getPicUrl(this.heatOpt.symbolType);
        const option = {
            ...this.common,
            ...this.heatOpt,
            id: this.layerName
        };
        let diffuseLevel = option.diffuseLevel;
        if (diffuseLevel >= 0) {
            option.extentCallback = debounce(this.interactionCallback, option?.debounceTime || 1000);
        }
        if (typeof this.sort == "number") option.order = this.sort * 10;
        let hmdata = this.dealData(option);
        option.loadCallBack = () => {
            this.loadDataState(false);
        };
        this.emap.addHeatMap(hmdata, option);
        this.init = true;
    }

    interactionCallback(state: boolean, extent: any) {
        // 达到交互级别
        if (state) this.emitInteractionList("toLevel", extent);
        else this.emitInteractionList("notToLevel");
    }

    emitInteractionList(eventName: string, data?: any) {
        const popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === eventName, it, data));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));
        const componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === eventName, it, data));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
        const layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === eventName, it, data));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    clear() {
        this.emap.removeLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) this.getData(this.data, this.paramInteraction);
            else this.emap.showLayer(this.layerName);
        } else this.getData(this.data, this.paramInteraction);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        if (this.needReload()) {
            //动态数据接口则删除点位图层并取消实时加载
            this.emap.removeLayer(this.layerName);
        } else {
            this.emap.hideLayer(this.layerName);
        }
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        //组件配置面板控制的被动唤醒
        const awakenControl = typeof awaken !== undefined && awaken === "close" && !this.isShow;
        //兼容上游组件控制被动唤醒的情况
        if (this.showIsRequest) {
            this.isShow && this.getData(this.data, this.paramInteraction);
        } else if (!awakenControl) {
            this.isShow = true; // 被动唤醒需显示图层
            this.getData(this.data, this.paramInteraction);
        }
    }

    layerShow() {
        this.isShow = true;
        const needReload = this.needReload();
        if (!needReload) {
            this.onCardData(this.cardData, this.cardData);
            return;
        }
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
        this.clearDataTimer();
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
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    this.interactionNeedReload = true;
                    this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    const showHideRequest = item?.downstreamShowHideRequest;
                    this.showIsRequest = item?.layerExtendsSetings?.showIsRequest;
                    this.interactionNeedReload = showHideRequest !== "noShowHideTouch";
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

    created() {
        this.layerLoadingEnable = this.common?.layerLoadingEnable || false;
        this.layerLoadTag = "heatMap";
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

HeatMap2d.staticData = {};
HeatMap2d.staticConfig = {};
HeatMap2d.staticInteraction = {};
HeatMap2d.getConfigs = getConfigs;

export default HeatMap2d;
