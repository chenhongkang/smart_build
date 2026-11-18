import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { forEach, mergeWith, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "../../common/engine-extension/mixin";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getInteraction, getmappingPara, getstringifyPara, resolveXuanzangServerUrl } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class WmsXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    layerHandle: any;

    get usageId() {
        return this.config && getConfigs(this.config)?.common?.layerUsageID;
    }

    get layerName() {
        return this.effectiveEngineName || `wukong-${this.id}`;
    }

    get baseInfo() {
        return this.emap?.baseInfo;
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
        this.addWmsLayer();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    cleanUrl(url: string) {
        return url.replace(/([^:]|^)\/{2,}/g, "$1/");
    }

    normalizePathSegment(segment: string) {
        try {
            return decodeURIComponent(segment).toLowerCase();
        } catch {
            return segment.toLowerCase();
        }
    }

    normalizePathSegments(url: string) {
        const fallbackPath = `${url || ""}`.split(/[?#]/)[0].replace(/^[a-z][a-z\d+\-.]*:\/\/[^/]+/i, "");
        const baseUrl = typeof window !== "undefined" && window.location?.origin ? window.location.origin : "http://localhost";
        let pathname = fallbackPath;
        try {
            pathname = new URL(url, baseUrl).pathname;
        } catch {
            pathname = fallbackPath;
        }
        return pathname
            .split("/")
            .filter(Boolean)
            .map(segment => this.normalizePathSegment(segment));
    }

    hasWorkspacePathSegment(serviceUrl: string, workspace: string) {
        const normalizedWorkspace = this.normalizePathSegment(`${workspace || ""}`);
        if (!normalizedWorkspace) return false;
        const segments = this.normalizePathSegments(serviceUrl);
        if (segments[segments.length - 1] === "wms") {
            segments.pop();
        }
        return segments[segments.length - 1] === normalizedWorkspace;
    }

    buildWmsUrl(serviceInfo: any) {
        const serviceUrl = `${serviceInfo.url || ""}`.replace(/\/+$/, "");
        const workspace = serviceInfo.workspace ? `${serviceInfo.workspace}` : "";
        let url = serviceUrl;
        if (workspace && !this.hasWorkspacePathSegment(serviceUrl, workspace)) {
            url = `${serviceUrl}/${workspace}`;
        }
        if (!/\/wms$/i.test(url)) {
            url = `${url}/wms`;
        }
        if (serviceInfo.proxyType !== 0) {
            url = `${resolveXuanzangServerUrl(this.baseInfo.serverURL)}/free/gis/proxy?${url}`;
        }
        return this.cleanUrl(url);
    }

    async addWmsLayer() {
        if (!this.id) return;

        if (!this.usageId) {
            console.warn("获取图层用途失败");
            return;
        }
        // 根据矢量服务id获取服务信息
        const result: any = await this.service.get(`${resolveXuanzangServerUrl(this.baseInfo.serverURL)}/unity/gis/resource-manager/getvectorservice?serviceId=${this.usageId.serviceId}`);
        if (result.hasError || !result?.result?.url) {
            console.warn("获取服务信息失败");
            return;
        }
        const url = this.buildWmsUrl(result.result);
        const opt = {
            url: url,
            layers: this.usageId.serviceLayerId,
            layerName: this.layerName
        };
        this.layerHandle = await this.createEngineLayer("wms", opt);
        this.layerHandle?.bindEvent("LEFT_CLICK", this.wmsClickCallback);
        this.init = true;
    }

    wmsClickCallback(data: any) {
        if (data && data[0]) {
            const { position, properties } = data[0];
            if (position && properties) {
                let featureInfo = {
                    ...properties,
                    x: position.x,
                    y: position.y
                };
                let popupList = this.getPopupList(featureInfo);
                forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
                let infoWindowList = this.getInfoWindowList(featureInfo);
                forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
                let componentList = this.getComponentList(featureInfo);
                forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
            }
        }
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        this.clearOther();
        if (this.layerHandle) {
            this.layerHandle?.unBindEvent("LEFT_CLICK", this.wmsClickCallback);
            this.destroyEngineLayer();
            this.layerHandle = null;
        }
    }

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.layerHandle?.show();
            }
        } else {
            this.addWmsLayer();
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.clear();
        } else {
            this.layerHandle?.hide();
            this.clearOther();
        }
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.showActiveLayer();
        } else {
            this.hideActiveLayer();
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clear();
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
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

WmsXZ3d.staticData = data;
WmsXZ3d.staticConfig = settings;
WmsXZ3d.staticInteraction = interaction;
WmsXZ3d.getConfigs = getConfigs;

export default WmsXZ3d;
