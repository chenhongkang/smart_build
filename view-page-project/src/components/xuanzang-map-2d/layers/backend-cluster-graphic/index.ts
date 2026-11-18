import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne } from "@/common/utils/function";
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
class BackendGraphicXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    loadData: any = []; // 加载的点位数据
    keyField: string = "OBJECTID";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

    infoWindowIds: any[] = [];
    serviceUrl: string = "";
    sceneId: string = "";
    private timestampCache = Date.now();
    private layerRevision = 0;
    private aggregateData: any[] = [];
    private mapv26Task: Promise<any> = Promise.resolve();

    enqueueMapv26Task(task: () => any) {
        // SDK 能力会异步加载；删除必须等待已开始的绘制结束。
        this.mapv26Task = this.mapv26Task.catch(() => undefined).then(task);
        this.mapv26Task.catch(error => console.error("聚类图层操作失败:", error));
        return this.mapv26Task;
    }

    removePointLayer() {
        if (this.isMapv26) return this.enqueueMapv26Task(() => this.emap.removeLayer(this.layerName));
        return this.emap.removeLayer(this.layerName);
    }
    private detailView: any = null;
    private detailViewRevision = 0;
    private detailViewChange = () => {
        this.detailViewRevision++;
    };

    releaseDetailView() {
        this.detailViewRevision++;
        this.detailView?.un("change:resolution", this.detailViewChange);
        this.detailView?.un("change:center", this.detailViewChange);
        this.detailView = null;
    }

    trackDetailView() {
        const view = this.emap.getMapInstance()?.getView();
        if (view === this.detailView) return;
        this.releaseDetailView();
        this.detailView = view;
        view?.on("change:resolution", this.detailViewChange);
        view?.on("change:center", this.detailViewChange);
    }

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    isDetailRequestCurrent(revision: number, viewRevision?: number) {
        if (revision !== this.layerRevision) return false;
        if (!this.isMapv26) return true;
        const view = this.emap.getMapInstance()?.getView();
        if (!view || view.getAnimating() || view.getInteracting()) return false;
        if (view !== this.detailView || (viewRevision !== undefined && viewRevision !== this.detailViewRevision)) return false;
        const resolutions = this.emap.getRuntimeConfig()?.view?.resolutions;
        const maxZoom = Math.min(view.getMaxZoom(), resolutions?.length ? resolutions.length - 1 : Infinity);
        const switchZoom = this.developer?.code?.switchLevel ?? -1.5;
        const threshold = switchZoom < 0 ? maxZoom + 1 + switchZoom : switchZoom;
        return view.getZoom() >= threshold;
    }

    async fillDetails(data: any[], revision: number, viewRevision?: number) {
        if (!this.isDetailRequestCurrent(revision, viewRevision)) return;
        this.loadData = data;
        if (this.isMapv26) {
            if (!data.length) {
                // 空数组回填只会追加空数据；重建图层才能释放引擎的设备缓存。
                const options = this.dealOptions();
                options.common.zoom = false;
                await this.drawMapv26(this.aggregateData, options, ++this.layerRevision, true);
                return;
            }
            await this.enqueueMapv26Task(() => {
                if (!this.isDetailRequestCurrent(revision, viewRevision)) return;
                return this.emap.showMultiObjectCurrentPositionWithData(this.layerName, { data });
            });
        } else {
            this.emap.showMultiObjectCurrentPositionWithData(data, this.layerName);
        }
    }

    async drawMapv26(data: any[], options: any, revision: number, resetDetails = false) {
        return this.enqueueMapv26Task(() => this.drawMapv26Now(data, options, revision, resetDetails));
    }

    async drawMapv26Now(data: any[], options: any, revision: number, resetDetails = false) {
        if (revision !== this.layerRevision) return;
        this.trackDetailView();
        const { common, textStyle, clusterStyle } = options;
        this.aggregateData = data;
        let initializing = resetDetails;
        const handle = await this.emap.showClusterPoints(this.layerName, {
            data: data.map(point => ({ ...point, __wukongAggregate: true })),
            clear: true,
            zoom: common.zoom,
            dataSource: "aggregate",
            switchZoom: this.developer?.code?.switchLevel ?? -1.5,
            clusterDistance: clusterStyle.clusterDistance,
            clusterCountField: "countValue",
            clusterIcon: {
                iconUrl: clusterStyle.useCustomStyle ? clusterStyle.symbolUrl : undefined,
                scale: clusterStyle.scale,
                radius: 12.5 * (clusterStyle.scale ?? 1),
                fillColor: "rgba(255,168,0,0.78)",
                ringColor: "rgba(255,168,0,0.78)",
                ringWidth: 2
            },
            clusterTextStyle: {
                fill: { color: clusterStyle.fillColor },
                fontSize: Number(clusterStyle.fontSize),
                fontWeight: clusterStyle.fontWeight,
                offsetX: clusterStyle.xoffset,
                offsetY: clusterStyle.yoffset
            },
            pointStyle: { iconUrl: textStyle.symbolUrl || undefined, scale: textStyle.scale },
            pointLabelStyle: textStyle.enableText
                ? { fill: { color: textStyle.fillColor }, fontSize: Number(textStyle.fontSize), fontWeight: textStyle.fontWeight, offsetX: textStyle.xoffset, offsetY: textStyle.yoffset }
                : null,
            onZoom: async (event: any) => {
                // 清缓存时跳过首次查询，后续视图变化仍可正常取数。
                if (initializing || revision !== this.layerRevision) return;
                const geohashes = event.regionIds.map((id: string) => "'" + id.replace(/'/g, "''") + "'").join(",");
                await this.queryGeohashes(geohashes, revision);
            },
            onClick: (event: any) => {
                if (revision !== this.layerRevision) return;
                const point = Array.isArray(event.data) ? event.data[0] : event.data;
                if (event.clusterSize > 1 || (point?.__wukongAggregate && Number(point.countValue) > 1)) {
                    this.clusterClick(event.coordinate[0], event.coordinate[1]);
                    return;
                }
                if (point) this.clickCb([{ ...point, x: event.coordinate[0], y: event.coordinate[1] }]);
            }
        });
        initializing = false;
        if (revision !== this.layerRevision) return;
        const layer = handle.getNativeLayer();
        if (common.beginLevel != null) layer.setMinZoom(Number(common.beginLevel));
        if (common.endLevel != null) layer.setMaxZoom(Number(common.endLevel));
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
        const { keyField } = this.developer?.code;
        if (keyField) {
            this.keyField = keyField;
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
            option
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
        this.showMultiObjectCurrentPosition();
    }

    async showMultiObjectCurrentPosition(): Promise<void> {
        const revision = ++this.layerRevision;
        this.releaseDetailView();
        this.removePointLayer();
        await this.queryCluster(revision);
    }

    parseDataByPath(response: any, path: string) {
        if (!path) return response?.result;
        const paths = path.split(".");
        return paths.reduce((acc, cur) => acc?.[cur], response);
    }

    async queryCluster(revision = this.layerRevision) {
        const { url = "", dataPath = "result" } = this.developer?.code?.cluster || {};
        if (!url) {
            console.error("聚类服务URL未配置");
            return [];
        }

        try {
            let res: any = await this.service.get(url);

            if (revision !== this.layerRevision) return [];
            if (!res || res.hasError) {
                console.error(`聚类服务请求失败: ${res?.status || "无状态码"}`);
                return [];
            }

            const rawData = this.parseDataByPath(res, dataPath);
            if (!Array.isArray(rawData)) {
                console.error("数据解析失败，请检查dataPath配置", rawData);
                return [];
            }

            this.loadData = rawData.map((item: { geometry?: { x: number; y: number }; x?: number; y?: number; geohash?: string }) => ({
                ...item,
                x: item.x ?? item.geometry?.x,
                y: item.y ?? item.geometry?.y,
                objectID: item.geohash
            }));

            const self = this;
            let newOpt: any = this.dealOptions();
            newOpt.usageID = null;
            newOpt.phyLayerID = null;
            newOpt.option = {
                layerMinZoom: this.common?.beginLevel,
                layerMaxZoom: this.common?.endLevel,
                isFirstCall: true,
                switchLevel: this.developer?.code?.switchLevel ?? -1.5, //由于mapv22中缩放时级别值并不一定是整数值，故建议设置级别时，若整数级别值不能满足要求，可带上小数，如-1.5代表最后一级别，-2.5代表倒数第二级别
                dataSourceType: 1,
                zoomCallBack: (data: any) => {
                    self.queryGeohashes(data?.args?.geohashes, revision);
                }
            };

            if (this.isMapv26) {
                await this.drawMapv26(this.loadData, newOpt, revision);
            } else {
                await this.emap.drawPoints(this.layerName, this.loadData, newOpt);
            }
            if (revision !== this.layerRevision) return [];
            this.init = true;
            if (this.needInteration) this.emitClickLayer(this.activeID);
            return this.loadData;
        } catch (error) {
            console.error("聚类服务请求异常:", error);
            return [];
        }
    }

    async queryGeohashes(geohashes: string, revision = this.layerRevision) {
        if (revision !== this.layerRevision) return [];
        if (this.isMapv26) this.trackDetailView();
        const viewRevision = this.detailViewRevision;
        if (!this.isDetailRequestCurrent(revision, viewRevision)) return [];
        const { url, header, param, dataPath = "result" } = this.developer?.code?.geohash || {};
        if (!geohashes) {
            await this.fillDetails([], revision, viewRevision);
            return [];
        }
        if (!url) {
            console.error("geohash service URL is not configured");
            return [];
        }
        try {
            const requestParam = { ...cloneDeep(param || {}), geohashes };
            const res: any = await this.service.post(url, requestParam, {
                headers: header || { "Content-Type": "application/json" }
            });
            if (!this.isDetailRequestCurrent(revision, viewRevision)) return [];
            const rawData = this.parseDataByPath(res, dataPath);
            if (!res || res.hasError || !Array.isArray(rawData)) {
                console.error("Invalid geohash service response", res);
                await this.fillDetails([], revision, viewRevision);
                return [];
            }
            this.timestampCache = Date.now();
            const data = rawData.map((item: any, index: number) => ({
                ...item,
                x: item.x ?? item.geometry?.x,
                y: item.y ?? item.geometry?.y,
                status: item.status || [0, 1],
                labelText: this.textStyle?.enableText ? item.textValue : undefined,
                objectID: item.objectID ?? item[this.keyField] ?? item.id ?? this.timestampCache + "_" + index
            }));
            await this.fillDetails(data, revision, viewRevision);
            return data;
        } catch (error) {
            console.error("geohash service request failed", error);
            return [];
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
        this.layerRevision++;
        this.releaseDetailView();
        this.clusterClick.cancel();
        this.clearInfoWindow();
        this.removePointLayer();
        this.clearOther();
        this?.emap?.removeEventBind?.("layerTreeLoadCallback");
    }

    emitClickLayer(id: any) {
        const attributeName = this.paramInteraction?.name || this.keyField;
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

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.showMultiObjectCurrentPosition();
            } else {
                if (this.isMapv26) {
                    this.showMultiObjectCurrentPosition();
                } else {
                    this.emap.showLayer(this.layerName);
                }
            }
        } else {
            this.checkLayerTreeLoaded();
        }
    }

    hideActiveLayer() {
        if (this.isMapv26 || this.needReload()) this.layerRevision++;
        this.releaseDetailView();
        this.clusterClick.cancel();
        // 如果隐藏图层逻辑是显隐控制，那么也要取消定时器
        if (this.needReload()) {
            // 动态数据接口则删除点位图层并取消实时加载
            this.removePointLayer();
        } else {
            if (this.isMapv26) {
                this.init = false;
                this.removePointLayer();
            } else {
                this.emap.hideLayer(this.layerName);
            }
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
        this.needInteration = true;
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (this.showLayerFocus && !this.isShow && this.activeID) {
            this.isShow = true;
            this.checkLayerTreeLoaded();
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
        this.layerRevision++;
        this.releaseDetailView();
        this.clusterClick.cancel();
        this.isShow = false;
        this.init = false;
        this.clearInfoWindow();
        this.removePointLayer();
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
        this.infoWindowIds.forEach((id: any) => (this.isMapv26 ? this.emap.hideInfoWindow(id) : this.emap.hideInfoWindowEx(id)));
    }

    created() {
        this.onEventBus();
        this.serviceUrl = this.emap.baseInfo.serverURL;
        this.sceneId = this.emap.baseInfo.sceneId;
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

BackendGraphicXZ2d.staticData = data;
BackendGraphicXZ2d.staticConfig = settings;
BackendGraphicXZ2d.staticInteraction = interaction;
BackendGraphicXZ2d.getConfigs = getConfigs;

export default BackendGraphicXZ2d;
