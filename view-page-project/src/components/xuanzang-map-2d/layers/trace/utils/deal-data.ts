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

export const showText = (text: string | number, len = 20, reserveLen = 3) => {
    if (!text) return text;
    return truncateByBytes(text.toString(), len, reserveLen);
};

export const truncateByBytes = (str: string, maxBytes: number, reserveLen = 3) => {
    if (maxBytes < 3) return "...";
    if (maxBytes === 3) return "...";

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const bytes = encoder.encode(str);

    // 如果字符串本身就不超过最大字节数，直接返回
    if (bytes.length <= maxBytes) return str;

    // 为省略号预留3字节
    const availableBytes = maxBytes - reserveLen;
    let end = availableBytes;

    // 确保不会截断多字节字符
    while (end > 0) {
        const byte = bytes[end];

        // 检查是否是UTF-8字符的起始字节
        if ((byte & 0xc0) !== 0x80) {
            // 不是连续字节
            // 计算字符长度
            let charLength = 1;
            if ((byte & 0xf0) === 0xe0) charLength = 3;
            // 中文等3字节字符
            else if ((byte & 0xe0) === 0xc0) charLength = 2;
            // 2字节字符
            else if ((byte & 0xf8) === 0xf0) charLength = 4; // 4字节字符

            // 检查是否有足够空间
            if (end + charLength <= availableBytes) {
                // 验证后续字节是否完整
                let isValid = true;
                for (let i = 1; i < charLength; i++) {
                    if (end + i >= bytes.length || (bytes[end + i] & 0xc0) !== 0x80) {
                        isValid = false;
                        break;
                    }
                }
                if (isValid) {
                    end += charLength; // 移动到这个字符之后
                    break;
                }
            }
        }
        end--;
    }

    // 确保至少能显示一个字符
    if (end <= 0) {
        // 尝试保留第一个字符
        if (bytes.length > 0) {
            const firstByte = bytes[0];
            let firstCharLen = 1;
            if ((firstByte & 0xf0) === 0xe0) firstCharLen = 3;
            else if ((firstByte & 0xe0) === 0xc0) firstCharLen = 2;
            else if ((firstByte & 0xf8) === 0xf0) firstCharLen = 4;

            end = Math.min(firstCharLen, availableBytes);
            if (end <= 0) return "";
        } else {
            return "";
        }
    }

    return decoder.decode(bytes.subarray(0, end)) + "";
};

export const getTextLength = (text: string | number) => {
    if (!text) {
        return 0;
    }

    return new TextEncoder().encode(text.toString()).length;
};
