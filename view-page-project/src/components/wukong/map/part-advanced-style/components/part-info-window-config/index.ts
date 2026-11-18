import { Vue, Component, Emit, Prop, Watch } from "vue-property-decorator";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import InfoWindow4 from "@/components/map-3d/info-windows/info-window-4";
import setting from "./config/setting.json";
import { getConfigs, reduceConfig, setConfigs } from "./utils/get-config";
import "./index.scss";
import { cloneDeep, isEqual } from "lodash-es";

interface Tab {
    id: number;
    text: string;
}

const tabs: Array<Tab> = [
    {
        id: 1,
        text: "面板样式"
    }
    // ,
    // {
    //     id: 2,
    //     text: "交互样式"
    // }
];

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleStyleSettings, InfoWindow4 }
};

@WithRender
@Component(componentOpts)
export default class WPartInfoWindowConfig extends Vue {
    @Prop() info!: any;

    currentTab: Tab = tabs[0];
    tabs: Array<Tab> = tabs;
    defaultSetting: any = cloneDeep(setting);
    setting: any = cloneDeep(setting);
    style: any = null;
    isConfigChanged: boolean = false;

    // get setting() {
    //     return this.info?.setting || setting;
    // }

    @Emit()
    change() {
        return { style: this.style };
    }

    @Watch("style.exteriorConf.enable", { deep: true, immediate: true })
    onStyle(nv: boolean, ov: boolean) {
        if (nv === ov) return;

        let readonly = !nv;
        this.$set(this.setting.rightPanel[0].value[1], "config", { ...this.setting.rightPanel[0].value[1].config, readonly: readonly });
        this.$set(this.setting.rightPanel[0].value[0], "config", { ...this.setting.rightPanel[0].value[0].config, readonly: readonly });
    }

    @Watch("style.contentConf.valueStyle.rowLimit", { deep: true, immediate: true })
    onRowLimit(nv: boolean, ov: boolean) {
        if (nv === ov) return;

        this.$set(this.setting.leftPanel[4].value[1], "config", { ...this.setting.leftPanel[4].value[1].config, readonly: !nv });
    }

    @Watch("info", { deep: true, immediate: true })
    onPartConfig(nv: any) {
        if (!nv) return;
        this.changeResetBtnStyle();
    }

    tabClick(tabItem: Tab) {
        this.currentTab = tabItem;
    }

    onItemStyleChange(style: { style: { configuration: any[] } }, name: string) {
        this.setting[name] = cloneDeep(style.style.configuration);
        this.changeResetBtnStyle();
    }

    onResetConfig() {
        this.setting = cloneDeep(setting);
        this.isConfigChanged = false;
        this.$message.success("恢复默认样式成功！", 1);
    }

    changeResetBtnStyle() {
        if (!isEqual(this.setting, this.defaultSetting)) {
            this.isConfigChanged = true;
        }
    }

    get leftPanelConfig() {
        return { configuration: this.setting.leftPanel };
    }

    get rightPanelConfig() {
        return { configuration: this.setting.rightPanel };
    }

    get infoWindowStyle() {
        this.style = getConfigs(this.setting);
        this.change();
        return this.style;
    }

    mounted() {
        this.getFonts();
        if (this.info?.style) {
            setConfigs(this.setting.leftPanel, this.info.style);
            setConfigs(this.setting.rightPanel, this.info.style);
        }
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
}
