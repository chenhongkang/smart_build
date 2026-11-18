import { assignIn, cloneDeep, find, forEach, get, isArray, isBoolean, isEmpty, isNil, isObject, isObjectLike, isString, last, map, merge, round, sampleSize, uniq, filter } from "lodash-es";
import { loopItem, renderRecord } from "javascriptx";
import { getDataMapping, transformDataType } from "./dataMappingParse";
import { emptyImage, errorImage } from "@/common/utils/image";
import router from "@/router";
import qs from "qs";
import dayjs from "dayjs";
import toFormData from "./form-data";
import { isDownstreamFirstRequestEnabled } from "./interaction-first-request";
import { executeCustomAction } from "../babel/custom-action";
import { executeRefAction } from "../babel/use-action-ref";
import { Credential } from "@/common/utils/credential";

const md5 = require("md5");
export { toFormData };
export { renderRecord };

// 同一个异步函数在参数相同且请求仍在进行中时，复用前一次 Promise。
export function singleFlightAsync<T extends (...args: any[]) => Promise<any>>(fn: T, keyResolver?: (...args: Parameters<T>) => string): T {
    const pendingMap = new Map<string, Promise<ReturnType<T>>>();

    const wrapped = ((...args: Parameters<T>) => {
        const key = keyResolver ? keyResolver(...args) : JSON.stringify(args);
        const pending = pendingMap.get(key);
        if (pending) return pending;

        const current = Promise.resolve(fn(...args))
            .then(res => res as ReturnType<T>)
            .finally(() => {
                pendingMap.delete(key);
            });

        pendingMap.set(key, current);
        return current;
    }) as T;

    return wrapped;
}

export const isFurl = (value = "") => {
    let str = value.toLocaleLowerCase();
    return str.indexOf("http://") === 0 || str.indexOf("https://") === 0;
};

export const isLocalStaticResourceUrl = (value = "") => {
    const path = `${value}`
        .trim()
        .replace(/^\.\/+/, "")
        .replace(/^\/+/, "");
    return path.indexOf("static/") === 0 || path.indexOf("wukong/static/") === 0 || path.indexOf("wukongview/static/") === 0 || path.indexOf("favicon") === 0;
};

export const getRandom = () => {
    return window.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967295;
};

export const getProjectName = () => {
    return (<any>window).webSetting?.projectName || "";
};

export const getPicUrl = (value: string) => {
    if (!value) return value;
    if (!(isFurl(value) || value.indexOf((<any>window).webSetting.serviceUrl) === 0 || value.indexOf("data:image") !== -1)) {
        return (<any>window).webSetting?.serviceUrl + value;
    }
    return value;
};

export const getObjSrc = (obj: { value: string; localImg: { [index: string]: string } }) => {
    let { value, localImg } = obj || {};
    if (!value) return value;
    if (!(isFurl(value) || value.indexOf((<any>window).webSetting.serviceUrl) === 0 || value.indexOf("data:image") !== -1)) {
        if (value.indexOf("./assets/") === 0) return localImg[value];
        return (<any>window).webSetting?.serviceUrl + value;
    }
    return value;
};

function isInclude(str: string, list: Array<string>) {
    let curIs = false;
    if (!str || isEmpty(list)) return curIs;
    for (const code of list) {
        if (str.includes(code)) {
            curIs = true;
            break;
        }
    }
    return curIs;
}

export function isMap2d(item: any) {
    let mapCodes = ["Map2d", "Map2D"];
    return isInclude(item?.base?.code, mapCodes) && !isXuanzangMap2d(item);
}

export function isMap3d(item: any) {
    let mapCodes = ["Map3d", "Map3D"];
    return isInclude(item?.base?.code, mapCodes) && !isXuanzangMap3d(item);
}

export function isMapUnity(item: any) {
    let mapCodes = ["MapUnity"];
    return isInclude(item?.base?.code, mapCodes) && !isXuanzangMapUnity(item);
}

export function isXuanzangMap2d(item: any) {
    return isInclude(item?.base?.code, ["XuanzangMap2d"]);
}

export function isXuanzangMap3d(item: any) {
    return isInclude(item?.base?.code, ["XuanzangMap3d"]);
}

export function isXuanzangMapUnity(item: any) {
    return isInclude(item?.base?.code, ["XuanzangMapUnity"]);
}

export function isMapTG(item: any) {
    let mapCodes = ["MapTG"];
    return isInclude(item?.base?.code, mapCodes);
}

export function getTokenInfo() {
    const token = Credential.token || Credential.tokenTemporary;
    return {
        token: token,
        tokenType: "union"
    };
}

export function isMapAmap(item: any) {
    let mapCodes = ["MapAmap"];
    return isInclude(item?.base?.code, mapCodes);
}

export function isMapThree(item: any) {
    let mapCodes = ["MapThree"];
    return isInclude(item?.base?.code, mapCodes);
}

export function isMapWebgl(item: any) {
    let mapCodes = ["MapWebgl"];
    return isInclude(item?.base?.code, mapCodes);
}

export function isMapCode(item: any) {
    return isMap2d(item) || isMap3d(item) || isMapUnity(item) || isXuanzangMap2d(item) || isXuanzangMap3d(item) || isXuanzangMapUnity(item) || isMapTG(item) || isMapAmap(item) || isMapThree(item) || isMapWebgl(item);
}

export function dataURItoBlob(dataURI: string) {
    let byteString = atob(dataURI.split(",")[1]);
    let mimeString = dataURI
        .split(",")[0]
        .split(":")[1]
        .split(";")[0];
    let ab = new ArrayBuffer(byteString.length);
    let ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i);
    }
    return new Blob([ab], { type: mimeString });
}

export function oneOf(value: string, validList: Array<string>) {
    return validList.includes(value);
}

export function getProp<T extends object, K extends keyof T>(obj: T, key: K) {
    return obj[key];
}

export function reduceConfig(config: Array<any>) {
    if (!Array.isArray(config)) return config;

    return config.reduce((result, item) => {
        if (item.type) {
            dealFontFamily(item);
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfig(item.value);
        }
        return result;
    }, {});
}

export function getReducedConfiguration(style: any) {
    const configuration = style?.configuration;
    if (Array.isArray(configuration)) {
        return reduceConfig(configuration) || {};
    }
    if (configuration && isObject(configuration)) {
        return configuration;
    }
    if (style && Array.isArray(style)) {
        return reduceConfig(style) || {};
    }
    if (style && isObject(style)) {
        return style;
    }
    return {};
}

export function dealUsedFontFamilies(usedFontFamilies: unknown) {
    if (!Array.isArray(usedFontFamilies)) {
        console.warn("[preview-font] detail响应缺少usedFontFamilies，请检查前后端版本");
        return;
    }
    usedFontFamilies.forEach(value => {
        if (!isString(value)) return;
        const fontFamily = find(fonts, font => [font?.name, font?.value, font?.realName, font?.storeName].includes(value));
        if (!fontFamily) {
            console.warn(`[preview-font] 未找到字体附件: ${value}`);
            return;
        }
        dealFontByPerformanceMode(fontFamily);
    });
}

/** @deprecated 仅兼容历史组件 UMD；预览字体由 dealUsedFontFamilies 统一加载。 */
export function traverseDealFontFamily(config: any) {
    return config;
}
// 解析配置，并加载字体
export function reduceConfigWithFont(config: Array<any>) {
    if (!Array.isArray(config)) return config;

    return config.reduce((result, item) => {
        if (item.type) {
            dealFontFamily(item);
            result[item.name] = item.value;
        } else {
            result[item.name] = reduceConfigWithFont(item.value);
        }
        return result;
    }, {});
}

export function getGlobalFilterStyle(config: any) {
    if (config?.enabled !== true) return "none";
    const normalize = (value: any, fallback: number, min: number, max: number) => {
        const number = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
        return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
    };
    const hue = normalize(config.hue, 0, -180, 180);
    const saturation = normalize(config.saturation, 100, 0, 100);
    return `hue-rotate(${hue}deg) saturate(${saturation}%)`;
}

export function getPageConfigs(config: any, info?: { width: any; height: any } | undefined) {
    if (!config) return {};
    let { screen, background, cover, logo, preview, map, theme, scrollbar, globalFilter } = getReducedConfiguration(config);
    if (!screen || !background) return {};
    let width = info?.width ?? screen?.width;
    let height = info?.height ?? screen?.height;

    let bg = {};
    if (background?.backgroundStatus === "bgColor") {
        bg = {
            backgroundColor: background?.color,
            backgroundImage: null
        };
    } else if (background?.backgroundStatus === "bgImage") {
        bg = {
            backgroundColor: null,
            backgroundImage: `url(${getPicUrl(background?.image)})`
        };
    } else if (background?.backgroundStatus === "bgNone") {
        bg = {
            backgroundColor: null,
            backgroundImage: null
        };
    } else {
        bg = {
            backgroundColor: background?.color,
            backgroundImage: `url(${getPicUrl(background?.image)})`
        };
    }

    return {
        ...preview,
        ...screen,
        width,
        height,
        style: {
            width: width + "px",
            height: height + "px",
            filter: getGlobalFilterStyle(globalFilter),
            ...bg
        },
        cover,
        logo,
        map,
        theme,
        scrollbar
    };
}

