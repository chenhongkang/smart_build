import { Component, Prop, Vue, Watch } from "vue-property-decorator";
import { cloneDeep, isEqual } from "lodash-es";
import { reduceConfig } from "@/common/utils/function";
import { configDeep } from "./config";
import { configShalow } from "./configShalow";
import "./index.scss";
import ModuleStyleSettings from "@/views/create/component/module-style-settings";
import { updateConfigData } from "../../utils/get-config";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { ModuleStyleSettings }
};

@WithRender
@Component(componentOpts)
class WPartTreeConfig extends Vue {
    @Prop() info: any;
    @Prop({
        default: () => {
            return "deep";
        }
    })
    themeStyle!: string;
    config = configDeep;
    themeColorConfigs: any = null;
    fontConfigs: any = null;
    closeBtnConfigs: any = null;
    searchConfig: any = null;
    layerSelectConfig: any = null;
    cloneData: any = {};
    partsPanelStyle: any;
    isConfigChanged: boolean = false;
    init = false;

    @Watch("info", { deep: true, immediate: true })
    onInfo(nv: any) {
        if (!isEqual(nv, this.cloneData)) {
            // 样式切换
            this.setConfig();
            this.initConfig();

            this.cloneData = cloneDeep(nv || {});
            let initConfig = cloneDeep(this.config);
            this.cloneData.themeColorConfigs && updateConfigData(initConfig.themeColors, this.cloneData.themeColorConfigs);
            this.cloneData.fontConfigs && updateConfigData(initConfig.fonts, this.cloneData.fontConfigs);
            this.cloneData.closeBtnConfigs && updateConfigData(initConfig.closeBtn, this.cloneData.closeBtnConfigs);
            this.cloneData.searchConfig && updateConfigData(initConfig.searchBar, this.cloneData.searchConfig);
            this.cloneData.layerSelectConfig && updateConfigData(initConfig.layerSelectionBar, this.cloneData.layerSelectConfig);
            this.themeColorConfigs = { configuration: initConfig.themeColors };
            this.fontConfigs = { configuration: initConfig.fonts };
            this.closeBtnConfigs = { configuration: initConfig.closeBtn };
            this.searchConfig = { configuration: initConfig.searchBar };
            this.layerSelectConfig = { configuration: initConfig.layerSelectionBar };

            this.changeResetBtnStyle();
        }
        this.partsPanelStyle = this.cloneData.partsPanelStyle ? this.cloneData.partsPanelStyle : this.transformConfig(this.cloneData);
        this.themeMatchStyle(this.partsPanelStyle);
    }

    get developerSetting() {
        return {
            themeStyle: this.themeStyle,
            buttonText: {
                text: ["落点", "取消勾选", "数据看板"]
            }
        };
    }

    themeMatchStyle(style: any) {
        if (!style || !this.init) {
            return;
        }
        if (this.themeStyle === "shallow" && !style.mainSubBgColor) {
            this.onResetConfig();
            return;
        }

        if (this.themeStyle === "deep" && style.mainSubBgColor) {
            this.onResetConfig();
            return;
        }
    }

    onConfigChange(nv: any, type: string) {
        (<any>this)[type] = nv?.style;
        this.cloneData[type] = reduceConfig((<any>this)[type]?.configuration);
        this.cloneData.partsPanelStyle = this.transformConfig(this.cloneData);

        this.changeResetBtnStyle();
        this.$emit("change", this.cloneData);
    }

    changeResetBtnStyle() {
        if (
            !isEqual(this.cloneData.themeColorConfigs, this.themeColorConfigs) ||
            !isEqual(this.cloneData.fontConfigs, this.fontConfigs) ||
            !isEqual(this.cloneData.closeBtnConfigs, this.closeBtnConfigs) ||
            !isEqual(this.cloneData.searchConfig, this.searchConfig) ||
            !isEqual(this.cloneData.layerSelectConfig, this.layerSelectConfig)
        ) {
            this.isConfigChanged = true;
        }
    }

    onResetConfig() {
        this.setConfig();
        this.cloneData = {};
        this.initConfig();
        this.$emit("change", this.cloneData);
        this.isConfigChanged = false;
        this.$message.success("恢复默认样式成功！", 1);
    }

    initConfig() {
        this.themeColorConfigs = this.clone("themeColors");
        this.fontConfigs = this.clone("fonts");
        this.closeBtnConfigs = this.clone("closeBtn");
        this.searchConfig = this.clone("searchBar");
        this.layerSelectConfig = this.clone("layerSelectionBar");
    }

    clone(type: string) {
        return cloneDeep({ configuration: (<any>this.config)[type] });
    }

    transformConfig(data: any) {
        let themeColors = data.themeColorConfigs || reduceConfig(this.config.themeColors);
        let fonts = data.fontConfigs || reduceConfig(this.config.fonts);
        let closeBtn = data.closeBtnConfigs || reduceConfig(this.config.closeBtn);
        let searchBar = data.searchConfig || reduceConfig(this.config.searchBar);
        let layerSelectionBar = data.layerSelectConfig || reduceConfig(this.config.layerSelectionBar);
        return {
            offsetX: 15,
            offsetY: 15,
            width: 288,
            height: 587,
            themeStyle: this.themeStyle,
            highlightColor: themeColors.highLightColorLabel.color,
            titleBgColor: themeColors.titleContainerColorLabel.color,
            bgStartColor: themeColors.backgroundColorLabel.startColor,
            bgEndColor: themeColors.backgroundColorLabel.endColor,
            regionBgColor: themeColors.regionBgColor?.color,
            regionSelectBgColor: themeColors.regionSelectBgColor?.color,
            regionDownBgColor: themeColors.regionDownBgColor?.color,
            mainSubBgColor: themeColors.mainSubBgColor?.color,
            mainSubBgSelectColor: themeColors.mainSubBgSelectColor?.color,
            checkBoxBorderColor: themeColors.checkBoxBorderColor?.color,
            titleFont: {
                size: fonts.titleFontLabel.size,
                color: fonts.titleFontLabel.color
            },
            regionFont: {
                size: fonts.areaFontLabel.size,
                color: fonts.areaFontLabel.color
            },
            mainFont: {
                size: fonts.bigEventFontLabel.size,
                color: fonts.bigEventFontLabel.color
            },
            subFont: {
                size: fonts.smallEventFontLabel.size,
                color: fonts.smallEventFontLabel.color
            },
            closeBtn: {
                show: closeBtn.isShow.show === "true",
                color: closeBtn.closeBtnColorLabel.color
            },
            searchBar: {
                background: searchBar.background.color,
                defaultTextColor: searchBar.defaultTextColor.color,
                highlightColor: searchBar.highlightColor?.color,
                resultBackground: searchBar.resultBackground?.color,
                selectBg: searchBar.selectBg?.color,
                selectColor: searchBar.selectColor?.color
            },
            layerSelectionBar: {
                active: layerSelectionBar.activeLabel.active === "true",
                background: layerSelectionBar.background.color,
                defaultTextColor: layerSelectionBar.defaultTextColor.color,
                selectedColor: layerSelectionBar.selectedColor.color,
                highlightColor: layerSelectionBar.highlightColor.color
            }
        };
    }

    setConfig() {
        if (this.themeStyle === "shallow") {
            this.config = configShalow;
        } else {
            this.config = configDeep;
        }
    }

    mounted() {
        this.init = true;
        this.themeMatchStyle(this.partsPanelStyle);
    }
}

export default WPartTreeConfig;
