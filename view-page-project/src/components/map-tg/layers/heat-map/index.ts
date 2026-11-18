import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, filter, isArray, forEach, debounce, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getPicUrl, getStaticData, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

interface HeatMapLayerOpt {
    id: string;
    name: string;
    coordType: number;
    coordTypeZ: number;
    coordZ: number;
    type: string;
    alpha: number;
    colorMax: string;
    colorMin: string;
    valueMax: number;
    valueMin: number;
    radius: number;
    visible: boolean;
    autoLevel: boolean;
    data: Array<any>;
}

interface TopPointLayerOpt {
    id: string;
    name: string;
    coordType: number;
    coordTypeZ: number;
    visible: boolean;
    autoScale: boolean;
    data: Array<any>;
    legends: [
        {
            name: string;
            color: string;
            iconName: string;
            iconScale: number;
            labelScale: number;
        }
    ];
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class HeatMapTG extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    foucusInteration: boolean = false; // 标识符，用来判断当前是否为聚焦状态
    dataInfo: any[] = [];
    pointDataInfo: any[] = [];

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get heatOpt() {
        return this.config && getConfigs(this.config)?.heatOpt;
    }

    get maxData() {
        return this.config && getConfigs(this.config)?.maxData;
    }

    get topPointLayerName() {
        return `${this.layerName}-top-graphic`;
    }

    get jsonData() {
        return this.config && getConfigs(this.config).jsonData;
    }

    get jsonPointData() {
        return this.config && getConfigs(this.config).jsonPointData;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    getData(nv: any, para?: any) {
        this.commonGetData(nv, para);
        // this.stateChange(this.id, true, "LAYER");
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
        // this.layerStateChange(layerInfo);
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
        this.addHeat();
    }

    dealData() {
        let curData: Array<any> = cloneDeep(this.cardData);
        const { xField, yField, zField, valueField } = this.common;
        const validData = curData.filter(
            val => Object.prototype.hasOwnProperty.call(val, xField) && Object.prototype.hasOwnProperty.call(val, yField) && Object.prototype.hasOwnProperty.call(val, valueField)
        );
        const filterData = validData.map((item: any) => {
            item.coord = item.coord ?? [item[xField], item[yField]];
            item.coordZ = item[zField] ?? 0;
            return {
                coord: item.coord,
                coordZ: item.coordZ,
                value: item[valueField]
            };
        });
        const { maxDataLength, enableText, matchField } = this.maxData;
        validData.sort((a, b) => b[valueField] - a[valueField]);
        const topPointData = validData.slice(0, maxDataLength).map((item: any, index: number) => {
            let label = enableText ? item[matchField] : "";
            if (typeof label === "number") label = label.toFixed(2);
            item.id = index + "-" + Date.now();
            item.type = "topPointStyle";
            item.label = label ?? "";
            item.coord = item.coord ?? [item[xField], item[yField]];
            item.coordZ = item[zField] ?? 0;
            return item;
        });
        return {
            filterData,
            topPointData
        };
    }

    dealOptions() {
        const jsonData = (this.jsonData ?? {}) as HeatMapLayerOpt;
        jsonData.id = this.layerName;
        const jsonPointData = (this.jsonPointData ?? {}) as TopPointLayerOpt;
        jsonPointData.id = this.topPointLayerName;
        return {
            jsonData,
            jsonPointData
        };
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
            overlayType: "heatMapLayer",
            visible
        };
        this.emap.uniCall("setOverlayVisibility", jsonData, (result: any) => {
            console.log(result);
        });
        let jsonPointData = {
            id: this.topPointLayerName,
            overlayType: "landmarkLayer",
            visible
        };
        this.emap.uniCall("setOverlayVisibility", jsonPointData, (result: any) => {
            console.log(result);
        });
    }

    clearLayer(): Promise<void> {
        this.dataInfo = [];
        this.pointDataInfo = [];
        return new Promise(resolve => {
            let jsonData = {
                id: this.layerName,
                overlayType: "heatMapLayer"
            };
            let jsonPointData = {
                id: this.topPointLayerName,
                overlayType: "landmarkLayer"
            };
            let pickJsonData = {
                overlayType: "landmarkLayer",
                type: "click",
                idLayer: this.topPointLayerName
            };
            this.emap.uniCall("endPickOverlay", pickJsonData, (result: any) => {
                console.log(result);
            });
            this.emap.uniCall("removeOverlay", jsonData, (result: any) => {
                resolve();
                console.log(result, "清除热力图");
            });
            this.emap.uniCall("removeOverlay", jsonPointData, (result: any) => {
                resolve();
                console.log(result, "清除顶峰点位图");
            });
        });
    }

    clickCbFn(event: any) {
        const id = event.id;
        const featureInfo = this.pointDataInfo.find(a => String(a.id) === id);
        if (!featureInfo) return;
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

    async addHeat(): Promise<void> {
        await this.clearLayer();
        const dataInfo = this.dealData().filterData;
        const opts = this.dealOptions().jsonData;
        opts.data = dataInfo;
        this.dataInfo = dataInfo;
        const pointValues = dataInfo.map((item: any) => item.value);
        opts.valueMax = Math.max(...pointValues);
        opts.valueMin = Math.min(...pointValues);
        // 热力图层
        await this.emap.uniCall("addHeatMapLayer", opts, (result: any) => {
            console.log(result, "添加热力图");
            this.init = true;
        });
        // 峰值点
        if (this.maxData?.enabled) this.addTopPoint();
        // 镜头切换
        if (this.common?.zoom) this.zoomToLayer(dataInfo, opts);

        let pickJsonData = {
            overlayType: "landmarkLayer",
            idLayer: this.topPointLayerName,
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
        // opts.common.clickCallback = this.clickCbFn;
    }

    addTopPoint() {
        const pointDataInfo = this.dealData().topPointData;
        const pointOpts = this.dealOptions().jsonPointData;
        pointOpts.data = pointDataInfo;
        this.pointDataInfo = pointDataInfo;
        this.emap.uniCall("addLandmarkLayer", pointOpts, (result: any) => {
            console.log(result, "添加峰值点");
            this.init = true;
        });
    }

    zoomToLayer(dataInfo: any, opts: any) {
        const { pitch, distance } = this.common;
        this.emap.uniCall("setCamera", {
            centerCoord: dataInfo[0].coord,
            coordType: opts.coordType,
            coordTypeZ: opts.coordTypeZ,
            coordZ: dataInfo[0].coordZ,
            distance,
            heading: 0,
            pitch,
            duration: 1,
            fly: true
        });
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

    clickElement(id: string, layerName?: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.clickLayerElement(layerName ?? this.topPointLayerName, id);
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

    // 1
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
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        // this.clearLayer();
        this.emap.clearLayer(this.layerName);
        this.emap.clearLayer(this.topPointLayerName);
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

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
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

HeatMapTG.staticData = data;
HeatMapTG.staticConfig = settings;
HeatMapTG.staticInteraction = interaction;
HeatMapTG.getConfigs = getConfigs;

export default HeatMapTG;
