export interface AoiResult {
    poiName: string;
    poiGeomType: number;
    centerLongitude: number;
    centerLatitude: number;
    layerVOList: {
        layerId: number;
        layerName: string;
        layerType: number;
        linkUrl: string;
        layerNames: string;
        createTime: string;
    }[];
}

export interface LayerInfo {
    name: string;
    time: string;
    id: string;
    layerName: string;
    url: string;
    layers?: string;
}
export interface LayerData {
    x: number;
    y: number;
    data: LayerInfo[];
    name: string;
}

export interface LineInfo {
    id?: number | string;
    color?: string; // 颜色
    width?: number;
    type?: string;
    dashLength?: number;
    gapColor?: string;
    positions: { x: number; y: number; z?: number }[];
}

export interface LineInfoNew {
    id?: string;
    type?: string;
    properties?: { id?: string };
    geometry?: {
        type?: string;
        coordinates: (number | undefined)[][][];
    };
}

export interface PointInfo {
    id?: number | string;
    objectID?: number | string;
    symbolUrl?: number | string;
    symbolType?: string | number;
    pointType?: string;
    width?: number;
    height?: number;
    x: number;
    y: number;
    z?: number;
    center?: { x: number; y: number; z?: number };
    backCircleRadius?: number;
    enableCircleDiffusing?: boolean;
    backImageRotatePeriod?: number;
    backImage?: string;
    highLightImageName?: string;
    highLightUrl?: string;
    status?: string;
    offLineImage?: string;
}

export interface CircleInfo {
    id?: number | string;
    positions: { x: number; y: number }[];
    type?: string; // ellipseAndCircle
    semiMinorAxis?: number;
    semiMajorAxis?: number;
    colorType?: string; // color
    color?: string;
}

export interface LayerParams {
    [k: string]: unknown;
    zoom?: boolean;
    clear?: boolean;
    layerName?: string;
    lineStyle?: {
        color?: string;
        width?: number;
        type?: string; // color:纯色outline：带边框
        dashLength?: number;
        showDirection?: boolean;
    };
    type?: string;
    beginLevel?: number;
    endLevel?: number;
    clampToGround?: boolean;
    nearscale?: number;
    farscale?: number;
    neardis?: number;
    fardis?: number;
    period?: number;
    mouseOverEnabled?: boolean;
    mouseClickEnabled?: boolean;
    modelEnable?: boolean;
    clickCallBack?: (info: { args: { [k: string]: string | number }[] }) => void;
}

export interface CameraParams {
    heading?: number;
    pitch?: number;
}

export interface LayerTextParams {
    symbolUrl?: string;
    enableText?: boolean;
    textScale?: number;
    textStartY?: number;
    fillColor?: string;
    font?: string;
    fontSize?: number;
    backgroundFillColor?: string;
    textBackground?: boolean;
}

export interface EffectStyleParams {
    enabledBreatheEffect?: boolean;
    period?: number;
    waveEnabled?: boolean;
    waveRadius?: number;
    waveBloom?: boolean;
    waveHeight?: number; // 波纹效果的高度
    waveColor?: string;
    wavePeriod?: number; // 周期
    loopNum?: number; // 波纹数量
    waveSize?: number; // 波纹宽度,这个名字取得有点尴尬
    flashEnabled?: boolean;
    overAnimationTime?: number;
    waveTime?: Array<number>;
    type?: string;
    diffusingEnable?: boolean;
}

export interface DrawSurfaceCallBack {
    isPolygon?: boolean;
    geoPostions?: [number, number, number][];
}

export interface WMSParams {
    name: string;
    url: string;
    layers: string;
    srs?: string;
    tilingScheme?: string;
    serviceUid?: string;
    tileWidth?: number;
    tileHeight?: number;
}

export interface CameraMes {
    longitude: number;
    latitude: number;
    level: number;
    heading: number;
    pitch: number;
    roll: number;
    height: number;
}

export interface FrustumLayerParma {
    id: string;
    optType: string; // set||add
    longitude?: number;
    latitude?: number;
    height?: number;
    heading?: number;
    pitch?: number;
    duration?: number;
    fovSettings?: {
        WHRatio: number; // 宽/高比
        HFOVDegree: number; // 水平fov角度
        fDistance: number; // 视锥体长度
    };
    advSettings?: {
        planeHideThreshold: number; //  2 / 3,
        duration: number;
    };
}

declare type Position = number[];
export interface ArcPolygon {
    attributes: { [k: string]: string | number };
    geometry: {
        type: string;
        rings: Position[][] | number[][];
    };
}

