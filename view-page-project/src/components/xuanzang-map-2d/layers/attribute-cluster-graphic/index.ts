import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith, debounce, isNil } from "lodash-es";
import { getDynamicData, getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {};

function coordinate(value: any): number | null {
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return null;
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
}

@WithRender
@Component(componentOpts)
class ACGraphicXZ2d extends Mixins(MapLayerBase) {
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
    customSchemeDataCache: { [k: string]: any[] } = {}; // 数据或配置变化时清理聚类缓存
    pointType = ""; // single||cluster
    scatterLevel = 24;
    customSchemeMaxZoom = -1;
    requestRevision = 0;
    renderRevision = 0;
    destroyed = false;
    explicitlyHidden = false;
    dataDirtyWhileHidden = false;
    refreshPaused = false;
    lastRequestPara: any = undefined;
    rangeHidden = false;
    mapTask: Promise<void> = Promise.resolve();
    zoomCallback: ((event: any) => void) | null = null;
    zoomBindTask: Promise<void> | null = null;
    resetTimer: ReturnType<typeof setTimeout> | null = null;

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    queueMapOperation(action: () => any, revision?: number): Promise<void> {
        const task = this.mapTask
            .then(async () => {
                if (revision !== undefined && (this.destroyed || revision !== this.renderRevision)) return;
                await action();
            })
            .catch(error => console.error("属性聚类点图层操作失败", error));
        this.mapTask = task;
        return task;
    }

    isWithinVisibleLevels() {
        if (!this.isMapv26) return true;
        const { beginLevel, endLevel } = this.initOptions.common || {};
        const begin = coordinate(beginLevel);
        const end = coordinate(endLevel);
        return (begin === null || this.currentZoom >= begin) && (end === null || this.currentZoom <= end);
    }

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
        if (this.destroyed) return;
        this.syncMapZoom();
        this.refreshPaused = false;
        this.lastRequestPara = cloneDeep(para);
        const revision = ++this.requestRevision;
        ++this.renderRevision;
        this.debouncedShowPosition.cancel();
        this.customSchemeDataCache = {};
        this.preLoadKey = "";
        this.pointType = "";
        if (this.isDynamicData) {
            this.loadDataState(true);
            Promise.resolve(
                getDynamicData({
                    that: this,
                    data: nv,
                    para,
                    cb: (resData: any, responseData: any) => {
                        this.loadDataState(false);
                        if (this.destroyed || revision !== this.requestRevision) return;
                        this.cardData = (isArray(resData) ? resData : []) as ACGraphicXZ2d["cardData"];
                        this.responseData = responseData;
                    }
                })
            ).catch(error => {
                this.loadDataState(false);
                console.error("属性聚类点图层数据请求失败", error);
            });
        } else {
            setTimeout(() => {
                if (this.destroyed || revision !== this.requestRevision) return;
                this.cardData = getStaticData(nv);
            }, 0);
        }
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
        if (this.destroyed) return;
        ++this.renderRevision;
        this.customSchemeDataCache = {};
        this.preLoadKey = "";
        this.pointType = "";
        if (this.explicitlyHidden || (this.init && !this.isShow && this.isViewMode)) {
            this.dataDirtyWhileHidden = true;
            return;
        }
        this.debouncedShowPosition();
    }

    @Watch("config", { deep: true })
    onConfig() {
        if (this.destroyed) return;
        this.getScatterLevel();
        this.onCardData(this.cardData, this.cardData);
    }

    dealData(pdata: any[]) {
        if (this.currentZoom >= this.scatterLevel) {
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
        const cdata: Array<any> = cloneDeep(pdata).filter((item: any) => coordinate(item.x) !== null && coordinate(item.y) !== null);
        const pointStyle = this.initOptions.pointStyle || {};
        const common = this.initOptions.common || {};
        const { beginLevel, endLevel } = common;
        cdata.forEach((item: any, index: number) => {
            item.x = coordinate(item.x);
            item.y = coordinate(item.y);
            if (this.isMapv26 && isNil(item.id) && isNil(item.objectID)) item.id = `${this.layerName}-${index}`;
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
        const { field, minZoom, maxZoom } = customScheme;
        const key = `${field}-${minZoom}-${maxZoom}`;
        this.preLoadKey = key;
        if (this.customSchemeDataCache[key]) {
            return this.customSchemeDataCache[key];
        }
        const cdata: Array<any> = cloneDeep(pdata);
        const dataCache = new Map<any, any[]>();
        cdata.forEach((item: any) => {
            const fieldValue = item[field];
            const x = coordinate(item.x);
            const y = coordinate(item.y);
            if (fieldValue === null || fieldValue === undefined || fieldValue === "" || x === null || y === null) return;
            if (!dataCache.has(fieldValue)) dataCache.set(fieldValue, []);
            dataCache.get(fieldValue)!.push({ ...item, x, y });
        });
        const points: { x: number; y: number; value: number }[] = [];
        dataCache.forEach(p => {
            const point = this.getPolygonAreaCenter(p);
            points.push({ ...point, value: p.length });
        });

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
        // mapv26 的缩放级别可以是小数，整数方案的第 N 级覆盖 [N, N + 1)。
        // 仅在匹配聚类方案时归一化，保留定位及显示范围判断需要的真实缩放值。
        const zoom = this.isMapv26 ? Math.floor(this.currentZoom) : this.currentZoom;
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
        if (textValue === null || textValue === undefined || textValue === "") {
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

    clickCb(featureInfo: any, pixel?: number[]) {
        const features = isArray(featureInfo) ? featureInfo : [featureInfo];
        if (!features[0]) return;
        if (this.pointType === "single") {
            let point = { ...features[0], ...(features[1] || {}) };
            this.clickCenterAndZoom(point, pixel);
            let popupList = this.getPopupList(point);
            forEach(popupList, (item: any) => {
                const selectedId = point.objectID ?? point.id;
                const onClose = this.isMapv26 && !isNil(selectedId) ? { [this.id]: () => this.emap.deHighLightMultiObjectCurrentPosition(selectedId, this.layerName) } : undefined;
                this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item), onClose);
            });
            let infoWindowList = this.getInfoWindowList(point);
            forEach(infoWindowList, (item: any) => {
                this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData);
            });
            let componentList = this.getComponentList(point);
            forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
            let layerList = this.getLayerActionList(point);
            forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        } else if (this.pointType === "cluster") {
            const { x, y } = features[0];
            if (coordinate(x) !== null && coordinate(y) !== null) {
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
    clickCenterAndZoom(point: Record<string, any>, pixel?: number[]) {
        const common = this.initOptions.common || {};
        let { isClickZoom, pointOffsetDistance } = common;
        if (isClickZoom !== "autoZoom") {
            return;
        }
        let x = coordinate(point.x);
        let y = coordinate(point.y);
        if (x === null || y === null) return;
        const offsetDistance = pointOffsetDistance;
        if (offsetDistance) {
            const offset = coordinate(offsetDistance);
            const clientX = coordinate(pixel?.[0] ?? point.clientX);
            const clientY = coordinate(pixel?.[1] ?? point.clientY);
            if (offset !== null && clientX !== null && clientY !== null) {
                const mapPoint = this.emap.convertScreenToMap({ x: clientX, y: clientY - offset });
                x = coordinate(mapPoint?.x) ?? x;
                y = coordinate(mapPoint?.y) ?? y;
            }
        }
        this.emap.centerAndZoom(x, y, this.currentZoom);
    }

    debouncedShowPosition = debounce(this.showMultiObjectCurrentPosition.bind(this), 300);

    showMultiObjectCurrentPosition(zoomLayer?: boolean): void {
        if (this.destroyed || this.explicitlyHidden) return;
        const revision = ++this.renderRevision;
        if (!this.isWithinVisibleLevels()) {
            this.rangeHidden = true;
            this.queueMapOperation(() => this.emap.hideLayer(this.layerName), revision);
            return;
        }
        const points = this.dealData(isArray(this.cardData) ? this.cardData : []);
        if (!points) return;
        const clear = true;
        const common = this.initOptions.common || {};
        let { zoom } = common;
        if (!isNil(zoomLayer)) {
            zoom = zoomLayer;
        }
        this.queueMapOperation(async () => {
            await this.emap.showMultiObjectCurrentPosition(points, zoom, clear, -1, null, null, this.layerName, this.clickCb, null, null, null, this.layerName, null, { singleSelected: true });
            if (revision !== this.renderRevision || this.destroyed || this.explicitlyHidden) return;
            // mapv26 重绘会保留图层隐藏标记；完成当前绘制后再恢复显示，
            // 避免外部唤醒仍隐藏，以及已取消的绘制提前消耗范围恢复状态。
            if (this.isMapv26 || this.rangeHidden) await this.emap.showLayer(this.layerName);
            this.rangeHidden = false;
            if (revision === this.renderRevision && !this.destroyed) this.init = true;
        }, revision);
    }

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        this.explicitlyHidden = false;
        this.watchMapZoom();
        const dataChanged = this.dataDirtyWhileHidden;
        this.dataDirtyWhileHidden = false;
        const zoomChanged = this.syncMapZoom();
        if (this.init && !this.needReload()) {
            const resumeRefresh = this.refreshPaused && this.isViewMode && this.isDynamicData && this.data.refreshEnable && this.data.refreshInterval;
            if (resumeRefresh) this.getData(this.data, this.lastRequestPara);
            const revision = ++this.renderRevision;
            if (this.isWithinVisibleLevels()) {
                if (zoomChanged || dataChanged || resumeRefresh) {
                    this.rangeHidden = true;
                    this.showMultiObjectCurrentPosition(false);
                } else this.queueMapOperation(() => this.emap.showLayer(this.layerName), revision);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.explicitlyHidden = true;
        this.pauseDataRefresh();
        ++this.requestRevision;
        this.debouncedShowPosition.cancel();
        if (this.init && !this.needReload()) {
            ++this.renderRevision;
            // 数据 watcher 会更新绘制版本，但不应取消用户要求的隐藏操作。
            this.queueMapOperation(() => {
                if (this.explicitlyHidden && !this.destroyed) return this.emap.hideLayer(this.layerName);
            });
        } else {
            this.removeLayer();
        }
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 元素聚焦
    layerFocus() {
        // 暂不需要
    }

    // 图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.preLoadKey = "";
        this.pointType = "";
        if (this.resetTimer) clearTimeout(this.resetTimer);
        this.resetTimer = setTimeout(() => {
            this.resetTimer = null;
            if (this.destroyed) return;
            if (this.resetEventId) {
                this.resetEventId = null;
                this.layerControl(this.isShow);
            }
        }, 250);
    }

    // 图层请求数据
    layerRequest() {
        this.explicitlyHidden = false;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    // 外部控制图层显示-根据悟空要求，此处必须重新加载图层
    layerShow() {
        this.explicitlyHidden = false;
        this.isShow = true;
        this.getData(this.data);
    }

    // 外部控制图层隐藏-根据悟空要求，此处必须删除图层
    layerHide() {
        this.explicitlyHidden = true;
        this.isShow = false;
        this.init = false;
        this.pauseDataRefresh();
        ++this.requestRevision;
        this.debouncedShowPosition.cancel();
        this.removeLayer();
    }

    pauseDataRefresh() {
        this.refreshPaused = this.refreshPaused || !!(this.isViewMode && this.isDynamicData && this.data.refreshEnable && this.data.refreshInterval);
        this.clearDataTimer();
    }

    removeLayer() {
        ++this.renderRevision;
        this.init = false;
        this.rangeHidden = false;
        this.queueMapOperation(() => this.emap.removeLayer(this.layerName));
        this.preLoadKey = "";
        this.pointType = "";
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    watchMapZoom() {
        if (this.zoomCallback || this.destroyed) return;
        const callback = () => {
            if (this.destroyed || !this.isShow) return;
            const center2d = this.emap.getCenterPointAndLevel()?.[0]?.split(",");
            const zoom = coordinate(center2d?.[2]);
            if (zoom === null || zoom === this.currentZoom) return;
            this.currentZoom = zoom;
            this.debouncedShowPosition(false);
        };
        this.zoomCallback = callback;
        this.zoomBindTask = Promise.resolve(this.emap.bindEvent("mapExtentCallback", callback))
            .then(async (bound: boolean | void) => {
                if (bound === false) {
                    this.zoomCallback = null;
                    return;
                }
                this.hasAddZoomEvent = true;
                if (this.destroyed) await this.unbindMapZoom();
            })
            .catch(error => {
                this.zoomCallback = null;
                console.error("属性聚类点缩放监听绑定失败", error);
            });
    }

    async unbindMapZoom() {
        const callback = this.zoomCallback;
        if (!callback || !this.hasAddZoomEvent) return;
        this.zoomCallback = null;
        this.hasAddZoomEvent = false;
        if (this.isMapv26) {
            await this.emap.removeEventBind("mapExtentCallback", callback);
            return;
        }
        const scene = (<any>window).__xsense;
        const prefix = this.emap?.uniqueID;
        if (scene?.removeHandler && prefix) {
            scene.removeHandler(`${prefix}:mapExtentCallback`, callback);
            scene.removeHandler(`${prefix}_gis:mapExtentCallback`, callback);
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

    syncMapZoom() {
        const center2d = this.emap.getCenterPointAndLevel()?.[0]?.split(",");
        const zoom = coordinate(center2d?.[2]);
        const changed = zoom !== null && zoom !== this.currentZoom;
        if (zoom !== null) this.currentZoom = zoom;
        return changed;
    }

    getMapZoom() {
        this.syncMapZoom();
        this.getScatterLevel();
        this.emap.getZoomInfo((tag: string, zoomInfo: { maxZoom: number }[]) => {
            this.maxZoom = coordinate(zoomInfo?.[0]?.maxZoom) ?? 24;
            const oldScatterLevel = this.scatterLevel;
            this.getScatterLevel();
            if (this.init && oldScatterLevel !== this.scatterLevel) this.debouncedShowPosition(false);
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
        this.destroyed = true;
        ++this.requestRevision;
        this.debouncedShowPosition.cancel();
        if (this.resetTimer) clearTimeout(this.resetTimer);
        this.zoomBindTask?.then(() => this.unbindMapZoom()).catch(error => console.error("属性聚类点缩放监听解绑失败", error));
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

ACGraphicXZ2d.staticData = data;
ACGraphicXZ2d.staticConfig = settings;
ACGraphicXZ2d.staticInteraction = interaction;
ACGraphicXZ2d.getConfigs = getConfigs;

export default ACGraphicXZ2d;
