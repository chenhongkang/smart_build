// @ts-nocheck
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, isEmpty, isEqual, find, isNil } from "lodash-es";
import { ToolConfigValue } from "@/components/wukong/map/layer-tool-config";
import { getToolsStyle, loadMapV26Assets, normalizeXuanzangServerUrl } from "./utils/map";
import { copyToClipboard, getAppScale, getPicUrl } from "@/common/utils/function";
import EGovaMap from "egovamap";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import infoWindows from "../../map-3d/info-windows";
import "./index.scss";

const ENGINE_URL_NAME = `ENGINE_URL`;
const CONTEXT_PATH = `CONTEXT_PATH`;

const patrsInfoWindowLayer: any = {
    interactionEnable: true,
    event: "click",
    action: "infoWindow",
    componentDownstream: [],
    converterContent: `function converter(data) {
            return data;
        }`,
    infoWindowStyle: null,
    upstreamType: "LAYER",
    downstreamType: "INFOWINDOW",
    name: "parts-info-window",
    mappingEnabled: true,
    converter: `function converter(data) {
            return data;
        }`,
    enabled: true,
    // offsetY: -340,
    id: "parts-info-window-uu-xuanzang-id",
    layerIsEnable: true
};

export interface Center {
    x: number;
    y: number;
    zoom: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};
const RIGHT_CLICK_IGNORE_DELAY = 120;

