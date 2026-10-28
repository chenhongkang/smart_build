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
class EvalDistrictCompare extends BaseComponent {
    getConfigs = getConfigs;

    get displayData(): any {
        return this.cardData?.[0] || {"text": ["A区", "B区", "C区", "D区", "E区", "6", "5", "4", "3", "2", "1", "0", "2021–04", "2022–04", "2023–04", "2024–04", "2025–04"], "columnHeights": [74.0, 123.0, 123.0, 250.0, 154.0, 125.0, 123.0, 116.0, 155.0, 267.0, 125.0, 123.0, 180.0, 218.0, 116.0, 127.0, 125.0, 303.0, 282.0, 176.0, 303.0, 81.0, 140.0, 161.0, 152.0]};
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

EvalDistrictCompare.getConfigs = getConfigs;
export default EvalDistrictCompare;
