import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, isEqual, filter, forEach, mergeWith, isNil } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara, handleStatusPic } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { getMap } from "@/components/map-three/map";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

let canvasMap = getMap();

@WithRender
@Component(componentOpts)
class BarThree extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "id"; //点图层数据的主要数据
    foucusInteration: any = null; // 是否聚焦

    created() {
        this.onEventBus();
        canvasMap = getMap();
    }

    beforeDestroy() {
        this.removeBarLayer();
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get clickEventName() {
        return `showPolylineClick${this.layerName}`;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get arrowLayerName() {
        return `arrowLineLayer${this.id}`;
    }

    get barStyle() {
        return this.config && getConfigs(this.config)?.barStyle;
    }

    get fontShow() {
        return this.config && getConfigs(this.config)?.fontShow;
    }

    get fontStyleList() {
        return this.config && getConfigs(this.config)?.fontStyleList;
    }

    get fontBgStyle() {
        return this.config && getConfigs(this.config)?.fontBgStyle;
    }

    get circleStyle() {
        return this.config && getConfigs(this.config)?.circleStyle;
    }

    get layerOptions() {
        return this.config && getConfigs(this.config)?.layerOptions;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        // 如果请求完数据但是图层已经通过按钮隐藏了，再往下执行图层又会显示出来
        if ((this.init && !this.isShow && this.isViewMode) || !canvasMap) {
            return;
        }
        // 清除图层
        this.removeBarLayer();

        this.createBarLayer();
    }

    createBarLayer(): void {
        const barOptions = {
            layerName: this.layerName,
            data: cloneDeep(this.cardData),
            fontStyleList: this.fontStyleList,
            fontShow: this.fontShow,
            fontBgStyle: this.fontBgStyle,
            circleStyle: this.circleStyle,
            ...this.barStyle,
            colorList: this.getcolorList()
        };
        canvasMap.createBarLayer(barOptions);
        this.init = true;
    }

    getcolorList() {
        const { topBarColor, bottomBarColor, colorType, colorStatusKey, colorStatusMap } = this.barStyle;
        if (colorType === "colorSingle") {
            return new Array(this.cardData.length).fill({
                topBarColor,
                bottomBarColor
            });
        } else {
            return this.cardData.map((item: any) => handleStatusPic(item, colorStatusKey, colorStatusMap));
        }
    }

    showBarLayer() {
        canvasMap.showBarLayer(this.layerName);
    }

    hideBarLayer() {
        canvasMap.hideBarLayer(this.layerName);
    }

    removeBarLayer() {
        canvasMap?.removeBarLayer(this.layerName);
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
        const attrs = info[0];
        let pt = info[3];
        const point = {
            layerType: "line2d",
            layerName: this.layerName,
            x: pt[0],
            y: pt[1],
            ...attrs
        };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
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
            // 已初始化，只控制显隐
            this.showBarLayer();
        } else {
            // 未初始化，或者打开时重新请求
            this.getData(this.data, this.paramInteraction);
        }
    }

    // 图层隐藏
    hideActiveLayer() {
        if (this.needReload()) {
            this.removeBarLayer();
        } else {
            this.hideBarLayer();
        }
        this.clearOther();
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

    onInterationBus(idata: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (other && item.layerDownstreamAction !== "layerFocus") {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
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
        this.getData(this.data, this.paramInteraction);
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

BarThree.staticData = data;
BarThree.staticConfig = settings;
BarThree.staticInteraction = interaction;
BarThree.getConfigs = getConfigs;

export default BarThree;
