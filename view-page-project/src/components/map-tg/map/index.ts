import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, find, isEmpty, isEqual, isNil } from "lodash-es";
import { loadLink, copyToClipboard } from "@/common/utils/function";
import { getToolsStyle } from "./utils/maptg";
import layers from "../layers";
import infoWindows from "../../map-3d/info-windows";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

declare const TGApp: any;
declare const QueryTask: any;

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

export interface CameraInfo {
    result: 0 | 1;
    message: string;
    coordType: 0;
    coordTypeZ: 0;
    centerCoord: [number, number]; //以深圳湾经纬度为例
    coordZ: number;
    distance: number;
    pitch: number;
    heading: number;
    fov: number;
    status: string;
}

export interface CameraConfig {
    coordType: 0;
    coordTypeZ: 0;
    centerCoord: [number, number]; //以深圳湾经纬度为例
    coordZ: number;
    distance: number;
    pitch: number;
    heading: number;
    fly: boolean;
    duration: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class MapTG extends Vue {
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
    mapType: string = "tg";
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

    get center(): CameraConfig {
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

    async flyTo() {
        const curCameraState: CameraConfig = await this.getCameraInfo();
        let cameraState: CameraConfig = {
            coordType: 0,
            coordTypeZ: 0,
            centerCoord: this.center?.centerCoord ?? curCameraState.centerCoord, //以深圳湾经纬度为例
            coordZ: this.center?.coordZ ?? curCameraState.coordZ,
            distance: this.center?.distance ?? curCameraState.distance,
            pitch: this.center?.pitch ?? curCameraState.pitch,
            heading: this.center?.heading ?? curCameraState.heading,
            fly: true,
            duration: this.center?.duration ?? curCameraState.duration
        };

        this.emap.uniCall("setCamera", cameraState, (result: any) => {
            console.log(result);
        });
        // if (position[0] === 0 && position[1] === 0) {
        //     return;
        // }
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
                viewer: {}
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
        const { serverURL, u3dServerURL, mapToken } = this.baseInfo;
        // 通过u3dServerURL的参数，判断是晶石，还是飞渡，或者是后面可能的51world
        if (u3dServerURL && mapToken) {
            try {
                // const url = new URL(u3dServerURL);
                await this.setContext(serverURL); // 设置queryFeature查询的上下文
                await this.loadScript("./egovamap/TGApp.min.js");

                this.emap = new TGApp.App();
                this.emap.initService(
                    {
                        container: this.mapContainer,
                        name: "tg", // 服务名称，用于切换服务时使用
                        mode: "streaming", // streaming代表流渲染
                        url: u3dServerURL, // 服务地址
                        token: mapToken, // token
                        editMode: false // 是否开启编辑模式，默认不开启，编辑模式的鼠标交互和非编辑模式的不同
                    },
                    (result: any) => {
                        // 服务器连接成功，开始绑定场景初始化事件监听
                        this.emap.uniCall(
                            "addEventListener",
                            {
                                eventName: "onServiceInit",
                                callback: (event: any) => {
                                    // 场景初始化完成，地图实例正式可用
                                    this.mapLoaded();
                                }
                            },
                            (result: any) => {
                                console.log(result);
                            }
                        );
                    }
                );
                this.emap.uniCall(
                    "addEventListener",
                    {
                        eventName: "onServiceDisconnected",
                        callback: function(event: any) {
                            console.log("event-onServiceDisconnected", event, "服务异常");
                            this.emap.uniCall("destroy", {}, (result: any) => {
                                this.emap.initService(
                                    {
                                        container: this.mapContainer,
                                        name: "tg", // 服务名称，用于切换服务时使用
                                        mode: "streaming", // streaming代表流渲染
                                        url: u3dServerURL, // 服务地址
                                        token: mapToken, // token
                                        editMode: false // 是否开启编辑模式，默认不开启，编辑模式的鼠标交互和非编辑模式的不同
                                    },
                                    (result: any) => {
                                        console.log("重新加载", result);
                                    }
                                );
                            });
                        }
                    },
                    (result: any) => {
                        console.log("addEventListener-onServiceDisconnected", result);
                    }
                );
            } catch (error) {
                console.log("地图参数异常", error);
            }
        } else {
            console.log("缺少地图基本参数");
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
        this.emap?.uniCall?.("destroy", {}, (res: any) => {
            console.log("destroy", res);
        });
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

    getCameraInfo(): Promise<CameraConfig> {
        return new Promise(resolve => {
            this.emap.uniCall("getCameraInfo", {}, (result: CameraInfo) => {
                const jsonData: CameraConfig = {
                    coordType: 0,
                    coordTypeZ: 0,
                    centerCoord: result.centerCoord, //以深圳湾经纬度为例
                    coordZ: result.coordZ,
                    distance: result.distance,
                    pitch: result.pitch,
                    heading: result.heading,
                    fly: true,
                    duration: 0.5
                };
                resolve(jsonData);
            });
        });
    }

    async getCenter() {
        try {
            const cameraInfo = await this.getCameraInfo();
            const content = JSON.stringify(cameraInfo);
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

MapTG.staticConfig = settings;
MapTG.getConfigs = getConfigs;
MapTG.layers = layers;
MapTG.infoWindows = infoWindows;

export default MapTG;
