import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { forEach, mergeWith, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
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
class WMSLayer extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};

    get usageId() {
        return this.config && getConfigs(this.config)?.common?.layerUsageID;
    }

    get layerName() {
        return `wukong-${this.id}`;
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
        this.addWmsLayer();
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

    addWmsLayer() {
        if (!this.id) return;
        this.emap.addWmsLayer(null, this.layerName, {
            clear: true
        });
        this.emap.addWmsLayer(this.usageId, this.layerName, {
            useProxy: true,
            cb: () => {
                this.wmsPickEnabled(true); // 必须在回调中触发，因为addWmsLayer是异步接口
            }
        });
        this.init = true;
    }

    wmsClickCallback(data: any) {
        if (data && data[0]) {
            const { position, properties } = data[0];
            if (position && properties) {
                let featureInfo = {
                    ...properties,
                    x: position.x,
                    y: position.y
                };
                let popupList = this.getPopupList(featureInfo);
                forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
                let infoWindowList = this.getInfoWindowList(featureInfo);
                forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
                let componentList = this.getComponentList(featureInfo);
                forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
            }
        }
    }
    wmsPickEnabled(enabled: boolean) {
        const options = {
            enabled: enabled,
            layerName: this.layerName,
            createPanelInfo: false,
            clickCallback: this.wmsClickCallback
        };
        this.emap.wmsLayerPick(options);
    }

    clear() {
        this.emap.addWmsLayer(null, this.layerName, {
            clear: true
        });
        this.wmsPickEnabled(false);
    }

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.addWmsLayer();
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.clear() : this.emap.hideLayer(this.layerName);
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.showActiveLayer();
        } else {
            this.hideActiveLayer();
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clear();
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    this.layerControl(active);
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

WMSLayer.staticData = data;
WMSLayer.staticConfig = settings;
WMSLayer.staticInteraction = interaction;
WMSLayer.getConfigs = getConfigs;

export default WMSLayer;
