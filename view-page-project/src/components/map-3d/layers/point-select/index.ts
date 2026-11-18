import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, isNil, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getStaticData } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class PointSelect extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap!: any;

    layerNames: string = "";
    selectX: number = 0;
    selectY: number = 0;
    paramInteraction: any = {};

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get selectOpt() {
        return this.config && getConfigs(this.config)?.selectOpt;
    }

    //主要是上游组件传递下来的受控模式
    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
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
        this.pointSelect();
    }

    // 地图选点
    pointSelect() {
        if (!this.paramInteraction.startDrop) {
            return;
        }
        const zoom = this.selectOpt?.zoom ? true : false;
        const setIcon = this.selectOpt?.showDefaultIcon ? (this.selectOpt?.imgUrl ? this.selectOpt?.imgUrl : 2) : 0;
        this.emap.pointSelect(setIcon, zoom, {
            clickCallback: this.pointSelectCallback
        });
        this.changeCursor("image");
    }

    pointSelectCallback(e: { latitude: number; longitude: number }) {
        this.selectX = e.longitude;
        this.selectY = e.latitude;
        this.changeCursor("auto");
        const coords = {
            x: this.selectX,
            y: this.selectY
        };
        console.log("PointSelect", coords);
        if (coords.x && coords.y) {
            this.setInteraction(coords);
        }
    }

    changeCursor(type: string, preventClick?: boolean) {
        const container = document.getElementsByClassName("globemap-iframe");
        const iframe = container[0] as HTMLIFrameElement;
        if (iframe && iframe.contentDocument) {
            const cursorImg = require("./assets/point-select.png");
            const cursorType = type === "image" ? `url(${cursorImg}) 20 40,auto` : type;
            const eventType = preventClick ? "none" : "auto";
            iframe.contentDocument.body.style.cssText = `cursor: ${cursorType}; pointer-events:${eventType};`;
        }
    }

    setInteraction(para: { x: number; y: number }) {
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, para));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(para, item)));
        let layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, para));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(para, item)));
    }

    clear() {
        // 清除绘制点
        this.emap.pointSelect("cancel", false);
        this.emap.clearLayer(this.layerName);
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
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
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
        // 清除绘制点
        this.emap.pointSelect("cancel", false);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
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

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteration(active);
                },
                this
            );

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

    onInterationBus(info: any, other: any, item: any) {
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
        }
    }

    created() {
        this.onEventBus();
    }

    mounted() {}

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PointSelect.staticData = data;
PointSelect.staticConfig = settings;
PointSelect.staticInteraction = interaction;
PointSelect.getConfigs = getConfigs;

export default PointSelect;
