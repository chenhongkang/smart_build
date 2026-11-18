import { Vue, Component, Watch } from "vue-property-decorator";
import { Credential } from "@/common/utils/credential";
import { registerLoginPermissionRoutes, resolveLoginTarget } from "@/router";
import ukeyCert from "@/common/utils/ukey";
import Storage from "@/common/utils/storage";
import JSEncrypt from "jsencrypt";
import { sm2 } from "sm-crypto";
import ResetPassword from "./components/resetPassword";
import "./index.scss";
import { registerClientMonitor } from "@/common/utils/skywalking";
import { getPicUrl } from "@/common/utils/function";

const WithRender = require("./index.html");
const defaultLoginBackgroundImage = require("@/assets/images/login/login-bg.png");
const defaultLoginLogoImage = require("@/assets/images/login/logo.png");
const componentOpts = {
    components: { ResetPassword }
    // template: WithRender
};

@WithRender
@Component(componentOpts)
export default class Login extends Vue {
    logo = "./static/images/logo.svg";
    logoBg = "./static/images/loginBg.png";
    loginBackgroundImage = defaultLoginBackgroundImage;
    loginLogoImage = defaultLoginLogoImage;
    // websetting登录配置项
    loginConfig: Array<{ name: string; value: string | number }> = [];

    pwdType = false;

    // 验证码等待时间
    verifyTime = 0;

    // 登录失败提示框展示时间
    duration = 5;

    get tabList() {
        const allTabList = [
            {
                name: ["phone", "username"],
                type: 0,
                text: "账号密码登录",
                func: "pwdlogin"
            },
            {
                name: ["sms"],
                type: 1,
                text: "短信验证码登录",
                func: "phoneLogin"
            },
            {
                name: ["ukey"],
                type: 2,
                text: "ukey登录",
                func: "ukeyLogin"
            }
        ];
        return allTabList.filter(item => {
            const { name } = item;
            return name.some(nameItem => this.loginType.includes(nameItem));
        });
    }
    curTab = this.tabList[0] || {};
    isLoginVerifying = false;

    get showTab() {
        return this.tabList.length > 1;
    }

    get pwdTypeText() {
        return this.pwdType ? "text" : "password";
    }

    get pwdIcon() {
        return this.pwdType ? "eye" : "eye-invisible";
    }

    get loginFunc() {
        return (this as any)[this.curTab.func];
        // return this.curTab.type === this.tabList[0].type ? this.pwdlogin : this.phoneLogin;
    }

    get verifyCodeText() {
        return this.verifyTime ? `${this.verifyTime}秒后重新获取` : "获取验证码";
    }

    get pwdPlaceholder() {
        const textMap: { [prop: string]: string } = {
            username: "账号",
            phone: "手机号"
        };
        const loginTypeList = this.loginType
            .split(",")
            .map((item: string) => textMap[item])
            .filter(Boolean);
        return loginTypeList.join("或");
    }

    get openPwdLogin() {
        return ["username", "phone"].some(item => this.loginType.includes(item)) && (this.usePwd || !this.showTab);
    }

    get openPhoneLogin() {
        return this.loginType.includes("sms") && (this.usePhone || !this.showTab);
    }

    get openUkeyLogin() {
        return this.loginType.includes("ukey") && (this.useUkey || !this.showTab);
    }

    get usePwd() {
        return this.curTab.type === 0;
    }

    get usePhone() {
        return this.curTab.type === 1;
    }

    get useUkey() {
        return this.curTab.type === 2;
    }

    get loginTitle() {
        return (<any>window).webSetting?.["login-title"];
    }

    get loginPageStyle() {
        return { backgroundImage: `url(${JSON.stringify(this.loginBackgroundImage)})` };
    }

    get loginLogoStyle() {
        return { backgroundImage: `url(${JSON.stringify(this.loginLogoImage)})` };
    }

    // 登录验证码类型（图片or滑块）
    get verifyType() {
        return (<any>window).webSetting?.egova?.wukong?.login?.verify?.type;
    }

    get isForce() {
        return (<any>window).webSetting?.egova?.wukong?.force?.change?.P;
    }

    // 手机验证码有效时间
    get maxLifetime() {
        return Number(this.loginConfig.find((item: any) => item.name === "egova.security.login.smsCode.maxLifetime")?.value) || 0;
    }

    // 是否开启手机登录方式
    get loginType() {
        return String(this.loginConfig.find((item: any) => item.name === "egova.security.login.config.login-type")?.value) || "";
    }

    get redirectUrl() {
        let redirectUrl: any = this.$route.query.redirectUrl;
        if (redirectUrl) {
            try {
                let currentRoute = JSON.parse(decodeURIComponent(redirectUrl));
                if (currentRoute?.name || currentRoute?.path) return currentRoute;
            } catch (error) {
                console.log(error);
            }
        }
    }

