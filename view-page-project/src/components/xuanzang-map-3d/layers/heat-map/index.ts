import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, forEach, filter, isArray, mergeWith } from "lodash-es";
import { getInteraction, getStaticData } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import HeatMapLegend from "./legend";
import MapLayerBase from "../../common/engine-extension/mixin";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { HeatMapLegend }
};

@WithRender
@Component(componentOpts)
class HeatMapXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    showLegend: boolean = false;
    paramInteraction: any = {};
    layerHandle: any;

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get heatOpt() {
        return this.config && getConfigs(this.config)?.heatOpt;
    }

    get layerName() {
        return this.effectiveEngineName || `wukong-${this.id}`;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    /**
     * 同步热力图图例的运行态显示开关，根据调用方传入的 `active` 与配置态 `this.common?.showLegend === true` 计算组件内的 `showLegend`。
     * 该状态用于配合 `index.html` 中的 `common?.showLegend && showLegend` 条件控制 `HeatMapLegend` 是否渲染。
     * @param active 当前图层运行态是否允许展示图例。调用方应传入 `this.isShow`、明确的 `true/false`，或 `this.init && this.isShow`；
     * 当图层未初始化、被隐藏、清理或销毁时应传入 `false`，避免配置允许显示时误挂载图例。
     * `this.common` 来源于 `getConfigs(this.config)?.common`，`common.showLegend` 只有严格为 `true` 时才允许显示图例；
     * 历史字符串配置已由 `get-config.ts` 规范化为 boolean，本方法不负责二次解析或修正配置。
     * 本方法的直接副作用是写入 `this.showLegend`，从而间接影响 `HeatMapLegend` 的挂载/卸载；
     * 不会调用 `emap.heatmap()`，不会 show、hide 或 destroy 热力图句柄，也不会清理定时器或重新拉取数据。
     * 当前实现不显式抛错且不捕获异常；如果读取 `this.common` 时 `getConfigs(this.config)` 因异常配置抛错，异常会按 getter 访问的现有行为向上传播。
     * `common` 为空时通过可选链路按 `false` 处理，不抛同步异常。
     * @returns 无返回值，只通过副作用更新组件状态。
     */
    syncLegendState(active: boolean) {
        this.showLegend = active && this.common?.showLegend === true;
    }

    /**
     * 响应热力图 `config` 的深度变化，重新同步图例显示状态，使编辑面板切换图例显示/隐藏或调整图例配置后，运行态图例开关与最新配置一致。
     * 该方法由 vue-property-decorator 的 `@Watch("config", { deep: true })` 自动触发，没有显式业务参数，也不直接接收新旧配置值；
     * 它通过 `this.config` 与 `this.common` getter 读取由 `getConfigs()` 规范化后的最新 `common.showLegend`。
     * 配置变化只在图层已经初始化且当前处于显示态时允许图例显示，因此传给 `syncLegendState()` 的 active 固定为 `this.init && this.isShow`；
     * 即使 `config` 允许显示图例，只要图层未初始化或已隐藏，`showLegend` 仍会被同步为 `false`。
     * 本方法唯一直接副作用是调用 `syncLegendState()` 更新 `this.showLegend`，进而影响 `HeatMapLegend` 渲染；
     * 不主动重建热力图图层，不重新请求数据，不修改 `layerHandle`，也不改变 `isShow` 或 `init`。
     * 当前实现不捕获 `syncLegendState()` 或 `getConfigs(this.config)` 可能产生的异常；异常会按 Vue watcher 的现有错误处理链路暴露，不会在本方法中吞掉或包装。
     * @returns 无返回值，只通过副作用更新组件状态。
     */
    @Watch("config", { deep: true })
    onConfigChange() {
        this.syncLegendState(this.init && this.isShow);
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

    async showHeatImage() {
        if (!this.id) return;

        const data = cloneDeep(this.cardData);
        const { dataSettings, ...rest } = this.heatOpt || {};
        const opt = { dataSettings: { data, ...dataSettings }, ...rest, layerName: this.layerName };
        this.layerHandle = await this.createEngineLayer("heatmap", opt);
        if (this.common.zoom) {
            this.layerHandle?.zoom();
        }
        if (!this.isViewMode) {
            this.isShow = true;
        }
        this.init = true;
        this.syncLegendState(this.isShow);
    }

    clear() {
        this.destroyEngineLayer();
        this.syncLegendState(false);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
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
        if (this.needReload()) {
            this.destroyEngineLayer();
        } else {
            this.layerHandle?.hide();
        }
        this.syncLegendState(false);
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.syncLegendState(active);
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 图层交互
    layerInteraction(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        // 交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        if (typeof awaken !== "undefined" && awaken == "close" && !this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.syncLegendState(true);
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.syncLegendState(false);
        this.destroyEngineLayer();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") {
                        // 菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteraction(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInteractionBus(info, other, item);
                },
                this
            );
        });
    }

    onInteractionBus(idata: any, other: any, item: any) {
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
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

HeatMapXZ3d.staticData = data;
HeatMapXZ3d.staticConfig = settings;
HeatMapXZ3d.getConfigs = getConfigs;

export default HeatMapXZ3d;
