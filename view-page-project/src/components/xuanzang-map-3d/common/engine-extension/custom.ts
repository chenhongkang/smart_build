import { mergeOptions, parseParameters } from "./options";
export function assertLayerMethod(map: any, method: string) {
    if (
        typeof method !== "string" ||
        !/^[a-z][a-zA-Z0-9]*$/.test(method) ||
        Object.prototype.hasOwnProperty.call(Object.prototype, method) ||
        /^(get|set|add|remove|delete|destroy|release|clear|show|hide|fly|zoom|look|bind|unBind|enable|disable|focus|blur|capture|switch|createScene|update|expand|restore|activate|enter|exit|unlock|lock|on[A-Z]|measure|draw|execute)/.test(
            method
        ) ||
        [
            "constructor",
            "then",
            "isReady",
            "apiTest",
            "sceneExecutor",
            "dualScreenLinkage",
            "splitView",
            "weather",
            "sceneTransition",
            "sceneTime",
            "terrain",
            "terrainExaggeration",
            "firstPersonView",
            "fixedPointOrbit",
            "modelOrbitControls",
            "surfaceTranslucency",
            "globeEvent",
            "boxZoom",
            "flowAnalysisToggle",
            "createBimClipping",
            "screenshot"
        ].includes(method)
    ) {
        throw new Error("该接口不属于可调用的图层创建接口");
    }
    if (typeof map?.[method] !== "function") throw new Error("当前引擎不存在图层接口：" + method);
}
export function customParameters(fixed: any, processed: any) {
    return mergeOptions(parseParameters(fixed), parseParameters(processed));
}
export class DataScope {
    private epoch = 0;
    private sequence = 0;
    reset() {
        this.epoch++;
        this.sequence++;
    }
    capture() {
        const epoch = this.epoch;
        return () => epoch === this.epoch;
    }
    dispatch() {
        const current = this.capture();
        const sequence = ++this.sequence;
        return () => current() && sequence === this.sequence;
    }
}
