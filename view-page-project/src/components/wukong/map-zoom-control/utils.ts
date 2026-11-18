import { NormalizedZoomControlConfig, WukongMapType, WukongZoomControlConfig, ZoomAdapter, ZoomRange, ZoomViewState } from "./interface";

export const defaultZoomControlConfig: NormalizedZoomControlConfig = {
    visible: true,
    mode: "button",
    x: 20,
    y: 90,
    w: 40,
    h: 80
};

const DEFAULT_ZOOM_RANGE: Record<WukongMapType, { min: number; max: number }> = {
    map: { min: 1, max: 20 },
    globe: { min: 1, max: 24 }
};

const DEFAULT_ZOOM_DURATION = 0.5;
const DEFAULT_GLOBE_PITCH = 0;
const ROTATE_STEP = 45;
const SCALE_BAR_PIXEL_WIDTH = 54;
const DEFAULT_DPI = 96;
const METERS_PER_INCH = 0.0254;
let cameraEventSeed = 0;

export function normalizeZoomControlConfig(config: WukongZoomControlConfig = {}): NormalizedZoomControlConfig {
    return {
        ...defaultZoomControlConfig,
        ...config,
        visible: typeof config.visible === "boolean" ? config.visible : defaultZoomControlConfig.visible,
        mode: config.mode === "slider" ? "slider" : "button",
        x: toNumber(config.x, defaultZoomControlConfig.x),
        y: toNumber(config.y, defaultZoomControlConfig.y),
        w: toNumber(config.w, defaultZoomControlConfig.w),
        h: toNumber(config.h, defaultZoomControlConfig.h)
    };
}

export function createZoomAdapter(emap: any, mapType: WukongMapType): ZoomAdapter {
    const range = DEFAULT_ZOOM_RANGE[mapType] || DEFAULT_ZOOM_RANGE.map;
    const zoomListeners: Array<(zoom?: number) => void> = [];
    const headingListeners: Array<(heading?: number) => void> = [];
    let currentHeading = 0;
    let unwatchCameraChange: (() => void) | null = null;

    const notifyZoom = (zoom: number | undefined) => {
        if (zoom === undefined) return;
        zoomListeners.slice().forEach(listener => listener(zoom));
    };

    const notifyHeading = (heading: number | undefined) => {
        const normalizedHeading = normalizeHeading(heading);
        if (normalizedHeading === undefined) return;
        currentHeading = normalizedHeading;
        headingListeners.slice().forEach(listener => listener(currentHeading));
    };

    const notifyCameraState = (state: ZoomViewState | undefined) => {
        notifyZoom(state?.zoom);
        notifyHeading(state?.heading);
    };

    const ensureCameraWatcher = () => {
        if (unwatchCameraChange) return;
        unwatchCameraChange = watchGlobeCameraChange(emap, notifyCameraState);
    };

    const clearCameraWatcherIfIdle = () => {
        if (zoomListeners.length > 0 || headingListeners.length > 0 || !unwatchCameraChange) return;
        unwatchCameraChange();
        unwatchCameraChange = null;
    };

    const watchZoomState = (listener: (zoom?: number) => void) => {
        if (mapType !== "globe") return watchMapZoomChange(emap, listener);
        zoomListeners.push(listener);
        ensureCameraWatcher();
        return () => {
            const index = zoomListeners.indexOf(listener);
            if (index > -1) zoomListeners.splice(index, 1);
            clearCameraWatcherIfIdle();
        };
    };

    const watchHeadingState = (listener: (heading?: number) => void) => {
        if (mapType !== "globe") {
            listener(0);
            return () => undefined;
        }
        headingListeners.push(listener);
        ensureCameraWatcher();
        return () => {
            const index = headingListeners.indexOf(listener);
            if (index > -1) headingListeners.splice(index, 1);
            clearCameraWatcherIfIdle();
        };
    };

    return {
        getZoom(callback?: (zoom: number | undefined, state?: ZoomViewState) => void) {
            let useAsyncCallback = false;
            const state = readView(emap, mapType, view => {
                if (useAsyncCallback) callback?.(view?.zoom, view);
            });
            useAsyncCallback = !state;
            if (state?.zoom !== undefined) callback?.(state.zoom, state);
            return state?.zoom;
        },
        getHeading(callback?: (heading: number | undefined) => void) {
            const state = mapType === "globe" ? readGlobeView(emap) : undefined;
            const heading = mapType === "globe" ? normalizeHeading(state?.heading) ?? currentHeading : 0;
            currentHeading = normalizeHeading(heading) ?? 0;
            callback?.(currentHeading);
            return currentHeading;
        },
        getZoomRange(callback?: (zoomRange: ZoomRange | undefined) => void) {
            let useAsyncCallback = false;
            const syncRange = readZoomRange(emap, mapType, zoomRange => {
                if (useAsyncCallback) callback?.(zoomRange);
            });
            useAsyncCallback = !syncRange;
            const zoomRange = syncRange || { minZoom: range.min, maxZoom: range.max };
            callback?.(zoomRange);
            return zoomRange;
        },
        setZoom(zoom: number) {
            if (callMapMethod(emap, "setZoom", zoom)) return;
            setZoomByView(emap, mapType, zoom);
        },
        zoomIn() {
            if (callMapMethod(emap, "zoomIn")) return;
            zoomByView(emap, mapType, 1);
        },
        zoomOut() {
            if (callMapMethod(emap, "zoomOut")) return;
            zoomByView(emap, mapType, -1);
        },
        resetNorth() {
            currentHeading = 0;
            headingListeners.slice().forEach(listener => listener(currentHeading));
            if (mapType !== "globe") return;
            if (callMapMethod(emap, "resetNorth")) return;
            if (callMapMethod(emap, "rotateRrecovery")) return;
            if (rotateGlobeScene(emap, 0, readGlobePitch(emap), 0, DEFAULT_ZOOM_DURATION)) return;
            warnMissingApi("resetNorth", mapType);
        },
        rotateBy(delta: number) {
            if (mapType !== "globe") return;
            currentHeading = normalizeHeading(currentHeading + (delta || ROTATE_STEP)) ?? 0;
            headingListeners.slice().forEach(listener => listener(currentHeading));
            if (rotateGlobeScene(emap, currentHeading, readGlobePitch(emap), 0, DEFAULT_ZOOM_DURATION)) return;
            warnMissingApi("rotateScene", mapType);
        },
        onZoomChange(callback: (zoom?: number) => void) {
            return watchZoomState(callback);
        },
        onHeadingChange(callback: (heading?: number) => void) {
            return watchHeadingState(callback);
        }
    };
}
export function clamp(value: number, min: number, max: number) {
    return Math.min(Math.max(value, min), max);
}

