import axios, { AxiosRequestConfig } from "axios";
import { find } from "lodash-es";
import { message } from "ant-design-vue";
import { Credential } from "@/common/utils/credential";
import Storage from "@/common/utils/storage";
import { randomSm4Str, randomString, topWindowToLogin } from "@/common/utils/function";
const JSEncrypt = require("@/lib/jsencrypt.min.js");
import router from "@/router";
import base64 from "en-decode-b64";
import CryptoJS from "crypto-js";
import { sm2, sm4 } from "sm-crypto";
import { SignatureUtil } from "./signature-util";

export type RequestConfig = AxiosRequestConfig & {
    remote?: boolean; // 开启则不使用接口防抖处理
    cache?: boolean; // 是否开启缓存
    setExpireTime?: number; // 接口设置缓存时间 单位:ms
};

let encryptor: any = null;
const webSetting = (<any>window).webSetting;
const request = axios.create({
    baseURL: webSetting?.serviceUrl,
    transformRequest: function transformRequest(data: any, headers: any) {
        const hasJSONContentType = () => {
            const contentType = (headers && headers["Content-Type"]) || "";
            return contentType.indexOf("application/json") > -1;
        };
        if (typeof data === "string" && hasJSONContentType()) {
            return data;
        }
        return (axios.defaults.transformRequest as any)?.[0](data, headers);
    }
});
let responseStatus: any = {};

const showMessage = (url: any, data: { message: any } | undefined, noStatus401: any) => {
    const length = data?.message?.length || 0;
    let msg = data?.message || "服务出错!";
    let shortMsg = "服务出错，请查看控制台！";
    if (!noStatus401) message.error(length <= 50 ? msg : shortMsg, 1);
    console.error(msg);
};

// 异常拦截处理器
const errorOther = async () => {
    if (router.currentRoute.name !== "login" && router.currentRoute) {
        topWindowToLogin();
        if ((window as any).webSetting.usercenter2SsoLoginEnabled) {
            const usercenterUrl = await Credential.getUsercenterUrl();
            if (usercenterUrl) {
                window.location.href = usercenterUrl + ((window as any).webSetting.ssoLoginRedirectUrl || encodeURIComponent(location.href));
                return;
            }
        }
        let query: any = {};
        for (const key in router.currentRoute.query) {
            if (key !== "[[Prototype]]") query[key] = router.currentRoute.query[key];
        }
        let currentRoute = { name: router.currentRoute.name, path: router.currentRoute.path, query };
        router.push({ name: "login", query: { ...(currentRoute ? { redirectUrl: encodeURIComponent(JSON.stringify(currentRoute)) } : {}) } });
    }
};

const errorHandler = (error: any) => {
    if (!error.response) return Promise.reject(error);
    const data = error.response.data;
    const token = Credential.token;
    if (error.response.status === 401 && error.config.url.includes("xuanzang")) {
        return Promise.reject(new Error(`玄藏接口鉴权未通过！`));
    }
    if (error.response.status === 401 && !error.response.config.noStatus401) {
        if (token) Credential.clear();
        if (error.response.config.url.includes("/oauth/extras/token")) {
            return Promise.reject(error.response);
        } else {
            errorOther();
        }
    }

    if (error.response.status !== 401) showMessage(error.response.config?.url, data, error.response.config?.noStatus401);
    return Promise.reject(data);
};

const getEncrypt = (value: string, type: string) => {
    let publicKey = Storage.get("encryptPublicKey");
    if (!publicKey) {
        console.error(`虽然开启了${type}，但是还请配置后端publicKey加密！`);
        return value;
    }
    const encryptPublicType = Storage.get("encryptPublicType");
    if (encryptPublicType === "rsa") {
        if (!encryptor) encryptor = new JSEncrypt();
        encryptor.setPublicKey(publicKey); // 设置公钥
        return encryptor.encrypt(value);
    } else if (encryptPublicType === "sm2") {
        return sm2.doEncrypt(value, publicKey, 1);
    } else {
        return value;
    }
};

const getAesEncrypt = (data: any, encodeEncrypt: { key: string; iv: string }) => {
    let key = CryptoJS.enc.Utf8.parse(encodeEncrypt.key);
    let iv = CryptoJS.enc.Utf8.parse(encodeEncrypt.iv);
    let srcs = CryptoJS.enc.Utf8.parse(JSON.stringify(data));
    let encrypted = CryptoJS.AES.encrypt(srcs, key, { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 });
    return CryptoJS.enc.Base64.stringify(encrypted.ciphertext);
};

