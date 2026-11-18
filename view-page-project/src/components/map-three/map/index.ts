import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, isEmpty, isEqual, find, isNil } from "lodash-es";
import { getToolsStyle } from "./utils/map";
import { copyToClipboard, getAppScale, getPicUrl, getTokenInfo } from "@/common/utils/function";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import infoWindows from "../../map-3d/info-windows";
// @ts-ignore
import { Assets } from "./utils/assets.js";
// @ts-ignore
import { World } from "./utils/World";
import "./index.scss";

export interface Center {
    x: number;
    y: number;
    zoom: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

let canvasMap: World = null;
let assets: any = null;

export function getMap() {
    return canvasMap;
}

@WithRender
@Component(componentOpts)
class MapThree extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) base!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() packagesPath!: string;
    @Prop() id!: string;
    @Prop() projectMap!: any;
    @Prop() layers!: Array<any>;
    @Prop() pageLayerRequest!: boolean;
    @Prop() menus!: Array<any>;
    @Prop({ default: () => [] }) displayLayer!: Array<string>;

    mapLoad: boolean = false;
    passiveTriggerData = {}; // 与图层菜单同步数据
    loadLayerTree: boolean = false; // 图层目录树是否初始化完成

    get baseConfig() {
        return getConfigs(this.config).base || {};
    }

    get showLayers() {
        if (this.$route.name === "view") {
            return this.layers;
        }
        return filter(this.layers, item => item.beBound && this.displayLayer.includes(item.id));
    }

    // get infoWindowLayers() {
    //     let list: any[] = [];
    //     list = list.concat(
    //         filter(this.interactionValues, item => {
    //             if (item.interactionEnable && item.downstreamType === "INFOWINDOW") {
    //                 item.layerIsEnable = this.getLayerEnable(item.upstream);
    //                 return true;
    //             }
    //             return false;
    //         })
    //     );
    //     const partsLayerLength = filter(this.layers, item => item?.style?.base?.moduleName == "Parts2d" || item?.style?.base?.moduleName == "PartsNoPanel2d").length > 0;
    //     if (partsLayerLength && !list.includes(patrsInfoWindowLayer)) {
    //         list.push(patrsInfoWindowLayer);
    //     }
    //     return list;
    // }

    get layerControl() {
        return getConfigs(this.config).layerControl?.controler;
    }

    get layerMenu() {
        return {
            name: this.projectMap?.menu?.componentName || this.layerControl?.menu?.componentName,
            subMenuTriggerMode: this.projectMap?.menu?.subMenuTriggerMode || this.layerControl?.menu?.subMenuTriggerMode
        };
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

    get interactionValues() {
        return this.interaction?.value;
    }

    get menusEmitInteraction() {
        let value: any[] = filter(this.interactionValues, item => item.upstreamType === "LAYER_MENU");
        return { value };
    }

    @Watch("config", { deep: true })
    onConfigChange() {
        if (!canvasMap) return;
        canvasMap.mapConfig = getConfigs(this.config);
        canvasMap.updateGridBackground();
        canvasMap.updateBottomBg(canvasMap.mapConfig.bgStyle);
    }

    async mounted() {
        this.initAssets(async () => {
            this.$bus.$emit("loadThreeMap", assets);
            // (this.$refs["mapScene"] as any).play();
            this.loadMap();
        });
    }

    beforeDestroy() {
        canvasMap.config.hasUpdate = false;
        canvasMap && canvasMap.destroy();
    }

    initAssets(onLoadCallback: Function) {
        assets = new Assets({ ...this.baseConfig, baseURL: this.packagesPath });
        assets.instance.on("onProgress", (path: number, itemsLoaded: number, itemsTotal: number) => {});
        // 资源加载完成
        assets.instance.on("onLoad", () => {
            onLoadCallback && onLoadCallback();
        });
    }

    loadMap() {
        canvasMap = new World(document.getElementById("canvasMap"), assets, getConfigs(this.config));
        this.mapLoad = true;
        // canvasMap.config.hasUpdate = false;
        // canvasMap.mouseDownCb = this.onClick.bind(this);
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
    onQueryStateChage() {}

    // onQueryStateChage(visible: boolean) {
    //     if (visible) {
    //         this.layerLoadCount++;
    //         this.clearForceTimer();
    //         this.forceHideLoadTimer = setTimeout(() => {
    //             this.clearForceTimer();
    //             this.layerLoading = false;
    //             this.layerLoadCount = 0;
    //         }, 6000); // 最后一次请求6秒后若还没取消，自动隐藏加载状态
    //     } else {
    //         if (this.layerLoadCount <= 0) {
    //             return;
    //         }
    //         this.layerLoadCount--;
    //     }

    //     if (this.layerLoadCount > 0) {
    //         if (this.loadTimer) {
    //             clearTimeout(this.loadTimer);
    //             this.loadTimer = null;
    //         }
    //         this.layerLoading = true;
    //     } else {
    //         this.clearForceTimer();
    //         this.loadTimer = setTimeout(() => {
    //             this.layerLoading = false;
    //         }, 300);
    //     }
    // }

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

MapThree.staticConfig = settings;
MapThree.getConfigs = getConfigs;
MapThree.layers = layers;
MapThree.infoWindows = infoWindows;

export default MapThree;
