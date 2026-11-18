import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara, resolveXuanzangServerUrl } from "@/common/utils/function";
import MapLayerBase from "../../common/engine-extension/mixin";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
interface LineData {
    geometry: {
        coordinates: number[][] | number[][][];
        type: string;
    };
    [propName: string]: any;
}

interface LineClickData {
    geoPos: {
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
class LineXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    get layerName() {
        return this.effectiveEngineName || `wukong-Line-${this.id}`;
    }
    createMode: boolean = this.$route.name !== "view";
    filterString: string = "";
    serviceUrl: string = "";
    sceneId: string = "";
    lineHandle: any;
    focusInteraction: boolean = false;

    get options() {
        return this.config && getConfigs(this.config);
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    created() {
        this.onEventBus();
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
        this.sceneId = this.emap.baseInfo.sceneId;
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
        this.renderLine();
    }

    clearLayer() {
        if (this.lineHandle) {
            this.lineHandle.unBindEvent("LEFT_CLICK");
            this.destroyEngineLayer();
            this.lineHandle = null;
        }
        this.clearOther();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    async renderLine(): Promise<void> {
        const newOpt = this.dealOptions();
        let data;
        if (this.dataWay === "panel") {
            data = cloneDeep(this.cardData);
            if (!this.isValidData()) {
                this.$message.warn("无数据可用！", 1);
                return;
            }
        } else {
            if (!newOpt.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
            const features = await this.execQueryTask(newOpt.usageID, this.sceneId);
            data = {
                type: "FeatureCollection",
                features
            };
        }
        newOpt.dataSettings = {
            data: data
        };
        const opt = { ...newOpt.opt, layerName: this.layerName };
        opt.dataSettings.data = data;
        const lineHandle = await this.createEngineLayer("line", opt);
        lineHandle?.bindEvent("LEFT_CLICK", this.clickCb);
        if (newOpt.zoom) {
            lineHandle?.zoom();
        }
        this.lineHandle = lineHandle;
        if (this.focusInteraction) this.layerActive();
        this.init = true;
    }

    async execQueryTask(layerID: number, sceneUid = "") {
        let whereStr = "";
        if (this.options.where?.length > 0) {
            whereStr = JSON.stringify(this.options.where);
        }
        const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, { phyLayerId: layerID, sceneUid: sceneUid, outGeoJsonEnable: true, whereStr });
        if (!res?.result || res.result?.hasError) {
            console.error("查询矢量服务失败");
            return [];
        }
        return res.result;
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
        const { geoPos, properties } = featureInfo;
        if (!geoPos) return;
        const point = {
            x: geoPos.longitude,
            y: geoPos.latitude,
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

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.lineHandle?.show();
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.clearLayer();
        } else {
            this.lineHandle?.hide();
            this.clearOther();
        }
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerActive() {
        const id = this.paramInteraction?.id;
        if (!id) return;
        let ids = [id];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.lineHandle?.focus({ id: ids, zoom: true, isClickTriggered: true });
    }

    // 元素聚焦
    layerFocus() {
        if (!this.isShow) {
            this.focusInteraction = true;
            this.layerShow();
        } else {
            this.layerActive();
        }
    }
    layerReset() {
        this.paramInteraction = {};
        this.filterString = "";
        this.focusInteraction = false;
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
        this.destroyEngineLayer();
    }
    // 图层请求数据
    layerRequest() {
        this.isShow = true;
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data, this.paramInteraction);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 图层交互
    layerInteraction(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            // 防止图层未加载的情况定位
            this.lineHandle?.focus({ id: [active.id], zoom: true });
        }
        // 交互根据条件加载图层的情况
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
                    else this.layerInteraction(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.focusInteraction = false;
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

LineXZ3d.staticData = data;
LineXZ3d.staticConfig = settings;
LineXZ3d.staticInteraction = interaction;
LineXZ3d.getConfigs = getConfigs;

export default LineXZ3d;
