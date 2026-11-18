import Moment from "moment";
import { values, cloneDeep } from "lodash-es";

const interval = 5; //minutes

function getCount(tempData: any, timeKey: any, last: any, name: any) {
    let count = 0;
    let j;
    for (j = 0; j < tempData.length; j++) {
        let d = tempData[j];
        if (d[timeKey] > new Date(last) && d[timeKey] <= new Date(name)) {
            count++;
        } else break;
    }
    return count;
}

export function dealTraceData(day: string, data: Array<any>, timeKey: string): Array<any> {
    // day:2021-09-30
    if (!day || !timeKey) return [];
    let timeAxias: any = {};
    let startTime = Moment(day);
    let length = (24 * 60) / interval;
    let tempData: Array<any> = cloneDeep(data);
    tempData.sort((a: any, b: any) => (a[timeKey] > b[timeKey] ? 1 : -1));
    for (let index = 0; index <= length; index++) {
        let last = cloneDeep(startTime).format("YYYY-MM-DD HH:mm:ss");
        if (index !== 0) startTime.add(interval, "m");
        let name = startTime.format("YYYY-MM-DD HH:mm:ss");
        if (index != 0) {
            let count = getCount(tempData, timeKey, last, name);
            tempData.splice(0, count);
            timeAxias[name] = {
                name: name,
                text: startTime.format("HH:mm"),
                value: count
            };
        } else {
            timeAxias[name] = {
                name: name,
                text: startTime.format("HH:mm"),
                value: 0
            };
        }
    }
    return values(timeAxias);
}
