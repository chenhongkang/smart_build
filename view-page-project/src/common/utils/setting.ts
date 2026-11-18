import axios from "@/common/utils/axios";
import { merge, forEach, isEmpty, isPlainObject } from "lodash-es";
import { isFurl } from "@/common/utils/function";
import { Credential } from "@/common/utils/credential";

const getVal = (val: string, key: string) => {
    let isChange: any = {
        timeout: "number",
        serveTimeout: "number",
        login: "boolean",
        popupSize: "number",
        isConversionMethod: "boolean",
        createViewPopup: "boolean",
        P: "boolean",
        enableShortcutKeys: "boolean",
        filterThemeCards: "boolean",
        enable: "boolean"
    };
    const isSplit: string[] = ["fontWhitelist"];
    if (isSplit.includes(key)) return val ? val.split(",") : [];
    if (!isChange[key]) return val === "null" ? "" : val;
    let returnVal;
    try {
        returnVal = val ? JSON.parse(val) : val;
    } catch (error) {
        console.error(error);
    }
    return returnVal;
};

function dealSeting(data: any) {
    forEach(data, (val: any, key: any) => {
        if (isPlainObject(val)) {
            if (!isEmpty(val)) data[key] = dealSeting(val);
        } else {
            data[key] = getVal(val, key);
        }
    });
    if (!isFurl((<any>window).webSetting?.serviceUrl)) data.serviceUrl = location.origin + (<any>window).webSetting.serviceUrl;
    return data;
}

export async function getComposite(config?: any) {
    const res: any = await axios.get("/unity/user/composite", config);
    if (!res || res.hasError || !res.result) {
        console.error("获取信息失败！", res.message);
        return;
    }
    const { user, permissions } = res.result;
    Credential.user = user;
    Credential.permission = permissions;
    user.regionId ? await getUserRegion(user.regionId) : Credential.clear("region");
}

async function getUserRegion(regionId: string) {
    const res: any = await axios.get(`/unity/region/${regionId}`);
    if (!res || res.hasError || !res.result) {
        console.error("获取信息失败！", res.message);
        return;
    }
    Credential.region = res.result;
}

export async function passwordlessLogin() {
    const [code, casType, token] = [(window as any).webSetting.thirdSsoTokenParamName || "code", "cas-type", "token"].map(getUrlParam);
    if (token) {
        Credential.token = token;
        return;
    }
    if (code) {
        try {
            await Credential.getTokenByCode(code, casType);
        } catch (e) {
            console.log("code 登录失败");
        }
    }
}

function getUrlParam(key: string) {
    const url = new URL(window.location.href);
    let value = url.searchParams.get(key);

    if (value) {
        // key在参数中
        url.searchParams.delete(key);
        history.pushState(null, "", url.href);
    } else {
        // key在hash中
        const [hashPath, hashQuery] = url.hash.split("?");
        const params = new URLSearchParams(hashQuery);
        value = params.get(key);
        if (value) {
            params.delete(key);

            const newHash = params.toString() ? `${hashPath}?${params.toString()}` : hashPath;
            window.history.replaceState({}, "", `${url.pathname}${newHash}`);
        }
    }
    return value || "";
}

export default function() {
    return Promise.all([
        axios
            .get("/free/option/group/web-setting")
            .then(async (res: any) => {
                if (!res || res.hasError) {
                    console.error(res);
                    return;
                }
                (<any>window).webSetting = merge((<any>window).webSetting, dealSeting(res.result));
            })
            .catch((error: any) => {
                console.error(error);
            })
        // axios
        //     .get("/free/option/name")
        //     .then((res: any) => {
        //         if (!res || res.hasError) {
        //             console.error(res);
        //             return;
        //         }
        //         (<any>window).authSetting = merge((<any>window).webSetting, dealSeting(res.result));
        //     })
        //     .catch((error: any) => {
        //         console.error(error);
        //     })
    ]);
}
