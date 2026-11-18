// @ts-nocheck
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, isEmpty, isEqual, find, isNil } from "lodash-es";
import { ToolConfigValue } from "@/components/wukong/map/layer-tool-config";
import { getToolsStyle } from "./utils/map";
import { copyToClipboard, getAppScale, getPicUrl } from "@/common/utils/function";
import EGovaMap from "egovamap";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import infoWindows from "../info-windows";
import "./index.scss";

const ENGINE_URL_NAME = `ENGINE_URL`;
const CONTEXT_PATH = `CONTEXT_PATH`;
const URL_SECURITY_ENABLE = `URL_SECURITY_ENABLE`;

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
    duration?: number;
}

const isZeroCoordinate = (value: any) => value !== undefined && value !== null && value !== "" && Number(value) === 0;

const hasZeroCenterCoordinate = (center: Partial<Center> | undefined) => !!center && (isZeroCoordinate(center.x) || isZeroCoordinate(center.y));
const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class XuanZangMap3d extends Vue {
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
    mapStyle = {};

    passiveTriggerData = {};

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
        return this.config?.configuration?.layerTools?.filter((item: ToolConfigValue) => item.isChecked && (item.name !== "measureDistance" || this.measureDistanceTargetId));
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

    get measureDistanceTargetId() {
        return this.showLayers?.find(item => item?.enable && item?.style?.base?.moduleName === "MeasureDistanceXZ3d")?.id || "";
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
        const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "Parts3d" || item?.style?.base?.moduleName == "PartsNoPanel3d").length > 0;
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
            const widthScale = Number(scaleX) || 1;
            const heightScale = Number(scaleY) || widthScale;
            this.mapStyle = {
                transform: `scale(${1 / widthScale}, ${1 / heightScale})`,
                width: `${widthScale * 100}%`,
                height: `${heightScale * 100}%`,
                "transform-origin": "left top"
            };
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

    async getCameraInfo(): Promise<Center> {
        const info = await this.emap.getCameraDetail();
        return {
            x: info.longitude,
            y: info.latitude,
            height: info.height,
            heading: info.heading,
            roll: info.roll,
            pitch: info.pitch
        };
    }

    async flyTo() {
        if (hasZeroCenterCoordinate(this.center)) return;
        const info = await this.getCameraInfo();
        let position = {
            longitude: this.center?.x || info?.x,
            latitude: this.center?.y || info?.y,
            height: this.center?.height || info?.height,
            heading: this.center?.heading || info?.heading,
            pitch: this.center?.pitch || info?.pitch,
            roll: this.center?.roll || info?.roll,
            duration: this.center?.duration || info?.duration || 1
        };
        this.emap.flyTo(position);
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
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    init() {
        const { serverURL, sceneId } = this.baseInfo;
        if (!serverURL || !sceneId) {
            console.error("地图服务地址或场景ID不能为空！");
            return;
        }
        const container = this.mapContainer as HTMLElement;
        if (!container || !container.id) {
            console.error("xuanzang map container is missing or has no id");
            return;
        }
        // 重新初始化地图时先行把地图Dom清空
        container.innerHTML = "";
        this.getXZSysconfig(serverURL)
            .then(url => Promise.all([Promise.resolve(url), this.getXZMapConfig(serverURL, sceneId)]))
            .then(async ([url, config]) => {
                this.mapLoad = false;
                this.emap?.releaseAll && this.emap.releaseAll(); //重加载地图时所需
                let configJson: any = JSON.parse(JSON.stringify(this.baseInfo?.configJson));
                if (!configJson.mapconfig || !config.baseMap) return;
                this.mapConfig = configJson.mapconfig;
                this.mapConfig.containerID = container.id;
                this.resourcePack.xzFrontUrl = this.xzFrontUrl;
                const enginePath = this.xzFrontUrl + this.mapConfig?.baseUrl;
                this.mapConfig.baseUrl = enginePath;
                let scriptUrl = "/index.js";
                let cssUrl = "/style.css";
                if (enginePath) {
                    scriptUrl = enginePath + scriptUrl;
                    cssUrl = enginePath + cssUrl;
                }
                this.loadCss(cssUrl);
                await this.loadScript(scriptUrl);
                const apiType = this.getXZApiType();
                this.service.get(`${serverURL}/${apiType}/gis/resource-manager/getmap3dconfig?mapId=${config.baseMap}`).then(async (res: any) => {
                    if (res.hasError) {
                        console.error("获取三维配置失败，请检查是否保存配置");
                    } else {
                        let map3dConfig: any[] = [];
                        res.result && (map3dConfig = res.result);
                        if (map3dConfig.length) {
                            this.dealConfigObj(JSON.parse(map3dConfig[0].content));
                        }
                    }
                    if (this.center.x && this.center.y) {
                        this.mapConfig.advConfig.initialPosition = {
                            ...this.center
                        };
                        this.mapConfig.advConfig.initialPosition.longitude = this.center.x;
                        this.mapConfig.advConfig.initialPosition.latitude = this.center.y;
                    }
                    this.emap = new (<any>window.NMap).NMap([this.mapConfig]);
                    this.emap.isReady && (await this.emap.isReady());
                    this.emap.baseInfo = { ...this.baseInfo, frontUrl: this.xzFrontUrl };
                    this.mapLoaded();
                });
            })
            .catch(err => {
                console.error("获取玄藏系统配置失败", err);
            });
    }

    dealConfigObj(data: any) {
        const layers = [];
        const configItem: any = {
            desc: "",
            api: "",
            enabled: true,
            show: true,
            config: {
                layerName: "",
                advSettings: {
                    groupNames: []
                },
                dataSettings: {
                    data: {
                        url: ""
                    }
                },
                environmentMapSettings: {
                    enabled: false
                },
                visibilitySettings: {
                    min: Number.MIN_VALUE,
                    max: Number.MAX_VALUE
                },
                minimumLevel: 0,
                maximumLevel: 24
            }
        };
        for (const groupData of data.map.group) {
            if (groupData.image) {
                for (const image of groupData.image) {
                    let configItemData = JSON.parse(JSON.stringify(configItem));
                    if (image.LayerConfig) {
                        configItemData = image.LayerConfig;
                    } else {
                        configItemData.desc = image.name;
                        configItemData.api = image.driver;
                        configItemData.config.layerName = image.name;
                        configItemData.enabled = image.enabled;
                        configItemData.show = image.visible;
                        configItemData.config.url = image.url;
                        configItemData.config.tilingSchemeType = image.tilingScheme || "WebMercator";
                        if (image.dataSettings) {
                            configItemData.config.dataSettings = {
                                ...image.dataSettings,
                                ...configItemData.config.dataSettings
                            };
                        }
                        if (image.advancedSettings) {
                            configItemData.config.advSettings = {
                                groupNames: image.groupNames || [],
                                ...image.advancedSettings
                            };
                        }
                        if (image.visibilitySettings) {
                            configItemData.config.visibilitySettings = image.visibilitySettings;
                        } else {
                            delete configItemData.config.visibilitySettings;
                        }
                        if (image?.layers) {
                            configItemData.config.layers = image.layers;
                        }
                        configItemData.config.minimumLevel = image.minimumLevel || 0;
                        configItemData.config.maximumLevel = image.maximumLevel || 18;
                        image.layer && (configItemData.config.layer = image.layer);
                    }
                    layers.push(configItemData);
                }
            } else if (groupData.model) {
                for (const model of groupData.model) {
                    let modelItemData = JSON.parse(JSON.stringify(configItem));
                    if (model.LayerConfig) {
                        modelItemData = model.LayerConfig;
                    } else {
                        modelItemData.desc = model.name;
                        modelItemData.api = model.driver === "3dtiles" || model.driver === "3dtilesPipe" ? "tileset" : model.driver;
                        modelItemData.config.layerName = model.name;
                        modelItemData.enabled = model.enabled;
                        modelItemData.show = model.visible;
                        modelItemData.config.dataSettings.data.url = model.url;
                        if (model.dataSettings) {
                            modelItemData.config.dataSettings = {
                                ...model.dataSettings,
                                ...modelItemData.config.dataSettings
                            };
                        }
                        if (model.advSettings) {
                            modelItemData.config.advSettings = {
                                groupNames: model.groupNames || [],
                                ...model.advSettings
                            };
                        }
                        if (model.customShaderSettings) {
                            modelItemData.config.customShaderSettings = { ...model.customShaderSettings };
                        }
                        if (model.environmentMapSettings) {
                            modelItemData.config.environmentMapSettings = { ...model.environmentMapSettings };
                        }
                        if (model.visibilitySettings) {
                            modelItemData.config.visibilitySettings = model.visibilitySettings;
                        } else {
                            delete modelItemData.config.visibilitySettings;
                        }
                    }
                    layers.push(modelItemData);
                }
            }
        }
        this.mapConfig.layers = layers;
    }

    loadCss(href: string) {
        const link = document.createElement("link");
        link.setAttribute("rel", "stylesheet");
        link.setAttribute("type", "text/css");
        link.setAttribute("href", href);
        document.head.appendChild(link);
    }

    async loadScript(src: string) {
        return new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.type = "text/javascript";
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    cleanUrl(url: string) {
        return url.replace(/([^:]|^)\/{2,}/g, "$1/");
    }

    getXZApiType() {
        return `${this.xzSysConfig?.[URL_SECURITY_ENABLE]}` === "0" ? "free" : "unity";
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
                    if (!(configFrontUrl.startsWith("http") || configFrontUrl.startsWith("https"))) {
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
        return new Promise(resolve => {
            let resourcePack = {
                serverURL: "",
                xzFrontUrl: "",
                uid: "",
                id: 0,
                mapType: "3d",
                baseMap: 0
            };
            const apiType = this.getXZApiType();
            this.service.get(`${serverURL}/${apiType}/gis/scene/getscenedetail?uid=${sceneId}`).then((res: any) => {
                // packMapConfig = res.result;
                if (res.result?.info) {
                    const resultInfo = res.result.info;
                    resourcePack.serverURL = serverURL;
                    resourcePack.uid = resultInfo.packUid;
                    resourcePack.id = resultInfo.packId;
                    window.resourcePackXZ = resourcePack;
                    this.resourcePack = resourcePack;
                }
                if (res.result?.detail) {
                    resourcePack.baseMap = this.getBaseMap(res.result.detail) || 0;
                }
                resolve({ ...resourcePack });
            });
        });
    }

    getBaseMap(config: any[]) {
        let baseMap = 0;
        if (!config?.length) return;
        const mapConfig = config[config.length - 1];
        const components = mapConfig?.components;
        if (!components?.length) return;
        const style = components[0].style;
        const configuration = style.configuration;
        if (!configuration?.length) return;
        const base = configuration[0];
        const baseMapConfig = configuration[0]?.value;
        if (!baseMapConfig?.length) return;
        for (const item of baseMapConfig) {
            if (item.name === "baseMap3d") {
                baseMap = item.value;
                break;
            }
        }
        return baseMap;
    }

    async getCenter() {
        try {
            const info = await this.getCameraInfo();
            const content = JSON.stringify(info);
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

    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
    }

    mounted() {
        this.setMapStyle();
        window.addEventListener("resize", this.setMapStyle);
        if (!this.emap) this.init();
        (<any>window).getCenter = this.getCenter;
    }

    beforeDestroy() {
        window.removeEventListener("resize", this.setMapStyle);
        if (this.emap) {
            if (typeof this.emap.releaseAll === "function") {
                this.emap.releaseAll();
            } else {
                EGovaMap.releaseInstance(this.mapContainer);
            }
            this.emap = undefined;
        }
    }

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

XuanZangMap3d.staticConfig = settings;
XuanZangMap3d.getConfigs = getConfigs;
XuanZangMap3d.layers = layers;
XuanZangMap3d.infoWindows = infoWindows;

export default XuanZangMap3d;
