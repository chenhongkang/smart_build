export type WukongMapType = "map" | "globe";
export type WukongZoomControlMode = "button" | "slider";

export interface WukongZoomControlConfig {
    visible?: boolean;
    mode?: WukongZoomControlMode;
    x?: number | string;
    y?: number | string;
    w?: number | string;
    h?: number | string;
}

export interface NormalizedZoomControlConfig {
    visible: boolean;
    mode: WukongZoomControlMode;
    x: number;
    y: number;
    w: number;
    h: number;
}

export interface ZoomRange {
    minZoom?: number;
    maxZoom?: number;
}

export interface ZoomViewState {
    x?: number;
    y?: number;
    zoom?: number;
    heading?: number;
    pitch?: number;
}

export interface ZoomAdapter {
    getZoom(callback?: (zoom: number | undefined, state?: ZoomViewState) => void): number | undefined;
    getHeading(callback?: (heading: number | undefined) => void): number | undefined;
    getZoomRange(callback?: (range: ZoomRange | undefined) => void): ZoomRange | undefined;
    setZoom(zoom: number): void;
    zoomIn(): void;
    zoomOut(): void;
    resetNorth(): void;
    rotateBy(delta: number): void;
    onZoomChange(callback: (zoom?: number) => void): () => void;
    onHeadingChange(callback: (heading?: number) => void): () => void;
}
