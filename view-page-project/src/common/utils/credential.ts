import Cookies from "js-cookie";
import JSEncrypt from "jsencrypt";
import Storage from "./storage";
import { clearSystemNavigation } from "./system-navigation";
import Bus from "../bus/bus";

export interface User {
    [index: string]: any;
    userName: string;
    password: string;
}

export interface Permission {
    [index: string]: any;
    application?: any;
    resourceItems?: any;
    resourceMenus?: any;
}

export interface Region {
    [index: string]: any;
    code: string;
    grade: string;
    id: string;
    name: string;
    parentId?: string;
    parentName?: string;
    _grade: {
        name: string;
        text: string;
        value: string;
    };
}

export class Credential {
    private static cookies = Cookies;
    private static storage = Storage;
    public static remember = false;

    public static encryption: any = {
        publicKey: `
        -----BEGIN PUBLIC KEY-----
        MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDKX1Fs2JUD25zrAEwPnjnZC0az
        rl1XjGzGrJ64eb1lr9QVVOO2zGKZdqDLZD4Ut4Mp6GHMaqqFXKm+zN7IAXu+mqZb
        UrqUziHE5YGC02wObiZEzfa6V9a8ZvqpB+Z8KO+hAkkjzjMl+E+hDORpZmez3SMz
        etn7mcCeLw8/vmxz3QIDAQAB
        -----END PUBLIC KEY-----`,
        prKey: `
        -----BEGIN PUBLIC KEY-----
        MIICXgIBAAKBgQDKX1Fs2JUD25zrAEwPnjnZC0azrl1XjGzGrJ64eb1lr9QVVOO2
        zGKZdqDLZD4Ut4Mp6GHMaqqFXKm+zN7IAXu+mqZbUrqUziHE5YGC02wObiZEzfa6
        V9a8ZvqpB+Z8KO+hAkkjzjMl+E+hDORpZmez3SMzetn7mcCeLw8/vmxz3QIDAQAB
        AoGBAJBr6b4V6nJwXdHPyngy4PGl/HTqcK60BkTamALqzmEtU9tNU5z2yz7dy+6a
        wTsjo7Vao8CwNrUp5fHGXw65EEc1/3Iu2Fiix0XF7RP4NFSoxbBmzQW1nUK/5DFi
        4VR1uhEmdbgLwGabsdqzeUqhRKkRGAPVCotBjaDBOu0J3Mu5AkEA+SM7Ctu7evOv
        ZwjWrp9a5MGxJ9yLLabbIuWL+420jr2G6ojaTZ2ROA2DWWQPx4JqWxDHttomrb38
        dk2emP2WAwJBAM/yU58YRQ+dTeuTzNYC1JdWcs35n9+hoVP7y+x29CmcqDTPp3nR
        Bbbq88yMb2nZdlwthWi7BurNHsRJFqj0GJ8CQF5gJCuW1UxcJ2PGi1yW7R2e6fcJ
        qoden8B2aDKgmXdBAGyz7s5cE/jB1bH1H60aECPzFVSFCwXh5FMEUEHwPfUCQQC7
        JqZ57lbhebrSRcA58GwzFFvY40wu8gIHWvwqgti2xsZgWW+qZCPXf9gSBWaUhmJP
        Da0fGAxesGN7VyhswNuTAkEAzCFNqL/zwHXcwh9YyHTdk/bRWIJq49jTA+vbgGv0
        szKIvGRKoRbub3NEUiI80TDsCAvbJ6R80J7RjnpmShOwcA==
        -----END PUBLIC KEY-----`,
        encryptor: null,
        init: function() {
            this.encryptor = new JSEncrypt();
            this.encryptor.setPublicKey(this.publicKey);
            this.encryptor.setPrivateKey(this.prKey);
            Credential.cookies = this.cookies;
        },
        cookies: Cookies.withConverter({
            write: function(value, name) {
                return Credential.encryption.encryptor.encryptLong(typeof value === "string" ? value : JSON.stringify(value));
            },
            read: function(value, name) {
                return Credential.encryption.encryptor.decryptLong(value);
            }
        })
    };

