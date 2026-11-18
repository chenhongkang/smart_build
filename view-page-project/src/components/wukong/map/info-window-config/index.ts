import { Component, Prop, Vue, Watch, Model, Emit } from "vue-property-decorator";
import { find, findIndex, cloneDeep, isEqual, isEmpty, forEach } from "lodash-es";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import { getRgbaPointOne } from "@/common/utils/function";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleStyleSettings }
};

@WithRender
@Component(componentOpts)
export default class WInfoWindowConfig extends Vue {
    @Prop() mapBase!: any;
    @Model("change", { type: Boolean }) visible!: boolean;
    @Prop() info!: any;
    @Prop() defaultLayOutConfig!: any;
    @Prop({ default: "" }) curComponentName!: string;
    @Prop({ default: false }) gisRender!: boolean;

    selectedStyle: string = "";
    comInfo: any = null;
    layOutConfig: any = [];
    selectLayoutIndex: number = -1;
    selectLayout: any = null;
    itemConfig: any = null;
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

    renderTypeData = {
        name: "renderType",
        displayName: "",
        value: this.gisRender,
        type: "w-switch"
    };

    get infoWindowList() {
        let list = [];
        if (this.mapBase?.moduleName) {
            let mapComponent: any = Vue.component(this.mapBase.moduleName);
            list = mapComponent?.infoWindows || [];
        }
        return list;
    }

    getInfoWindowCmp(name: string): any {
        return Vue.component(name);
    }

    @Emit("on-gis-render")
    onRenderTypeChange(item: any) {
        return item.value;
    }

    @Watch("visible")
    onVisibleChange(nv: boolean) {
        if (!nv) return;
        this.selectedStyle = this.curComponentName || this.infoWindowList?.[0]?.value;
    }

    @Watch("selectedStyle")
    onSelectedStyle(nv: string) {
        if (nv) {
            this.resetSelectState();
            let infoWindowCmp = this.getInfoWindowCmp(nv);
            const isHasDefaultConfig = this.defaultLayOutConfig?.hasOwnProperty(nv) && !isEmpty(this.defaultLayOutConfig[nv]);
            const config = isHasDefaultConfig ? this.defaultLayOutConfig[nv] : infoWindowCmp?.staticConfig?.layout;
            this.layOutConfig = cloneDeep(config);
            this.getComInfo(this.layOutConfig);
        }
    }

    resetSelectState() {
        this.itemConfig = null;
        this.selectLayout = null;
        this.selectLayoutIndex = -1;
    }

    mounted() {
        this.getFonts();
    }

    fonts: Array<any> = [{ name: "默认", value: "auto" }];
    async getFonts() {
        let res: any = await this.service.post("/unity/attachment/list", { kind: "font" });
        if (res && !res.hasError)
            this.fonts = this.fonts.concat(
                res.result?.map((it: any) => {
                    it.name = it.realName;
                    it.value = it.storeName;
                    return it;
                })
            );
    }

    onCancel() {
        this.$emit("change", false);
    }

    onLayoutItemClick(item: any, index: number) {
        this.selectLayoutIndex = index;
        this.selectLayout = null;
        this.itemConfig = {
            itemConfig: []
        };
        if (item.subConfig && item.subConfig.length > 0) {
            this.selectLayout = cloneDeep(item);
            this.itemConfig = {
                configuration: cloneDeep(this.selectLayout.subConfig)
            };
        }
    }

    getComInfo(configs: any) {
        const findSubConfValue = (arr: any[]) => {
            let value: any[] = [];
            arr?.forEach(g => (value = value.concat(g.value)));
            return value;
        };
        const concatSubConfValue = (arr: any[]) => {
            let newArr = cloneDeep(arr);
            newArr.forEach((item: any) => {
                if (item.subConfig && item.subConfig.length !== 0) {
                    item.value = item.value.concat(findSubConfValue(item.subConfig));
                }
            });
            return newArr;
        };
        let newConfig = concatSubConfValue(configs);
        newConfig = this.setFontFamily(newConfig);
        let infoWindowCmp = this.getInfoWindowCmp(this.selectedStyle);
        this.comInfo = infoWindowCmp?.getConfigs({ configuration: newConfig });
    }

    setFontFamily(config: Array<any>) {
        let arr = cloneDeep(config);
        arr.forEach((item: any) => {
            const isHasFontFamily = item.value?.find((it: any) => it.name === "fontFamily");
            if (!isHasFontFamily) return;
            item?.value.forEach((it: any) => {
                if (it?.type === "w-select" && it?.name === "fontFamily" && it.$interface && it.options?.length === 0) {
                    it.options = this.fonts;
                }
            });
        });
        return arr;
    }

    onCmpChange(para: any, name: string, configName: string) {
        if (!para) return;
        let config = this.setThemeColor(para) || cloneDeep(this.layOutConfig);
        let value: any = find(config, ["name", configName])?.value;
        let curIndex: any = findIndex(value, ["name", name]);
        let cur: any = find(value, ["name", name]);
        if (isEqual(para, cur)) return;
        value[curIndex] = para;
        this.layOutConfig = cloneDeep(config);
        this.getComInfo(this.layOutConfig);
    }

    setThemeColor(para: any) {
        let config = cloneDeep(this.layOutConfig);
        if (para.name !== "themeColor") return;
        const getConfig = (name: "infoTitle" | "infoContent" | "infoButton") => find(config, (g: any) => g.name === name);
        let infoTitleConfig = getConfig("infoTitle")?.subConfig || [];
        let infoContentConfig = getConfig("infoContent")?.subConfig || [];
        let infoButtonConfig = getConfig("infoButton")?.subConfig || [];
        const setColor = (it: any) => {
            const themeColor = para.value;
            const keyArr = ["strokeColor", "gradientEnd", "shadowColor", "propertyColor", "borderColor", "bgColor"];
            const color = (name: string) => (name === "bgColor" ? getRgbaPointOne(themeColor, 0.5) : themeColor);
            forEach(it, (item: any) => {
                forEach(item.value, (subItem: any) => {
                    if (keyArr.includes(subItem.name)) {
                        subItem.value = color(subItem.name);
                    }
                });
            });
        };
        setColor(infoTitleConfig);
        setColor(infoContentConfig);
        setColor(infoButtonConfig);
        return config;
    }

    onLayerBtnsChange(btn: any) {
        if (btn.value == "cancel") {
            this.onCancel();
        } else {
            if (!this.comInfo) this.getComInfo(this.layOutConfig);
            this.$emit("submit", {
                componentName: this.selectedStyle,
                style: this.comInfo,
                layOutConfig: this.layOutConfig
            });
            this.onCancel();
        }
    }

    onItemStyleChange(style: any) {
        this.layOutConfig[this.selectLayoutIndex].subConfig = cloneDeep(style?.style?.configuration);
        this.getComInfo(this.layOutConfig);
    }

    scaleInfo = { name: "scale", displayName: "缩放", value: 50, config: { min: 50, max: 100, step: 5 } };

    get infoWinStyle() {
        return { transform: `scale(${(this.scaleInfo.value / 100).toFixed(1)})`, "transform-origin": "center center" };
    }

    onScaleChange(para: any) {
        this.scaleInfo = cloneDeep(para);
    }
}
