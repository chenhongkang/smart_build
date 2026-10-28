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
class EvalRegionScore extends BaseComponent {
    getConfigs = getConfigs;

    get displayData(): any {
        return this.cardData?.[0] || {"text": ["综合得分", "达标率", "海口", "5", "%", "三亚", "2.5", "%", "儋州", "3.5", "%", "琼海", "3.3", "%", "文昌", "3.1", "%"], "widths": [100.0, 11.162791, 36.27907, 33.72093, 63.72093, 40.465116, 60.465116, 55.813953, 57.906977, 37.906977]};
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

EvalRegionScore.getConfigs = getConfigs;
export default EvalRegionScore;
