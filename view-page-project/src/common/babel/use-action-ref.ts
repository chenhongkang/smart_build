import { transform } from "./transform";
import { merge } from "lodash-es";

export async function executeRefAction(that: any, actionInfo: any, actionModule: any, defaultParams: any) {
    if (actionInfo.type === "GLOBAL" && actionInfo.globalScriptCode) {
        try {
            const getRefAction = (vueInstance: any) => {
                let refActions = vueInstance.refActions;
                if (!refActions) {
                    refActions = transform(actionModule?.compiled, that);
                }
                return refActions;
            };

            let refActions = getRefAction(that);
            const params = JSON.parse(actionInfo.content) || {};

            const _this = { ...refActions, params };
            merge(that, _this);
            let fun = refActions[actionInfo.globalScriptCode];
            if (fun) {
                return fun.call(that, defaultParams);
            }
        } catch (error) {
            console.warn(`事件${actionInfo.name}在执行${actionInfo.event}监听事件执行时出现异常`, error);
            return false;
        }
    }
}
