export interface VideoFragment {
    deviceCode: string;
    startTime: string;
    endTime: string;
    date: null;
    fileType: null;
    period: number[];
    time: number;
    timeLen: number;
    url?: string; // 自定义
    startTimestamp: number; // 自定义,单位毫秒
    endTimestamp: number; // 自定义,单位毫秒
}

export interface Trace {
    id: number;
    createTime: string;
    deviceSn: string;
    modeCode: number; // 飞机状态
    batteryCapacityPercent: number; // 电量
    remainFlightTime: number;
    returnHomePower: number;
    landingPower: number;
    storageTotal: number;
    horizontalSpeed: number; // 水平速度
    verticalSpeed: number; // 垂直速度
    windSpeed: number; // 风速
    homeDistance: number;
    totalFlightTime: number;
    totalFlightDistance: number;
    positionStateQuality: number;
    gpsNumber: number;
    rtkNumber: number; // 卫星数量
    distanceLimitState: number;
    distanceLimit: number;
    heightLimit: number;
    latitude: number;
    longitude: number;
    height: number;
    elevation: number;
    attitudeHead: number;
    attitudePitch: number;
    attitudeRoll: number;
    gimbalPitch: number;
    gimbalRoll: number;
    gimbalYaw: number;
}

export interface TracePoint extends Trace {
    mileage?: number; // 里程
    cropsPoint?: RoutePoints;
    createTimeCache?: string;
    heightCache?: number | string;
    steps?: {
        x: number;
        y: number;
        z: number;
    };
}

export interface Point {
    longitude: number;
    latitude: number;
    height: number;
}
export interface TarceExten {
    statusText?: { label: string; className: string };
    deviceName?: string;
    homeDistance: number | string;
    verticalSpeed: number | string;
    horizontalSpeed: number | string;
    rtkNumber: number | string;
    batteryPercent: number | string;
    height?: number | string;
    elevation?: number | string;
    windSpeed?: number | string;
    time?: string;
    mileage?: number;
    takeUpTime?: number;
}

export interface UavCurrentStatus {
    deviceName: string;
    modeCode: number;
    nickName: string;
    deviceSn: string;
    deviceType: number;
    total: number; // 总容量(MB)
    used: number;
    totalFlightTime: number; // 累计飞行时长(小时)
    totalFlightDistance: number; // 累计飞行里程(公里)
    totalFlightSorties: number;
    cameraMode: number;
    remainPhotoNum: number;
    gpsNumber: number;
    rtkNumber: number; // 搜星数量
    capacityPercent: number; // 电量
    remainFlightTime: number;
    returnHomePower: number;
    landingPower: number;
    state: number;
    distanceLimit: number;
    heightLimit: number;
    rcLostAction: number;
    horizon: number;
    upside: number;
    downside: number;
    nightLightsState: number;
    horizontalSpeed: number;
    verticalSpeed: number;
    latitude: number;
    longitude: number;
    height: number;
    elevation: number; // 相对高
    homeDistance: number;
    dateTime: string;
    windSpeed: string; // 风速
    attitudeHead: number;
    attitudePitch: number;
    attitudeRoll: number;
    gimbalPitch: number;
    gimbalRoll: number;
    gimbalYaw: number;
}

export interface WaylineSet {
    configId: string;
    waylineId: string;
    name: string;
    waylineCategory: number;
    waylineType: number;
    waylineLength: number;
    pointCount: number;
    expectedTime: number;
    dockSn: string;
    inspectionRadius: number;
    takeoffRefLongitude: number; // 起飞点经度
    takeoffRefLatitude: number; // 起飞点纬度
    takeoffRefAltitude: number;
    flytoWaylineMode: number;
    heightMode: number;
    globalHeight: number;
    autoFlightSpeed: number;
    cameraMode: number;
    cameraPitchAngle: number;
    obstacleAvoidanceMode: number;
    finishActionMode: number;
    exitOnRcLostMode: number;
    executeRcLostActionMode: number;
    takeOffSecurityHeight: number;
    droneModelKey: string;
    payloadModelKeys: string[];
}

export interface WaylinePoint {
    configId: string;
    dataStatus: number;
    height: number;
    heightRef: number;
    id: string;
    latitude: number;
    longitude: number;
}

export interface HttpDeviceResult {
    data: UavCurrentStatus;
}

