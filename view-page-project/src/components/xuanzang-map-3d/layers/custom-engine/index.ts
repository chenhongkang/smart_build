import qs from "qs";
import { dispatchRows, dispatchGuard, supportsLayerInteraction, inboundActions } from "../../common/engine-extension/interaction";
import { mergeOptions } from "../../common/engine-extension/options";
import interactionTemplate from "./config/interaction.json";
import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep } from "lodash-es";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { getDynamicData, getStaticData, getInteraction, getmappingPara } from "@/common/utils/function";
import { EngineExtensionRuntime } from "../../common/engine-extension/runtime";
import { assertLayerMethod, customParameters, DataScope } from "../../common/engine-extension/custom";
import { parseParameters } from "../../common/engine-extension/options";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import "./index.scss";
const WithRender = require("./index.html");
interface State {
    scope: DataScope;
    runtime?: EngineExtensionRuntime;
    accepted: any;
    hasData: boolean;
    stopped: boolean;
    render: number;
    dirty: boolean;
}
const states = new WeakMap<object, State>();
interface Interactions {
    incoming: Array<{ id: string; fn: Function }>;
    handle: any;
    callback: any;
    windows: Set<string>;
    popups: Map<string, any>;
}
const interactions = new WeakMap<object, Interactions>();
@WithRender
@Component({})
class CustomEngineLayerXZ3d extends Mixins(MapLayerBase) {
    @Prop() config!: any;
    @Prop() emap!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => [] }) onInteraction!: any[];
    cardData: any = {};
    dataRequestStatus = "idle";
    renderStatus = "waitingData";
    engineError = "";
    interactionError = "";
    layerHandle: any = null;
    effectiveName = "";
    paramInteraction: any = {};
    get hide() {
        return !this.isShow;
    }
    get layerName() {
        return this.effectiveName || "wukong-custom-" + this.id;
    }
    state(): State {
        if (!states.has(this)) states.set(this, { scope: new DataScope(), accepted: {}, hasData: false, stopped: false, render: 0, dirty: true });
        return states.get(this) as State;
    }
    runtime() {
        const state = this.state();
        if (!state.runtime) {
            const scenes = this.emap?.getAllScene?.() || [];
            const scene = this.emap?.baseInfo?.configJson?.mapconfig?.sceneID || (scenes.length === 1 ? scenes[0]._id : "");
            state.runtime = new EngineExtensionRuntime(this.emap, scene, "wukong-custom-" + this.id);
        }
        return state.runtime;
    }
    cancelData() {
        this.state().scope.reset();
        this.$timer.clearInterval(this);
        this.state().runtime?.invalidate();
        this.state().render++;
    }
    @Watch("data", { immediate: true, deep: true })
    onData(value: any) {
        this.cancelData();
        this.state().hasData = false;
        this.state().dirty = true;
        this.setIsDynamicData(value?.type);
        if (!this.isViewMode && this.pageLayerRequest) {
            this.isShow = true;
            this.getData(value);
        } else if (this.isShow) this.getData(value);
    }
    @Watch("config", { deep: true })
    onConfig() {
        const state = this.state();
        state.dirty = true;
        if (state.hasData && this.isShow && this.dataRequestStatus !== "loading") this.renderAccepted();
    }
    getData(value: any = this.data, para: any = this.paramInteraction) {
        this.cancelData();
        const state = this.state();
        if (state.stopped || !this.isShow) return;
        const current = state.scope.capture();
        this.engineError = "";
        this.dataRequestStatus = "loading";
        if (value?.beControlled) {
            this.dataRequestStatus = "idle";
            this.renderStatus = "waitingData";
            return;
        }
        this.setIsDynamicData(value?.type);
        if (!this.isDynamicData) {
            try {
                this.accept(getStaticData(value, para, true, true), undefined, "success", current);
            } catch (error) {
                this.fail((error as Error).message, current);
            }
            return;
        }
        const host = new Proxy(this, {
            get: (target: any, key: string | symbol) => {
                if (key === "strictDataProcessing") return true;
                if (key === "isScopedDataCurrent") return () => current() && !state.stopped && this.isShow;
                if (key === "beginScopedDataRequest")
                    return () => {
                        if (!current() || state.stopped || !this.isShow) return () => false;
                        const request = state.scope.dispatch();
                        return () => current() && request() && !state.stopped && this.isShow;
                    };
                return Reflect.get(target, key);
            }
        });
        getDynamicData({ that: host, data: cloneDeep(value), para, cb: (result: any, response: any, status?: string) => this.accept(result, response, status, current) }).catch(error =>
            this.fail((error as Error).message, current)
        );
    }
    accept(result: any, response: any, status: string | undefined, current: () => boolean) {
        if (!current() || this.state().stopped || !this.isShow) return;
        if (status === "error") {
            this.fail(this.state().runtime?.handle ? "图层数据加载或处理失败，当前显示保留上次结果" : "图层数据加载或处理失败", current);
            return;
        }
        try {
            const parameters = parseParameters(result);
            this.cardData = parameters;
            this.responseData = response;
            this.state().accepted = parameters;
            this.state().hasData = true;
            this.dataRequestStatus = "success";
            this.renderAccepted();
        } catch (error) {
            this.fail((error as Error).message, current);
        }
    }
    fail(message: string, current: () => boolean = () => true) {
        if (!current() || this.state().stopped) return;
        this.engineError = message;
        this.dataRequestStatus = "error";
        this.renderStatus = "error";
    }
    async renderAccepted() {
        const state = this.state();
        if (!state.hasData || state.stopped || !this.isShow) return;
        const revision = ++state.render;
        const current = () => revision === state.render && !state.stopped;
        state.runtime?.invalidate();
        try {
            const { api, parameters } = getConfigs(this.config);
            assertLayerMethod(this.emap, api);
            const options = customParameters(parameters, state.accepted);
            this.renderStatus = "creating";
            const runtime = this.runtime();
            await runtime.setVisible(true);
            if (!current()) return;
            const handle = await runtime.create(api, {}, { enabled: true, parameters: options }, () => this.unbindEngineInteractions());
            if (!current()) return;
            state.dirty = false;
            this.layerHandle = handle;
            this.effectiveName = runtime.name;
            this.bindLayerInteractions(handle, api);
            this.init = true;
            this.engineError = "";
            this.renderStatus = this.isShow ? "ready" : "hidden";
        } catch (error) {
            if (current()) {
                this.engineError = (error as Error).message;
                this.renderStatus = "error";
            }
        }
    }
    async layerControl(active: boolean) {
        this.isShow = active;
        if (!active) {
            this.cancelData();
            this.clearInteractionWindows();
            this.renderStatus = "hidden";
            if (this.needReload()) {
                this.unbindEngineInteractions();
                await this.state().runtime?.destroy();
                this.layerHandle = null;
                this.init = false;
            } else await this.state().runtime?.setVisible(false);
        } else {
            const runtime = this.state().runtime;
            if (runtime) await runtime.setVisible(true);
            if (runtime?.handle && this.state().hasData && !this.needReload()) {
                if (this.state().dirty) await this.renderAccepted();
                else this.renderStatus = "ready";
                if (this.isDynamicData && this.data.refreshEnable) this.getData();
            } else this.getData();
        }
    }
    layerRequest() {
        this.isShow = true;
        this.getData();
    }
    layerShow() {
        return this.layerControl(true);
    }
    layerHide() {
        return this.layerControl(false);
    }
    layerShowHide() {
        return this.layerControl(!this.isShow);
    }
    layerReset() {
        this.paramInteraction = {};
        if (this.isShow) this.getData();
    }
    layerParam(value: any) {
        this.cancelData();
        this.isShow = true;
        const current = this.state().scope.capture();
        try {
            this.accept(getStaticData({ ...this.data, beControlled: true }, value, true, true), undefined, "success", current);
        } catch (error) {
            this.fail((error as Error).message, current);
        }
    }
    interactionState(): Interactions {
        if (!interactions.has(this)) interactions.set(this, { incoming: [], handle: null, callback: null, windows: new Set(), popups: new Map() });
        return interactions.get(this) as Interactions;
    }
    unbindIncoming() {
        const state = this.interactionState();
        for (const item of state.incoming) this.$bus.$off(item.id, item.fn, this);
        state.incoming = [];
    }
    @Watch("onInteraction", { deep: true })
    subscribeInteractions() {
        this.unbindIncoming();
        const ids = new Set([this.id, ...(this.onInteraction || []).map(item => item.id)].filter(Boolean));
        for (const id of ids) {
            const fn = (value: any, other: any, trace: any) => {
                try {
                    dispatchGuard(this.id, trace, () => {
                        if (id === this.id && typeof value === "boolean") {
                            this.switchLogic = other?.switchLogic || this.switchLogic;
                            this.paramInteraction = {};
                            this.layerControl(value).catch(error => (this.interactionError = (error as Error).message));
                            return;
                        }
                        const rows = (this.onInteraction || []).filter(item => item.id === id);
                        for (const row of rows) {
                            const action = other?.layerOnType || row.layerDownstreamAction;
                            if (!inboundActions.includes(action)) throw new Error("不支持的图层交互动作：" + action);
                            this.paramInteraction = mergeOptions(this.paramInteraction, Array.isArray(value) ? { data: value } : value || {});
                            const result = (this as any)[action](value);
                            Promise.resolve(result).catch(error => (this.interactionError = (error as Error).message));
                        }
                    });
                } catch (error) {
                    this.interactionError = (error as Error).message;
                }
            };
            this.$bus.$on(id, fn, this);
            this.interactionState().incoming.push({ id, fn });
        }
    }
    @Watch("interaction", { deep: true })
    refreshLayerInteractions() {
        if (this.layerHandle) this.bindLayerInteractions(this.layerHandle, getConfigs(this.config).api);
    }
    unbindEngineInteractions() {
        const state = this.interactionState();
        if (state.handle && state.callback) {
            try {
                state.handle.unBindEvent("LEFT_CLICK", state.callback);
            } catch (error) {
                console.error(error);
            }
        }
        state.handle = null;
        state.callback = null;
    }
    bindLayerInteractions(handle: any, api: string) {
        this.unbindEngineInteractions();
        this.interactionError = "";
        if (!(this.interaction?.value || []).some((row: any) => row.interactionEnable && row.event === "click")) return;
        if (!supportsLayerInteraction(api, handle, "click") || typeof handle.bindEvent !== "function") {
            this.interactionError = "当前接口的点击联动能力未确认：" + api;
            return;
        }
        const callback = (payload: any) => this.onEngineClick(payload);
        try {
            handle.bindEvent("LEFT_CLICK", callback);
        } catch (error) {
            this.interactionError = (error as Error).message || "图层点击事件绑定失败";
            return;
        }
        this.interactionState().handle = handle;
        this.interactionState().callback = callback;
    }
    onEngineClick(payload: any) {
        if (this.state().stopped || !this.isShow) return;
        try {
            dispatchRows(
                this.interaction?.value || [],
                payload,
                {
                    matches: (row: any, data: any) => getInteraction(row.interactionEnable, row, data),
                    convert: (data: any, row: any) => getmappingPara(data, row, true),
                    send: (row: any, data: any, trace: string[]) => {
                        if (row.action === "popup") {
                            this.$popup.open(row, data, qs.stringify(data));
                            this.interactionState().popups.set(row.id, row);
                        } else {
                            this.$bus.$emit(row.id, data, row.action === "infoWindow" ? (this as any).infoWindowData : undefined, trace);
                            if (row.action === "infoWindow") this.interactionState().windows.add(row.id);
                        }
                    }
                },
                this.id
            );
        } catch (error) {
            this.interactionError = (error as Error).message;
        }
    }
    clearInteractionWindows() {
        const state = this.interactionState();
        state.windows.forEach(id => this.$bus.$emit(id));
        state.popups.forEach(row => this.$popup.close(row));
        state.windows.clear();
        state.popups.clear();
    }
    async layerFocus(value: any = this.paramInteraction) {
        const handle = this.layerHandle;
        if (!handle || !supportsLayerInteraction(getConfigs(this.config).api, handle, "focus")) throw new Error("当前图层不支持要素聚焦");
        const ids = value?.id ?? this.paramInteraction?.id;
        if (ids === undefined || ids === null) throw new Error("要素聚焦需要 id 参数");
        await handle.focus({ id: Array.isArray(ids) ? ids : [ids] });
    }
    created() {
        this.subscribeInteractions();
    }
    beforeDestroy() {
        this.unbindIncoming();
        this.unbindEngineInteractions();
        this.clearInteractionWindows();
        this.cancelData();
        this.state().stopped = true;
        this.state()
            .runtime?.destroy(true)
            .catch(error => console.error(error));
    }
    static staticInteraction = interactionTemplate;
    static staticConfig: any;
    static staticData: any;
    static getConfigs = getConfigs;
}
CustomEngineLayerXZ3d.staticConfig = settings;
CustomEngineLayerXZ3d.staticData = data;
export default CustomEngineLayerXZ3d;
