import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, isArray, forEach, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getRgbaPointOne, getDynamicData, getInteraction, getmappingPara, getPicUrl, getStaticData, getstringifyPara, compareLowerCase } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface PointOpt {
    layerName: string | undefined;
    dataSettings: {
        data: any[] | undefined;
    };
    eventSettings: {
        mouseclickEnabled: boolean;
        mouseclickCallback: Function | undefined;
    };
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class StandardPoint extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    foucusInteration: boolean = false; // 标识符，用来判断当前是否为聚焦状态
    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    backendData: any = {};
    pointList: Array<any> | null = null;
    createMode: boolean = this.$route.name !== "view";

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get pointOpt() {
        return this.config && getConfigs(this.config)?.pointOpt;
    }

    get awaken() {
        return this.config && getConfigs(this.config)?.awaken;
    }
    get zoomOnDrawLayer() {
        return this.config && getConfigs(this.config)?.zoomOnDrawLayer;
    }

    get clickEventName() {
        return `drawPointsClick${this.layerName}`;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    get clickZoomPot() {
        return this.config && getConfigs(this.config)?.clickZoomPot;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getData(nv: any, para?: any) {
        this.emap.clearLayer(this.layerName);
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
        this.drawPoints();
    }

    dealData() {
        let self = this;
        let curData: Array<any> = cloneDeep(this.cardData);
        // return curData.map((item: any) => {});
        return curData;
    }

    dealOptions() {
        const layerName = this.layerName as string;
        const data = this.dealData();
        const pointOpt = this.pointOpt as PointOpt;

        pointOpt.layerName = layerName;
        pointOpt.dataSettings.data = data;

        return pointOpt;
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

    getCameraInfo(): any {
        let info: any = {};
        this.emap.getCameraMes((evt: any) => (info = evt));
        return {
            x: info.longitude,
            y: info.latitude,
            height: info.height,
            heading: info.heading,
            roll: info.roll,
            pitch: info.pitch,
            zoom: info.level
        };
    }

    clickCbFn(featureInfo: any) {
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));

        if (this.clickZoomPot?.isClickCenter === "autoCenter") {
            let zoomLevel;
            if (this.clickZoomPot?.autoZoom === "open") {
                zoomLevel = this.clickZoomPot?.autoZoomLevel;
            } else {
                zoomLevel = this.getCameraInfo().zoom;
            }
            this.emap.centerAndZoom(featureInfo.x, featureInfo.y, zoomLevel, undefined, undefined, { auto: true });
        }
    }

    // mounted() {
    //     let that = this;
    //     setTimeout(function() {
    //         that.drawPoints();
    //     }, 10);
    // }
    drawPoints(): void {
        const opts = this.dealOptions();
        opts.eventSettings.mouseclickCallback = this.clickCbFn;
        this.emap.Point(opts).then(() => {
            if (this.zoomOnDrawLayer) {
                this.emap.zoomToLayer(this.layerName);
            }
            // 判断是否聚焦
            if (this.foucusInteration) {
                this.clickElement(this.paramInteraction?.id);
            }
        });
        this.init = true;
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
        this.emap.clearLayer(this.layerName, "marker");
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clickElement(id: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.clickLayerElement(this.layerName, id);
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName, "marker");
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName, "marker") : this.emap.hideLayer(this.layerName, "marker");
        this.clearOther();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //元素聚焦
    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!this.isShow) {
            this.foucusInteration = true;
            this.init = false;
            this.layerShow();
        } else {
            this.clickElement(this.paramInteraction?.id);
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!this.isShow && !this.awaken) return;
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
        this.emap.clearLayer(this.layerName, "marker");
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
            this.clickElement(active.id);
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
        this.foucusInteration = false;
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

StandardPoint.staticData = data;
StandardPoint.staticConfig = settings;
StandardPoint.staticInteraction = interaction;
StandardPoint.getConfigs = getConfigs;

export default StandardPoint;
