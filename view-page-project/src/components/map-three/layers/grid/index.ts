import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, isEqual, filter, forEach, mergeWith, isNil } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getMap } from "@/components/map-three/map";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

let canvasMap = getMap();

@WithRender
@Component(componentOpts)
class GridThree extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "id"; //点图层数据的主要数据
    foucusInteration: any = null; // 是否聚焦

    created() {
        this.layerLoadingEnable = getConfigs(this.config)?.layerLoadingEnable || false;
        this.onEventBus();
        canvasMap = getMap();
    }

    beforeDestroy() {
        this.removeGridLayer();
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get onlineUrl() {
        return this.config && getConfigs(this.config)?.dataWay?.onlineUrl;
    }

    get gridStyle() {
        return this.config && getConfigs(this.config)?.gridStyle;
    }

    get layerOptions() {
        return this.config && getConfigs(this.config)?.layerOptions;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getLayerData();
    }

    @Watch("gridStyle", { deep: true })
    onGridStyleChange(nv: any, ov: any) {
        if (!this.init || !canvasMap || !this.cardData || isEqual(nv, ov)) return;
        this.removeGridLayer();
        this.createGridLayer();
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        // 如果请求完数据但是图层已经通过按钮隐藏了，再往下执行图层又会显示出来
        if ((this.init && !this.isShow && this.isViewMode) || !canvasMap) {
            return;
        }
        // 清除图层
        this.removeGridLayer();

        this.createGridLayer();
    }

    showGridLayer() {
        canvasMap.showGridLayer(this.layerName);
    }

    hideGridLayer() {
        canvasMap.hideGridLayer(this.layerName);
    }

    removeGridLayer() {
        canvasMap?.removeGridLayer(this.layerName);
    }

    createGridLayer(): void {
        const gridOptions = {
            layerName: this.layerName,
            data: this.cardData,
            ...this.gridStyle,
            onClick: this.clickCb
        };
        canvasMap.createGridLayer(gridOptions);
        this.init = true;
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

    clickCb(info: any) {
        const popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        const infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        const componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        const layerList = this.getLayerActionList(info);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    // 图层显示
    showActiveLayer() {
        if (this.init && !this.needReload()) {
            // 非首次加载，并且不需要重新获取数据时直接渲染
            this.showGridLayer();
        } else {
            this.getLayerData();
        }
    }

    // 图层隐藏
    hideActiveLayer() {
        if (this.needReload()) {
            this.removeGridLayer();
        } else {
            this.hideGridLayer();
        }
        this.clearOther();
    }

    // 图层菜单控制图层的显示隐藏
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
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 图层用途获取数据
    async loadDataFile() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.cardData = await fetch(this.onlineUrl)
            .then(response => {
                if (!response.ok) {
                    throw new Error("获取线图层数据失败");
                }
                return response.json(); // 将响应解析为 JSON
            })
            .catch(error => {
                console.error("获取线图层数据失败：", error); // 处理错误
            });
    }

    onEventBus() {
        // 处理导航栏交互图层
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );

        // 处理组件交互图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (other && item.layerDownstreamAction !== "layerFocus") {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    // 上游组件，显示交互
    layerShow() {
        if (!this.layerOptions?.awaken) {
            // 被动唤醒关闭
            return;
        }
        this.isShow = true;
        this.showActiveLayer();
    }

    // 上游组件，隐藏交互
    layerHide() {
        this.isShow = false;
        this.hideActiveLayer();
    }

    // 上游组件，显隐交互
    layerShowHide() {
        if (!this.layerOptions?.awaken && !this.isShow) {
            // 被动唤醒关闭
            return;
        }
        this.isShow = !this.isShow;
        this.isShow ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 上游组件，请求数据
    layerRequest() {
        if (!this.layerOptions?.awaken) {
            // 被动唤醒关闭
            return;
        }
        this.getLayerData();
    }

    layerFocus(params: any) {
        canvasMap.focusGridLayer(this.layerName, params.id);
    }

    getLayerData() {
        if (this.dataWay === "panel") {
            this.getData(this.data, this.paramInteraction);
            return;
        }

        if (this.dataWay === "online") {
            this.loadDataFile();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GridThree.staticData = data;
GridThree.staticConfig = settings;
GridThree.staticInteraction = interaction;
GridThree.getConfigs = getConfigs;

export default GridThree;
