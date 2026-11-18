import { Vue, Component, Prop } from "vue-property-decorator";
import Storage from "@/common/utils/storage";
import JSEncrypt from "jsencrypt";
import { sm2 } from "sm-crypto";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: {}
};

@WithRender
@Component(componentOpts)
export default class ResetPassword extends Vue {
    @Prop({ default: false })
    visible!: boolean;

    verifyTime = 0;

    showResult = false;

    phoneForm: any = {
        phone: "",
        verifyCode: "",
        p: "",
        confirm: ""
    };

    rules: any = {
        phone: [{ required: true, message: "请输入手机号", trigger: "change" }],
        verifyCode: [{ required: true, message: "请输入验证码", trigger: "change" }],
        p: [{ validator: this.validateNewPass, trigger: "change" }],
        confirm: [{ validator: this.validateConfirm, trigger: "change" }]
    };

    // 手机验证码有效时间
    get maxLifetime() {
        return (<any>window).webSetting?.egova?.security?.login?.smsCode?.maxLifetime;
    }

    get verifyCodeText() {
        return this.verifyTime ? `${this.verifyTime}秒后重新获取` : "获取验证码";
    }

    async getVerifyCode() {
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
        this.$message.success("验证码已发送，请注意查收", 1);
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

    validateRule1(str: string) {
        return str.length >= 8 && str.length <= 14;
    }

    validateRule2(str: string) {
        return /[\s\u4e00-\u9fa5]/.test(str);
    }

    validateRule3(str: string) {
        return /[A-Za-z]/.test(str) && /\d/.test(str) && /[~!@#$%^&*_\-+=`|\\(){}\[\]:;"'<>,.?/]/.test(str);
    }

    validateNewPass(rule: any, value: string, callback: Function) {
        if (value === "") {
            callback(new Error("请输入新密码！"));
        } else if (!this.validateRule1(value)) {
            callback(new Error("长度为8-14个字符！"));
        } else if (this.validateRule2(value)) {
            callback(new Error("不允许有空格和中文！"));
        } else if (!this.validateRule3(value)) {
            callback(new Error("必须包含字母、数字和特殊字符！"));
        } else {
            if (this.phoneForm.confirm !== "") {
                (<any>this.$refs.phoneForm).validateField("confirm");
            }
            callback();
        }
    }

    validateConfirm(rule: any, value: string, callback: Function) {
        if (value === "") {
            callback(new Error("请再次输入新密码！"));
        } else if (!this.validateRule1(value)) {
            callback(new Error("长度为8-14个字符！"));
        } else if (this.validateRule2(value)) {
            callback(new Error("不允许有空格和中文！"));
        } else if (!this.validateRule3(value)) {
            callback(new Error("必须包含字母、数字和特殊字符！"));
        } else if (value !== this.phoneForm.p) {
            callback(new Error("两次密码输入不一致！"));
        } else {
            callback();
        }
    }

    async getEncrypt(password: string) {
        const publicKey: any = await this.getPublicKey();
        Storage.set("encryptPublicKey", publicKey?.result);
        if (!publicKey || !publicKey.result) return "";
        const encryptType: any = await this.getEncryptType();
        Storage.set("encryptPublicType", encryptType?.result);
        if (encryptType?.result === "rsa") {
            const encryptor = new JSEncrypt();
            encryptor.setPublicKey(publicKey.result);
            return encryptor.encrypt(password);
        } else if (encryptType?.result === "sm2") {
            return sm2.doEncrypt(password, publicKey.result, 1);
        } else {
            return "";
        }
    }

    async getPublicKey(): Promise<any> {
        return await this.service.get<any>("/oauth/extras/public-key");
    }

    async getEncryptType(): Promise<any> {
        return await this.service.get<any>("/oauth/extras/alg");
    }

    handleOk() {
        (<any>this.$refs.phoneForm).validate(async (valid: any) => {
            if (valid) {
                const password = await this.getEncrypt(this.phoneForm.p);
                const confirm = await this.getEncrypt(this.phoneForm.confirm);
                if (!password || !confirm) {
                    this.$message.error("密码加密失败，请重试", 1);
                    return;
                }
                const params = {
                    phone: this.phoneForm.phone,
                    sms_code: this.phoneForm.verifyCode,
                    password,
                    confirmPassword: confirm
                };
                const res: any = await this.service.post("/free/user/reset/password", params);
                if (res && !res.hasError) {
                    this.verifyTime = 0;
                    this.showResult = true;
                }
            }
        });
    }

    handleCancle() {
        this.phoneForm = {
            phone: "",
            verifyCode: "",
            p: "",
            confirm: ""
        };
        this.showResult = false;
        this.$refs.phoneForm && (<any>this.$refs.phoneForm).resetFields();
        this.$emit("update:visible", false);
    }
}
