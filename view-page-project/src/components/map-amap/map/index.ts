import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, find, isEmpty, isEqual, isNil } from "lodash-es";
import { getToolsStyle } from "./utils/map";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import "./index.scss";
import infoWindows from "../../map-3d/info-windows";
import EgovaMap from "@egova/amap";

export interface Center {
    x: number;
    y: number;
    zoom: number;
}

interface MapParams {
    viewMode: string;
    zoom?: number;
    center?: number[];
    mapStyle?: string;
    zooms?: number[];
    features?: string[];
    styleName?: string;
}

const WithRender = require("./index.html");
const componentOpts = {};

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
    emap: any = null;
    mapLoad: boolean = false;
    isViewMode: boolean = this.$route.name === "view";
    passiveTriggerData = {};

    get pageId() {
        return this.$route.query.id;
    }

    get mapContainer(): any {
        return this.$refs.mapEl;
    }

    get interactionValues() {
        return this.interaction?.value;
    }

    get baseConfig() {
        return this.config && getConfigs(this.config)?.base;
    }

    get mapConfig() {
        return this.config && getConfigs(this.config)?.mapConfig;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get center() {
        return this.config && getConfigs(this.config)?.center;
    }

    get features() {
        return this.config && getConfigs(this.config)?.features;
    }

    get showLayers() {
        if (this.$route.name === "view") {
            return this.layers;
        }
        return filter(this.layers, item => item.beBound && this.displayLayer.includes(item.id));
    }

    get layerControl() {
        return getConfigs(this.config).layerControl?.controler;
    }

    get layerMenu() {
        return {
            name: this.projectMap?.menu?.componentName || this.layerControl?.menu?.componentName,
            subMenuTriggerMode: this.projectMap?.menu?.subMenuTriggerMode || this.layerControl?.menu?.subMenuTriggerMode
        };
    }

    get menusEmitInteraction() {
        let value: any[] = filter(this.interactionValues, item => item.upstreamType === "LAYER_MENU");
        return { value };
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

    get layerTool() {
        return {
            name: this.projectMap?.tool?.componentName || this.layerControl?.tool?.componentName
        };
    }

    get layerTools() {
        return this.config?.configuration?.layerTools?.filter((item: any) => item.isChecked);
    }

    get searchTool() {
        return {
            name: this.projectMap?.menu?.search
        };
    }

    @Watch("center", { immediate: false, deep: true })
    onCenter(nv: any, ov: any) {
        if (this.isViewMode || isEqual(nv, ov)) return;
        this.centerAndZoom();
    }

    @Watch("baseConfig", { deep: true })
    onBase(nv: any, ov: any) {
        if (this.isViewMode || isEqual(nv, ov)) return;
        this.init();
    }

    @Watch("features", { immediate: false, deep: true })
    onMapConfig(nv: any, ov: any) {
        if (this.isViewMode || isEqual(nv, ov)) return;
        this.setFeatures();
    }

    centerAndZoom() {
        if (!this.emap) {
            return;
        }
        this.emap.setZoomAndCenter(this.center);
    }

    setFeatures() {
        if (!this.emap) {
            return;
        }
        this.emap.setFeatures(this.features);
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
    }

    async init() {
        const { key, security, styleName, defaultStyle } = this.baseConfig;
        if (!key || !security) {
            return;
        }
        const { x, y, zoom } = this.center;
        const otherConfig = this.developer || {};
        const mapParams: MapParams = {
            viewMode: "3D", // 是否为3D地图模式
            zooms: this.mapConfig.mapZooms,
            features: cloneDeep(this.mapConfig.features),
            ...otherConfig.mapParams
        };
        if (x && y) {
            mapParams.center = [x, y];
        }
        if (!isNil(zoom)) {
            mapParams.zoom = zoom;
        }
        const styleNameCache = styleName || defaultStyle;
        const params: any = {
            key,
            security,
            mapParams,
            mapSetting: {
                ...otherConfig.mapSetting
            }
        };
        if (styleNameCache !== "raster") {
            params.styleName = styleNameCache;
        } else {
            params.mapSetting.baseMapType = "raster";
        }
        if (this.isViewMode) {
            params.mapSetting.baseMapZooms = this.mapConfig.baseLayerZooms;
        }
        this.emap = new EgovaMap("map-amap", params, this.mapLoaded);
    }

    getCenter() {
        try {
            const zoomCenter = this.emap.getZoomAndCenter();
            const center = zoomCenter.center;
            const levelInfo = { x: center.lng, y: center.lat, zoom: zoomCenter.zoom };
            const content = JSON.stringify(levelInfo);
            console.log(content);
        } catch (error) {
            console.error(error);
        }
    }

    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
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

    onLayerStateChange(data: any) {
        setTimeout(() => {
            this.passiveTriggerData = { ...data };
        }, 0);
    }

    mounted() {
        if (!this.emap) this.init();
        (<any>window).getCenter = this.getCenter;
    }

    beforeDestroy() {
        if (this.emap) {
            this.emap = null;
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