export interface HttpResult {
    data: WaylinePoint[];
}

export interface WaySetHttpResult {
    data: WaylineSet;
}

interface Features {
    geometry: {
        coordinates: number[];
    };
    properties: {
        type: number;
        z?: number;
    };
}

export interface HttpWayLineResult {
    geometry?: {
        type: string;
        coordinates: number[][];
    };
    features?: Features[];
    properties: {
        length: number;
        distance: number;
        duration: number;
        covered_area?: number;
        spi_index: number[];
        epi_index: number[];
    };
    data?: null;
}

export interface HttpVideoTimeResult {
    dataList: VideoFragment[];
}

export interface WebSoketResult {
    [k: string]: unknown;
    host: unknown;
    sn: string;
}

export interface UavBySnInfo {
    deviceCode?: string;
    childSn: string;
    droneName: string;
    droneNickName: string;
    dockName: string; // 机场名称
    dockNickName: string; // 机场昵称
    dronePayloadIndex?: string; // 无人机负载
    dockPayloadIndex?: string; // 机场设备负载
    firmType?: number;
}

export interface RoutePoints {
    longitude: number;
    latitude: number;
    height: number;
    id: number;
}

export interface QueryTask {
    condition: {
        uidList?: string[];
        parentId?: number[];
        beginTime?: string;
        endTime?: string;
        status?: number[];
        sn?: string[];
        groupId?: number;
        filterNonNullOperator?: boolean;
    };
    paging: {
        pageIndex: number;
        pageSize: number;
    };
    sorts?: {
        mode: number;
        fields: string[];
    }[];
}

export interface InputField {
    sn?: string;
    childSn?: string;
    status: number;
    executeTime?: string;
    completeTime?: string;
    fileId?: string;
    jobId?: string;
    flyModel?: string;
    videoGround?: boolean | string;
    flvVideoType?: string;
}

interface Task {
    id: number;
    parentId: number; // 任务id
    fileId: string; // 航线id
    deviceSn: string;
    beginTime: string;
    executeTime?: string; // 实际起飞时间
    completeTime?: string; // 实际结束时间
    endTime: string; // 预计结束时间
    status: number;
    createUserName: string;
    deviceNickName: string;
    errorMsg: string;
    groupId: number;
    name: string; // 任务名称
    childSn: string;
    mediaCount: number;
    flightTime: number; // 飞行时间
    flightDistance: number; // 飞行里程
    recordTime: number; // 录像时长
    waylineName: string;
}
export interface HttpTaskResult {
    resultList: Task[];
    pageInfo: {
        totalCount: number;
    };
}
export interface VideoPreviewProps {
    hasError: boolean;
    result: {
        url: string;
    }[];
    message: string;
    messageList: {
        name: string;
        message: string;
        success: boolean;
    }[];
    tag: string;
    totalCount: number;
}

export interface GeoJSON {
    type: string;
    features: {
        type: string;
        properties: {
            [k: string]: unknown;
            name?: string;
            configId?: string | number;
        };
        geometry: {
            type: string;
            coordinates: number[][][] | number[][] | number[];
        };
    }[];
}

interface DeviceBaseInfo {
    firmType: number; // 0:大疆, 1:骐骥, 2:云圣
    deviceName: string;
    nickName: string;
    deviceSn: string;
    modeCode: number; // -1：离线，大疆：0:空闲中，1:现场调试，2：远程调试，3：固件升级，；4：作业中，云圣：0:维修，1:待命，2:停用，3:任务中
    domain: number; // 0:无人机，1:负载，2:单兵，3：机场，4：无人车
    latitude: number;
    longitude: number;
    deviceType: number;
    deviceSubType: number;
    useRange: number;
    emergencyRange: number;
}

interface DeviceUavInfo {
    deviceName: string;
    nickName: string;
    deviceSn: string;
    modeCode: number;
    domain: number;
    latitude: number;
    firmType: number;
    longitude: number;
    deviceType: number;
    deviceSubType: number;
    deviceCode?: string;
    chargeState?: boolean;
    capacityPercent?: number;
    // 任务中
    elevation?: number;
    horizontalSpeed?: number;
    verticalSpeed?: number;
}

export interface DeviceListInfo extends DeviceBaseInfo {
    uavs: DeviceUavInfo[];
    index: number;
}
