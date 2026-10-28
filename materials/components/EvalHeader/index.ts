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
class EvalHeader extends BaseComponent {
    getConfigs = getConfigs;

    get displayData(): any {
        return this.cardData?.[0] || {"label": "参评对象", "participants": "32", "unit": "家", "scoreLabel": "综合得分", "score": "87.4", "scoreUnit": "分", "period": "评价周期：2026年10月"};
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

EvalHeader.getConfigs = getConfigs;
export default EvalHeader;