    /**
     * 记住用户名和密码
     *
     * @protected
     * @type {boolean}
     * @memberof Login
     */
    protected remember: boolean = true;

    /**
     * 用户名和密码的form对象
     *
     * @protected
     * @type {{ username: string; p: string }}
     * @memberof Login
     */
    pwdForm: { username: string; p: string; verifyCode: string } = {
        username: "",
        p: "",
        verifyCode: ""
    };

    phoneForm: { phone: string; phoneVerify: string } = {
        phone: "",
        phoneVerify: ""
    };

    /**
     * 用户名和密码验证
     *
     * @protected
     * @type {*}
     * @memberof Login
     */
    pwdRules: any = {
        username: [{ required: true, message: `${this.pwdPlaceholder}不能为空`, trigger: "blur" }],
        p: [{ required: true, message: "密码不能为空", trigger: "blur" }],
        verifyCode: [{ validator: this.validateSimpleCode, trigger: "change" }]
    };
    phoneRules: any = {
        phone: [{ required: true, message: "手机号不能为空", trigger: "blur" }],
        phoneVerify: [{ required: true, message: "验证码不能为空", trigger: "blur" }]
    };

    public async created() {
        this.initLoginImages();
        await this.getLoginConfig();
        this.curTab = this.tabList[0] || {};
    }

    public mounted() {
        // 自动登录
        const { username, password } = Credential.user;
        this.pwdForm.username = username;
        this.pwdForm.p = password;
        if (username && password) {
            this.remember = true;
            this.loginFunc();
        }

        // document.addEventListener("mousemove", this.onRangeMouseMove, false);
        // document.addEventListener("mouseup", this.onRangeMouseUp, false);
    }

    changeTab(tab: any) {
        this.curTab = tab;
        (this.$refs.pwdLoginForm as any).clearValidate();
        (this.$refs.phoneLoginForm as any).clearValidate();
    }

    triggerPwdType() {
        this.pwdType = !this.pwdType;
    }

    initLoginImages() {
        this.loadLoginImage("login-background-image", defaultLoginBackgroundImage, imageUrl => {
            this.loginBackgroundImage = imageUrl;
        });
        this.loadLoginImage("login-logo-image", defaultLoginLogoImage, imageUrl => {
            this.loginLogoImage = imageUrl;
        });
    }

    loadLoginImage(configName: string, defaultImage: string, onLoad: (imageUrl: string) => void) {
        const configValue = (<any>window).webSetting?.[configName];
        const imageUrl = getPicUrl(typeof configValue === "string" ? configValue.trim() : "");
        if (!imageUrl) return;
        const image = new Image();
        image.onload = () => onLoad(imageUrl);
        image.onerror = () => onLoad(defaultImage);
        image.src = imageUrl;
    }

    async getLoginConfig() {
        const result: any = await this.service.get<any>("/free/option/name");
        if (!result || result?.hasError) {
            return;
        }
        this.loginConfig = result;
    }

    async getPhoneVerifyCode() {
        if (!this.phoneForm.phone) {
            this.$message.error("请输入手机号码", 1);
            return;
        }
        const params = {
            phone: this.phoneForm.phone
        };
        const result: any = await this.service.get<any>("/free/sms/get-message", { params });
        if (!result || result?.hasError) {
            return;
        }
        this.verifyTime = this.maxLifetime * 60;
        this.startCodeInterval();
    }

    startCodeInterval() {
        let interval = setInterval(() => {
            this.verifyTime--;
            if (this.verifyTime <= 0) {
                this.verifyTime = 0;
                clearInterval(interval);
            }
        }, 1000);
    }

    async getEncrypt() {
        const publicKey: any = await this.getPublicKey();
        Storage.set("encryptPublicKey", publicKey?.result);
        if (!publicKey || !publicKey.result) return this.pwdForm.p;
        const encryptType: any = await this.getEncryptType();
        Storage.set("encryptPublicType", encryptType?.result);
        if (encryptType?.result === "rsa") {
            const encryptor = new JSEncrypt();
            encryptor.setPublicKey(publicKey.result);
            return encryptor.encrypt(this.pwdForm.p);
        } else if (encryptType?.result === "sm2") {
            return sm2.doEncrypt(this.pwdForm.p, publicKey.result, 1);
        } else {
            return this.pwdForm.p;
        }
    }

    onLoginFailed(result: any) {
        if (result?.error_description) {
            this.$message.error(`登录失败: ${result?.error_description}`, this.duration);
            console.error("登录失败:", result);
        }
        this.showSlideCode = false;
        this.isLoginVerifying = false;
    }

