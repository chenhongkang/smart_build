import { Component, Prop, Vue } from "vue-property-decorator";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindow2d extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    infoMapData: any = {};
    dom: any = null;
    domId: string = "";
    component: any = "";
    eleTemp: any = "";

    isPartsInfowindow: boolean = false;
    partsInfowindowStyle: any = null;
    layerName: string = "";
    clearLayerSelectStyle: boolean = false;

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
        if (!this.isPartsInfowindow) {
            this.createComponent();
            this.showInfoWindow();
        } else {
            this.createPartsComponent(() => {
                this.showInfoWindow();
            });
        }
    }

    getDomWait() {
        const self = this;
        this.$timer.setInterval(
            this,
            `${this.config.id}`,
            async () => {
                self.dom = document.getElementById(self.domId);
                if (self.dom) {
                    self.$timer.clearInterval(self, `${self.config.id}`);
                    self.creatHtml();
                }
            },
            50
        );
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
                    self.emap.hideInfoWindowEx(self.config.id);
                    let layerType = self.infoMapData.layerType;
                    if (layerType == "line2d") {
                        let layerName = self.infoMapData.layerName;
                        this.emap.clearLayerSelectStyle(layerName);
                    }
                }
            }
        });
        this.component.$mount();
    }

    createPartsComponent(callback: Function) {
        let ComponentInfo: any = Vue.component("InfoWindow4");
        let component: any = Vue.extend(ComponentInfo);
        this.emap.getPhyLayerField(this.infoMapData?.phyLayerID, (info: any) => {
            let data: any = {};
            info && (data[this.infoMapData?.subTypeName] = info[0][this.infoMapData?.phyLayerID]);
            this.emap.queryFeature(
                {
                    layerID: this.infoMapData?.phyLayerID,
                    featureIds: this.infoMapData?.OBJECTID,
                    outGeometry: false
                },
                (res: any) => {
                    this.setPartsUrl(data[this.infoMapData?.subTypeName], res[0].attributes, (attributes: any) => {
                        this.component = new component({
                            propsData: {
                                info: cloneDeep(this.partsInfowindowStyle),
                                data: ComponentInfo.parsingData(data, attributes),
                                close: () => {
                                    this.emap.hideInfoWindowEx(this.config.id);
                                    this.clearLayerSelectStyle && this.layerName && this.emap.clearLayerSelectStyle(this.layerName);
                                }
                            }
                        });
                        this.component.$mount();
                        callback();
                    });
                }
            );
        });
    }

    //设置部件图片字段为完整地址
    setPartsUrl(fieldData: any[], attrs: any, cb: Function) {
        this.emap.getMapConfig("mediaRootURL", function(key: string, data: any) {
            for (let i = 0; i < fieldData.length; i++) {
                if (fieldData[i].dataTypeID === 1) {
                    let url = attrs[fieldData[i].fieldName] || "";
                    if (url.indexOf("http") != 0 || url.indexOf("https") != 0) {
                        url = url.replace(/\\/g, "/");
                        url = `${data}/${attrs[fieldData[i].fieldName]}`;
                        url = url.replace(new RegExp("///", "gi"), "/");
                        attrs[fieldData[i].fieldName] = url;
                    }
                }
            }
            cb && cb(attrs);
        });
    }

    showInfoWindow() {
        //先挂载到dom中获取到实际宽高
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const infoContent = document.createElement("div");
        this.domId = `infowindow2d_${this.infoMapData.objectID ?? this.config.id}`;
        infoContent.setAttribute("id", this.domId);
        infoContent.style.width = `${this.component.$el.clientWidth}px`;
        infoContent.style.height = `${this.component.$el.clientHeight}px`;

        let orginalX: string = this.config?.orginalX || "center";
        let orginalY: string = this.config?.orginalY || "bottom";
        let offsetX: number = this.config.offsetX,
            offsetY: number = this.config.offsetY;
        if (!this.isPartsInfowindow) {
            switch (orginalX) {
                case "center":
                    offsetX += 0;
                    break;
                case "left":
                    offsetX += this.component.$el.clientWidth / 2;
                    break;
                case "right":
                    offsetX -= this.component.$el.clientWidth / 2;
                    break;
                default:
            }
            switch (orginalY) {
                case "center":
                    offsetY -= this.component.$el.clientHeight / 2;
                    break;
                case "top":
                    offsetY -= this.component.$el.clientHeight;
                    break;
                case "bottom":
                    offsetY -= 0;
                    break;
                default:
            }

            const defaultOffsetY =
                this.config?.infoWindowStyle?.style?.footerLineStyle?.display === "none" ? 0 : parseFloat(this.config?.infoWindowStyle?.style?.footerLineStyle?.["--footer-line-height"]) || 0;
            offsetY += defaultOffsetY;
        }
        const param = {
            id: this.config?.id,
            x: this.infoMapData.x,
            y: this.infoMapData.y,
            title: "",
            content: infoContent,
            size: null,
            options: {
                offsetY,
                offsetX
            }
        };
        this.emap.showInfoWindowEx(param);
        this.getDomWait();
    }

    creatHtml() {
        this.dom.innerHTML = "";
        this.dom.appendChild(this.component.$el);
        this.eleTemp.remove();
    }

    clear() {
        this.infoMapData = {};
        this.emap.hideInfoWindowEx(this.config?.id);
    }

    onPartsEvents() {
        this.$bus.$on(
            "parts-info-window",
            (data: { subUniqueCode: string; layerName: string; clearLayerSelectStyle: boolean }, style: any) => {
                this.isPartsInfowindow = true;
                this.layerName = data.layerName || "";
                this.clearLayerSelectStyle = data.clearLayerSelectStyle;
                this.partsInfowindowStyle = cloneDeep(style);
                if (data) {
                    this.getInfoMapData(data);
                } else {
                    this.clear();
                }
            },
            this
        );
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (data: any, infoWindowData: any) => {
                    this.isPartsInfowindow = false;
                    if (data) {
                        this.getInfoMapData(data, infoWindowData);
                    } else {
                        this.clear();
                    }
                },
                this
            );
        }
        if (this.id === "parts-info-window-uu-id") this.onPartsEvents();
    }

    created() {
        this.onEventBus();
    }
}

export default InfoWindow2d;