export function updateConfig(config: Array<any>, para: { one: string; two: string; value: any }) {
    if (!Array.isArray(config)) {
        return config;
    }
    config.forEach(item => {
        if (item.name === para.one) {
            item.value?.forEach((it: any) => {
                if (it.name === para.two) it.value = para.value;
            });
        }
    });

    return config;
}

export function setConfigData(config: Array<any>, list: Array<{ one: string; two: string; value: any }>) {
    if (!Array.isArray(config)) return config;
    config.forEach(item => {
        forEach(list, current => {
            if (item.name === current.one) {
                item.value?.forEach((it: any) => {
                    if (it.name === current.two) it.value = current.value;
                });
            }
        });
    });
}

export function syncScreenPosition(info: any) {
    if (!info?.style?.configuration) return;
    setConfigData(info.style.configuration, [
        { one: "screen", two: "x", value: info.x },
        { one: "screen", two: "y", value: info.y }
    ]);
}

/**
 * 获取config中的配置
 * config: 配置对象
 * one: 一级配置名称
 * two: 二级配置名称
 */
export function getConfigData(config: Array<any>, list: Array<{ one: string; two: string }>) {
    let data: any = {};
    if (!Array.isArray(config)) return data;
    forEach(list, item => {
        let oneData = find(config, ["name", item.one]);
        if (!data[item.two]) data[item.two] = find(oneData?.value, ["name", item.two]);
    });
    return data;
}

export function getScreen(item: any, moduleConfig?: any) {
    let data: any = {};
    if (moduleConfig && moduleConfig.width && moduleConfig.height) {
        data = { x: moduleConfig.x, y: moduleConfig.y, width: moduleConfig.width, height: moduleConfig.height };
    } else {
        const screen = getReducedConfiguration(item.style).screen || {};
        data = { x: screen?.x, y: screen?.y, width: screen?.width, height: screen?.height };
    }
    return data;
}

export function getParents(id: string, data: Array<any>) {
    for (const i in data) {
        if (data[i].id === id) return [data[i].id];
        if (data[i].children) {
            const result: any = getParents(id, data[i].children);
            if (result !== undefined) return result.concat(data[i].id);
        }
    }
}

export function toFixed(num: number, decimal = 1) {
    let numStr = num.toString();
    let index = numStr.indexOf(".");
    if (index !== -1) {
        numStr = numStr.substring(0, decimal + index + 1);
    } else {
        numStr = numStr.substring(0);
    }
    return Number(parseFloat(numStr).toFixed(decimal));
}

export function loadScript(param: { para: any; attr?: "defer" | "async" }) {
    return new Promise((resolve, reject) => {
        try {
            let { para, attr } = param;
            if (isEmpty(para) || !para.src || !para.code || !para.version) return;
            let version = para.version.replaceAll(".", "_");
            if (document.querySelector(`#js_${para.code}_${version}`)) {
                resolve(loadScript);
                return;
            }
            let script: any = document.createElement("script");
            script.id = `js_${para.code}_${version}`;
            script.type = "text/javascript";
            if (attr) script[attr] = true;
            script.onload = () => {
                resolve(loadScript);
            };
            script.onerror = (err: any) => {
                reject(err);
            };
            script.src = para.src;
            document.head.appendChild(script);
        } catch (err) {
            reject(err);
        }
    });
}

export function loadScriptNew(param: { para: any; attr?: "defer" | "async" }) {
    return new Promise((resolve, reject) => {
        try {
            let { para, attr } = param;
            if (isEmpty(para) || !para.src || !para.code || !para.version) return;
            let version = para.version.replaceAll(".", "_");
            const scriptDom = document.querySelector(`#js_${para.code}_${version}`);
            if (scriptDom) {
                scriptDom.addEventListener("load", () => {
                    resolve(loadScript);
                });
                return;
            }
            let script: any = document.createElement("script");
            script.id = `js_${para.code}_${version}`;
            script.type = "text/javascript";
            if (attr) script[attr] = true;
            script.onload = () => {
                resolve(loadScript);
            };
            script.onerror = (err: any) => {
                reject(err);
            };
            script.src = para.src;
            document.head.appendChild(script);
        } catch (err) {
            reject(err);
        }
    });
}

export function loadLink(param: { para: any; as?: string; el?: Document }) {
    return new Promise((resolve, reject) => {
        try {
            let { para, rel, as, el } = { ...param, rel: "stylesheet" };
            if (isEmpty(para) || !para.src || !para.code) return;
            let curEl = el || document;
            if (curEl.querySelector(`#css_${para.code}`)) {
                resolve(loadLink);
                return;
            }
            let link = curEl.createElement("link");
            link.id = `css_${para.code}`;
            link.rel = rel;
            if (as) link.as = as;
            link.onload = () => {
                resolve(loadLink);
            };
            link.onerror = (err: any) => {
                reject(err);
            };
            link.href = para.src;
            curEl.head.appendChild(link);
        } catch (error) {
            reject(error);
        }
    });
}

export function hasApacity(str: string) {
    if (!str || !isString(str)) {
        return false;
    }
    if (str.includes("#")) {
        let aNum = str.replace(/#/, "").split("");
        let apacity = "";
        if (aNum.length !== 6 && aNum.length !== 3) apacity = str?.slice(-2);
        if (apacity === "00") return;
    } else if (str.includes("rgba(")) {
        let val: any = str.match(/(\d(\.\d+)?)+/g);
        return val[3] !== "0";
    }
    return true;
}

export function getStr(str: string) {
    if (!str) return "";
    let index = str.indexOf("/file");
    if (index < 0) return "";
    return str.substring(index, str.length);
}

export function isAInB(aList: Array<string>, bList: Array<string>) {
    for (const item of aList) {
        if (!bList.includes(item)) return false;
    }
    return true;
}

export function isAOneInB(aList: Array<string>, bList: Array<string>) {
    for (const item of aList) {
        if (bList.includes(item)) return true;
    }
    return false;
}

export function hexToAlpha(hex: string) {
    let decimal = parseInt(hex, 16) ?? 255;
    if (isNaN(decimal)) decimal = 255;
    return round(decimal / 255, 2);
}

export function hexToRgbaArray(color: string) {
    if (!color) return "";
    let c: any;
    let alpha = 1;
    if (color.includes("#")) {
        alpha = hexToAlpha(color.substring(7));
        color = color.substring(0, 7);
    }
    if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(color)) {
        c = color.substring(1).split("");
        if (c.length == 3) {
            c = [c[0], c[0], c[1], c[1], c[2], c[2]];
        }
        c = "0x" + c.join("");
        return [(c >> 16) & 255, (c >> 8) & 255, c & 255, alpha];
    } else return color;
}

export function hexToRgbA(color: string) {
    let array = hexToRgbaArray(color);

    if (Array.isArray(array)) {
        return "rgba(" + array.join(",") + ")";
    } else return color;
}

export function hexToRgbA255(color: string) {
    let array = hexToRgbaArray(color);

    if (Array.isArray(array)) {
        array[3] = round(255 * array[3]);
        return array;
    } else return color;
}

export function getLegendPosition(val: string) {
    let position = { left: "auto", top: "auto", right: "auto", bottom: "auto" };
    if (val?.includes("top")) position.top = "top";
    if (val?.includes("bottom")) position.top = "bottom";
    if (val?.includes("middle")) position.top = "middle";
    if (val?.includes("left")) position.left = "left";
    if (val?.includes("center")) position.left = "center";
    if (val?.includes("right")) position.left = "right";
    return position;
}

export function getRgbaPointOne(str: string, opacity = 0.2) {
    str = hexToRgbA(str);
    return str?.replace(", 1)", `, ${opacity})`)?.replace(",1)", `, ${opacity})`);
}

export function getFunction(this: any, codeFunc: string) {
    try {
        let func = new Function(`return ${codeFunc};`);
        let currentFunc = func.bind(this);
        return currentFunc();
    } catch (err) {
        console.log(err);
    }
}

export async function dealHook(hookFun: string, that: any, ...para: any[]) {
    if (!hookFun || typeof hookFun !== "string") return;
    try {
        await getFunction(hookFun)(that, ...para);
    } catch (error) {
        console.error(error);
    }
}

