import { Vue, Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { filter, forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara, getPicUrl } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class SearchAround extends Mixins(MapLayerBase) {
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
    component: any = "";
    eleTemp: any = "";
    domId: string = "";
    dom: any = null;
    isInteractionEvent: boolean = false;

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

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        this.showRadar();
    }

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

    // 显示雷达
    showRadar(zoom = false) {
        this.emap.removeLayer("map-radar");
        const params = {
            ...this.radarParams,
            ...this.paramInteraction
        };
        let { x, y, radarRadius, radarBGImg, speed, renderInCircle } = params;
        if (!radarRadius) {
            console.log("缺少必要属性:radarRadius");
            return;
        }
        if (!(x || y)) {
            console.log("缺少必要属性:经度或纬度");
            return;
        }
        x = Number(x);
        y = Number(y);
        if (zoom) {
            this.centerAndZoom(x, y);
        }
        radarBGImg = getPicUrl(radarBGImg);
        // 绘制雷达接口以后，执行相应的交互
        this.emap?.addRadar({
            x,
            y,
            radius: Number(radarRadius),
            symbolUrl: radarBGImg,
            speed: Number(speed),
            option: {
                renderInCircle
            }
        });
        this.init = true;
        if (!this.isInteractionEvent) {
            const info = { x, y, radarRadius };
            let popupList = this.getPopupList(info);
            forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
            let infoWindowList = this.getInfoWindowList(info);
            forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
            let componentList = this.getComponentList(info);
            forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
            let layerList = this.getLayerActionList(info);
            forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        } else {
            this.isInteractionEvent = false;
        }
    }

    clear() {
        this.emap.removeLayer("map-radar");
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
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
        this.onMapSearchAround();
    }

    hideActiveLayer() {
        this.offMapSearchAround();
        this.clear();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerShow() {
        this.layerControl(true);
    }
    layerHide() {
        this.layerControl(false);
    }

    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
    }

    layerFocus() {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        const { x, y } = this.paramInteraction;
        this.emap.centerAndZoom(x, y, center2d[2]);
    }
    //图层请求数据
    layerRequest() {
        const awaken = this.options.awaken;
        if (!this.isShow && awaken !== "open") {
            // 此时雷达并没有展示，则不会进行后续逻辑
            console.log("地图上并没有扫描雷达");
            return;
        }
        if (!this.isShow) {
            this.onMapSearchAround();
            this.isShow = true;
        }
        this.showRadar(true);
    }

    centerAndZoom(x: number, y: number) {
        this.emap.centerAndZoom(x, y);
    }

    createMenuComponent(evt: any) {
        const btnStyleOpt = this.options?.btnStyle || {};
        const btnStyle: { [key: string]: string } = {
            btnText: btnStyleOpt?.btnText || "搜周边",
            fillColor: btnStyleOpt?.fillColor || "#FFFFFFFF",
            fontWeight: btnStyleOpt?.fontWeight,
            fontSize: btnStyleOpt?.fontSize || "20"
        };
        let ComponentInfo: any = Vue.component("SearchAroundMenu");
        let component: any = Vue.extend(ComponentInfo);
        this.component = new component({
            propsData: {
                btnStyle
            }
        });
        this.component.$mount();
        this.showMenuWindow(evt);
    }

    showMenuWindow(evt: any) {
        this.eleTemp = document.createElement("div");
        this.eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;white-space:nowrap";
        this.eleTemp.appendChild(this.component.$el);
        document.body.appendChild(this.eleTemp);

        const infoContent = document.createElement("div");
        this.domId = "infowindow2d_SearchAroundMenu";
        infoContent.setAttribute("id", this.domId);
        infoContent.style.width = `${this.component.$el.clientWidth}px`;
        infoContent.style.height = `${this.component.$el.clientHeight}px`;

        let offsetX: number = 0,
            offsetY: number = 0;
        offsetX += this.component.$el.clientWidth / 2;
        offsetY -= this.component.$el.clientHeight / 2;

        const param = {
            id: this.id,
            x: evt.args[0]?.mapPoint?.x,
            y: evt.args[0]?.mapPoint?.y,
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

    getDomWait() {
        const self = this;
        this.$timer.setInterval(
            this,
            this.id,
            async () => {
                self.dom = document.getElementById(self.domId);
                if (self.dom) {
                    self.$timer.clearInterval(self, self.id);
                    self.dom.appendChild(self.component.$el);
                    self.eleTemp.remove();
                }
            },
            50
        );
    }

    onMapSearchAroundMenu(evt: any) {
        this.rightClickXY.lon = evt.args[0]?.mapPoint?.x;
        this.rightClickXY.lat = evt.args[0]?.mapPoint?.y;
        this.createMenuComponent(evt);
    }

    onMapSearchAroundClick(evt: any) {
        if (!this.options.enableLeftClick) return;
        const mapPoint = evt?.args?.[0]?.mapPoint;
        const x = mapPoint?.x;
        const y = mapPoint?.y;
        if (x === undefined || x === null || y === undefined || y === null) return;
        this.isInteractionEvent = false;
        this.paramInteraction = merge({}, this.paramInteraction, { x, y });
        this.emap.hideInfoWindowEx(this.id);
        this.showRadar();
    }

    onMenuClick() {
        this.isInteractionEvent = false;
        this.paramInteraction = merge({}, this.paramInteraction, { x: this.rightClickXY.lon, y: this.rightClickXY.lat });
        this.showRadar();
        this.emap.hideInfoWindowEx(this.id);
    }

    onMapSearchAround() {
        this.$bus.$on("SearchAroundMenu", this.onMapSearchAroundMenu, this);
        this.$bus.$on("SearchAroundClick", this.onMapSearchAroundClick, this);
        this.$bus.$on("menuClick", this.onMenuClick, this);
    }

    offMapSearchAround() {
        this.emap.hideInfoWindowEx(this.id);
        this.$bus.$off("SearchAroundMenu", this.onMapSearchAroundMenu, this);
        this.$bus.$off("SearchAroundClick", this.onMapSearchAroundClick, this);
        this.$bus.$off("menuClick", this.onMenuClick, this);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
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
                    this.isInteractionEvent = true;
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

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

SearchAround.staticData = data;
SearchAround.staticConfig = settings;
SearchAround.staticInteraction = interaction;
SearchAround.getConfigs = getConfigs;

export default SearchAround;
