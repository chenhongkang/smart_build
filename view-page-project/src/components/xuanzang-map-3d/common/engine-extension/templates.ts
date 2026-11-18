import { isPlain, mergeOptions } from "./options";
export function hasSavedParameters(extension: any): boolean {
    return Object.prototype.hasOwnProperty.call(extension || {}, "parameters") && extension.parameters !== undefined;
}
function safeStyle(value: any): any {
    if (Array.isArray(value)) {
        const items = value.map(safeStyle);
        return items.some(item => item === undefined) ? undefined : items;
    }
    if (isPlain(value)) {
        const result: any = {};
        Object.keys(value).forEach(key => {
            if (/token|password|secret|authorization|signature|url|uri|texture|image|layerName|sceneID|groupNames/i.test(key) || ["data", "id", "constructor", "prototype", "__proto__"].includes(key))
                return;
            const item = safeStyle(value[key]);
            if (item !== undefined) result[key] = item;
        });
        return result;
    }
    if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
    if (typeof value === "string" && (/^(https?:|data:|blob:)/i.test(value) || value.startsWith("/"))) return undefined;
    return value === null || ["string", "boolean"].includes(typeof value) ? value : undefined;
}
export function createParameterTemplate(moduleName: string, normalized: any, current?: any): any {
    const converted = normalized?.opt || normalized?.heatOpt || normalized?.options || (moduleName === "ModelXZ3d" ? { advSettings: normalized?.advSettings } : {});
    const source = mergeOptions(current || {}, converted || {});
    const selected: any = {};
    for (const key of ["advSettings", "styleSettings", "styleMapping", "clusterOptions", "combinedMarkerStyle", "combinedOutlineStyle", "visibilitySettings"]) {
        if (source[key] !== undefined) selected[key] = source[key];
    }
    if (moduleName === "WmsXZ3d") {
        Object.assign(selected, {
            tilingSchemeType: source.tilingSchemeType || "Geographic",
            minimumLevel: source.minimumLevel ?? 0,
            maximumLevel: source.maximumLevel ?? 24,
            tileWidth: source.tileWidth ?? 256,
            tileHeight: source.tileHeight ?? 256
        });
    }
    return safeStyle(selected);
}
