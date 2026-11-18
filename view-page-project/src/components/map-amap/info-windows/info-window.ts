import { Component, Prop, Vue } from "vue-property-decorator";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindowCreateAmap extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    infoMapData: any = {};
    component: any = "";
    layerName: string = "";

    get id() {
        return this.config.id;
    }

    get style() {
        return this.config?.infoWindowStyle?.style;
    }

    get gisRender() {
        return this.config?.infoWindowStyle?.gisRender;
    }

    get infoSize() {
        const { exteriorConf } = this.style;
        return {
            width: +exteriorConf?.style?.width?.replace("px", ""),
            height: +exteriorConf?.style?.height?.replace("px", "")
        };
    }

    getCardDataStatic(nv?: any, para?: any) {
        this.infoMapData = getStaticData(nv, para, !!para);
        this.dealInfoMap();
    }

    async getCardData(data: any, para?: any) {
        return await getDynamicData({
            that: this,
            data,
            para,
            cb: (resData: any) => {
                this.infoMapData = resData;
                this.dealInfoMap();
            }
        });
    }

    async getData(para: any, infoWindowData: any) {
        if (compareLowerCase(infoWindowData.type, "StaticData") || infoWindowData.beControlled) {
            this.getCardDataStatic(infoWindowData, para);
        } else if (compareLowerCase(infoWindowData.type, "DynamicData")) {
            this.getCardData(infoWindowData, para);
        }
    }

    async getInfoMapData(data: any, infoWindowData?: any) {
        let dataDeal = cloneDeep(data);
        if (infoWindowData) {
            this.getData(dataDeal, infoWindowData);
        } else {
            this.infoMapData = dataDeal;
            this.dealInfoMap();
        }
    }

    async dealInfoMap() {
        this.createComponent();
        this.showInfoWindow();
    }

    createComponent() {
        const self = this;
        let ComponentInfo: any = Vue.component(this.config?.infoWindowStyle?.componentName);
        let component: any = Vue.extend(ComponentInfo);
        let data = ComponentInfo.registerInteraction(this.config?.infoWindowStyle?.fields, this.infoMapData, this);
        this.component = new component({
            propsData: {
                info: cloneDeep(this.config?.infoWindowStyle?.style),
                data: ComponentInfo.parsingData(data, this.infoMapData),
                mapData: this.infoMapData,
                close: () => {
                    self.emap.closeInfoWindow();
                }
            }
        });
        this.component.$mount();
    }

    showInfoWindow() {
        let offsetX: number = this.config.offsetX;
        let offsetY: number = this.config.offsetY;
        let orginalX: string = this.config?.orginalX || "center";
        let orginalY: string = this.config?.orginalY || "bottom";
        const defaultOffsetY =
            this.config?.infoWindowStyle?.style?.footerLineStyle?.display === "none" ? 0 : parseFloat(this.config?.infoWindowStyle?.style?.footerLineStyle?.["--footer-line-height"]) || 0;
        offsetY -= defaultOffsetY;
        let anchor = orginalY + "-" + orginalX;
        if (orginalX === "center" && orginalY === "middle") {
            anchor = "center";
        }
        const param = {
            id: this.infoMapData.layerName,
            position: { x: this.infoMapData.x, y: this.infoMapData.y },
            content: this.component.$el,
            offset: {
                x: offsetX,
                y: offsetY,
                anchor
            }
        };
        this.emap.showInfoWindow(param);
    }

    clear() {
        this.infoMapData = {};
        this.emap.closeInfoWindow();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (data: any, infoWindowData: any) => {
                    if (data) {
                        this.getInfoMapData(data, infoWindowData);
                    } else {
                        this.clear();
                    }
                },
                this
            );
        }
    }

    created() {
        this.onEventBus();
    }
}

export default InfoWindowCreateAmap;
