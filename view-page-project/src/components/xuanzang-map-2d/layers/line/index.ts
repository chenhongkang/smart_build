import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, isEqual, filter, forEach, mergeWith, isNil } from "lodash-es";
import { getInteraction, getmappingPara, getStaticData, getstringifyPara, resolveXuanzangServerUrl } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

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

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

function applyConditionStyles(lineData: any[], config: any, symbol: any, hsymbol: any) {
    const field = config.options?.conditionField;
    const styles = config.options?.conditionStyles;
    const fieldPath = typeof field === "string" ? field.split(".") : [];

    lineData.forEach(item => {
        if (!item || typeof item !== "object") return;
        const attributes = item.attributes ?? item.properties;
        const value = fieldPath.length ? fieldPath.reduce((current: any, key: string) => current?.[key], attributes) : undefined;
        const matched = value == null || !Array.isArray(styles) ? null : styles.find((style: any) => style?.value != null && String(style.value) === String(value));
        item.style = { ...symbol, color: matched?.color || symbol.color };
        item.hStyle = { ...hsymbol, color: matched?.hcolor || hsymbol.color };
    });
}

@WithRender
@Component(componentOpts)
class LineXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    loadData: any = []; // 加载的线数据
    keyIdFiled: string = "id"; // 线图层数据的主要数据字段
    foucusInteration: any = null; // 是否聚焦
    animatedSpeed: number = 1;
    serviceUrl: string = ""; // 服务URL
    sceneId: string = ""; // 场景ID
    renderRequestId: number = 0;

    created() {
        this.layerLoadingEnable = getConfigs(this.config)?.layerLoadingEnable || false;
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
        this.sceneId = this.emap.baseInfo.sceneId;
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    get animatedLinesEnable() {
        return (this.config && getConfigs(this.config)?.animatedLinesEnable) || false;
    }

    get animatedLinesOptions(): any {
        return (this.config && getConfigs(this.config)?.animatedLinesOptions) || {};
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    get showArrow() {
        return this.config && getConfigs(this.config)?.options?.showArrow;
    }

    get clickEventName() {
        return `showPolylineClick${this.layerName}`;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get arrowLayerName() {
        return `arrowLineLayer${this.id}`;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay?.way;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerOptions() {
        return this.config && getConfigs(this.config)?.layerOptions;
    }

    get usageID() {
        return this.config && getConfigs(this.config)?.usageID;
    }

    getDataDefault() {
        this.getData(this.data);
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        // 如果请求完数据但是图层已经通过按钮隐藏了，再往下执行图层又会显示出来
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        this.clearLayer();

        this.renderLine(this.paramInteraction);
    }

    clearLayer() {
        this.renderRequestId++;
        this.emap.removeLayer(this.layerName);
        this.emap.removeLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
    }

    async renderLine(interaction?: any): Promise<void> {
        const config: any = getConfigs(this.config);
        const symbol = { ...config.symbol, ...(interaction?.style || {}) };
        const hsymbol = { ...config.hsymbol, ...(interaction?.hStyle || {}) };
        const requestId = ++this.renderRequestId;
        const useUsageData = this.dataWay === "usage" || (!this.dataWay && !this.isValidData() && !!config.usageID);
        let lineData: any[] = cloneDeep(this.cardData);
        if (this.dataWay) {
            if (this.dataWay === "panel" && !this.isValidData()) {
                console.log(`图层【${this.name}】无数据可用！`);
                return;
            }
            if (useUsageData && !config.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        } else if (!config.usageID && !this.isValidData()) {
            this.$message.warn("未选择图层用途！", 1);
            return;
        }

        if (useUsageData) {
            this.loadDataState(true);
            try {
                lineData = await this.execQueryTask(config.usageID, this.sceneId, interaction?.filterString || config.options?.where);
            } catch (error) {
                console.error("获取线数据失败:", error);
                if (requestId === this.renderRequestId) this.$message.error("获取线数据失败！");
                return;
            } finally {
                this.loadDataState(false);
            }
        }

        if (requestId !== this.renderRequestId) return;
        this.loadData = lineData;
        if (!Array.isArray(lineData) || !lineData.length) return;
        applyConditionStyles(lineData, config, symbol, hsymbol);

        const opt = cloneDeep(config.options || {});
        opt.layerId = this.layerName;
        opt.comCallbak = () => {
            this.foucusInteration && this.layerActive();
        };
        if (typeof this.sort === "number") opt.order = this.sort * 10;
        if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") {
            const advanced = this.config?.configuration?.find((item: any) => item.name === "other")?.value?.find((item: any) => item.name === "config")?.value?.zIndex;
            if (advanced !== null && advanced !== undefined && advanced !== "" && Number.isFinite(Number(advanced))) opt.zIndex = Number(advanced);
        }
        opt.arrowLayerId = this.arrowLayerName;
        if (this.animatedLinesEnable) {
            opt.enableFlowAnimation = true;
            opt.flowAnimationColor = this.animatedLinesOptions.color;
            opt.flowAnimationWidth = this.animatedLinesOptions.width;
            opt.animatedLinesEnable = true;
            opt.animatedOption = { ...this.animatedLinesOptions, id: this.arrowLayerName + "-animatedLayer" };
        }

        await this.emap.locateFeatureByCoords(
            lineData,
            "polyline",
            this.layerName,
            symbol,
            hsymbol,
            config.zoom,
            config.keyFieldName,
            null,
            null,
            null,
            this.emap?.baseInfo?.mapEngineVersion === "mapv26" ? null : config.renderCanvas,
            config.singleSelected,
            opt,
            this.layerName,
            (mapV22Evt: any, mapV26Evt: any) => {
                this.clickCb(mapV26Evt ?? mapV22Evt);
            }
        );
        if (this.emap.baseInfo?.mapEngineVersion === "mapv26") {
            this.foucusInteration && this.layerActive();
        }
        this.init = true;
    }

    async execQueryTask(layerID: number, sceneUid = "", where?: any[] | string): Promise<any[]> {
        try {
            let whereStr = "";
            if (Array.isArray(where) && where.length > 0) whereStr = JSON.stringify(where);
            else if (typeof where === "string") whereStr = where;
            const queryConfig = getConfigs(this.config);
            const pgEnable = queryConfig?.pgEnable ?? false;
            const params: any = {
                phyLayerId: layerID,
                sceneUid: sceneUid,
                whereStr,
                pgEnable
            };
            if (pgEnable) {
                params.sortBy = queryConfig?.sortBy ?? "gid";
                const outFields = queryConfig?.outFields ?? [];
                if (Array.isArray(outFields) && outFields.length > 0) params.outFields = outFields;
            }
            const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, params);

            // 兼容各种返回形态：优先取数组，再取对象，再取单个数据
            const asArr = (v: any) => (Array.isArray(v) ? v : null);
            const raw = res?.result ?? res?.data ?? res;
            const items: any[] = asArr(raw) ?? asArr(raw?.result) ?? asArr(raw?.features) ?? asArr(raw?.list) ?? asArr(raw?.rows) ?? [];

            // 统一为 paths 结构
            return items.map((item: any) => {
                if (item?.geometry?.type === "LineString" && Array.isArray(item?.geometry?.coordinates)) {
                    return {
                        attributes: item.attributes || item.properties || {},
                        paths: [item.geometry.coordinates],
                        id: item.id || item.attributes?.id || item.properties?.id || null
                    };
                } else if (item?.geometry?.type === "polyline" && Array.isArray(item?.geometry?.paths)) {
                    return {
                        attributes: item.attributes || item.properties || {},
                        paths: item.geometry.paths,
                        id: item.id || item.attributes?.id || item.properties?.id || null
                    };
                } else if (Array.isArray(item?.paths)) {
                    return item;
                } else {
                    // 避免后续渲染时报错
                    return {
                        attributes: item?.attributes || item?.properties || {},
                        paths: [],
                        id: item?.id || item?.attributes?.id || item?.properties?.id || null
                    };
                }
            });
        } catch (error) {
            console.error("execQueryTask error:", error);
            throw error;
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

    clickCb(info: any) {
        const attrs = info[0];
        let pt = info[3];
        const point = {
            layerType: "line2d",
            layerName: this.layerName,
            x: pt[0],
            y: pt[1],
            ...attrs
        };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    // 菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
                this.showArrow && this.emap.showLayer(this.arrowLayerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.renderRequestId++;
        this.clearDataTimer();
        this.emap.clearLayerSelectStyle(this.layerName);
        if (this.emap?.baseInfo?.mapEngineVersion !== "mapv26" && getConfigs(this.config)?.renderCanvas) {
            // 如果采用canvas渲染，hidelayer不生效，只能走removelayer
            this.emap.removeLayer(this.layerName);
        } else {
            this.emap.hideLayer(this.layerName);
        }
        this.emap.hideLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
        this.clearOther();
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) this.layerFocus();
        // 交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    // 元素聚焦
    layerFocus() {
        const focusWithLayerHide = this.layerOptions?.focusWithLayerHide;
        if (isNil(focusWithLayerHide)) {
            // 适配没有此配置项的现场
            this.layerActive();
        } else {
            // 判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
            if (!(this.isShow || focusWithLayerHide)) return;
            this.isShow = true;
            if (this.init && !this.needReload()) {
                this.showActiveLayer();
                this.layerActive();
            } else {
                this.foucusInteration = true;
                this.getData(this.data, this.paramInteraction);
            }
        }
    }

    layerActive() {
        if (!this.isShow) {
            console.log(`${this.name}图层未加载`);
            return;
        }

        let config = { type: "active", zoom: true };
        let keyFieldName = this.paramInteraction?.filterKey ?? this.keyFieldName;
        let ids = [this.paramInteraction.id];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    // 图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    // 图层请求数据
    layerRequest() {
        const awakenWithLayerHide = this.layerOptions?.awakenWithLayerHide;
        if (!isNil(awakenWithLayerHide) && !(this.isShow || awakenWithLayerHide)) return;
        this.clearLayer();
        this.isShow = true;
        if (this.dataWay === "panel") {
            this.getData(this.data, this.paramInteraction);
            return;
        }

        if (this.dataWay === "usage") {
            if (!this.usageID) {
                this.$message.warn("线图层未选择图层用途！", 1);
                return;
            }
            this.emap.removeLayer(this.arrowLayerName);
            this.renderLine(this.paramInteraction);
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }
    layerHide() {
        this.renderRequestId++;
        this.isShow = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
        this.emap.removeLayer(this.arrowLayerName);
        this.emap.removeLayer(this.arrowLayerName + "-animatedLayer");
        this.clearOther();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (typeof active === "boolean") this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (other && item.layerDownstreamAction !== "layerFocus") {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

LineXZ2d.staticData = data;
LineXZ2d.staticConfig = settings;
LineXZ2d.staticInteraction = interaction;
LineXZ2d.getConfigs = getConfigs;

export default LineXZ2d;
