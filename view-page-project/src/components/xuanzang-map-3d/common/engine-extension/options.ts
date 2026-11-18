export const supportedLayers: any = {
    ModelXZ3d: ["model", "showModel3D", "wukong-Model-"],
    HeatMapXZ3d: ["heatmap", "showHeatImage", "wukong-"],
    LineXZ3d: ["line", "renderLine", "wukong-Line-"],
    ClassifiedGraphicXZ3d: ["marker", "showMultiObjectCurrentPosition", "wukong-"],
    GridXZ3d: ["region", "showGrid", "wukong-"],
    WallXZ3d: ["wall", "showWall", "wukong-Wall-"],
    WmsXZ3d: ["wms", "addWmsLayer", "wukong-"]
};
export function isPlain(value: any): boolean {
    return value !== null && typeof value === "object" && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function copy(value: any, depth = 0): any {
    if (depth > 64) throw new Error("参数嵌套不能超过 64 层");
    if (Array.isArray(value)) return value.map(item => copy(item, depth + 1));
    if (!isPlain(value)) return value;
    const result: any = {};
    Object.keys(value).forEach(key => {
        if (["__proto__", "prototype", "constructor"].includes(key)) throw new Error("参数包含不允许的字段：" + key);
        result[key] = copy(value[key], depth + 1);
    });
    return result;
}
export function mergeOptions(base: any, extra: any): any {
    if (!isPlain(base) || !isPlain(extra)) throw new Error("引擎参数必须是 JSON 对象");
    const result = copy(base);
    const safe = copy(extra);
    Object.keys(safe).forEach(key => {
        result[key] = isPlain(safe[key]) && isPlain(result[key]) ? mergeOptions(result[key], safe[key]) : safe[key];
    });
    return result;
}
export function readExtension(config: any): any {
    const group = config?.configuration?.find((item: any) => item.name === "engineExtension");
    const values = group?.value;
    if (Array.isArray(values)) return values.reduce((result: any, item: any) => ({ ...result, [item.name]: item.value }), {});
    return values || { enabled: false };
}
export function parseParameters(value: any): any {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!isPlain(parsed)) throw new Error("引擎参数必须是 JSON 对象，不能是数组或 null");
    return copy(parsed);
}
export function compileOptions(base: any, extension: any, defaultName: string, sceneID: string): any {
    const result = mergeOptions({ ...base, layerName: defaultName }, extension?.enabled ? parseParameters(extension.parameters) : {});
    if (typeof result.layerName !== "string" || !result.layerName.trim()) throw new Error("layerName 必须是非空字符串");
    if (!sceneID) throw new Error("无法确定图层所属场景");
    result.sceneID = sceneID;
    return result;
}
export function previewOptions(value: any): string {
    const seen = new WeakSet();
    return JSON.stringify(
        value,
        (key, item) => {
            if (/token|authorization|password|secret|signature/i.test(key)) return "[已隐藏]";
            if (typeof item === "function") return "[函数]";
            if (item && typeof item === "object") {
                if (seen.has(item)) return "[重复引用]";
                seen.add(item);
            }
            if (typeof item === "string" && /^https?:/.test(item)) return item.replace(/([?&](?:token|key|signature|password)=[^&]*)/gi, "[已隐藏]");
            return item;
        },
        2
    );
}

export function effectiveConfigKey(config: any): string {
    const extension = readExtension(config);
    return JSON.stringify({
        ...config,
        configuration: (config?.configuration || []).filter((item: any) => item.name !== "engineExtension"),
        engineExtension: extension.enabled ? extension.parameters : null
    });
}
