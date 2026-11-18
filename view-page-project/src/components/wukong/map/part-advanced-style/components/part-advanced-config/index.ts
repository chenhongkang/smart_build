import { Component, Prop, Vue, Watch, Model } from "vue-property-decorator";
import { cloneDeep, isEqual } from "lodash-es";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import WPartTreeConfig from "@/components/wukong/map/part-advanced-style/components/part-tree-config";
import WPartDefaultConfig from "@/components/wukong/map/part-advanced-style/components/part-default-config";
import WPartInfoWindowConfig from "../part-info-window-config";
import WPartCustomConfig from "@/components/wukong/map/part-advanced-style/components/part-custom-config";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleStyleSettings, WPartTreeConfig, WPartDefaultConfig, WPartInfoWindowConfig, WPartCustomConfig }
};

@WithRender
@Component(componentOpts)
export default class WPartAdvancedConfig extends Vue {
    @Model("change", { type: Boolean }) visible!: boolean;
    @Prop() info!: any;
    @Prop() getResponse!: any;
    @Prop({ default: () => -1 }) mapId!: any;
    @Prop({
        default: () => {
            return "deep";
        }
    })
    themeStyle!: string;

    beforeStyle: any = {};
    afterStyle: any = {};

    defaultLayOutConfig: any = {};
    activePart: string = "";
    layOutConfig: any = {};
    moduleSettingBtns: any = {
        name: "operation",
        value: "",
        type: "w-buttons",
        className: "w90 mtop20",
        options: [
            {
                name: "取消",
                value: "cancel",
                type: "cancel"
            },
            {
                name: "确定",
                value: "ok",
                type: "primary"
            }
        ],
        config: {
            noStop: true
        }
    };

    partTypes: Array<any> = [
        {
            name: "partTree",
            text: "图层树",
            value: "WPartTreeConfig",
            icon: "iconfont icon-tucengshu"
        },
        {
            name: "partDefaultConfig",
            text: "默认样式",
            value: "WPartDefaultConfig",
            icon: "iconfont icon-morenyangshi"
        },
        {
            name: "partCustomConfig",
            text: "自定义样式",
            value: "WPartCustomConfig",
            icon: "iconfont icon-zidingyiyangshi"
        },
        {
            name: "infoWindow",
            text: "信息框",
            value: "WPartInfoWindowConfig",
            icon: "iconfont icon-xinxikuang"
        }
    ];

    getConfigCmp(name: string): any {
        return Vue.component(name);
    }

    @Watch("visible")
    onVisibleChange(nv: boolean) {
        if (!nv) return;
        this.activePart = "WPartTreeConfig";
    }

    @Watch("info", { deep: true, immediate: true })
    onInfo(nv: any) {
        if (!nv || isEqual(nv, this.defaultLayOutConfig)) return;
        this.layOutConfig = cloneDeep(nv);
        this.defaultLayOutConfig = this.layOutConfig[this.activePart];
    }

    @Watch("activePart")
    onSelectedStyle(nv: string) {
        if (nv) {
            const config = this.layOutConfig[this.activePart];
            this.defaultLayOutConfig = cloneDeep(config);
        }
        // 修改css样式
        this.setTabStyle();
    }

    setTabStyle() {
        let typeIndex = this.partTypes.findIndex(type => type.value === this.activePart);
        if (isEqual(typeIndex, -1)) return;
        this.beforeStyle.height = `${88 * typeIndex}px`;
        this.afterStyle.height = `${720 - 88 * (typeIndex + 1)}px`;
        this.afterStyle.top = `${88 * (typeIndex + 1)}px`;
        let active: any = this.$refs[`partType${typeIndex}`];
        if (active) {
            // 先移除所有的圆角
            let refs: any = <any>this.$refs;
            // Object.keys(refs).forEach(key => ((<any>refs[key])![0]!.style!.borderBottomRightRadius = ""));
            Object.keys(refs).forEach((key: any) => {
                refs[key][0].style.borderBottomRightRadius = "";
            });
            // 再添加对应的圆角
            // (<any>active![0])!.previousElementSibling!.style!.borderBottomRightRadius = "8px";
            if (active[0].previousElementSibling) active[0].previousElementSibling.style.borderBottomRightRadius = "8px";
        }
    }

    onCancel() {
        this.layOutConfig = cloneDeep(this.info);
        this.$emit("change", false);
    }

    onCmpChange(para: any, name: string) {
        if (!para) return;
        this.defaultLayOutConfig = cloneDeep(para);
        if (name) this.layOutConfig[name] = this.defaultLayOutConfig;
    }

    onLayerBtnsChange(btn: any) {
        if (btn.value == "cancel") {
            this.onCancel();
        } else {
            this.$emit("submit", this.layOutConfig);
            this.onCancel();
        }
    }

    getCurrentConfig() {
        return this.layOutConfig;
    }
}
