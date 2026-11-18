import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, isArray, mergeWith, debounce } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara, getStaticData, getDynamicData, getPicUrl } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { hexToRgbA } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Grid extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;

    filterString: string = "";
    foucusInteration: boolean = false;
    needFilter: boolean = false; // 元素聚焦其他元素隐藏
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
    backendData: any = {};
    otherData: Array<any> | null = null;
    layerMenuData: Array<any> | null = null;
    usageId?: number = undefined;
    mouseHoverEnabled: boolean | null = null;
    hasSHowMovePop: boolean = false;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get others() {
        return this.config && getConfigs(this.config)?.others;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get clickZoomPot() {
        return this.config && getConfigs(this.config)?.clickZoomPot;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    // 子图层相关，获取配置项
    get styleType() {
        return this.config && getConfigs(this.config)?.conditionStyleSetting?.styleType;
    }

    // 子图层相关，获取配置项
    get conditionStyle() {
        return this.config && getConfigs(this.config)?.conditionStyleSetting;
    }
    // 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    getData(nv: any, para?: any) {
        if (this.styleType === "condition") {
            // 子图层逻辑
            this.subLayerList.forEach((subLayer: any) => {
                this.getSubLayerData(this.data, subLayer?.style, subLayer?.id);
            });
        } else {
            this.commonGetData(nv, para);
        }
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.layerLoad() && this.isViewMode) {
            return;
        }
        this.showGridLayer();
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

    get interactionValues() {
        return this.interaction?.value || [];
    }

    dealData(options: any) {
        if (Object.prototype.toString.call(this.cardData) !== "[object Array]" || this.cardData.length === 0) {
            return null;
        }
        let selected = this.cardData.map((d: any) => {
            return {
                ...options?.selectedSetting,
                ...d,
                selectID: d.id
            };
        });
        return {
            keyFieldName: (this.cardData[0] as any)?.keyFiled,
            selected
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
        const conditionField: string = this.conditionStyle?.conditionField;
        const conditionType: string = this.conditionStyle?.conditionType;
        const dataWay = this.options?.dataWay;
        let options = cloneDeep(this.options);
        if (!this.isDynamicData) {
            setTimeout(() => {
                if (dataWay === "panel") {
                    let cardData: any[] = getStaticData(this?.data);
                    let newData: any[] = cardData.filter((cd: any) => cd[conditionField] == style.value);
                    self.showSubLayerPosition(newData, style, id);
                } else {
                    if (!options.idbSetting?.usageID) {
                        this.$message.warn("未选图层用途！", 1);
                        return;
                    }
                    self.showSubLayerPosition([], style, id);
                }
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
                // 前端过滤
                cb = (resData: any, responseData: any) => {
                    //动态数据
                    this[this.triggerType] = resData;
                    if (this.init) this.closeZoom = true;
                    resData = resData.filter((a: any) => {
                        return a[conditionField] === style?.value;
                    });
                    self.responseData = responseData;
                    self.showSubLayerPosition(resData, style, id);
                    this.loadDataState(false);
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
            getDynamicData({
                that: this,
                data: { ...nv, ...(this.createMode || conditionType === "backend" ? { subLayer: { id } } : {}) },
                para,
                cb
            });
        }
    }

    showSubLayerPosition(pdata: any[], style: any, id: string) {
        let newOptions: any = cloneDeep(this.options);
        // newOptions.textStyle.symbolUrl = getPicUrl(style.symbolUrl);
        newOptions.appearanceSetting.extrudedHeight = style?.extrudedHeight;
        newOptions.appearanceSetting.outline = style?.outline;
        newOptions.appearanceSetting.outlineHeight = style?.extrudedHeight;
        newOptions.appearanceSetting.stroke = hexToRgbA(style?.stroke);
        newOptions.appearanceSetting.outlineWidth = style?.outlineWidth;
        newOptions.labelSetting.showLabel = isBoolean(style?.textLabelShowEnabled) ? style?.textLabelShowEnabled : style?.textLabelShowEnabled === "1";
        newOptions.labelSetting.labelColorString = hexToRgbA(style?.textColor);
        newOptions.labelSetting.font = style?.textSize;
        newOptions.labelSetting.strokeColorString = style?.textBorderColor;
        newOptions.labelSetting.strokeWidth = style?.textBorderWidth;
        newOptions.labelSetting.stroke = style?.textBorderEnable;
        newOptions.conditionStyleSetting.styleValue = style?.value;
        if (style?.textBackgorundEnabel) {
            newOptions.labelSetting.labelBackgroundColorString = hexToRgbA(style?.textBackgorundColor);
        }
        newOptions.intervalColorSetting.beginColorStr = hexToRgbA(style?.beginColorStr);
        newOptions.intervalColorSetting.endColorStr = hexToRgbA(style?.beginColorStr);
        newOptions = {
            ...newOptions,
            colorSetting: {
                type: "interval"
            }
        };
        if (style?.isFill === "0") {
            //无填充则传入透明度为0
            newOptions.intervalColorSetting = {
                beginColorStr: "rgba(0,0,0,0.001)",
                endColorStr: "rgba(0,0,0,0.001)"
            };
        }

        this.showSubGridLayer(pdata, newOptions, this.getSubLayerName(id), id);
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }
    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getMoveInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "mouseOver", it, idata));
    }

    getMoveComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "mouseOver", it, cpdata));
    }

    getMovePopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "mouseOver", it, pdata));
    }

    getMouseMoveCount() {
        if (this.mouseHoverEnabled !== null) {
            return;
        }
        const infoWindowList = this.getMoveInfoWindowList({});
        if (infoWindowList.length > 0) {
            this.mouseHoverEnabled = true;
            return;
        }
        const popupList = this.getMovePopupList({});
        if (popupList.length > 0) {
            this.mouseHoverEnabled = true;
            return;
        }
        this.mouseHoverEnabled = false;
    }

    clickCb(evt: any) {
        const { position, properties } = evt || {};
        let info: any = {
            layerType: "grid3d",
            layerName: this.layerName,
            x: position?.longitude,
            y: position?.latitude,
            ...properties
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        if (this.clickZoomPot?.isClickCenter === "autoCenter") {
            let zoomLevel;
            if (this.clickZoomPot?.autoZoom === "open") {
                zoomLevel = this.clickZoomPot?.autoZoomLevel;
            } else {
                zoomLevel = undefined;
            }
            let auto = !!this.developer?.code?.zoomAutoFixed;
            this.emap.centerAndZoom(info.x, info.y, zoomLevel, undefined, undefined, undefined, { auto });
        }
    }

    mouseMoveCb(evt: any) {
        const { position, properties, type } = evt || {};
        if (type !== "moveIn") {
            this.moveOutClose();
            return;
        }
        this.hasSHowMovePop = true;
        let info: any = {
            layerType: "grid3d",
            layerName: this.layerName,
            x: position?.longitude,
            y: position?.latitude,
            ...properties
        };
        let infoWindowList = this.getMoveInfoWindowList(info);
        forEach(infoWindowList, (item: any) => {
            item.zoom = false;
            this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData);
        });

        let popupList = this.getMovePopupList(info);
        forEach(popupList, (item: any) => {
            this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item));
        });
    }

    moveOutClose() {
        if (!this.hasSHowMovePop) {
            return;
        }
        this.clearInfoWindow();
        let popupList = this.getMovePopupList({});
        forEach(popupList, (item: any) => {
            this.$popup.close(item.id);
        });
        this.hasSHowMovePop = false;
    }

    clearSelectCallBack() {
        this.clearInfoWindow();
    }
    showSubGridLayer(gridData: any[] | null, options: any, layerName: string, id?: string) {
        const conditionField: string = this.conditionStyle?.conditionField;
        const conditionValue: string = options.conditionStyleSetting?.styleValue;
        this.emap.clearLayer(layerName);
        options.eventSetting.clickCallback = this.clickCb;
        options.eventSetting.clearSelectCallBack = this.clearSelectCallBack;
        this.setMouseMoveEvent(options);
        options.layerName = layerName;
        if (gridData && gridData.length > 0) {
            options.idbSetting.usageID = null;
        } else {
            gridData = null;
            options.idbSetting.filterString = conditionField + "=" + conditionValue;
        }
        if (options?.specialArea) {
            options.selectedSetting = this.dealData(options) || {
                keyFieldName: options.keyFieldName,
                selected: []
            };
            !options.selectedSetting?.keyFieldName && (options.selectedSetting.keyFieldName = options.keyFieldName);
        }
        if (id) {
            this.subLayerData[id] = cloneDeep(this.loadData);
            if (this.requestShow) {
                // 子图层模式下requestShow为true，则是数据请求展示的，需设置子图层也为显示
                this.subLayerVisible[id] = true;
                this.stateChange(id, true, "SUBLAYER");
            }
        }
        // this.filterString && (options.idbSetting.filterString = this.filterString);
        this.emap.showLayer(layerName); //网格显示时把图层visible设置为true
        this.emap.regionOperation(options, gridData, () => {
            this.foucusInteration && this.layerActive();
        });
        this.init = true;
    }
    showGridLayer() {
        const dataWay = this.options?.dataWay;
        this.emap.clearLayer(this.layerName);
        let gridData = null;
        let options = cloneDeep(this.options);
        options.eventSetting.clickCallback = this.clickCb;
        options.eventSetting.clearSelectCallBack = this.clearSelectCallBack;
        this.setMouseMoveEvent(options);
        if (dataWay === "panel") {
            gridData = cloneDeep(this.cardData);
            options.idbSetting.usageID = null;
        } else {
            if (!options.idbSetting?.usageID) {
                this.$message.warn("未选图层用途！", 1);
                return;
            }
        }
        if (options?.specialArea) {
            options.selectedSetting = this.dealData(options) || {
                keyFieldName: options.keyFieldName,
                selected: []
            };
            !options.selectedSetting?.keyFieldName && (options.selectedSetting.keyFieldName = options.keyFieldName);
        }
        this.filterString && (options.idbSetting.filterString = this.filterString);
        this.emap.showLayer(this.layerName); //网格显示时把图层visible设置为true
        this.emap.regionOperation(options, gridData, () => {
            this.foucusInteration && this.layerActive();
        });
        this.init = true;
    }

    setMouseMoveEvent(options: any) {
        this.getMouseMoveCount();
        if (!this.mouseHoverEnabled) {
            return;
        }
        options.eventSetting.mouseHoverEnabled = true;
        options.eventSetting.hoverCallback = debounce(this.mouseMoveCb, 200);
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const moveInfoWindowList = this.getMoveInfoWindowList({});
        forEach(moveInfoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    paramInteraction: any = {};

    // cz 兼容旧版交互方法；新版交互忽略
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.paramInteraction.id) this.layerActive();
        else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.getData(this.data);
        }
    }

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

    showSubActiveLayer() {
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            this.needFilter = false;
            for (let subLayer of this.subLayerList) {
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
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            for (let subLayer of this.subLayerList) {
                const id = subLayer.id;
                this.clearDataTimer();
                this.emap.clearLayer(this.getSubLayerName(id));
                this.subLayerVisible[id] = false;
                this.stateChange(id, false, "SUBLAYER");
            }
            this.clearInfoWindow();
        }
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) this.showActiveLayer();
        else this.hideActiveLayer();
    }

    async subLayerControl(active: boolean, id: string) {
        this.requestShow = false;
        if (active) {
            const curSubLayer = this.subLayerList.find((subLayer: any) => subLayer.id === id);
            if (!curSubLayer) return;
            this.needLayers.push({ data: this.data, style: curSubLayer.style, id, noReload: !this.needReload() });
            this.getSubLayerData(this.data, curSubLayer.style, id, !this.needReload());
        } else {
            let subLayerName = this.getSubLayerName(id);
            this.emap.clearLayer(subLayerName);
            this.clearInfoWindow();
        }
        this.subLayerVisible[id] = active;
        this.stateChange(id, active, "SUBLAYER");
    }

    // 此处考虑到某些项目现场用到了hook，所以activeLayerCB并没有直接删除，实际上layerActive的this.activeLayerCB可以直接替换成this.clickCb
    activeLayerCB(evt: any) {
        this.clickCb(evt);
    }

    layerActive() {
        if (!this.init) console.log(`${this.layer.name}图层未加载`);
        let config = { type: "active", zoom: false, activeLayerCB: this.activeLayerCB, hideOthers: false };
        let keyFieldName = this.paramInteraction?.filterKey ?? this.keyFieldName;
        let ids = [this.paramInteraction.id];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        ids = ids.splice(0, 1); // 与点击相同逻辑后，无法适配多个id的情况，因此强行将数组转成第一项；
        this.interactive && (config = { ...config, ...this.interactive });
        // config.hideOthers需要根据情况赋值
        if (this.others?.focusMode === "stay" && this.needFilter) {
            // 仅当选择保持，且图层原本就是隐藏状态时，聚焦时其它网格才需要隐藏
            config.hideOthers = true;
        }
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    //以下为新版交互才会存在的方法

    //图层恢复初始状态
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filterString = "";
        //设置为未加载
        this.init = false;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.others?.awaken === "open")) return;
        this.isShow = true;
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data);
    }
    // hth 兼容旧版组件，替代触发layerInteration
    // cz 元素聚焦:为高亮某些元素
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.others?.awaken === "open")) return;
        if (this.isShow) {
            this.layerActive();
        } else {
            this.foucusInteration = true;
            this.needFilter = true;
            this.layerShow();
        }
    }
    layerShow() {
        this.isShow = true;
        this.requestShow = true;
        this.needFilter = false;
        if (this.styleType === "condition") {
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
        } else {
            this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
            this.emap.clearLayer(this.layerName);
            this.clearInfoWindow();
        }
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    cascadeControl(option: any) {
        switch (option.tag) {
            case "hide": {
                this.isShow = false;
                this.emap.clearLayer(this.layerName);
                this.clearOther();
                break;
            }
            case "show": {
                this.cascadeLayerShow(option);
                break;
            }
        }
    }

    cascadeLayerShow(option: any) {
        let { tag, callback, filterConfig, hideCallBack, levelZoom } = option;
        let options = cloneDeep(this.options);
        let delayTime = 100;
        this.usageId = this.options.idbSetting.usageID;
        this.emap.clearLayer(this.layerName);
        options.commonSetting.zoom = levelZoom;
        options.eventSetting.clickCallback = (evt: any) => {
            if (this.interactionValues.length > 0) {
                this.clickCb(evt);
            }
            callback(evt);
        };
        if (!options.idbSetting?.usageID) {
            this.$message.warn("未选图层用途！", 1);
            return;
        }
        if (filterConfig) {
            options.idbSetting.filterString = this.getFilterString(filterConfig);
        } else {
            this.filterString && (options.idbSetting.filterString = this.filterString);
        }
        this.init = true;
        this.isShow = true;
        if (!options.option) {
            options.option = {};
        }
        this.emap.regionOperation(options, null, () => {
            if (hideCallBack) {
                hideCallBack(true);
            }
        });
    }
    getFilterString(filterConfig: any) {
        if (typeof filterConfig.value == "number") {
            return `${filterConfig.name}=${filterConfig.value}`;
        } else {
            return `${filterConfig.name}='${filterConfig.value}'`;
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

    triggerType: "otherData" | "layerMenuData" = "otherData";

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.triggerType = "layerMenuData";
                    this.switchLogic = state.switchLogic;
                    this.needFilter = false;
                    if (state && state.type === "SUBLAYER") {
                        // 子图层的菜单显隐逻辑
                        let subLayerID = state.subLayerID;
                        subLayerID && this.subLayerControl(active, subLayerID);
                    } else {
                        if (isBoolean(active)) this.layerControl(active);
                        else this.layerInteration(active); //兼容旧版交互
                    }
                },
                this
            );
            this.$bus.$on(`Cascade3D-${this.id}`, this.cascadeControl, this);
        }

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
            (<any>this)?.[other.layerOnType]?.();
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

Grid.staticData = data;
Grid.staticConfig = settings;
Grid.staticInteraction = interaction;
Grid.getConfigs = getConfigs;

export default Grid;