export function getInteraction(
    isEnable: boolean,
    interaction: any,
    para: { [index: string]: any },
    type?: string | "isAll" | "isTurn",
    isActive?: boolean,
    interactiveType?: "autoReverse" | "customConfig"
) {
    if (type === "isAll") return isEnable;
    let interactionEnable = isEnable;
    if (isEnable && interaction?.logicEnable) {
        let code = interaction.logicContent;
        if (interaction.logicType === "edit") {
            code = interaction.logicEditContent.current.replace("state == 'all'", true);
            if (!interactiveType || interactiveType === "autoReverse") {
                code = code.replace("state == 'checked'", true).replace("state == 'uncheck'", true);
            }
        }
        let implementCur = false;
        try {
            const checked = isBoolean(isActive) ? (isActive ? "checked" : "uncheck") : "all";
            implementCur = getFunction(code)(para, checked);
        } catch (err) {
            console.log(err);
        }
        interactionEnable = code && !isEmpty(para) && implementCur;
    }
    return type === "isTurn" && isEnable ? !interactionEnable : interactionEnable;
}

export function getCardData(enable: boolean, filterStr: string, data: any, res: any = {}, strict = false) {
    if (enable && filterStr && data) {
        try {
            data = getFunction(filterStr)(data, res);
        } catch (err) {
            if (strict) throw err;
            console.log(err);
        }
    }
    return data;
}

export function getStaticData(data: any, para?: any, hasBrackets?: boolean, strict = false) {
    if (!data) return [];
    let cardData = [];
    if (data.beControlled) {
        if (!isEmpty(para) || (strict && para && typeof para === "object" && !Array.isArray(para))) cardData = hasBrackets ? cloneDeep(para) : [cloneDeep(para)];
    } else {
        if (!data.cardData) return [];
        cardData = getRenderText(cloneDeep(data.cardData), { ...(<any>window).globalPara, ...para });
    }
    return getCardData(data.extractorEnable, data.extractor, cardData, {}, strict);
}

// data: Array<any> | object
function getStaticDataNone(data: any) {
    forEach(data, (val: any, key: any) => {
        if (isObjectLike(val)) {
            data[key] = getStaticDataNone(val);
        } else {
            data[key] = key === "x" || key === "y" ? null : "null";
        }
    });
    return data;
}

function getDealData(res: any, that: any, data: any, cmpCb: Function) {
    if (!res || res.hasError) {
        res?.message && console.error(res.message);
        return false;
    }
    try {
        const extractorResult = getCardData(data.extractorEnable, data.extractor, res.result || [], res, that.strictDataProcessing === true);
        const mappingData = data.dataMappingEnable ? getDataMapping(extractorResult, data.dataMapping) : extractorResult;
        cmpCb(mappingData, extractorResult);
        return true;
    } catch (error) {
        console.error(error);
        return false;
    }
}

async function requestData(that: any, para: any, cb: Function, cmpCb: Function) {
    if (that.isScopedDataCurrent && !that.isScopedDataCurrent()) return;
    const beginRequest = () => (that.beginScopedDataRequest ? that.beginScopedDataRequest() : () => true);
    const { data, request } = para;
    let bypassCache = !!para.bypassCache;
    if (!(<any>window)._queue) (<any>window)._queue = {};
    if (!(<any>window)._cache) (<any>window)._cache = {};
    const _queue = (<any>window)._queue;
    const _cache = (<any>window)._cache;
    let totalData = data;
    let subscribers = [{ that, data, cmpCb }];
    const id = data.subLayer?.id ? `${data.id}_${data.subLayer?.id}` : data.id;
    const _cacheID = id + md5(JSON.stringify(request));
    if (!bypassCache && _cache[_cacheID]) {
        if (!beginRequest()()) return;
        const handled = getDealData(_cache[_cacheID], that, data, (mappingData: any, extractorResult: any) => cmpCb(mappingData, extractorResult, "success"));
        if (!handled) cmpCb([], undefined, "error");
        return;
    }
    const oldReq = _queue[id];
    if (oldReq) {
        clearTimeout(oldReq.timer);
        totalData = merge({}, oldReq.data, totalData);
        subscribers = [...oldReq.subscribers, ...subscribers];
        bypassCache = bypassCache || oldReq.bypassCache;
    }
    const getTransformationKey = (subscriber: any) => {
        const { extractorEnable, extractor, dataMappingEnable, dataMapping } = subscriber.data;
        return md5(JSON.stringify({ extractorEnable, extractor, dataMappingEnable, dataMapping, strictDataProcessing: subscriber.that.strictDataProcessing === true }));
    };
    const captureSubscribers = () => {
        const guards = subscribers.map(item => ({ item, current: item.that.beginScopedDataRequest ? item.that.beginScopedDataRequest() : () => true }));
        return () => guards.filter(guard => guard.current()).map(guard => guard.item);
    };
    const notifySubscribers = (res: any, recipients = subscribers) => {
        const subscriberGroups = recipients.reduce((groups: any, subscriber: any) => {
            const key = getTransformationKey(subscriber);
            if (!groups[key]) groups[key] = [];
            groups[key].push(subscriber);
            return groups;
        }, {});
        const groups: any[][] = Object.keys(subscriberGroups).map(key => subscriberGroups[key]);
        const shouldCloneResponse = groups.length > 1;
        forEach(groups, (group: any[]) => {
            const subscriber = group[0];
            const handled = getDealData(shouldCloneResponse ? cloneDeep(res) : res, subscriber.that, subscriber.data, (mappingData: any, extractorResult: any) => {
                group.forEach(item => item.cmpCb(mappingData, extractorResult, "success"));
            });
            if (!handled) group.forEach(item => item.cmpCb([], undefined, "error"));
        });
    };
    const req = { data: totalData, subscribers, timer: 0, bypassCache };
    _queue[id] = req;
    req.timer = setTimeout(async () => {
        const recipients = captureSubscribers();
        if (!recipients().length) {
            if (_queue[id] === req) delete _queue[id];
            return;
        }
        let res;
        delete _queue[id];
        if (!req.bypassCache && _cache[_cacheID]) {
            notifySubscribers(_cache[_cacheID], recipients());
            return;
        }
        try {
            res = await cb();
        } catch (error) {
            console.error(error);
            res = undefined;
        }
        if (!recipients().length) return;
        _cache[_cacheID] = res;
        setTimeout(() => delete _cache[_cacheID], 1000);
        notifySubscribers(res, recipients());
    }, 100);

    if (compareLowerCase(data?.type, "DynamicData") && data.refreshEnable && data.refreshInterval && that.$route.name === "view" && !that.hide) {
        that.$timer.clearInterval(that, `${data.type}${id}`);
        that.$timer.setInterval(
            that,
            `${data.type}${id}`,
            async () => {
                if (that.isScopedDataCurrent && !that.isScopedDataCurrent()) return;
                const recipients = captureSubscribers();
                if (compareLowerCase(that.data?.type, "StaticData") || that.hide) {
                    that.$timer.clearInterval(that, `${data.type}${id}`);
                    return;
                }
                let res;
                try {
                    res = await cb(true);
                } catch (error) {
                    console.error(error);
                    res = undefined;
                }
                notifySubscribers(res, recipients());
            },
            data.refreshInterval
        );
    } else {
        that.$timer.clearInterval(that, `${data.type}${id}`);
    }
}

export function setGlobalParams() {
    (window as any).globalPara = {
        global_year: dayjs().year(),
        global_month: dayjs().get("month") + 1,
        global_day: dayjs().get("date"),
        global_time: dayjs().format("YYYY-MM-DD HH:mm:ss"),
        global_date: dayjs().format("YYYY-MM-DD"),
        global_region_code: Credential.region?.code,
        global_region_name: Credential.region?.name,
        global_region_id: Credential.region?.id,
        global_region_type: Credential.region?._grade?.value,
        global_senior_id: Credential.region?.parentId
    };
}

// data: Array<any> | object
function getRenderText(data: any, para: any) {
    forEach(data, (val: any, key: any) => {
        if (isObjectLike(val)) {
            data[key] = getRenderText(val, para);
        } else {
            if (`${val}`?.includes("{") || `${val}`?.includes("[#")) data[key] = renderRecord(val, para, { startString: "{", stopString: "}" });
        }
    });
    return data;
}

function getQueryParamsStringify(obj: any) {
    return Object.keys(obj)
        .map(k => k + "=" + obj[k])
        .join("&");
}

function getUrl(request: { queryParams: any; url: string | string[] }, url: any) {
    if (isEmpty(request.queryParams)) return url;
    const queryPara = encodeURI(getQueryParamsStringify(request.queryParams));
    return request.url?.includes("?") ? `${url}&${queryPara}` : `${url}?${queryPara}`;
}

function dealTestRunRequest(testRunConfig: any, para: any) {
    const config = JSON.parse(testRunConfig || "[]");
    const regExp = new RegExp("(?<={)[\\s\\S]+(?=})");
    const testRunParams = config.reduce((acc: any, cur: any) => {
        const matchKey = cur.key.match(regExp)?.[0];
        if (matchKey) {
            acc[matchKey] = transformDataType(cur.value, cur.type);
        }
        return acc;
    }, {});
    return assignIn(para, testRunParams);
}

