import { InfoData, PartMapDataType } from "./interface";
import { renderRecord } from "javascriptx";

const select = (from: object, ...selectors: any) => [...selectors]?.map(s => s?.split(".").reduce((prev: object, cur: keyof typeof prev) => prev && prev[cur], from)) || [];
const parsingValue = (value: string | null, infoMapData: any) => {
    let newValue = "";
    if (typeof value === "string" && value.includes("{") && value.includes("}")) {
        newValue = renderRecord(value, infoMapData, { startString: "{", stopString: "}" });
    } else {
        const parsingValueCur = select(infoMapData, value);
        newValue = (parsingValueCur && parsingValueCur.length !== 0 && parsingValueCur[0]) || "--";
    }
    return newValue;
};

export function parsingData(itemCur: { [propName: string]: PartMapDataType[] }, infoMapData: any) {
    let dataList: InfoData[] = [];
    const data = initInfoData(itemCur);
    data.forEach((item: InfoData) => {
        const newItem = {
            ...item,
            value: item.name !== "title" ? parsingValue(item.value, infoMapData) : item.value
        };
        dataList.push(newItem);
    });
    return dataList;
}

function initInfoData(item: { [propName: string]: PartMapDataType[] }) {
    const data = Object.entries(item);
    if (data.length === 0) return [];
    const subData = data[0];
    const key = subData[0] || "--";
    const value = subData[1] || [];
    const titleData = [{ ...setData("title", "", key) }];
    const imageData = setArrData(
        "image",
        value.filter(g => g.dataTypeID == 1)
    );
    const fieldData = setArrData(
        "field",
        value.filter(g => g.dataTypeID != 1)
    );
    return [...titleData, ...imageData, ...fieldData];
}

function setArrData(type: "field" | "title" | "image", data: PartMapDataType[]) {
    let arr: InfoData[] = [];
    data.forEach(g => {
        let item = setData(type, `${g.fieldCaption}：`, g.fieldName);
        arr.push(item);
    });
    return arr;
}

export function cycleSetData(dataLength: number, callback: Function) {
    for (let i = 0; i < dataLength; i++) {
        callback();
    }
}
export function setData(name: "field" | "title" | "image" | "button", text: string, value: string | null = "", type: "interaction" | "field" = "field") {
    return {
        name: name,
        text: text,
        value: value,
        type: type,
        style: {}
    };
}
