import { cloneDeep, forEach, get, find, isEmpty, isObject, round, isObjectLike, merge, isArray, isBoolean, sampleSize, map, uniq, last } from "lodash-es";
import { loopItem, renderRecord } from "javascriptx";
import qs from "qs";
import dayjs from "dayjs";
import toFormData from "./form-data";
const md5 = require("md5");
export { toFormData };
export { renderRecord };

export const isFurl = (value: string) => {
    let str = value.toLocaleLowerCase();
    return str.indexOf("http://") === 0 || str.indexOf("https://") === 0;
};

export const getPicUrl = (value: string) => {
    if (value && !(isFurl(value) || value.indexOf((<any>window).webSetting.serviceUrl) === 0 || value.indexOf("./static/") === 0 || value.indexOf("./favicon") === 0)) {
        return (<any>window).webSetting?.serviceUrl + value;
    }
    return value;
};

export const getObjSrc = (obj: { value: string; localImg: { [index: string]: string } }) => {
    let { value, localImg } = obj || {};
    if (value && !(isFurl(value) || value.indexOf((<any>window).webSetting.serviceUrl) === 0 || value.indexOf("./static/") === 0 || value.indexOf("./favicon") === 0)) {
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
    return isInclude(item?.base?.code, mapCodes);
}

export function isMap3d(item: any) {
    let mapCodes = ["Map3d", "Map3D"];
    return isInclude(item?.base?.code, mapCodes);
}

export function isMapUnity(item: any) {
    let mapCodes = ["MapUnity"];
    return isInclude(item?.base?.code, mapCodes);
}

export function isMapCode(item: any) {
    return isMap2d(item) || isMap3d(item) || isMapUnity(item);
}

export function dataURItoBlob(dataURI: string) {
    let byteString = atob(dataURI.split(",")[1]);
    let mimeString = dataURI.split(",")[0].split(":")[1].split(";")[0];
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
    if (!Array.isArray(config)) return traverseDealFontFamily(config);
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

export function getPageConfigs(config: any, info?: { width: any; height: any } | undefined) {
    if (!config) return {};
    let { screen, background } = reduceConfig(config);
    if (!screen || !background) return {};
    let width = info?.width ?? screen?.width;
    let height = info?.height ?? screen?.height;
    return {
        ...screen,
        width,
        height,
        style: {
            width: width + "px",
            height: height + "px",
            backgroundColor: background?.color,
            ...(background?.image ? { backgroundImage: `url(${getPicUrl(background?.image)})` } : {}),
        },
    };
}

export function updateConfig(config: Array<any>, para: { one: string; two: string; value: any }) {
    if (!Array.isArray(config)) {
        return config;
    }
    config.forEach((item) => {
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
    config.forEach((item) => {
        forEach(list, (curent) => {
            if (item.name === curent.one) {
                item.value?.forEach((it: any) => {
                    if (it.name === curent.two) it.value = curent.value;
                });
            }
        });
    });
}

export function getConfigData(config: Array<any>, list: Array<{ one: string; two: string }>) {
    let data: any = {};
    if (!Array.isArray(config)) return data;
    forEach(list, (item) => {
        let oneData = find(config, ["name", item.one]);
        data[item.two] = find(oneData?.value, ["name", item.two]);
    });
    return data;
}

export function getScreen(item: any, moduleConfig?: any) {
    let data: any = {};
    if (moduleConfig) {
        data = { x: moduleConfig.x, y: moduleConfig.y };
    } else {
        let { x, y, width, height } = getConfigData(item.style?.configuration, [
            { one: "screen", two: "x" },
            { one: "screen", two: "y" },
            { one: "screen", two: "width" },
            { one: "screen", two: "height" },
        ]);
        data = { x: x?.value, y: y?.value, width: width?.value, height: height?.value };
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
    if (!str) {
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
        const Func = Function;
        let func = new Func(`return ${codeFunc};`);
        let currentFunc = func.bind(this);
        return currentFunc();
    } catch (err) {
        console.log(err);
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

export function getCardData(enable: boolean, filterStr: string, data: any) {
    let list = cloneDeep(data);
    if (enable && filterStr && list) {
        try {
            list = getFunction(filterStr)(list);
        } catch (err) {
            console.log(err);
        }
    }
    return list;
}

export function getStaticData(data: any, para?: any, hasBrackets?: boolean) {
    if (!data) return [];
    let cardData = [];
    if (data.beControlled) {
        if (!isEmpty(para)) cardData = hasBrackets ? cloneDeep(para) : [cloneDeep(para)];
    } else {
        if (!data.cardData) return [];
        cardData = getRenderText(cloneDeep(data.cardData), { ...(<any>window).globalPara, ...para });
    }
    return getCardData(data.extractorEnable, data.extractor, cardData);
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
    let result = [];
    if (isEmpty(res) || res.hasError) {
        res?.message && console.error(res.message);
        result = getStaticDataNone(cloneDeep(data.cardData));
    } else {
        result = res.result || [];
    }
    cmpCb(getCardData(data.extractorEnable, data.extractor, result));
}

async function requestData(that: any, para: any, cb: Function, cmpCb: Function) {
    const { data, request } = para;
    if (!(<any>window)._queue) (<any>window)._queue = {};
    if (!(<any>window)._cache) (<any>window)._cache = {};
    const _queue = (<any>window)._queue;
    const _cache = (<any>window)._cache;
    let totalData = data;
    const _cacheID = data.id + md5(JSON.stringify(request));
    if (_cache[_cacheID]) {
        getDealData(_cache[_cacheID], that, data, cmpCb);
        return;
    }
    const oldReq = _queue[data.id];
    if (oldReq) {
        clearTimeout(oldReq.timer);
        totalData = merge({}, oldReq.data, totalData);
    }
    const req: any = { that, data: totalData, cmpCb, timer: 0 };
    _queue[data.id] = req;
    req.timer = setTimeout(async () => {
        let res;
        delete _queue[data.id];
        if (_cache[_cacheID]) {
            getDealData(_cache[_cacheID], that, data, cmpCb);
            return;
        }
        try {
            res = await cb();
        } catch (error) {
            console.error(error);
            res = {};
        }
        _cache[_cacheID] = res;
        setTimeout(() => delete _cache[_cacheID], 1000);
        getDealData(res, that, data, cmpCb);
    }, 100);
    if (data.refreshEnable && data.refreshInterval) {
        that.$timer.setInterval(
            that,
            `${data.type}${data.id}`,
            async () => {
                let res;
                try {
                    res = await cb();
                } catch (error) {
                    console.error(error);
                    res = {};
                }
                getDealData(res, that, data, cmpCb);
            },
            data.refreshInterval
        );
    } else {
        that.$timer.clearInterval(that, `${data.type}${data.id}`);
    }
}

export function setGlobalParams() {
    (<any>window).globalPara = {
        global_year: dayjs().year(),
        global_month: dayjs().get("month") + 1,
        global_day: dayjs().get("date"),
        global_time: dayjs().format("YYYY-MM-DD HH:mm:ss"),
        global_date: dayjs().format("YYYY-MM-DD"),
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

function getUrl(request: { queryParams: any; url: string | string[] }, url: any) {
    if (isEmpty(request.queryParams)) return url;
    return request.url?.includes("?") ? `${url}&${qs.stringify(request.queryParams)}` : `${url}?${qs.stringify(request.queryParams)}`;
}

function dealRequest(params: any, request: any) {
    let para = cloneDeep(params);
    let templateArr = ["header", "queryParams", "body", "pathParams"];
    forEach(templateArr, (item) => (request[item] = getRenderText(request[item], para)));
    return request;
}

function dealRequestUrl(request: any) {
    let urlArr: Array<string> = request.url?.split("?");
    forEach(urlArr, (item, index) => {
        urlArr[index] = renderRecord(item, index === 0 ? request.pathParams : request.queryParams, { startString: "{", stopString: "}" });
    });
    let url = urlArr.join("?");
    if (url) request.url = getUrl(request, url);
    return request;
}

export function dealParamFilter(data: any, paraClone: any) {
    let request = dealRequest(paraClone, data.request);
    let returnData = { request, para: paraClone };
    if (data.paramFilterEnable && data.paramFilter) {
        try {
            returnData = getFunction(data.paramFilter)(cloneDeep(returnData));
        } catch (err) {
            console.log(err);
        }
    }
    return { request: dealRequestUrl(returnData.request), paraClone: returnData.para };
}

function errorInfo(info: string, that: any, data: any, cb: Function) {
    cb([]);
    const componentCode = that.$attrs?.base?.code;
    console.error(`组件${componentCode}${info},对应数据id：${data.id}`);
    return [];
}

function loadDynamicData(that: any, data: any, para: any, cb: Function) {
    try {
        if (!data.request.url) return errorInfo("无请求地址！", that, data, cb);
        let { request } = dealParamFilter(cloneDeep(data), { ...cloneDeep((<any>window).globalPara), ...cloneDeep(para) });
        let timeout = data.timeoutTime ? { timeout: data.timeoutTime } : {};
        if (data.proxy) {
            if (!data.id) return errorInfo("无组件数据id！", that, data, cb);
            requestData(
                that,
                { data, request },
                () =>
                    that.service.post(`/unity/card-data/${data.id}/direct/serve`, request, {
                        noStatus401: true,
                        ...timeout,
                        baseURL: (<any>window).webSetting?.serveUrl || (<any>window).webSetting?.serviceUrl,
                    }),
                cb
            );
        } else {
            let method = request.method?.toLowerCase();
            let params = request.body;
            let headers = { ...request.header };
            if (request.bodyType === "Form") {
                params = toFormData(params);
                delete headers["Content-Type"];
            }
            if (request.bodyType === "X_www_form_urlencoded") params = qs.stringify(params);
            let paraService = [request.url, params, { headers, ...timeout, noStatus401: true, directProxy: true }];
            if (method !== "post") {
                paraService = [request.url, { params, headers, ...timeout, noStatus401: true, directProxy: true }];
            }
            requestData(that, { data, request: paraService }, () => that.service?.[method](...paraService), cb);
        }
    } catch (error) {
        cb([]);
    }
}

export async function getHasInteraction(paramsObj: { that: any; data: any; para?: any; cb: Function }) {
    let { that, data, para, cb } = paramsObj;
    if (that?._props?.hasOwnProperty("emap")) {
        loadDynamicData(that, data, para, cb);
    } else if (!that.hide) {
        that.$parent.$nextTick(() => {
            if (that.$parent?.getReadyState(that)) {
                loadDynamicData(that, data, para, cb);
            } else {
                cb([]);
            }
        });
    } else {
        cb([]);
    }
}

export async function getDynamicData(paramsObj: { that: any; data: any; para?: any; cb: Function }) {
    let { that, data, para, cb } = paramsObj;
    if (!data || !data.request) return errorInfo("无请求request！", that, data, cb);
    if (!that.interaction?.onInteractionSize || that?.$route?.name !== "view") {
        loadDynamicData(that, data, para, cb);
    } else {
        getHasInteraction(paramsObj);
    }
}

export function isReadyState(curComp: any, that: any) {
    if (!curComp || !curComp.onInteraction) return true;
    let readyList: Array<string> = [];
    let emptyList: Array<string> = [];
    forEach(curComp.onInteraction, (item) => {
        let upComp = (<any>that.$refs[item.upstream])?.[0];
        if (upComp && item.upstreamType === "CARD" && item.downstreamType === "CARD") {
            if (isEmpty(upComp.interaction?.moduleData) || upComp.hide || item.extendsSettting?.downstreamFirstRequest) {
                emptyList.push(item.upstream);
            } else if (!isEmpty(upComp.cardData)) {
                readyList.push(item.upstream);
            }
        }
    });
    return readyList?.length + emptyList?.length === curComp?.interaction?.onInteractionSize;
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
    forEach(getCurDownstreams(item, interactions), (it) => {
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

export function getConverterPara(para: { [index: string]: any }, parameter: any) {
    if (!para || isEmpty(parameter)) return para;
    let { converterEnable, converterContent, globalKey, globalId } = parameter;
    let dealData = para;
    if (converterEnable) {
        try {
            dealData = getFunction(converterContent)(para);
        } catch (err) {
            console.log(err);
        }
    }
    if (globalKey) {
        if (!(<any>window).globalPara[globalKey]) (<any>window).globalPara[globalKey] = cloneDeep(dealData);
        (<any>window).globalPara[globalKey] = merge((<any>window).globalPara[globalKey], dealData);
    }
    if (globalId) {
        if (!(<any>window).globalPara[globalId]) (<any>window).globalPara[globalId] = cloneDeep(dealData);
        (<any>window).globalPara[globalId] = merge((<any>window).globalPara[globalId], dealData);
    }
    if (localStorage.getItem("debugTrans")) console.log(globalId, dealData);
    return dealData;
}

export function getmappingPara(params: { [index: string]: any }, parameter: { [index: string]: any; mappingEnable: boolean; mapping: Array<{ name: string; text: string; value: string }> }) {
    let para = cloneDeep(params);
    if (!para || isEmpty(parameter)) return getConverterPara(para, parameter);
    // 兼容数组
    if (isArray(parameter)) {
        let dataPara = cloneDeep(para);
        forEach(parameter, (item: any) => {
            dataPara[item.name] = get(para, item.value);
            if (dataPara[item.name] === undefined) {
                dataPara[item.name] = item.value;
            }
        });
        return getConverterPara(dataPara, parameter);
    }

    let { mappingEnable, mapping, dataTableInfo } = parameter;
    let data: any = {};
    if (isBoolean(mappingEnable)) {
        if (!mappingEnable) return getConverterPara({}, parameter);
    } else {
        data = cloneDeep(para);
    }
    if (isEmpty(mapping) && isEmpty(dataTableInfo)) return getConverterPara(para, parameter);
    if (!isEmpty(mapping)) {
        forEach(mapping, (item: any) => {
            data[item.name] = get(para, item.value);
            if (data[item.name] === undefined) {
                data[item.name] = item.value;
            }
        });
    }
    if (!isEmpty(dataTableInfo)) {
        forEach(dataTableInfo, (item: any) => {
            if (!item.switch) return;
            data[item.passfield] = get(para, matchField(item.curfield));
            if (data[item.passfield] === undefined) {
                data[item.passfield] = item.curfield;
            }
        });
    }
    return getConverterPara(data, parameter);
}

function matchField(curfield: string) {
    return curfield.indexOf("*") >= 0 ? curfield.replaceAll("*", "0") : curfield;
}

export function getstringifyPara(para: { [index: string]: any }, parameter: { mappingEnable: boolean; mapping: Array<{ name: string; text: string; value: string }> }) {
    let data = getmappingPara(para, parameter);
    return qs.stringify(data);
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

function getUrlString(item: { jumpType: string; jumpPage: any; jumpUrl: string | string[] }, data: string) {
    let url = "";
    let para = data;
    if (item.jumpType === "exist") {
        if (item.jumpPage) url = `#/view?id=${item.jumpPage}&${para}`;
    } else {
        if (item?.jumpUrl) url = item.jumpUrl.includes("?") ? `${item?.jumpUrl}&${para}` : `${item?.jumpUrl}?${para}`;
    }
    return url;
}

function getUrlObj(item: any, data: { [index: string]: any }) {
    let url = "";
    let para = getJsonStringPara(data, item);
    if (item.jumpType === "exist") {
        if (item.jumpPage) url = `#/view?id=${item.jumpPage}&${para}`;
    } else {
        let jumpUrl = renderRecord(item.jumpUrl, { ...cloneDeep((<any>window).globalPara), ...cloneDeep(data) }, { startString: "{", stopString: "}" });
        if (jumpUrl) url = jumpUrl;
    }
    return url;
}

export function getWindowSettings(settings: any) {
    let { name, features } = settings;
    return { name, features: isEmpty(features) ? "" : qs.stringify(features)?.replaceAll("&", ",") };
}

export function dealJump(item: any, data: any) {
    let openSelf = item.jumpOpen === "openSelf";
    let url = typeof data === "string" ? getUrlString(item, data) : getUrlObj(item, data);
    if (url) {
        let openName = openSelf ? "_self" : "";
        let openFeatures: any = "";
        if (item.jumpType === "external" && !openSelf && !isEmpty(item.windowSettings)) {
            let { name, features } = getWindowSettings(item.windowSettings);
            openName = name || openName;
            openFeatures = features;
        }
        window.open(url, openName, openFeatures);
    }
}

export function arrForEachCallFn(arr: Array<any>, fn: Function) {
    forEach(arr, (item) => {
        fn(item);
    });
}

export function dealFontFamily(item: any) {
    if (!item) return;
    if (item.name?.includes("ontFamily")) {
        let fontFamily = find(item.options, ["name", item.value]);
        loadFontFamily(fontFamily || item?.selected?.[0]);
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

export function traverseDealFontFamily(config: any) {
    if (Array.isArray(config)) {
        config.forEach(traverseDealFontFamily);
        return config;
    }
    if (!config || typeof config !== "object") return config;
    dealFontFamily(config);
    Object.values(config).forEach(traverseDealFontFamily);
    return config;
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
    origin: "origin", // 类型
    // displayOrder: 1, // 排序
    createTime: "createTime",
    creator: "creator",
    sort: "sort",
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
        StaticData: "StaticData",
    };
}

export function getConfirm(that: any) {
    return that.$confirm({
        content: "你访问的页面不是你自己的页面",
        class: "",
        cancelText: "回到有权限的页面",
        okText: "重新登录",
        onOk: () => {
            let currentRoute = { name: that.$route.name, query: that.$route.query };
            that.$router.push({ name: "login", query: { ...(currentRoute ? { redirectUrl: encodeURIComponent(JSON.stringify(currentRoute)) } : {}) } });
        },
        onCancel: () => {
            that.$router.push("/");
        },
    });
}

export function randomString(size = 16) {
    const str = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    return sampleSize(str, size).toString().replace(/,/g, "");
}

export function getConfiguration(info: any, infoData: any) {
    return map(infoData, (item) => {
        let newItem = find(info, ["name", item.name]);
        if (newItem) {
            item.value = map(item.value, (son) => {
                let newSon = find(newItem.value, ["name", son.name]);
                if (newSon && newSon.type === son.type && Object.prototype.toString.call(newSon.value) === Object.prototype.toString.call(son.value)) son.value = cloneDeep(newSon.value);
                return son;
            });
        }
        return item;
    });
}

export function isRecovery(popupsOpenedIds: Array<string>, popupList: Array<any>) {
    const popupIds = map(popupList, (item) => item.id);
    let num = 0;
    forEach(popupIds, (item) => {
        if (popupsOpenedIds.includes(item)) num += 1;
    });
    if (num === popupIds?.length) return true;
    return false;
}

export function mergeWithArray(objValue: any, srcValue: any) {
    if (Array.isArray(objValue)) {
        return srcValue;
    }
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

export function getBgStyle(data: { [x: string]: string }, key = { fillingColor: "fillingColor", bgUpload: "bgUpload", bgOnline: "bgOnline", backgroundStatus: "backgroundStatus" }) {
    let bg = {
        backgroundColor: "transparent",
        backgroundImage: "none",
        backgroundRepeat: "no-repeat",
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
            .map((node) => ({ ...node }))
            .filter((it) => {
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

    const findData = filterTree(data, (item) => list.includes(item.name));

    if (!findData?.length) return;

    const curPara = cloneDeep(findData);
    const currentName = last(list);
    let current;

    loopItem(curPara, function (item: { parent: any; name: any }, index: any, { parent }: any) {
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

    loopItem(data, function (item: { name: any }) {
        if (currentName === item.name) current = { ...item, children: null };
    });

    delete current?.children;
    return current;
}

export const getRandom = () => {
    return window.crypto.getRandomValues(new Uint32Array(1))[0] / 4294967295;
};

export function getServicePara(serviceUrl: string, url: string, method: "get" | "post", params?: any) {
    let servicePara: { url: string; config: { baseURL?: string; params?: any }; data: any } = { url: "", config: { baseURL: "", params: undefined }, data: undefined };
    if (serviceUrl) {
        if (method === "get") {
            servicePara.url = url;
            servicePara.config = { baseURL: serviceUrl, ...(params ? { params } : {}) };
        } else {
            servicePara.url = url;
            servicePara.config = { baseURL: serviceUrl };
            servicePara.data = params;
        }
    } else {
        if (method === "get") {
            servicePara.url = url;
            servicePara.config = params ? { params } : {};
        } else {
            servicePara.url = url;
            servicePara.config = {};
            servicePara.data = params;
        }
    }
    return servicePara;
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
                      "-webkit-text-fill-color": "transparent",
                  }
                : {}),
            ...(noDataConfig?.strokeShow === "openStroke"
                ? {
                      "text-stroke": `${noDataConfig?.strokeWidth}px ${noDataConfig?.strokeColor}`,
                  }
                : {}),
            ...(noDataConfig?.shadowShow === "openShadow"
                ? {
                      "--offset-x": `${noDataConfig?.shadowOffsetX}px`,
                      "--offset-y": `${noDataConfig?.shadowOffsetY}px`,
                      "--blur-radius": `${noDataConfig?.shadowBlurRadius}px`,
                      "--shadow-color": `${noDataConfig?.shadowColor}`,
                  }
                : {}),
        },
        imageStyle: {
            objectFit: noDataConfig?.objectFit,
            ...(noDataConfig?.objectFit === "contain"
                ? {
                      width: noDataConfig?.imageSize + "%",
                  }
                : {}),
        },
    };
}

export function getLoadingConfig(loadingDataConfig: any) {
    return {
        imageUrl: loadingDataConfig?.imageSource === "onlineUrl" ? loadingDataConfig?.onlineUrl : loadingDataConfig?.imageUrl,
        imageStyle: {
            objectFit: loadingDataConfig?.objectFit,
            ...(loadingDataConfig?.objectFit === "contain"
                ? {
                      width: loadingDataConfig?.imageSize + "%",
                  }
                : {}),
        },
    };
}

export async function execute(scriptList: any[], globalScript: any, defaultParams: any, that: any) {}
