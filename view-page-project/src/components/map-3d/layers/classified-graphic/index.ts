import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getRgbaPointOne, getInteraction, getmappingPara, getPicUrl, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class GraphicClassifiedWebGL extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    foucusInteration: boolean = false;
    filterString: string = "";
    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get textStyle() {
        return this.config && getConfigs(this.config)?.textStyle;
    }

    get effectStyle() {
        return this.config && getConfigs(this.config)?.effectStyle;
    }

    get clusterStyle() {
        return this.config && getConfigs(this.config)?.clusterStyle;
    }
    get usageID() {
        return this.config && getConfigs(this.config)?.usageID;
    }
    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get clickEventName() {
        return `showMultiObjectCurrentPositionClick${this.layerName}`;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.layerLoad() && this.isViewMode) {
            return;
        }
        this.showMultiObjectCurrentPosition();
    }

    layerLoad() {
        // foucusInteration=true时是被动聚焦，则不论图层显隐与否都需要展示数据
        return this.foucusInteration || this.isShow;
    }

    dealData() {
        let self = this;
        let curData: Array<any> = cloneDeep(this.cardData);
        return curData.map((item: any) => {
            let fieldArr = self.textStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue };
        });
    }

    dealOptions() {
        let common = {
            ...cloneDeep(this.common),
            mouseClickEnabled: true,
            //mouseOverEnabled: true,
            loadedCallback: () => {
                //判断是否聚焦
                if (this.foucusInteration) {
                    this.flyLayer(this.paramInteraction?.id);
                    this.showLayer(this.paramInteraction?.id);
                }
            }
        };
        let textStyle = cloneDeep(this.textStyle);
        let effectStyle = cloneDeep(this.effectStyle);
        let clusterStyle = cloneDeep(this.clusterStyle);
        textStyle.symbolUrl && (textStyle.symbolUrl = getPicUrl(textStyle.symbolUrl));
        clusterStyle.symbolUrl && (clusterStyle.symbolUrl = getPicUrl(clusterStyle.symbolUrl));
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
            if (key == "customScheme") {
                let customScheme = textStyle[key];
                let newScheme: any = [];
                customScheme.forEach((item: any) => {
                    if (item.imageUrl) {
                        item.imageUrl = getPicUrl(item.imageUrl);
                        newScheme.push(cloneDeep(item));
                    }
                });
                textStyle[key] = newScheme;
            }
        }
        for (const key in clusterStyle) {
            if (key.indexOf("Color") > -1) clusterStyle[key] = getRgbaPointOne(clusterStyle[key], 1);
        }
        effectStyle.effectEnabled && (effectStyle[effectStyle.effect] = true);
        return {
            common,
            textStyle,
            effectStyle,
            clusterStyle,
            usageID: this.usageID,
            lowModel: common.lowModel
        };
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(infoWindowList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, infoWindowList));
    }

    getComponentList(componentList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, componentList));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(featureInfo: any) {
        let point = { ...featureInfo[0], ...featureInfo[1] };
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    showMultiObjectCurrentPosition(): void {
        let dataInfo = this.dealData();
        let newOpt = merge({}, this.dealOptions(), this.developer?.code || {});
        if (!newOpt.usageID) {
            this.$message.warn("未指定图层用途!");
            return;
        }
        newOpt.clickCallBack = (info: any) => {
            this.clickCb(info);
        };
        this.filterString && (newOpt.filterString = this.filterString);
        this.emap.drawPoints(this.layerName, dataInfo, newOpt);
        this.init = true;
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.emap.removeEventBind(this.clickEventName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    showLayer(id: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.clickLayerElement(this.layerName, id);
    }

    flyLayer(id: string, para?: any) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.flyToLayerElement(this.layerName, id, para);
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
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearOther();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //元素聚焦
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.interactive?.focusWithLayerHide)) return;
        if (this.isShow) {
            this.flyLayer(this.paramInteraction?.id);
            this.showLayer(this.paramInteraction?.id);
        } else {
            this.foucusInteration = true;
            this.layerShow();
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.filterString = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.interactive?.awakenWithLayerHide)) return;
        this.isShow = true;
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
            this.flyLayer(active.id);
            this.showLayer(active.id);
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteration(active);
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

GraphicClassifiedWebGL.staticData = data;
GraphicClassifiedWebGL.staticConfig = settings;
GraphicClassifiedWebGL.staticInteraction = interaction;
GraphicClassifiedWebGL.getConfigs = getConfigs;

export default GraphicClassifiedWebGL;
