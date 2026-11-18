import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, mergeWith, rest } from "lodash-es";
import { getStaticData } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {}
};

@WithRender
@Component(componentOpts)
class HistogramXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    layerHandle: any = null;

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get barStyle() {
        return this.config && getConfigs(this.config)?.barStyle;
    }

    get labelStyle() {
        return this.config && getConfigs(this.config)?.labelStyle;
    }

    get statisticalStyle() {
        return this.config && getConfigs(this.config)?.statisticalStyle;
    }

    get options() {
        return this.config && getConfigs(this.config);
    }

    get layerName() {
        return `wukong-${this.id}`;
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
            this.showHistogram();
        }
    }

    async showHistogram() {
        if (!this.id) return;
        const { zoom, mouseOverEnable, heightOffset, enabledGrow, growDuration } = this.common || {};
        const { spacing, hColor, ...rest } = this.barStyle || {};
        const chartData = cloneDeep(this.cardData);
        const layerHandle = await this.emap.histogram({
            layerName: this.layerName,
            dataSettings: {
                data: chartData
            },
            styleMapping: {
                default: {
                    barStyle: rest,
                    labelStyle: {
                        ...this.labelStyle,
                        textKey: "value",
                        enabledTextArrow: false
                    },
                    rulerStyle: {
                        show: false
                    }
                },
                focus: {
                    barStyle: {
                        color: hColor
                    }
                }
            },
            statisticalStyle: this.statisticalStyle,
            activeSettings: {
                enabledMouseOver: mouseOverEnable
            },
            advSettings: {
                heightOffset,
                spacing,
                enabledGrow,
                growDuration,
                enabledStatStyle: true
            }
        });
        if (zoom) {
            layerHandle?.zoom();
        }
        this.layerHandle = layerHandle;
    }

    clear() {
        this.layerHandle?.destroy();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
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
        if (this.needReload()) {
            this.layerHandle?.destroy();
        } else {
            this.layerHandle?.hide();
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
        this.layerHandle?.destroy();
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

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

HistogramXZ3d.staticData = data;
HistogramXZ3d.staticConfig = settings;
HistogramXZ3d.getConfigs = getConfigs;

export default HistogramXZ3d;
