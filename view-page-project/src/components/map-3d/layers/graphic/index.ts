import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, isNil, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getRgbaPointOne, getInteraction, getmappingPara, getPicUrl, getStaticData, getstringifyPara, getDynamicData } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface BatchedUpdateInfo {
    id: number | string;
    imageUrl?: string;
    state?: string; // 图片关键字段，如果传递了，则通过映射表查找图片url，有则更新
    lon?: string | number;
    lat?: string | number;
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
    lastFocusID: string | undefined;
    backendData: any = {};
    otherData: Array<any> | null = null;
    layerMenuData: Array<any> | null = null;
    createMode: boolean = this.$route.name !== "view";
    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    closeZoom: boolean = false;
    subLayerData: any = {}; // 记录每个子图层数据
    loadData: any = []; //加载的点位数据
    requestShow: boolean = false;
    subLayerVisible: any = {}; // 记录每个子图层显隐状态
    keyIdFiled: string = "id"; //点图层数据的主要数据
    interactLayer: string | undefined = undefined;
    activeID: any = undefined; // 作用同上
    needFilter: boolean = false; //点位展示过滤
    layerNames: Array<string> = [];
    dataLoaded: boolean = false; //点位展示过滤
    resData: any = undefined;
    filterString: string | undefined = undefined;
    subLayerFocus: boolean = false;
    isSubLayerFind: boolean = false;
    isRequest: boolean = false;
    isFirstRequest: boolean = true;
    currentSubLayers: Array<string> = [];

    get initOptions() {
        return this.config && getConfigs(this.config);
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

    get clusterStyle() {
        return this.config && getConfigs(this.config)?.clusterStyle;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get clickEventName() {
        return `showMultiObjectCurrentPositionClick${this.layerName}`;
    }

    get imgStateMap() {
        return (this.config && getConfigs(this.config)?.imgStateMap) || {};
    }

    get replaceImgByTypeState() {
        return this.config && getConfigs(this.config)?.replaceImgByTypeState;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    get clickZoomPot() {
        return this.config && getConfigs(this.config)?.clickZoomPot;
    }

    // 子图层相关，获取配置项
    get styleType() {
        return this.config && getConfigs(this.config)?.textStyle?.styleType;
    }
    // 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    getSubLayerClickEventName(id: string) {
        return `showMultiObjectCurrentPositionClick${this.getSubLayerName(id)}`;
    }

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    //主要是上游组件传递下来的受控模式
    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getData(nv: any, para?: any) {
        if (this.styleType === "condition") {
            // 子图层逻辑
            this.layerNames = [];
            this.isSubLayerFind = false;
            if (!this.subLayerList.length) return;
            this.subLayerList.forEach((subLayer: any) => {
                if (this.isSubLayerFind) return;
                this.emap.clearLayer(this.getSubLayerName(subLayer?.id));
                this.getSubLayerData(this.data, subLayer?.style, subLayer?.id);
            });
        } else {
            this.commonGetData(nv, para);
        }
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) {
            this.dataLoaded = false;
            this.resData = undefined;
            this.isFirstRequest = true;
            this.isRequest = false;
            this.getData(nv);
        }
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.layerLoad() && this.isViewMode) {
            return;
        }
        this.showMultiObjectCurrentPosition(nv, this.dealOptions(this.initOptions), this.layerName);
    }

    @Watch("subLayerList")
    onSubLayerListChange(nv: any[], ov: any[]) {
        if (!ov) return;
        if (nv.length < ov.length) {
            const newIds = nv.map(item => item.id);
            const deleteLayer = ov.filter((item: any) => !newIds.includes(item.id));
            deleteLayer.forEach(item => this.emap.removeLayer(this.getSubLayerName(item.id)));
        }
    }

    layerLoad() {
        // foucusInteration=true时是被动聚焦，则不论图层显隐与否都需要展示数据
        return this.foucusInteration || this.isShow;
    }

    dealData(pdata: any[]) {
        let self = this;
        let curData: Array<any> = cloneDeep(pdata);
        return curData.map((item: any, index: number) => {
            let fieldArr = self.textStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue, objectID: item.id || `${index + 1}` };
        });
    }

    dealOptions(options: any) {
        const that = this;
        let common = {
            ...cloneDeep(options.common),
            mouseClickEnabled: true,
            mouseOverEnabled: true,
            loadedCallback: (layerName: string) => {
                //判断是否聚焦
                if (this.foucusInteration && this.styleType !== "condition") {
                    this.clickElement(this.paramInteraction?.id);
                } else if (this.foucusInteration && this.styleType === "condition" && layerName === this.getSubLayerNameById(this.paramInteraction?.id)) {
                    setTimeout(() => {
                        this.paramInteraction?.id && this.clickElement(this.paramInteraction?.id);
                    }, 500);
                }
            }
        };
        let textStyle = cloneDeep(options.textStyle);
        let effectStyle = cloneDeep(options.effectStyle);
        let clusterStyle = cloneDeep(options.clusterStyle);
        textStyle.symbolUrl && (textStyle.symbolUrl = getPicUrl(textStyle.symbolUrl));
        clusterStyle.symbolUrl && (clusterStyle.symbolUrl = getPicUrl(clusterStyle.symbolUrl));
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
        }
        for (const key in clusterStyle) {
            if (key.indexOf("Color") > -1) clusterStyle[key] = getRgbaPointOne(clusterStyle[key], 1);
        }
        effectStyle.effectEnabled && (effectStyle[effectStyle.effect] = true);
        return {
            common,
            textStyle,
            effectStyle,
            clusterStyle
        };
    }

    @Watch("otherData", { deep: true })
    async onOtherData(nv: any, ov: any) {
        if (!this.createMode && !ov && nv) {
            this.loadFrontData(this.subLayerList);
        }
    }

    @Watch("layerMenuData", { deep: true })
    async onLayerMenuData(nv: any, ov: any) {
        if (!this.createMode && !ov && nv) {
            this.loadFrontData(this.needLayers);
        }
    }

    loadFrontData(needLayers: any[]) {
        let isReload = false;
        for (let subLayer of needLayers) {
            isReload = !subLayer.noReload;
            this.getSubLayerData(subLayer.data || this.data, subLayer.style, subLayer.id, subLayer.noReload || !this.needReload());
        }
        if (isReload) this[this.triggerType] = null;
    }

    // 子图层相关
    getSubLayerData(nv: any, style: any, id: string, noReload = false) {
        const self = this;
        const conditionField: string = this.textStyle?.conditionField;
        const conditionType: string = this.textStyle?.conditionType;
        let isFind = false;
        let filterParam: string[] = [];
        if (this.filterString) filterParam = this.filterString.split("=");
        if (!this.isDynamicData) {
            setTimeout(() => {
                let cardData: any[] = getStaticData(this?.data);
                self.resData = cardData;
                let newData: any[] = cardData.filter((cd: any) => {
                    if (filterParam.length) {
                        isFind = cd[filterParam[0]] + "" === filterParam[1] && cd[conditionField] == style.value;
                        this.isSubLayerFind = isFind ? isFind : false;
                        this.isSubLayerFind && self.stateChange(id, true, "SUBLAYER");
                        return isFind;
                    } else {
                        return cd[conditionField] == style.value;
                    }
                });
                if (!newData.length) return;
                self.showSubLayerPosition(newData, style, id);
            }, 0);
        } else {
            const para = cloneDeep(this.paramInteraction);
            let cb;
            if (conditionType === "backend") {
                // 后端过滤
                para[conditionField] = style.value;
                cb = (resData: any) => {
                    //动态数据
                    if (noReload) this.backendData[id] = resData;
                    if (this.init) this.closeZoom = true;
                    self.showSubLayerPosition(resData, style, id);
                    this.loadDataState(false);
                };
            } else {
                let filterData = [];
                if (self.dataLoaded || self.resData?.length) {
                    filterData = self.resData.filter((a: any) => {
                        if (filterParam.length) {
                            const isMatch = a[filterParam[0]] + "" === filterParam[1] && a[conditionField] == style?.value;
                            isFind = isMatch ? true : false;
                            isFind && self.stateChange(id, true, "SUBLAYER");
                            return isMatch;
                        } else return a[conditionField] == style?.value;
                    });
                    self.showSubLayerPosition(filterData, style, id);
                    this.loadDataState(false);
                    return;
                }
                // 前端过滤
                cb = (resData: any, responseData: any) => {
                    self.dataLoaded = true;
                    self.resData = resData;
                    //动态数据
                    // this[this.triggerType] = resData;
                    // if (this.init) this.closeZoom = true;
                    filterData = resData.filter((a: any) => {
                        if (filterParam.length) {
                            const isMatch = a[filterParam[0]] + "" === filterParam[1] && a[conditionField] == style?.value;
                            isFind = isMatch ? true : false;
                            isFind && self.stateChange(id, true, "SUBLAYER");
                            return isMatch;
                        } else return a[conditionField] == style?.value;
                    });
                    self.responseData = responseData;
                    self.showSubLayerPosition(filterData, style, id);
                    self.loadDataState(false);
                    this.isFirstRequest = true;
                    if ((self.subLayerList?.length < 2 && isFind) || !self.isRequest) return;
                    for (const subLayer of self.subLayerList) {
                        if (subLayer.id === id) continue;
                        if (isFind) break;
                        self.getSubLayerData(self.data, subLayer.style, subLayer.id);
                    }
                    self.isRequest = false;
                };
            }

            if (!this.createMode && conditionType === "backend" && noReload && this.backendData[id]) {
                cb(this.backendData[id], self.responseData);
                return;
            }

            if (!this.createMode && conditionType !== "backend" && this[this.triggerType]) {
                cb(this[this.triggerType], self.responseData);
                return;
            }
            this.loadDataState(true);
            if (!this.isFirstRequest) {
                this.isRequest = true;
                return;
            }
            this.isFirstRequest = false;
            if (conditionType !== "backend" && self.dataLoaded) return;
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
        // 子图层聚类开启，同时统一聚类关闭的情况下，子图层聚类生效，否则使用统一聚类样式
        if (style.subClusterEnabled === "open" && newOptions.clusterStyle.clusterEnabled === false) {
            newOptions.clusterStyle.scale = style.subClusterScale;
            newOptions.clusterStyle.symbolUrl = getPicUrl(style.subClusterSymbolUrl);
            newOptions.clusterStyle.clusterEnabled = true;
        }

        this.showMultiObjectCurrentPosition(pdata, this.dealOptions(newOptions), this.getSubLayerName(id), id);
        this.layerNames.push(this.getSubLayerName(id));
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(infoWindowList: any, type: string = "") {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, infoWindowList, type));
    }

    getComponentList(componentList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, componentList));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(featureInfo: any) {
        let point = { layerType: "grphic3d", isWeakNoClickLayer: false, ...featureInfo[0], ...featureInfo[1] };
        if (this.common?.clickWeakEnable && point.layerName && this.layerNames.length) {
            point.layerNames = this.layerNames;
            point.isWeakNoClickLayer = true;
            for (const name of this.layerNames) {
                if (name !== point.layerName) this.emap.clickLayerElement(name, "weakNoClickLayer");
            }
        }
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let zoomLevel;
        let auto = !!this.developer.code?.zoomAutoFixed;
        if (this.foucusInteration) {
            zoomLevel = this.clickZoomPot?.autoZoomLevel;
            this.emap.centerAndZoom(point.x, point.y, zoomLevel, undefined, undefined, undefined, { auto });
            this.foucusInteration = false;
        } else if (this.clickZoomPot?.isClickCenter === "autoCenter") {
            if (this.clickZoomPot?.autoZoom === "open") {
                zoomLevel = this.clickZoomPot?.autoZoomLevel;
            } else {
                zoomLevel = undefined;
            }
            this.emap.centerAndZoom(point.x, point.y, zoomLevel, undefined, undefined, undefined, { auto });
        }
    }

    showMultiObjectCurrentPosition(pdata: any[], options: any, layerName: string, id?: string): void {
        const clickEventName = id ? this.getSubLayerClickEventName(id) : this.clickEventName;
        this.emap.clearLayer(layerName);
        this.emap.removeEventBind(clickEventName);
        let dataInfo = this.dealData(pdata);
        let newOpt = merge({}, this.dealOptions(options), this.developer?.code || {});
        if (id) {
            this.subLayerData[id] = cloneDeep(this.loadData);
            if (this.requestShow) {
                // 子图层模式下requestShow为true，则是数据请求展示的，需设置子图层也为显示
                this.subLayerVisible[id] = true;
                this.stateChange(id, true, "SUBLAYER");
            }
        }
        if (this.replaceImgByTypeState) {
            for (let d of dataInfo) {
                if (!d.pointType && !d.pointState) continue;
                let stateKey = `${d.pointType}_${d.pointState}`;
                if (Object.prototype.hasOwnProperty.call(this.imgStateMap, stateKey)) {
                    d.symbolUrl = getPicUrl(this.imgStateMap[stateKey]);
                }
            }
        }
        this.emap.drawPoints(layerName, dataInfo, newOpt);
        this.emap.bindEvent(clickEventName, (info: any) => {
            this.clickCb(info?.args);
        });
        this.init = true;
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({}, "isAll");
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        if (this.lastFocusID) {
            this.emap.activeLayer(this.layerName, {
                type: "blur",
                id: this.lastFocusID
            });
            this.lastFocusID = undefined;
        }
        this.emap.clearLayer(this.layerName);
        this.emap.removeEventBind(this.clickEventName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clickElement(id: string) {
        let name = this.layerName;
        let lastName = this.layerName;
        if (this.styleType === "condition") {
            name = this.getSubLayerNameById(id) || "";
            lastName = this.getSubLayerNameById(this.lastFocusID || 0) || "";
        }
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        // 还原上一个点的效果
        this.lastFocusID &&
            this.emap.activeLayer(lastName, {
                type: "blur",
                id: this.lastFocusID
            });
        this.emap.clickLayerElement(name, id);

        // 激活呼吸动效
        this.emap.activeLayer(name, {
            type: "active",
            id: id
        });
        this.lastFocusID = id;
        this.subLayerFocus = true;
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({}, "isAll");
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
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

    showSubActiveLayer() {
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            this.needFilter = false;
            for (let subLayer of this.subLayerList) {
                if (!this.checkSubActiveLayer(subLayer.id)) this.currentSubLayers.push(subLayer.id);
                this.getSubLayerData(this.data, subLayer.style, subLayer.id);
            }
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearInfoWindow();
    }

    hideSubActiveLayer() {
        this.dataLoaded = false;
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            for (let subLayer of this.subLayerList) {
                const id = subLayer.id;
                if (this.checkSubActiveLayer(id)) {
                    this.clearSubLayer(id);
                }
                this.clearDataTimer();
                this.emap.clearLayer(this.getSubLayerName(id));
                this.subLayerVisible[id] = false;
                this.stateChange(id, false, "SUBLAYER");
            }
            this.clearInfoWindow();
        }
    }

    checkSubActiveLayer(id: string) {
        for (const data of this.currentSubLayers) {
            if (data === id) {
                return true;
            }
        }
        return false;
    }

    clearSubLayer(id: string) {
        for (const key in this.currentSubLayers) {
            if (this.currentSubLayers[key] === id) {
                this.currentSubLayers.splice(Number(key), 1);
                break;
            }
        }
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        if (this.styleType === "condition") {
            active ? this.showSubActiveLayer() : this.hideSubActiveLayer();
        } else {
            active ? this.showActiveLayer() : this.hideActiveLayer();
        }
    }

    async subLayerControl(active: boolean, id: string) {
        this.paramInteraction = {};
        if (this.subLayerFocus) {
            const lastName = this.getSubLayerNameById(this.lastFocusID || 0) || "";
            this.lastFocusID &&
                this.emap.activeLayer(lastName, {
                    type: "blur",
                    id: this.lastFocusID
                });
            this.subLayerFocus = false;
        }
        this.requestShow = false;
        this.dataLoaded = false;
        this.filterString = undefined;
        this.isShow = active;
        if (active) {
            const curSubLayer = this.subLayerList.find((subLayer: any) => subLayer.id === id);
            if (!curSubLayer) return;
            if (!this.checkSubActiveLayer(id)) this.currentSubLayers.push(id);
            this.needLayers.push({ data: this.data, style: curSubLayer.style, id, noReload: !this.needReload() });
            this.getSubLayerData(this.data, curSubLayer.style, id, !this.needReload());
        } else {
            let subLayerName = this.getSubLayerName(id);
            if (this.checkSubActiveLayer(id)) {
                this.clearSubLayer(id);
            }
            this.emap.clearLayer(subLayerName);
            this.clearInfoWindow();
        }
        if (!this.currentSubLayers.length) {
            this.resData = [];
        }
        this.subLayerVisible[id] = active;
        this.stateChange(id, active, "SUBLAYER");
    }

    getSubLayerNameById(id: number | string) {
        if (!this.resData || !id) return;
        let styleValue;
        let layerId;
        const conditionField: string = this.textStyle?.conditionField;
        for (const data of this.resData) {
            if (data.id === id) {
                styleValue = data[conditionField];
                break;
            }
        }
        for (const item of this.subLayerList) {
            if (item.style.value == styleValue) {
                layerId = item.id;
            }
        }
        return this.getSubLayerName(layerId);
    }

    //元素聚焦
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.interactive?.focusWithLayerHide)) return;
        this.foucusInteration = true;
        if (this.isShow) {
            if (this.styleType === "condition" && this.paramInteraction?.id) {
                for (const item of this.subLayerList) {
                    this.stateChange(item.id, true, "SUBLAYER");
                }
            }
            this.clickElement(this.paramInteraction?.id);
        } else {
            this.layerShow();
        }
    }

    //图层恢复初始状态
    layerReset(info: any) {
        this.paramInteraction = {};
        this.dataLoaded = false;
        this.filterString = undefined;
        if (this.styleType === "condition" && JSON.stringify(info) !== "{}") {
            for (const item of this.subLayerList) {
                this.stateChange(item.id, false, "SUBLAYER");
            }
            return;
        }
        if (this.lastFocusID) {
            const lastName = this.getSubLayerNameById(this.lastFocusID || 0) || "";
            this.emap.activeLayer(lastName, {
                type: "blur",
                id: this.lastFocusID
            });
        }
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.interactive?.awakenWithLayerHide)) return;
        this.dataLoaded = false;
        this.isShow = true;
        this.filterString = this.paramInteraction.filterString || undefined;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.requestShow = true;
        this.needFilter = false;
        if (this.styleType === "condition") {
            if (this.textStyle?.conditionType !== "backend") {
                this.dataLoaded = false;
                this.resData = undefined;
                this.isFirstRequest = true;
                this.isRequest = false;
            }
            this.showSubActiveLayer();
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        if (this.styleType === "condition") {
            this.hideSubActiveLayer();
            if (!this.currentSubLayers.length) {
                this.resData = [];
            }
        } else {
            this.emap.clearLayer(this.layerName);
            this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
            this.clearInfoWindow();
        }
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    /**
     * 星揆中，用来响应图表组件位置更新的方法
     * 如果设置为分类子图层则不会生效
     */
    layerUpdate(params: BatchedUpdateInfo[] | BatchedUpdateInfo) {
        if (this.styleType === "condition" || !this.cardData.length) {
            return;
        }
        let batchedInfo: BatchedUpdateInfo[] = <BatchedUpdateInfo[]>params;
        if (!Array.isArray(params)) {
            batchedInfo = [params];
        }
        const cardData = this.cardData as any[];
        // 将info中的图片相关的字段替换为图片url
        const batchedData = [];
        for (let info of batchedInfo) {
            let id = info.id;
            let detail = cardData.find(e => {
                return e.id === id;
            });
            if (!detail || (!detail.pointState && !detail.pointType)) continue;
            const { pointState, pointType } = detail;
            const state = isNil(info.state) ? pointState : info.state;
            const stateKey = `${pointType}_${state}`;
            if (Object.prototype.hasOwnProperty.call(this.imgStateMap, stateKey)) {
                info.imageUrl = getPicUrl(this.imgStateMap[stateKey]);
            }
            batchedData.push(info);
        }

        // 上游组件交互过来时，会传递状态字段，根据字段获取对应图片
        this.emap.activeLayer(this.layerName, {
            type: "batchUpdate",
            batchedData
        });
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

    triggerType: "otherData" | "layerMenuData" = "otherData";

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.triggerType = "layerMenuData";
                    this.switchLogic = opt.switchLogic;
                    this.needFilter = false;
                    if (opt && opt.type === "SUBLAYER") {
                        // 子图层的菜单显隐逻辑
                        let subLayerID = opt.subLayerID;
                        subLayerID && this.subLayerControl(active, subLayerID);
                    } else {
                        if (typeof active === "boolean") {
                            //菜单控制显示隐藏时，清空条件（重置）
                            this.paramInteraction = {};
                            this.layerControl(active);
                        } else this.layerInteration(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.triggerType = "otherData";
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
            (<any>this)?.[other.layerOnType]?.(info);
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
        }
    }

    created() {
        this.onEventBus();
    }

    mounted() {
        this.isSubLayer = this.styleType === "condition";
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
