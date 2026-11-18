import { Component, Prop, Vue } from "vue-property-decorator";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

enum AddTipFunType {
    model = "addModelTip",
    layer = "addOverlayTip"
}

enum RemoveTipFunType {
    model = "removeModelTip",
    layer = "removeOverlayTip"
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindowTG extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    infoMapData: any = {};
    responseData: Array<any> = [];

    component: any = null;
    eleTemp: any = null;
    fnMap: Map<string, Function> = new Map();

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
        this.createComponent();
        this.createInnerHtml();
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

    createComponent() {
        let ComponentInfo: any = Vue.component(this.config?.infoWindowStyle?.componentName);
        let component: any = Vue.extend(ComponentInfo);
        let data = ComponentInfo.registerInteraction(this.config?.infoWindowStyle?.fields, this.infoMapData, this);
        this.component = new component({
            propsData: {
                info: cloneDeep(this.config?.infoWindowStyle?.style),
                data: ComponentInfo.parsingData(data, this.infoMapData),
                mapData: this.infoMapData,
                close: () => {
                    let jsonData = {
                        id: String(this.infoMapData.id),
                        overlayType: "landmarkLayer"
                    };

                    let modelType = this.infoMapData.modelType ?? "layer";
                    this.emap.uniCall(this.getRemoveTipType(modelType), jsonData, (result: any) => {
                        console.log(result);
                    });

                    const closeCb = this.infoMapData.closeCb;
                    if (typeof closeCb === "function") {
                        closeCb();
                    }
                }
            }
        });
        this.component.$mount();
    }

    creatHtmlCb(evt: any) {
        const container = <HTMLObjectElement>document.getElementById(evt);
        if (!container) return;
        container.style.pointerEvents = "auto";
        if (container != null) {
            container.innerHTML = "";
        }
        container.appendChild(this.component.$el);
        this.eleTemp.remove();
    }

    /**
     * 根据原点获取偏移，晶石中默认起算原点为左上角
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
                offsetY = this.component.$el.clientHeight / 2;
                break;
            case "top":
                offsetY += 0;
                break;
            case "bottom":
                offsetY = this.component.$el.clientHeight;
                break;
            default:
        }

        const defaultOffsetY =
            this.config?.infoWindowStyle?.style?.footerLineStyle?.display === "none" ? 0 : parseFloat(this.config?.infoWindowStyle?.style?.footerLineStyle?.["--footer-line-height"]) || 0;
        offsetY -= defaultOffsetY;

        offsetY -= 20; // 修复webGL自带的一点偏移

        return { offsetX, offsetY };
    }

    createInnerHtml(): void {
        const id = this.infoMapData.id;
        const domID = id + "_infoWindow";
        if (!document.getElementById(`${domID}`)) {
            //先挂载到dom中获取到实际宽高
            this.eleTemp = document.createElement("div");
            this.eleTemp.style.cssText = "position:fixed;z-index:999 !important; point-event:all !important";
            this.eleTemp.id = domID;
            this.eleTemp.className = "tg-info-window";
            this.eleTemp.appendChild(this.component.$el);
            document.body.appendChild(this.eleTemp);
            const { offsetX, offsetY } = this.getOffset();
            let jsonData = {
                id: String(id),
                url: "",
                divId: domID,
                size: [this.eleTemp.clientWidth, this.eleTemp.clientHeight],
                offset: [offsetX, offsetY],
                isShowClose: false,
                overlayType: "landmarkLayer"
            };
            let modelType = this.infoMapData.modelType ?? "layer";
            this.emap.uniCall(this.getAddTipType(modelType), jsonData, (result: any) => {
                console.log(result);
                // this.creatHtmlCb(domID);
            });
        }
    }

    getAddTipType(type: keyof typeof AddTipFunType) {
        return AddTipFunType[type];
    }

    getRemoveTipType(type: keyof typeof AddTipFunType) {
        return RemoveTipFunType[type];
    }

    clear() {
        let jsonData = {
            id: String(this.infoMapData.id),
            overlayType: "landmarkLayer"
        };

        let modelType = this.infoMapData.modelType ?? "layer";
        this.emap.uniCall(this.getRemoveTipType(modelType), jsonData, (result: any) => {
            console.log(result);
        });
        this.infoMapData = {};
        this.fnMap.clear();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (data: any, infoWindowData: any) => {
                    if (data) {
                        if (this.infoMapData) {
                            this.clear();
                        }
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

export default InfoWindowTG;
