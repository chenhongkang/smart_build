import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, mergeWith } from "lodash-es";
import { getStaticData } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {}
};

@WithRender
@Component(componentOpts)
class Histogram3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};

    get common() {
        return this.config && getConfigs(this.config)?.commonStyle;
    }

    get dataStyle() {
        return this.config && getConfigs(this.config)?.dataStyle;
    }

    get style() {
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
            this.showChart3D();
        }
    }

    @Watch("style", { deep: true })
    onStyle(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (!isEmpty(nv)) {
            this.showChart3D();
        }
    }

    showChart3D() {
        if (!this.id) return;
        const jsonData = this.dealData();
        const { zoom, clear, mouseOverEnable, mouseOverColor, clickColor, scale, type, clickEnable, labelColor, labelSize, labelBackgroundColor } = this.common;
        let color = clickColor;
        if (!clickEnable) color = null;
        const options = {
            overLabel: mouseOverEnable,
            overColor: mouseOverColor,
            clickColor: color,
            scale,
            type,
            labelColor,
            labelSize,
            labelBackgroundColor
        };
        this.emap.addChart(jsonData, zoom, clear, options, this.layerName);
    }

    dealData() {
        const chartData = cloneDeep(this.cardData);
        const { radius, nameEnable, keySetting, color, alpha, unit } = this.dataStyle;
        let colors = color;
        if (typeof color === "string") {
            colors = [];
            for (let i in chartData) {
                colors[i] = color;
            }
        }
        let data = {
            radius,
            label: nameEnable,
            key: keySetting,
            color: colors,
            alpha,
            unit,
            data: cloneDeep(this.cardData)
        };
        return data;
    }

    clear() {
        this.emap.clearLayer(this.layerName);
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
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.emap.clearLayer(this.layerName);
        } else {
            this.emap.hideLayer(this.layerName);
        }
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
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.clearLayer(this.layerName);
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

Histogram3D.staticData = data;
Histogram3D.staticConfig = settings;
Histogram3D.staticInteraction = interaction;
Histogram3D.getConfigs = getConfigs;

export default Histogram3D;