function dealRequest(params: any, request: any) {
    let para = cloneDeep(params);
    let templateArr = ["header", "queryParams", "body", "pathParams"];
    forEach(templateArr, item => (request[item] = getRenderText(request[item], para)));
    return request;
}

function dealRequestUrl(request: any) {
    let urlArr: Array<string> = request.url?.split("?");
    forEach(urlArr, (item, index) => {
        urlArr[index] = renderRecord(item, index === 0 ? request.pathParams : request.queryParams, { startString: "{", stopString: "}" });
    });
    let url = urlArr.join("?");
    if (url) request.url = url;
    // if (url) request.url = getUrl(request, url);
    return request;
}

export function dealParamFilter(data: any, paraClone: any) {
    if (data.testRunConfig) {
        paraClone = dealTestRunRequest(data.testRunConfig, paraClone);
    }
    let request = dealRequest(paraClone, data.request);
    let returnData = { request, para: paraClone };
    if (data.paramFilterEnable && data.paramFilter) {
        try {
            returnData = getFunction(data.paramFilter)(returnData);
        } catch (err) {
            console.log(err);
        }
    }
    return { request: dealRequestUrl(returnData.request), paraClone: returnData.para };
}

function errorInfo(info: string, that: any, data: any, cb: Function) {
    cb([], undefined, "error");
    const componentCode = that.$attrs?.base?.code;
    console.error(`组件${componentCode}${info},对应数据id：${data?.id}`);
    return [];
}

function getTimeout(data: { timeoutTime: any }) {
    if ((<any>window).webSetting?.serveTimeout) return { timeout: (<any>window).webSetting?.serveTimeout };
    return data.timeoutTime ? { timeout: data.timeoutTime } : {};
}

function getRequest(request: any, timeout: any, requestNew?: any) {
    let method = (requestNew?.method || request.method)?.toLowerCase();
    let paramsBody = requestNew?.body || request.body;
    let params = requestNew?.queryParams || request.queryParams;
    let headers = { ...request.header, ...requestNew?.header };
    if ((requestNew?.bodyType || request.bodyType) === "Form") {
        paramsBody = toFormData(paramsBody);
        delete headers["Content-Type"];
    }
    if ((requestNew?.bodyType || request.bodyType) === "X_www_form_urlencoded") paramsBody = qs.stringify(paramsBody);
    let paraService = [requestNew?.url || request.url, paramsBody, { params, headers, ...timeout, noStatus401: true, directProxy: true }];
    if (method !== "post") {
        paraService = [requestNew?.url || request.url, { params, data: paramsBody, headers, ...timeout, noStatus401: true, directProxy: true }];
    }
    return { method, paraService };
}

function loadDynamicData(that: any, data: any, para: any, cb: Function, bypassCache = false) {
    if (that.isScopedDataCurrent && !that.isScopedDataCurrent()) return;
    try {
        if (!data.request.url) return errorInfo("无请求地址！", that, data, cb);
        let { request } = dealParamFilter(cloneDeep(data), { ...cloneDeep((<any>window).globalPara), ...para });
        let timeout = getTimeout(data);
        if (data.proxy) {
            if (!data.id) return errorInfo("无组件数据id！", that, data, cb);
            requestData(
                that,
                { data, request, bypassCache },
                async (isRenew: boolean) => {
                    if (isRenew) {
                        const requestAndPara = dealParamFilter(cloneDeep(data), { ...cloneDeep((<any>window).globalPara), ...para });
                        const requestNew = requestAndPara?.request;
                        request = { ...request, ...requestNew, url: requestNew?.url || request.url };
                    }
                    return await that.service.post(
                        `/unity/card-data/${data.id}/direct/serve`,
                        { ...request, ...timeout },
                        {
                            noStatus401: true,
                            ...timeout,
                            baseURL: (<any>window).webSetting?.serveUrl || (<any>window).webSetting?.serviceUrl
                        }
                    );
                },
                cb
            );
        } else {
            let { method, paraService } = getRequest(request, timeout);
            requestData(
                that,
                { data, request: paraService, bypassCache },
                async (isRenew: boolean) => {
                    if (isRenew) {
                        const requestAndPara = dealParamFilter(cloneDeep(data), { ...cloneDeep((<any>window).globalPara), ...para });
                        request = getRequest(request, timeout, requestAndPara?.request);
                    }
                    return await that.service?.[method](...paraService);
                },
                cb
            );
        }
    } catch (error) {
        console.error(error);
        cb([], undefined, "error");
    }
}

function getParentCur(that: any) {
    let parent: any = null;
    const getParent = (that: any) => {
        if (!that) return;
        if (that.$parent?.getReadyState) {
            parent = that.$parent;
        } else {
            const res: any = getParent(that.$parent);
            if (res) parent = res;
        }
    };

    getParent(that);
    return parent;
}

function getLayerOnInteractionSize(onInteraction: Array<any>) {
    return filter(onInteraction, (item: any) => item?.upstreamType === "CARD" && item?.downstreamType === "LAYER")?.length || 0;
}
function stopDataRequest(that: any, status: "idle" | "error" = "idle") {
    if ("dataRequestStatus" in that) that.dataRequestStatus = status;
    that?.setShowLoading?.(false);
}

function isLayerReadyState(curComp: any, that: any) {
    if (!curComp || !curComp.onInteraction) return true;
    let readyList: Array<string> = [];
    let emptyList: Array<string> = [];
    forEach(curComp.onInteraction, item => {
        if (item?.upstreamType !== "CARD" || item?.downstreamType !== "LAYER") return;
        if (item.upstream === item.downstream || isDownstreamFirstRequestEnabled(item)) {
            emptyList.push(item.upstream);
            return;
        }
        const upComp = (<any>that.$refs[item.upstream])?.[0];
        if (upComp?.dataRequestStatus === "error") curComp.dataRequestStatus = "error";
        else if (upComp?.hide || upComp?.data?.beControlled) {
            emptyList.push(item.upstream);
        } else if (upComp?.dataRequestStatus === "success" || (upComp?.dataRequestStatus === undefined && !isEmpty(upComp?.cardData))) {
            readyList.push(item.upstream);
        }
    });
    return readyList?.length + emptyList?.length === getLayerOnInteractionSize(curComp.onInteraction);
}

export async function getHasInteraction(paramsObj: { that: any; data: any; para?: any; cb: Function }) {
    const { that, data, para, cb } = paramsObj;
    if (that?._props?.hasOwnProperty("emap")) {
        loadDynamicData(that, data, para, cb, false);
    } else if (!that.hide) {
        const parent = getParentCur(that);
        if (!parent) return stopDataRequest(that);
        parent.$nextTick(() => {
            if (parent.getReadyState(that)) {
                loadDynamicData(that, data, para, cb, false);
            } else {
                stopDataRequest(that, that.dataRequestStatus === "error" ? "error" : "idle");
            }
        });
    } else {
        stopDataRequest(that);
    }
}

export async function getHasLayerInteraction(paramsObj: { that: any; data: any; para?: any; cb: Function }) {
    const { that, data, para, cb } = paramsObj;
    if (that.hide) return stopDataRequest(that);
    const parent = getParentCur(that);
    if (!parent) return stopDataRequest(that);
    parent.$nextTick(() => {
        if (isLayerReadyState(that, parent)) {
            loadDynamicData(that, data, para, cb, false);
        } else {
            stopDataRequest(that, that.dataRequestStatus === "error" ? "error" : "idle");
        }
    });
}

export async function getDynamicData(paramsObj: { that: any; data: any; para?: any; cb: Function; bypassCache?: boolean }) {
    let { that, data, para, cb, bypassCache } = paramsObj;
    if (!data || !data.request) return errorInfo("无请求request！", that, data, cb);
    if (data?.beControlled && that?.$route?.name === "view") {
        stopDataRequest(that);
        return;
    }
    if (that?.$route?.name !== "view") {
        loadDynamicData(that, data, para, cb, bypassCache);
    } else if (getLayerOnInteractionSize(that?.onInteraction)) {
        getHasLayerInteraction(paramsObj);
    } else if (that.interaction?.onInteractionSize) {
        getHasInteraction(paramsObj);
    } else {
        loadDynamicData(that, data, para, cb, false);
    }
}