@WithRender
@Component(componentOpts)
class XuanZangMap2d extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) base!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() id!: string;
    @Prop() projectMap!: any;
    @Prop() layers!: Array<any>;
    @Prop() pageLayerRequest!: boolean;
    @Prop() menus!: Array<any>;
    emap: any = undefined;
    mapLoad: boolean = false;
    maskShow: boolean = true;
    layerLoading: boolean = false; // 图层加载状态
    layerLoadCount = 0;
    loadTimer: any = null;
    forceHideLoadTimer: any = null;
    mapStyle = {};
    loadLayerTree: boolean = false; // 图层目录树是否初始化完成
    loadImge: any = null;
    loadImgeStyle: any = {};
    loadBgStyle: any = {};
    lastRightClickInfo: { time: number; x?: any; y?: any } = { time: 0 };
    initTaskId = 0;
    private eventRevision = 0;
    private registeredMap: any = undefined;
    private eventBindings: Array<{ name: string; callback: (...args: any[]) => void }> = [];
    private clickTimers: number[] = [];

    passiveTriggerData = {};
    defalutLoadingImg = require("./assets/loading.png");

    xzSysConfig: any = {};
    xzFrontUrl: string = "";
    resourcePack: any;

    get pageId() {
        return this.$route.query.id;
    }

    get mapContainer(): any {
        return this.$refs.mapEl;
    }

    get baseInfo() {
        return getConfigs(this.config).base;
    }

    get center(): Center {
        return getConfigs(this.config).center;
    }

    get layerControl() {
        return getConfigs(this.config).layerControl?.controler;
    }

    get layerTools() {
        return this.config?.configuration?.layerTools?.filter((item: ToolConfigValue) => item.isChecked);
    }

    get otherConfig() {
        return getConfigs(this.config).otherConfig || {};
    }

    get maskStyle() {
        return { "background-color": this.otherConfig?.maskColor || "#00000000" };
    }

    get delayTime() {
        return this.otherConfig?.delayTime || 10;
    }

    get interactionValues() {
        return this.interaction?.value;
    }

    get showLayers() {
        if (this.$route.name === "view") {
            return this.layers;
        }
        return filter(this.layers, item => item.beBound);
    }

    getLayerEnable(id: string) {
        return find(this.layers, item => item.id === id)?.enable;
    }

    get infoWindowLayers() {
        let list: any[] = [];
        list = list.concat(
            filter(this.interactionValues, item => {
                if (item.interactionEnable && item.downstreamType === "INFOWINDOW") {
                    item.layerIsEnable = this.getLayerEnable(item.upstream);
                    return true;
                }
                return false;
            })
        );
        const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "PartsXZ2d" || item?.style?.base?.moduleName == "PartsNoPanelXZ2d").length > 0;
        if (partsLayerLength && !list.includes(patrsInfoWindowLayer)) {
            list.push(patrsInfoWindowLayer);
        }
        return list;
    }

    get toolsStyle() {
        const style = getToolsStyle(this.projectMap || this.layerControl);
        const toNum = (str: string) => +str.replace("px", "");
        const halfNum = (num: number) => num / 2;
        const compose = (str: string) => halfNum(toNum(str));
        const sub = (str1: string, str2: string) => toNum(str1) - compose(str2);
        return {
            ...style,
            tool: {
                ...style.tool,
                top: sub(style.tool.top, style.tool.height) + "px",
                left: sub(style.tool.left, style.tool.width) + "px"
            }
        };
    }

    get layerMenu() {
        return {
            name: this.projectMap?.menu?.componentName || this.layerControl?.menu?.componentName,
            subMenuTriggerMode: this.projectMap?.menu?.subMenuTriggerMode || this.layerControl?.menu?.subMenuTriggerMode
        };
    }

    get layerTool() {
        return {
            name: this.projectMap?.tool?.componentName || this.layerControl?.tool?.componentName
        };
    }

    get searchTool() {
        return {
            name: this.projectMap?.menu?.search
        };
    }

    setMapStyle() {
        setTimeout(() => {
            const { scaleX, scaleY } = getAppScale();
            let scale = 1 / scaleX;
            let size = `${scaleX * 100}%`;
            let transform = `scale(${scale})`;
            let height = size;
            if (scaleY) {
                transform = `scale(${scale}, ${1 / scaleY})`;
                height = `${scaleY * 100}%`;
            }
            console.log((<any>window).screenScale, (<any>window).screenScaleY);
            this.mapStyle = { transform, width: size, height, "transform-origin": "left top" };
        }, 40);
    }

    getEmitInteraction(data: any) {
        let value: any[] = [];
        if (!data || isEmpty(data)) return value;
        value = value.concat(filter(this.interactionValues, item => item.upstreamType === "LAYER" && item.upstream === data.id));
        return { value };
    }

    getOnInteraction(data: any) {
        let list: any[] = [];
        if (!data || isEmpty(data)) return list;
        list = list.concat(filter(this.onInteraction, item => item.downstreamType === "LAYER" && item.downstream === data.id));
        return list;
    }

    get upstreamInfoWindow() {
        return filter(this.interactionValues, item => item.upstreamType === "INFOWINDOW" && !isNil(item.upstreamExtra));
    }

    getInfoEmitInteraction(data: any) {
        let value: any[] = [];
        if (!data || isEmpty(data)) return value;
        value = value.concat(filter(this.upstreamInfoWindow, item => item.upstream === data.upstream));
        return { value };
    }

    get menusEmitInteraction() {
        let value: any[] = filter(this.interactionValues, item => item.upstreamType === "LAYER_MENU");
        return { value };
    }

    clearMap() {
        this.emap.hideInfoWindowEx();
        this.emap.clearAllGraphics();
    }

    @Watch("$route.query.id", { immediate: true })
    onRouteId() {
        if (this.emap) {
            this.clearMap();
        }
    }

    @Watch("id")
    onChangeId() {
        if (this.emap) {
            setTimeout(this.emitHookEmap, 100);
        }
    }

    @Watch("baseInfo", { deep: true })
    onBase(nv: any, ov: any) {
        if (this.emap) {
            //比较地图服务地址 服务类型和配置名称的变化
            let isSame = isEqual(nv.configJson, ov.configJson);
            if (!isSame) {
                this.init();
            }
        } else {
            this.init();
        }
    }

    @Watch("center", { immediate: true, deep: true })
    onCenter(nv: any, ov: any) {
        if (isEqual(nv, ov)) return;
        if (this.emap) this.centerAndZoom();
    }

    centerAndZoom() {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        const center = {
            x: center2d?.[0],
            y: center2d?.[1],
            zoom: center2d?.[2]
        };
        let position = [this.center?.x || center.x, this.center?.y || center.y, this.center?.zoom || center.zoom];
        this.emap.centerAndZoom(...position);
    }

    // 二三维回到中心点统一函数名称：用于地图工具栏
    backMapCenter() {
        this.centerAndZoom();
    }
    // 隐藏图层菜单图层
    hideLayerFromLayerMenus() {
        let layerMenuBase: any = this.$children.find(child => {
            return child?.$el?.classList?.value?.includes("layer-menu-base");
        })?.$children[0];
        // SHOWANDHIDDEN
        layerMenuBase?._props?.menus
            ?.filter((item: any) => {
                return item?.menuType === "SHOWANDHIDDEN";
            })
            .forEach((menu: any) => {
                if (layerMenuBase.relationMenuId.includes(menu.id)) {
                    layerMenuBase.onMenuClick(menu);
                }
            });

        // MULTIPLESELECTION
        layerMenuBase.$children
            .filter((child: any) => {
                return child?.$el?.classList?.value?.includes("ayer-menu-multiple-selection");
            })
            .forEach((item: any) => {
                item.onCheckedListChange([], item.checkedList);
            });
    }

    async mapLoaded() {
        this.mapLoad = true;
        this.$emit("ready");
        setTimeout(() => {
            this.maskShow = false;
        }, this.delayTime);
        this.centerAndZoom();
        this.registerEvent();
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    init() {
        const initTaskId = ++this.initTaskId;
        if (this.getMapEngineVersion() === "mapv26") {
            this.initMapv26(initTaskId);
            return;
        }
        this.initMapv22(initTaskId);
    }

    getMapEngineVersion() {
        return this.baseInfo?.mapEngineVersion || "mapv22";
    }

    getMapEngineUrl() {
        return (this.baseInfo?.mapEngineUrl || "/xuanzang/mapV26").replace(/\/+$/, "");
    }

    buildBaseMapConfig(serverURL: string, config: any, mapEngineVersion = this.getMapEngineVersion()) {
        let configJson: any = JSON.parse(JSON.stringify(this.baseInfo?.configJson));
        if (!configJson?.context || !configJson?.mapconfig) return null;
        configJson.context.gisServerType = "emapview"; //新版PCGIS
        configJson.context.gisServerURL = this.xzFrontUrl;
        configJson.context.mapEngineVersion = mapEngineVersion;
        this.resourcePack.xzFrontUrl = this.xzFrontUrl;
        configJson.mapconfig.gisConfig = (<Array<any>>config).length > 0 ? config : null;
        configJson.context.options = {
            proxyURL: this.cleanUrl(`${serverURL}/free/gis/proxyv2`),
            tileCahceUrl: this.cleanUrl(`${serverURL}/free/gis/map/getcachetile`),
            excludeBackend: true,
            Sm4UtilsURL: this.cleanUrl(`${serverURL}/free/gis/base/cryptogram/info`),
            proxyVersion: "v2"
        };
        return configJson;
    }

    setRuntimeBaseInfo(serverURL: string, mapEngineVersion = this.getMapEngineVersion()) {
        if (!this.emap) return;
        this.emap.baseInfo = {
            ...this.baseInfo,
            serverURL,
            frontUrl: this.xzFrontUrl,
            mapEngineVersion,
            mapEngineUrl: mapEngineVersion === "mapv26" ? this.getMapEngineUrl() : this.baseInfo?.mapEngineUrl
        };
    }

    releaseMapInstance(mapEngineVersion = this.emap?.baseInfo?.mapEngineVersion || this.getMapEngineVersion()) {
        this.unregisterEvent();
        if (!this.emap) return;
        if (mapEngineVersion === "mapv26") {
            this.emap.destroyMap?.();
        } else {
            EGovaMap.releaseInstance(this.mapContainer);
        }
        this.emap = undefined;
    }

    prepareInit(serverURL: string, sceneId: string, mapEngineUrl?: string) {
        if (!serverURL || !sceneId) {
            console.error("地图服务地址或场景ID不能为空！");
            return false;
        }
        if (mapEngineUrl !== undefined && !mapEngineUrl) {
            console.error("mapv26地图引擎地址不能为空！");
            return false;
        }
        this.releaseMapInstance();
        this.mapContainer.innerHTML = "";
        return true;
    }

    initMapv22(initTaskId = this.initTaskId) {
        const { sceneId } = this.baseInfo;
        const serverURL = normalizeXuanzangServerUrl(this.baseInfo.serverURL);
        if (!this.prepareInit(serverURL, sceneId)) return;
        Promise.all([this.getXZSysconfig(serverURL), this.getXZMapConfig(serverURL, sceneId)])
            .then(([url, config]) => {
                if (initTaskId !== this.initTaskId) return;
                this.mapLoad = false;
                this.maskShow = true;
                const configJson = this.buildBaseMapConfig(serverURL, config, "mapv22");
                if (!configJson?.context?.gisServerURL) return;
                this.emap = EGovaMap.getInstance(this.mapContainer, this.mapLoaded, configJson.mapconfig, "map", null, configJson.context); //加载地图
                this.setRuntimeBaseInfo(serverURL, "mapv22");
            })
            .catch(err => {
                if (initTaskId === this.initTaskId) this.$emit("load-error", err);
                console.error("获取玄藏系统配置失败", err);
            });
    }

    initMapv26(initTaskId = this.initTaskId) {
        const { sceneId } = this.baseInfo;
        const serverURL = normalizeXuanzangServerUrl(this.baseInfo.serverURL);
        const mapEngineUrl = this.getMapEngineUrl();
        if (!this.prepareInit(serverURL, sceneId, mapEngineUrl)) return;
        Promise.all([this.getXZSysconfig(serverURL), this.getXZMapConfig(serverURL, sceneId)])
            .then(async ([url, config]) => {
                if (initTaskId !== this.initTaskId) return;
                this.mapLoad = false;
                this.maskShow = true;
                const configJson = this.buildBaseMapConfig(serverURL, config, "mapv26");
                if (!configJson?.context?.gisServerURL) return;
                const OlMapCtor = await loadMapV26Assets<any>(mapEngineUrl);
                if (initTaskId !== this.initTaskId) return;
                this.emap = new OlMapCtor({
                    target: this.mapContainer,
                    mapConfig: configJson.mapconfig,
                    context: configJson.context,
                    mapLoad: this.mapLoaded
                });
                this.setRuntimeBaseInfo(serverURL, "mapv26");
            })
            .catch(err => {
                console.error("初始化mapv26二维地图失败", err);
            });
    }

    cleanUrl(url: string) {
        return url.replace(/([^:]|^)\/{2,}/g, "$1/");
    }

    // 获取玄藏的系统配置
    getXZSysconfig(serverURL: string) {
        return new Promise((resolve, reject) => {
            this.service
                .get(`${serverURL}/free/gis/sysconfig/getsysconfiglist`)
                .then((res: any) => {
                    if (res?.hasError) {
                        console.error(res.message);
                    }
                    res.result?.forEach((item: { name: string; value: string }) => {
                        this.xzSysConfig[item.name] = item.value;
                    });
                    let configFrontUrl = this.xzSysConfig?.[ENGINE_URL_NAME];
                    if (/^https?:\/\//i.test(configFrontUrl)) {
                        this.xzFrontUrl = configFrontUrl;
                    } else {
                        const contextPath = this.xzSysConfig?.[CONTEXT_PATH] ?? "xuanzang-api";
                        this.xzFrontUrl = this.cleanUrl(serverURL.replace(contextPath, configFrontUrl));
                    }
                    resolve(this.xzFrontUrl);
                })
                .catch(err => {
                    console.error("获取玄藏系统配置失败", err);
                    reject(err);
                });
        });
    }

    // 获取系统配置
    getXZMapConfig(serverURL: string, sceneId: string) {
        return this.service.get(`${serverURL}/unity/gis/resource-manager/getpackagesysconfigbysceneuid?sceneUid=${encodeURIComponent(sceneId)}`).then((res: any) => {
                const packMapConfig = res?.result;
                if (!packMapConfig?.resourcePack) throw new Error("未取得场景资源包，请检查场景 ID 和访问权限。");
                if (packMapConfig?.resourcePack) {
                    packMapConfig.resourcePack.serverURL = serverURL;
                    window.resourcePackXZ = packMapConfig.resourcePack;
                    this.resourcePack = packMapConfig.resourcePack;
                }
                for (const i in packMapConfig) {
                    if (i !== "tileConfig") continue;
                    if (!serverURL.startsWith("http") && !serverURL.startsWith("https")) serverURL = `${window.location.origin}${serverURL}`;
                    const item = packMapConfig[i as keyof typeof packMapConfig];
                    item.forEach((configItem: { serviceUrl: string }) => {
                        const serviceUrl = configItem.serviceUrl;
                        if (!serviceUrl.startsWith("http") && !serviceUrl.startsWith("https")) {
                            configItem.serviceUrl = `${serverURL}${configItem.serviceUrl}`;
                        }
                    });
                }
                return [{ ...packMapConfig }];
        });
    }

    registerEvent() {
        this.unregisterEvent();
        const map = this.emap;
        if (!map) return;
        this.registeredMap = map;
        const revision = this.eventRevision;
        const callbacks = [
            { name: "mapRightClickCallback", callback: (evt: object) => this.onRightClick(evt, map) },
            { name: "mapClickCallback", callback: (evt: object) => this.onClick(evt, map) },
            { name: "layerTreeLoadCallback", callback: () => (this.loadLayerTree = true) }
        ];
        this.eventBindings = callbacks.map(({ name, callback }) => {
            const handler = (...args: any[]) => {
                if (revision !== this.eventRevision || this.emap !== map || this._isBeingDestroyed || this._isDestroyed) return;
                callback(...args);
            };
            map.bindEvent(name, handler);
            return { name, callback: handler };
        });
    }

    unregisterEvent() {
        this.eventRevision++;
        this.clickTimers.forEach(timer => window.clearTimeout(timer));
        this.clickTimers = [];
        this.lastRightClickInfo = { time: 0 };
        const map = this.registeredMap;
        this.eventBindings.forEach(({ name, callback }) => {
            if (typeof map?.removeEventBind !== "function") return;
            try {
                Promise.resolve(map.removeEventBind(name, callback)).catch(error => console.error("解绑地图事件失败", error));
            } catch (error) {
                console.error("解绑地图事件失败", error);
            }
        });
        this.eventBindings = [];
        this.registeredMap = undefined;
    }

    onRightClick(evt: object, map: any = this.emap) {
        if (!map || this.emap !== map || this._isBeingDestroyed || this._isDestroyed) return;
        this.markRightClick(evt);
        this.$bus.$emit("SearchAroundMenu", evt, map);
    }

    onClick(evt: any, map: any = this.emap) {
        if (!map || this.emap !== map || this._isBeingDestroyed || this._isDestroyed || !this.isLeftClickEvent(evt)) return;
        const revision = this.eventRevision;
        const timer = window.setTimeout(() => {
            this.clickTimers = this.clickTimers.filter(item => item !== timer);
            if (revision !== this.eventRevision || this.emap !== map || this._isBeingDestroyed || this._isDestroyed) return;
            if (this.isRecentRightClick(evt)) return;
            this.$bus.$emit("SearchAroundClick", evt, map);
        }, RIGHT_CLICK_IGNORE_DELAY);
        this.clickTimers.push(timer);
    }

    getMapEventArgs(evt: any) {
        return evt?.args?.[0] || {};
    }

    getNativeEvent(evt: any) {
        const eventArgs = this.getMapEventArgs(evt);
        return (
            eventArgs?.event ||
            eventArgs?.nativeEvent ||
            eventArgs?.originalEvent ||
            eventArgs?.domEvent ||
            eventArgs?.srcEvent ||
            eventArgs?.pointerEvent ||
            eventArgs?.mouseEvent ||
            evt?.event ||
            evt?.nativeEvent ||
            evt ||
            {}
        );
    }

    getMapPoint(evt: any) {
        return this.getMapEventArgs(evt)?.mapPoint || {};
    }

    markRightClick(evt: any) {
        const mapPoint = this.getMapPoint(evt);
        this.lastRightClickInfo = {
            time: Date.now(),
            x: mapPoint.x,
            y: mapPoint.y
        };
    }

    isLeftClickEvent(evt: any) {
        const eventArgs = this.getMapEventArgs(evt);
        const nativeEvent = this.getNativeEvent(evt);
        const type = `${nativeEvent?.type || eventArgs?.type || ""}`.toLowerCase();
        if (type === "contextmenu" || type.includes("right")) return false;
        const button = nativeEvent?.button ?? eventArgs?.button;
        if (button !== undefined && button !== null) return Number(button) === 0;
        const which = nativeEvent?.which ?? eventArgs?.which;
        if (which !== undefined && which !== null) return Number(which) === 1;
        return true;
    }

    isRecentRightClick(evt: any) {
        if (Date.now() - this.lastRightClickInfo.time > RIGHT_CLICK_IGNORE_DELAY) return false;
        const mapPoint = this.getMapPoint(evt);
        if (mapPoint.x === undefined || mapPoint.y === undefined) return true;
        return mapPoint.x === this.lastRightClickInfo.x && mapPoint.y === this.lastRightClickInfo.y;
    }

    getCameraInfo(): Center {
        let info: any = this.emap.getCenterPointAndLevel()?.[0].split(",");
        return {
            x: info[0],
            y: info[1],
            zoom: info[2]
        };
    }

    getCenter() {
        try {
            const content = JSON.stringify(this.getCameraInfo());
            console.log(content);

            copyToClipboard(content)
                .then(() => {
                    this.$message.success(`复制当前中心点到剪贴板成功！`);
                })
                .catch(err => {
                    this.$message.error(`复制当前中心点到剪贴板失败！`);
                    console.error(err);
                });
        } catch (error) {
            console.error(error);
        }
    }

    onLayerStateChange(data: any) {
        setTimeout(() => {
            this.passiveTriggerData = { ...data };
        }, 0);
    }

    onQueryStateChage(visible: boolean) {
        if (visible) {
            this.layerLoadCount++;
            this.clearForceTimer();
            this.forceHideLoadTimer = setTimeout(() => {
                this.clearForceTimer();
                this.layerLoading = false;
                this.layerLoadCount = 0;
            }, 6000); // 最后一次请求6秒后若还没取消，自动隐藏加载状态
        } else {
            if (this.layerLoadCount <= 0) {
                return;
            }
            this.layerLoadCount--;
        }

        if (this.layerLoadCount > 0) {
            if (this.loadTimer) {
                clearTimeout(this.loadTimer);
                this.loadTimer = null;
            }
            this.layerLoading = true;
        } else {
            this.clearForceTimer();
            this.loadTimer = setTimeout(() => {
                this.layerLoading = false;
            }, 300);
        }
    }

    clearForceTimer() {
        if (this.forceHideLoadTimer) {
            clearTimeout(this.forceHideLoadTimer);
            this.forceHideLoadTimer = null;
        }
    }
    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
    }

    initLoadImag() {
        const { imageSource, onlineUrl, imageUrl, imageSize, layerMaskColor } = this.otherConfig;
        if (imageSource === "onlineUrl" && onlineUrl) {
            this.loadImge = getPicUrl(onlineUrl);
        }
        if (imageSource === "upload" && imageUrl) {
            this.loadImge = getPicUrl(imageUrl);
        }
        if (imageSize) {
            this.loadImgeStyle = { transform: `scale(${imageSize / 100})` };
        }
        if (layerMaskColor) {
            this.loadBgStyle = { "background-color": layerMaskColor };
        }
    }

    mounted() {
        this.setMapStyle();
        this.initLoadImag();
        // document.addEventListener("fullscreenchange", this.setMapStyle);
        window.addEventListener("resize", this.setMapStyle);
        if (!this.emap) this.init();
        (<any>window).getCenter = this.getCenter;
    }

    beforeDestroy() {
        this.initTaskId++;
        this.unregisterEvent();
        window.removeEventListener("resize", this.setMapStyle);
        // document.removeEventListener("fullscreenchange", this.setMapStyle);
        if (this.emap) {
            this.releaseMapInstance();
        }
    }

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

XuanZangMap2d.staticConfig = settings;
XuanZangMap2d.getConfigs = getConfigs;
XuanZangMap2d.layers = layers;
XuanZangMap2d.infoWindows = infoWindows;

export default XuanZangMap2d;
