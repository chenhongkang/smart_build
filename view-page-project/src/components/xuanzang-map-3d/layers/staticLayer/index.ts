import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class StaticLayerXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteraction: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    layerHandle: any;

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

    get zoom() {
        return this.options?.zoom;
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
        this.layerHandle?.hide();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    paramInteraction: any = {};

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.layerHandle?.show();
            }
        } else {
            this.getData(this.data);
        }
    }
    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.layerHandle?.hide();
    }

    async layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            await this.layerHandle?.show();
            if (this.zoom) this.layerHandle?.zoom();
        } else {
            await this.layerHandle?.hide();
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
        let ids = [active.id];
        if (typeof active.id == "string") ids = active.id.split(",");
        this.emap.focus({ layerName: this.staticLayerName, id: ids, zoom: true });
    }

    layerInteraction(active: any) {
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
            this.needInteraction = true;
            this.getData(this.data, this.paramInteraction);
            return;
        }
        this.layerActive(active);
    }
    //图层请求数据
    layerRequest() {
        this.filterString = this.paramInteraction?.filterString ?? "";
        this.getData(this.data);
    }

    layerShow() {
        this.isShow = true;
        this.layerHandle?.show();
        this.toggleClickState();
    }
    layerHide() {
        this.isShow = false;
        this.layerHandle?.hide();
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
        if (data) {
            const { geoPos, properties } = data;
            if (geoPos && properties) {
                let featureInfo = {
                    ...properties,
                    x: geoPos.longitude,
                    y: geoPos.latitude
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
        if (!this.mapClickEnabled) return;
        if (this.isShow) {
            this.layerHandle?.bindEvent("LEFT_CLICK", this.mapClickCallback);
        } else {
            this.layerHandle?.unBindEvent("LEFT_CLICK", this.mapClickCallback);
            this.layerHandle?.blur();
        }
    }

    /**
     * 在 `created()` 通过 `emap.getLayer()` 获取静态图层 `layerHandle` 后，将当前组件的 `isShow` 状态同步到 NMap 静态图层句柄。
     * 该方法只负责句柄就绪后的显隐状态同步，实际同步逻辑复用 `layerControl(this.isShow)`，以沿用已有的 show、hide、zoom 和点击状态处理。
     * 调用方应在 `this.layerHandle` 完成赋值后调用；如果句柄为空会直接 return，不负责获取、create、destroy 或替换静态图层资源。
     * `layerControl(this.isShow)` 会设置 `this.isShow`，并异步调用 `layerHandle.show()` 或 `layerHandle.hide()`；显示且 `zoom` 为真时可能调用 `layerHandle.zoom()`。
     * 随后会通过 `toggleClickState()` 绑定或解绑 LEFT_CLICK 事件，隐藏时还会触发 `blur()`，这些都是本次同步带来的副作用。
     * 当前实现不 catch `layerControl()` 或底层 `layerHandle` API 的异常，也没有 await 或 return 其 Promise；异步失败会表现为 Promise rejection，不会被包装成本方法的同步异常。
     */
    private syncLayerHandleVisibleState() {
        if (!this.layerHandle) return;
        this.layerControl(this.isShow);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteraction(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.needInteraction = false;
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

    async created() {
        this.onEventBus();
        if (!this.emap) return;
        if (!this.staticLayerName) return;
        this.layerHandle = await this.emap.getLayer(this.staticLayerName, this.emap.baseInfo?.configJson?.mapconfig?.sceneID);
        this.syncLayerHandleVisibleState();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

StaticLayerXZ3d.staticData = data;
StaticLayerXZ3d.staticConfig = settings;
StaticLayerXZ3d.staticInteraction = interaction;
StaticLayerXZ3d.getConfigs = getConfigs;

export default StaticLayerXZ3d;