export function formatScaleLabel(zoom: number | undefined, mapType: WukongMapType = "globe", emap?: any, pixelWidth = SCALE_BAR_PIXEL_WIDTH) {
    const normalizedZoom = Number.isFinite(zoom) ? Number(zoom) : 5;
    const meters =
        mapType === "map" ? readMapScaleDistance(emap, normalizedZoom, pixelWidth) ?? readDefaultScaleDistance(normalizedZoom, pixelWidth) : readDefaultScaleDistance(normalizedZoom, pixelWidth);
    if (meters >= 1000) {
        return `${Math.round(meters / 1000)}km`;
    }
    return `${Math.max(1, Math.round(meters))}m`;
}

function readDefaultScaleDistance(zoom: number, pixelWidth: number) {
    return (156543.03392 / Math.pow(2, zoom)) * pixelWidth;
}

function readMapScaleDistance(emap: any, zoom: number, pixelWidth: number) {
    const scale = readMapConfigLevelValue(emap, "mapScale", zoom);
    const dpi = toFiniteNumber(readMapConfigValue(emap, "dpi")) ?? DEFAULT_DPI;
    if (scale !== undefined) {
        return ((scale * 100 * METERS_PER_INCH) / dpi) * pixelWidth;
    }

    const resolution = readMapConfigLevelValue(emap, "mapResolution", zoom);
    if (resolution !== undefined) return resolution * pixelWidth;
    return undefined;
}

function readMapConfigLevelValue(emap: any, key: string, zoom: number) {
    const configValue = readMapConfigValue(emap, key);
    if (configValue === undefined || configValue === null) return undefined;
    const values = Array.isArray(configValue) ? configValue : String(configValue).split(",");
    const index = values.length - Math.round(zoom) - 1;
    return toFiniteNumber(values[index]);
}

function readMapConfigValue(emap: any, key: string) {
    if (!emap || typeof emap.getMapConfig !== "function") return undefined;
    try {
        return emap.getMapConfig(key);
    } catch (error) {
        console.warn(`[WukongMapZoomControl] getMapConfig ${key} failed`, error);
        return undefined;
    }
}

function readView(emap: any, mapType: WukongMapType, callback?: (state: ZoomViewState | undefined) => void) {
    if (mapType === "globe") return readGlobeView(emap, callback);
    const state = readCenterPointAndLevel(emap);
    callback?.(state);
    return state;
}

function readGlobeView(emap: any, callback?: (state: ZoomViewState | undefined) => void) {
    if (!emap || typeof emap.getCameraMes !== "function") {
        callback?.(undefined);
        return undefined;
    }
    let syncState: ZoomViewState | undefined;
    try {
        emap.getCameraMes((info: any) => {
            const state = normalizeCameraInfo(info);
            syncState = state;
            callback?.(state);
        });
    } catch (error) {
        console.warn("[WukongMapZoomControl] getCameraMes failed", error);
        callback?.(undefined);
    }
    return syncState;
}

