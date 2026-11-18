import { Component, Prop } from "vue-property-decorator";
import { filter, forEach, isBoolean, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import "./index.scss";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import Cookies from "js-cookie";
import { ModelLayer } from "./components/model";
import { RasterLayer } from "./components/raster";
import { PanoramaLayer } from "./components/panorama";
import { RegionLayer } from "./components/region";
import { ZoneLayer } from "./components/zone";

const componentOpts = {
    components: { ModelLayer, RasterLayer, PanoramaLayer, RegionLayer, ZoneLayer }
};
const WithRender = require("./index.html");

@WithRender
@Component(componentOpts)
class ResultCtrl extends MapLayerBase {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    get layerName() {
        return `wukong-xrc-${this.id}`;
    }

    selectButton: string = "";
    zoneLayerNames: { [k: string]: string } = {
        limit: "no-fly-area-limit",
        forbid: "no-fly-area-forbid",
        warn: "no-fly-area-warn",
        warn0: "no-fly-area-warn0",
        enpower: "no-fly-area-enpower",
        limitlaw: "no-fly-area-limitlaw",
        fitlaw: "no-fly-area-fitlaw",
        custom: "no-fly-area-custom"
    };
    forbidFlyCheck: boolean = true;
    limitHighCheck: boolean = true;
    enpowerCheck: boolean = true;
    warn0Check: boolean = true;
    warnAreaCheck: boolean = true;
    limitlawCheck: boolean = true;
    fitlawCheck: boolean = true;
    customCheck: boolean = true;

    get style() {
        return getConfigs(this.config).panelStyle;
    }

    get developer() {
        return getConfigs(this.config).developer;
    }

    get rasterPointStyle() {
        return getConfigs(this.config).rasterPointStyle;
    }

    get modelPointStyle() {
        return getConfigs(this.config).modelPointStyle;
    }

    get panoramaPointStyle() {
        return getConfigs(this.config).panoramaPointStyle;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    onClick(para: any) {
        let popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, para));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(para, item), getstringifyPara(para, item)));
    }

    animation = {
        in: "",
        out: ""
    };

    paramInteraction = {};

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        if (!active) {
            this.selectButton = "";
        }
    }

    layerShow() {
        this.isShow = true;
    }

    layerHide() {
        this.isShow = false;
        this.selectButton = "";
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        if (!this.isShow) {
            this.selectButton = "";
        }
    }

    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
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
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
    }
    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    flyZoneChange(type: "forbid" | "limit" | "enpower" | "warn" | "warn0" | "limitlaw" | "fitlaw" | "custom", ctrl: boolean = false) {
        let status = this.limitHighCheck;
        let layerName = this.zoneLayerNames.limit;
        if (type === "forbid") {
            layerName = this.zoneLayerNames.forbid;
            status = this.forbidFlyCheck;
        } else if (type === "warn") {
            layerName = this.zoneLayerNames.warn;
            status = this.warnAreaCheck;
        } else if (type === "warn0") {
            layerName = this.zoneLayerNames.warn0;
            status = this.warn0Check;
        } else if (type === "enpower") {
            layerName = this.zoneLayerNames.enpower;
            status = this.enpowerCheck;
        } else if (type === "limitlaw") {
            layerName = this.zoneLayerNames.enpower;
            status = this.enpowerCheck;
        } else if (type === "fitlaw") {
            layerName = this.zoneLayerNames.enpower;
            status = this.enpowerCheck;
        } else if (type === "custom") {
            layerName = this.zoneLayerNames.custom;
            status = this.customCheck;
        }
        const zoneCheckParam = {
            name: layerName,
            check: status,
            zoom: ctrl
        };
        this.$bus.$emit("xk-no-fly-area-check", zoneCheckParam);
    }

    changeButton(btn: string) {
        if (this.selectButton === btn) {
            this.selectButton = "";
            return;
        }
        this.selectButton = btn;
    }

    getGisToken() {
        const params = this.developer || {};
        const { accessToken, tenantId } = params;
        if (!(window as any).globalPara) {
            (window as any).globalPara = {};
        }
        if (!(window as any).globalPara.xkAccessToken) {
            (window as any).globalPara.xkAccessToken = Cookies.get("admin_sso_token") || accessToken;
        }
        if (!(window as any).globalPara.xkTenantId) {
            (window as any).globalPara.xkTenantId = Cookies.get("tenantId") || tenantId;
        }
    }

    gridClick(info: any) {
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, info));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    previewPano(info: any) {
        let componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "panoView", it, info));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    mounted() {
        if (!this.isViewMode) {
            this.isShow = true;
        }
    }

    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

ResultCtrl.staticData = data;
ResultCtrl.staticConfig = settings;
ResultCtrl.staticInteraction = interaction;
ResultCtrl.getConfigs = getConfigs;
export default ResultCtrl;
