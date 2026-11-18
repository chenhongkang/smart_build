import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getInteraction } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";
declare const QueryTask: any;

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
class MigrationLineUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    filter: string = "";
    foucusInteration: boolean = false;

    layerName?: string = undefined;
    clickEventName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";

    get filterString() {
        return this.config && getConfigs(this.config)?.filterString;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.clickEventName = `showPolylineClick${this.layerName}`;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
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
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    renderLine(): void {
        // 再次执行
        const newOpt = this.dealOptions();
        if (!newOpt) return;

        let data;
        if (this.dataWay) {
            data = this.dataWay === "panel" ? cloneDeep(this.cardData) : null;
            if (this.dataWay === "panel") newOpt.usageID = null;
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
        // 执行事件
        if (newOpt.usageID) {
            let layer = newOpt.usageID,
                where = this.filter || this.filterString || `1=1`,
                geometry = null,
                outputField = `*`,
                returnGeometry = true,
                pointTolorence = "",
                startIndex = 0,
                maxFeatures = 10000,
                queryID = null,
                callback = (geojson: any) => {
                    this.emap.ShowMigrateLine(this.layerName, geojson, newOpt.primitiveSetting, newOpt.visiblitySetting, true, newOpt.commonSetting.zoom);
                    this.init = true;

                    this.foucusInteration && this.layerActive();
                },
                sortBy = "";

            QueryTask.default.queryFeature(layer, where, geometry, outputField, returnGeometry, pointTolorence, startIndex, maxFeatures, queryID, callback, sortBy);
        } else {
            let lineData = data;
            if (Array.isArray(data)) {
                lineData = data[0];
            }
            this.emap.ShowMigrateLine(this.layerName, lineData, newOpt.primitiveSetting, newOpt.visiblitySetting, true, newOpt.commonSetting.zoom);
            this.init = true;
            this.foucusInteration && this.layerActive();
        }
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

    // 测试数据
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
        return styleOptions;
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

    clearInfoWindow() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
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
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean, opt?: InteractWithLayerOptions) {
        this.paramInteraction = {};
        this.filter = "";
        if (opt && opt.switchLogic) {
            this.switchLogic = opt.switchLogic;
        }
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerActive() {
        if (!this.init) console.log(`${this.layer?.name}图层未加载`);
        const config = { type: "active", zoom: true };
        const keyFieldName = this.paramInteraction?.filterKey || this.keyFieldName || "";
        let ids = this.paramInteraction.id ? [this.paramInteraction.id] : [];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.emap.activeLayer(this.layerName, config, { keyFieldName: keyFieldName, values: ids });
    }

    //元素聚焦
    layerFocus(info: any) {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.interactive?.focusWithLayerHide)) return;
        if (this.isShow) {
            this.layerActive();
        } else {
            this.foucusInteration = true;
            this.layerShow();
        }
    }
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filter = "";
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
        this.clearInfoWindow();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.interactive?.awakenWithLayerHide)) return;
        this.filter = this.paramInteraction?.filterString ?? "";
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id) this.$bus.$on(this.id, this.layerControl, this);

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.foucusInteration = false;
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

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

MigrationLineUnity.staticData = data;
MigrationLineUnity.staticConfig = settings;
MigrationLineUnity.staticInteraction = interaction;
MigrationLineUnity.getConfigs = getConfigs;

export default MigrationLineUnity;
