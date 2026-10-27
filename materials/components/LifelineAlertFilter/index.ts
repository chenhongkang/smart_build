import { getInteraction, getmappingPara } from "@/common/utils/function";
import { Component } from "vue-property-decorator";
import BaseComponent from "@/common/mixins/component";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

const WithRender = require("./index.html");

@WithRender
@Component
class LifelineAlertFilter extends BaseComponent {
    getConfigs = getConfigs;

    get parsedConfig(): any {
        return this.config ? getConfigs(this.config) : {};
    }

    activeName = "";

    initDataHook() {
        const first = this.cardData.find((item: any) => item.default) || this.cardData[0];
        if (first) this.select(first);
    }

    select(item: any) {
        if (!item || this.hide) return;
        this.activeName = item.name;
        (this.interactionValues || []).forEach((action: any) => {
            if (action.interactionEnable && action.event === "click" && action.action === "component"
                && getInteraction(true, action, item)) {
                const params = getmappingPara(item, action);
                this.$bus.$emit(action.id, params);
            }
        });
    }

    get view() { return this.parsedConfig.view || {}; }

    static getConfigs: (config: { configuration: any[] }) => any;
    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;

    static async loadStaticMeta() {
        if (this.staticMetaLoaded) return {
            staticConfig: this.staticConfig,
            staticData: this.staticData,
            staticInteraction: this.staticInteraction,
        };
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import("./config/settings.json"),
                import("./config/data.json"),
                import("./config/interaction.json"),
            ]).then(([settings, data, interaction]) => {
                this.staticConfig = settings.default || settings;
                this.staticData = data.default || data;
                this.staticInteraction = interaction.default || interaction;
                this.staticMetaLoaded = true;
                return {
                    staticConfig: this.staticConfig,
                    staticData: this.staticData,
                    staticInteraction: this.staticInteraction,
                };
            }).finally(() => { this.staticMetaLoading = null; });
        }
        return this.staticMetaLoading;
    }
}

LifelineAlertFilter.getConfigs = getConfigs;
export default LifelineAlertFilter;
