import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, find, isEmpty, isEqual, isNil } from "lodash-es";
import { loadLink, copyToClipboard, getTokenInfo } from "@/common/utils/function";
import { getToolsStyle } from "./utils/map3d";
import EGovaMap from "egovamap";
import layers from "../layers";
import infoWindows from "../info-windows";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import MapZoomControl from "@/components/wukong/map-zoom-control";
import { normalizeZoomControlConfig } from "@/components/wukong/map-zoom-control/utils";
import { applyNativeMapControlExclusion } from "@/components/wukong/map-zoom-control/native-control";
import "./index.scss";

const EVENTS = {
    mouse: ["left", "right", "move", "leftdouble"],
    camera: ["moveStart", "moveEnd"]
};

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
    height: number;
    heading: number;
    roll: number;
    pitch: number;
    zoom: number;
    duration?: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { MapZoomControl }
};

@WithRender
@Component(componentOpts)
class Map3d extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) base!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() id!: string;
    @Prop() projectMap!: any;
    @Prop() layers!: Array<any>;
    @Prop() menus!: Array<any>;
    @Prop() pageLayerRequest!: boolean;
    @Prop({ default: () => [] }) displayLayer!: Array<string>;
    emap: any = undefined;
    mapLoad: boolean = false;

    passiveTriggerData = {};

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

    get interactionValues() {
        return this.interaction?.value;
    }

    get showLayers() {
        if (this.$route.name === "view") {
            return this.layers;
        }
        return filter(this.layers, item => item.beBound && this.displayLayer.includes(item.id));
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
        const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "Parts3d").length > 0;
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
        this.emap.clearAllLayer();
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
        if (this.emap) this.flyTo();
    }

    flyTo() {
        let position = [
            this.center?.x || this.getCameraInfo()?.x,
            this.center?.y || this.getCameraInfo()?.y,
            this.center?.height || this.getCameraInfo()?.height,
            this.center?.heading || this.getCameraInfo()?.heading,
            this.center?.pitch || this.getCameraInfo()?.pitch,
            this.center?.roll || this.getCameraInfo()?.roll,
            this.center?.duration || this.getCameraInfo()?.duration || 1
        ];
        this.emap.flyTo(...position);
    }

    // 二三维回到中心点统一函数名称：用于地图工具栏
    backMapCenter() {
        this.flyTo();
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
        this.addIconFont(); // 稍后
        this.flyTo();
        this.registerEvent(); //建议在creat下不绑定事件
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    async init() {
        this.mapLoad = false;
        this.emap && EGovaMap.releaseInstance(this.mapContainer); //重加载地图时所需
        let configJson: any = JSON.parse(JSON.stringify(this.baseInfo?.configJson));
        if (!configJson.context || !configJson.mapconfig) return;
        if (!configJson.context?.globeServerURL) return;
        configJson.context.gisServerURL = configJson.context?.globeServerURL; //二三维地图使用同一个配置地址
        configJson.context.synchroSetting = false;
        //兼容可以不用填.json结尾的情况
        if (configJson.mapconfig?.mapconfig3D?.config) {
            let jsonName: string = configJson.mapconfig.mapconfig3D.config;
            jsonName = new RegExp(/.json$/).test(jsonName) ? jsonName : `${jsonName}.json`;
            configJson.mapconfig.mapconfig3D.config = jsonName;
        }
        configJson.context.options = getTokenInfo();
        configJson.mapconfig.params = Object.assign(configJson.mapconfig.params, configJson.context.options);
        (<any>window).WebGLMapLoadingVisible = configJson.mapconfig.mapLoading;
        applyNativeMapControlExclusion(configJson, "globe", this.zoomControlConfig);
        this.emap = EGovaMap.getInstance(this.mapContainer, this.mapLoaded, configJson.mapconfig, "globe", null, configJson.context); //加载地图
    }

    onClick() {
        //
    }

    onContextmenu() {
        //
    }

    onMouseMove() {
        //
    }

    onDblClick() {
        //
    }

    onMoveStart() {
        //
    }

    onMoveEnd() {
        //
    }

    dispatchEvent(event: string) {
        let eventName = "";
        switch (event) {
            case "left":
                eventName = "onClick";
                break;
            case "right":
                eventName = "onContextmenu";
                break;
            case "move":
                eventName = "onMouseMove";
                break;
            case "leftdouble":
                eventName = "onDblClick";
                break;
            case "moveStart":
                eventName = "onMoveStart";
                break;
            case "moveEnd":
                eventName = "onMoveEnd";
                break;
        }
        return (<any>this)[eventName];
    }

    registerEvent() {
        if (!this.emap) return;
        EVENTS.camera.forEach(event => {
            this?.emap?.addCameraEvent?.(`${this.mapContainer.id}-camera-${event}`, this.dispatchEvent(event), null, event);
        });
        EVENTS.mouse.forEach(event => {
            this?.emap?.addMouseEvent?.(`${this.mapContainer.id}-mouse-${event}`, this.dispatchEvent(event), null, event);
        });
    }

    unRegisterEvent() {
        if (!this.emap) return;
        EVENTS.camera.forEach(event => {
            this?.emap?.removeCameraEvent?.(`${this.mapContainer.id}-camera-${event}`);
        });
        EVENTS.mouse.forEach(event => {
            this?.emap?.removeMouseEvent?.(`${this.mapContainer.id}-mouse-${event}`);
        });
    }

    mounted() {
        if (!this.emap) this.init();
        (<any>window).getCenter = this.getCenter;
    }

    beforeDestroy() {
        if (this.emap) {
            this.unRegisterEvent();
            EGovaMap.releaseInstance(this.mapContainer);
        }
    }

    async loadMapCss() {
        let baseFileUrl = (<any>window).webSetting?.serviceUrl;
        const iframe = <HTMLObjectElement>document.getElementsByClassName("globemap-iframe")[0];
        const iframeDoc: any = iframe.contentDocument;
        if (this.base && this.base?.code && this.base.packageUrl) {
            try {
                await loadLink({ para: { src: `${baseFileUrl}${this.base.packageUrl}/${this.base.code}.css`, ...this.base }, el: iframeDoc });
            } catch (error) {
                console.log(error);
            }
        }
    }

    addIconFont() {
        const url = (<any>window).webSetting.serviceUrl + "/files/iconfont/base/iconfont.css";
        const iframe = <HTMLObjectElement>document.getElementsByClassName("globemap-iframe")[0];
        const iframeDoc: any = iframe.contentDocument;
        const curEl: any = iframeDoc.querySelector(`link[map-font]`);
        if (curEl) {
            if (curEl.getAttribute("href") !== url) curEl.setAttribute("href", url);
        } else {
            let link = iframeDoc.createElement("link");
            link.setAttribute("rel", "stylesheet");
            link.setAttribute("type", "text/css");
            link.setAttribute("href", url);
            iframeDoc.head.appendChild(link);
        }
    }

    getCameraInfo(): Center {
        let info: any = {};
        this.emap.getCameraMes((evt: any) => (info = evt));
        return {
            x: info.longitude,
            y: info.latitude,
            height: info.height,
            heading: info.heading,
            roll: info.roll,
            pitch: info.pitch,
            zoom: info.level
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

    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
        this.bindMapDivClick();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
    }

    bindMapDivClick() {
        try {
            const iframeEls = document.getElementsByClassName("globemap-iframe");
            if (iframeEls && iframeEls.length > 0) {
                const iframeEl = <any>iframeEls[0];
                iframeEl.contentWindow.document.body.addEventListener("click", () => {
                    const mdEl = document.getElementById("mapClickHandleEl");
                    mdEl?.click();
                });
            }
        } catch (error) {
            console.error(error);
        }
    }

    onLayerStateChange(data: any) {
        setTimeout(() => {
            this.passiveTriggerData = { ...data };
        }, 0);
    }

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

Map3d.staticConfig = settings;
Map3d.getConfigs = getConfigs;
Map3d.layers = layers;
Map3d.infoWindows = infoWindows;

export default Map3d;
