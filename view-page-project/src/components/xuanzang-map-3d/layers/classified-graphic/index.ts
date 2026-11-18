import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, throttle, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getPicUrl, getstringifyPara, getRgbaPointOne, getStaticData, resolveXuanzangServerUrl } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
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
class ClassifiedGraphicXZ3d extends Mixins(MapLayerBase) {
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

    infoWindowIds: any[] = [];
    serviceUrl: string = "";
    sceneId: string = "";
    markerHandle: any = null;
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
        return `showMultiObjectCurrentPositionClick${this.layerName}`;
    }

    get layerName() {
        return this.effectiveEngineName || `wukong-${this.id}`;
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
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (this.common.selectDataSource === "vectorLayer" || this.common.selectDataSource === "layerUsage") {
            if (!this.isViewMode) {
                this.showMultiObjectCurrentPosition();
            }
            return;
        }
        this.showMultiObjectCurrentPosition();
    }

    dealData() {}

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
        let point = { id: featureInfo.id || "1", x: featureInfo?.properties?.stdPosition?.longitude, y: featureInfo?.properties?.stdPosition?.latitude, ...featureInfo?.properties };
        if (this.needInteration) {
            point = { ...featureInfo[0] };
        }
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

    async showMultiObjectCurrentPosition(): Promise<void> {
        // this.destroyEngineLayer();

        let newOpt: any = this.paramsOptions;
        if (this.conditions?.styleType === "condition") {
            this.dealOptions(newOpt);
        }
        let newCommon = this.common;
        newOpt.layerName = this.layerName;
        if (newCommon.selectDataSource === "vectorLayer") {
            if (!newCommon?.vectorLayer) {
                this.$message.warn("GIS点图层未指定矢量图层!");
                return;
            }
            await this.execQueryTask(newCommon.vectorLayer);
            newOpt.dataSettings.data = this.loadData;
        } else if (this.common.selectDataSource === "layerUsage") {
            await this.execQueryTask(newCommon.layerUsageID, this.sceneId);
            newOpt.dataSettings.data = this.loadData;
        } else {
            if (!this.cardData.length) return;
            this.loadData = cloneDeep(this.cardData);
            newOpt.dataSettings.data = cloneDeep(this.cardData);
        }
        this.markerHandle = await this.createEngineLayer("marker", newOpt);
        if (this.zoom) this.markerHandle?.zoom();
        this.markerHandle?.bindEvent("LEFT_CLICK", (info: any) => {
            this.clickCb(info);
        });
        if (this.needInteration) {
            this.emitClickLayer(this.activeID);
        }
        this.init = true;
    }

    dealOptions(options: any) {
        const conditionField = this.conditions?.conditionField;
        options.dataSettings.styleKey = conditionField;
        for (const item of this.subLayerList) {
            this.styleMap[item.id] = item.style?.value;
            options.styleMapping[item.style.value] = cloneDeep(options.styleMapping.default);
            options.styleMapping[item.style.value].billboardStyle.image = getPicUrl(item.style?.symbolUrl);
            options.styleMapping[item.style.value].billboardStyle.scale = item.style?.scale;
        }
    }

    async execQueryTask(layerID: number, sceneUid = "") {
        let whereStr = "";
        const { where } = this.developer?.code;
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
            item.id = id + "";
            id++;
            return { id: item.id, ...item.geometry, ...item.attributes };
        });
    }

    clearOther() {
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clear() {
        this.destroyEngineLayer();
        this.markerHandle = null;
        // this.emap.removeLayer(this.layerName);
        this.clearOther();
    }

    emitClickLayer(id: any) {
        const attributeName = this.paramInteraction?.name || this.keyIdFiled;
        let emitPoint: Array<any> = this.loadData.filter((p: any) => p[attributeName] == id);
        if (emitPoint.length == 0) {
            console.warn(`未找到图层${this.name}中${attributeName}为${id}的要素!`);
            this.needInteration = false;
            return;
        }
        const options = {
            id: [id]
        };
        this.markerHandle?.focus(options);
        this.clickCb(emitPoint);
        this.needInteration = false;
    }

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.common.selectDataSource !== "vectorLayer" && this.common.selectDataSource !== "layerUsage") {
            if (!this.cardData.length) this.getData(this.data);
        }
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.showMultiObjectCurrentPosition();
            } else {
                this.markerHandle?.show();
            }
        } else {
            this.showMultiObjectCurrentPosition();
        }
    }

    async hideActiveLayer() {
        // 如果隐藏图层逻辑是显隐控制，那么也要取消定时器
        if (this.needReload()) {
            // 动态数据接口则删除点位图层并取消实时加载
            await this.destroyEngineLayer();
        } else {
            await this.markerHandle?.hide();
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
            this.showMultiObjectCurrentPosition();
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
        this.isShow = true;
        this.needInteration = false;
        if (this.common.selectDataSource !== "vectorLayer" && this.common.selectDataSource !== "layerUsage") {
            this.getData(this.data);
            return;
        }
        this.showMultiObjectCurrentPosition();
    }

    layerShow() {
        // 交互图层直接“重新加载”
        if (this.common.selectDataSource !== "vectorLayer" && this.common.selectDataSource !== "layerUsage") {
            if (!this.cardData.length) this.getData(this.data);
        }
        this.isShow = true;
        this.needInteration = false;
        this.showMultiObjectCurrentPosition();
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

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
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

ClassifiedGraphicXZ3d.staticData = data;
ClassifiedGraphicXZ3d.staticConfig = settings;
ClassifiedGraphicXZ3d.staticInteraction = interaction;
ClassifiedGraphicXZ3d.getConfigs = getConfigs;

export default ClassifiedGraphicXZ3d;
