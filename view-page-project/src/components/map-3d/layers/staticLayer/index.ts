import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
declare const QueryTask: any;

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class StaticLayer extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上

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

    getStaticLayerName() {
        return this.replaceVar(this.options?.staticLayerName, false);
    }

    get mapClickEnabled() {
        return this.options?.mapClickEnabled;
    }

    get clickColor() {
        return this.options?.clickColor;
    }

    get developer() {
        return this.options?.developer;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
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

    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    paramInteraction: any = {};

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
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.emap.showLayer(this.getStaticLayerName());
        } else {
            this.emap.hideLayer(this.getStaticLayerName());
        }
        this.toggleClickState();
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
    //图层请求数据
    layerRequest() {
        // this.getData(this.data, this.paramInteraction);
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data);
    }

    layerShow() {
        // this.showActiveLayer();
        this.isShow = true;
        this.emap.showLayer(this.getStaticLayerName());
        this.toggleClickState();
    }
    layerHide() {
        // this.hideActiveLayer();
        this.isShow = false;
        this.emap.hideLayer(this.getStaticLayerName());
        this.toggleClickState();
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

    mapClickCallback(data: any) {
        // 正常返回结果如："114.132934570313,30.6101932525635"
        if (data) {
            if (data.coordinates && data.properties) {
                let featureInfo = {
                    ...data.properties,
                    x: data.coordinates.x,
                    y: data.coordinates.y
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

    toggleClickState() {
        const options = {
            layerName: this.getStaticLayerName(),
            clickColor: this.clickColor,
            clickCallback: this.mapClickCallback
        };
        if (this.mapClickEnabled) {
            if (this.isShow) {
                this.emap?.addModelClickEvent(options);
            } else {
                this.emap?.removeModelClickEvent();
            }
        }
    }

    // layerShowHide() {
    //     this.layerControl(!this.isShow);
    // }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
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
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

StaticLayer.staticData = data;
StaticLayer.staticConfig = settings;
StaticLayer.staticInteraction = interaction;
StaticLayer.getConfigs = getConfigs;

export default StaticLayer;
