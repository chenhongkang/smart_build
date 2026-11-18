import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, isArray, filter, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import heatOption from "./config/unity-heat-map-options.json";
import HeatMapLegenedUnity from "./legend";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { HeatMapLegenedUnity }
};

@WithRender
@Component(componentOpts)
class HeatMapUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    showLegend: boolean = false;
    paramInteraction: any = {};

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get heatOpt() {
        return this.config && getConfigs(this.config)?.heatOpt;
    }
    get heatLayerName() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get topPointStyle() {
        return this.config && getConfigs(this.config)?.topPointStyle;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get topGraphicLayerName() {
        return `${this.layerName}-top-graphic`;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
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
        if (!isEmpty(nv)) {
            this.showHeatImage();
        }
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

    clickCb(featureInfo: any) {
        let point = { ...featureInfo[0], ...featureInfo[1] };
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    showHeatImage() {
        if (!this.id) return;
        this.emap.clearLayer(this.layerName);
        const { zoom, clear } = this.common;
        const options = { ...this.heatOpt };
        const info = {
            data: cloneDeep(this.cardData),
            options
        };
        this.showLegend = true;
        //this.emap.showHeatImage3D(info, zoom, clear, { layerID: this.layerName }, null);
        //新接口
        let opt = cloneDeep(heatOption);
        opt.dataSettings.data = info.data;
        opt.type = this.heatOpt.clampStyle;
        opt.opacity = this.heatOpt.opacity;
        opt.areaSize = this.heatOpt.areaSize;
        opt.color = this.heatOpt.gradient;
        opt.layerName = this.layerName;
        opt.typeSettings = {
            stretchHeight: this.heatOpt.weightHeight,
            density: this.heatOpt.voxelNum, // 密度，越大，像素个数，则柱子越多
            size: this.heatOpt.voxelSize,
            useFixedHeatScale: this.heatOpt.useFixedHeatScale ?? false,
            heatMax: this.heatOpt.heatMax ?? 1,
            heatGamma: this.heatOpt.heatGamma ?? 1
        };
        opt.zoom = this.common.zoom; // this.heatOpt.zoom; //渲染后缩放至热力图层
        this.emap.HeatMap(opt).then(
            function(data: any) {
                //console.log("热力绘制完成回调---");
                //console.log(data);
            },
            function(data: any) {
                console.log("热力绘制失败回调---");
                console.log(data);
            }
        );
        this.init = true;
    }

    dealData(topData: any[]) {
        let tdata: Array<any> = cloneDeep(topData);
        return tdata.map((item: any) => {
            let fieldArr = this.topPointStyle.matchField.split(".");
            let textValue = cloneDeep(item);
            for (let i = 1; i < fieldArr.length; i++) {
                textValue = textValue[fieldArr[i]];
            }
            return { ...item, textValue };
        });
    }

    // hth 游戏引擎热力暂时不支持点击事件
    bindEvents() {
        if (!this.topPointStyle?.enabled) return;
        this.emap.bindEvent("showHeatImage3DCallback", ({ args }: any) => {
            if (!args) return;
            const dmdata = this.dealData(args[0]);
            this.emap.drawPoints(this.topGraphicLayerName, dmdata, { textStyle: this.topPointStyle });
        });
        this.emap.bindEvent(`showMultiObjectCurrentPositionClick${this.topGraphicLayerName}`, (info: any) => {
            this.clickCb(info?.args);
        });
    }
    // hth 游戏引擎热力暂时不支持点击事件
    removeBindEvents() {
        this.emap.removeEventBind("showHeatImage3DCallback");
        this.emap.removeEventBind(`showMultiObjectCurrentPositionClick${this.topGraphicLayerName}`);
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
                this.showLegend = true;
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.showLegend = false;
    }
    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        if (typeof awaken !== "undefined" && awaken == "close" && !this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.showLegend = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.showLegend = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(data: Array<any>) {
        this.getCardDataStatic(this.data, data);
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
                    this.onInterationBus(info, other, item);
                },
                this
            );
        });
    }

    onInterationBus(info: any, other: any, item: any) {
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
        }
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

HeatMapUnity.staticData = data;
HeatMapUnity.staticConfig = settings;
HeatMapUnity.getConfigs = getConfigs;

export default HeatMapUnity;