export function isReadyState(curComp: any, that: any) {
    if (!curComp || !curComp.onInteraction) return true;
    let readyList: Array<string> = [];
    let emptyList: Array<string> = [];
    forEach(curComp.onInteraction, item => {
        if (item.upstreamType !== "CARD" || item.downstreamType !== "CARD") return;
        if (item.upstream === item.downstream || isDownstreamFirstRequestEnabled(item)) {
            emptyList.push(item.upstream);
            return;
        }
        const upComp = (<any>that.$refs[item.upstream])?.[0];
        if (!upComp) return;
        if (upComp.dataRequestStatus === "error") curComp.dataRequestStatus = "error";
        else if (upComp.hide || upComp.data?.beControlled) {
            emptyList.push(item.upstream);
        } else if (upComp.dataRequestStatus === "success" || (upComp.dataRequestStatus === undefined && !isEmpty(upComp.cardData))) {
            readyList.push(item.upstream);
        }
    });
    if (localStorage.isTest)
        console.log(
            "测试测试",
            readyList?.length + emptyList?.length === curComp?.interaction?.onInteractionSize,
            curComp.data.id,
            readyList,
            emptyList,
            curComp?.interaction?.onInteractionSize,
            curComp.onInteraction
        );
    return readyList?.length + emptyList?.length >= curComp?.interaction?.onInteractionSize;
}

function getCurDownstreams(item: string, interactions: Array<any>) {
    let curDownstreams = (interactions || [])?.flatMap((it: any) => {
        if (it.upstream === item) return [it.downstream];
        return [];
    });
    return uniq(curDownstreams);
}

function dealSortStreams(item: string, interactions: Array<any>, streamMarks: Map<any, any>, dealList: Array<string>) {
    streamMarks.set(item, true);
    forEach(getCurDownstreams(item, interactions), it => {
        if (!streamMarks.get(it)) dealSortStreams(it, interactions, streamMarks, dealList);
    });
    dealList.push(item);
}

export function getInteractionIds(interactions: Array<any>, disabledCards: Array<string>) {
    let upstreams: string[] = [];
    let downstreams: string[] = [];
    let streamMarks = new Map();
    let dealList: string[] = [];

    forEach(interactions || [], (item: any) => {
        if (item.action === "component" && !disabledCards.includes(item.upstream) && !disabledCards.includes(item.downstream)) {
            upstreams.push(item.upstream);
            downstreams.push(item.downstream);
            streamMarks.set(item.upstream, false);
            streamMarks.set(item.downstream, false);
        }
    });

    forEach(uniq([...upstreams, ...downstreams]), (item: any) => {
        if (!streamMarks.get(item)) dealSortStreams(item, interactions, streamMarks, dealList);
    });

    return dealList;
}

export function getConverterPara(para: { [index: string]: any }, parameter: any, strict = false) {
    if (!para || isEmpty(parameter)) return para;
    let { converterEnable, converterContent, globalKey, globalId } = parameter;
    let dealData = para;
    if (converterEnable) {
        try {
            dealData = getFunction(converterContent)(para);
        } catch (err) {
            if (strict) throw err;
            console.log(err);
        }
    }
    if (globalKey) {
        (<any>window).globalPara[globalKey] = dealData;
    }
    if (globalId) {
        (<any>window).globalPara[globalId] = dealData;
    }
    if (localStorage.getItem("debugTrans")) console.log(globalId, dealData);
    return dealData;
}

export function getmappingPara(
    params: { [index: string]: any },
    parameter: { [index: string]: any; mappingEnable: boolean; mapping: Array<{ name: string; text: string; value: string }> },
    strict = false
) {
    let para = cloneDeep(params);
    if (!para || isEmpty(parameter)) return getConverterPara(para, parameter, strict);
    // 兼容数组
    if (isArray(parameter)) {
        forEach(parameter, (item: any) => {
            para[item.name] = get(para, item.value);
            if (para[item.name] === undefined) {
                para[item.name] = item.value;
            }
        });
        return getConverterPara(para, parameter, strict);
    }

    let { mappingEnable, mapping } = parameter;
    let data: any = {};
    if (isBoolean(mappingEnable)) {
        if (!mappingEnable) return getConverterPara({}, parameter, strict);
    } else {
        data = cloneDeep(para);
    }
    if (isEmpty(mapping)) return getConverterPara(para, parameter, strict);
    if (!isEmpty(mapping)) {
        forEach(mapping, (item: any) => {
            // 兼容老版本只有name和value，没有switch和type
            if (item.switch === undefined) {
                item.switch = true;
                item.type = "string";
            }
            if (!item.switch) return;
            data[item.name] = get(para, matchField(item.value));
            if (data[item.name] === undefined) {
                data[item.name] = item.value;
            }
        });
    }
    return getConverterPara(data, parameter, strict);
}

function matchField(curfield: string) {
    return curfield.indexOf("*") >= 0 ? curfield.replaceAll("*", "0") : curfield;
}

export function getstringifyPara(para: { [index: string]: any }, parameter: { mappingEnable: boolean; mapping: Array<{ name: string; text: string; value: string }> }) {
    let data = getmappingPara(para, parameter);
    return qs.stringify(data);
}

export function getUrlParam(name: string) {
    let reg = new RegExp("(^|&)" + name + "=([^&]*)(&|$)");
    const urlStr = window.location.href;
    const state = urlStr.includes("?");
    if (state) {
        let str = urlStr.split("?")[1];
        let r = str.match(reg);
        if (r != null) return decodeURI(r[2]);
    }
    return "";
}

function getStringify(para: any) {
    let data: string[] = [];
    forEach(para, (val: any, key: any) => {
        if (key !== "project" && key !== "id" && key !== "shareId") {
            if (isObjectLike(val)) {
                try {
                    data.push(`${key}=${JSON.stringify(val)}`);
                } catch (error) {
                    console.error(error);
                }
            } else {
                data.push(`${key}=${val}`);
            }
        }
    });
    return data.join("&");
}

export function getJsonStringPara(para: { [index: string]: any }, parameter: { mappingEnable: boolean; mapping: Array<{ name: string; text: string; value: string }> }) {
    let data = getmappingPara(para, parameter);
    return getStringify(data);
}

function getExistParaUrl(id: string) {
    let query: any = {};
    if (router.currentRoute && router.currentRoute.query) {
        for (const key in router.currentRoute?.query) {
            if (key !== "[[Prototype]]") query[key] = router.currentRoute.query[key];
        }
    }
    return { ...query, id };
}

function getExistUrl(id: string) {
    let query: any = getExistParaUrl(id);
    return qs.stringify({ ...query, id });
}

function getUrlString(item: { jumpType: string; jumpPage: any; jumpUrl: string | string[] }, data: string) {
    let url = "";
    let para = data;
    if (item.jumpType === "exist") {
        if (item.jumpPage) url = `/view?${getExistUrl(item.jumpPage)}&${para}`;
    } else {
        if (item?.jumpUrl) url = item.jumpUrl.includes("?") ? `${item?.jumpUrl}&${para}` : `${item?.jumpUrl}?${para}`;
    }
    return url;
}

function getUrlObj(item: any, data: { [index: string]: any }) {
    let url = "";
    let para = getmappingPara(data, item);
    if (item.jumpType === "exist") {
        if (item.jumpPage) {
            let paraStr = getStringify(para);
            let paraFixedStr = getExistUrl(item.jumpPage);
            url = `/view?${paraFixedStr}&${paraStr}`;
        }
    } else {
        let jumpUrl = renderRecord(item.jumpUrl, { ...cloneDeep((<any>window).globalPara), ...cloneDeep(para) }, { startString: "{", stopString: "}" });
        if (jumpUrl) url = jumpUrl;
    }
    return url;
}

export function innerJump(item: any, data: any) {
    if (item.jumpPage) {
        const para = typeof data === "string" ? qs.parse(data) : getmappingPara(data, item);
        const paraFixed = getExistParaUrl(item.jumpPage);
        (<any>window).jumpInner({
            name: "view",
            query: {
                ...para,
                ...paraFixed
            }
        });
    }
}

export function getWindowSettings(settings: any) {
    let { name, features } = settings;
    return { name, features: isEmpty(features) ? "" : qs.stringify(features)?.replaceAll("&", ",") };
}

export function dealJump(item: any, data: any) {
    let openSelf = item.jumpOpen === "openSelf";
    if (openSelf && item.jumpType === "exist") {
        innerJump(item, data);
        return;
    }
    let url = typeof data === "string" ? getUrlString(item, data) : getUrlObj(item, data);
    if (url) {
        let openName = openSelf ? "_self" : "";
        let openFeatures: any = "";
        if (!openSelf && !isEmpty(item.windowSettings) && item.windowSettingsEnable) {
            let { name, features } = getWindowSettings(item.windowSettings);
            openName = name || openName;
            openFeatures = features;
        }
        window.open(url, openName, openFeatures);
    }
}

export function arrForEachCallFn(arr: Array<any>, fn: Function) {
    forEach(arr, item => {
        fn(item);
    });
}

export let fonts: any[] = [];

export function setFonts(fontList: Array<any>) {
    if (isEmpty(fonts)) fonts = fontList;
}

