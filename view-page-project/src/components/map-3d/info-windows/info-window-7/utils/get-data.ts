import { filter, forEach, split } from "lodash-es";
import { dealJump, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { InfoConf, InfoData } from "./interface";
import { renderRecord } from "javascriptx";
import { nanoid } from "nanoid";

const getNewValue = (value: string, infoMapData: any, defaultVal: string) => {
    return renderRecord(value, infoMapData, { startString: "{", stopString: "}" }) || defaultVal;
};

const select = (from: object, ...selectors: any) => [...selectors]?.map(s => s?.split(".").reduce((prev: string, cur: any) => prev && prev[cur], from)) || [];
const parsingValue = (value: string | null, infoMapData: any) => {
    let newValue = "";
    if (typeof value === "string" && value.includes("{") && value.includes("}")) {
        if (value?.includes(",")) {
            const values = split(value, ",");
            const newValues: any[] = [];
            forEach(values, it => {
                newValues.push(it.replace("{", "").replace("}", ""));
            });
            forEach(values, it => {
                newValues.push(getNewValue(it, infoMapData, it.replace("{", "").replace("}", "")));
            });
            newValue = newValues.join(",");
        } else {
            newValue = renderRecord(value, infoMapData, { startString: "{", stopString: "}" });
        }
    } else {
        if (value?.includes(",")) {
            const values = split(value, ",");
            const newValues: any[] = [];
            forEach(values, it => {
                newValues.push(it);
            });
            forEach(values, it => {
                newValues.push(getNewValue(`{${it}}`, infoMapData, it));
            });
            newValue = newValues.join(",");
        } else {
            const parsingValueCur = select(infoMapData, value);
            newValue = (parsingValueCur && parsingValueCur.length !== 0 && parsingValueCur[0]) || null;
        }
    }
    return newValue;
};

export function parsingData(data: InfoData[], infoMapData: any): any {
    let dataList: InfoData[] = [];
    data.forEach((item: InfoData) => {
        const newItem = {
            ...item,
            value: parsingValue(item.value, infoMapData)
        };
        dataList.push(newItem);
    });
    return dataList;
}

export function registerInteraction(data: InfoData[], infoMapData: any, component: any): any {
    let dataList: InfoData[] = [];
    data.forEach((itemCur: InfoData, index: number) => {
        let interactionList = filter(component.interaction?.value, it => {
            const compareId = itemCur.id ? itemCur.id : String(index);
            return it.upstreamExtra === compareId;
        });
        let isHasInteraction = interactionList && interactionList.length !== 0;
        const interactionFn = () => {
            let componentList = filter(interactionList, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, infoMapData));
            forEach(componentList, (item: any) => component.$bus.$emit(item.id, getmappingPara(infoMapData, item)));
            let popupList = filter(interactionList, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, infoMapData));
            forEach(popupList, (item: any) => component.$popup.open(item, getmappingPara(infoMapData, item), getstringifyPara(infoMapData, item)));
            let jumpList = filter(interactionList, it => getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, infoMapData));
            forEach(jumpList, (item: any) => dealJump(item, infoMapData));
            let layerList = filter(interactionList, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, infoMapData));
            forEach(layerList, (item: any) => component.$bus.$emit(item.id, getmappingPara(infoMapData, item)));
        };
        const newItem = {
            ...itemCur,
            ...(isHasInteraction ? { fn: interactionFn } : {})
        };
        dataList.push(newItem);
    });
    return dataList;
}

export function setData(name: "field" | "title" | "image" | "button", text: string, value: string | null = "", type: "interaction" | "field" = "field") {
    return {
        id: nanoid(),
        name: name,
        text: text,
        value: value,
        field: value,
        type: type,
        style: {},
        styleFn: "function deal(item, data, field) { \n return {}; \n}"
    };
}

export function cycleSetData(dataLength: number, callback: Function) {
    for (let i = 0; i < dataLength; i++) {
        callback();
    }
}

function mergeSimpleData(show: boolean, prevData: InfoData[], key: string, fn: Function) {
    if (!show) return [];
    const ov = prevData.filter(g => g.name === key);
    return ov.length === 0 ? [fn()] : ov;
}

function mergeData(count: number, prevData: InfoData[], key: string, fn: Function) {
    if (!count) return [];
    let arr: InfoData[] = [];
    const ov = prevData.filter(g => g.name === key);
    const ovCount = ov.length;

    if (ovCount === 0) {
        cycleSetData(count, () => {
            arr.push(fn());
        });
    } else if (count === ovCount) {
        arr = arr.concat(ov);
    } else if (ovCount > count) {
        arr = ov.slice(0, count);
    } else if (count > ovCount) {
        const diffConut = count - ovCount;
        let diffArr: InfoData[] = [];
        cycleSetData(diffConut, () => {
            diffArr.push(fn());
        });
        arr = ov.concat(diffArr);
    }
    return arr;
}

export function initInfoData(infoConf: InfoConf, prevData: InfoData[]) {
    const { titleConf, contentConf, buttonConf } = infoConf;
    const isShowTitle = titleConf.show;
    const contentLength = (contentConf.show && contentConf.count) || 0;
    const buttonCount = (buttonConf.show && buttonConf.count) || 0;

    const titleData = mergeSimpleData(isShowTitle, prevData, "title", () => setData("title", "标题"));
    const buttonData = mergeData(buttonCount, prevData, "button", () => setData("button", "按钮", null, "interaction"));
    const fieldData = mergeData(contentLength, prevData, "field", () => setData("field", "字段"));
    return [...titleData, ...fieldData, ...buttonData];
}
