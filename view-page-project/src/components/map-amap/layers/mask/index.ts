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
class MaskLayerAmap extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    paramInteraction = {};
    layerName = "MaskLayerAmap"; // 遮罩图层只能有一个存在，固定id

    get options() {
        return this.config && getConfigs(this.config).maskStyle;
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
        this.addMask();
    }

    addMask() {
        this.removeLayer();
        const params = {
            layerName: this.layerName,
            dataSettings: { data: cloneDeep(this.cardData) },
            advSettings: this.options
        };
        this.emap.addMaskLayer(params);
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
            //图层已经加载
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
        this.clearDataTimer();
        if (this.needReload()) {
            this.removeLayer();
        } else {
            this.emap.hideLayer(this.layerName);
        }
    }

    layerControl(active: boolean) {
        //二维网格暂时没有隐藏 直接remove
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层请求数据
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

MaskLayerAmap.staticData = data;
MaskLayerAmap.staticConfig = settings;
MaskLayerAmap.staticInteraction = interaction;
MaskLayerAmap.getConfigs = getConfigs;

export default MaskLayerAmap;
