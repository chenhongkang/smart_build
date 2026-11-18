import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne, getStaticData, resolveXuanzangServerUrl } from "@/common/utils/function";
import { getConfigs, getSurfaceColors } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "../../common/engine-extension/mixin";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class GridXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) subLayers!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    @Prop() loadLayerTree!: boolean; // 图层目录树是否初始化完成（初次加载物理图层，需等待图层目录树初始化完成）

    loadData: any = []; // 加载的点位数据
    keyIdFiled: string = "OBJECTID";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    layerRequestEnable: boolean = false;
    filterString: string = "";

    infoWindowIds: any[] = [];
    serviceUrl: string = "";
    sceneId: string = "";
    regionHandle: any = null;
    styleMap: any = {};

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get zoom() {
        return this.config && getConfigs(this.config)?.zoom;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get conditions() {
        return this.config && getConfigs(this.config)?.conditions;
    }

    get paramsOptions() {
        return this.config && getConfigs(this.config)?.options;
    }

    get clickEventName() {
        return `showGridClick${this.layerName}`;
    }

    get layerName() {
        return this.effectiveEngineName || `wukong-${this.id}`;
    }

    get surfaceType() {
        return this.paramsOptions?.advSettings?.surfaceType === "gradient" ? "gradient" : "pureColor";
    }

    get usageID() {
        return this.config && getConfigs(this.config)?.common?.usageID;
    }

    get phyLayerID() {
        return this.config && getConfigs(this.config)?.common?.vectorLayer;
    }

    get subLayerList() {
        return this.subLayers.map((subLayer: any) => {
            return {
                id: subLayer.id,
                style: JSON.parse(subLayer.styleConfig)
            };
        });
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.needInteration) {
            this.showGrid();
        }
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (this.common.selectDataSource === "vectorLayer" || this.common.selectDataSource === "layerUsage") {
            if (!this.isViewMode) {
                this.showGrid();
            }
            return;
        }
        this.showGrid();
    }

    @Watch("init", { immediate: true, deep: true })
    onchange(nv: any) {
        //this.setIsDynamicData(nv?.type);
        //if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    dealData(data: any) {
        if (!data.features) return;
        let id = 1;
        for (const item of data.features) {
            if (!item.properties?.id && item.properties?.id !== 0) {
                item.properties.id = id + "";
                id++;
            }
        }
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

    clickCb(featureInfo: any) {
        let point = { id: featureInfo.id || "1", x: featureInfo?.geoPos?.longitude, y: featureInfo?.geoPos?.latitude, ...featureInfo?.properties };
        /*if (this.needInteration) {
            point = { ...featureInfo[0] };
        }*/
        let popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        let infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(point, item));
            if (!this.infoWindowIds.includes(item.id)) this.infoWindowIds.push(item.id);
        });
        let componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        let layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        this.needInteration = false;
    }

    async removeLayerByName() {
        await this.destroyEngineLayer();
    }

    destroyRegionHandle() {
        if (!this.regionHandle) return;
        this.regionHandle?.unBindEvent?.("LEFT_CLICK");
        this.regionHandle?.unBindEvent?.("MOUSE_MOVE");
        this.destroyEngineLayer();
        this.regionHandle = null;
    }

    async showGrid(): Promise<void> {
        let newOpt: any = this.paramsOptions;
        if (this.conditions?.styleType === "condition") {
            this.dealOptions(newOpt);
        }
        let newCommon = this.common;
        newOpt.layerName = this.layerName;
        if (this.common.selectDataSource === "layerUsage") {
            await this.execQueryTask(newCommon.layerUsageID, this.sceneId, undefined);
            newOpt.dataSettings.data = this.loadData;
        } else {
            if (!this.cardData.length) return;
            this.loadData = cloneDeep(this.cardData[0]);
            this.dealData(this.loadData);
            newOpt.dataSettings.data = cloneDeep(this.loadData);
        }
        this.regionHandle = await this.createEngineLayer("region", newOpt);
        if (this.zoom) this.regionHandle?.zoom();
        this.regionHandle?.bindEvent("LEFT_CLICK", (info: any) => {
            this.clickCb(info);
        });
        if (this.needInteration) {
            this.emitClickLayer(this.activeID);
        }
        this.init = true;
    }

    async ensureCascadeGridData(filterConfig?: any): Promise<any> {
        let newCommon = this.common;
        if (this.common.selectDataSource === "layerUsage") {
            await this.execQueryTask(newCommon.layerUsageID, this.sceneId, filterConfig);
            return this.loadData;
        }

        if (!this.cardData.length) {
            this.getData(this.data);
            await new Promise<void>(resolve => {
                this.$nextTick(() => {
                    setTimeout(() => resolve(), 0);
                });
            });
        }

        if (!this.cardData.length) {
            console.warn("级联网格图层无数据，无法展示第一级");
            return null;
        }

        this.loadData = cloneDeep(this.cardData[0]);
        this.dealData(this.loadData);
        return this.loadData;
    }

    dealOptions(options: any) {
        const conditionField = this.conditions?.conditionField;
        options.dataSettings.styleKey = conditionField;
        for (const item of this.subLayerList) {
            this.styleMap[item.id] = item.style?.value;
            options.styleMapping[item.style.value] = cloneDeep(options.styleMapping.default);
            const { surfaceColor, surfaceEndColor } = getSurfaceColors(this.surfaceType, item.style, true);
            options.styleMapping[item.style.value].surfaceStyle.color = surfaceColor;
            options.styleMapping[item.style.value].surfaceStyle.startColor = surfaceColor;
            options.styleMapping[item.style.value].surfaceStyle.endColor = surfaceEndColor;
        }
    }

    async execQueryTask(layerID: number, sceneUid = "", filterConfig: any) {
        let whereStr = "";
        let { where } = this.developer?.code;
        if (filterConfig) where = filterConfig;
        if (where?.length > 0) {
            whereStr = JSON.stringify(where);
        }
        const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, { phyLayerId: layerID, sceneUid: sceneUid, whereStr });
        if (!res?.result || res.result.hasError) {
            console.error("查询矢量服务失败");
            return [];
        }
        let id = 1;
        this.loadData = res.result.map((item: any) => {
            if (!item.id) {
                item.id = id + "";
                id++;
            }
            return item;
        });
        this.arcToGeoJson();
    }

    arcToGeoJson() {
        const geoData = {
            type: "FeatureCollection",
            features: [] as any[]
        };
        for (const data of this.loadData) {
            const geometry = data.geometry;
            const type = "MultiPolygon";
            const feature = {
                properties: { ...data?.attributes, type: "3" },
                id: data.id,
                type: "Feature",
                geometry: {
                    coordinates: [geometry.rings],
                    type
                }
            };
            geoData.features.push(feature);
        }
        this.loadData = geoData;
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    resetState() {
        this.loadData = [];
        this.styleMap = {};
        this.infoWindowIds = [];
        this.init = false;
        this.needInteration = false;
        this.activeID = undefined;
        this.filterString = "";
        this.paramInteraction = {};
    }

    async clear() {
        await this.destroyEngineLayer();
        this.regionHandle = null;
        this.clearInfoWindow();
        this.clearOther();
        this.resetState();
    }

    emitClickLayer(id: any) {
        if (!this.loadData?.features) return;
        const attributeName = this.paramInteraction?.name || this.keyIdFiled;
        let emitPoint: Array<any> = this.loadData.features?.filter((p: any) => p.properties[attributeName] == id);
        if (emitPoint.length == 0) {
            console.warn(`未找到图层${this.name}中${attributeName}为${id}的要素!`);
            this.needInteration = false;
            return;
        }
        const options = {
            id: [id],
            isClickTriggered: true
        };
        this.regionHandle?.focus(options);
        // this.clickCb(emitPoint);
        this.needInteration = false;
    }

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (!this.cardData.length) this.getData(this.data);
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.showGrid();
            } else {
                this.regionHandle?.show();
            }
        } else {
            this.showGrid();
        }
    }

    async hideActiveLayer() {
        // 如果隐藏图层逻辑是显隐控制，那么也要取消定时器
        if (this.needReload()) {
            // 动态数据接口则删除点位图层并取消实时加载
            await this.destroyEngineLayer();
        } else {
            await this.regionHandle?.hide();
        }
        this.clearInfoWindow();
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        this.needInteration = false;
        active ? this.showActiveLayer() : this.hideActiveLayer(); // 菜单控制逻辑
    }

    // 元素聚焦
    layerFocus() {
        this.needInteration = true;
        if (!this.isShow) {
            if (!this.cardData.length) this.getData(this.data);
            this.showGrid();
            this.isShow = true;
        } else {
            this.emitClickLayer(this.activeID);
        }
    }

    // 图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.needInteration = false;
        // this.layerControl(this.isShow);
    }

    // 图层请求数据
    layerRequest() {
        this.init = false;
        if (!this.cardData.length) this.getData(this.data);
        this.filterString = this.paramInteraction.filterString;
        this.isShow = true;
        this.needInteration = false;
        this.showGrid();
    }

    layerShow() {
        // 交互图层直接“重新加载”
        this.isShow = true;
        this.needInteration = false;
        this.showGrid();
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.clearInfoWindow();
        this.destroyEngineLayer();
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    async cascadeControl(option: any) {
        switch (option.tag) {
            case "hide": {
                this.isShow = false;
                await this.destroyEngineLayer();
                this.clearOther();
                break;
            }
            case "show": {
                this.cascadeLayerShow(option);
                break;
            }
        }
    }

    async cascadeLayerShow(option: any) {
        let { callback, filterConfig, hideCallBack, mouseMoveCallback } = option;

        let newOpt: any = this.paramsOptions;
        if (this.conditions?.styleType === "condition") {
            this.dealOptions(newOpt);
        }
        newOpt.layerName = this.layerName;
        const cascadeGridData = await this.ensureCascadeGridData(filterConfig);
        if (!cascadeGridData) return;
        newOpt.dataSettings.data = cloneDeep(cascadeGridData);
        if (this.common.selectDataSource !== "layerUsage") {
            // 数据过滤
            if (filterConfig?.length) {
                if (filterConfig[0].filter?.fieldName && filterConfig[0].filter?.fieldValue) {
                    const features = newOpt.dataSettings.data.features || [];
                    const filterData = features.filter((item: any) => item.properties[filterConfig[0].filter.fieldName] === filterConfig[0].filter.fieldValue);
                    newOpt.dataSettings.data.features = filterData;
                }
            }
        }
        this.regionHandle = await this.createEngineLayer("region", newOpt);
        if (this.zoom) this.regionHandle?.zoom();
        this.regionHandle?.bindEvent("LEFT_CLICK", (info: any) => {
            if (!info) return;
            this.clickCb(info);
            callback && callback(info);
        });
        this.regionHandle?.bindEvent("MOUSE_MOVE", mouseMoveCallback);
        if (this.needInteration) {
            this.emitClickLayer(this.activeID);
        }
        this.init = true;
        hideCallBack && hideCallBack(true);
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") {
                        // 菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );
            this.$bus.$on(`CascadeXZ3d-${this.id}`, this.cascadeControl, this);
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    this.activeID = this.paramInteraction?.id;
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                    }
                },
                this
            );
        });
    }

    clearInfoWindow() {
        this.infoWindowIds.forEach((id: any) => this.emap.hideInfoWindowEx(id));
    }

    created() {
        this.onEventBus();
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
        this.sceneId = this.emap.baseInfo.sceneId;
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GridXZ3d.staticData = data;
GridXZ3d.staticConfig = settings;
GridXZ3d.staticInteraction = interaction;
GridXZ3d.getConfigs = getConfigs;

export default GridXZ3d;
