import { Component, Watch } from "vue-property-decorator";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { supportedLayers, readExtension, effectiveConfigKey } from "./options";
import { EngineExtensionRuntime } from "./runtime";
const runtimes = new WeakMap<object, EngineExtensionRuntime>();
const activeKeys = new WeakMap<object, string>();
@Component
export default class EngineExtensionLayer extends MapLayerBase {
    effectiveEngineName = "";
    engineError = "";
    get engineSceneID() {
        const map = (this as any).emap;
        const configured = map?.baseInfo?.configJson?.mapconfig?.sceneID;
        if (configured) return configured;
        const scenes = map?.getAllScene?.() || [];
        return scenes.length === 1 ? scenes[0]._id : undefined;
    }
    engineRuntime() {
        if (!runtimes.has(this)) {
            const vm = this as any;
            const descriptor = supportedLayers[vm.config?.base?.moduleName];
            runtimes.set(this, new EngineExtensionRuntime(vm.emap, this.engineSceneID, descriptor[2] + this.id));
        }
        return runtimes.get(this)!;
    }
    async createEngineLayer(method: string, options: any) {
        try {
            const runtime = this.engineRuntime();
            const handle = await runtime.create(method, options, readExtension((this as any).config));
            activeKeys.set(this, effectiveConfigKey((this as any).config));
            this.effectiveEngineName = runtime.name;
            this.engineError = "";
            return handle;
        } catch (error) {
            this.engineError = (error as Error).message;
            this.$message.error(this.engineError);
            throw error;
        }
    }
    getEngineTemplateBase() {
        return runtimes.get(this)?.base;
    }
    async previewEngineExtension(extension: any) {
        const runtime = this.engineRuntime();
        const options = await runtime.validate(runtime.base || {}, extension);
        return { options, source: extension.enabled ? "原图层参数 → 引擎扩展覆盖；sceneID 由地图管理" : "原图层参数（扩展已关闭）", hasData: !!runtime.base };
    }
    destroyEngineLayer() {
        return runtimes.get(this)?.destroy();
    }
    @Watch("config", { deep: true })
    refreshEngineConfig() {
        const vm = this as any;
        if (!runtimes.get(this)?.base || (this.isViewMode && !this.isShow)) return;
        const key = effectiveConfigKey(vm.config);
        if (activeKeys.get(this) === key) return;
        activeKeys.set(this, key);
        const refresh = supportedLayers[vm.config?.base?.moduleName]?.[1];
        if (refresh) Promise.resolve(vm[refresh]()).catch(() => undefined);
    }
    beforeDestroy() {
        runtimes
            .get(this)
            ?.destroy(true)
            .catch(error => console.error(error));
    }
}
