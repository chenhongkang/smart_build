import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isBoolean, isEmpty } from "lodash-es";
import { TimeChange } from "./time-change";
import { getConfigs } from "./utils/get-config";
import data from "./config/data.json";
import settings from "./config/setting.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    components: { TimeChange }
};

@WithRender
@Component(componentOpts)
class TimeSettingTG extends Mixins(MapLayerBase) {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    timeSettingShow = false;
    static getConfigs: (config: { configuration: any[] }) => any;

    get panelOption() {
        return this.config && getConfigs(this.config)?.panelOption;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.layerShow() : this.layerHide();
    }

    layerHide() {
        this.isShow = false;
        this.timeSettingShow = false;
    }
    layerShow() {
        this.isShow = true;
        this.timeSettingShow = true;
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    layerRequest() {
        this.timeSettingShow = true;
        this.isShow = true;
    }

    getData() {
        this.timeSettingShow = true;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        if (this.$route.name !== "view" && this.pageLayerRequest) this.getData();
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (!isEmpty(nv)) {
            this.timeSettingShow = true;
        }
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else {
                        this.layerShow();
                    }
                },
                this
            );
        }
    }

    created() {
        this.onEventBus();
    }
}
TimeSettingTG.staticData = data;
TimeSettingTG.staticConfig = settings;
TimeSettingTG.getConfigs = getConfigs;
export default TimeSettingTG;
