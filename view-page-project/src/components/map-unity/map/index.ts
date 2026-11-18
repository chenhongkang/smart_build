import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, find, isEmpty, isEqual, isNil } from "lodash-es";
import { loadLink, copyToClipboard, getTokenInfo } from "@/common/utils/function";
import { getToolsStyle } from "./utils/mapUnity";
// import EgovamapUnity from "egovamap-unity";
import layers from "../layers";
import infoWindows from "../../map-3d/info-windows";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import adjustFreedoApi from "./utils/api-adjuster-freedo"; // 用于适配第三方地图api，对通用方法进行适当转换
import "./index.scss";

declare const EU3DSDK: any;
declare const QueryTask: any;
declare const AirCityPlayer: any;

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
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class MapUnity extends Vue {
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
    mapType: string = "unity";
    mapLoad: boolean = false;
    gisConfig: any = undefined;
    api: any = undefined; // 第三方api实例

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

    // get layerTools() {
    //     return this.config?.configuration?.find((g: any) => g.name === "layerTools")?.subConfig[0]?.value;
    // }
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
        const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "PartsUnity").length > 0;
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
    // hth 类似网格点击触发事件，通过图层交互主动触发的
    getEmitInteraction(data: any) {
        let value: any[] = [];
        if (!data || isEmpty(data)) return value;
        value = value.concat(filter(this.interactionValues, item => item.upstreamType === "LAYER" && item.upstream === data.id));
        return { value };
    }
    // hth 类似网格被动点击触发事件，通过图标点击，被动的触发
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
        this.emap.clearAll();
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
            //gis地址或者是游戏引擎地址，两者有一个变化则重新加载地图，因为游戏引擎实例化时需要传入gis地址
            let isSame = isEqual(nv.u3dServerURL, ov.u3dServerURL) && isEqual(nv.serverURL, ov.serverURL);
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

    @Watch("layerControl", { immediate: true, deep: true })
    onLayerControl(nv: any, ov: any) {
        if (isEqual(nv, ov)) return;
        if (this.emap) this.updateLayerControlConfig(nv);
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
        if (position[0] === 0 && position[1] === 0) {
            return;
        }
        this.emap.flyTo(...position);
    }

    // 地图回到中心点统一函数名称：用于地图工具栏
    backMapCenter() {
        this.flyTo();
    }

    async setContext(url: string) {
        try {
            let res: any = await this.service.get(`${url}/home/gis/map/getsysconfig.htm`);
            let gisConfig = {
                ...res[0],
                serverURL: url
            };
            const qContext = {
                gisConfig,
                global: {
                    serverURL: gisConfig.serverURL
                },
                viewer: {},
                tokenOptions: getTokenInfo()
            };
            QueryTask.default.setContext(qContext);
            this.gisConfig = gisConfig;
        } catch (err) {
            console.log(`queryTask上下文设置失败`);
        }
    }

    async mapLoaded() {
        console.log("地图加载完成！");
        this.mapLoad = true;
        // this.addIconFont(); // 稍后
        this.flyTo();
        this.registerEvent(); // TODO 建议在creat下不绑定事件
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    GetQueryValue(str: string, queryName: string) {
        const reg = new RegExp(`.*[&?]${queryName}=(\\w+)(?:&.*)?`, "i");
        const r = str.match(reg);
        if (r != null) {
            return r[1];
        } else {
            return null;
        }
    }
    GetIpAndPort(url: string) {
        const reg = /((?:\d{2,3}.){3}(?:\d{1,3})(?::\d{0,5})?)/i;
        const r = url.match(reg);
        if (r != null) {
            return r[1];
        } else {
            return null;
        }
    }

    async init() {
        this.mapLoad = false;
        const { serverURL, u3dServerURL } = this.baseInfo;
        // 通过u3dServerURL的参数，判断是晶石，还是飞渡，或者是后面可能的51world
        if (u3dServerURL) {
            const type = this.GetQueryValue(u3dServerURL, "type");
            if (type === "freedo") {
                // 飞渡地图
                await this.setContext(serverURL);
                await this.loadScript("./egovamap/ac.min.js");
                // 地图实例化成功后的回调
                const _onReady = () => {
                    this.emap = adjustFreedoApi(freedoPlayer?.getAPI());
                    this.mapLoaded();
                };
                const options = {
                    //必选参数，网页显示视频流的domId
                    domId: "map-unity",

                    //必选参数，二次开发时必须指定，否则无法进行二次开发
                    apiOptions: {
                        //必选参数，与云渲染主机通信成功后的回调函数
                        //注意：只有在onReady之后才可以调用AirCityAPI接口
                        onReady: _onReady
                    },

                    //可选参数，是否显示页面按钮【+显示信息】，默认false
                    showStatus: true,
                    //可选参数，是否显示页面加载详细信息，默认值为true
                    showStartupInfo: true,
                    //可选参数，设置三维交互的键盘事件接收者
                    //注意：接收类型有视频标签(video)，网页文档(document)，空(none)
                    keyEventReceiver: "none"
                };
                const ipPort = this.GetIpAndPort(u3dServerURL);
                const freedoPlayer = new AirCityPlayer(ipPort, options);
                this.gisConfig = {};
                this.mapType = "freedo";
            } else {
                // 晶石地图
                this.mapType = "unity";
                try {
                    const url = new URL(u3dServerURL);
                    let scriptUrl;
                    if (url.pathname.endsWith("/")) {
                        scriptUrl = `${url.origin + url.pathname}sdk/EU3DSDK.umd.min.js`;
                    } else {
                        scriptUrl = `${url.origin + url.pathname}/sdk/EU3DSDK.umd.min.js`;
                    }
                    await this.loadScript(scriptUrl);
                    await this.setContext(serverURL); // 设置queryFeature查询的上下文
                    const context = { globeServerURL: serverURL, EU3DServerURL: u3dServerURL };
                    this.emap = EU3DSDK.getInstance(this.mapContainer, this.mapLoaded, { flyToOriginalPosition: false }, null, null, context);
                } catch (error) {
                    console.log("url地址格式错误", error);
                    return;
                }
            }
        }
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
            this.emap?.addCameraEvent?.(`${this.mapContainer.id}-camera-${event}`, this.dispatchEvent(event), null, event);
        });
        EVENTS.mouse.forEach(event => {
            this.emap?.addMouseEvent?.(`${this.mapContainer.id}-mouse-${event}`, this.dispatchEvent(event), null, event);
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
            this.emap.releaseInstance();
        }
        // 飞渡地图销毁实例释放资源
        if (this.emap?.isThirdParty) {
            this.emap.destroy();
        }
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

    updateLayerControlConfig(nv: any) {
        const style = nv || getToolsStyle(this.projectMap || this.layerControl);
        const visible: boolean = style.weather.visible;
        if ("SHOW_WEATHER_TOOL" in this.emap.sysConfig && this.emap.sysConfig["SHOW_WEATHER_TOOL"] !== visible) {
            //在晶石服务端中保存配置
            this.emap.updateUserConfig({ SHOW_WEATHER_TOOL: visible });
        }
    }

    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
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

MapUnity.staticConfig = settings;
MapUnity.getConfigs = getConfigs;
MapUnity.layers = layers;
MapUnity.infoWindows = infoWindows;

export default MapUnity;
