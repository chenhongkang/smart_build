import { cloneDeep, findIndex, remove, maxBy } from "lodash-es";
import Popup, { InfoDa } from "./src";
import router from "../../router";
import Bus from "@/common/bus/bus";

const getDoc = (win: Window): any => {
    let curDoc;
    try {
        curDoc = win.document;
    } catch (error) {
        let i = 0;
        while (i <= window.frames.length) {
            let res = getDoc(win.frames[i]);
            i++;
            if (res) {
                curDoc = res;
                break;
            }
        }
    }
    return curDoc;
};

const getEligible = (item: any, info: any): any => {
    if (info.popupType === "exist" && item?.info.popupType === "exist") {
        return item.info?.id === info.id || item.info?.popupPage === info.popupPage;
    }
    return item.info?.id === info.id;
};

const getUnEligible = (item: any, info: any): any => {
    if (info.popupType === "exist" && item?.info.popupType === "exist") {
        return item.info?.id !== info.id || item.info?.popupPage !== info.popupPage;
    }
    return item.info?.id !== info.id;
};

const getPopup = (popups: Array<any>): any => {
    return maxBy(popups, item => {
        if (item.isShow) return item.zIndex;
        return -1;
    });
};

const getCloseMatcher = (target?: string | InfoDa) => {
    if (!target) {
        return () => true;
    }
    if (typeof target === "string") {
        // 通过id关闭弹窗
        return (item: any) => item.info?.id === target;
    }
    const targetId = target.downstream; // 通过交互对象关闭弹窗
    return (item: any) => item.info?.popupPage === targetId || item.info?.popupUrl === targetId; //内部弹窗和外部弹窗
};

const install: any = function(Vue: any, opts?: { containerId: string }) {
    if (install.installed) return;
    let containerId = opts?.containerId || "app";
    let popups: Array<any> = [];
    let maxLength = 10;

    const getInstance = (info: InfoDa, para?: any, paraStr?: string, cbPara?: { [x: string]: (p: any) => void }, onlyReturnInstance = false) => {
        maxLength = (<any>window).webSetting?.cache?.popupSize || 10;
        if (!info || !info.id) console.error("数据有误");
        let noForeverPopups = popups.filter(item => !item.info?.isForever);
        let length = noForeverPopups?.length;
        let curPopupIndex = findIndex(popups, item => getEligible(item, info));
        let curPopup = popups[curPopupIndex];
        if (curPopup) {
            popups.forEach(item => {
                if (getUnEligible(item, info)) item.change(0);
            });
            curPopup.info = info;
            curPopup.para = para;
            curPopup.paraStr = paraStr;
            curPopup.cbPara = { ...curPopup.cbPara, ...cbPara };
            curPopup.change(popups.length);
            if (popups?.length > 1) {
                popups.splice(curPopupIndex, 1);
                popups.push(curPopup);
            }
            return curPopup;
        } else {
            if (length >= maxLength) {
                let outPopup = noForeverPopups?.shift();
                remove(popups, item => item?.info?.id === outPopup?.info?.id);
                outPopup?.hide();
                Vue.nextTick(() => {
                    outPopup?.close();
                });
            }
            const popupComponent = new (Vue.extend(Popup))({ propsData: { info, para, paraStr, cbPara: { ...cbPara } }, router });
            popupComponent.$mount();
            popups.push(popupComponent);
            popupComponent.change(popups.length);
            let curDocument: Document = getDoc((<any>window).self === (<any>window).top ? (<any>window).top : (<any>window).self);
            if (!onlyReturnInstance) {
                (<HTMLDivElement>curDocument?.querySelector(`#${containerId}`)).appendChild(popupComponent.$el);
            }
            return popupComponent;
        }
    };

    const popupWK = {
        open: (info: InfoDa, para?: any, paraStr?: string, cbPara?: { [x: string]: (p: any) => void }) => {
            const templateInfo = cloneDeep(info);
            const instance = getInstance(templateInfo, cloneDeep(para), paraStr, cbPara);
            Vue.nextTick(() => {
                instance.show();
                if (info.aiInteractionId) {
                    Bus.$emit(`${info.aiInteractionId}_complete`);
                }
            });
        },
        close: (id?: string | InfoDa) => {
            if (id) {
                const curPopupList = remove(popups, getCloseMatcher(id));
                curPopupList.forEach(item => item.close());
            } else {
                popups.forEach(item => {
                    item.close();
                });
                popups = [];
            }
        },
        hide: (info: InfoDa) => {
            let curPopup = popups.find(item => item.info?.id === info.id);
            curPopup?.immediateHide?.();
        },
        hideByName: (popupName: string) => {
            const curPopupList = popups.filter(item => item.info?.popupName === popupName);
            curPopupList.forEach(item => item.immediateHide());
        },
        closeByDelete: () => {
            const curPopup = getPopup(popups);
            if (curPopup?.isShow) popupWK.close(curPopup?.info?.id);
        },
        closeByName: (popupName: string) => {
            const curPopupList = remove(popups, item => item.info?.popupName === popupName);
            curPopupList.forEach(item => item.close());
        },
        getInstance: (info: InfoDa, para?: any, paraStr?: string, cbPara?: { [x: string]: (p: any) => void }, onlyReturnInstance = false) => {
            const templateInfo = cloneDeep(info);
            return getInstance(templateInfo, cloneDeep(para), paraStr, cbPara, onlyReturnInstance);
        }
    };

    Vue.prototype.$popup = popupWK;
};

export default { install };
