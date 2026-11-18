import { Component, Prop, Vue } from "vue-property-decorator";
import { compareLowerCase, getDynamicData, getStaticData } from "@/common/utils/function";
import { cloneDeep } from "lodash-es";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class InfoWindowUnity extends Vue {
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    infoMapData: any = {};
    responseData: Array<any> = [];

    component: any = null;
    eleTemp: any = null;
    fnMap: Map<string, Function> = new Map();

    isPartsInfowindow: boolean = false;
    partsInfowindowStyle: any = null;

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

    createEmbedded(id: string) {
        this.fnMap.get(id)?.();
    }

    async createEmbeddedHtml() {
        let ComponentInfo: any = Vue.component(this.config?.infoWindowStyle?.componentName);
        let component: any = Vue.extend(ComponentInfo);
        let data = ComponentInfo.registerInteraction(this.config?.infoWindowStyle?.fields, this.infoMapData, this);

        // 记录按钮点击执行函数
        if (Array.isArray(data)) {
            for (let item of data) {
                if (Object.prototype.hasOwnProperty.call(item, "fn") && Object.prototype.hasOwnProperty.call(item, "id")) {
                    this.fnMap.set(item.id, item.fn);
                }
            }
        }
        // 设置关闭按钮的函数
        this.fnMap.set("close", () => {
            this.emap.clearLayer(this.config.id);
            const closeCb = this.infoMapData.closeCb;
            if (typeof closeCb === "function") {
                closeCb();
            }
        });
        // 构造信息框
        this.component = new component({
            propsData: {
                info: cloneDeep(this.config?.infoWindowStyle?.style),
                data: ComponentInfo.parsingData(data, this.infoMapData),
                mapData: this.infoMapData,
                close: () => {}
            }
        });
        this.component.$mount();

        //先挂载到dom中获取到实际宽高
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const { offsetX, offsetY } = this.getOffset();

        //hth 特别注意，游戏引擎中id字段必传，且不能和接口的第四个参数id值相同。
        let windowInfo = [
            {
                x: this.infoMapData.x,
                y: this.infoMapData.y,
                z: this.infoMapData.z ?? 0,
                id: this.infoMapData.objectID ?? this.infoMapData.id ?? this.config.id + "_infoWindow",
                offsetLeft: offsetX,
                offsetTop: offsetY
            }
        ];

        this.emap?.createEmbeddedHtml(this.config.id, windowInfo, this.component.$el.outerHTML, true, true, this.createEmbedded, () => {
            this.eleTemp.remove();
        });
    }

    async dealInfoMap() {
        if (!this.isPartsInfowindow) {
            if (this.gisRender) {
                this.createEmbeddedHtml();
                return;
            }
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

    async createPartsComponent(callback: Function) {
        let ComponentInfo: any = Vue.component("InfoWindow4");
        let component: any = Vue.extend(ComponentInfo);
        let serverURL = this.emap?.gisConfig?.serverURL;
        const cb = (info: any) => {
            let data: any = {};
            info && (data[this.infoMapData?.subTypeName] = info[0][this.infoMapData?.phyLayerID]);
            this.setPartsUrl(data[this.infoMapData?.subTypeName], this.infoMapData, (attributes: any) => {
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
        };

        if (this.emap.getPhyLayerField) {
            this.emap.getPhyLayerField(this.infoMapData?.phyLayerID, cb);
        } else {
            if (!serverURL) return;
            let requestURL = `${serverURL}/home/gis/map/getphylayerfield.htm?phyLayerIds=${this.infoMapData.phyLayerID}`;
            let res: any = await this.service.get(requestURL);
            cb([res]);
        }
    }

    //设置部件图片字段为完整地址
    setPartsUrl(fieldData: any[], attrs: any, cb: Function) {
        if (!attrs?.mediaRootURL) {
            cb && cb(attrs);
            return;
        }
        for (let data of fieldData) {
            if (data.dataTypeID === 1) {
                let url = attrs[data.fieldName] || "";
                if (url.indexOf("http") != 0 || url.indexOf("https") != 0) {
                    url = url.replace(/\\/g, "/");
                    url = `${attrs?.mediaRootURL}/${attrs.mediaURL ?? ""}/${attrs[data.fieldName]}`;
                    url = url.replace(new RegExp("///", "gi"), "/");
                    attrs[data.fieldName] = url;
                }
            }
        }
        cb && cb(attrs);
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
                    this.emap.clearLayer(this.config.id);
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
        //信息框缩放
        const { heading, pitch, level } = this.infoMapData;
        if (this.config?.zoom) {
            let auto = true;
            if (typeof this.infoMapData.z === "number") {
                auto = false;
            }
            this.emap.centerAndZoom(this.infoMapData.x, this.infoMapData.y, level, heading, pitch, { auto, height: this.infoMapData.z });
        }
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

    createInnerHtml(): void {
        //先挂载到dom中获取到实际宽高
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const { offsetX, offsetY } = this.getOffset();

        //hth 特别注意，游戏引擎中id字段必传，且不能和接口的第四个参数id值相同。
        let windowInfo = [
            {
                x: this.infoMapData.x,
                y: this.infoMapData.y,
                z: this.infoMapData.z ?? 0,
                id: this.infoMapData.objectID ?? this.infoMapData.id ?? this.config.id + "_infoWindow",
                offsetLeft: offsetX,
                offsetTop: offsetY
            }
        ];
        this.emap.createInnerHtml(windowInfo, false, true, this.config.id, this.creatHtmlCb);
    }

    clear() {
        this.infoMapData = {};
        this.emap.clearLayer(this.config?.id);
        this.fnMap.clear();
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
        if (this.id === "parts-info-window-uu-id") this.onPartsEvents();
    }

    created() {
        this.onEventBus();
    }
}

export default InfoWindowUnity;
