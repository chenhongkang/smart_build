import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne, resolveXuanzangServerUrl } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class ClassifiedGraphicXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    @Prop() loadLayerTree!: boolean; // 图层目录树是否初始化完成（初次加载物理图层，需等待图层目录树初始化完成）

    loadData: any = []; // 加载的点位数据
    loadVersion: number = 0;
    renderVersion: number = 0;
    isLoading: boolean = false;
    destroyed: boolean = false;
    explicitlyHidden: boolean = false;
    mapTask: Promise<void> = Promise.resolve();
    currentZoom: number | null = null;
    zoomCallback: (() => void) | null = null;
    zoomBindTask: Promise<void> | null = null;
    keyIdFiled: string = "OBJECTID";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

    infoWindowIds: any[] = [];
    serviceUrl: string = "";
    sceneId: string = "";

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    queueMapOperation(action: () => any): Promise<void> {
        const task = this.mapTask.then(action).then(() => undefined);
        this.mapTask = task.catch(error => console.error("GIS点图层操作失败", error));
        return this.mapTask;
    }

    syncMapZoom() {
        const value = this.emap.getCenterPointAndLevel()?.[0]?.split(",")?.[2];
        const zoom = value === undefined || value.trim() === "" ? NaN : Number(value);
        if (!Number.isFinite(zoom) || zoom === this.currentZoom) return false;
        this.currentZoom = zoom;
        return true;
    }

    isWithinLevels(minZoom: any, maxZoom: any, zoom = this.currentZoom) {
        if (zoom === null) return true;
        return (minZoom == null || zoom >= Number(minZoom)) && (maxZoom == null || zoom <= Number(maxZoom));
    }

    hasVisibleLevelChange(previousZoom: number | null) {
        const common = this.common || {};
        const textStyle = this.textStyle || {};
        const changed = (min: any, max: any) => this.isWithinLevels(min, max, previousZoom) !== this.isWithinLevels(min, max);
        if (changed(common.beginLevel, common.endLevel)) return true;
        if (textStyle.enableText && textStyle.labelZoomEnabled && changed(textStyle.textBeginLevel, textStyle.textEndLevel)) return true;
        return this.loadData.some((point: any) => {
            if (changed(point.minZoom ?? common.beginLevel, point.maxZoom ?? common.endLevel)) return true;
            return !textStyle.enableText && point.labelStyle && changed(point.labelStyle.minZoom, point.labelStyle.maxZoom);
        });
    }

    watchMapZoom() {
        if (!this.isMapv26 || this.zoomCallback || this.destroyed) return;
        this.syncMapZoom();
        const callback = () => {
            const previousZoom = this.currentZoom;
            if (this.destroyed || this.explicitlyHidden || !this.syncMapZoom()) return;
            // 仅在跨越点位或文字级别边界时重绘缓存，平移和范围内缩放保留选中状态。
            if ((this.init || this.loadData.length) && this.hasVisibleLevelChange(previousZoom)) this.renderPositions(this.loadData, false, this.loadVersion);
        };
        this.zoomCallback = callback;
        this.zoomBindTask = Promise.resolve()
            .then(() => this.emap.bindEvent("mapExtentCallback", callback))
            .then(async bound => {
                if (bound === false) this.zoomCallback = null;
                else if (this.destroyed) await this.unbindMapZoom();
            })
            .catch(error => {
                this.zoomCallback = null;
                console.error("GIS点图层缩放监听绑定失败", error);
            });
    }

    async unbindMapZoom() {
        const callback = this.zoomCallback;
        this.zoomCallback = null;
        if (callback) await this.emap.removeEventBind("mapExtentCallback", callback);
    }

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
        if (this.destroyed || this.explicitlyHidden || (this.init && !this.isShow && this.isViewMode)) {
            return;
        }
        this.checkLayerTreeLoaded();
    }

    getImageSize(url: string): Promise<{ width: number; height: number }> {
        return new Promise(resolve => {
            const image = new Image();
            image.onload = () => resolve({ width: image.width, height: image.height });
            image.onerror = () => resolve({ width: 0, height: 0 });
            image.src = url;
        });
    }

    getFieldValue(item: any, field: string): any {
        if (!field) return undefined;
        const value = field.split(".").reduce((current: any, key: string) => current?.[key], item);
        const attributes = field.split(".").reduce((current: any, key: string) => current?.[key], item.attributes);
        const properties = field.split(".").reduce((current: any, key: string) => current?.[key], item.properties);
        return value ?? attributes ?? properties ?? item.attributes?.[field] ?? item.properties?.[field];
    }

    async getShowMultiObjectCurrentPositionParams(positions: any[], zoom: boolean, clickCallback: Function): Promise<any[]> {
        const common = this.common || {};
        const textStyle = this.textStyle || {};
        const clusterStyle = this.clusterStyle || {};
        const renderOptions: any = cloneDeep(this.option || {});
        const symbolUrl = textStyle.symbolUrl ? getPicUrl(textStyle.symbolUrl) : "location.png";
        const textColor = textStyle.fillColor ? getRgbaPointOne(textStyle.fillColor, 1) : textStyle.fillColor;
        const customScheme = Array.isArray(textStyle.customScheme) ? textStyle.customScheme : [];
        const renderPositions = positions
            .map((item: any, index: number) => {
                const point = { ...item };
                const classValue = this.getFieldValue(item, textStyle.classField);
                const scheme = textStyle.enableClassify === "enabled" && customScheme.find((entry: any) => String(entry.type) === String(classValue));
                point.x = Number(item.x);
                point.y = Number(item.y);
                point.objectID = item.objectID ?? item.id ?? this.getFieldValue(item, this.keyIdFiled) ?? `${index + 1}`;
                point.symbolType = point.symbolType ?? -1;
                point.symbolUrl = point.symbolUrl || (scheme?.imageUrl ? getPicUrl(scheme.imageUrl) : symbolUrl);
                point.scale = point.scale ?? textStyle.scale ?? 1;
                point.angle = point.angle ?? textStyle.angle ?? 0;
                point.minZoom = point.minZoom ?? common.beginLevel;
                point.maxZoom = point.maxZoom ?? common.endLevel;
                if (textStyle.enableText && point.textValue !== undefined && point.textValue !== null) {
                    point.labelStyle = {
                        ...point.labelStyle,
                        type: "text",
                        text: point.textValue,
                        xoffset: `${textStyle.xoffset || 0}px`,
                        yoffset: `${textStyle.yoffset || 0}px`,
                        color: textColor,
                        font: {
                            size: `${textStyle.fontSize || 20}px`,
                            weight: textStyle.fontWeight || "normal",
                            family: "microsoft-yahei"
                        },
                        minZoom: textStyle.labelZoomEnabled ? textStyle.textBeginLevel : common.beginLevel,
                        maxZoom: textStyle.labelZoomEnabled ? textStyle.textEndLevel : common.endLevel
                    };
                }
                if (this.isMapv26 && point.labelStyle && !this.isWithinLevels(point.labelStyle.minZoom, point.labelStyle.maxZoom)) {
                    delete point.labelStyle;
                    delete point.labelText;
                }
                return point;
            })
            .filter((point: any) => !this.isMapv26 || this.isWithinLevels(point.minZoom, point.maxZoom));

        if (typeof this.sort === "number") renderOptions.order = this.sort * 10;
        let clusterOption: any = null;
        if (clusterStyle.clusterEnabled) {
            const useCustomStyle = clusterStyle.symbolUrl && clusterStyle.useCustomStyle;
            const clusterSymbolUrl = useCustomStyle ? getPicUrl(clusterStyle.symbolUrl) : "";
            const imageSize = clusterSymbolUrl ? await this.getImageSize(clusterSymbolUrl) : { width: 0, height: 0 };
            const scale = clusterStyle.scale || 1;
            clusterOption = {
                clusterType: 0,
                distance: clusterStyle.clusterDistance,
                critical: clusterStyle.critical || 10,
                level: clusterStyle.level,
                clickShowSpiralPoint: clusterStyle.clickShowSpiralPoint === true || clusterStyle.clickShowSpiralPoint === "true",
                style: useCustomStyle
                    ? { type: "picture-marker", url: clusterSymbolUrl, width: `${imageSize.width * scale}px`, height: `${imageSize.height * scale}px` }
                    : {
                          type: "simple-marker",
                          style: "circle",
                          color: [255, 168, 0, 200],
                          size: `${25 * scale}px`,
                          outline: { color: [255, 168, 0, 200], width: 2 },
                          ...clusterStyle.style
                      },
                labelStyle: {
                    type: "text",
                    color: clusterStyle.fillColor ? getRgbaPointOne(clusterStyle.fillColor, 1) : clusterStyle.fillColor,
                    text: "",
                    xoffset: `${clusterStyle.xoffset || 0}px`,
                    yoffset: `${clusterStyle.yoffset || 0}px`,
                    font: {
                        size: `${clusterStyle.fontSize || 20}px`,
                        weight: clusterStyle.fontWeight || "normal",
                        family: "microsoft-yahei"
                    }
                }
            };
        }
        return [renderPositions, zoom, false, -1, null, renderOptions.renderCanvas ?? null, this.layerName, clickCallback, null, clusterOption, null, this.layerName, null, renderOptions];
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
        let point = { ...featureInfo[0], ...featureInfo[1], ...featureInfo[0]?.attributes };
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
        this.showMultiObjectCurrentPosition();
        /* let self = this;
        if (!this.loadLayerTree) {
            // 初次加载物理图层 需等待图层目录树初始化完成
            this?.emap?.bindEvent?.("layerTreeLoadCallback", function () {
                self.showMultiObjectCurrentPosition();
            });
        } else {
            this.showMultiObjectCurrentPosition();
        } */
    }

    async showMultiObjectCurrentPosition(): Promise<void> {
        if (this.destroyed || this.explicitlyHidden) return;
        const version = ++this.loadVersion;
        const wasInitialized = this.init;
        const common = this.common || {};
        this.keyIdFiled = common.keyIdFiled || "OBJECTID";
        this.init = false;
        this.isLoading = true;
        this.loadData = [];
        this.watchMapZoom();
        try {
            await this.queueMapOperation(() => {
                if (!this.destroyed && version === this.loadVersion) return this.emap.removeLayer(this.layerName);
            });
            if (version !== this.loadVersion) return;
            const isVectorLayer = common.selectDataSource === "vectorLayer";
            const layerID = isVectorLayer ? this.phyLayerID : this.usageID;
            if (!layerID) {
                this.$message.warn(isVectorLayer ? "GIS点图层未指定矢量图层!" : "GIS点图层未指定图层用途!");
                return;
            }
            const positions = await this.execQueryTask(layerID, isVectorLayer ? "" : this.sceneId);
            if (version !== this.loadVersion || !positions) return;
            this.loadData = positions;
            let zoom = !wasInitialized && Boolean(common.zoom);
            if (this.needInteration && (common.focusZoomEnable === "zoom" || common.isClickZoom)) zoom = false;
            await this.renderPositions(positions, zoom, version);
        } catch (error) {
            if (version === this.loadVersion) console.error("GIS点图层加载失败", error);
        } finally {
            if (version === this.loadVersion) this.isLoading = false;
        }
    }

    renderPositions(positions: any[], zoom: boolean, version: number): Promise<void> {
        const renderVersion = ++this.renderVersion;
        const isCurrent = () => !this.destroyed && !this.explicitlyHidden && version === this.loadVersion && renderVersion === this.renderVersion;
        return this.queueMapOperation(async () => {
            if (!isCurrent()) return;
            if (this.isMapv26) this.syncMapZoom();
            const clickCallback = (info: any, pixel: any, coordinate: any, clusterSize?: number) => {
                if (this.destroyed || this.explicitlyHidden || renderVersion !== this.renderVersion) return;
                if (info?.[0]?.childs || (clusterSize || 0) > 1) {
                    const mapPoint = Array.isArray(coordinate)
                        ? { x: coordinate[0], y: coordinate[1] }
                        : coordinate?.x !== undefined
                        ? coordinate
                        : this.emap.convertScreenToMap({ x: pixel?.[0] ?? info?.[1]?.clientX, y: pixel?.[1] ?? info?.[1]?.clientY });
                    this.clusterClick(mapPoint?.x, mapPoint?.y);
                    return;
                }
                this.clickCb(info);
            };
            const params = await this.getShowMultiObjectCurrentPositionParams(positions, zoom, clickCallback);
            if (!isCurrent()) return;
            await this.emap.removeLayer(this.layerName);
            if (!isCurrent()) return;
            await this.emap.showMultiObjectCurrentPosition(...params);
            if (!isCurrent()) return;
            this.init = true;
            if (this.isShow && this.needInteration) this.emitClickLayer(this.activeID);
        });
    }

    async execQueryTask(layerID: number, sceneUid = ""): Promise<any[] | null> {
        let whereStr = "";
        const where = this.developer?.code?.where;
        if (where?.length > 0) {
            whereStr = JSON.stringify(where);
        }
        const pgEnable = this.developer?.code?.pgEnable ?? false;
        const params: any = {
            phyLayerId: layerID,
            sceneUid: sceneUid,
            whereStr,
            pgEnable
        };
        if (pgEnable) {
            params.sortBy = this.developer?.code?.sortBy ?? "gid";
            const outFields = this.developer?.code?.outFields ?? [];
            if (Array.isArray(outFields) && outFields.length > 0) params.outFields = outFields;
        }
        const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, params);
        if (!Array.isArray(res?.result)) {
            console.error("查询矢量服务失败");
            return null;
        }
        return res.result.map((item: any) => {
            const point = { ...item, x: Number(item?.geometry?.x), y: Number(item?.geometry?.y) };
            if (this.textStyle?.enableText) {
                const field = this.textStyle.matchField || "";
                const fieldParts = field.split(".");
                point.textValue = this.getFieldValue(item, field) ?? fieldParts.slice(1).reduce((value: any, key: string) => value?.[key], item);
            }
            return point;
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
        this.loadVersion++;
        this.isLoading = false;
        this.explicitlyHidden = true;
        this.needInteration = false;
        this.clusterClick.cancel();
        this.queueMapOperation(() => this.emap.removeLayer(this.layerName));
        this.clearOther();
        this?.emap?.removeEventBind?.("layerTreeLoadCallback");
    }

    emitClickLayer(id: any) {
        const attributeName = this.paramInteraction?.name || this.keyIdFiled;
        let emitPoint: Array<any> = this.loadData.filter((p: any) => {
            if (p[attributeName]) return p[attributeName] == id;
            else if (p.attributes) return p.attributes[attributeName] == id;
            else if (p.properties) return p.properties[attributeName] == id;
        });
        if (emitPoint.length == 0) {
            console.warn(`未找到图层${this.name}中${attributeName}为${id}的要素!`);
            this.needInteration = false;
            return;
        }
        this.clickCb(emitPoint);
        this.needInteration = false;
    }

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        this.explicitlyHidden = false;
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.showMultiObjectCurrentPosition();
            } else {
                if (this.isMapv26) this.renderPositions(this.loadData, false, this.loadVersion);
                else this.queueMapOperation(() => this.emap.showLayer(this.layerName));
            }
        } else {
            this.checkLayerTreeLoaded();
        }
    }

    hideActiveLayer() {
        this.loadVersion++;
        this.isLoading = false;
        this.explicitlyHidden = true;
        this.needInteration = false;
        this.clusterClick.cancel();
        // 如果隐藏图层逻辑是显隐控制，那么也要取消定时器
        if (this.needReload()) {
            // 动态数据接口则删除点位图层并取消实时加载
            this.init = false;
            this.queueMapOperation(() => this.emap.removeLayer(this.layerName));
        } else {
            this.queueMapOperation(() => this.emap.hideLayer(this.layerName));
        }
        this.clearInfoWindow();
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.needInteration = false;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    // 元素聚焦
    layerFocus() {
        if (this.destroyed || (!this.isShow && !this.showLayerFocus)) return;
        this.needInteration = true;
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (!this.isShow) {
            this.isShow = true;
            this.explicitlyHidden = false;
            this.checkLayerTreeLoaded();
            return;
        }
        if (!this.init) {
            if (!this.isLoading) this.checkLayerTreeLoaded();
            return;
        }
        this.emitClickLayer(this.activeID);
    }

    // 图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.needInteration = false;
        this.layerControl(this.isShow);
    }

    // 图层请求数据
    layerRequest() {
        // 图层未初始化且未勾选“图层关闭时支持被动唤醒”时，不进行任何操作；图层未初始化且勾选“图层关闭时支持被动唤醒”时，进行图层数据获取初始化
        if (!this.activateLayerRequest && !this.isShow) {
            return;
        }
        // 初始化图层为未加载状态
        this.init = false;
        this.isShow = true;
        this.explicitlyHidden = false;
        this.needInteration = false;
        this.checkLayerTreeLoaded();
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.explicitlyHidden = false;
        this.needInteration = false;
        this.showMultiObjectCurrentPosition();
    }
    layerHide() {
        this.loadVersion++;
        this.isLoading = false;
        this.isShow = false;
        this.explicitlyHidden = true;
        this.needInteration = false;
        this.clusterClick.cancel();
        this.init = false;
        this.clearInfoWindow();
        this.queueMapOperation(() => this.emap.removeLayer(this.layerName));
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
                        // 菜单控制显示隐藏时，清空条件（重置）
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
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
        this.sceneId = this.emap.baseInfo.sceneId;
    }

    beforeDestroy() {
        this.destroyed = true;
        this.clear();
        if (!this.zoomBindTask) this.unbindMapZoom();
        else this.zoomBindTask.then(() => this.unbindMapZoom()).catch(error => console.error("GIS点图层缩放监听解绑失败", error));
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ClassifiedGraphicXZ2d.staticData = data;
ClassifiedGraphicXZ2d.staticConfig = settings;
ClassifiedGraphicXZ2d.staticInteraction = interaction;
ClassifiedGraphicXZ2d.getConfigs = getConfigs;

export default ClassifiedGraphicXZ2d;
