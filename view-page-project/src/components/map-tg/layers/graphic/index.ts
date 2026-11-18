import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, isArray, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

interface LandmarkLayerOpt {
    id: string;
    name: string;
    coordType: 0;
    coordTypeZ: 0;
    autoScale: boolean;
    visible: boolean;
    legends: [
        {
            name: "defaultMarkStyle";
            color: string;
            iconName: string;
            iconScale: number;
            labelScale: number;
        }
    ];
    data: Array<any>;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Graphic extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;

    focusInteration: boolean = false; // 标识符，用来判断当前是否为聚焦状态
    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    backendData: any = {};
    pointList: Array<any> | null = null;
    createMode: boolean = this.$route.name !== "view";
    dataInfo: any[] = [];
    clickID: string | undefined;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get jsonData() {
        return this.config && getConfigs(this.config).jsonData;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get other() {
        return this.config && getConfigs(this.config)?.other;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getData(nv: any, para?: any) {
        this.commonGetData(nv, para);
        this.stateChange(this.id, true, "LAYER");
    }

    @Watch("pointList", { deep: true })
    async onPointList(nv: any, ov: any) {
        if (!this.createMode && !ov && nv) {
            let isReload = false;
            if (isReload) this.pointList = null;
        }
    }

    @Watch("isShow")
    showChange() {
        if (this.isSubLayer) {
            return;
        }
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
    }

    stateChange(id: string, state: boolean, type: "LAYER" | "SUBLAYER") {
        const layerInfo: LayerState = { id, state, type };
        this.layerStateChange(layerInfo);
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
        this.drawPoints();
    }

    dealData() {
        let self = this;
        let curData: Array<any> = cloneDeep(this.cardData);
        const { enableText, matchField } = self?.textStyle;

        const filterData = curData
            .filter(
                val =>
                    Object.prototype.hasOwnProperty.call(val, "id") &&
                    (Object.prototype.hasOwnProperty.call(val, "coord") || (Object.prototype.hasOwnProperty.call(val, "x") && Object.prototype.hasOwnProperty.call(val, "y")))
            )
            .map((item: any) => {
                const label = enableText ? item[matchField] : "";
                item.label = label ?? "";
                item.type = "defaultMarkStyle";
                item.coord = item.coord ?? [item.x, item.y];
                item.coordZ = item.z ?? 0;

                return item;
            });
        return curData;
    }

    dealOptions() {
        const jsonData = (this.jsonData ?? {}) as LandmarkLayerOpt;
        jsonData.id = this.layerName;
        return jsonData;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(infoWindowList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, infoWindowList));
    }

    getComponentList(componentList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, componentList));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    setOverlayVisibility(visible: boolean): void {
        this.isShow = visible;
        let jsonData = {
            id: this.layerName,
            overlayType: "landmarkLayer",
            visible
        };

        this.emap.uniCall("setOverlayVisibility", jsonData, (result: any) => {
            console.log(result);
        });
    }
    clearLayer(): Promise<void> {
        this.dataInfo = [];
        return new Promise(resolve => {
            let jsonData = {
                id: this.layerName,
                overlayType: "landmarkLayer"
            };
            let pickJsonData = {
                overlayType: "landmarkLayer",
                type: "click",
                idLayer: this.layerName
            };
            this.emap.uniCall("endPickOverlay", pickJsonData, (result: any) => {
                console.log(result);
            });
            this.emap.uniCall("removeOverlay", jsonData, (result: any) => {
                resolve();
            });
        });
    }

    clickCbFn(event: any) {
        const id = this.clickID || event.id;
        this.clickID = undefined;
        const featureInfo = this.dataInfo.find(a => String(a.id) === id);
        if (!featureInfo) return;

        featureInfo.modelType = "layer";
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
    }

    mounted() {}

    async drawPoints(): Promise<void> {
        await this.clearLayer();
        const dataInfo = this.dealData();
        const opts = this.dealOptions();
        opts.data = dataInfo;
        this.dataInfo = dataInfo;
        await this.emap.uniCall("addLandmarkLayer", opts, (result: any) => {
            console.log(result);
            this.init = true;
        });
        if (this.other?.zoom) {
            const { pitch, distance } = this.other;
            let jsonData = {
                id: this.layerName,
                overlayType: "landmarkLayer",
                pitch: pitch,
                heading: 0,
                distance: distance
            };
            this.emap.uniCall("focusById", jsonData, (result: any) => {
                console.log(result);
            });
        }

        let pickJsonData = {
            overlayType: "landmarkLayer",
            idLayer: this.layerName,
            type: "click",
            allowMultiple: false,
            isShowDecorator: true
        };

        this.emap.uniCall("pickOverlay", pickJsonData);

        this.emap.uniCall(
            "addEventListener",
            {
                eventName: "onClickOverlayResult",
                callback: this.clickCbFn
            },
            (result: any) => {
                console.log(result);
            }
        );

        // 如果是通过元素聚焦，因为图层未显示，从而触发到该处逻辑，则需要在点位显示后继续完成元素聚焦
        if (this.focusInteration) {
            this.focusInteration = false;
            this.focusLayerElement(this.paramInteraction?.id);
        }
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        // clearLayer新增第二个参数用于飞渡，如果是晶石，也不会影像
        this.clearLayer();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.setOverlayVisibility(true);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.clearLayer() : this.setOverlayVisibility(false);
        this.clearOther();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    focusLayerElement(id: number | string | undefined) {
        if (id === undefined) {
            return;
        }
        const { pitch, distance } = this.other;
        let jsonData = {
            id: String(id),
            idLayer: this.layerName,
            layerType: "landmarkLayer",
            pitch,
            heading: 0,
            distance
        };
        this.emap.uniCall("focusByLayer", jsonData, (result: any) => {
            console.log(result);
        });

        // 特殊情况下， 仅聚焦，不触发点击
        if (this.developer.onlyFocus) {
            return;
        }

        // 清除图层选择状态
        this.emap.uniCall("clearOverlaySelected", {}, (result: any) => {
            console.log(result); // 清除全部图层对象选中状态，并对其置 selected: false
        });

        // 点击图层
        this.clickID = String(id);
        let clickJsonData = {
            id: String(id),
            overlayType: "landmarkLayer",
            idLayer: this.layerName,
            selected: true
        };
        this.emap.uniCall("clickOverlay", clickJsonData, (result: any) => {
            console.log(result);
        });
    }
    //元素聚焦
    // hth 兼容旧版组件，替代触发layerInteration
    async layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!this.isShow) {
            this.focusInteration = true;
            this.init = false;
            this.layerShow();
        } else {
            this.focusLayerElement(this.paramInteraction?.id);
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!this.isShow) return;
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
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearLayer();
        this.stateChange(this.id, false, "LAYER");
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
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
            // this.clickElement(active.id);
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else {
                        this.layerInteration(active);
                    }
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
        this.focusInteration = false;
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

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Graphic.staticData = data;
Graphic.staticConfig = settings;
Graphic.staticInteraction = interaction;
Graphic.getConfigs = getConfigs;

export default Graphic;
