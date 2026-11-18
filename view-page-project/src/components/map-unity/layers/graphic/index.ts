import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, isArray, forEach, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getRgbaPointOne, getDynamicData, getInteraction, getmappingPara, getPicUrl, getStaticData, getstringifyPara, compareLowerCase } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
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

    foucusInteration: boolean = false; // 标识符，用来判断当前是否为聚焦状态
    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    backendData: any = {};
    pointList: Array<any> | null = null;
    createMode: boolean = this.$route.name !== "view";
    subLayerVisible: any = {}; // 记录每个子图层显隐状态
    subLayerData: any = {}; // 记录子图层数据

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get effectStyle() {
        return this.config && getConfigs(this.config)?.effectStyle;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get clusterStyle() {
        return this.config && getConfigs(this.config)?.clusterStyle;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get clickZoomPot() {
        return this.config && getConfigs(this.config)?.clickZoomPot;
    }

    get clickEventName() {
        return `drawPointsClick${this.layerName}`;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }
    // 子图层
    get initOptions() {
        return this.config && getConfigs(this.config);
    }
    // hth 子图层相关，获取配置项
    get styleType() {
        return this.config && getConfigs(this.config)?.textStyle?.styleType;
    }
    // hth 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getData(nv: any, para?: any) {
        if (this.styleType === "condition") {
            // 子图层逻辑
            this.emap.clearLayer(this.layerName);
            this.subLayerList.forEach((subLayer: any) => {
                this.getSubLayerData(this.data, subLayer?.style, subLayer?.id);
                this.stateChange(subLayer.id ?? this.id, true, "SUBLAYER");
            });
        } else {
            let subLayerName;
            this.subLayerList.forEach((subLayer: any) => {
                subLayerName = this.getSubLayerName(subLayer?.id);
                this.emap.clearLayer(subLayerName);
            });
            this.commonGetData(nv, para);
            this.stateChange(this.id, true, "LAYER");
        }
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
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

    // hth 子图层相关
    getSubLayerData(nv: any, style: any, id: string, noReload = false) {
        const self = this;
        const conditionField: string = this.textStyle?.conditionField;
        const conditionType: string = this.textStyle?.conditionType;
        if (compareLowerCase(nv?.type, "StaticData")) {
            setTimeout(() => {
                let cardData: any[] = getStaticData(this?.data);
                let newData: any[] = cardData.filter((cd: any) => cd[conditionField] == style.value);
                self.showSubLayerPosition(newData, style, id);
            }, 0);
        }
        if (compareLowerCase(nv?.type, "DynamicData")) {
            const para = cloneDeep(this.paramInteraction);
            let cb;
            if (conditionType === "backend") {
                // 后端过滤
                para[conditionField] = style.value;
                cb = (resData: any) => {
                    //动态数据
                    if (noReload) this.backendData[id] = resData;
                    self.showSubLayerPosition(resData, style, id);
                };
            } else {
                // 前端过滤
                cb = (resData: any, responseData: any) => {
                    //动态数据
                    this.pointList = resData;
                    resData = resData.filter((a: any) => {
                        return a[conditionField] == style?.value;
                    });
                    self.responseData = responseData;
                    self.showSubLayerPosition(resData, style, id);
                };
            }

            if (!this.createMode && conditionType === "backend" && noReload && this.backendData[id]) {
                cb(this.backendData[id], self.responseData);
                return;
            }

            if (!this.createMode && conditionType !== "backend" && this.pointList) {
                cb(this.pointList, self.responseData);
                return;
            }

            getDynamicData({
                that: this,
                data: { ...nv, ...(conditionType === "backend" ? { subLayer: { id } } : {}) },
                para,
                cb
            });
        }
    }

    showSubLayerPosition(pdata: any[], style: any, id: string) {
        let newOptions: any = cloneDeep(this.initOptions);
        newOptions.textStyle.symbolUrl = getPicUrl(style.symbolUrl);
        newOptions.textStyle.scale = style.scale;
        // 统一聚类如果关闭，则使用子图层的聚类设置
        if (newOptions.textStyle.unionClusterEnabled) {
            console.log("use sublayer cluster");
            newOptions.clusterStyle.scale = style.subClusterScale;
            newOptions.clusterStyle.symbolUrl = getPicUrl(style.subClusterSymbolUrl);
            newOptions.clusterStyle.clusterEnabled = style.subClusterEnabled;
        }
        this.subLayerData[id] = pdata; // 记录子图层数据
        this.drawPoints(this.getSubLayerName(id), pdata, this.dealOptions(newOptions));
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

    @Watch("subLayerList")
    onSubLayerListChange(nv: any[], ov: any[]) {
        if (!ov) return;
        if (nv.length < ov.length) {
            const newIds = nv.map(item => item.id);
            const deleteLayer = ov.filter((item: any) => !newIds.includes(item.id));
            deleteLayer.forEach(item => this.emap.clearLayer(this.getSubLayerName(item.id)));
        }
    }

    dealData() {
        let self = this;
        let curData: Array<any> = cloneDeep(this.cardData);
        return curData.map((item: any) => {
            let fieldArr = self?.textStyle?.matchField.split(".");
            let textValue = "";
            if (Array.isArray(fieldArr)) {
                for (let i = 1; i < fieldArr.length; i++) {
                    if (!fieldArr[i]) continue;
                    textValue = item[fieldArr[i]];
                }
            }
            return { ...item, textValue };
        });
    }

    dealOptions(opt?: any) {
        let common = {
            ...cloneDeep(opt?.common ?? this.common),
            mouseClickEnabled: true,
            mouseOverEnabled: true,
            loadedCallback: () => {
                //判断是否聚焦
                if (this.foucusInteration) {
                    this.clickElement(this.paramInteraction?.id);
                }
            }
        };
        let textStyle = cloneDeep(opt?.textStyle ?? this.textStyle);
        let effectStyle = cloneDeep(this.effectStyle);
        let clusterStyle = cloneDeep(opt?.clusterStyle ?? this.clusterStyle);
        textStyle.symbolUrl && (textStyle.symbolUrl = getPicUrl(textStyle.symbolUrl));
        clusterStyle.symbolUrl && (clusterStyle.symbolUrl = getPicUrl(clusterStyle.symbolUrl));
        clusterStyle.clusterEnabled = clusterStyle.clusterEnabled === "open" ? true : false;
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
        }
        for (const key in clusterStyle) {
            if (key.indexOf("Color") > -1) clusterStyle[key] = getRgbaPointOne(clusterStyle[key], 1);
        }
        effectStyle?.effectEnabled && (effectStyle[effectStyle.effect] = true);
        const sequenceAnimationStyle = this.developer?.code?.sequenceAnimationStyle;
        if (sequenceAnimationStyle && sequenceAnimationStyle.enabled) {
            textStyle.symbolUrl = sequenceAnimationStyle.symbolUrl || "images/point/AlertSequence.png";
        }
        if (this.developer?.code?.depthSettings) {
            const depthSettings = this.developer.code.depthSettings;
            return {
                common,
                textStyle,
                effectStyle,
                clusterStyle,
                depthSettings
            };
        } else {
            return {
                common,
                textStyle,
                effectStyle,
                clusterStyle
            };
        }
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
        let zoomLevel;
        const heading = this.developer?.code?.focusViewOptions?.heading;
        const pitch = this.developer?.code?.focusViewOptions?.pitch;
        if (this.foucusInteration) {
            zoomLevel = this.clickZoomPot?.autoZoomLevel;
            this.emap.centerAndZoom(featureInfo.x, featureInfo.y, zoomLevel, heading, pitch, { auto: true });
            this.foucusInteration = false;
        } else if (this.clickZoomPot?.isClickCenter === "autoCenter") {
            if (this.clickZoomPot?.autoZoom === "open") {
                zoomLevel = this.clickZoomPot?.autoZoomLevel;
            } else {
                zoomLevel = this.getCameraInfo().zoom;
            }
            this.emap.centerAndZoom(featureInfo.x, featureInfo.y, zoomLevel, heading, pitch, { auto: true });
        }
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
    }

    mounted() {
        this.isSubLayer = this.styleType === "condition";
    }

    drawPoints(name?: string, data?: any, opt?: any): void {
        const layerName = name ?? this.layerName;
        const dataInfo = data ?? this.dealData();
        const opts = opt ?? merge({}, this.dealOptions(), this.developer?.code || {});
        this.emap.clearLayer(layerName, "marker");
        opts.common.clickCallback = this.clickCbFn;
        opts.common.zoomPitch = this.developer?.code?.zoomPitch;
        opts.common.zoomLevel = this.developer?.code?.zoomLevel;
        this.emap.drawPoints(layerName, dataInfo, opts);
        this.init = true;
        if (this.developer.code?.viewSettingOptions?.viewSettingEnable && !this.foucusInteration) {
            const { x, y, level, heading, pitch } = this.developer.code.viewSettingOptions;
            this.emap?.centerAndZoom(x, y, level, heading, pitch, { auto: true });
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
        this.emap.clearLayer(this.layerName, "marker");
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clickElement(id: string, layerName?: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.clickLayerElement(layerName ?? this.layerName, id, this.developer?.code.focusViewOptions);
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

    async subLayerControl(active: boolean, id: string) {
        this.subLayerVisible[id] = active;
        if (active) {
            const curSubLayer = this.subLayerList.find((subLayer: any) => subLayer.id === id);
            if (!curSubLayer) return;
            this.needLayers.push({ data: this.data, style: curSubLayer.style, id, noReload: !this.needReload() });
            this.getSubLayerData(this.data, curSubLayer.style, id, !this.needReload());
        } else {
            let subLayerName = this.getSubLayerName(id);
            this.emap.clearLayer(subLayerName);
            this.clearOther();
        }
    }

    //元素聚焦
    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.interactive?.focusWithLayerHide)) return;
        if (this.styleType === "condition") {
            if (!this.init) {
                this.emap.clearLayer(this.layerName);
                this.subLayerList.forEach((subLayer: any) => {
                    this.getSubLayerData(this.data, subLayer?.style, subLayer?.id);
                });
            }
            setTimeout(() => {
                let subLayerID: string | undefined = undefined;
                for (let id in this.subLayerData) {
                    const re = this.subLayerData[id].find((it: { id: any }) => it.id === this.paramInteraction?.id);
                    if (re) {
                        subLayerID = id;
                        break;
                    }
                }
                if (!subLayerID) return;
                this.clickElement(this.paramInteraction?.id, this.getSubLayerName(subLayerID as string));
                this.stateChange(subLayerID, true, "SUBLAYER");
            }, 800);
            // 首先需要获取指定id所在的子图层id
            // const subLayerID = this.subLayerList.find((s: any) => {
            //     console.log(s);
            //     console.log(this.data);
            //     debugger;
            // });
            // if (!this.isShow) {
            // } else {
            // }
        } else {
            // 原本逻辑
            if (!this.isShow) {
                this.foucusInteration = true;
                this.init = false;
                this.layerShow();
            } else {
                this.clickElement(this.paramInteraction?.id);
            }
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.interactive?.awakenWithLayerHide)) return;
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
        if (this.styleType === "condition") {
            for (let subLayer of this.subLayerList) {
                const layerName = this.getSubLayerName(subLayer?.id);
                this.emap.clearLayer(layerName, "marker");
                this.stateChange(subLayer.id ?? this.id, false, "SUBLAYER");
            }
        } else {
            this.emap.clearLayer(this.layerName, "marker");
            this.stateChange(this.id, false, "LAYER");
        }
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
                    if (opt && opt.type === "SUBLAYER") {
                        // 子图层的菜单显隐逻辑
                        let subLayerID = opt.subLayerID;
                        subLayerID && this.subLayerControl(active, subLayerID);
                    } else {
                        // 原逻辑
                        if (typeof active === "boolean") {
                            //菜单控制显示隐藏时，清空条件（重置）
                            this.paramInteraction = {};
                            this.layerControl(active);
                        } else {
                            this.layerInteration(active);
                        }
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

Graphic.staticData = data;
Graphic.staticConfig = settings;
Graphic.staticInteraction = interaction;
Graphic.getConfigs = getConfigs;

export default Graphic;