const dealEncode = async (config: any) => {
    if (["base64", "aes", "sm4"].includes(webSetting?.encode)) (<any>config).headers["Content-Type"] = "application/json;charset=UTF-8";
    if (webSetting?.encode === "base64") {
        config.data = base64.encode(config.data);
    } else if (webSetting?.encode === "aes") {
        let encodeEncrypt = { key: randomString(), iv: randomString() };
        (<any>config).headers["encryptKey"] = sm2.doEncrypt(encodeEncrypt.key, await Credential.getsm2PublicKey(), 1); // getEncrypt(encodeEncrypt.key, "aes");
        (<any>config).headers["encryptIv"] = sm2.doEncrypt(encodeEncrypt.iv, await Credential.getsm2PublicKey(), 1); // getEncrypt(encodeEncrypt.iv, "aes");
        config.data = getAesEncrypt(config.data, encodeEncrypt);
    } else if (webSetting?.encode === "sm4") {
        let encodeEncrypt = { key: randomSm4Str(), iv: randomSm4Str() };
        (<any>config).headers["encryptKey"] = sm2.doEncrypt(encodeEncrypt.key, await Credential.getsm2PublicKey(), 1); // getEncrypt(encodeEncrypt.key, "aes");
        (<any>config).headers["encryptIv"] = sm2.doEncrypt(encodeEncrypt.iv, await Credential.getsm2PublicKey(), 1); // getEncrypt(encodeEncrypt.iv, "aes");
        config.data = sm4.encrypt(JSON.stringify(config.data), encodeEncrypt.key, { mode: "cbc", iv: encodeEncrypt.iv });
    }
    return config;
};

const isWhite = (config: any) => {
    if (!webSetting?.encodeWhiteList) return;
    const encodeWhiteList = webSetting?.encodeWhiteList?.split(",");
    const url = `${config.baseURL}${config.url}`;
    const serveUrl = `${config.baseURL}${config.data?.url || ""}`;
    return !!find(encodeWhiteList, (item: string) => url.includes(item) || serveUrl.includes(item));
};

request.interceptors.request.use(
    (config: any) => {
        if (webSetting?.isConversionMethod && ["delete", "put"].includes((<any>config?.method)?.toLocaleLowerCase())) {
            (<any>config).headers["X-Api-Method"] = (<any>config).method;
            (<any>config).method = "post";
        }

        if (config.url) responseStatus[config.url] = (<any>config).noStatus401;
        // if (config.url?.indexOf("/oauth/") === 0) return config;
        const token = Credential.token || (config.url?.includes("/unity/extend/user/change/password") ? Credential.tokenTemporary : "");
        if (token && config.url?.indexOf("/unity/") === 0 && !config.url?.includes("xuanzang")) {
            (<any>config).headers.Authorization = `bearer ${token}`;
        }
        if (webSetting?.encode && ["post", "put"].includes((<any>config?.method)?.toLocaleLowerCase()) && !(<any>config)?.directProxy && !config.url?.includes("xuanzang")) {
            if (!(config.data instanceof FormData) && config.data instanceof Object && !isWhite(config)) {
                config = dealEncode(config);
            }
        }
        if (config.url) {
            // 接口签名校验
            SignatureUtil.signature(config);
        }
        config.timeout = config.timeout ?? webSetting?.timeout ?? 6000;
        // 添加gis相关token认证
        if (config.url?.includes("/home/gis/")) {
            (<any>config).headers["Content-Type"] = "application/x-www-form-urlencoded";
            (<any>config).headers["X-Authorization"] = "Bearer " + (Credential.token || Credential.tokenTemporary);
        }
        // 添加玄藏接口的token认证
        if (config.url?.includes("xuanzang") && config.url?.includes("/unity/")) {
            (<any>config).headers.Authorization = `bearer ${token}`;
        }
        return config;
    },
    (error: any) => Promise.reject(error)
);

request.interceptors.response.use((res: any) => {
    if ([250, 251, 252].includes(res.status)) {
        return res;
    }

    let data = res.data;
    let url: any = res.config.url;
    let noStatus401 = responseStatus?.[url];
    let msg: string;
    if (!data) {
        msg = `接口${url}-结果异常`;
        if (!noStatus401) message.warn(msg, 1);
        console.warn(msg);
        return null;
    }

    if (data.hasError) {
        showMessage(url, data, noStatus401);
        return null;
    }
    return res.data;
}, errorHandler);

const installer: any = {
    vm: {},
    install(Vue: any) {
        if (this.installed) {
            return;
        }
        this.installed = true;

        if (!request) {
            console.error("You have to install axios");
            return;
        }

        Vue.axios = request;

        Object.defineProperties(Vue.prototype, {
            service: {
                get: function get() {
                    return request;
                }
            }
        });
    }
};

export default request;
export { installer as VueAxios, request as axios };
