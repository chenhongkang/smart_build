import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith, throttle, debounce } from "lodash-es";
import { getDynamicData, getInteraction, getmappingPara, getPicUrl, getStaticData, getstringifyPara, getRgbaPointOne } from "@/common/utils/function";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getAnimationConfig, getConfigs } from "./utils/get-config";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Graphic2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    backendData: any = {};
    otherData: Array<any> | null = null;
    layerMenuData: Array<any> | null = null;
    createMode: boolean = this.$route.name !== "view";
    hide: boolean = false;

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "id"; //点图层数据的主要数据
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    needFilter: boolean = false; //点位展示过滤
    closeZoom: boolean = false; //特定情况关闭zoom
    subLayerVisible: any = {}; // 记录每个子图层显隐状态
    subLayerData: any = {}; // 记录每个子图层数据
    infoWindowIds: any[] = [];
    requestShow: boolean = false;
    selectedId: string = ""; // 记录已经处于选中状态的点，元素聚焦式进行删除
    selectedLayer: string = ""; // 记录已经处于选中状态图层名，作用同上

    showIsRequest: any;
    /**
     * 聚焦缩放的定时器，用于多次连续执行时避免重复执行
     */
    focusZoomTimer?: number = undefined;
    highlightTimer: number | undefined = undefined;
    interactLayer: string | undefined = undefined;

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get initOptions() {
        return this.config && getConfigs(this.config);
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get clusterStyle() {
        return this.config && getConfigs(this.config)?.clusterStyle;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get option() {
        return this.config && getConfigs(this.config)?.option;
    }

    get clickEventName() {
        return `showMultiObjectCurrentPositionClick${this.layerName}`;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get showLayerFocus() {
        return this.config && getConfigs(this.config)?.layerOption?.showLayerFocus;
    }

    get activateLayerRequest() {
        return this.config && getConfigs(this.config)?.layerOption?.activateLayerRequest;
    }

    get layerOption() {
        return this.config && getConfigs(this.config)?.layerOption;
    }

    // hth 子图层相关，获取配置项
    get styleType() {
        return this.config && getConfigs(this.config)?.textStyle?.styleType;
    }
    // hth 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    async getCardData(cdata: any, para?: any) {
        const needReload = this.needReload();
        if (!needReload) {
            this.onCardData(this.cardData, this.cardData);
            return;
        }
        this.loadDataState(true);
        let self = this;
        getDynamicData({
            that: this,
            data: cdata,
            para,
            cb: (resData: any, responseData: any) => {
                //动态数据
                if (this.init) this.closeZoom = true;
                self.cardData = resData;
                self.responseData = responseData;
                this.loadDataState(false);
            }
        });
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getData(nv: any, para?: any, refreshVisibleSubLayers = false) {
        if (this.styleType === "condition") {
            // 子图层逻辑
            const subLayerList = refreshVisibleSubLayers && this.init ? this.subLayerList.filter((subLayer: any) => this.subLayerVisible[subLayer?.id]) : this.subLayerList;
            subLayerList.forEach((subLayer: any) => {
                this.getSubLayerData(this.data, subLayer?.style, subLayer?.id, false, refreshVisibleSubLayers);
            });
        } else {
            this.commonGetData(nv, para);
        }
    }

    getDataDefault() {
        this.getData(this.data);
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
        let isReload = this.needReload();
        for (let subLayer of needLayers) {
            isReload = !subLayer.noReload;
            this.getSubLayerData(subLayer.data || this.data, subLayer.style, subLayer.id, subLayer.noReload || !this.needReload());
        }
        if (isReload) this[this.triggerType] = null;
    }

    // hth 子图层相关
    getSubLayerData(nv: any, style: any, id: string, noReload = false, forceRefresh = false) {
        const self = this;
        const conditionField: string = this.textStyle?.conditionField;
        const conditionType: string = this.textStyle?.conditionType;
        if (!this.isDynamicData) {
            setTimeout(() => {
                let cardData: any[] = getStaticData(this?.data);
                let newData: any[] = cardData.filter((cd: any) => cd[conditionField] == style.value);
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
                    if (forceRefresh || !this.subLayerVisible[id]) {
                        self.showSubLayerPosition(resData, style, id);
                    }
                    this.loadDataState(false);
                    this.subLayerVisible[id] = true;
                };
            } else {
                // 前端过滤
                cb = (resData: any, responseData: any) => {
                    //动态数据
                    this[this.triggerType] = resData;
                    if (this.init) this.closeZoom = true;
                    resData = resData.filter((a: any) => {
                        return a[conditionField] == style?.value;
                    });
                    self.responseData = responseData;
                    if (forceRefresh || !this.subLayerVisible[id]) {
                        self.showSubLayerPosition(resData, style, id);
                    }
                    this.loadDataState(false);
                    this.subLayerVisible[id] = true;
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
        let animationConfig = null;
        const animationEnable = style.animationEnable === "useAnimation";
        if (animationEnable) {
            animationConfig = getAnimationConfig(style);
        }
        if (newOptions.option) {
            newOptions.option.animation = animationConfig;
        }
        // 子图层聚类开启，同时统一聚类关闭的情况下，子图层聚类生效，否则使用统一聚类样式
        if (style.subClusterEnabled === "open" && newOptions.clusterStyle.clusterEnabled === false) {
            newOptions.clusterStyle.scale = style.subClusterScale;
            newOptions.clusterStyle.symbolUrl = getPicUrl(style.subClusterSymbolUrl);
            newOptions.clusterStyle.clusterEnabled = true;
        }

        this.showMultiObjectCurrentPosition(pdata, this.dealOptions(newOptions), this.getSubLayerName(id), id);
    }

    @Watch("data", { immediate: true, deep: true })
    async onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) {
            this.closeZoom = false;
            this.clear();
            this.subLayerVisible = {};
            this.getData(nv);
        }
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

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.layerLoad() && this.isViewMode) {
            return;
        }
        this.debouncedShowPosition(nv, this.dealOptions(this.initOptions), this.layerName);
    }

    layerLoad() {
        // needInteration=true时是被动聚焦，则不论图层显隐与否都需要展示数据
        return this.needInteration || this.isShow;
    }

    dealData(pdata: any[]) {
        let self = this;
        let cdata: Array<any> = cloneDeep(pdata);
        return cdata.map((item: any, index: number) => {
            let fieldArr = self.textStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue, objectID: item.id || `${index + 1}` };
        });
    }

    dealOptions(options: any) {
        let common = { ...cloneDeep(options.common), mouseClickEnabled: true, mouseOverEnabled: true, clear: false };
        let textStyle = cloneDeep(options.textStyle);
        let clusterStyle = cloneDeep(options.clusterStyle);
        let option = cloneDeep(options.option);
        let developer = cloneDeep(options.developer);
        textStyle.symbolUrl && (textStyle.symbolUrl = getPicUrl(textStyle.symbolUrl));
        textStyle.textBackgroundUrl && (textStyle.textBackgroundUrl = getPicUrl(textStyle.textBackgroundUrl));
        clusterStyle.symbolUrl && (clusterStyle.symbolUrl = getPicUrl(clusterStyle.symbolUrl));
        clusterStyle.clusterType = 0;
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
        }
        for (const key in clusterStyle) {
            if (key.indexOf("Color") > -1) clusterStyle[key] = getRgbaPointOne(clusterStyle[key], 1);
        }

        const selectStyle = cloneDeep(options.selectStyle);
        if (selectStyle) {
            if (selectStyle.animationEnable) {
                option.renderCanvas = true;
            }
            if (selectStyle.animatedIcon) {
                option.renderCanvas = true;
                option.animatedIcon = true;
            }
        }

        if (developer.renderCanvas) {
            option.renderCanvas = true;
            option.zIndex = this.sort + 1;
        }

        if (option.animation) {
            option.renderCanvas = true;
        }

        return {
            common,
            textStyle,
            selectStyle,
            clusterStyle,
            option,
            developer
        };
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

    getMoveInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "mouseOver", it, idata));
    }

    getMovePopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "mouseOver", it, pdata));
    }

    clickCb(featureInfo: any) {
        let point = { ...featureInfo[0], ...featureInfo[1] };
        this.clickCenterAndZoom(point);
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData);
            if (!this.infoWindowIds.includes(item.id)) this.infoWindowIds.push(item.id);
        });
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    mouseMoveCb(featureInfo: any) {
        let point = { ...featureInfo[0], clientX: featureInfo[1].x, clientY: featureInfo[1].y };
        let infoWindowList = this.getMoveInfoWindowList({});
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData);
            if (!this.infoWindowIds.includes(item.id)) this.infoWindowIds.push(item.id);
        });
        let popupList = this.getMovePopupList({});
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
    }

    mouseOutCb(info: any) {
        let infoWindowList = this.getMoveInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.emap.hideInfoWindowEx(item.id));
        let popupList = this.getMovePopupList({});
        forEach(popupList, (item: any) => {
            this.$popup.close(item.id);
        });
    }

    // 点击自动居中
    clickCenterAndZoom(point: Record<string, any>) {
        let lng: number | undefined = point?.x;
        let lat: number | undefined = point?.y;
        if (this.common?.isClickZoom || this.needInteration) {
            if (lng === undefined || lat === undefined) {
                return;
            }

            const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
            const offsetDistance = this.common?.offsetDistance || 0;
            if (offsetDistance !== 0) {
                const screenPoint: { x: number; y: number } = this.emap.convertMapToScreen({ x: lng, y: lat });
                let { x: screenX, y: screenY } = screenPoint;
                screenY -= offsetDistance;
                const mapPoint: { x: number; y: number } = this.emap.convertScreenToMap({ x: screenX, y: screenY });
                lng = mapPoint.x;
                lat = mapPoint.y;
            }

            // 被动聚焦且需要缩放
            const zoomEnabled = this.needInteration && this.layerOption?.focusZoomEnable === "zoom";
            this.clearHighlightFeature();
            if (zoomEnabled) {
                const zoomLevel = this.layerOption?.focusZoomLevel ?? center2d[2];
                const { focusAnimation } = this.layerOption;
                if (focusAnimation === "centerAndZoom") {
                    this.emap.centerAndZoom(lng, lat, zoomLevel);
                    this.highlightFeature(this.activeID, this.interactLayer);
                } else {
                    const animationTimeMove = this.developer.animationTimeMove || 1000;
                    this.emap.centerAndZoom(lng, lat, undefined, {
                        useAnimate: true,
                        animateTime: animationTimeMove
                    });

                    if (this.focusZoomTimer) {
                        clearTimeout(this.focusZoomTimer);
                    }
                    this.focusZoomDebouncer(lng, lat, zoomLevel, animationTimeMove, () => {
                        this.highlightFeature(this.activeID, this.interactLayer, this.developer.animationTimeZoom || 1000);
                    });
                }
            } else {
                const zoomLevel = this.layerOption?.autoZoomLevel < 0 ? center2d[2] : this.layerOption?.autoZoomLevel;
                this.emap.centerAndZoom(lng, lat, zoomLevel);
                // 普通点击的情况
                if (this.initOptions.selectStyle && this.initOptions.selectStyle.animationEnable) {
                    let id, layerName;
                    if (point.id) {
                        id = point.id;
                        layerName = this.getLayerNameByValue(point, this.layerName);
                    } else {
                        id = this.activeID;
                        layerName = this.interactLayer;
                    }
                    this.highlightFeature(id, layerName);
                }
            }
        } else if (this.initOptions.selectStyle && this.initOptions.selectStyle.animationEnable) {
            // 默认选中效果
            const layerName = this.getLayerNameByValue(point, this.layerName);
            this.highlightFeature(point.id, layerName);
        }
    }

    getLayerNameByValue(point: Record<string, any>, layerName: string) {
        const conditionField: string = this.textStyle?.conditionField;
        if (this.styleType === "condition" && this.subLayerList.length > 0) {
            this.subLayerList.forEach((subInfo: any) => {
                if (subInfo.style.value == point[conditionField]) {
                    layerName = this.getSubLayerName(subInfo.id);
                }
            });
        }
        return layerName;
    }

    clearHighlightFeature() {
        if (this.styleType === "condition" && this.subLayerList.length > 0 && this.selectedId !== "") {
            this.emap.deHighLightMultiObjectCurrentPosition(this.selectedId, this.selectedLayer);
        }
    }

    /**
     * 聚焦缩放避免多次触发
     * @param lng 经度
     * @param lat 纬度
     * @param level 缩放级别
     * @param timeout 延迟时间
     */
    focusZoomDebouncer(lng: number, lat: number, level: number, timeout: number, callback?: Function) {
        // 给前面js执行留得缓冲时间
        const animationSwitchDelay = 50;
        this.focusZoomTimer = setTimeout(() => {
            this.focusZoomTimer = undefined;
            requestAnimationFrame(() => {
                this.emap.centerAndZoom(lng, lat, level, {
                    useAnimate: true,
                    animateTime: this.developer.animationTimeZoom || 1000
                });
                if (typeof callback === "function") {
                    callback();
                }
            });
        }, timeout + animationSwitchDelay);
    }

    /**
     * 高亮显示要素
     * @param objectId 高亮显示的要素id
     * @param timeout 延迟执行时间ms
     */
    highlightFeature(objectId: string | undefined, layerName: string | undefined, timeout: number = 0) {
        if (!objectId || !layerName) {
            return;
        }
        if (this.highlightTimer) {
            clearTimeout(this.highlightTimer);
        }
        // 加一个延迟，避免无法触发
        const delay = 500;
        this.selectedId = objectId;
        this.selectedLayer = layerName;
        this.highlightTimer = setTimeout(() => {
            const option: Record<string, any> = {};
            // 选中效果
            const selectStyle = this.initOptions.selectStyle;
            if (selectStyle && selectStyle.animationEnable) {
                option.animation = selectStyle.animation;
            }
            this.emap.highLightMultiObjectCurrentPosition(objectId, false, false, false, layerName, option);
            this.highlightTimer = undefined;
            this.interactLayer = undefined;
        }, timeout + delay);
    }

    // 聚类点点击自动居中
    clusterClick = throttle(
        (lng: number, lat: number) => {
            if (this.common?.isClickZoom) {
                if (lng === undefined || lat === undefined) {
                    return;
                }
                const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
                this.emap.centerAndZoom(lng, lat, center2d[2]);
            }
        },
        200,
        { leading: false, trailing: true }
    );

    debouncedShowPosition: Function = debounce(this.showMultiObjectCurrentPosition.bind(this), 300);

    showMultiObjectCurrentPosition(pdata: any[], options: any, layerName: string, id?: string): void {
        this.emap.removeLayer(layerName);
        this.loadData = this.dealData(pdata);
        if (id) {
            this.subLayerData[id] = cloneDeep(this.loadData);
            if (this.requestShow) {
                // 子图层模式下requestShow为true，则是数据请求展示的，需设置子图层也为显示
                this.subLayerVisible[id] = true;
                this.stateChange(id, true, "SUBLAYER");
            }
        }
        let self = this;
        options.clickCallback = function(info: any) {
            if (info[0]?.childs) {
                //聚类点击
                let mapPoint: { x: number; y: number };
                if (info[2]?.x && info[2]?.y) {
                    // 回调直接返回地理位置
                    mapPoint = { x: info[2]?.x, y: info[2]?.y };
                } else {
                    const tempPoint = self.emap.convertScreenToMap({ x: info[1]?.clientX, y: info[1]?.clientY });
                    mapPoint = { x: tempPoint.x, y: tempPoint.y };
                }
                self.clusterClick(mapPoint.x, mapPoint.y);
                return;
            }
            self.clickCb(info);
        };
        options.mouseOverCallback = function(info: any) {
            self.mouseMoveCb(info);
        };
        options.mouseOutCallback = function(info: any) {
            self.mouseOutCb(info);
        };
        options.common.zoom = this.setZoomValue(options.common.zoom);
        let positions: Array<any> = cloneDeep(this.loadData);
        if (this.ifNeedFilter(id || "")) {
            positions = this.loadData.filter((p: any) => p[this.keyIdFiled] == this.activeID);
            options.common.zoom = false; //元素聚焦时-数据经过过滤时不zoom
        }
        if (this.needInteration && this.layerOption?.focusZoomEnable === "zoom") options.common.zoom = false; // 元素聚焦时如果设置了聚焦级别则不zoom
        if (typeof this.sort == "number") options.option.order = this.sort * 10;
        this.emap.drawPoints(layerName, positions, options);
        this.init = true;
        this.closeZoom = true;
        this.isShow = true;
        // 判断聚焦标识符，如果需要，则进行前面未完成的聚焦
        if ((this.showLayerFocus || this.layerOption?.awaken == "open") && this.needInteration) {
            if (positions.length > 0) {
                const layerType = id ? "SUBLAYER" : "LAYER";
                this.stateChange(id || this.id, true, layerType);
            }
            //防止图层未加载的情况定位
            this.emitClickLayer(this.activeID);
        }
    }

    ifNeedFilter(id: string) {
        if (this.styleType === "condition") {
            return this.needFilter && !this.subLayerVisible[id];
        } else {
            return this.needFilter;
        }
    }

    setZoomValue(value: any) {
        if (this.layerOption?.zoomModel !== "EVERYTIME") {
            if (this.init && this.closeZoom) {
                return false;
            }
        }
        return value;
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
        this.emap.removeLayer(this.layerName);
        if (this.subLayerList.length > 0) {
            this.subLayerList.forEach((subInfo: any) => this.emap.removeLayer(this.getSubLayerName(subInfo.id)));
        }
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    emitClickLayer(id: any) {
        let emitPoint: Array<any> = this.loadData.filter((p: any) => p[this.keyIdFiled] == id);
        if (emitPoint.length == 0) {
            console.info(`未找到图层${this.name}中${this.keyIdFiled}为${id}的要素!`);
            if (this.styleType !== "condition") {
                this.needInteration = false;
            }
            return;
        }
        this.interactLayer = this.layerName;
        this.clickCb(emitPoint);
        this.needInteration = false; // 必须在click后，影响聚焦缩放
    }

    paramInteraction: any = {};

    showSubActiveLayer() {
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            this.needFilter = false;
            for (let subLayer of this.subLayerList) {
                this.getSubLayerData(this.data, subLayer.style, subLayer.id);
            }
        }
    }

    hideSubActiveLayer() {
        if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0) {
            for (let subLayer of this.subLayerList) {
                const id = subLayer.id;
                this.clearDataTimer();
                this.emap.removeLayer(this.getSubLayerName(id));
                this.subLayerVisible[id] = false;
                this.stateChange(id, false, "SUBLAYER");
            }
            this.clearInfoWindow();
        }
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.needFilter = false;
        this.hide = false;
        // 需要判断交互是否变化
        if (this.init && !this.needReload() && "{}" === JSON.stringify(this.paramInteraction) && this.styleType !== "condition") {
            this.emap.showLayer(this.layerName);
            return;
        }
        this.getData(this.data);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        this.hide = true;
        if (this.init && !this.needReload()) {
            // 如果是静态数据，且不在创建视图，显示图层即可
            this.emap.hideLayer(this.layerName);
        } else {
            this.emap.removeLayer(this.layerName);
        }
        this.clearInfoWindow();
    }

    // 菜单控制逻辑走这
    pureLayerControl(active: boolean) {
        this.isShow = active;
        this.requestShow = false;
        if (active) {
            this.showActiveLayer();
            this.paramInteraction = {}; // // 原逻辑菜单控制显示隐藏时，清空条件（重置）
        } else {
            this.layerHide();
        }
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.requestShow = false;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    async subLayerControl(active: boolean, id: string) {
        this.requestShow = false;
        if (active) {
            const curSubLayer = this.subLayerList.find((subLayer: any) => subLayer.id === id);
            if (!curSubLayer) return;
            if (this.needLayers.findIndex(layer => layer.id === id) < 0) this.needLayers.push({ data: this.data, style: curSubLayer.style, id, noReload: !this.needReload() });
            this.getSubLayerData(this.data, curSubLayer.style, id, !this.needReload());
        } else {
            const activeLayers = this.needLayers.filter(item => item.id !== id);
            this.needLayers = activeLayers;
            let subLayerName = this.getSubLayerName(id);
            this.emap.removeLayer(subLayerName);
            this.clearInfoWindow();
            this.subLayerVisible[id] = active;
        }
        this.stateChange(id, active, "SUBLAYER");
    }

    //元素聚焦
    layerFocus() {
        this.needInteration = true;
        this.requestShow = false;
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (typeof this.showLayerFocus !== "undefined" && this.showLayerFocus && !this.init && this.activeID) {
            this.getData(this.data, this.paramInteraction);
            return;
        }

        //适配新的配置
        const awaken = typeof this.layerOption?.awaken !== "undefined" && this.layerOption?.awaken == "open";
        const awakenFocus: boolean = this.getAwakenFocus(awaken);
        if (awakenFocus && this.activeID) {
            if (this.layerOption?.focusMode === "stay") {
                this.needFilter = true;
            } else {
                this.requestShow = true;
            }

            this.getData(this.data, this.paramInteraction);
            return;
        }

        if (this.styleType === "condition" && this.needInteration) {
            this.subLayerEmitClick(this.activeID);
            this.needInteration = false;
            return;
        }

        if (this.isShow && this.needInteration) {
            // 如果需要过滤，需要重新获取数据
            if (this.needFilter) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emitClickLayer(this.activeID);
            }
        }
    }

    getAwakenFocus(awaken: boolean) {
        if (!awaken) {
            return awaken;
        }

        if (this.styleType === "condition") {
            const subLayerShow = this.subLayerEmitClick(this.activeID, true);
            return awaken && !subLayerShow;
        }

        return awaken && !this.isShow;
    }

    // 子图层未开启被动唤醒时的聚焦
    subLayerEmitClick(activeID: string, hideLayer?: boolean) {
        let hasEmit = false;
        for (const item of this.subLayerList) {
            const id = item.id;
            if (this.subLayerVisible[id]) {
                const dataCache = this.subLayerData[id] || [];
                let emitPoint: Array<any> = dataCache.filter((p: any) => p[this.keyIdFiled] == activeID);
                if (emitPoint.length > 0) {
                    this.interactLayer = this.getSubLayerName(id);
                    this.clickCb(emitPoint);
                    this.needInteration = false;
                    hasEmit = true;
                    if (!hideLayer) {
                        break;
                    }
                }
            } else {
                if (hideLayer) {
                    this.emap.removeLayer(this.getSubLayerName(id));
                    this.stateChange(id, false, "SUBLAYER");
                }
            }
        }
        return hasEmit;
    }
    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.needFilter = false;
        this.closeZoom = false;
        setTimeout(() => {
            if (this.resetEventId) {
                this.resetEventId = null;
                this.layerControl(this.isShow);
            }
        }, 250);
    }

    //图层请求数据
    layerRequest() {
        if (this.showIsRequest) {
            if (this.isShow) {
                this.closeZoom = false;
                this.needFilter = false;
                this.getData(this.data, this.paramInteraction, this.styleType === "condition" && this.textStyle?.conditionType !== "backend");
            }
            return;
        }
        // 图层未初始化且未勾选“图层关闭时支持被动唤醒”时，不进行任何操作；图层未初始化且勾选“图层关闭时支持被动唤醒”时，进行图层数据获取初始化
        if (typeof this.activateLayerRequest !== "undefined" && !this.activateLayerRequest && !this.init) {
            return;
        }
        // 适配新的交互配置
        if (typeof this.layerOption?.awaken !== "undefined" && this.layerOption?.awaken == "close" && !this.isShow) return;
        this.closeZoom = false;
        this.needFilter = false;
        this.needInteration = false;
        this.isShow = true;
        this.requestShow = true;
        this.getData(this.data, this.paramInteraction, this.styleType === "condition" && this.textStyle?.conditionType !== "backend");
    }

    // 外部控制图层显示-根据悟空要求，此处必须重新加载图层
    layerShow() {
        this.isShow = true;
        this.hide = false;
        this.requestShow = true;
        this.needFilter = false;
        this.needInteration = false;
        if (this.styleType === "condition") {
            this.showSubActiveLayer();
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }

    // 外部控制图层隐藏-根据悟空要求，此处必须删除图层
    layerHide() {
        this.isShow = false;
        this.hide = true;
        this.init = false;
        if (this.styleType === "condition") {
            this.hideSubActiveLayer();
        } else {
            this.emap.removeLayer(this.layerName);
            this.clearInfoWindow();
        }
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    triggerType: "otherData" | "layerMenuData" = "otherData";

    onEventBus() {
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.triggerType = "layerMenuData";
                    this.switchLogic = opt.switchLogic;
                    this.interactionNeedReload = true;
                    this.needFilter = false;
                    this.needInteration = false; // 查询不到的情况下，避免重复执行被动聚焦
                    if (opt && opt.type === "SUBLAYER") {
                        // 子图层的菜单显隐逻辑
                        let subLayerID = opt.subLayerID;
                        subLayerID && this.subLayerControl(active, subLayerID);
                    } else {
                        // 原逻辑
                        if (typeof active === "boolean") {
                            if (Array.isArray(this.subLayerList) && this.subLayerList.length > 0 && this.styleType === "condition") {
                                // 多选菜单中图层包含子样式图层的情况
                                for (let subLayer of this.subLayerList) {
                                    let subLayerId = subLayer.id;
                                    this.subLayerControl(active, subLayerId);
                                }
                            } else {
                                this.pureLayerControl(active);
                            }
                        }
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.triggerType = "otherData";
                    const showHideRequest = item?.downstreamShowHideRequest;
                    this.showIsRequest = item?.layerExtendsSetings?.showIsRequest;
                    this.interactionNeedReload = showHideRequest !== "noShowHideTouch";
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        this.activeID = this.paramInteraction?.id;
        if (other) {
            if (other.layerOnType === "layerReset") {
                this.resetEventId = item.id;
            }
            (<any>this)?.[other.layerOnType]?.();
        } else {
            this.resetEventId = null; // reset的事件id是上一个事件的，如果rest后执行了其他事件，则不执行rest的图层交互逻辑
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    clearInfoWindow() {
        this.infoWindowIds.forEach((id: any) => this.emap.hideInfoWindowEx(id));
    }

    created() {
        this.layerLoadingEnable = this.developer?.layerLoadingEnable || false;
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

Graphic2d.staticData = {};
Graphic2d.staticConfig = {};
Graphic2d.staticInteraction = {};
Graphic2d.getConfigs = getConfigs;

export default Graphic2d;
