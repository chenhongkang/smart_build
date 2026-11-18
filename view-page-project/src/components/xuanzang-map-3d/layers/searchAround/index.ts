import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, mergeWith, isNil, cloneDeep } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
declare const QueryTask: any;

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class SearchAroundXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    rightClickXY: any = {
        x: undefined,
        y: undefined,
        lon: undefined,
        lat: undefined
    };
    btnDom: any = undefined;
    isInteractionEvent: boolean = false;
    eventHandle: any = undefined;
    domecircleHandle: any = undefined;
    circleDockHandle: any = undefined;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get mapDom() {
        return document.getElementById("map-3d") as HTMLElement;
    }

    get domecircleName() {
        return `wk-dome-circle-Layer-${this.id}`;
    }

    get circleDockName() {
        return `wk-circle-dock-Layer-${this.id}`;
    }

    get options() {
        return getConfigs(this.config);
    }
    get others() {
        return getConfigs(this.config).others;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {}

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clear() {
        this.removeClickFn();
        this.btnDom?.remove?.();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    showActiveLayer() {
        this.isShow = true;
        this.addClickFn();
    }
    hideActiveLayer() {
        this.isShow = false;
        // 如果通过交互触发，则不取消右键点击
        if (this.isInteractionEvent) {
            this.isInteractionEvent = false;
            this.domecircleHandle?.destroy?.();
            this.circleDockHandle?.destroy?.();
            this.hideBtn();
        } else {
            this.removeClickFn();
        }
        this.clearOther();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerInteration(active: any) {}

    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {}
    //图层请求数据
    async layerRequest() {
        if (!(this.isShow || this.others?.awaken === "open")) return;
        let { radarRadius, zoom, x, y, lon, lat } = this.paramInteraction;
        // 传入的参数优先级更高
        const params = cloneDeep(this.options);
        const domeOptions = params.domeOptions;
        const circleOptions = params.circleOptions;
        domeOptions.layerName = this.domecircleName;
        circleOptions.layerName = this.circleDockName;
        if (!isNil(radarRadius)) {
            domeOptions.dataSettings.data[0].radius = radarRadius;
            circleOptions.dataSettings.data[0].radius = radarRadius;
        }
        let pointX = x || lon || this.rightClickXY.lon;
        let pointY = y || lat || this.rightClickXY.lat;
        if (!(pointX && pointY)) {
            console.log("坐标数据缺失！");
            return;
        }
        if (typeof pointX === "string") {
            pointX = Number(pointX);
        }
        if (typeof pointY === "string") {
            pointY = Number(pointY);
        }
        domeOptions.dataSettings.data[0].center = [pointX, pointY];
        circleOptions.dataSettings.data[0].center = [pointX, pointY];
        this.isShow = true;
        this.domecircleHandle = await this.emap.dome(domeOptions);
        this.circleDockHandle = await this.emap.circle(circleOptions);

        /* &if (zoom) {
            this.circleDockHandle.zoom();
        } */
    }

    layerShow() {
        // 图层显示更改为和数据请求一致
        this.showActiveLayer();
    }
    layerHide() {
        if (!(this.isShow || this.others?.awaken === "open")) {
            this.isInteractionEvent = false;
            return;
        }
        this.hideActiveLayer();
    }

    //图层恢复初始状态
    layerReset() {}

    // 隐藏按钮
    hideBtn() {
        this?.btnDom?.style?.setProperty?.("display", "none");
    }
    // 显示雷达
    async showRadar() {
        this.hideBtn(); // 展示雷达时隐藏按钮
        this.isShow = true;
        const params = this.options;
        const domeOptions = params.domeOptions;
        const circleOptions = params.circleOptions;
        domeOptions.layerName = this.domecircleName;
        circleOptions.layerName = this.circleDockName;
        const lon = this.rightClickXY.lon;
        const lat = this.rightClickXY.lat;
        // 绘制雷达
        domeOptions.dataSettings.data[0].center = [lon, lat, 0];
        circleOptions.dataSettings.data[0].center = [lon, lat];

        this.domecircleHandle = await this.emap.dome(domeOptions);
        this.circleDockHandle = await this.emap.circle(circleOptions);

        // 后面引擎适配zoom
        /* if (this.others.zoom) {
            this.domecircleHandle.zoom();
            this.circleDockHandle.zoom();
        } */
        // 绘制雷达接口以后，执行相应的交互
        let featureInfo = {
            x: lon,
            y: lat,
            radarRadius: params.radarRadius
        };
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
    }
    // 更新按钮
    btnPosUpdate(data: any) {
        let { geoPos, screenPos } = data;
        const { longitude, latitude } = geoPos;
        const { x, y } = screenPos;

        this.rightClickXY.lon = longitude;
        this.rightClickXY.lat = latitude;

        this.rightClickXY.x = x;
        this.rightClickXY.y = y;

        this.btnDom.style.setProperty("display", "flex");
        this.btnDom.style.setProperty("left", `${x}px`);
        this.btnDom.style.setProperty("top", `${y}px`);
    }
    leftClick() {
        if (this.isShow) {
            this.hideBtn();
        }
    }
    async addClickFn() {
        this.eventHandle = await this.emap.globeEvent({});
        this.eventHandle.bindEvent("RIGHT_CLICK", this.btnPosUpdate);
        this.mapDom?.addEventListener("click", this.leftClick);
    }
    removeClickFn() {
        this.eventHandle?.unBindEvent?.("RIGHT_CLICK");
        this.mapDom?.removeEventListener("click", this.leftClick);
        this.domecircleHandle?.destroy?.();
        this.circleDockHandle?.destroy?.();

        this.hideBtn();
    }

    // layerShowHide() {
    //     this.layerControl(!this.isShow);
    // }

    // 添加按钮dom元素
    addBtnDom() {
        const imgDom = document.createElement("em");
        const imgStyle = `
            width: 26px;
            height: 26px;
            font-size: 20px;
        `;
        imgDom.setAttribute("style", imgStyle);
        imgDom.setAttribute("class", "iconfont icon-souzhoubianicon");

        const textDom = document.createElement("div");
        textDom.innerText = "搜周边";
        const textStyle = `
            font-family: PingFangSC-Medium;
            font-weight: 500;
            font-size: 18px;
            color: #FFFFFF;
            letter-spacing: 0;
            text-shadow: 0 1px 4px rgba(0,0,0,0.66);
        `;
        textDom.setAttribute("style", textStyle);

        this.btnDom = document.createElement("div");
        this.btnDom.appendChild(imgDom);
        this.btnDom.appendChild(textDom);
        this.btnDom.addEventListener("click", this.showRadar);
        const btnStyle = `
            display: none;
            position: absolute;
            border-radius: 6px;
            width: 98px;
            height: 36px;
            background-image: linear-gradient(180deg, #02B9DA 0%, #0A47B5 100%);
            box-shadow: 0 1px 4px 2px rgba(0,0,0,0.50);
            border: 4px solod rgba(255,153,110, 0);
            left: 0px;
            top: 0px;
            cursor: pointer;
            flex-direction: row;
            align-items: center;
            justify-content: center;
        `;
        this.btnDom.setAttribute("style", btnStyle);
        this.btnDom.setAttribute("id", "searchAroundBtn");

        this.mapDom.appendChild(this.btnDom);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    // 去除条件
                    this.paramInteraction = {};
                    this.isInteractionEvent = false;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    // 去除条件
                    this.paramInteraction = {};
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    this.isInteractionEvent = true;
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    created() {
        this.onEventBus();
    }

    mounted() {
        this.addBtnDom();
    }

    beforeDestroy() {
        document.getElementById("searchAroundBtn")?.remove();
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

SearchAroundXZ3d.staticData = data;
SearchAroundXZ3d.staticConfig = settings;
SearchAroundXZ3d.staticInteraction = interaction;
SearchAroundXZ3d.getConfigs = getConfigs;

export default SearchAroundXZ3d;
