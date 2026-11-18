import { Component, Prop, Vue, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith, isArray } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class SearchAround extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap: any;
    @Prop() sort!: any;

    loadData: any = []; //加载的点位数据
    infoWindowIds: any[] = [];
    component: any = "";
    infoWindowEnable = false;
    eventsXy = {
        x: 0,
        y: 0
    };

    get layerName() {
        return `wukong-amap-${this.id}`;
    }

    get layerConfig() {
        return this.config && getConfigs(this.config);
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

    bindMapEvent() {
        this.emap.bindMapEvent("rightclick", this.layerName, (info: any) => {
            const { lng, lat } = info.lnglat;
            this.eventsXy.x = lng;
            this.eventsXy.y = lat;
            this.showInfoWindow(lng, lat);
        });

        this.emap.bindMapEvent("click", this.layerName, () => {
            this.clearInfoWindow();
        });
    }

    removeMapEvent() {
        this.emap.offMapEvent("rightclick", this.layerName);
        this.emap.offMapEvent("click", this.layerName);
    }

    onMenuClick() {
        const { x, y } = this.eventsXy;
        this.showRadar({ x, y });
    }

    showRadar(p: { x: number; y: number }) {
        this.init = true;
        const { x, y } = p;
        const radius = this.paramInteraction.radius;
        const params: any = {
            layerName: this.layerName,
            x,
            y,
            ...this.layerConfig.commonSettings
        };
        if (radius) {
            params.radius = Number(radius);
        }

        this.clearInfoWindow();
        this.emap.addRadarLayer(params);
        this.interactionEvent({ x, y, radarRadius: params.radius });
    }

    // 绘制雷达同时传出参数
    interactionEvent(info: any) {
        let popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let layerList = this.getLayerActionList(info);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    removeLayer() {
        this.emap.removeLayer(this.layerName);
    }

    paramInteraction: any = {};
    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.bindMapEvent();
    }

    hideActiveLayer() {
        this.removeMapEvent();
        this.removeLayer();
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    //图层请求数据
    layerRequest() {
        if (!this.isShow) {
            this.showActiveLayer();
            this.isShow = true;
        }
        const { x, y } = this.paramInteraction;
        if (!x || !y) {
            return;
        }
        this.showRadar({ x, y });
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.showActiveLayer();
    }

    layerHide() {
        this.isShow = false;
        this.hideActiveLayer();
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    createComponent() {
        let ComponentInfo: any = Vue.component("SearchAroundMenuAmap");
        let component: any = Vue.extend(ComponentInfo);
        this.component = new component({
            propsData: {
                btnStyle: this.layerConfig.btnSetting
            }
        });
        this.component.$mount();
    }

    showInfoWindow(x: number, y: number) {
        const anchor = "top-center";
        const param = {
            position: { x, y },
            content: this.component.$el,
            offset: {
                x: 0,
                y: 0,
                anchor
            }
        };
        this.emap.showInfoWindow(param);
        this.infoWindowEnable = true;
    }

    clearInfoWindow() {
        if (!this.infoWindowEnable) {
            return;
        }
        this.emap.closeInfoWindow();
        this.infoWindowEnable = false;
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInterationBus(info, other, item);
                },
                this
            );
        });
    }

    onInterationBus(info: any, other: any, item: any) {
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
        }
    }

    created() {
        this.onEventBus();
        this.createComponent();
        this.$bus.$on("aMapMenuClick", this.onMenuClick, this);
    }

    beforeDestroy() {
        this.hideActiveLayer();
        this.$bus.$off("aMapMenuClick", this.onMenuClick, this);
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

// SearchAround.staticData = data;
SearchAround.staticConfig = settings;
SearchAround.getConfigs = getConfigs;
SearchAround.staticInteraction = interaction;

export default SearchAround;
