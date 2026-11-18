import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, isArray, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getInteraction } from "@/common/utils/function";
import MapLayerBase from "../../common/engine-extension/mixin";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class WallXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    layerHandle: any;
    triggerType: "otherData" | "layerMenuData" = "otherData";

    get layerName() {
        return this.effectiveEngineName || `wukong-Wall-${this.id}`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get zoom() {
        return this.config && getConfigs(this.config)?.zoom;
    }

    get options() {
        return this.config && getConfigs(this.config)?.options;
    }

    getData(nv: any, para?: any) {
        this.commonGetData(nv, para);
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
        // 清除图层
        // 绘制光墙
        this.showWall();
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

    async showWall() {
        const data = cloneDeep(this.cardData);
        const opt = { dataSettings: { data }, ...this.options };

        const layerHandle = await this.createEngineLayer("wall", { ...opt, layerName: this.layerName });

        if (this.zoom) {
            layerHandle?.zoom();
        }
        this.layerHandle = layerHandle;
        this.init = true;
    }

    clear() {
        if (this.layerHandle) {
            this.destroyEngineLayer();
            this.layerHandle = null;
        }
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    showActiveLayer() {
        if (this.init) {
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.layerHandle?.show();
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.destroyEngineLayer() : this.layerHandle?.hide();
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
        // 设置为未加载
        this.init = false;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.destroyEngineLayer();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.triggerType = "layerMenuData";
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
                (info: any, other: any) => {
                    if (item.action === "layer") {
                        this.onInteractionBus(info, other, item);
                    }
                },
                this
            );
        });
    }

    onInteractionBus(idata: any, other: any, item: any) {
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

WallXZ3d.staticData = data;
WallXZ3d.staticConfig = settings;
WallXZ3d.getConfigs = getConfigs;

export default WallXZ3d;
