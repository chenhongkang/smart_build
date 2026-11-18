import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
interface LineData {
    geometry: {
        coordinates: number[][] | number[][][];
        type: string;
    };
    [propName: string]: any;
}

interface LineClickData {
    position: {
        latitude: number;
        longitude: number;
    };
    properties: any;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Line3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    layerName?: string = undefined;
    clickEventName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";
    filterString: string = "";

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.clickEventName = `showPolylineClick${this.layerName}`;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    getDataDefault() {
        if (this.isShow) {
            this.getData(this.data);
        } else {
            this.hideActiveLayer();
        }
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        this.clearLayer();
        this.renderLine();
    }

    clearLayer() {
        this.emap.clearLayer(this.layerName);
        this.emap.removeEventBind(this.clickEventName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    renderLine(): void {
        // 再次执行
        const newOpt = this.dealOptions();
        let data;
        if (this.dataWay) {
            data = this.dataWay === "panel" ? cloneDeep(this.cardData) : null;
            if (this.dataWay === "panel" && !this.isValidData()) {
                this.$message.warn("无数据可用！", 1);
                return;
            }
            if (this.dataWay === "usage" && !newOpt.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        } else {
            data = cloneDeep(this.cardData);
            if (!newOpt.usageID && !this.isValidData()) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        }
        this.filterString && (newOpt.filterString = this.filterString);
        this.emap.lineOperation(newOpt, data);
        this.init = true;
    }

    isValidData(): boolean {
        if (!this.cardData) return false;
        // 数组
        if (Array.isArray(this.cardData)) {
            // 空
            if (this.cardData.length === 0) return false;
        }
        return true;
    }

    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    dealData(): Array<LineData> {
        const dataArray: Array<LineData> = cloneDeep(this.cardData);
        return dataArray;
    }

    dealOptions() {
        const styleOptions: any = cloneDeep(getConfigs(this.config));
        styleOptions.layerName = this.layerName;
        // 回调事件
        this.addEventsToOption(styleOptions);
        return styleOptions;
    }

    addEventsToOption(styleOptions: any) {
        styleOptions.eventSetting.callback = this.clickCb.bind(this);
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

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(featureInfo: LineClickData) {
        // const feature = featureInfo[0];
        // const lineProperties = omit(feature, ["globePosition3D", "mousePostion3D", "mouseWindowPosition", "positions", "type", "width", "color", "dashLength"]);
        const { position, properties } = featureInfo;
        const point = {
            x: position.longitude,
            y: position.latitude,
            ...properties
        };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    showLayer(id: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.clickLayerElement(this.layerName, id);
    }

    flyLayer(id: string, para?: any) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.flyToLayerElement(this.layerName, id, para);
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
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

    //元素聚焦
    layerFocus() {
        // 查看三维逻辑，此图层暂不支持元素聚焦
        // const id = this.paramInteraction.id;
        // if (this.isShow) {
        //     this.flyLayer(id);
        //     this.showLayer(id);
        // } else {
        //     // 由于未看到图层加载后的回调，暂不添加图层隐藏状态下的聚焦逻辑
        //     this.layerShow();
        // }
    }
    layerReset() {
        this.paramInteraction = {};
        this.filterString = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName);
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data, this.paramInteraction);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
            this.flyLayer(active.id);
            this.showLayer(active.id);
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    if (item.action === "layer") {
                        this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                            if (Array.isArray(objValue)) {
                                return srcValue;
                            }
                        });
                        if (other) {
                            (<any>this)?.[other.layerOnType]?.();
                        } else {
                            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
                        }
                    }
                },
                this
            );
        });
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Line3D.staticData = data;
Line3D.staticConfig = settings;
Line3D.staticInteraction = interaction;
Line3D.getConfigs = getConfigs;

export default Line3D;
