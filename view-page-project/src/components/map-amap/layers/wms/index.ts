import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
@WithRender
@Component({})
class WMSAmap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    paramInteraction = {};

    get commonSettings() {
        return this.config && getConfigs(this.config).commonSettings;
    }

    get minZoom() {
        return this.config && getConfigs(this.config).minZoom;
    }

    get maxZoom() {
        return this.config && getConfigs(this.config).maxZoom;
    }

    get developer() {
        return this.config && getConfigs(this.config).developer;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view") this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (!this.isShow && this.isViewMode) {
            return;
        }
        this.addWMS();
    }

    addWMS() {
        this.removeLayer();
        const params = {
            layerName: this.layerName,
            minZoom: this.minZoom,
            maxZoom: this.maxZoom,
            commonSettings: this.commonSettings,
            dataSettings: this.developer.code
        };
        this.emap.addWmsLayer(params);
        this.init = true;
    }

    removeLayer() {
        this.emap.removeLayer(this.layerName);
    }

    clear() {
        this.removeLayer();
    }

    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        if (this.needReload()) {
            this.removeLayer();
        } else {
            this.emap.hideLayer(this.layerName);
        }
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerRequest() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.removeLayer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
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
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

WMSAmap.staticData = data;
WMSAmap.staticConfig = settings;
WMSAmap.staticInteraction = interaction;
WMSAmap.getConfigs = getConfigs;

export default WMSAmap;
