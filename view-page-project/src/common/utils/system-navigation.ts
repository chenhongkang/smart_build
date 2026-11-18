import Vue from "vue";

export interface SystemNavigation {
    id: string;
    name: string;
    code: string;
    type: "DIRECTORY" | "ROUTE" | "IFRAME" | "EXTERNAL";
    url?: string;
    routeKey?: string;
    children: SystemNavigation[];
}

export const systemNavigationState = Vue.observable({
    nodes: [] as SystemNavigation[],
    loaded: false,
    loading: false,
    error: ""
});

let generation = 0;

export function clearSystemNavigation() {
    generation++;
    systemNavigationState.nodes = [];
    systemNavigationState.loaded = false;
    systemNavigationState.loading = false;
    systemNavigationState.error = "";
}

export function flattenNavigation(nodes = systemNavigationState.nodes): SystemNavigation[] {
    return nodes.reduce<SystemNavigation[]>((result, node) => result.concat(node, flattenNavigation(node.children || [])), []);
}

export function safeNavigationUrl(address?: string): string | undefined {
    if (!address || address.length > 2048 || /[\s\\]/.test(address) || Array.from(address).some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return;
    try {
        const relative = address.startsWith("/");
        if (address.startsWith("//")) return;
        const url = relative ? new URL(address, window.location.origin) : new URL(address);
        if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || (relative && url.origin !== window.location.origin)) return;
        return relative ? url.href : address;
    } catch (failure) {
        return;
    }
}

export async function loadSystemNavigation() {
    const requestGeneration = ++generation;
    systemNavigationState.nodes = [];
    systemNavigationState.loading = true;
    systemNavigationState.loaded = false;
    systemNavigationState.error = "";
    try {
        const { axios } = await import("@/common/utils/axios");
        const response: any = await axios.get("/unity/system-navigation/current", { cache: false, remote: true } as any);
        if (!response || response.hasError || !Array.isArray(response.result)) throw new Error("导航加载失败");
        if (requestGeneration !== generation) return;
        systemNavigationState.nodes = response.result;
    } catch (failure) {
        if (requestGeneration !== generation) return;
        systemNavigationState.error = "导航加载失败，请刷新重试";
    } finally {
        if (requestGeneration === generation) {
            systemNavigationState.loaded = true;
            systemNavigationState.loading = false;
        }
    }
}
