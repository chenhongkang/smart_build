import { Component, Watch } from "vue-property-decorator";
import { getConfigs } from "./utils/get-config";
import BaseComponent from "@/common/mixins/component";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    components: {},
};

@WithRender
@Component(componentOpts)
class EvalRanking extends BaseComponent {
    getConfigs = getConfigs;

    get displayData(): any {
        return this.cardData?.[0] || {"text": ["设备总数", "3", "设备总数", "3", "设备总数", "3", "设备总数", "3"]};
    }

    get parsedConfig(): any {
        return this.config ? getConfigs(this.config) : {};
    }

    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;
    static async loadStaticMeta() {
        if (this.staticMetaLoaded) {
            return {
                staticConfig: this.staticConfig,
                staticData: this.staticData,
                staticInteraction: this.staticInteraction,
            };
        }
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import(/* webpackChunkName: "settings" */ "./config/settings.json"),
                import(/* webpackChunkName: "data" */ "./config/data.json"),
                import(/* webpackChunkName: "interaction" */ "./config/interaction.json"),
            ])
                .then(([settings, data, interaction]) => {
                    this.staticConfig = settings.default || settings;
                    this.staticData = data.default || data;
                    this.staticInteraction = interaction.default || interaction;
                    this.staticMetaLoaded = true;
                    return {
                        staticConfig: this.staticConfig,
                        staticData: this.staticData,
                        staticInteraction: this.staticInteraction,
                    };
                })
                .finally(() => {
                    this.staticMetaLoading = null;
                });
        }
        return this.staticMetaLoading;
    }
    static getConfigs: (config: { configuration: any[] }) => { style: { width: string; height: string; left: string; top: string; zIndex: any }; title: any };
}

EvalRanking.getConfigs = getConfigs;
export default EvalRanking;
