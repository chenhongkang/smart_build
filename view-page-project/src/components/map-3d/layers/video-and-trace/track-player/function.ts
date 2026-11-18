import dayjs from "dayjs";
import { GeoJSON, WaylinePoint } from "../utils/interface";

export function formatDate(data: string | dayjs.Dayjs) {
    if (!data) {
        return "";
    }
    return dayjs(data).format("YYYY-MM-DD");
}

export function formatTime(data: string | dayjs.Dayjs) {
    if (!data) {
        return "";
    }
    return dayjs(data).format("HH:mm:ss");
}

export function formatDayTime(data: string | dayjs.Dayjs) {
    if (!data) {
        return "";
    }
    return dayjs(data).format("YYYY-MM-DD HH:mm:ss");
}

function getRad(v: number) {
    return (v * Math.PI) / 180.0;
}

// 计算两个经纬度坐标之间的距离
export function getLength(lng1: number, lat1: number, lng2: number, lat2: number) {
    const EARTH_RADIUS = 6371393.0; // 地球半径（米）
    let length = 0;
    const dx = getRad(lng1) - getRad(lng2);
    const radLat1 = getRad(lat1);
    const radLat2 = getRad(lat2);
    const dy = radLat1 - radLat2;
    const s = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin(dy / 2), 2) + Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(dx / 2), 2)));
    length = s * EARTH_RADIUS;
    return length;
}

export function formatValue(value: number, min: number, max: number) {
    if (value < min) {
        return min;
    }
    if (value > max) {
        return max;
    }
    return value;
}

export function computeLength(point1: any, point2: any) {
    if (point1.longitude === 0 || point1.latitude === 0 || point2.longitude === 0 || point2.latitude === 0) {
        return 0;
    }
    const hlength = getLength(point1.longitude, point1.latitude, point2.longitude, point2.latitude);
    const height1 = point1.height || 0;
    const height2 = point2.height || 0;
    const vLength = height1 - height2;
    if (vLength === 0) {
        return hlength;
    }
    return Math.sqrt(hlength * hlength + vLength * vLength);
}

export function computeTime(startTimestamp: number, timestamp: number) {
    if (!startTimestamp) {
        return 0;
    }
    const timeInterval = (timestamp - startTimestamp) / 1000;
    if (timeInterval < 0) {
        return 0;
    }
    return timeInterval / 60;
}

// 生成uuid
export function createUUID() {
    let d = new Date().getTime();
    const uuid = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
        const r = (d + Math.random() * 16) % 16 | 0;
        d = Math.floor(d / 16);
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
    return uuid;
}

// 转化为点数据格式
export function formatToPoint(data: GeoJSON, configId: string, high?: number) {
    let curIndex = 0;
    const pointsArr: WaylinePoint[] = [];
    const pointsName: string[] = [];
    data?.features?.forEach(feature => {
        let coordinates: number[][] = [];
        if (feature?.geometry?.type === "Polygon") {
            coordinates = <number[][]>feature?.geometry?.coordinates[0];
            coordinates.pop();
        } else if (feature?.geometry?.type === "LineString") {
            coordinates = <number[][]>feature?.geometry?.coordinates;
        } else if (feature?.geometry?.type === "Point") {
            coordinates = <number[][]>[feature?.geometry?.coordinates];
        }
        const pName = feature.properties.name || Date.now().toString();
        const points = coordinates.map((coords, index) => {
            return {
                id: createUUID(),
                configId,
                name: pName,
                orderBy: index + 1 + curIndex,
                longitude: coords[0],
                latitude: coords[1],
                heightRef: high || coords[2], // 初始高度调整为全局设置高度
                height: high || coords[2], // 初始高度调整为全局设置高度
                dataStatus: 1
            };
        });
        pointsArr.push(...points); // geojson转化为点数据
        pointsName.push(pName);
        curIndex = pointsArr.length;
    });
    return {
        pointsArr,
        pointsName
    };
}
