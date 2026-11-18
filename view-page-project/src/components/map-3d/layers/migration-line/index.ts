import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
declare const QueryTask: any;

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class MigrationLineWebGL extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    defaultInfoOpt: any = {
        lineImage: "e.png",
        disableCircleEffect: false,
        startCircleShow: true,
        endCircleShow: true,
        startCircleRadius: 40,
        endCircleRadius: 40,
        startCircleColor: "rgb(1, 222, 241)",
        endCircleColor: "rgb(225, 225, 0)",
        lineBloom: true,
        bloomIntensity: 3,
        bloomBlendMode: "mix",
        flowPeriod: 5,
        lineWidth: 10,
        lineHeight: 0.15
    };
    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerName() {
        return `wukong-MigrationLine-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get zoom() {
        return this.options?.zoom;
    }

    get developer() {
        return this.options?.developer;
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
        this.showPolylineMoveMap();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }
    dealData() {
        let infoOpts: any = this.developer?.code ? this.developer.code.infoOpts : {};
        let curData: Array<any> = [];
        this.cardData.forEach((item: any) => {
            if (item.endPoint && item.startPoint) {
                let info = {
                    endPoint: item.endPoint,
                    startPoint: item.startPoint
                };
                let infoOptsName = item.infoOptsName ? item.infoOptsName : "default";
                let infoOpt = infoOpts[infoOptsName] ? infoOpts[infoOptsName] : this.defaultInfoOpt;
                curData.push(Object.assign(info, infoOpt));
            }
        });
        return curData;
    }
    showPolylineMoveMap() {
        let zoom = this.zoom;
        let clear = this.developer.code.clear;
        let options = this.developer.code.options || {};
        let info = this.dealData();
        this.emap.showPolylineMoveMap(info, this.layerName, clear, zoom, options);
        this.init = true;
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    paramInteraction: any = {};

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
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
    }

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
        if (active.id && this.init) {
            //防止图层未加载的情况定位
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 暂不支持元素聚焦
    layerFocus(active: any) {
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        // if (!this.init && this.paramInteraction?.id) {
        //     this.needInteration = true;
        //     this.getData(this.data, this.paramInteraction);
        //     return;
        // }
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.emap.showLayer(this.layerName);
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName);
    }

    //图层恢复初始状态
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filterString = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.init = false;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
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

MigrationLineWebGL.staticData = data;
MigrationLineWebGL.staticConfig = settings;
// MigrationLineWebGL.staticInteraction = interaction;
MigrationLineWebGL.getConfigs = getConfigs;

export default MigrationLineWebGL;
