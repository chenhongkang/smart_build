import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class ClassifiedGraphic2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    @Prop() loadLayerTree!: boolean; // 图层目录树是否初始化完成（初次加载物理图层，需等待图层目录树初始化完成）

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "OBJECTID";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

    infoWindowIds: any[] = [];

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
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

    get usageID() {
        return this.config && getConfigs(this.config)?.common?.usageID;
    }

    get phyLayerID() {
        return this.config && getConfigs(this.config)?.common?.vectorLayer;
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
        this.checkLayerTreeLoaded();
    }

    dealData() {
        let self = this;
        let cdata: Array<any> = cloneDeep(this.cardData);
        return cdata.map((item: any, index: number) => {
            let fieldArr = self.textStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue, objectID: item.id || `${index + 1}` };
        });
    }

    dealOptions() {
        const { keyIdFiled } = this.developer?.code;
        if (keyIdFiled) {
            this.keyIdFiled = keyIdFiled;
        }
        let common = { ...cloneDeep(this.common), mouseClickEnabled: true, mouseOverEnabled: true, clear: false };
        let textStyle = cloneDeep(this.textStyle);
        let clusterStyle = cloneDeep(this.clusterStyle);
        let option = cloneDeep(this.option);
        textStyle.symbolUrl && (textStyle.symbolUrl = getPicUrl(textStyle.symbolUrl));
        textStyle.textBackgroundUrl && (textStyle.textBackgroundUrl = getPicUrl(textStyle.textBackgroundUrl));
        clusterStyle.symbolUrl && (clusterStyle.symbolUrl = getPicUrl(clusterStyle.symbolUrl));
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
            if (key == "customScheme") {
                let customScheme = textStyle[key];
                let newScheme: any = [];
                customScheme.forEach((item: any) => {
                    if (item.imageUrl) {
                        item.imageUrl = getPicUrl(item.imageUrl);
                        newScheme.push(cloneDeep(item));
                    }
                });
                textStyle[key] = newScheme;
            }
        }
        clusterStyle.clusterType = 0;
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
        }
        for (const key in clusterStyle) {
            if (key.indexOf("Color") > -1) clusterStyle[key] = getRgbaPointOne(clusterStyle[key], 1);
        }
        return {
            common,
            textStyle,
            clusterStyle,
            option,
            usageID: this.usageID,
            phyLayerID: this.phyLayerID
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

    clickCb(featureInfo: any) {
        let point = { ...featureInfo[0], ...featureInfo[1] };
        this.clickCenterAndZoom(point?.x, point?.y);
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(point, item));
            if (!this.infoWindowIds.includes(item.id)) this.infoWindowIds.push(item.id);
        });
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    // 点击自动居中
    clickCenterAndZoom(lng: number, lat: number) {
        if (this.common?.isClickZoom || (this.needInteration && this.common?.focusZoomEnable === "zoom")) {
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
            const zoomLevel = this.needInteration && this.common?.focusZoomEnable === "zoom" ? this.common?.focusZoomLevel : center2d[2];
            this.emap.centerAndZoom(lng, lat, zoomLevel);
        }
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

    checkLayerTreeLoaded(): void {
        let self = this;
        if (!this.loadLayerTree) {
            // 初次加载物理图层 需等待图层目录树初始化完成
            this?.emap?.bindEvent?.("layerTreeLoadCallback", function() {
                self.showMultiObjectCurrentPosition();
            });
        } else {
            this.showMultiObjectCurrentPosition();
        }
    }

    showMultiObjectCurrentPosition(): void {
        this.emap.removeLayer(this.layerName);
        this.loadData = [];
        let newOpt: any = this.dealOptions();
        if (newOpt.common.selectDataSource === "vectorLayer") {
            newOpt.usageID = undefined;
            if (!newOpt?.phyLayerID) {
                this.$message.warn("GIS点图层未指定矢量图层!");
            }
        } else {
            newOpt.phyLayerID = undefined;
            if (!newOpt?.usageID) {
                this.$message.warn("GIS点图层未指定图层用途!");
            }
        }
        let self = this;
        newOpt.clickCallback = function(info: any) {
            if (info[0]?.childs) {
                //聚类点击
                const mapPoint: { x: number; y: number } = self.emap.convertScreenToMap({ x: info[1]?.clientX, y: info[1]?.clientY });
                self.clusterClick(mapPoint.x, mapPoint.y);
                return;
            }
            self.clickCb(info);
        };
        this.init && (newOpt.common.zoom = false);
        if (this.needInteration && (this.common?.focusZoomEnable === "zoom" || this.common?.isClickZoom)) newOpt.common.zoom = false; // 元素聚焦时如果设置了聚焦级别则不zoom
        newOpt.callback = (data: any) => {
            this.loadData = cloneDeep(data);
            // 判断聚焦标识符，如果需要，则进行前面未完成的聚焦
            if (this.showLayerFocus && this.needInteration) {
                //防止图层未加载的情况定位
                this.emitClickLayer(this.activeID);
            }
        };
        if (typeof this.sort == "number") newOpt.option.order = this.sort * 10;
        this.emap.drawPoints(this.layerName, [], newOpt);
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
        this.emap.removeLayer(this.layerName);
        this.clearOther();
        this?.emap?.removeEventBind?.("layerTreeLoadCallback");
    }

    emitClickLayer(id: any) {
        const attributeName = this.paramInteraction?.name || this.keyIdFiled;
        let emitPoint: Array<any> = this.loadData.filter((p: any) => p[attributeName] == id);
        if (emitPoint.length == 0) {
            console.warn(`未找到图层${this.name}中${attributeName}为${id}的要素!`);
            this.needInteration = false;
            return;
        }
        this.clickCb(emitPoint);
        this.needInteration = false;
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.showMultiObjectCurrentPosition();
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.checkLayerTreeLoaded();
        }
    }

    hideActiveLayer() {
        // 如果隐藏图层逻辑是显隐控制，那么也要取消定时器
        if (this.needReload()) {
            //动态数据接口则删除点位图层并取消实时加载
            this.emap.removeLayer(this.layerName);
        } else {
            this.emap.hideLayer(this.layerName);
        }
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.needInteration = false;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    //元素聚焦
    layerFocus() {
        this.needInteration = true;
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (this.showLayerFocus && !this.isShow && this.activeID) {
            this.isShow = true;
            this.checkLayerTreeLoaded();
            return;
        }

        this.emitClickLayer(this.activeID);
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.needInteration = false;
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        // 图层未初始化且未勾选“图层关闭时支持被动唤醒”时，不进行任何操作；图层未初始化且勾选“图层关闭时支持被动唤醒”时，进行图层数据获取初始化
        if (!this.activateLayerRequest && !this.isShow) {
            return;
        }
        //初始化图层为未加载状态
        this.init = false;
        this.isShow = true;
        this.needInteration = false;
        this.checkLayerTreeLoaded();
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.needInteration = false;
        this.showMultiObjectCurrentPosition();
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.clearInfoWindow();
        this.emap.removeLayer(this.layerName);
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    this.activeID = this.paramInteraction?.id;
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    clearInfoWindow() {
        this.infoWindowIds.forEach((id: any) => this.emap.hideInfoWindowEx(id));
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

ClassifiedGraphic2d.staticData = {};
ClassifiedGraphic2d.staticConfig = {};
ClassifiedGraphic2d.staticInteraction = {};
ClassifiedGraphic2d.getConfigs = getConfigs;

export default ClassifiedGraphic2d;