    public static get user(): User {
        return this.storage.get("user") || {};
    }

    public static set user(user: User) {
        this.remember ? this.storage.set("user", user, { expires: 7 }) : this.storage.set("user", user);
    }

    public static get region(): Region {
        return this.storage.get("region") || {};
    }

    public static set region(region: Region) {
        this.storage.set("region", region);
    }

    public static set ssoToken(token: string) {
        this.setTokenValue(this.getSsoTokenKey(), token);
    }

    public static get ssoToken(): string {
        return this.getTokenValue(this.getSsoTokenKey());
    }

    public static get token(): string {
        if ((window as any).webSetting.usercenter2SsoLoginEnabled && this.ssoToken) {
            return this.ssoToken;
        }
        return this.getTokenValue(this.getTokenKey());
    }

    public static set token(token: string) {
        clearSystemNavigation();
        if ((window as any).webSetting.usercenter2SsoLoginEnabled) {
            this.ssoToken = token;
            return;
        }
        this.setTokenValue(this.getTokenKey(), token, this.remember ? { expires: 7 } : undefined);
    }

    public static get tokenTemporary(): string {
        return this.getTokenValue(this.getTemporaryTokenKey());
    }

    public static set tokenTemporary(temporaryTk: string) {
        this.setTokenValue(this.getTemporaryTokenKey(), temporaryTk);
    }

