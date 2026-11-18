import MapLayerBase from "@/common/mixins/mapLayerBase";
import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isArray, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";

import data from "./config/data.json";
import interaction from "./config/interaction.json";
import settings from "./config/settings.json";
import { getConfigs } from "./utils/get-config";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
};

@WithRender
@Component(componentOpts)
class TilesetXZ3d extends Mixins(MapLayerBase) {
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
    layerHandles: any[] = [];
    focusLayerName: string = "";
    focusLayerIds: string[] = [];
    focusInteraction = false;
    focusLayerHandle: any = null;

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
        this.modelDataCache = [];
        this.layerNames = [];
        const dataCache = cloneDeep(this.cardData);
        dataCache.forEach(async (item: any) => {
            if (!item.layerName || !item.dataSettings?.data.url) {
                console.warn("缺少name和url");
                return;
            }
            const itemNew = { ...item, visible: true };
            this.layerNames.push(item.layerName);
            this.setRequestVisible(itemNew);
            if (itemNew.visible && this.isShow) this.add3dTitle(itemNew);
            this.modelDataCache.push(itemNew);
        });
        setTimeout(() => {
            if (this.common?.zoom && this.layerHandles.length > 0) {
                this.layerHandles[0]?.zoom();
            }
        }, 500);
        this.requestNames.length = 0;
        this.initLayer = true;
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

    async add3dTitle(item: any) {
        item.visible = true;
        if (item.hasAddToMap) {
            this.emap?.showLayer(item.layerName);
        } else {
            item.hasAddToMap = true;
            if (this.common.focusStyle) item.styleSettings.focusStyle = this.common.focusStyle;
            this.emap.tileset(item).then((layer: any) => {
                if (this.common?.clickEnable) {
                    layer?.bindEvent("LEFT_CLICK", this.clickCallBack);
                }
                if (this.focusInteraction && this.focusLayerName === item.layerName) {
                    layer.focus({ id: this.focusLayerIds });
                    this.focusLayerHandle = layer;
                }

                this.layerHandles.push(layer);
            });
        }
    }

    hide3dTitle(item: any) {
        if (item.hasAddToMap && item.visible) {
            this.emap?.hideLayer(item.name);
        }
        item.visible = false;
    }

    clearFocus() {
        this.focusLayerHandle?.blur();
        this.focusLayerIds = [];
        this.focusLayerName = "";
        this.focusInteraction = false;
    }

    clear() {
        this.clearFocus();
        if (!this.layerHandles.length) return;
        this.layerHandles.forEach(layerHandle => {
            layerHandle?.unBindEvent("LEFT_CLICK");
            layerHandle?.destroy();
        });
        this.layerHandles = [];
    }

    clickCallBack(clickInfo: any) {
        const { layerName, geoPos, properties } = clickInfo;
        if (!this.layerNames.includes(layerName)) {
            return;
        }
        const info = {
            x: geoPos.longitude,
            y: geoPos.latitude,
            ...properties
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
    }

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        // 该图层设定不能重新加载数据
        if (this.initLayer) {
            // 图层已经加载
            this.layerHandles.forEach(async layerHandle => {
                await layerHandle?.show();
                if (this.focusInteraction && this.focusLayerName === layerHandle._name) {
                    layerHandle.focus({ id: this.focusLayerIds });
                }
            });
            if (this.common?.zoom && this.layerHandles.length > 0) {
                this.layerHandles[0]?.zoom();
            }
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }

    async hideActiveLayer() {
        this.clearFocus();
        await this.emap?.blur();
        this.layerHandles.forEach(layerHandle => {
            layerHandle?.hide();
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

    // 元素聚焦
    layerFocus() {
        this.focusInteraction = true;
        let { id, layerName, ids } = this.paramInteraction;
        if (!ids) ids = [id];
        this.focusLayerName = layerName;
        this.focusLayerIds = ids;
        if (!this.isShow) {
            this.layerShow();
        }
        this.emap?.focus({ layerName, id: ids, zoom: true });
    }
    layerReset() {
        this.paramInteraction = {};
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
                this.add3dTitle(item);
                return;
            }
            if (!append) {
                this.hide3dTitle(item);
            }
        });
        setTimeout(() => {
            if (this.common?.zoom && this.layerHandles.length > 0) {
                this.layerHandles[0]?.zoom();
            }
        }, 500);
    }

    layerShow() {
        this.layerControl(true);
    }

    layerHide() {
        this.layerControl(false);
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    // 兼容旧版图层交互
    layerInteraction(active: any) {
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
                    } else this.layerInteraction(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInteractionBus(info, other, item);
                },
                this
            );
        });
    }

    onInteractionBus(idata: any, other: any, item: any) {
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

TilesetXZ3d.staticData = data;
TilesetXZ3d.staticConfig = settings;
TilesetXZ3d.staticInteraction = interaction;
TilesetXZ3d.getConfigs = getConfigs;

export default TilesetXZ3d;
