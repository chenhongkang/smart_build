import MapLayerBase from "@/common/mixins/mapLayerBase";
import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, forEach, isArray, isEmpty, mergeWith } from "lodash-es";
import { getStaticData } from "@/common/utils/function";

import data from "./config/data.json";
import interaction from "./config/interaction.json";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import { InteractWithLayerOptions } from "../../layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

interface ModelInfo {
    x: number;
    y: number;
    z?: number;
    minimumPixelSize?: number;
    modelScale?: number;
    modelMaxScale?: number;
    modelUrl?: string;
    headingPitchRoll?: [number, number, number];
}

@WithRender
@Component(componentOpts)
class Model3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};

    get layerName() {
        return `wukong-${this.id}`;
    }

    get style() {
        return this.config && getConfigs(this.config)?.style;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get modelFloatStyle() {
        return this.config && getConfigs(this.config)?.modelFloatStyle;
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
            this.showModel3D();
        }
    }

    showModel3D() {
        if (!this.id) return;
        const jsonInfo = this.dealData();
        const { zoom, clear, minZoom, maxZoom, clickEnable, clickColor, activeAnimations } = this.common;
        const mouseOverEnable = undefined;
        let clickCallBack = undefined;
        const options: any = {
            minZoom: minZoom,
            maxZoom: maxZoom
        };
        // 模型浮动
        options.modelFloat = this.modelFloatStyle.modelFloatEnabled;
        if (this.modelFloatStyle.modelFloatEnabled) {
            options.moveLife = this.modelFloatStyle.moveLife;
            options.floatSpeed = [this.modelFloatStyle.minSpeed, this.modelFloatStyle.maxSpeed];
            options.floatHeightLimit = [this.modelFloatStyle.minHeight, this.modelFloatStyle.maxHeight];
        }
        // 模型点击
        if (clickEnable) {
            options.instanceDraw = false;
            options.clickColorString = clickColor;
            options.clickCallback = this.clickCallBack;
            clickCallBack = this.clickCallBack;
        }
        // 开启模型动画
        options.activeAnimations = activeAnimations;
        this.emap.add3dModel(jsonInfo, zoom, clear, options, this.layerName, clickCallBack, mouseOverEnable);
    }

    dealData() {
        const chartData = cloneDeep(this.cardData);
        const data: any = [];
        const { modelUrl, modelScale } = this.style;
        const { advSettings } = this.developer.code;
        forEach(chartData, (item: any) => {
            const headingField: boolean = advSettings.headingField && advSettings.headingField != "" && Object.prototype.hasOwnProperty.call(item, advSettings.headingField);
            const modelInfo: ModelInfo = {
                x: item.x,
                y: item.y,
                z: item.z || 0,
                modelUrl: modelUrl,
                modelScale: modelScale,
                modelMaxScale: modelScale,
                headingPitchRoll: headingField ? [item[advSettings.headingField], 0, 0] : [0, 0, 0]
            };
            data.push(modelInfo);
        });
        return data;
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clickCallBack() {
        // todo
    }

    // 菜单控制图层显隐逻辑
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

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 兼容旧版图层交互
    layerInteration(active: any) {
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

    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Model3D.staticData = data;
Model3D.staticConfig = settings;
Model3D.staticInteraction = interaction;
Model3D.getConfigs = getConfigs;

export default Model3D;