function dealFontByPerformanceMode(font: any) {
    if (isEmpty(font) || !font.realName || !font.id || !font.path) return;
    const { realName } = font;
    const urlLowPerformanceMode = getUrlParam("lowPerformanceMode");
    const { enable, fontWhitelist, pageBlackPattern } = (<any>window).webSetting?.lowPerformanceMode || {};
    if (urlLowPerformanceMode) {
        if (urlLowPerformanceMode === "on") {
            if (fontWhitelist.includes(realName)) {
                loadFontFamily(font);
            }
        } else {
            loadFontFamily(font);
        }
    } else {
        if (enable) {
            if (fontWhitelist.includes(realName)) {
                loadFontFamily(font);
            } else {
                let reg = new RegExp(pageBlackPattern);
                if (reg.test(window.location.href)) {
                    loadFontFamily(font);
                }
            }
        } else {
            loadFontFamily(font);
        }
    }
}

export function dealFontFamily(item: any) {
    if (!item) return;
    if (item.name?.includes("ontFamily")) {
        let fontFamily = find(isEmpty(item.options) ? fonts : item.options, ["name", item.value]);
        dealFontByPerformanceMode(fontFamily || item?.selected?.[0]);
    }
}

export function loadFontFamily(font: any) {
    if (isEmpty(font) || !font.value || !font.id || !font.path) return;
    let { value, id, path } = font;
    if (document.querySelector(`#font${id}`)) return;
    let style = document.createElement("style");
    style.id = `font${id}`;
    style.innerHTML = `@font-face{font-family:${value};src:url(${(<any>window).webSetting?.serviceUrl + path})}`;
    document.head.appendChild(style);
}

export function isJsonStr(str: string) {
    if (typeof str === "string") {
        try {
            let obj = JSON.parse(str);
            if (typeof obj === "object" && obj) {
                return obj;
            } else {
                return false;
            }
        } catch (error) {
            return false;
        }
    }
}

export function timingTrigger(fun: Function, time: number, openSelect = true) {
    if (openSelect) {
        setTimeout(fun, time);
    } else {
        fun();
    }
}

export let interactionKeys = {
    eventName: "name",
    aiEnable: "aiEnabled",
    event: "event",
    mapping: "mapping",
    mappingEnable: "mappingEnabled",
    converterContent: "converter",
    converterEnable: "converterEnabled",
    logicEnable: "handlerEnabled",
    logicContent: "handler",
    action: "action",
    interactionEnable: "enabled",
    groupId: "groupId",
    id: "id",
    upstreamExtra: "upstreamExtra",
    upstreamType: "upstreamType", // 上游类型 CARD-组件，LAYER-图层，PAGE-页面，INFOWINDOW-信息框
    upstream: "upstream", // 上游值
    downstreamType: "downstreamType", // 下游类型 CARD-组件，LAYER-图层，PAGE-页面，VALUE-值，INFOWINDOW-信息框
    downstream: "downstream", // 下游值
    downstreamPageId: "downstreamPageId",
    downstreamPageType: "downstreamPageType",
    origin: "origin", // 类型
    // displayOrder: 1, // 排序
    createTime: "createTime",
    creator: "creator",
    sort: "sort"
};

function getDownstream(item: any) {
    let data: any = {};
    let switchName = item.action;
    if (item.event === "success") switchName = "component";
    switch (switchName) {
        case "component":
            data = { downstream: "componentDownstream", componentDownstream: "downstream" };
            break;
        case "jump":
            data = item.jumpType === "external" ? { downstream: "jumpUrl", jumpUrl: "downstream" } : { downstream: "jumpPage", jumpPage: "downstream" };
            break;
        case "popup":
            data = item.popupType === "external" ? { downstream: "popupUrl", popupUrl: "downstream" } : { downstream: "popupPage", popupPage: "downstream" };
            break;
        case "layer":
            data = { downstream: "layerDownstream", layerDownstream: "downstream" };
            break;
    }
    return data;
}

export function getInteractionCurItem(item: any) {
    if (!item.value) return;
    try {
        let curValue = JSON.parse(item.value);
        curValue.id = item.id;
        curValue.pageId = item.pageId;
        curValue.modifyTime = item.modifyTime;
        forEach(interactionKeys, (val, key) => {
            if (key === "mapping") {
                try {
                    curValue[key] = item[val] ? JSON.parse(item[val]) : null;
                } catch (error) {
                    console.error(error);
                }
            } else {
                curValue[key] = item[val];
            }
        });
        let keyObj = getDownstream(curValue);
        curValue[keyObj.downstream] = item.downstream;
        if (curValue.action === "map") curValue.action = curValue.layerDownstreamType;
        return curValue;
    } catch (error) {
        console.error(error);
        return;
    }
}

/**
 * 是否为网址
 * @param url
 * @returns
 */
export function isWebsite(url: string) {
    const regStr =
        "^((https|http|ftp|rtsp|mms)?://)" +
        "?(([0-9a-z_!~*'().&=+$%-]+: )?[0-9a-z_!~*'().&=+$%-]+@)?" +
        "((\\d{1,3}\\.){3}\\d{1,3}" +
        "|" +
        "([0-9a-z_!~*'()-]+\\.)*" +
        "([0-9a-z][0-9a-z-]{0,61})?[0-9a-z]\\." +
        "[a-z]{2,6})" +
        "(:\\d{1,5})?" +
        "((/?)|" +
        "(/[0-9a-zA-Z_!~*'().;?:@&=+$,%#-]+)+/?)$";
    let reg = new RegExp(regStr);
    return reg.test(url) ? true : false;
}

/**
 * 获取组件文件路径
 */
function getPathSuffix(debugParse: boolean) {
    return debugParse ? "umd.js" : "umd.min.js";
}

function getPathAndSuffix(debugParse: any, code: string, path: string) {
    let para: any = { path, fileSuffix: "umd.min.js" };
    if (debugParse?.hasOwnProperty(code)) {
        para.fileSuffix = getPathSuffix(debugParse[code]);
        if (typeof debugParse[code] === "string") para.path = `${debugParse[code]}/${code}/${code}.`;
    }
    return para;
}

export const baseFileUrl = (<any>window).webSetting?.packageUrl || (<any>window).webSetting?.serviceUrl;

export function getPath(item: any, type = "js") {
    // debug模式
    // 1. {"Map3d":"http://localhost:8001/static/lib"} {"Map3d":false} {"Map3d":true}
    // 2. true
    let debug = localStorage.getItem("debug");
    let fileSuffix: string = "umd.min.js";
    let path = `${baseFileUrl}${item.base.packageUrl}/${item.base.code}.`;
    if (!debug) return `${path}${type === "js" ? fileSuffix : "css"}`;

    try {
        let debugParse = JSON.parse(debug);
        if (typeof debugParse === "boolean") {
            fileSuffix = getPathSuffix(debugParse);
        } else if (typeof debugParse === "object") {
            let curPara = getPathAndSuffix(debugParse, item.base.code, path);
            fileSuffix = curPara.fileSuffix;
            path = curPara.path;
        }
    } catch (error) {
        console.error(error);
    }

    return `${path}${type === "js" ? fileSuffix : "css"}`;
}

export function compareLowerCase(str: string, compareStr: string) {
    return str?.toLocaleLowerCase() === compareStr?.toLocaleLowerCase();
}

export function copyToClipboard(textToCopy: string) {
    if (navigator.clipboard && window.isSecureContext) {
        // navigator clipboard api method
        return navigator.clipboard.writeText(textToCopy);
    } else {
        const cssText = "position:fixed;pointer-events:none;z-index:-9999;opacity:0;";
        // text area method
        let textArea = document.createElement("textarea");
        textArea.value = textToCopy;
        // make the textarea out of viewport
        textArea.setAttribute("readonly", "");
        textArea.style.cssText = cssText;
        document.body.appendChild(textArea);
        textArea.select();
        return new Promise((res: Function, rej: Function) => {
            document.execCommand("copy") ? res() : rej();
            textArea.remove();
        });
    }
}
export function getDataKey() {
    return {
        STATICDATA: "StaticData",
        DYNAMICDATA: "DynamicData",
        DynamicData: "DynamicData",
        StaticData: "StaticData"
    };
}

export function getConfirm(that: any) {
    return that.$confirm({
        content: "你访问的页面不是你自己的页面",
        class: "",
        cancelText: "回到有权限的页面",
        okText: "重新登录",
        onOk: () => {
            let currentRoute = { name: that.$route.name, path: that.$route.path, query: that.$route.query };
            that.$router.push({ name: "login", query: { ...(currentRoute ? { redirectUrl: encodeURIComponent(JSON.stringify(currentRoute)) } : {}) } });
        },
        onCancel: () => {
            that.$router.push("/");
        }
    });
}

export function randomString(size = 16) {
    const str = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    return sampleSize(str, size)
        .toString()
        .replace(/,/g, "");
}

export function randomSm4Str() {
    let str: string = "";
    for (let i = 0; i < 32; i++) {
        str += Math.floor(getRandom() * 16).toString(16);
    }
    return str;
}

