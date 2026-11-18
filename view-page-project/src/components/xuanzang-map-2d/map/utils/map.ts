function getToolsStyle(config: any): any {
    let style: any = {};
    ["search", "menu", "tool"].forEach(item => {
        let singleItem = config?.[item] || {};
        style[item] = {
            top: singleItem?.y + "px",
            left: singleItem?.x + "px",
            width: (singleItem?.width || singleItem?.w) + "px",
            height: (singleItem?.height || singleItem?.h) + "px",
            zIndex: singleItem?.level,
            style: singleItem?.style
        };
    });
    return style;
}

function normalizeXuanzangServerUrl(url: string) {
    if (!url || url === "/") return url;
    return url.replace(/\/+$/, "");
}

type EngineModule = { default?: unknown; OlMap?: unknown };
const moduleTasks = new Map<string, Promise<EngineModule>>();

function loadCss(url: string) {
    if (!url) return;
    const selector = `link[data-xuanzang-map-engine="${url}"], link[href="${url}"]`;
    if (document.querySelector(selector)) return;
    const link = document.createElement("link");
    link.setAttribute("rel", "stylesheet");
    link.setAttribute("type", "text/css");
    link.setAttribute("href", url);
    link.setAttribute("data-xuanzang-map-engine", url);
    document.head.appendChild(link);
}

function loadModule(url: string) {
    let task = moduleTasks.get(url);
    if (!task) {
        // 保留浏览器原生导入，让引擎内部的按需模块相对于 ol-map.js 加载。
        task = import(/* webpackIgnore: true */ url).catch(error => {
            moduleTasks.delete(url);
            throw error;
        });
        moduleTasks.set(url, task);
    }
    return task;
}

async function loadMapV26Assets<T>(baseUrl: string): Promise<T> {
    const base = new URL(baseUrl.replace(/\/+$/, "") + "/", document.baseURI);
    const scriptUrl = new URL("ol-map.js", base).href;
    loadCss(new URL("ol-map.css", base).href);
    const module = await loadModule(scriptUrl);
    const ctor = module.OlMap ?? module.default;
    if (typeof ctor !== "function") {
        moduleTasks.delete(scriptUrl);
        throw new Error(`[mapv26] module has no OlMap constructor: ${scriptUrl}`);
    }
    return ctor as unknown as T;
}

export { getToolsStyle, normalizeXuanzangServerUrl, loadMapV26Assets };