export interface RegionOperationParams {
    layerName: string;
    zoom?: boolean;
    clear?: boolean;
    clickCallback?: (e: unknown) => void;
    useSeparation?: boolean;
    separationField?: string;
    separationColor?: { [k: string]: string };
    appearanceSetting?: {
        surface?: boolean; // 是否显示区域面
        outline?: boolean; // 是否显示区域外边框
        outlineWidth?: number; // 边界线宽度，像素，建议1-3之间
        outlineHeight?: number; // 外边框高度
        stroke?: string; // 外边框颜色
        extrudedHeight?: number; // 面厚度
        height?: number; // 区域面高度
    };
}

export interface ModelConfig {
    name: string;
    visible: boolean;
    type: string;
    url: string;
    driver: string;
    proxy: boolean;
    memoryUsage: number;
    lightSourceEnable: boolean;
    beginLevel: number;
    endLevel: number;
    maximumScreenSpaceError: number;
    sunTime?: string;
}

export interface MapHandle {
    drawPoint: (point: PointInfo | PointInfo[], params?: LayerParams, textOpts?: LayerTextParams, effectStyle?: EffectStyleParams) => void;
    drawLine: (lines: LineInfo[], params?: LayerParams, cameraOpts?: CameraParams) => void;
    drawDashLine: (params: LayerParams, data: LineInfoNew[]) => void;
    drawPolygon: (circles: CircleInfo[], params?: LayerParams, clickCb?: (e: any) => void, hoverCb?: (e: any) => void, clickOpt?: any) => void;
    drawSurfaceArea: (type: string, cb?: (e: DrawSurfaceCallBack) => void) => void;
    mapClick: (cb: (e: any) => void) => void;
    addWMSLayer: (params: WMSParams, type?: string) => void;
    add3dTile: (params: { name: string; url: string; zoom?: boolean }, type?: string) => void;
    createPanelInfo: (entity: any, successFunc: (e: any) => void) => void;
    showTrace: (data: unknown[] | null, options: unknown) => void;
    clearTrace: (layerName: string) => void;
    pointSelect: (symbolType: number, mapZoom2Point: boolean, callback: any) => void;
    mouseEvent: (event: string, id: string, fn?: (mes: any) => void, obj?: any, type?: string) => void;
    cameraEvent: (event: string, id: string, fn?: () => void, obj?: any, type?: string) => void;
    showLayer: (layerName: string) => void;
    hideLayer: (layerName: string) => void;
    clearLayer: (layerName: string) => void;
    moveTrace: (layerName: string, time: string) => void;
    getCameraOption: (cb: (mes: CameraMes) => void) => void;
    flyTo: (lon: number, lat: number, height?: number, heading?: number, pitch?: number, roll?: number, duration?: number) => void;
    centerAndZoom: (lon: number, lat: number, level?: number, heading?: number, pitch?: number, duration?: number) => void;
    flyToPosition: (lon: number, lat: number, height: number) => void;
    zoomToExtent: (minX: number, minY: number, maxX: number, maxY: number, duration?: number) => void;
    setSymbolurl: (type: string) => void;
    activeLayer: (layerName: string, params: LayerParams) => void;
    addDock: (data: unknown, params: LayerParams) => void;
    controlDock: (layerName: string, event: string, optins: { [k: string]: string }) => void;
    setCursor: (type: string) => void;
    lockOnPoint: (p: { x: number; y: number; z: number }) => void;
    flyToLayer: (options: { name: string; url?: string; type?: string }) => void;
    frustumOperation: (options: FrustumLayerParma) => void;
    regionOperation: (data: ArcPolygon[], options: RegionOperationParams) => void;
    createInnerHtml: (
        info: { x: number; y: number; id?: string; offsetLeft?: number; offsetTop?: number; zoom?: boolean },
        cb: (domids: string[][]) => void,
        optins?: { [k: string]: string | number | boolean }
    ) => void;
    closeInnerHtml: () => void;
    setLayerVisible: (config: { type?: string; name: string; visible: boolean; url?: string }) => void;
    setLayerVisiableLevel: (name: string, beginLevel: number, endLevel: number) => void;
}

export interface ActiveLayerParma {
    type: string;
    id: string;
    zoom?: boolean;
}

export interface Features {
    geometry: {
        coordinates: number[];
    };
    properties: {
        type: number;
        z?: number;
    };
}

export interface WayLineResult {
    geometry?: {
        coordinates: number[][];
    };
    features?: Features[];
    properties: {
        duration: number;
        distance: number;
    };
}
