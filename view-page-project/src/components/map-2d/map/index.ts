import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, isEmpty, isEqual, find, isNil, forEach } from "lodash-es";
import { getToolsStyle } from "./utils/map";
import { copyToClipboard, getAppScale, getPicUrl, getTokenInfo } from "@/common/utils/function";
import EGovaMap from "egovamap";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import infoWindows from "../../map-3d/info-windows";
import MapZoomControl from "@/components/wukong/map-zoom-control";
import { normalizeZoomControlConfig } from "@/components/wukong/map-zoom-control/utils";
import { applyNativeMapControlExclusion } from "@/components/wukong/map-zoom-control/native-control";
import "./index.scss";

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
    id: "parts-info-window-uu-id",
    layerIsEnable: true
};

export interface Center {
    x: number;
    y: number;
    zoom: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { MapZoomControl }
};
const RIGHT_CLICK_IGNORE_DELAY = 120;

@WithRender
@Component(componentOpts)
class Map2d extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) base!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() id!: string;
    @Prop() projectMap!: any;
    @Prop() layers!: Array<any>;
    @Prop() pageLayerRequest!: boolean;
    @Prop() menus!: Array<any>;
    @Prop({ default: () => [] }) displayLayer!: Array<string>;
    emap: any = undefined;
    mapLoad: boolean = false;
    layerLoading: boolean = false; // 图层加载状态
    layerLoadCount = 0;
    loadTimer: any = null;
    forceHideLoadTimer: any = null;
    mapStyle = {};
    loadLayerTree: boolean = false; // 图层目录树是否初始化完成
    loadImge: any = null;
    loadImgeStyle: any = {};
    loadBgStyle: any = {};
    emapConfigKey = "";
    layerEmitInteractionMap: { [key: string]: any } = {};
    layerOnInteractionMap: { [key: string]: any[] } = {};
    emptyEmitInteraction = { value: [] };
    emptyOnInteraction: any[] = [];
    lastRightClickInfo: { time: number; x?: any; y?: any } = { time: 0 };

    passiveTriggerData = {};
    defalutLoadingImg = require("./assets/loading.png");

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
        return this.config?.configuration?.layerTools?.filter((item: any) => item.isChecked);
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
        return filter(this.layers, item => item.beBound && this.displayLayer.includes(item.id));
    }

    @Watch("layers", { immediate: true })
    onLayersChange(nv: any[] = []) {
        this.updateLayerInteractionMap();
        if (nv.length > 0 && this.mapLoad) {
            this.emitEmap();
        }
    }

    @Watch("interactionValues")
    @Watch("onInteraction")
    onInteractionChange() {
        this.updateLayerInteractionMap();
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
        const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "Parts2d" || item?.style?.base?.moduleName == "PartsNoPanel2d").length > 0;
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

    get zoomControlConfig() {
        return normalizeZoomControlConfig(this.projectMap?.zoomControl || {});
    }

    get showZoomControl() {
        return this.mapLoad && this.emap && this.zoomControlConfig.visible;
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

    updateLayerInteractionMap() {
        const emitMap: { [key: string]: any } = {};
        const onMap: { [key: string]: any[] } = {};
        forEach(this.layers, layer => {
            if (!layer?.id) return;
            emitMap[layer.id] = { value: filter(this.interactionValues, item => item.upstreamType === "LAYER" && item.upstream === layer.id) };
            onMap[layer.id] = filter(this.onInteraction, item => item.downstreamType === "LAYER" && item.downstream === layer.id);
        });
        this.layerEmitInteractionMap = emitMap;
        this.layerOnInteractionMap = onMap;
    }

    getEmitInteraction(data: any) {
        if (!data || isEmpty(data)) return this.emptyEmitInteraction;
        return this.layerEmitInteractionMap[data.id] || this.emptyEmitInteraction;
    }

    getOnInteraction(data: any) {
        if (!data || isEmpty(data)) return this.emptyOnInteraction;
        return this.layerOnInteractionMap[data.id] || this.emptyOnInteraction;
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
        if (this.mapLoad) return;
        this.mapLoad = true;
        this.centerAndZoom();
        this.registerEvent();
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    async init() {
        let configJson: any = JSON.parse(JSON.stringify(this.baseInfo?.configJson));
        if (!configJson.context || !configJson.mapconfig) return;
        configJson.context.gisServerType = "emapview"; //新版PCGIS
        configJson.context.options = getTokenInfo();
        if (!configJson.context.gisServerURL) return;
        const emapConfigKey = JSON.stringify(configJson);
        if (this.emap && this.mapLoad && this.emapConfigKey === emapConfigKey) return;
        this.emapConfigKey = emapConfigKey;
        this.mapLoad = false;
        this.emap && EGovaMap.releaseInstance(this.mapContainer); //重加载地图时所需
        this.mapContainer.innerHTML = "";
        applyNativeMapControlExclusion(configJson, "map", this.zoomControlConfig);
        this.emap = EGovaMap.getInstance(this.mapContainer, this.mapLoaded, configJson.mapconfig, "map", null, configJson.context); //加载地图
    }

    registerEvent() {
        if (!this.emap) return;
        let that = this;
        this?.emap.bindEvent("mapRightClickCallback", function(evt: object) {
            (<any>that).onRightClick(evt);
        });
        this?.emap.bindEvent("mapClickCallback", function(evt: object) {
            (<any>that).onClick(evt);
        });
        this?.emap.bindEvent("layerTreeLoadCallback", function() {
            that.loadLayerTree = true;
        });
    }

    onRightClick(evt: object) {
        this.markRightClick(evt);
        this.$bus.$emit("SearchAroundMenu", evt);
    }

    onClick(evt: any) {
        if (!this.isLeftClickEvent(evt)) return;
        window.setTimeout(() => {
            if (this.isRecentRightClick(evt)) return;
            this.$bus.$emit("SearchAroundClick", evt);
        }, RIGHT_CLICK_IGNORE_DELAY);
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
                    this.$message.success(`复制当前中心点到剪贴板成功！`, 1);
                })
                .catch(err => {
                    this.$message.error(`复制当前中心点到剪贴板失败！`, 1);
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
        if (this.emap) {
            EGovaMap.releaseInstance(this.mapContainer);
            window.removeEventListener("resize", this.setMapStyle);
            // document.removeEventListener("fullscreenchange", this.setMapStyle);
        }
    }

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

Map2d.staticConfig = settings;
Map2d.getConfigs = getConfigs;
Map2d.layers = layers;
Map2d.infoWindows = infoWindows;

export default Map2d;
