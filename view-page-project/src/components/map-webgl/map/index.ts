import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { filter, find, isEmpty, isEqual, isNil } from "lodash-es";
import { getToolsStyle } from "./utils/map";
import { loadLink, copyToClipboard } from "@/common/utils/function";
import settings from "./config/settings.json";
import layers from "../layers";
import { getConfigs } from "./utils/get-config";
import infoWindows from "../info-windows";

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
    longitude: number;
    latitude: number;
    height: number;
    pitch: number;
    duration?: number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

const SCENE_ID = "main-scene";

@WithRender
@Component(componentOpts)
class MapWebgl extends Vue {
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
    emap: any = undefined;
    mapLoad: boolean = false;

    passiveTriggerData = {}; // 与图层菜单同步数据

    get baseConfig() {
        return getConfigs(this.config).base || {};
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

    get layerTools() {
        return this.config?.configuration?.layerTools?.filter((item: any) => item.isChecked);
    }

    get searchTool() {
        return {
            name: this.projectMap?.menu?.search
        };
    }

    get mapContainer(): any {
        return this.$refs.mapEl;
    }

    getLayerEnable(id: string) {
        return find(this.layers, item => item.id === id)?.enable;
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

    get interactionValues() {
        return this.interaction?.value;
    }

    get menusEmitInteraction() {
        let value: any[] = filter(this.interactionValues, item => item.upstreamType === "LAYER_MENU");
        return { value };
    }

    get center(): Center {
        return getConfigs(this.config).center;
    }

    async init() {
        this.mapLoad = false;
        this.emap?.releaseAll();
        let configJson: any = JSON.parse(JSON.stringify(this.baseConfig?.mapConfig));
        const enginePath = configJson?.engineConfig?.baseUrl;
        let scriptUrl = "/index.js";
        let cssUrl = "/style.css";
        if (enginePath) {
            scriptUrl = enginePath + scriptUrl;
            cssUrl = enginePath + cssUrl;
        }
        await this.loadMapCss(cssUrl);
        await this.loadScript(scriptUrl);
        configJson.containerID = this.mapContainer;
        configJson.sceneID = SCENE_ID;

        this.emap = new (<any>window).NMap.NMap([configJson]);
        this.mapLoaded();
    }

    async mapLoaded() {
        this.mapLoad = true;
        this.$nextTick(() => setTimeout(this.emitEmap, 100));
    }

    @Watch("$route.query.id", { immediate: true })
    onRouteId() {
        if (this.emap) {
            this.emap.removeLayers();
        }
    }

    @Watch("id")
    onChangeId() {
        if (this.emap) {
            setTimeout(this.emitHookEmap, 100);
        }
    }

    @Watch("baseConfig", { deep: true })
    onBase(nv: any, ov: any) {
        if (this.emap) {
            //比较地图服务地址 服务类型和配置名称的变化
            let isSame = isEqual(nv.mapConfig, ov.mapConfig);
            if (!isSame) {
                this.init();
            }
        } else {
            this.init();
        }
    }

    emitEmap() {
        this.$bus.$emit("getEmap", this.emap, this);
        this.emitHookEmap();
    }

    emitHookEmap() {
        this.$bus.$emit("getHookEmap", this.emap, this);
    }

    async getCameraInfo(): Promise<Center> {
        const info = await (<Promise<Center>>this.emap.getCameraDetail());
        return info;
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

    async loadMapCss(url: string) {
        if (this?.base?.code) {
            try {
                await loadLink({ para: { src: url, ...this.base } });
            } catch (error) {
                console.log(error);
            }
        }
    }

    async mounted() {
        if (!this.emap) this.init();
        (<any>window).getCenter = this.getCenter;
    }

    async getCenter() {
        try {
            const content = JSON.stringify(await this.getCameraInfo());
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

    beforeDestroy() {
        if (this.emap) {
            this.emap?.releaseAll();
        }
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

    static staticConfig: any;
    static getConfigs: (config: { configuration: any[] }) => any;
    static layers: any[];
    static infoWindows: any[];
}

MapWebgl.staticConfig = settings;
MapWebgl.getConfigs = getConfigs;
MapWebgl.layers = layers;
MapWebgl.infoWindows = infoWindows;

export default MapWebgl;