    public static getUsercenterUrl = (function() {
        let redirectUrl = "";
        return async function() {
            if ((window as any).webSetting?.usercenter2SsoLoginEnabled || !redirectUrl) {
                const { axios } = await import("@/common/utils/axios");
                const res: any = await axios.get("/sso/client/authorize-url", {
                    baseURL: (window as any).webSetting.serviceUrl,
                    params: {
                        type: (window as any).webSetting?.ssoLoginType || ""
                    }
                });
                redirectUrl = res?.result;
            }
            return redirectUrl.replaceAll(/^('|")|('|")$/g, "");
        };
    })();

    public static getsm2PublicKey = (function() {
        let sm2PublicKey = "";
        let promise: Promise<any>;
        return async function() {
            if (sm2PublicKey) return sm2PublicKey;
            if (promise) return await promise;
            promise = import("@/common/utils/axios")
                .then(({ axios }) => {
                    return axios.get("/free/security/get-sm2-public-key", {
                        baseURL: (window as any).webSetting.serviceUrl,
                        params: {
                            type: (window as any).webSetting?.ssoLoginType || ""
                        }
                    });
                })
                .then((res: any) => {
                    sm2PublicKey = res?.result;
                    return sm2PublicKey;
                });
            return await promise;
        };
    })();

    public static async getTokenByCode(code: string, type: string) {
        const params = { code, type: type || (window as any).webSetting?.ssoLoginType || "egova" };
        const { axios } = await import("@/common/utils/axios");
        const res: any = await axios.get("/sso/client/token/exchange", { params, baseURL: (window as any).webSetting.serviceUrl });
        if (res?.result?.access_token) {
            if ((window as any).webSetting.usercenter2SsoLoginEnabled) {
                this.ssoToken = res.result.access_token;
            } else {
                this.token = res.result.access_token;
            }
            return res.result.access_token;
        }
    }

    public static async renewToken(config?: any) {
        try {
            const { axios } = await import("@/common/utils/axios");
            const res: any = await axios.post(`/oauth/extras/token/renew/${this.token}`);
        } catch (e) {
            console.error("token更新失败！", e);
        }
    }

    public static async getComposite(config?: any) {
        try {
            const { axios } = await import("@/common/utils/axios");
            const res: any = await axios.get("/unity/user/composite", config);
            if (!res || res.hasError || !res.result) {
                console.error("获取信息失败！", res.message);
                return;
            }
            const { user, permissions } = res.result;
            this.user = user;
            this.permission = permissions;
            user.regionId ? this.getUserRegion(user.regionId) : this.clear("region");
            Bus.$emit("on-update-userInfo");
        } catch (e) {
            console.error("获取信息失败！", e);
        }
    }

    public static async getUserRegion(regionId: string) {
        const { axios } = await import("@/common/utils/axios");
        const res: any = await axios.get(`/unity/region/${regionId}`);
        if (!res || res.hasError || !res.result) {
            console.error("获取region信息失败！", res.message);
            return;
        }
        this.region = res.result;
    }

    public static clearTemporary() {
        this.removeTokenValue(this.getTemporaryTokenKey());
    }

    public static get permission(): Array<Permission> {
        return this.storage.get("permission") || [];
    }

    public static set permission(permission: Array<Permission>) {
        this.remember ? this.storage.set("permission", permission, { expires: 7 }) : this.storage.set("permission", permission);
    }

    public static clear(filed?: "user" | "token" | "permission" | "region") {
        if (!filed || filed === "user" || filed === "token" || filed === "permission") clearSystemNavigation();
        if (filed) {
            if (filed.includes("token")) {
                this.clearAllTokens();
            } else {
                this.storage.remove(filed);
            }
        } else {
            this.storage.remove("user");
            this.storage.remove("permission");
            this.storage.remove("encryptPublicKey");
            this.clearAllTokens();
        }
    }

    public static getCookieByName(name: string): string {
        return this.cookies.get(name) as string;
    }

    public static setCookieByName(name: string, val: string): void {
        this.cookies.set(name, val);
    }

    private static getTokenKey(): string {
        return this.getKey("token");
    }

    private static getTemporaryTokenKey(): string {
        return this.getKey("temporaryTk");
    }

    private static getSsoTokenKey(): string {
        return "admin_sso_token";
    }

    private static setTokenValue(key: string, token: string, options?: Cookies.CookieAttributes) {
        if (this.setCookieToken(key, token, options)) {
            this.removeSessionItem(key);
            return;
        }
        this.setSessionItem(key, token);
    }

    private static setCookieToken(key: string, token: string, options?: Cookies.CookieAttributes): boolean {
        try {
            this.cookies.set(key, token, options);
            return this.cookies.get(key) === token;
        } catch (error) {
            return false;
        }
    }

    private static getTokenValue(key: string): string {
        return this.getCookieValue(key) || this.getSessionItem(key) || "";
    }

    private static getCookieValue(key: string): string {
        try {
            return this.cookies.get(key) || "";
        } catch (error) {
            return "";
        }
    }

    private static getSessionItem(key: string): string {
        try {
            return sessionStorage.getItem(key) || "";
        } catch (error) {
            return "";
        }
    }

    private static setSessionItem(key: string, value: string) {
        try {
            sessionStorage.setItem(key, value);
        } catch (error) {
            console.error("token写入sessionStorage失败！", error);
        }
    }

    private static removeSessionItem(key: string) {
        try {
            sessionStorage.removeItem(key);
        } catch (error) {
            console.error("token清理sessionStorage失败！", error);
        }
    }

    private static removeTokenValue(key: string) {
        this.removeCookieValue(key);
        this.removeSessionItem(key);
    }

    private static removeCookieValue(key: string) {
        try {
            this.cookies.remove(key);
        } catch (error) {
            console.error("token清理cookie失败！", error);
        }
    }

    private static clearAllTokens() {
        this.removeTokenValue(this.getTokenKey());
        this.removeTokenValue(this.getSsoTokenKey());
        this.removeTokenValue(this.getTemporaryTokenKey());
    }

    private static getKey(filed: string): string {
        return `${location.hostname}_wukong_${filed}`;
    }
}
