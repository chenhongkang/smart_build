import { WukongMapType, WukongZoomControlConfig } from "./interface";
import { normalizeZoomControlConfig } from "./utils";

export function applyNativeMapControlExclusion(configJson: any, mapType: WukongMapType, zoomControl: WukongZoomControlConfig) {
    if (!configJson?.mapconfig || normalizeZoomControlConfig(zoomControl || {}).visible !== true) return configJson;
    if (mapType === "map") {
        const params = ensureObject(configJson.mapconfig, "params");
        params.navi = disableNativeControl(params.navi);
        params.scalebar = disableNativeControl(params.scalebar);
    } else if (mapType === "globe") {
        const mapconfig3D = ensureObject(configJson.mapconfig, "mapconfig3D");
        mapconfig3D.navigation = disableNativeControl(mapconfig3D.navigation);
    }
    return configJson;
}

function ensureObject(target: any, key: string) {
    if (!target[key] || typeof target[key] !== "object" || Array.isArray(target[key])) {
        target[key] = {};
    }
    return target[key];
}

function disableNativeControl(controlConfig: any) {
    if (typeof controlConfig === "string") return disableNativeControlString(controlConfig);
    if (controlConfig && typeof controlConfig === "object" && !Array.isArray(controlConfig)) {
        return { ...controlConfig, visible: false };
    }
    return { visible: false };
}

function disableNativeControlString(controlConfig: string) {
    const value = controlConfig.trim();
    if (!value) return "{visible:false}";
    const visiblePattern = /(['"]?visible['"]?\s*:\s*)[^,}]+/;
    if (visiblePattern.test(value)) return value.replace(visiblePattern, "$1false");
    if (/^\{[\s\S]*\}$/.test(value)) {
        const content = value.slice(1, -1).trim();
        const visibleEntry = /^\{\s*"/.test(value) ? '"visible":false' : "visible:false";
        return content ? `{${visibleEntry},${content}}` : `{${visibleEntry}}`;
    }
    return "{visible:false}";
}