// info: 当前已有配置， infoData: 当前config配置
export function getConfiguration(info: any, infoData: any) {
    return map(infoData, item => {
        let newItem = find(info, ["name", item.name]);
        if (newItem) {
            item.value = map(item.value, son => {
                let newSon = find(newItem.value, ["name", son.name]);
                if (newSon && newSon.type === son.type && Object.prototype.toString.call(newSon.value) === Object.prototype.toString.call(son.value)) son.value = cloneDeep(newSon.value);
                return son;
            });
        }
        return item;
    });
}

export function getInfoWindowConfiguration(info: any, infoData: any) {
    return map(infoData, item => {
        let newItem = find(info, ["name", item.name]);
        if (newItem) {
            item.value = map(item.value, son => {
                let newSon = find(newItem.value, ["name", son.name]);
                if (newSon && newSon.type === son.type && Object.prototype.toString.call(newSon.value) === Object.prototype.toString.call(son.value)) son.value = cloneDeep(newSon.value);
                return son;
            });
            if (item.subConfig && newItem.subConfig) {
                item.subConfig = getConfiguration(newItem.subConfig, item.subConfig);
            }
        }
        return item;
    });
}

export function isRecovery(popupsOpenedIds: Array<string>, popupList: Array<any>) {
    const popupIds = map(popupList, item => item.id);
    let num = 0;
    forEach(popupIds, item => {
        if (popupsOpenedIds.includes(item)) num += 1;
    });
    if (num === popupIds?.length) return true;
    return false;
}

export function getColorGradient(data: { type: string; colors: number[][]; angle: any }, para?: { type?: string | "linear" | "radial"; angle?: number }) {
    if (isEmpty(data)) return "";
    let curType = data.type || para?.type;
    let orderedStops = data?.colors?.slice().sort((a, b) => a[1] - b[1]);
    let stops = orderedStops?.map((stop: number[]) => `${stop[0].toString()} ${stop[1] * 100}%`).join(",");
    if (curType === "linear") {
        return `linear-gradient(${para?.angle || data?.angle}deg, ${stops})`;
    } else if (curType === "radial") {
        return `linear-gradient(${stops})`;
    }
}

export const getPx = (val: string | number) => `${val}px`;

export const isMac = () => /macintosh|mac os x/i.test(navigator.userAgent);

export const ctrlOrCommand = (ev: MouseEvent | KeyboardEvent) => {
    const ismac = isMac();
    return (!ismac && ev.ctrlKey) || (ismac && ev.metaKey);
};

export const isIntersection = (area: { x: number; w: any; y: number; h: any }, item: { x: number; w: any; y: number; h: any }) => {
    const maxX = area.x + area.w >= item.x + item.w ? area.x + area.w : item.x + item.w;
    const maxY = area.y + area.h >= item.y + item.h ? area.y + area.h : item.y + item.h;
    const minX = area.x <= item.x ? area.x : item.x;
    const minY = area.y <= item.y ? area.y : item.y;
    return maxX - minX <= area.w + item.w && maxY - minY <= area.h + item.h;
};

export const getLevelText = (parents: any, item: { level: any }) => {
    return map(parents, it => it.level)
        .concat([item.level])
        .join("-");
};

export const getTreeToArr = (result: any[]) => {
    const list: any[] = [];
    loopItem(result, (item: any, index: any, { parents }: any) => {
        item.levelText = parents?.length ? getLevelText(parents, item) : item.level;
        if (!item.beGroup) list.push(item);
    });
    return list;
};

export const downloadByTagA = (href: string, fileName: string = "coverImage") => {
    const downloadElement = document.createElement("a");
    if (href.indexOf("data:image") !== 0) {
        downloadElement.href = getPicUrl(href);
    } else {
        downloadElement.href = href;
    }
    downloadElement.download = fileName;
    downloadElement.target = "_blank";
    document.body.appendChild(downloadElement);
    downloadElement.click();
    document.body.removeChild(downloadElement);
    (<any>window).URL.revokeObjectURL(href);
};

export function getAppScale(): { scaleX: any; scaleY: any } {
    // const appTransform = getComputedStyle(<HTMLDivElement>document.querySelector("#app")).transform;
    // let scaleArr = appTransform?.match(/\d*\.\d+|\d+/g);
    // return { scaleX: scaleArr?.[0] || 1, scaleY: scaleArr?.[3] || 1 };
    // let scaleArr = (<any>window).screenScale;
    return { scaleX: (<any>window).screenScale || 1, scaleY: (<any>window).screenScaleY || (<any>window).screenScale || 1 };
}

export function getScreenData(configuration: any[]) {
    const data = getConfigData(configuration, [
        { one: "screen", two: "x" },
        { one: "screen", two: "y" },
        { one: "screen", two: "width" },
        { one: "screen", two: "height" }
    ]);
    return cloneDeep(data);
}

const ROOTPREFIX = "$";
const ARRAYPREFIX = "[*]";

export function dataParse(data: unknown, result: { name: string; type: string }[] = [], prefix?: string, isRoot = true) {
    // 如果是根元素并且不是数组也不是对象就返回空
    if (isRoot && !isArray(data) && !isObject(data)) return [];

    prefix = isRoot ? ROOTPREFIX : prefix;

    while (isArray(data)) {
        data = data[0];
        prefix += ARRAYPREFIX;
    }
    if (isObject(data)) {
        for (const [key, value] of Object.entries(data)) {
            if (isArray(value) || isObject(value)) {
                result = dataParse(value, result, `${prefix}.${key}`, false);
            } else {
                result.push({
                    name: `${prefix}.${key}`,
                    type: isNil(value) ? "string" : typeof value
                });
            }
        }
    }
    return result;
}

export function addDefaultValue(originObj: { [props: string]: any }, defaultValue: string = "--") {
    for (let key in originObj) {
        originObj[key] = originObj[key] || defaultValue;
    }
}

/**
 *
 * @param dom 节点列表
 * @param data 数据列表
 * @param limit 并发数
 */
export const dealAsyncPool = async (dom: any, data: any[], limit: number) => {
    let pool: any = []; // 并发池
    for (let i = 0; i < data.length; i++) {
        let task = loadImgAsync(data[i]["image"]);
        task.then((res: any) => {
            dom[i].src = res;
            pool.splice(pool.indexOf(task), 1);
        });
        pool.push(task);
        if (pool.length === limit) {
            await Promise.race(pool);
        }
    }
};

function loadImgAsync(url: string) {
    if (url === null || url === "") return Promise.resolve(emptyImage);
    if (url && url.indexOf("data:image") !== 0 && !(isFurl(url) || url.indexOf((<any>window).webSetting.serviceUrl) === 0 || url.indexOf("static/") === 0)) {
        const str = (<any>window).webSetting?.serviceUrl + url;
        return new Promise(resolve => {
            let img: any = new Image();
            img.addEventListener("load", () => {
                resolve(str);
            });
            img.addEventListener("error", () => {
                resolve(errorImage);
            });
            img.src = str;
        });
    } else {
        return Promise.resolve(emptyImage);
    }
}

export function deleteTestRunConfig(routePath: string, pageCards: any[]) {
    if (routePath === "/view") {
        // view页面需要删除data中的试跑配置字段testRunConfig
        pageCards.forEach((card: any) => {
            if (card.beGroup && Array.isArray(card.children) && card.children.length !== 0) {
                deleteTestRunConfig(routePath, card.children);
            } else {
                let { data, infoWindowData } = card;
                if (data?.hasOwnProperty("testRunConfig")) {
                    delete data.testRunConfig;
                }
                if (infoWindowData?.hasOwnProperty("testRunConfig")) {
                    delete infoWindowData.testRunConfig;
                }
            }
        });
    }
    return pageCards;
}

interface DataType {
    [index: string]: any;
    children: DataType[];
}
export const arrDeepFlatten = (data: DataType[], deepFlatten: DataType[] = []) => {
    if (!Array.isArray(data)) return data;
    data.forEach(root => {
        deepFlatten = deepFlatten.concat(breadthFirstTraversal(root));
    });
    return deepFlatten;
};

const breadthFirstTraversal = (root: DataType, arr: DataType[] = []) => {
    if (!root) return arr;
    let queue = [root],
        current;
    while ((current = queue.shift())) {
        arr.push(current);
        if (!isEmpty(current.children)) {
            queue.push(...current.children);
        }
    }
    return arr;
};

export function mergeWithArray(objValue: any, srcValue: any) {
    if (Array.isArray(objValue)) {
        return srcValue;
    }
}

export function getInfoStyle(para: any, list: any[], currentField?: string) {
    let data;
    if (para?.styleFn) {
        try {
            data = getFunction(para.styleFn)(para, cloneDeep(list), currentField);
        } catch (err) {
            console.log(err);
        }
    }
    return data;
}

