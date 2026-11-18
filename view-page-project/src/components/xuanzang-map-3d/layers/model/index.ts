import MapLayerBase from "../../common/engine-extension/mixin";
import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, forEach, isArray, isEmpty, mergeWith } from "lodash-es";
import { getStaticData } from "@/common/utils/function";

import data from "./config/data.json";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
class ModelXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    layerHandle: any = null;

    get layerName() {
        return this.effectiveEngineName || `wukong-Model-${this.id}`;
    }

    get zoom() {
        return this.config && getConfigs(this.config)?.zoom;
    }

    get keySettings() {
        return this.config && getConfigs(this.config)?.keySettings;
    }

    get advSettings() {
        return this.config && getConfigs(this.config)?.advSettings;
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
            this.showModel3D();
        }
    }

    async showModel3D() {
        if (!this.id) return;
        const data: any = cloneDeep(this.cardData);
        const opt = {
            layerName: this.layerName,
            dataSettings: {
                data,
                ...this.keySettings
            },
            advSettings: this.advSettings
        };
        this.layerHandle = await this.createEngineLayer("model", opt);
        if (this.zoom) {
            // 调用flyto缩放
            let lonKey = "longitude";
            let latKey = "latitude";
            let altKey = "height";
            if (this.keySettings) {
                if (this.keySettings["lonKey"]) lonKey = this.keySettings["lonKey"];
                if (this.keySettings["latKey"]) latKey = this.keySettings["latKey"];
                if (this.keySettings["altKey"]) altKey = this.keySettings["altKey"];
            }
            if (data[lonKey] && data[latKey]) {
                this.emap.flyTo({
                    longitude: data[lonKey],
                    latitude: data[latKey],
                    duration: 0.1,
                    pitch: -90,
                    height: data[altKey] ? data[altKey] + 1000 : 1000
                });
            }
        }
        this.init = true;
    }

    clear() {
        this.destroyEngineLayer();
        this.layerHandle = null;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.layerHandle?.show(true);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.destroyEngineLayer();
            this.layerHandle = null;
        } else {
            this.layerHandle?.hide(true);
        }
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 兼容旧版图层交互
    layerInteraction(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        // 交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.destroyEngineLayer();
        this.layerHandle = null;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 数据传递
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
                        // 菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteraction(active);
                },
                this
            );
        }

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

    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ModelXZ3d.staticData = data;
ModelXZ3d.staticConfig = settings;
ModelXZ3d.getConfigs = getConfigs;

export default ModelXZ3d;
