import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith, debounce, isNil } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getConfigs } from "./utils/get-config";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class ACGraphic2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    hasAddZoomEvent = false;
    currentZoom = 0;
    maxZoom = 24;
    firstDrawLayer = true; // 是否第一次加载
    preLoadKey = "";
    customSchemeDataCache: { [k: string]: any[] } = {}; // 计算重心后会缓存，因此定时刷新接口不适用改图层
    pointType = ""; // single||cluster
    scatterLevel = 24;
    customSchemeMaxZoom = -1;

    get initOptions() {
        return (this.config && getConfigs(this.config)) || {};
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    getData(nv: any, para?: any) {
        this.customSchemeDataCache = {};
        this.preLoadKey = "";
        this.pointType = "";
        this.commonGetData(nv, para);
    }

    @Watch("data", { immediate: true, deep: true })
    async onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && !this.isViewMode && this.pageLayerRequest) {
            this.getData(nv);
        }
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.debouncedShowPosition();
    }

    dealData(pdata: any[]) {
        if (this.currentZoom >= this.scatterLevel) {
            if (this.pointType === "single") {
                return null; // 已经散开点，无需重新绘制点
            }
            this.pointType = "single";
            this.preLoadKey = "";
            return this.dealPoints(pdata);
        }
        const customScheme = this.getCurrentScheme();
        if (!customScheme) {
            return [];
        }
        this.pointType = "cluster";
        return this.dealClusterPoints(pdata, customScheme);
    }

    dealPoints(pdata: any[]) {
        const cdata: Array<any> = cloneDeep(pdata);
        const pointStyle = this.initOptions.pointStyle || {};
        const common = this.initOptions.common || {};
        const { beginLevel, endLevel } = common;
        cdata.forEach((item: any) => {
            this.setPointText(item);
            item.symbolType = -1;
            item.symbolUrl = pointStyle.symbolUrl || "location.png";
            item.scale = pointStyle.scale || 1;
            item.minZoom = beginLevel;
            item.maxZoom = endLevel;
            const selectStyle = this.initOptions.selectStyle || {};
            const { enableSelectStyle, symbolUrl, scale } = selectStyle;
            if (enableSelectStyle && symbolUrl) {
                item.hSymbolUrl = symbolUrl;
                item.hScale = scale || 1;
            }
        });
        return cdata;
    }

    dealClusterPoints(pdata: any[], customScheme: { field: string; minZoom: number; maxZoom: number }) {
        const self = this;
        const { field, minZoom, maxZoom } = customScheme;
        const key = `${minZoom}-${maxZoom}`;
        if (this.isViewMode && this.preLoadKey === key) {
            return null;
        }
        this.preLoadKey = key;
        if (this.customSchemeDataCache[key]) {
            return this.customSchemeDataCache[key];
        }
        const cdata: Array<any> = cloneDeep(pdata);
        const dataCache: { [k: string]: any[] } = {};
        cdata.forEach((item: any) => {
            const fieldValue = item[field];
            if (!fieldValue) {
                return;
            }
            if (!dataCache[fieldValue]) {
                dataCache[fieldValue] = [];
            }
            const pointArray = dataCache[fieldValue];
            pointArray.push(item);
        });
        const points: { x: number; y: number; value: number }[] = [];
        for (const k in dataCache) {
            const p = dataCache[k];
            const point = self.getPolygonAreaCenter(p);
            if (point.x && point.y) {
                points.push({ ...point, value: p.length });
            } else {
                console.log(point);
            }
        }

        const clusterStyle = this.initOptions.clusterStyle || {};
        const clusterTextStyle = this.initOptions.clusterTextStyle || {};
        const common = this.initOptions.common || {};
        const { beginLevel, endLevel } = common;
        points.forEach((item: any) => {
            this.setPointText(item);
            item.symbolType = -1;
            item.symbolUrl = clusterStyle.symbolUrl || "location.png";
            item.scale = clusterStyle.scale || 1;
            item.minZoom = beginLevel;
            item.maxZoom = endLevel;
            item.labelStyle = {
                type: "text",
                xoffset: clusterTextStyle.xoffset + "px",
                yoffset: clusterTextStyle.yoffset + "px",
                text: item.value,
                color: clusterTextStyle.color,
                font: {
                    size: clusterTextStyle.fontSize + "px",
                    weight: clusterTextStyle.fontWeight,
                    family: "microsoft-yahei"
                }
            };
        });
        if (this.isViewMode) {
            this.customSchemeDataCache[key] = points;
        }
        return points;
    }

    getCurrentScheme() {
        const customScheme = this.initOptions.customScheme || [];
        const zoom = this.currentZoom;
        for (const item of customScheme) {
            const { field, minZoom, maxZoom } = item;
            if (!field || isNil(minZoom) || isNil(maxZoom)) {
                continue;
            }
            const min = Number(minZoom);
            const max = Number(maxZoom);
            if (zoom >= min && zoom <= max) {
                this.customSchemeMaxZoom = max;
                return item;
            }
        }
        this.customSchemeMaxZoom = -1;
        return null;
    }

    // 求中心
    getPolygonAreaCenter(points: { x: number; y: number }[]) {
        let sum_x = 0;
        let sum_y = 0;
        for (const p of points) {
            sum_x += p.x;
            sum_y += p.y;
        }
        const size = points.length;
        return { x: sum_x / size, y: sum_y / size };
    }

    setPointText(point: any) {
        const textStyle = this.initOptions.textStyle || {};
        if (!textStyle.enableText || !textStyle.matchField) {
            return;
        }
        const textValue = point[textStyle.matchField];
        if (!textValue) {
            return;
        }
        point.labelStyle = {
            type: "text",
            xoffset: textStyle.xoffset + "px",
            yoffset: textStyle.yoffset + "px",
            text: textValue,
            color: textStyle.color,
            font: {
                size: textStyle.fontSize + "px",
                weight: textStyle.fontWeight,
                family: "microsoft-yahei"
            }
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
        if (this.pointType === "single") {
            let point = { ...featureInfo[0], ...featureInfo[1] };
            this.clickCenterAndZoom(point);
            let popupList = this.getPopupList(point);
            forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
            let infoWindowList = this.getInfoWindowList(point);
            forEach(infoWindowList, (item: any) => {
                this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData);
            });
            let componentList = this.getComponentList(point);
            forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
            let layerList = this.getLayerActionList(point);
            forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        } else if (this.pointType === "cluster") {
            const { x, y } = featureInfo[0];
            if (x && y) {
                const zoom = this.getNextScheme();
                this.emap.centerAndZoom(x, y, zoom);
            }
        }
    }

    getNextScheme() {
        const customScheme = this.initOptions.customScheme || [];
        let nextZoom = this.scatterLevel;
        for (const item of customScheme) {
            const { field, minZoom, maxZoom } = item;
            if (!field || isNil(minZoom) || isNil(maxZoom)) {
                continue;
            }
            const min = Number(minZoom);
            if (this.customSchemeMaxZoom < min) {
                if (min < nextZoom) {
                    nextZoom = min;
                }
            }
        }
        return nextZoom;
    }
    // 点击自动居中
    clickCenterAndZoom(point: Record<string, any>) {
        const common = this.initOptions.common || {};
        let { isClickZoom, pointOffsetDistance } = common;
        if (isClickZoom !== "autoZoom") {
            return;
        }
        let { x, y, clientX, clientY } = point;
        if (!x || !y) {
            return;
        }
        const offsetDistance = pointOffsetDistance;
        if (offsetDistance) {
            clientY -= offsetDistance;
            const mapPoint: { x: number; y: number } = this.emap.convertScreenToMap({ x: clientX, y: clientY });
            x = mapPoint.x;
            y = mapPoint.y;
        }
        this.emap.centerAndZoom(x, y, this.currentZoom);
    }

    debouncedShowPosition: Function = debounce(this.showMultiObjectCurrentPosition.bind(this), 300);

    showMultiObjectCurrentPosition(zoomLayer?: boolean): void {
        const points = this.dealData(this.cardData);
        if (!points) {
            return;
        }
        const clear = true;
        const common = this.initOptions.common || {};
        let { zoom } = common;
        if (!isNil(zoomLayer)) {
            zoom = zoomLayer;
        }
        this.emap.showMultiObjectCurrentPosition(points, zoom, clear, -1, null, null, this.layerName, this.clickCb, null, null, null, this.layerName, null, { singleSelected: true });
        this.init = true;
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init && !this.needReload()) {
            // 如果是静态数据，且不在创建视图，显示图层即可
            this.emap.showLayer(this.layerName);
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.clearDataTimer();
        if (this.init && !this.needReload()) {
            // 如果是静态数据，且不在创建视图，显示图层即可
            this.emap.hideLayer(this.layerName);
        } else {
            this.removeLayer();
        }
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //元素聚焦
    layerFocus() {
        // 暂不需要
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.preLoadKey = "";
        this.pointType = "";
        setTimeout(() => {
            if (this.resetEventId) {
                this.resetEventId = null;
                this.layerControl(this.isShow);
            }
        }, 250);
    }

    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    // 外部控制图层显示-根据悟空要求，此处必须重新加载图层
    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    // 外部控制图层隐藏-根据悟空要求，此处必须删除图层
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.removeLayer();
    }

    removeLayer() {
        this.emap.removeLayer(this.layerName);
        this.preLoadKey = "";
        this.pointType = "";
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    watchMapZoom() {
        if (!this.hasAddZoomEvent) {
            const self = this;
            this.emap.bindEvent("mapExtentCallback", () => {
                if (!self.isShow) {
                    return;
                }
                const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
                const zoom = Number(center2d[2]);
                if (zoom === this.currentZoom) {
                    return;
                }
                this.currentZoom = zoom;
                this.debouncedShowPosition(false);
            });
            this.hasAddZoomEvent = true;
        }
    }

    getScatterLevel() {
        const customScheme = this.initOptions.customScheme || [];
        let maxLevel = 0;
        for (const item of customScheme) {
            const { field, minZoom, maxZoom } = item;
            if (!field || isNil(minZoom) || isNil(maxZoom)) {
                continue;
            }
            const max = Number(maxZoom);
            if (max > maxLevel) {
                maxLevel = max;
            }
        }
        this.scatterLevel = maxLevel + 1;
        if (this.maxZoom < this.scatterLevel) {
            this.scatterLevel = this.maxZoom;
        }
    }

    getMapZoom() {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        this.currentZoom = Number(center2d[2]);
        this.emap.getZoomInfo((tag: string, zoomInfo: { maxZoom: number }[]) => {
            this.maxZoom = zoomInfo[0].maxZoom;
            this.getScatterLevel();
        });
        this.watchMapZoom();
    }

    onEventBus() {
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    this.layerControl(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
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
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            this.resetEventId = null; // reset的事件id是上一个事件的，如果rest后执行了其他事件，则不执行rest的图层交互逻辑
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    created() {
        this.onEventBus();
    }

    clear() {
        this.removeLayer();
        this.isShow = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    mounted() {
        this.getMapZoom();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ACGraphic2d.staticData = {};
ACGraphic2d.staticConfig = {};
ACGraphic2d.staticInteraction = {};
ACGraphic2d.getConfigs = getConfigs;

export default ACGraphic2d;
