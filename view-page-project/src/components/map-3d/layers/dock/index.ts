import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class DockLayer3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap!: any;

    paramInteraction: any = {};
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦

    get basicOptions() {
        return this.config && getConfigs(this.config)?.basicOptions;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    /**
     * 是否启用新效果
     */
    get useImageryEffectType() {
        return this.config && getConfigs(this.config)?.useImageryEffectType;
    }
    /**
     * 新效果配置项
     */
    get imageryEffectOptions() {
        return this.config && getConfigs(this.config)?.options;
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
        this.addDock();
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
    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clickCallback(evt: any) {
        const { position, properties, postion, clear } = evt || {};
        if (clear) {
            this.clearOther();
            return;
        }
        const info: any = {
            x: position?.longitude || postion?.longitude,
            y: position?.latitude || postion?.latitude,
            ...properties
        };
        const infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));

        // 与下游组件交互
        const componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));

        const popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));

        const layerList = this.getLayerActionList(info);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    modifyOptions(data: never[]) {
        const options = cloneDeep(this.basicOptions);
        if (!options) return undefined;
        options.layerName = this.layerName;
        options.dataSettings.data = data;
        ((options.advSettings.clickCallBack as unknown) as Function) = this.clickCallback;

        // 如果在初始化之前，通过聚焦触发，则需要添加以下额外逻辑确保初始化以后正常进行后续聚焦
        if (this.needInteration) {
            ((options.advSettings.loadCallBack as unknown) as Function) = this.loadCallBack();
        }
        return options;
    }
    // 针对新的效果进行的数据处理函数
    modifyOptionsForimageryType(data: { [k: string]: any }[]) {
        const options = cloneDeep(this.imageryEffectOptions);
        if (!options) return undefined;
        const { lonKey, latKey, rangeKey, emerKey } = options.dataSettings;
        data.forEach(ele => {
            ele.lon = ele[lonKey];
            ele.lat = ele[latKey];
            ele.innerRadius = ele[rangeKey];
            ele.outerRadius = ele[emerKey];
        });
        const formattedData = [];
        for (const ele of data) {
            ele.x = ele[lonKey];
            ele.y = ele[latKey];
            ele.innerRadius = ele[rangeKey];
            ele.outerRadius = ele[emerKey];
            if (!ele.lon || !ele.lat || !ele.innerRadius || !ele.outerRadius) {
                continue;
            }
            formattedData.push(ele);
        }
        options.dataSettings.data = <never>formattedData;
        return options;
    }

    loadCallBack() {
        return () => {
            this.needInteration = false;
            this.layerActive(this.paramInteraction);
        };
    }

    addDock() {
        if (!this.id) return;
        this.clear();
        const data = cloneDeep(this.cardData);
        let options;
        if (this.useImageryEffectType) {
            options = this.modifyOptionsForimageryType(data);
            options && this.emap?.globeImageryFocus(options);
        } else {
            options = this.modifyOptions(data);
            options && this.emap.addDock(options);
        }

        this.init = true;
    }

    clear() {
        this.imageryFocusEffectSwitch(false);
        this.emap.clearLayer(this.layerName);
        this.clearOther();
    }

    imageryFocusEffectSwitch(enabled: boolean) {
        this.emap?.globeImageryFocus({
            optType: "switch",
            enabled: !!enabled
        });
    }

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                if (this.useImageryEffectType) {
                    this.imageryFocusEffectSwitch(true);
                } else {
                    this.emap.showLayer(this.layerName);
                }
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        if (this.needReload()) {
            this.clear();
        } else {
            this.imageryFocusEffectSwitch(false);
            this.emap.hideLayer(this.layerName);
        }
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.showActiveLayer();
        } else {
            this.hideActiveLayer();
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clear();
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    layerRequest() {
        this.layerShow();
    }

    layerActive(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            this.showActiveLayer();
        }
        active = active ? active : this.paramInteraction;
        const { id, loadingColorString, timeFactor, isLoading, text, maximumScale, percentage, type, circleColorString, zoom, multiplier, modelAnimateEnabled } = active;
        if (!id) {
            console.log("缺少id,无法聚焦");
            return;
        }
        const layerName = this.layerName;
        switch (type) {
            case "active":
                this.emap.activeLayer(layerName, {
                    type,
                    id,
                    circleColorString: circleColorString ?? "rgb(180, 0, 0)",
                    zoom: zoom ?? true
                });
                break;
            case "blur":
                this.emap.activeLayer(layerName, {
                    type,
                    id
                });
                break;
            case "restore":
            case "batchUpdate":
                this.emap.activeLayer(layerName, {
                    type: "batchUpdate",
                    batchData: [
                        {
                            id,
                            type: type === "batchUpdate" ? "update" : "restore",
                            style: {
                                loadingColorString: loadingColorString ?? "rgba(254, 254, 15, 0.8)",
                                timeFactor: timeFactor ?? 1.4,
                                isLoading: isLoading ?? 1,
                                text: text ?? "自检中",
                                maximumScale: maximumScale ?? 500,
                                percentage: percentage ?? 0.5,
                                multiplier: multiplier ?? 1,
                                modelAnimateEnabled: modelAnimateEnabled ?? true
                            }
                        }
                    ]
                });
                if (zoom) {
                    this.emap.activeLayer(layerName, {
                        type: "zoom",
                        id,
                        style: {
                            isLoading: 1,
                            text: text ?? "关闭中"
                        }
                    });
                }
                break;
            default:
                break;
        }
    }
    /**
     * 元素聚焦
     * 被动聚焦某一个或者多个机场，接口本身是支持多个元素同时聚焦
     * 不过目前考虑到其它所有图层都适配的是单个，因此次数也按照单个要素聚焦来
     */
    layerFocus(active: any) {
        /**
         * 新效果不支持聚焦，因此提前判断，如果是新效果则直接return
         */
        if (this.useImageryEffectType) {
            console.info("新区域效果不支持聚焦");
            return;
        }
        // 图层未显示时，强制显示图层后再进行元素聚焦
        if (!this.isShow && this.paramInteraction?.id) {
            this.needInteration = true;
            this.init = false; // 防止采用交互layerHide但是菜单是hideLayer的情况。
            this.layerShow();
            return;
        }
        // this.layerInteration(active);
        this.layerActive(active);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, opt: InteractWithLayerOptions) => {
                    this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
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

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

DockLayer3D.staticData = data;
DockLayer3D.staticConfig = settings;
DockLayer3D.staticInteraction = interaction;
DockLayer3D.getConfigs = getConfigs;

export default DockLayer3D;
