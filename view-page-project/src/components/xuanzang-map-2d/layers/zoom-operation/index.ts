import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { isBoolean, forEach, isArray, mergeWith, debounce, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import data from "./config/data.json";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { List } from "ant-design-vue";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class ZoomOperationXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    paramInteraction: any = {};

    isShow: boolean = false;
    zoomInfo: { minZoom: number; maxZoom: number } = { minZoom: 0, maxZoom: 24 };
    curZoom: number = parseInt(this.emap.getCenterPointAndLevel()?.[0].split(",")[2]) || 0;
    externalStyle: { itemStyle?: any; style?: { width?: number; height?: number } } = {};

    get style() {
        return getConfigs(this.config).style;
    }

    get itemStyle() {
        return getConfigs(this.config).itemStyle;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    zoomIn() {
        if (this.curZoom >= this.zoomInfo.maxZoom) return;
        this.emap.zoomIn();
    }

    zoomOut() {
        if (this.curZoom <= this.zoomInfo.minZoom) return;
        this.emap.zoomOut();
    }

    clear() {}

    showActiveLayer() {
        this.isShow = true;
    }

    hideActiveLayer() {
        this.isShow = false;
    }

    layerControl(active: boolean) {
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerShow() {}

    layerHide() {}

    layerShowHide() {}

    mounted() {
        if (this.$route.name !== "view") {
            this.isShow = true;
        }
        this.emap.getZoomInfo((name: string, info: { minZoom: number; maxZoom: number }[]) => {
            this.zoomInfo = info[0];
        });

        this.emap.bindEvent("mapZoomEndCallback", ({ args }: { args: number[] }) => {
            this.curZoom = args[0];
        });
    }

    created() {
        this.onEventBus();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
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
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                    }
                },
                this
            );
        });
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ZoomOperationXZ2d.staticData = data;
ZoomOperationXZ2d.staticConfig = settings;
ZoomOperationXZ2d.staticInteraction = interaction;
ZoomOperationXZ2d.getConfigs = getConfigs;

export default ZoomOperationXZ2d;