export function calcElement(el: HTMLElement, popupEl: HTMLElement, prefix = "popup-el") {
    if (!el || !popupEl) return "tl";
    const elBounding = el.getBoundingClientRect();
    const bottom = window.innerHeight - elBounding.y - elBounding.height;
    const right = window.innerWidth - elBounding.x - elBounding.width;
    let v = bottom - popupEl.offsetHeight * (<any>window).screenScale > 0 ? "t" : "b";
    let h = right - popupEl.offsetWidth * (<any>window).screenScale < 0 ? "r" : "l";
    return `${prefix}-${v} ${prefix}-${h}`;
}

export function getBgStyle(data: { [x: string]: string }, key = { fillingColor: "fillingColor", bgUpload: "bgUpload", bgOnline: "bgOnline", backgroundStatus: "backgroundStatus" }) {
    let bg = {
        backgroundColor: "transparent",
        backgroundImage: "none",
        backgroundRepeat: "no-repeat"
    };
    if (data?.[key?.backgroundStatus] === key?.fillingColor) {
        bg.backgroundColor = data?.[key?.fillingColor];
    } else if (data?.[key?.backgroundStatus] === key?.bgUpload) {
        bg.backgroundImage = `url(${getPicUrl(data?.[key?.bgUpload])})`;
    } else if (data?.[key?.backgroundStatus] === key?.bgOnline) {
        bg.backgroundImage = `url(${getPicUrl(data?.[key?.bgOnline])})`;
    }
    return bg;
}

function filterTree(nodes: any[], predicate: (node: any) => boolean): any[] {
    return filter(nodes) ?? [];

    function filter(nodes: any[] | undefined): any[] | undefined {
        if (!nodes?.length) {
            return nodes;
        }

        return nodes
            .map(node => ({ ...node }))
            .filter(it => {
                if (!predicate(it)) {
                    return false;
                }
                it.children = filter(it.children);
                return true;
            });
    }
}

export function getParaToTree(data: any[], list: string | any[]) {
    if (!data?.length || !list?.length) return;

    const findData = filterTree(data, item => list.includes(item.name));

    if (!findData?.length) return;

    const curPara = cloneDeep(findData);
    const currentName = last(list);
    let current;

    loopItem(curPara, function(item: { parent: any; name: any }, index: any, { parent }: any) {
        if (parent) item.parent = parent;
        if (currentName === item.name) current = item;
    });

    curPara[0].current = current;
    return curPara[0];
}

export function getCurrentToTree(data: any[], list: string | any[]) {
    if (!data?.length || !list?.length) return;
    const currentName = last(list);
    let current: any;

    loopItem(data, function(item: { name: any }) {
        if (currentName === item.name) current = { ...item, children: null };
    });

    delete current?.children;
    return current;
}

export function calculateDistance(lon1: number, lat1: number, lon2: number, lat2: number): number {
    // 地球平均半径，单位为公里
    const R = 6371;

    // 将角度转换为弧度
    const phi1 = (lat1 * Math.PI) / 180;
    const phi2 = (lat2 * Math.PI) / 180;
    const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
    const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

    // Haversine公式计算
    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) + Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // 计算距离(公里)
    return R * c;
}

export async function execute(scriptList: any[], globalScript: any, defaultParams: any, that: any) {
    await Promise.all(
        map(scriptList, async (item: any) => {
            if (item.type === "CUSTOM" && item.content) {
                try {
                    await executeCustomAction(that, item.content, defaultParams);
                } catch (error) {
                    console.warn("事件" + item.name + "在执行" + item.event + "监听事件执行时出现异常" + error);
                }
            } else if (item.type === "GLOBAL") {
                await executeRefAction(that, item, globalScript, defaultParams);
            }
        })
    );

    that.$nextTick(() => {
        that.$forceUpdate();
    });
}

/**
 * 获取【匹配参数】配置图片
 * curItem: 组件数据中的一项
 * picStatusKey: 匹配字段
 * mapOption: 匹配关系列表
 * */
export function handleStatusPic(curItem: { [prop: string]: any }, picStatusKey: string, mapOption: any) {
    const currentVal = curItem?.[picStatusKey];
    return mapOption.find((e: any) => {
        if (e.result.indexOf(">") === 0) {
            return currentVal > e.result.split(">")[1];
        } else if (e.result.indexOf("<") === 0) {
            return currentVal < e.result.split("<")[1];
        } else if (/\[(.+?)\]/.test(e.result)) {
            const reg = new RegExp("(?<=\\[)(.+?)(?=\\])");
            let input = e.result.match(reg)[0].split(",");
            if (input[0] && input[1]) {
                return +currentVal >= +input[0] && +currentVal <= +input[1];
            }
        } else if (/\((.+?)\)/.test(e.result)) {
            const reg = new RegExp("(?<=\\()(.+?)(?=\\))");
            let input = e.result.match(reg)[0].split(",");
            if (input[0] && input[1]) {
                return +currentVal > +input[0] && +currentVal < +input[1];
            }
        } else if (/\[(.+?)\)/.test(e.result)) {
            const reg = new RegExp("(?<=\\[)(.+?)(?=\\))");

            let input = e.result.match(reg)[0].split(",");
            if (input[0] && input[1]) {
                return +currentVal >= +input[0] && +currentVal < +input[1];
            }
        } else if (/\((.+?)\]/.test(e.result)) {
            const reg = new RegExp("(?<=\\()(.+?)(?=\\])");
            let input = e.result.match(reg)[0].split(",");
            if (input[0] && input[1]) {
                return +currentVal > +input[0] && +currentVal <= +input[1];
            }
        } else {
            return e.result === String(currentVal);
        }
    });
}

export function topWindowToLogin() {
    if (window.top === window.self) {
        return;
    }
    const EGOVA_WEB_PAGE_LOGIN = "EGOVA_WEB_PAGE_LOGIN"; // 统一登录事件名称

    const messageBody = {
        event: EGOVA_WEB_PAGE_LOGIN,
        data: {
            origin: "wukong"
        }
    };
    (window as any).top.postMessage(JSON.stringify(messageBody), "*");
}

export function resolveXuanzangServerUrl(serverURL: string) {
    return new URL(serverURL, window.location.origin + "/").href.replace(/\/$/, "");
}

export function cleanUrl(url: string) {
    return url.replace(/([^:]|^)\/{2,}/g, "$1/");
}

export function getNoDataConfig(noDataConfig: any) {
    return {
        layout: noDataConfig?.layout,
        type: noDataConfig?.type,
        text: noDataConfig?.text,
        imageUrl: noDataConfig?.imageSource === "onlineUrl" ? noDataConfig?.onlineUrl : noDataConfig?.imageUrl,
        textStyle: {
            fontSize: noDataConfig?.textFontSize + "px",
            fontFamily: noDataConfig?.textFontFamily,
            fontWeight: noDataConfig?.textFontWeight,
            color: noDataConfig?.textColor,
            ...(noDataConfig?.gradientShow === "openGradient"
                ? {
                      "background-image":
                          noDataConfig?.gradientType === "radial"
                              ? `radial-gradient(${noDataConfig?.gradientStart}, ${noDataConfig?.gradientEnd})`
                              : `linear-gradient(to ${noDataConfig?.gradientType}, ${noDataConfig?.gradientStart} 0%, ${noDataConfig?.gradientStart} 30%, ${noDataConfig?.gradientEnd} 100%)`,
                      "-webkit-background-clip": "text",
                      "-webkit-text-fill-color": "transparent"
                  }
                : {}),
            ...(noDataConfig?.strokeShow === "openStroke"
                ? {
                      "text-stroke": `${noDataConfig?.strokeWidth}px ${noDataConfig?.strokeColor}`
                  }
                : {}),
            ...(noDataConfig?.shadowShow === "openShadow"
                ? {
                      "--offset-x": `${noDataConfig?.shadowOffsetX}px`,
                      "--offset-y": `${noDataConfig?.shadowOffsetY}px`,
                      "--blur-radius": `${noDataConfig?.shadowBlurRadius}px`,
                      "--shadow-color": `${noDataConfig?.shadowColor}`
                  }
                : {})
        },
        imageStyle: {
            objectFit: noDataConfig?.objectFit,
            ...(noDataConfig?.objectFit === "contain"
                ? {
                      width: noDataConfig?.imageSize + "%"
                  }
                : {})
        }
    };
}

export function getLoadingConfig(loadingDataConfig: any) {
    return {
        imageUrl: loadingDataConfig?.imageSource === "onlineUrl" ? loadingDataConfig?.onlineUrl : loadingDataConfig?.imageUrl,
        imageStyle: {
            objectFit: loadingDataConfig?.objectFit,
            ...(loadingDataConfig?.objectFit === "contain"
                ? {
                      width: loadingDataConfig?.imageSize + "%"
                  }
                : {})
        }
    };
}
