import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getPicUrl } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class DynamicTrace extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    filter: string = "";
    foucusInteration: boolean = false;

    layerName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer?.code;
    }

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        this.clearLayer();
        this.draw();
    }

    clearLayer() {
        // this.emap.clearLayer(this.layerName);
        // this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    draw(): void {
        // 再次执行
        const opts = merge({}, this.dealOptions(), this.developer || {});
        const dataInfo = this.dealData();
        this.emap.tracePoints(this.layerName, dataInfo, opts);
        this.init = true;
    }

    dealData() {
        let self = this;
        let curData: Array<any> = cloneDeep(this.cardData);
        return curData.map((item: any) => {
            let fieldArr = self?.textStyle?.matchField.split(".");
            let textValue = "";
            if (Array.isArray(fieldArr)) {
                for (let i = 1; i < fieldArr.length; i++) {
                    if (!fieldArr[i]) continue;
                    textValue = item[fieldArr[i]];
                }
            }
            return { ...item, textValue };
        });
    }

    dealOptions() {
        const styleOptions: any = cloneDeep(getConfigs(this.config));
        styleOptions.layerName = this.layerName;
        styleOptions?.textStyle?.symbolUrl && (styleOptions.textStyle.symbolUrl = getPicUrl(styleOptions.textStyle.symbolUrl));
        return styleOptions;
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

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clearInfoWindow() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getCardData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean, opt?: InteractWithLayerOptions) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerActive() {}

    //元素聚焦
    layerFocus(info: any) {}
    layerReset() {}
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName);
        this.clearInfoWindow();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        this.filter = this.paramInteraction?.filterString ?? "";
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id) this.$bus.$on(this.id, this.layerControl, this);

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.foucusInteration = false;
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

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

DynamicTrace.staticData = data;
DynamicTrace.staticConfig = settings;
// DynamicTrace.staticInteraction = interaction;
DynamicTrace.getConfigs = getConfigs;

export default DynamicTrace;
