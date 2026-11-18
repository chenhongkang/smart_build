export interface AoiResult {
    poiName: string;
    poiGeomType: number;
    centerLongitude: number;
    centerLatitude: number;
    layerVOList: {
        layerId: number;
        layerName: string;
        layerType: number;
        height?: number;
        linkUrl: string;
        layerNames: string;
        createTime: string;
        objectKey?: string;
        uuid?: string;
    }[];
}

export interface LayerInfo {
    name: string;
    time: string;
    id: string;
    layerName: string;
    url: string;
    layers?: string;
    height?: number;
    layerType?: number;
    objectKey?: string;
    uuid?: string;
}

export interface LayerData {
    x: number;
    y: number;
    data: LayerInfo[];
    name: string;
}
