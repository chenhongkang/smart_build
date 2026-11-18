import MapLayerBase from "@/common/mixins/mapLayerBase";
import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, isEmpty, isNil, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";

import data from "./config/data.json";
import interaction from "./config/interaction.json";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import { InteractWithLayerOptions } from "../../layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
class WebGL3DTitle extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    modelDataCache: any[] = [];
    initLayer = false;
    requestNames: string[] = [];
    layerNames: string[] = [];

    get layerName() {
        return `wukong-${this.id}`;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.isViewMode) {
            return;
        }
        if (this.initLayer && this.isViewMode) {
            return;
        }
        this.showModel3D();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    showModel3D() {
        // 该图层，这个函数只会调用一次
        this.clear();
        this.modelDataCache = [];
        this.layerNames = [];
        let zoom = true;
        const dataCache = cloneDeep(this.cardData);
        dataCache.forEach((item: any) => {
            if (!item.name || !item.url) {
                console.warn("缺少name和url");
                return;
            }
            const itemNew = { ...item };
            this.layerNames.push(item.name);
            this.setRequestVisible(itemNew);
            if (itemNew.visible && this.isShow) {
                this.add3dTitle(itemNew, zoom);
                zoom = false;
            }
            this.modelDataCache.push(itemNew);
        });
        this.requestNames.length = 0;
        this.initLayer = true;
        this.addModelClickEvent();
    }

    setRequestVisible(item: any) {
        if (this.requestNames.length === 0) {
            return;
        }
        if (this.requestNames.includes(item.name)) {
            item.visible = true;
        } else {
            item.visible = false;
        }
    }

    add3dTitle(item: any, zoom = false) {
        item.visible = true;
        let timeout = 0;
        if (item.hasAddToMap) {
            this.emap.showLayer(item.name);
        } else {
            item.hasAddToMap = true;
            this.emap.addCIMModel(item);
            timeout = 1000;
        }
        if (!zoom) {
            return;
        }
        const zoomSeting = this.common?.zoom;
        if (zoomSeting) {
            setTimeout(() => {
                this.emap.flyToLayer({ type: "model", name: item.name, url: item.url });
            }, timeout);
        }
    }

    hide3dTitle(item: any) {
        if (item.hasAddToMap && item.visible) {
            this.emap.hideLayer(item.name);
        }
        item.visible = false;
    }

    clear() {
        if (this.modelDataCache.length === 0) {
            return;
        }
        this.modelDataCache.forEach(item => {
            if (item.hasAddToMap) {
                this.emap.clearLayer(item.name);
            }
        });
    }

    clickCallBack(clickInfo: any) {
        const { coordinates, layer, properties } = clickInfo;
        if (!this.layerNames.includes(layer.name)) {
            return;
        }
        const info = {
            ...coordinates,
            ...properties
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
    }

    addModelClickEvent() {
        const { clickEnable, infowindowType, clickColor } = this.common || {};
        if (!clickEnable) {
            return;
        }
        const options: any = {
            clickCallback: this.clickCallBack,
            showPanel: infowindowType === "default",
            clickColor: clickColor
        };
        if (infowindowType !== "default") {
            options.clickCallback = this.clickCallBack;
        }
        this.emap.addModelClickEvent(options);
    }

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        // 该图层设定不能重新加载数据
        if (this.initLayer) {
            //图层已经加载
            let zoom = true;
            this.modelDataCache.forEach((item: any) => {
                if (item.visible) {
                    this.add3dTitle(item, zoom);
                    zoom = false;
                }
            });
            this.addModelClickEvent();
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }

    hideActiveLayer() {
        this.modelDataCache.forEach((item: any) => {
            if (item.visible) {
                this.emap.hideLayer(item.name);
            }
        });
        this.clearInfoWindow();
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerShowHide(pdata: { append: boolean; name?: string }) {
        this.isShow = !this.isShow;
        if (this.isShow && pdata) {
            this.layerRequest(pdata);
            return;
        }
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // 图层请求数据
    layerRequest(pdata: { append: boolean; name?: string }) {
        const { name, append } = pdata;
        if (!name) {
            console.warn("缺少必要参数name");
            return;
        }
        this.isShow = true;
        const names = name.split(",");
        if (this.modelDataCache.length === 0) {
            this.requestNames = names;
            this.getData(this.data, this.paramInteraction);
            return;
        }
        this.modelDataCache.forEach(item => {
            if (names.includes(item.name)) {
                this.add3dTitle(item, true);
                return;
            }
            if (!append) {
                this.hide3dTitle(item);
            }
        });
        this.addModelClickEvent();
    }

    layerShow() {
        this.layerControl(true);
    }

    layerHide() {
        this.layerControl(false);
    }

    clearInfoWindow() {
        this.emap.removeModelClickEvent();
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    // 兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        // 交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") {
                        // 菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else this.layerInteration(active);
                },
                this
            );
        }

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

    onInterationBus(idata: any, other: any, item: any) {
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
        this.clearInfoWindow();
    }

    static staticData: any;
    static staticConfig: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

WebGL3DTitle.staticData = data;
WebGL3DTitle.staticConfig = settings;
WebGL3DTitle.staticInteraction = interaction;
WebGL3DTitle.getConfigs = getConfigs;

export default WebGL3DTitle;
