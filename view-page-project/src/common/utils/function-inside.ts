import { findIndex } from "lodash-es";
import { getConfigData } from "@/common/utils/function";

export const customModuleName = {
    name: "customModuleName",
    displayName: "名称获取(用于hook中自定义获取组件)",
    warp: "w-item",
    config: {
        align: "vertical"
    },
    value: [
        {
            name: "name",
            displayName: "名称获取(用于hook中自定义获取组件)",
            value: "",
            type: "w-input"
        }
    ]
};

function dealItem(configs: Array<any>, obj: any, prop: string, index: number) {
    const isExists = configs.some(item => item[prop] === obj[prop]);

    if (!isExists) {
        configs.splice(index + 1, 0, obj);
        return true;
    }

    return false;
}

export function setConfigToItem(configs: Array<any>, one: { obj: any; prop: string; propValBefore: string }, two: { obj: any; prop: string; propValBefore: string }) {
    if (!Array.isArray(configs)) return false;

    const oneIndex: number = findIndex(configs, [one.prop, one.propValBefore]);

    if (oneIndex > -1) {
        return dealItem(configs, one.obj, one.prop, oneIndex);
    } else {
        const twoIndex: number = findIndex(configs, [two.prop, two.propValBefore]);
        if (twoIndex > -1) {
            return dealItem(configs, two.obj, two.prop, twoIndex);
        }
    }

    return false;
}

export function getConfigToItem(configs: any) {
    if (Array.isArray(configs)) {
        const { name } = getConfigData(configs, [{ one: "customModuleName", two: "name" }]);
        return name?.value || "";
    }

    return configs?.customModuleName?.name || "";
}
