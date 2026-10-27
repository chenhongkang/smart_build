import { Component } from "vue-property-decorator";
import BaseComponent from "@/common/mixins/component";
import { getConfigs } from "./utils/get-config";
import "./index.scss";

const WithRender = require("./index.html");
@WithRender
@Component
class EpidemicTestingChart extends BaseComponent {
    getConfigs = getConfigs;
    get parsedConfig(): any { return this.config ? getConfigs(this.config) : {}; }
    get panelTitle() { return this.parsedConfig.panelTitle || {}; }
    get chartStyle() { return this.parsedConfig.chartStyle || {}; }
    get maxValue() { return Math.max(100, ...this.cardData.map(item => Number(item.value) || 0)); }
    get points() {
        const count = this.cardData.length;
        return this.cardData.map((item, index) =>
            `${count > 1 ? index * 360 / (count - 1) : 180},${180 - 150 * Math.max(0, Number(item.value) || 0) / this.maxValue}`
        ).join(" ");
    }
    barHeight(value: number) { return `${Math.max(0, Number(value) || 0) / this.maxValue * 140}px`; }
    static getConfigs: (config: { configuration: any[] }) => any;
    static staticData: any = { data: [] };
    static staticConfig: any = {};
    static staticInteraction: any = null;
    static staticMetaLoaded = false;
    static staticMetaLoading: Promise<any> | null = null;
    static async loadStaticMeta() {
        if (this.staticMetaLoaded) {
            return { staticConfig: this.staticConfig, staticData: this.staticData,
                staticInteraction: this.staticInteraction };
        }
        if (!this.staticMetaLoading) {
            this.staticMetaLoading = Promise.all([
                import("./config/settings.json"), import("./config/data.json"),
                import("./config/interaction.json"),
            ]).then(([settings, data, interaction]) => {
                this.staticConfig = settings.default || settings;
                this.staticData = data.default || data;
                this.staticInteraction = interaction.default || interaction;
                this.staticMetaLoaded = true;
                return { staticConfig: this.staticConfig, staticData: this.staticData,
                    staticInteraction: this.staticInteraction };
            }).finally(() => { this.staticMetaLoading = null; });
        }
        return this.staticMetaLoading;
    }
}
EpidemicTestingChart.getConfigs = getConfigs;
export default EpidemicTestingChart;
