import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, isEqual, filter, forEach, mergeWith, isNil } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface LineData {
    geometry: {
        coordinates: number[][] | number[][][];
        type: string;
    };
    [propName: string]: any;
}

interface LineClickData {
    position: {
        latitude: number;
        longitude: number;
    };
    properties: any;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Line2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "id"; //点图层数据的主要数据
    foucusInteration: any = null; // 是否聚焦
    animatedLinesEnable: boolean = false; // 是否加载流光线图层
    animatedSpeed: number = 1;
    animatedLinesOptions = {};

    created() {
        this.layerLoadingEnable = getConfigs(this.config)?.layerLoadingEnable || false;
        this.animatedLinesEnable = getConfigs(this.config)?.animatedLinesEnable || false;
        this.animatedLinesOptions = getConfigs(this.config)?.animatedLinesOptions || {};
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get showArrow() {
        return this.config && getConfigs(this.config)?.options?.showArrow;
    }

    get arrowFill() {
        return this.config && getConfigs(this.config)?.arrowFill;
    }

    get minArrowLevel() {
        return this.config && getConfigs(this.config)?.minArrowLevel;
    }

    get maxArrowLevel() {
        return this.config && getConfigs(this.config)?.maxArrowLevel;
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

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerOptions() {
        return this.config && getConfigs(this.config)?.layerOptions;
    }

    getDataDefault() {
        this.getData(this.data);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        // 如果请求完数据但是图层已经通过按钮隐藏了，再往下执行图层又会显示出来
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        this.clearLayer();

        this.renderLine();
    }

    clearLayer() {
        this.emap.removeLayer(this.layerName);
        this.emap.removeLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
    }

    renderLine(): void {
        const newOpt = cloneDeep(this.dealOptions());
        let lineData;
        if (this.dataWay) {
            lineData = this.dataWay === "panel" ? cloneDeep(this.cardData) : null;
            if (this.dataWay === "panel" && !this.isValidData()) {
                console.log(`图层【${this.name}】无数据可用！`);
                return;
            }
            if (this.dataWay === "usage" && !newOpt.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        } else {
            lineData = cloneDeep(this.cardData);
            if (!newOpt.usageID && !this.isValidData()) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        }
        if (this.dataWay === "usage") {
            this.loadDataState(true);
        }
        if (typeof this.sort == "number") newOpt.options.order = this.sort * 10;
        newOpt.options.arrowLayerId = this.arrowLayerName;
        newOpt.options.arrowFill = this.arrowFill;
        newOpt.options.maxArrowLevel = this.maxArrowLevel;
        newOpt.options.minArrowLevel = this.minArrowLevel;
        if (this.animatedLinesEnable) {
            newOpt.options.animatedLinesEnable = this.animatedLinesEnable;
            newOpt.options.animatedOption = this.animatedLinesOptions;
            newOpt.options.animatedOption.id = this.arrowLayerName + "-animatedLayer";
        }
        this.emap.lineOperation(newOpt, lineData, () => {
            this.loadDataState(false);
        });
        this.init = true;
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

    dealOptions() {
        const styleOptions: any = cloneDeep(getConfigs(this.config));
        styleOptions.layerName = this.layerName;
        styleOptions.options.layerId = this.layerName;
        styleOptions.options.comCallbak = () => {
            this.foucusInteration && this.layerActive();
        };
        // 回调事件
        styleOptions.callback = this.clickCb.bind(this);
        styleOptions.options.zIndex = styleOptions.options.zIndex || this.sort + 1;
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

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
                this.showArrow && this.emap.showLayer(this.arrowLayerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.clearDataTimer();
        this.emap.clearLayerSelectStyle(this.layerName);
        if (this.dealOptions()?.renderCanvas) {
            // 如果采用canvas渲染，hidelayer不生效，只能走removelayer
            this.emap.removeLayer(this.layerName);
        } else {
            this.emap.hideLayer(this.layerName);
        }
        this.emap.hideLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
        this.clearOther();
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
        if (active.id && this.init) this.layerFocus();
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    //元素聚焦
    layerFocus() {
        const focusWithLayerHide = this.layerOptions?.focusWithLayerHide;
        if (isNil(focusWithLayerHide)) {
            // 适配没有此配置项的现场
            this.layerActive();
        } else {
            //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
            if (!(this.isShow || focusWithLayerHide)) return;
            this.isShow = true;
            if (this.init && !this.needReload()) {
                this.showActiveLayer();
                this.layerActive();
            } else {
                this.foucusInteration = true;
                this.getData(this.data, this.paramInteraction);
            }
        }
    }

    layerActive() {
        if (!this.isShow) {
            console.log(`${this.name}图层未加载`);
            return;
        }

        let config = { type: "active", zoom: true };
        let keyFieldName = this.paramInteraction?.filterKey ?? this.keyFieldName;
        let ids = [this.paramInteraction.id];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        const awakenWithLayerHide = this.layerOptions?.awakenWithLayerHide;
        if (!isNil(awakenWithLayerHide) && !(this.isShow || awakenWithLayerHide)) return;
        let id = this.paramInteraction?.id;
        this.clearLayer();
        this.isShow = true;
        if (this.dataWay === "panel") {
            this.getData(this.data, this.paramInteraction);
            return;
        }

        if (this.dataWay === "usage") {
            let newOpt = cloneDeep(this.dealOptions());
            if (!newOpt.usageID) {
                this.$message.warn("线图层未选择图层用途！", 1);
                return;
            }
            const filterString = this.paramInteraction.filterString;
            filterString && (newOpt.filterString = filterString);
            const style = this.paramInteraction.style;
            style && (newOpt.style = { ...newOpt.style, ...style });
            const hStyle = this.paramInteraction.hStyle;
            hStyle && (newOpt.hStyle = { ...newOpt.hStyle, ...hStyle });
            newOpt.options.arrowLayerId = this.arrowLayerName;
            this.emap.removeLayer(this.arrowLayerName);
            this.emap.lineOperation(newOpt, null);
            this.init = true;
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
        this.emap.removeLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 导航同点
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

        // 组件同图层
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
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Line2d.staticData = {};
Line2d.staticConfig = {};
Line2d.staticInteraction = {};
Line2d.getConfigs = getConfigs;

export default Line2d;
