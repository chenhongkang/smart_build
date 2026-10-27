import { Component } from "vue-property-decorator";
import BaseComponent from "@/common/mixins/component";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

const WithRender = require("./index.html");

@WithRender
@Component
class LifelineInspectionRecords extends BaseComponent {
    getConfigs = getConfigs;

    get parsedConfig(): any {
        return this.config ? getConfigs(this.config) : {};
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

LifelineInspectionRecords.getConfigs = getConfigs;
export default LifelineInspectionRecords;
