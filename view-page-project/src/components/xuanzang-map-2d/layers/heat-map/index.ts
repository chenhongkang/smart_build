import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, mergeWith, debounce, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getStaticData, getPicUrl, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class HeatMapXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    paramInteraction: any = {};

    //只传参不请求
    showIsRequest: any;
    heatRequestId = 0;
    heatExtentCallback: any;
    heatExtentState: { state: boolean; extent: any } | null = null;
    heatInteractionPending = false;
    heatRenderPending = false;
    heatDataDirty = false;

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
        if (!this.isShow && this.isViewMode) {
            this.heatDataDirty = true;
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
        const requestId = ++this.heatRequestId;
        this.heatExtentCallback?.cancel();
        this.heatExtentState = null;
        this.heatInteractionPending = false;
        this.heatDataDirty = false;
        this.heatRenderPending = false;
        const removed = this.emap.removeLayer(this.layerName);
        this.init = false;
        if (!this.id || isEmpty(this.cardData)) {
            this.loadDataState(false);
            return;
        }

        this.heatOpt.symbolType = getPicUrl(this.heatOpt.symbolType);
        const option = {
            ...this.common,
            ...this.heatOpt,
            id: this.layerName
        };
        let diffuseLevel = option.diffuseLevel;
        if (diffuseLevel >= 0) {
            // 引擎会先缓存范围；即使防抖通知被取消，也要保留最新状态供重新显示时补发。
            this.heatExtentCallback = debounce(() => {
                if (requestId !== this.heatRequestId || (!this.isShow && this.isViewMode) || !this.heatExtentState) return;
                const { state, extent } = this.heatExtentState;
                this.heatInteractionPending = false;
                this.interactionCallback(state, extent);
            }, option?.debounceTime || 1000);
            option.extentCallback = (state: boolean, extent: any) => {
                if (requestId !== this.heatRequestId) return;
                this.heatExtentState = { state, extent };
                this.heatInteractionPending = true;
                if (this.isShow || !this.isViewMode) this.heatExtentCallback();
            };
        }
        if (typeof this.sort == "number") option.order = this.sort * 10;
        let hmdata = this.dealData(option);
        option.loadCallBack = () => {
            if (requestId !== this.heatRequestId) return;
            this.loadDataState(false);
            // mapv22 返回 void，但内部仍通过 AMD 异步创建，完成时再同步隐藏状态。
            if (!this.isShow && this.isViewMode) this.emap.hideLayer(this.layerName);
        };
        const onError = (error: any) => {
            if (requestId !== this.heatRequestId) return;
            this.init = false;
            this.heatRenderPending = false;
            this.loadDataState(false);
            console.error("Failed to add heat map layer", error);
        };
        const addLayer = () => {
            if (requestId !== this.heatRequestId) return;
            if (!this.isShow && this.isViewMode) {
                this.heatRenderPending = false;
                this.heatDataDirty = true;
                this.loadDataState(false);
                return;
            }
            try {
                const result = this.emap.addHeatMap(hmdata, option);
                if (result && typeof result.then === "function") {
                    result.then(() => {
                        if (requestId !== this.heatRequestId) return;
                        this.init = true;
                        this.heatRenderPending = false;
                        if (!this.isShow && this.isViewMode) this.emap.hideLayer(this.layerName);
                    }, onError);
                } else {
                    this.init = true;
                    this.heatRenderPending = false;
                }
            } catch (error) {
                onError(error);
            }
        };
        this.heatRenderPending = true;
        if (removed && typeof removed.then === "function") {
            removed.then(addLayer, onError);
        } else {
            addLayer();
        }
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
        ++this.heatRequestId;
        this.heatExtentCallback?.cancel();
        this.heatExtentState = null;
        this.heatInteractionPending = false;
        this.heatRenderPending = false;
        this.emap.removeLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (!this.needReload() && this.heatDataDirty) {
            this.showHeatImage();
        } else if (!this.needReload() && this.heatRenderPending) {
            // 保留正在进行的创建，完成后按最新的 isShow 同步显隐。
            return;
        } else if (this.init) {
            //图层已经加载
            if (this.needReload()) this.getData(this.data, this.paramInteraction);
            else {
                const requestId = this.heatRequestId;
                const restoreInteraction = () => {
                    if (requestId === this.heatRequestId && this.isShow && this.heatInteractionPending) this.heatExtentCallback?.();
                };
                const shown = this.emap.showLayer(this.layerName);
                if (shown && typeof shown.then === "function") shown.then(restoreInteraction, (error: unknown) => console.error("Failed to show heat map layer", error));
                else restoreInteraction();
            }
        } else this.getData(this.data, this.paramInteraction);
    }

    hideActiveLayer() {
        this.heatExtentCallback?.cancel();
        this.heatInteractionPending = this.heatExtentState !== null;
        this.loadDataState(false);
        this.clearDataTimer();
        if (this.needReload()) {
            ++this.heatRequestId;
            this.init = false;
            this.heatRenderPending = false;
            this.heatExtentState = null;
            this.heatInteractionPending = false;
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
        this.getData(this.data);
    }

    layerHide() {
        ++this.heatRequestId;
        this.heatExtentCallback?.cancel();
        this.heatExtentState = null;
        this.heatInteractionPending = false;
        this.heatRenderPending = false;
        this.isShow = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
        this.loadDataState(false);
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
                    this.showIsRequest = item?.layerExtendsSetings?.showIsRequest;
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

HeatMapXZ2d.staticData = data;
HeatMapXZ2d.staticConfig = settings;
HeatMapXZ2d.staticInteraction = interaction;
HeatMapXZ2d.getConfigs = getConfigs;

export default HeatMapXZ2d;
