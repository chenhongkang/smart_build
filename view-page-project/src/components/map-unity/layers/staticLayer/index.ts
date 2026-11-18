import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getDynamicData, getStaticData, getInteraction, getmappingPara, compareLowerCase, getstringifyPara } from "@/common/utils/function";
import { BimControlPanel } from "./bim-control-panel";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import "./index.scss";

declare const QueryTask: any;

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { BimControlPanel }
};

@WithRender
@Component(componentOpts)
class StaticLayerUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

    showBIMControlPanel = false; // 是否显示BIM模型控制菜单
    panelTop: number = 40;
    panelLeft: number = 40;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get staticLayerName() {
        return this.options?.staticLayerName;
    }

    get mapClickEnabled() {
        return this.options?.mapClickEnabled;
    }

    get developer() {
        return this.options?.developer?.code;
    }

    get other() {
        return this.options?.other;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {}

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

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clear() {
        this.clearOther();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (!this.developer?.staticClickEnabled) {
            this.emap?.stopIdentify();
        } else {
            this.emap?.identifyPart(false, undefined, this.staticLayerName);
        }
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    showActiveLayer() {
        if (this.init) {
            this.emap.showLayer(this.layerName);
        } else {
            this.getData(this.data);
        }
    }

    layerControl(active: boolean) {
        if (!active) {
            this.clearOther();
        }
        this.isShow = active;
        if (this.staticLayerName && (!this.developer?.staticClickEnabled || this.developer?.showAndClick)) {
            if (active) this.emap.showLayer(this.staticLayerName);
            else this.emap.hideLayer(this.staticLayerName);
        }
        this.toggleClickState();
        this.toggleBIMState();
    }

    layerActive(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            this.showActiveLayer();
        }
        active = active ? active : this.paramInteraction;
        if (!this.init) console.log(`${this.layer.name}图层未加载`);
        let config = { type: "active", zoom: true };
        let keyFieldName = active?.filterKey ?? this.keyFieldName;
        let ids = [active.id];
        if (typeof active.id == "string") ids = active.id.split(",");
        // this.interactive && (config = { ...config, ...this.interactive });
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    layerInteration(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            return;
        }
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.paramInteraction.id) {
            this.layerActive(this.paramInteraction);
        } else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.getData(this.data);
        }
    }

    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        // 图层未初始化时，不会触发聚焦动作，转而进行图层数据获取初始化
        if (!this.init && this.paramInteraction?.id) {
            this.needInteration = true;
            this.getData(this.data, this.paramInteraction);
            return;
        }
        // this.layerInteration(active);
        this.layerActive(active);
    }

    layerShow() {
        this.isShow = true;
        this.emap.showLayer(this.staticLayerName);
        this.toggleClickState();
        this.toggleBIMState();
    }
    layerHide() {
        this.isShow = false;
        this.emap.hideLayer(this.staticLayerName);
        this.toggleClickState();
        this.toggleBIMState();
    }

    //图层恢复初始状态
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filterString = "";
        //设置为未加载
        this.init = false;
        this.layerControl(this.isShow);
    }

    activeInteraction(featureInfo: any) {
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));

        if (this.other?.isClickCenter === "autoCenter" && featureInfo?.x && featureInfo?.y) {
            this.emap.centerAndZoom(featureInfo.x, featureInfo.y, undefined, undefined, undefined, { auto: false });
        }
    }

    staticClickCallback(attr: string, lonlat: string, partCode: string) {
        if (typeof attr === "string" && typeof lonlat === "string") {
            let [lon, lat, height] = lonlat.split(",");
            if (lon && lat && height) {
                const featureInfo = {
                    x: Number(lon.trim()),
                    y: Number(lat.trim()),
                    z: Number(height.trim()),
                    ...JSON.parse(attr)
                };
                this.activeInteraction(featureInfo);
            }
        }
    }

    mapClickCallback(str: any) {
        // 正常返回结果如："114.132934570313,30.6101932525635"
        if (typeof str === "string") {
            let [lon, lat] = str.split(",");
            if (lon && lat) {
                let featureInfo = {
                    x: lon.trim(),
                    y: lat.trim()
                };
                this.activeInteraction(featureInfo);
            }
        }
    }

    toggleClickState() {
        if (this.mapClickEnabled) {
            if (!this.developer?.staticClickEnabled) {
                if (this.isShow) {
                    this.emap?.startIdentify(this.mapClickCallback);
                } else {
                    this.emap?.stopIdentify();
                }
            } else {
                if (this.isShow) {
                    this.emap?.identifyPart(true, this.staticClickCallback, this.staticLayerName);
                } else {
                    this.emap?.identifyPart(false, undefined, this.staticLayerName);
                }
            }
        }
    }
    // bim控制面板切换开关
    toggleBIMState() {
        const layerType = this.developer?.layerType;
        if (layerType === "BIM") {
            if (this.isShow) {
                console.log("开启bim选择");
                this.showBIMControlPanel = true;
            } else {
                console.log("关闭bim选择");
                this.showBIMControlPanel = false;
            }
        }
    }

    // 子组件中点击楼层时触发的函数
    selectFloor(floorDetail: any) {
        console.log("selectFloor");
        this.activeInteraction(floorDetail);
    }

    // layerShowHide() {
    //     this.layerControl(!this.isShow);
    // }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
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
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
        this.panelLeft = this.developer?.panelLeft ?? 40;
        this.panelTop = this.developer?.panelTop ?? 40;
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

StaticLayerUnity.staticData = data;
StaticLayerUnity.staticConfig = settings;
StaticLayerUnity.staticInteraction = interaction;
StaticLayerUnity.getConfigs = getConfigs;

export default StaticLayerUnity;
