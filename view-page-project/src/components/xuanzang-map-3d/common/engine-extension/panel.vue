<template>
    <w-collapse v-if="supported" class="engine-extension-panel" @change="onCollapse">
        <template #header>
            <span>引擎扩展参数</span>
            <w-switch :info="switchInfo" open="开启" close="关闭" @change="onEnabledChange" />
        </template>
        <div slot="content" @keydown.ctrl.s.capture.stop.prevent="saveCurrent" @keydown.meta.s.capture.stop.prevent="saveCurrent">
            <w-editor ref="parameterEditor" :info="editorInfo" :jsonString="false" @change="onDraftChange" />
            <p class="engine-extension-tip">扩展参数覆盖原面板，失焦或 Ctrl+S 保存。</p>
            <p v-if="model && model.busy" class="engine-extension-tip">正在保存…</p>
            <p v-if="model && model.error" role="alert" class="engine-extension-error">{{ model.error }}</p>
        </div>
    </w-collapse>
</template>
<script lang="ts">
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { supportedLayers, readExtension, parseParameters, mergeOptions } from "./options";
import { createParameterTemplate, hasSavedParameters } from "./templates";
import { ExtensionDraft, ExtensionValue } from "./draft";
@Component
export default class EngineExtensionPanel extends Vue {
    @Prop() info!: any;
    @Prop() getResponse!: Function;
    @Prop() saveEngineExtension!: Function;
    model: ExtensionDraft | null = null;
    loadedId = "";
    lastRequestedText: string | null = null;
    get supported() {
        return !!supportedLayers[this.info?.style?.base?.moduleName];
    }
    get switchInfo() {
        return { name: "enabled", type: "w-switch", value: this.model?.enabled || false };
    }
    get editorInfo() {
        return { name: "parameters", language: "json", type: "w-editor", value: this.model?.text || "{}" };
    }
    layerInstance() {
        const value = this.getResponse?.();
        return Array.isArray(value) ? value[0] : value;
    }
    @Watch("info", { immediate: true, deep: true })
    onInfoChange() {
        if (!this.supported) return;
        const id = this.info.id;
        const extension = readExtension(this.info.style);
        const stored = hasSavedParameters(extension);
        if (this.model && this.loadedId === id) {
            // Prop refreshes during save must not discard newer or invalid editor input.
            if (this.model.busy || !stored || JSON.stringify({ enabled: extension.enabled === true, parameters: extension.parameters }) === JSON.stringify(this.model.saved)) return;
            const text = this.currentText();
            if (text !== JSON.stringify(this.model.saved.parameters, null, 4)) return;
        }
        this.model?.dispose();
        this.loadedId = id;
        this.lastRequestedText = null;
        let parameters;
        try {
            const component: any = Vue.component(this.info.style.base.moduleName);
            parameters = stored
                ? parseParameters(extension.parameters)
                : createParameterTemplate(this.info.style.base.moduleName, component?.getConfigs?.(mergeOptions({}, this.info.style)), this.layerInstance()?.getEngineTemplateBase?.());
        } catch (error) {
            parameters = {};
            this.model = this.createDraft({ enabled: extension.enabled === true, parameters }, stored, id);
            this.model.text = typeof extension.parameters === "string" ? extension.parameters : JSON.stringify(extension.parameters ?? {});
            this.model.error = (error as Error).message;
            return;
        }
        this.model = this.createDraft({ enabled: extension.enabled === true, parameters }, stored, id);
    }
    createDraft(initial: ExtensionValue, stored: boolean, id: string) {
        return new ExtensionDraft(
            initial,
            async value => {
                const layer = this.layerInstance();
                if (!layer?.previewEngineExtension) throw new Error("请先加载当前地图图层，再开启扩展");
                await layer.previewEngineExtension(value);
            },
            async value => {
                if (id !== this.info.id) throw new Error("当前图层已切换");
                if (!this.saveEngineExtension) throw new Error("当前页面不支持保存图层参数");
                const style = mergeOptions({}, this.info.style);
                style.configuration = (style.configuration || []).filter((item: any) => item.name !== "engineExtension");
                style.configuration.push({
                    name: "engineExtension",
                    value: [
                        { name: "enabled", type: "w-checkbox", value: value.enabled },
                        { name: "parameters", type: "w-editor", value: value.parameters }
                    ]
                });
                await this.saveEngineExtension(style, id);
            },
            stored
        );
    }
    currentText(): string {
        return (this.$refs.parameterEditor as any)?.editor?.getValue() ?? this.model?.text ?? "{}";
    }
    saveCurrent() {
        this.lastRequestedText = this.currentText();
        return this.model?.save(this.lastRequestedText);
    }
    onDraftChange() {
        if (this.currentText() !== this.lastRequestedText) this.saveCurrent();
    }
    onEnabledChange(info: any) {
        this.lastRequestedText = this.currentText();
        return this.model?.save(this.lastRequestedText, info.value === true, info.value !== true);
    }
    onCollapse(open: boolean) {
        if (open) this.$nextTick(() => (this.$refs.parameterEditor as any)?.setStyle());
    }
    beforeDestroy() {
        this.model?.dispose();
    }
}
</script>
<style scoped>
.engine-extension-tip {
    margin: 0 0 10px;
    color: rgba(255, 255, 255, 0.45);
    font-size: 12px;
    line-height: 18px;
}
.engine-extension-error {
    margin: 8px 0 0;
    color: #ff7875;
    font-size: 12px;
}
</style>
