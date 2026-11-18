import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { DrawTool } from "./draw-tool";
import Cookies from "js-cookie";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
    components: { DrawTool }
};

@WithRender
@Component(componentOpts)
class WayPoint3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    lastDeviceSN: string | undefined = undefined; // 记录子组件选择机场后触发聚焦时的机场设备sn码在blur时使用

    toolShow = false;

    get serverUrl() {
        return (window as any).globalPara.xkServer || (this.config && getConfigs(this.config)?.serverUrl);
    }

    get flyEnable() {
        return this.config && getConfigs(this.config)?.flyEnable;
    }

    get toolRight() {
        return this.config && getConfigs(this.config)?.toolRight;
    }

    get toolBottom() {
        return this.config && getConfigs(this.config)?.toolBottom;
    }

    get searchRadius() {
        return this.config && getConfigs(this.config)?.searchRadius;
    }

    get pathOpt() {
        return (this.config && getConfigs(this.config)?.pathOpt) || {};
    }

    get pointOpt() {
        return (this.config && getConfigs(this.config)?.pointOpt) || {};
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get layerName() {
        return `wukong-${this.id}`;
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
        // this.showTool();
    }

    dockSelect(dock?: any | undefined) {
        if (dock) {
            // 聚焦
            const sn = dock.deviceSn;
            this.lastDeviceSN = sn;
            this.emitInteractionList("selectDock", "layer", { id: sn, type: "active", zoom: true, dock: dock });
        } else if (this.lastDeviceSN) {
            this.emitInteractionList("selectDock", "layer", { id: this.lastDeviceSN, type: "blur" });
            this.lastDeviceSN = undefined;
        }
    }

    executeTask(param: { sn: string; showPolyline: boolean; dock: any; deviceSn: string; jobID: string; traceJobID: number; destlongitude?: number; destlatitude?: number }) {
        // 触发配置的轨迹相关交互
        this.emitInteractionList("pathPlanning", "layer", param);
        this.emitInteractionList("click", "component", param);
    }

    emitInteractionList(eventName: string, action: string, data?: any) {
        const layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === action && it.event === eventName, it, data));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    clear() {}

    layerControl(active: boolean) {
        this.isShow = active;
    }

    layerShow() {
        this.isShow = true;
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clear();
    }

    layerRequest() {
        this.layerShow();
    }

    layerFocus(active: any) {}

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    getGisToken() {
        if (!(window as any).globalPara.xkAccessToken) {
            (window as any).globalPara.xkAccessToken = Cookies.get("admin_sso_token");
        }
        if (!(window as any).globalPara.xkTenantId) {
            (window as any).globalPara.xkTenantId = Cookies.get("tenantId");
        }
    }

    created() {
        this.onEventBus();
    }

    mounted() {
        this.getGisToken();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

WayPoint3D.staticData = data;
WayPoint3D.staticConfig = settings;
WayPoint3D.staticInteraction = interaction;
WayPoint3D.getConfigs = getConfigs;

export default WayPoint3D;
