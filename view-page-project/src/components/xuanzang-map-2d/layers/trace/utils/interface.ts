export interface KeyPoint {
    type: number;
    index: number;
    time: string;
}

export interface PanelInterface {
    name: string;
    value: string;
    unit: string;
    type: string;
}

export interface QueryHistoryTrace {
    name?: string; // 人员或车辆名称
    objectId: number | string;
    objectType: number; // 轨迹类型 1 人员
    motionLessSpan?: string; // 逗留距离，单位是米或度;逗留时间，单位是秒,逗留时间内，不在范围可忽略的点个数 eg:"20,360,0"
    spatialReferenceType?: number; // 坐标系类型 1是平面坐标系，2是经纬度,
    coordType?: string; // 坐标转换类型
    maxSpeed?: number; // 最大速度
    startTime?: string; // 开始时间
    endTime?: string; // 结束时间
}

export interface TracePoint {
    pointX: number;
    pointY: number;
    stateTime: string;
    speed: number;
    keyPointType: number;
    desc: string;
    address: string;
}

export interface TraceInfo {
    averageSpeed: number; // 平均速度  km/h
    keyPointNum: number; // 关键点位个数
    maxSpeed: number; // 最大速度 km/h
    minSpeed: number; // 最小速度km/h
    traceLength: number; // 里程 km
    traceOnlineTime: number; // 在线时长
}

export interface ReturnData {
    positionList: TracePoint[];
    positionStatistics: TraceInfo;
}

export interface TraceLayer {
    totalAnimationFrame: number;
    _option: {
        [key: string]: unknown;
    };
    start: (mode: string, callback: (params: string) => void) => void;
    clear: () => void;
    showHeatMapFunc: (visible: boolean) => void;
    showPoint: (visible: boolean) => void;
    [key: string]: unknown;
}

export interface PositionMapItem {
    name: string;
    unit: string;
}
