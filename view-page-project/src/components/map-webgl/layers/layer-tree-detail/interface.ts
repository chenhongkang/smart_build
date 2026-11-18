export interface FlyAreaItems {
    sagId: string;
    sagName: string;
    children: Array<{
        sagId: string;
        sagName: string;
    }>;
}

export interface FlyAreaData {
    saName: string;
    saRangeType: string; // 00多边形 01圆 02点 03线
    saAssort: string; // 空域分类：A、B、C、D、E、G、W
    saControl: string; // 空域状态 00：报告 01：监视 02：管制 03:禁飞
    sagName: string; // 空域组名，以上三个构成目录树的筛选条件
    sagId: string; // 空域组ID
    saId: string; // 设备ID
    saGeojsonData: any;
    saMinAltitude: number; // 最低高度
    saMaxAltitude: number; // 最高高度
    satName: string; // 设施名称
    saTypeId: string; // 设备id
}

export enum Domain {
    Drone = 0,
    PAYLOAD = 1,
    REMOTE_CONTROL = 2,
    Airport = 3
}

export interface DroneDeviceDetail {
    nickName: string;
    deviceSn: string;
    modeCode: number;
    longitude: number;
    latitude: number;
    elevation: number;
    domain: Domain;
}

export interface AirportDeviceDetail {
    firmType: string;
    nickName: string;
    useRange: number;
    emergencyRange: number;
    modeCode: number;
    longitude: number;
    latitude: number;
    domain: Domain;
    uavs: DroneDeviceDetail[];
}