function readCenterPointAndLevel(emap: any) {
    if (!emap || typeof emap.getCenterPointAndLevel !== "function") return undefined;
    try {
        const centerInfo = emap.getCenterPointAndLevel()?.[0]?.split(",");
        if (!centerInfo) return undefined;
        return {
            x: toFiniteNumber(centerInfo[0]),
            y: toFiniteNumber(centerInfo[1]),
            zoom: toFiniteNumber(centerInfo[2])
        };
    } catch (error) {
        console.warn("[WukongMapZoomControl] getCenterPointAndLevel failed", error);
        return undefined;
    }
}

function normalizeCameraInfo(info: any): ZoomViewState | undefined {
    if (!info) return undefined;
    return {
        x: toFiniteNumber(info.longitude ?? info.x),
        y: toFiniteNumber(info.latitude ?? info.y),
        zoom: toFiniteNumber(info.level ?? info.zoom),
        heading: normalizeHeading(info.heading),
        pitch: toFiniteNumber(info.pitch)
    };
}

function readZoomRange(emap: any, mapType: WukongMapType, callback?: (range: ZoomRange | undefined) => void) {
    const zoomRange = mapType === "globe" ? readGlobeZoomRange(emap, callback) : readMapZoomRange(emap, callback);
    if (zoomRange) return zoomRange;

    const minZoom = readZoomRangeValue(emap, "min");
    const maxZoom = readZoomRangeValue(emap, "max");
    if (minZoom !== undefined || maxZoom !== undefined) return { minZoom, maxZoom };
    return undefined;
}

function readMapZoomRange(emap: any, callback?: (range: ZoomRange | undefined) => void) {
    if (!emap || typeof emap.getZoomInfo !== "function") return undefined;
    let syncRange: ZoomRange | undefined;
    try {
        emap.getZoomInfo((_name: string, info: ZoomRange[] | ZoomRange) => {
            const zoomInfo = Array.isArray(info) ? info[0] : info;
            syncRange = normalizeZoomRange(zoomInfo);
            callback?.(syncRange);
        });
        return syncRange;
    } catch (error) {
        console.warn("[WukongMapZoomControl] getZoomInfo failed", error);
        return undefined;
    }
}

function readGlobeZoomRange(emap: any, callback?: (range: ZoomRange | undefined) => void) {
    if (!emap || typeof emap.getCameraMes !== "function") return undefined;
    let syncRange: ZoomRange | undefined;
    try {
        emap.getCameraMes((info: any) => {
            syncRange = normalizeZoomRange(info);
            callback?.(syncRange);
        });
        return syncRange;
    } catch (error) {
        console.warn("[WukongMapZoomControl] getCameraMes failed", error);
        return undefined;
    }
}

function normalizeZoomRange(info: any): ZoomRange | undefined {
    if (!info) return undefined;
    const minZoom = toFiniteNumber(info.minZoom ?? info.minLevel);
    const maxZoom = toFiniteNumber(info.maxZoom ?? info.maxLevel);
    if (minZoom === undefined && maxZoom === undefined) return undefined;
    return { minZoom, maxZoom };
}

function readZoomRangeValue(emap: any, type: "min" | "max") {
    if (!emap) return undefined;
    const methodNames = type === "min" ? ["getMinZoom", "getMinLevel"] : ["getMaxZoom", "getMaxLevel"];
    for (const methodName of methodNames) {
        if (typeof emap[methodName] === "function") {
            try {
                const value = toFiniteNumber(emap[methodName]());
                if (value !== undefined) return value;
            } catch (error) {
                console.warn(`[WukongMapZoomControl] ${methodName} failed`, error);
            }
        }
    }
    const propertyNames = type === "min" ? ["minZoom", "minLevel"] : ["maxZoom", "maxLevel"];
    for (const propertyName of propertyNames) {
        const value = toFiniteNumber(emap[propertyName]);
        if (value !== undefined) return value;
    }
    return undefined;
}

function setZoomByView(emap: any, mapType: WukongMapType, zoom: number) {
    let useAsyncCallback = false;
    const state = readView(emap, mapType, view => {
        if (useAsyncCallback) centerAndZoom(emap, mapType, { ...(view || {}), zoom });
    });
    useAsyncCallback = !state;
    if (state) centerAndZoom(emap, mapType, { ...state, zoom });
}

function zoomByView(emap: any, mapType: WukongMapType, delta: number) {
    let useAsyncCallback = false;
    const applyZoom = (view: ZoomViewState | undefined) => {
        const currentZoom = toFiniteNumber(view?.zoom);
        if (currentZoom !== undefined) centerAndZoom(emap, mapType, { ...(view || {}), zoom: currentZoom + delta });
    };
    const state = readView(emap, mapType, view => {
        if (useAsyncCallback) applyZoom(view);
    });
    useAsyncCallback = !state;
    if (state) applyZoom(state);
}