    public async pwdlogin() {
        (<any>this.$refs.pwdLoginForm).validate(async (valid: any) => {
            if (!valid) {
                this.isLoginVerifying = false;
                return;
            }
            let password = await this.getEncrypt();
            let params: any = {
                grant_type: "password",
                password,
                username: this.pwdForm.username,
                ...(this.verifyType === "captcha" ? { verify_code: this.pwdForm.verifyCode, verify_code_key: this.verifyData?.verifyCodeKey } : {}),
                ...(this.verifyType === "slider" ? { coordinate_y: `${this.verifyData.coordinateY}`, coordinate_x: `${this.imgBtnLeft}`, verify_code_key: this.verifyData?.verifyCodeKey } : {})
            };
            let result: any, res: any;
            try {
                res = await this.service.post("/oauth/extras/token", params);
                result = [250, 251, 252].includes(res.status) ? res.data : res;
            } catch (error) {
                result = (<any>error)?.data;
                res = error;
            }

            if (this.verifyType === "slider" && (!result || result?.hasError)) {
                this.onReset();
                this.infoShow = true;
                this.infoFail = true;
                return;
            }

            if (this.verifyType === "captcha" && result?.error) {
                this.getSimpleCode();
                this.onLoginFailed(result);
                return;
            }

            if (!result?.access_token) {
                this.logOut();
                this.onLoginFailed(result);
                return;
            }

            if (result?.tag === "locked") {
                this.logOut();
                this.onLoginFailed(result);
                return;
            }

            if (this.verifyType === "slider") {
                this.infoShow = true;
                this.infoFail = false;
            }

            Credential.tokenTemporary = result.access_token;
            Credential.user = result.user;
            this.showSlideCode = false;
            this.checkPwd(res, result);
        });
    }

    public phoneLogin() {
        (<any>this.$refs.phoneLoginForm).validate(async (valid: any) => {
            if (!valid) {
                this.isLoginVerifying = false;
                return;
            }
            let params: any = {
                phone: this.phoneForm.phone,
                code: this.phoneForm.phoneVerify
            };
            let result: any = await this.service.post("/oauth/extras/sms", params);

            if (!result?.result?.access_token) {
                this.logOut();
                this.onLoginFailed(result);
                return;
            }

            if (result?.tag === "locked") {
                this.logOut();
                this.onLoginFailed(result);
                return;
            }

            Credential.tokenTemporary = result.result.access_token;
            Credential.user = result.result.user;
            this.normalExecution(result.result);
        });
    }

    public async ukeyLogin() {
        try {
            const certId = await ukeyCert.getEsKeyCert();
            const cert = await ukeyCert.OnExportCert(certId);
            if (!cert) {
                this.isLoginVerifying = false;
                this.$message.error("证书获取失败");
                return;
            }
            const sn = await ukeyCert.getKeySn(certId);
            if (!sn) {
                this.isLoginVerifying = false;
                this.$message.error("keysn获取失败");
                return;
            }
            const random = await this.getUkeyRandom(sn, cert);
            const sign = await ukeyCert.getSign(random);
            await this.loginByUkey(sign, cert, sn);
            this.isLoginVerifying = false;
        } catch (error) {
            console.error(error);
            this.isLoginVerifying = false;
        }
    }

    async getUkeyRandom(sn: string, certId: string): Promise<any> {
        const params = {
            keySN: sn,
            certStr: certId
        };
        const res: any = await this.service.post("/oauth/extras/ukey/random", params);
        if (res.hasError || !res?.result?.random) {
            this.$message.error("随机数获取失败");
            return "";
        }
        return res.result.random;
    }

    async loginByUkey(sign: string, certId: string, keySN: string) {
        const params = {
            ukeySignedData: sign,
            certStr: certId,
            keySN
        };
        const res: any = await this.service.post("oauth/extras/ukey/token", params);
        if (res.hasError || !res?.result?.access_token) {
            this.$message.error("登录失败", this.duration);
            return "";
        }
        Credential.user = res.result.user;
        this.normalExecution(res.result);
    }

    confirm(para: any) {
        this.$confirm({
            content: "",
            icon: "warning",
            cancelText: "取消",
            okText: "确定",
            ...para
        });
    }

    async normalExecution(result: any) {
        Credential.clearTemporary();
        Credential.remember = this.remember;
        Credential.token = result.access_token;
        Credential.permission = result.permissions;
        await registerLoginPermissionRoutes();
        registerClientMonitor();
        this.$router.push(resolveLoginTarget(this.redirectUrl));
    }

