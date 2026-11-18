import { Component, Prop, Vue } from "vue-property-decorator";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindowXZ3d extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    infoMapData: any = {};
    responseData: Array<any> = [];

    component: any = null;
    eleTemp: any = null;

    isPartsInfowindow: boolean = false;
    partsInfowindowStyle: any = null;
    infoWindowHandle: any = null;

    get id() {
        return this.config.id;
    }

    get style() {
        return this.config?.infoWindowStyle?.style;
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
            cb: (resData: any, responseData: any) => {
                this.infoMapData = resData;
                this.responseData = responseData;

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
            this.createInnerHtml();
        } else {
            this.createPartsComponent(() => {
                this.createInnerHtml();
            });
        }
    }

    getCameraInfo(): any {
        let info: any = {};
        this.emap.getCameraMes((evt: any) => (info = evt));
        return {
            x: info.longitude,
            y: info.latitude,
            height: info.height,
            heading: info.heading,
            roll: info.roll,
            pitch: info.pitch,
            zoom: info.level
        };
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
                                    this.emap.clearLayer(this.config.id);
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
        if (!this.infoMapData?.mediaRootURL) {
            cb && cb(attrs);
            return;
        }
        for (let i = 0; i < fieldData.length; i++) {
            if (fieldData[i].dataTypeID === 1) {
                let url = attrs[fieldData[i].fieldName] || "";
                if (url.indexOf("http") != 0 || url.indexOf("https") != 0) {
                    url = url.replace(/\\/g, "/");
                    url = `${this.infoMapData?.mediaRootURL}/${attrs[fieldData[i].fieldName]}`;
                    url = url.replace(new RegExp("///", "gi"), "/");
                    attrs[fieldData[i].fieldName] = url;
                }
            }
        }
        cb && cb(attrs);
    }

    createComponent() {
        let self = this;
        let ComponentInfo: any = Vue.component(this.config?.infoWindowStyle?.componentName);
        let component: any = Vue.extend(ComponentInfo);
        let data = ComponentInfo.registerInteraction(this.config?.infoWindowStyle?.fields, this.infoMapData, this);
        this.component = new component({
            propsData: {
                info: cloneDeep(this.config?.infoWindowStyle?.style),
                data: ComponentInfo.parsingData(data, this.infoMapData),
                mapData: this.infoMapData,
                close: () => {
                    //this.emap.clearLayer(this.config.id);
                    this.infoWindowHandle.destroy();
                    let layerType = self.infoMapData.layerType;
                    if (layerType == "grid3d") {
                        let layerName = self.infoMapData.layerName;
                        this.emap.cancelHighlightedRegion(layerName);
                    } else if (layerType === "grphic3d" && self.infoMapData.isWeakNoClickLayer && self.infoMapData.layerNames?.length) {
                        const layerNames = self.infoMapData.layerNames;
                        for (const name of layerNames) {
                            this.emap.activeLayer(name, {
                                type: "reset",
                                id: "",
                                enabledBreatheEffect: true
                            });
                        }
                    }
                }
            }
        });
        this.component.$mount();
    }

    creatHtmlCb(evt: any) {
        const iframe = <HTMLObjectElement>document.getElementsByClassName("globemap-iframe")[0];
        const iframeDoc: any = iframe.contentDocument;
        const container = iframeDoc.getElementById(evt[0][0]);
        if (!container) return;
        container.style.pointerEvents = "auto";
        if (container != null) {
            container.innerHTML = "";
        }
        container.appendChild(this.component.$el);
        this.eleTemp.remove();
        //信息框缩放
        if (this.config?.zoom) {
            this.emap.centerAndZoom(this.infoMapData.x, this.infoMapData.y, undefined, undefined, undefined, 0.8, { auto: true });
        }
    }

    /**
     * 根据原点获取偏移，webGl中默认起算原点为左上角
     * @returns { offsetX, offsetY }
     */
    getOffset() {
        let orginalX: string = this.config?.orginalX || "center";
        let orginalY: string = this.config?.orginalY || "bottom";
        let offsetX: number = this.config.offsetX || 0,
            offsetY: number = this.config.offsetY || 0;
        switch (orginalX) {
            case "center":
                offsetX -= this.component.$el.clientWidth / 2;
                break;
            case "left":
                offsetX += 0;
                break;
            case "right":
                offsetX -= this.component.$el.clientWidth;
                break;
            default:
        }
        switch (orginalY) {
            case "center":
                offsetY -= this.component.$el.clientHeight / 2;
                break;
            case "top":
                offsetY += 0;
                break;
            case "bottom":
                offsetY -= this.component.$el.clientHeight;
                break;
            default:
        }

        const defaultOffsetY =
            this.config?.infoWindowStyle?.style?.footerLineStyle?.display === "none" ? 0 : parseFloat(this.config?.infoWindowStyle?.style?.footerLineStyle?.["--footer-line-height"]) || 0;
        offsetY -= defaultOffsetY;

        offsetY -= 20; // 修复webGL自带的一点偏移

        return { offsetX, offsetY };
    }

    async createInnerHtml(): Promise<void> {
        //先挂载到dom中获取到实际宽高
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const { offsetX, offsetY } = this.getOffset();

        let windowInfo = [
            {
                x: this.infoMapData.x,
                y: this.infoMapData.y,
                id: this.infoMapData.objectID ?? this.config.id,
                offsetLeft: offsetX,
                offsetTop: offsetY
            }
        ];
        const options = {
            // layerName: this.infoMapData.objectID ?? this.config.id,
            layerName: "xk_sa_geoAnchor",
            geoPosition: [this.infoMapData.x, this.infoMapData.y],
            advSettings: {
                enabledTransition: false,
                horizontalAlignment: "center",
                verticalAlignment: "bottom",
                leftOffset: offsetX,
                topOffset: offsetY
            }
        };
        if (this.infoWindowHandle) {
            await this.infoWindowHandle?.clearDom();
            // await this.infoWindowHandle?.destroy();
        }
        this.infoWindowHandle = await this.emap.geoAnchor(options);
        // this.emap.createInnerHtml(windowInfo, false, true, this.config.id, this.creatHtmlCb);
        this.infoWindowHandle.addDom(this.component.$el);
        this.eleTemp.remove();
    }

    clear() {
        this.infoMapData = {};
        // this.emap.clearLayer(this.config?.id);
        this.infoWindowHandle.destroy();
    }

    onPartsEvents() {
        this.$bus.$on(
            "parts-info-window",
            (data: { subUniqueCode: string }, style: any) => {
                this.isPartsInfowindow = true;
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
                    if (data) {
                        this.getInfoMapData(data, infoWindowData);
                    } else {
                        this.clear();
                    }
                },
                this
            );
        }
        this.$bus.$on(
            "getEmap",
            emap => {
                this.emap = emap;
            },
            this
        );
        if (this.id === "parts-info-window-uu-id") this.onPartsEvents();
    }

    created() {
        this.onEventBus();
    }
}

export default InfoWindowXZ3d;