function centerAndZoom(emap: any, mapType: WukongMapType, state: ZoomViewState | undefined) {
    const zoom = toFiniteNumber(state?.zoom);
    if (zoom === undefined) return;

    if (mapType === "globe") {
        if (!emap || typeof emap.zoomToLevel !== "function") {
            warnMissingApi("zoomToLevel", mapType);
            return;
        }
        try {
            emap.zoomToLevel(zoom, DEFAULT_ZOOM_DURATION);
        } catch (error) {
            console.warn("[WukongMapZoomControl] zoomToLevel failed", error);
        }
        return;
    }

    if (!emap || typeof emap.centerAndZoom !== "function") {
        warnMissingApi("centerAndZoom", mapType);
        return;
    }
    const x = toFiniteNumber(state?.x);
    const y = toFiniteNumber(state?.y);
    if (x === undefined || y === undefined) return;
    try {
        emap.centerAndZoom(x, y, zoom);
    } catch (error) {
        console.warn("[WukongMapZoomControl] centerAndZoom failed", error);
    }
}

function watchMapZoomChange(emap: any, callback: (zoom?: number) => void) {
    if (!emap || typeof emap.bindEvent !== "function") {
        warnMissingApi("bindEvent(mapZoomEndCallback)", "map");
        return () => undefined;
    }
    let active = true;
    try {
        emap.bindEvent("mapZoomEndCallback", ({ args }: { args?: number[] } = {}) => {
            if (!active) return;
            callback(toFiniteNumber(args?.[0]));
        });
    } catch (error) {
        console.warn("[WukongMapZoomControl] bindEvent mapZoomEndCallback failed", error);
        return () => undefined;
    }
    return () => {
        active = false;
    };
}

function watchGlobeCameraChange(emap: any, callback: (state?: ZoomViewState) => void) {
    if (!emap || typeof emap.addCameraEvent !== "function") {
        warnMissingApi("addCameraEvent", "globe");
        return () => undefined;
    }
    const eventId = `wukong-map-zoom-control-camera-${++cameraEventSeed}`;
    const handleCameraChange = () => callback(readGlobeView(emap));
    try {
        emap.addCameraEvent(eventId, handleCameraChange, null, "moveEnd");
    } catch (error) {
        console.warn("[WukongMapZoomControl] addCameraEvent failed", error);
        return () => undefined;
    }
    return () => {
        if (typeof emap.removeCameraEvent !== "function") return;
        try {
            emap.removeCameraEvent(eventId);
        } catch (error) {
            console.warn("[WukongMapZoomControl] removeCameraEvent failed", error);
        }
    };
}

function normalizeHeading(value: any) {
    const numberValue = toFiniteNumber(value);
    if (numberValue === undefined) return undefined;
    const heading = ((numberValue % 360) + 360) % 360;
    return heading < 0.5 || 360 - heading < 0.5 ? 0 : heading;
}

function readGlobePitch(emap: any) {
    return toFiniteNumber(readGlobeView(emap)?.pitch) ?? DEFAULT_GLOBE_PITCH;
}

function rotateGlobeScene(emap: any, heading: number, pitch: number | undefined, roll: number, duration: number) {
    const safeHeading = normalizeHeading(heading) ?? 0;
    const safePitch = toFiniteNumber(pitch) ?? DEFAULT_GLOBE_PITCH;
    const safeRoll = toFiniteNumber(roll) ?? 0;
    const safeDuration = toFiniteNumber(duration) ?? DEFAULT_ZOOM_DURATION;
    if (callMapMethod(emap, "rotateScene", safeHeading, safePitch, safeRoll, safeDuration)) return true;
    if (!emap || typeof emap.fireEvent !== "function") return false;
    try {
        emap.fireEvent("rotateScene", { args: [safeHeading, safePitch, safeRoll, safeDuration] }, false);
        return true;
    } catch (error) {
        console.warn("[WukongMapZoomControl] fireEvent rotateScene failed", error);
        return false;
    }
}

function callMapMethod(emap: any, methodName: string, ...args: any[]) {
    if (!emap || typeof emap[methodName] !== "function") return false;
    try {
        emap[methodName](...args);
        return true;
    } catch (error) {
        console.warn(`[WukongMapZoomControl] ${methodName} failed`, error);
        return false;
    }
}

function warnMissingApi(methodName: string, mapType: WukongMapType) {
    console.warn(`[WukongMapZoomControl] ${mapType} emap missing ${methodName}`);
}

function toNumber(value: number | string | undefined, fallback: number) {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : fallback;
}

function toFiniteNumber(value: any) {
    const numberValue = Number(value);
    return Number.isFinite(numberValue) ? numberValue : undefined;
}