    async checkPwd(res: any, result: any) {
        let confirmPara = {
            content: "温馨提示：为了您的账号安全，请及时修改默认密码！",
            onOk: () => {
                window.location.assign("/wukong/usercenter?tab=password");
            },
            onCancel: (): void => void this.normalExecution(result),
            cancelButtonProps: {}
        };

        if (res.status === 250) {
            if (this.isForce) {
                confirmPara.cancelButtonProps = { style: { display: "none" } };
                confirmPara.onCancel = confirmPara.onOk;
            }

            this.confirm(confirmPara);
            return;
        }

        if (res.status === 251) {
            confirmPara.content = "温馨提示：为了您的账号安全，请定期修改密码！";

            if (this.isForce) {
                confirmPara.cancelButtonProps = { style: { display: "none" } };
                confirmPara.onCancel = confirmPara.onOk;
            }

            this.confirm(confirmPara);
            return;
        }

        this.normalExecution(result);
    }

    public logOut() {
        Credential.clear();
    }

    async getPublicKey(): Promise<any> {
        return await this.service.get<any>("/oauth/extras/public-key");
    }

    async getEncryptType(): Promise<any> {
        return await this.service.get<any>("/oauth/extras/alg");
    }

    verifyData: any = {};

    @Watch("verifyType", { immediate: true })
    onConfig(nv: string) {
        if (nv === "captcha") {
            this.getSimpleCode();
        }
    }

    async getSimpleCode() {
        let res: any = await this.service.get<any>("free/wukong/login/create-code");
        if (!res || res.hasError) {
            console.error("获取验证码失败", res.message);
            this.verifyData = {};
            return;
        }
        this.verifyData = res.result;
    }

    async getSlideCode() {
        let res: any = await this.service.get<any>("/free/wukong/login/create-sliders-code");
        if (!res || res.hasError) {
            console.error("获取验证码失败", res.message);
            this.verifyData = {};
            return;
        }
        this.verifyData = res.result;
    }

    validateSimpleCode(rule: any, value: string, callback: Function) {
        if (this.verifyType === "captcha") {
            if (!value) {
                callback(new Error("验证码不能为空！"));
            } else {
                callback();
            }
        } else {
            callback();
        }
    }

    showSlideCode = false;

    async onLogin() {
        this.isLoginVerifying = true;
        // 开启滑块验证 并且 不是手机登录时，弹出滑块
        if (this.verifyType === "slider" && !this.usePhone) {
            await this.getSlideCode();
            this.sliderVerifyFunc = this.loginFunc;
            this.showSlideCode = true;
        } else {
            this.loginFunc();
        }
    }

    infoShow = false;
    infoFail = false;
    mouseDown = false;
    startX = 0;
    newX = 0;
    sliderVerifyFunc = this.loginFunc;

    get styleWidth(): number {
        const w = this.sliderBtnW + this.newX - this.startX;
        return w < this.sliderBtnW ? this.sliderBtnW : w > this.sliderBoxW ? this.sliderBoxW : w;
    }

    get imgBtnLeft() {
        return this.styleWidth - this.sliderBtnW;
    }

    onRangeMouseDown(evt: any) {
        this.mouseDown = true;
        this.newX = Math.ceil(evt.clientX / (<any>window).screenScale);
        this.startX = Math.ceil(evt.clientX / (<any>window).screenScale);
    }

    onRangeMouseMove(evt: any) {
        if (this.mouseDown) {
            evt.preventDefault();
            this.newX = Math.ceil(evt.clientX / (<any>window).screenScale);
        }
    }

    onRangeMouseUp() {
        if (this.mouseDown) {
            this.mouseDown = false;
            // this.loginFunc();
            this.sliderVerifyFunc?.();
        }
    }

    sliderBtnW: number = 0;
    sliderBoxW: number = 0;

    onReset() {
        this.resetSliderData();
        this.getSlideCode();
    }

    resetSliderData() {
        this.infoFail = false;
        this.infoShow = false;
        this.startX = 0;
        this.newX = 0;
    }

    onLoad(target: "sliderBox" | "sliderBtn") {
        (<any>this)[`${target}W`] = (<any>this.$refs[target])?.clientWidth || 0;
    }

    // 显示重置密码弹窗
    showReset = false;

    async resetPassword() {
        await this.getSlideCode();
        this.sliderVerifyFunc = this.verifyResetPwd;
        this.showSlideCode = true;
    }

    async verifyResetPwd() {
        const params = {
            coordinateY: this.verifyData.coordinateY,
            coordinateX: this.imgBtnLeft,
            verifyCodeKey: this.verifyData?.verifyCodeKey
        };
        let res: any = await this.service.post<any>("/free/wukong/login/verify-sliders-code", params);
        if (!res || res.hasError) {
            this.onReset();
            this.infoShow = true;
            this.infoFail = true;
            return;
        }
        this.resetSliderData();
        this.showReset = true;
        this.showSlideCode = false;
    }
}
