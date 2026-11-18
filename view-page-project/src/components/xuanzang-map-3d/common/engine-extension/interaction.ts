import { isPlain } from "./options";
export const inboundActions = ["layerShow", "layerHide", "layerShowHide", "layerRequest", "layerReset", "layerParam", "layerFocus"];
const clickApis = new Set(["marker", "line", "region", "tileset", "wms"]);
const focusApis = new Set(["marker", "line", "region", "tileset"]);
export function supportsLayerInteraction(api: string, handle: any, action: "click" | "focus") {
    const declared = handle?.capabilities;
    if (isPlain(declared) && Array.isArray(declared[action === "click" ? "events" : "actions"]))
        return declared[action === "click" ? "events" : "actions"].includes(action === "click" ? "LEFT_CLICK" : "focus");
    return (action === "click" ? clickApis : focusApis).has(api);
}
export function eventData(value: any, ancestors = new Set<any>(), depth = 0): any {
    if (depth > 16) throw new Error("交互事件数据层级过深");
    if (value === null || ["string", "boolean"].includes(typeof value)) return value;
    if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
    if (!value || typeof value !== "object" || ancestors.has(value)) return undefined;
    if (!Array.isArray(value) && !isPlain(value)) {
        if (["x", "y"].every(key => typeof value[key] === "number")) return { x: value.x, y: value.y, ...(typeof value.z === "number" ? { z: value.z } : {}) };
        return undefined;
    }
    ancestors.add(value);
    const result: any = Array.isArray(value) ? [] : {};
    if (Object.keys(value).length > 10000) throw new Error("交互事件数据过大");
    for (const key of Object.keys(value)) {
        if (["__proto__", "constructor", "prototype"].includes(key)) continue;
        const item = eventData(value[key], ancestors, depth + 1);
        if (item !== undefined) result[key] = item;
    }
    ancestors.delete(value);
    return result;
}
let activeTrace: string[] = [];
export function dispatchGuard(owner: string, trace: any, action: (chain: string[]) => void) {
    const chain: string[] = Array.isArray(trace) ? trace : activeTrace;
    if (chain.includes(owner) || chain.length >= 16) throw new Error("已阻止重复的图层交互循环");
    const previous = activeTrace;
    activeTrace = [...chain, owner];
    try {
        action(activeTrace);
    } finally {
        activeTrace = previous;
    }
}
export function dispatchRows(rows: any[], raw: any, tools: any, owner: string) {
    const payload = eventData(raw);
    if (payload === undefined) throw new Error("图层事件未提供可序列化的业务数据");
    dispatchGuard(owner, undefined, chain => {
        const errors: string[] = [];
        for (const row of rows || []) {
            if (!row?.id || row.event !== "click" || !["popup", "infoWindow", "component", "layer"].includes(row.action)) continue;
            try {
                if (!tools.matches(row, payload)) continue;
                const mapped = tools.convert(payload, row);
                tools.send(row, mapped, chain);
            } catch (error) {
                errors.push((row.eventName || row.id) + "：" + (error as Error).message);
            }
        }
        if (errors.length) throw new Error(errors.join("；"));
    });
}
