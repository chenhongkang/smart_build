import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { compareLowerCase, getDynamicData, getInteraction, getmappingPara, getStaticData, getstringifyPara, hexToRgbA } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import interaction from "./config/interaction.json";
declare const QueryTask: any;

interface LineData {
    geometry: {
        coordinates: number[][] | number[][][];
        type: string;
    };
    [propName: string]: any;
}

interface LineClickData {
    position: {
        latitude: number;
        longitude: number;
    };
    properties: any;
}

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class LineUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;

    filter: string = "";
    foucusInteration: boolean = false;

    layerName?: string = undefined;
    clickEventName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";

    needLayers: Array<{ data: any; style: any; id: string; noReload: boolean }> = [];
    pointList: Array<any> | null = null;
    backendData: any = {};
    subLayerVisible: any = {}; // 记录每个子图层显隐状态
    subLayerData: any = {}; // 记录子图层数据

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    get filterString() {
        return this.config && getConfigs(this.config)?.filterString;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.advSettings;
    }

    // 子图层相关，获取配置项
    get normalStyle() {
        return (this.config && getConfigs(this.config)?.normalStyle) || {};
    }
    // 子图层相关，获取子图层名
    getSubLayerName(id: string) {
        return `${this.layerName}_sub_${id}`;
    }

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
        this.clickEventName = `showPolylineClick${this.layerName}`;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    @Watch("isShow")
    showChange() {
        if (this.isSubLayer) {
            return;
        }
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        this.layerStateChange(layerInfo);
    }

    @Watch("pointList", { deep: true })
    async onPointList(nv: any, ov: any) {
        if (!this.createMode && !ov && nv) {
            let isReload = false;
            for (let subLayer of this.needLayers) {
                isReload = !subLayer.noReload;
                // this.renderLine(subLayer.style, subLayer.id, subLayer.noReload); // noReload的具体用法还需要明确
                this.renderLine(subLayer.style, subLayer.id);
            }
            if (isReload) this.pointList = null;
        }
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.isSubLayer = this.normalStyle.styleType === "condition";
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }

        if (this.isSubLayer) {
            // 子图层逻辑
            this.emap.clearLayer(this.layerName);
            this.subLayerList.forEach((subLayer: any) => {
                if (this.subLayerVisible[subLayer?.id]) {
                    this.renderLine(subLayer?.style, subLayer?.id);
                    this.stateChange(subLayer.id ?? this.id, true, "SUBLAYER");
                }
            });
        } else {
            let subLayerName;
            this.subLayerList.forEach((subLayer: any) => {
                subLayerName = this.getSubLayerName(subLayer?.id);
                this.emap.clearLayer(subLayerName);
            });
            // 清除图层
            this.clearLayer();
            this.renderLine();
        }
    }

    clearLayer() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    renderSubLine(layerName: string, style: { fill: string; value: string; bloomIntensity: number }, options: any, data: any): void {
        if (!data?.features || !data.features.length) return;
        const conditionField: string = this.normalStyle?.conditionField;
        if (!conditionField) return;
        let tmpArr: any[] = [];
        for (let feature of data.features) {
            // 此处用双等非三等，用来适应可能的properties自动转换？
            if (feature.properties[conditionField] == style.value) {
                tmpArr.push(feature);
            }
        }
        let lineData = {
            type: "FeatureCollection",
            crs: {
                type: "name",
                properties: {
                    name: "urn:ogc:def:crs:EPSG::4326"
                }
            },
            features: tmpArr
        };
        options.layerName = layerName;
        options.primitiveSetting.lineColorString = hexToRgbA(style.fill);
        options.primitiveSetting.bloomIntensity = style.bloomIntensity;
        this.emap.lineOperation(options, lineData);
    }

    renderLine(style?: any, subLayerID?: string): void {
        // 再次执行
        const newOpt = this.dealOptions();
        let data;
        if (this.dataWay) {
            data = this.dataWay === "panel" ? cloneDeep(this.cardData) : null;
            if (this.dataWay === "panel") newOpt.usageID = null;
            if (this.dataWay === "panel" && !this.isValidData()) {
                this.$message.warn("无数据可用！", 1);
                return;
            }
            if (this.dataWay === "usage" && !newOpt.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        } else {
            data = cloneDeep(this.cardData);
            if (!newOpt.usageID && !this.isValidData()) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        }
        // 执行事件
        if (newOpt?.usageID) {
            let layer = newOpt.usageID,
                where = this.filter || this.filterString || `1=1`,
                geometry = null,
                outputField = `*`,
                returnGeometry = true,
                pointTolorence = "",
                startIndex = 0,
                maxFeatures = 10000,
                queryID = null,
                callback = (geojson: any) => {
                    if (!this.isSubLayer) {
                        this.emap.lineOperation(newOpt, geojson);
                        this.init = true;
                        this.foucusInteration && this.layerActive();
                    } else {
                        this.renderSubLine(this.getSubLayerName(subLayerID as string), style, newOpt, geojson);
                    }
                },
                sortBy = "";

            QueryTask.default.queryFeature(layer, where, geometry, outputField, returnGeometry, pointTolorence, startIndex, maxFeatures, queryID, callback, sortBy);
        } else {
            let lineData = data;
            if (Array.isArray(data)) {
                lineData = data[0];
            }
            if (!this.isSubLayer) {
                this.emap.lineOperation(newOpt, lineData);
                this.init = true;
                this.foucusInteration && this.layerActive();
            } else {
                this.renderSubLine(this.getSubLayerName(subLayerID as string), style, newOpt, lineData);
            }
        }
        if (this.developer?.viewSettingOptions?.viewSettingEnable && !this.foucusInteration) {
            const { x, y, level, heading, pitch } = this.developer.viewSettingOptions;
            this.emap?.centerAndZoom(x, y, level, heading, pitch, { auto: true });
        }
    }

    isValidData(): boolean {
        if (!this.cardData) return false;
        // 数组
        if (Array.isArray(this.cardData)) {
            // 空
            if (this.cardData.length === 0) return false;
        }
        return true;
    }

    // 测试数据
    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    dealData(): Array<LineData> {
        const dataArray: Array<LineData> = cloneDeep(this.cardData);
        return dataArray;
    }

    dealOptions() {
        const styleOptions: any = cloneDeep(getConfigs(this.config));
        styleOptions.layerName = this.layerName;
        // 回调事件
        this.addEventsToOption(styleOptions);
        return styleOptions;
    }

    addEventsToOption(styleOptions: any) {
        styleOptions.eventSetting.callback = this.clickCb.bind(this);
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

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(featureInfo: LineClickData) {
        // const feature = featureInfo[0];
        // const lineProperties = omit(feature, ["globePosition3D", "mousePostion3D", "mouseWindowPosition", "positions", "type", "width", "color", "dashLength"]);
        const { position, properties } = featureInfo;
        const point = {
            x: position.longitude,
            y: position.latitude,
            ...properties
        };
        if (this.developer?.focusViewSettingOptions?.focusViewSettingEnable) {
            const { level, heading, pitch } = this.developer.focusViewSettingOptions;
            point.level = level;
            point.heading = heading;
            point.pitch = pitch;
            this.emap?.centerAndZoom(point.x, point.y, level, heading, pitch);
        }
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    clearInfoWindow() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName) : this.emap.hideLayer(this.layerName);
        this.clearInfoWindow();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean, opt?: InteractWithLayerOptions) {
        if (opt && opt.switchLogic) {
            this.switchLogic = opt.switchLogic;
        }
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    async subLayerControl(active: boolean, id: string) {
        this.subLayerVisible[id] = active;
        this.isShow = active;
        if (!this.init) {
            this.getData(this.data);
            return;
        }
        if (active) {
            const curSubLayer = this.subLayerList.find((subLayer: any) => subLayer.id === id);
            if (!curSubLayer) return;
            this.needLayers.push({ data: this.data, style: curSubLayer.style, id, noReload: !this.needReload() });
            this.renderLine(curSubLayer.style, id);
        } else {
            let subLayerName = this.getSubLayerName(id);
            this.emap.clearLayer(subLayerName);
            this.clearInfoWindow();
        }
    }

    layerActive(layerName?: string) {
        if (!this.init) console.log(`${this.layer?.name}图层未加载`);
        const config = { type: "active", zoom: true };
        config.zoom = !this.developer?.focusViewSettingOptions?.focusViewSettingEnable;
        const keyFieldName = this.paramInteraction?.filterKey || this.keyFieldName || "";
        let ids = this.paramInteraction.id ? [this.paramInteraction.id] : [];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.emap.activeLayer(layerName || this.layerName, config, { keyFieldName: keyFieldName, values: ids });
    }

    //元素聚焦
    layerFocus(info: any) {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.interactive?.focusWithLayerHide)) return;

        if (this.isSubLayer) {
            if (!this.init) {
                this.emap.clearLayer(this.layerName);
                this.subLayerList.forEach((subLayer: any) => {
                    this.renderLine(subLayer?.style, subLayer?.id);
                });
            }
            setTimeout(() => {
                let subLayerID: string | undefined = undefined;
                for (let id in this.subLayerData) {
                    const re = this.subLayerData[id].find((it: { id: any }) => it.id === this.paramInteraction?.id);
                    if (re) {
                        subLayerID = id;
                        break;
                    }
                }
                if (!subLayerID) return;
                this.layerActive(this.getSubLayerName(subLayerID as string));
                this.stateChange(subLayerID, true, "SUBLAYER");
            }, 800);
        }

        if (this.isShow) {
            this.layerActive();
        } else {
            this.foucusInteration = true;
            this.layerShow();
        }
    }
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filter = "";
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);

        if (this.isSubLayer) {
            for (let subLayer of this.subLayerList) {
                const layerName = this.getSubLayerName(subLayer?.id);
                this.emap.clearLayer(layerName, "marker");
                this.stateChange(subLayer.id ?? this.id, false, "SUBLAYER");
            }
        } else {
            this.emap.clearLayer(this.layerName, "marker");
            this.stateChange(this.id, false, "LAYER");
        }
        this.clearInfoWindow();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.interactive?.awakenWithLayerHide)) return;
        this.filter = this.paramInteraction?.filterString ?? "";
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (opt && opt.type === "SUBLAYER") {
                        // 子图层的菜单显隐逻辑
                        let subLayerID = opt.subLayerID;
                        subLayerID && this.subLayerControl(active, subLayerID);
                    } else {
                        // 原逻辑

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
                    this.foucusInteration = false;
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

    mounted() {
        this.isSubLayer = this.normalStyle.styleType === "condition";
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

LineUnity.staticData = data;
LineUnity.staticConfig = settings;
LineUnity.staticInteraction = interaction;
LineUnity.getConfigs = getConfigs;

export default LineUnity;
