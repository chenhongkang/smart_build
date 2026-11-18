import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { compareLowerCase, getDynamicData, getInteraction, getmappingPara, getStaticData, getstringifyPara, hexToRgbA } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";
import "./index.scss";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

interface LayerItem {
    enabled: boolean;
    id: string;
    label: string;
    layerName: string;
    visible: boolean;
    layerShow: boolean;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class XKLayerTree extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    filter: string = "";
    foucusInteration: boolean = false;

    layerName?: string = undefined;
    clickEventName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";
    expandContent: boolean = false;

    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    backendData: any = {};

    treeItems: LayerItem[] = [];

    @Watch("expandContent")
    onExpandChange(newVal: boolean) {
        this.$emit("toggle-expand", newVal);
    }

    toggleExpand() {
        this.expandContent = !this.expandContent;
    }

    handleVisibilityChange(item: LayerItem, checked: boolean) {
        item.layerShow = checked;
        this.$emit("update:layerShow", { layerName: item.layerName, layerShow: checked });
    }

    // 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.clickEventName = `showXKLayerTree${this.layerName}`;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        // this.clearLayer();
    }

    @Watch("isShow")
    showChange() {
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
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
        this.dealTreeItems();
    }

    dealTreeItems() {
        const defaultItems = cloneDeep(this.cardData);
        setTimeout(() => {
            defaultItems.forEach(async (item: LayerItem) => {
                const layer = await this.getTreeLayerByName(item.layerName);
                if (layer) {
                    if (item.layerShow) layer.show();
                    else layer.hide();
                } else {
                    item.layerShow = false;
                }
                this.treeItems.push(item);
            });
            this.init = true;
        }, 3000);
    }

    async onChangeLayerItem(item: LayerItem) {
        const layer = await this.getTreeLayerByName(item.layerName);
        if (layer) {
            if (item.layerShow) layer.show();
            else layer.hide();
        }
    }

    async getTreeLayerByName(layerName?: string) {
        if (!layerName) return undefined;
        return await this.emap.getLayer(layerName);
    }

    async showLayer(layerName?: string) {
        const layer = await this.getTreeLayerByName(layerName);
        if (layer) {
            layer.show();
        }
    }

    async clearLayer(layerName?: string) {
        const layer = await this.getTreeLayerByName(layerName);
        if (layer) {
            layer.destroy();
        }
    }

    async hideLayer(layerName?: string) {
        const layer = await this.getTreeLayerByName(layerName);
        if (layer) {
            layer.hide();
        }
    }

    isValidData(): boolean {
        if (!this.cardData) return false;
        // 数组
        if (Array.isArray(this.cardData)) {
            // 空
            if (this.cardData.length === 0) return false;
        }
        return true;
    }

    // 测试数据
    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get normalStyle() {
        return this.config && getConfigs(this.config)?.normalStyle;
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
            this.getData(this.data, this.paramInteraction);
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层交互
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

    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filter = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.filter = this.paramInteraction?.filterString ?? "";
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );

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

    mounted() {}

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

XKLayerTree.staticData = data;
XKLayerTree.staticConfig = settings;
XKLayerTree.staticInteraction = interaction;
XKLayerTree.getConfigs = getConfigs;

export default XKLayerTree;
