import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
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
class SearchAroundUnity extends Mixins(MapLayerBase) {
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

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get radarParams() {
        return this.options?.developer?.code?.radarParams;
    }

    get mapDom() {
        return document.getElementById("map-unity") as HTMLElement;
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
        this.emap.clearLayer(this.layerName);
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

    flyLayer(id: string, para?: any) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        this.emap.flyToLayerElement(this.layerName, id, para);
    }

    paramInteraction: any = {};

    showActiveLayer() {
        // 该图层显隐控制逻辑与一般图层不同，显隐控制的是是否可以右键点击
        this.isShow = true;
        this.addRightClickFn();
    }
    hideActiveLayer() {
        // 该图层显隐控制逻辑与一般图层不同，显隐控制的是是否可以右键点击
        this.isShow = false;
        this.removeRightClickFn();
        this.clearOther();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        // if (active.id && this.init) {
        //     //防止图层未加载的情况定位
        //     this.showActiveLayer();
        //     this.flyLayer(active.id);
        // }
        // //交互根据条件加载图层的情况
        // if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        this.layerInteration(active);
    }
    //图层请求数据
    layerRequest() {
        const awaken = this.options?.developer?.code?.awaken;
        if (!this.isShow && !awaken) {
            // 此时雷达并没有展示，则不会进行后续逻辑
            console.log("地图上并没有扫描雷达");
            return;
        }
        let { radarRadius, cylinderRadarHeight, backImageRotatePeriod, backImageIsRotate, cylinderRadarShow, backCircleRadius, x, y } = this.paramInteraction;
        if (!radarRadius) {
            console.log("缺少必要属性:radarRadius");
            return;
        }
        if (cylinderRadarHeight === undefined) {
            cylinderRadarHeight = radarRadius;
            this.paramInteraction.cylinderRadarHeight = radarRadius;
        }
        if (backCircleRadius === undefined) {
            backCircleRadius = radarRadius;
            this.paramInteraction.backCircleRadius = radarRadius;
        }
        if (!this.isShow) {
            this.showActiveLayer();
        }
        // 传了xy重新绘制
        if (x && y) {
            this.rightClickXY.lon = x;
            this.rightClickXY.lat = y;
            this.showRadar();
        } else {
            this.emap?.updateRadarStyle(this.layerName, {
                radarRadius,
                cylinderRadarHeight,
                backImageRotatePeriod,
                backImageIsRotate,
                cylinderRadarShow,
                backCircleRadius
            });
        }
    }

    layerShow() {
        this.showActiveLayer();
    }
    layerHide() {
        this.isShow = false;
        this.emap?.clearLayer(this.layerName);
    }

    //图层恢复初始状态
    layerReset() {}

    // 隐藏按钮
    hideBtn() {
        this?.btnDom?.style?.setProperty?.("display", "none");
    }
    // 显示雷达
    showRadar() {
        this.hideBtn(); // 展示雷达时隐藏按钮
        this.isShow = true;
        this.paramInteraction = merge({}, this.radarParams, this.paramInteraction);
        const { cylinderRadarHeight, radarRadius, backCircleRadius, cylinderRadarShow, backImageIsRotate, backImageRotatePeriod, zoom, backImage } = this.paramInteraction;
        const lon = this.rightClickXY.lon;
        const lat = this.rightClickXY.lat;
        // 绘制雷达
        const parms: any = {
            info: [
                {
                    center: [lon, lat],
                    backCircleRadius, //底盘半径
                    cylinderRadarShow, //是否展示立体圆锥扫描
                    backImageIsRotate,
                    backImageRotatePeriod,
                    cylinderRadarHeight,
                    radarRadius,
                    backImage
                    // radarHighColor: "rgba(0,0,0,0)",
                    // radarlowColor: "rgba(0,0,0,0)",
                }
            ],
            zoom,
            clear: true,
            options: {},
            layerName: this.layerName
        };
        this.emap?.circleRadarEffect(parms.info, parms.zoom, parms.clear, parms.options, parms.layerName);

        // 绘制雷达接口以后，执行相应的交互
        const featureInfo = {
            x: lon,
            y: lat,
            radarRadius: radarRadius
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
    btnUpdate(str: any) {
        let [lon, lat] = str.split(",");
        lon = Number(lon);
        lat = Number(lat);
        this.rightClickXY.lon = lon;
        this.rightClickXY.lat = lat;

        this.btnDom.style.setProperty("display", "flex");
        this.btnDom.style.setProperty("left", `${this.rightClickXY.x}px`);
        this.btnDom.style.setProperty("top", `${this.rightClickXY.y}px`);
    }
    mouseUpFn(e: MouseEvent) {
        // 对比移动距离,如果距离接近，且为右键，则认可为右键点击
        let { offsetX, offsetY, button } = e;
        if (button === 2) {
            this.rightClickXY.x = offsetX;
            this.rightClickXY.y = offsetY;
        }
        if (button === 0 && this.isShow) {
            this.hideBtn();
        }
    }
    addRightClickFn() {
        this.emap?.startIdentify(this.btnUpdate, 1);
        this.mapDom.addEventListener("mouseup", this.mouseUpFn);
    }
    removeRightClickFn() {
        this.emap?.stopIdentify();
        this.emap?.clearLayer(this.layerName);
        this.mapDom.removeEventListener("mouseup", this.mouseUpFn);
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
                    this.paramInteraction = {};
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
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

SearchAroundUnity.staticData = data;
SearchAroundUnity.staticConfig = settings;
SearchAroundUnity.staticInteraction = interaction;
SearchAroundUnity.getConfigs = getConfigs;

export default SearchAroundUnity;
