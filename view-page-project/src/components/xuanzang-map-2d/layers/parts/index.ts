import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import { cloneDeep, debounce, filter, find, forEach, isFunction, merge, mergeWith } from "lodash-es";
import { getConfigs, updateConfigData } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { reduceConfig, getInteraction, getmappingPara, getstringifyPara, getPicUrl, cleanUrl, resolveXuanzangServerUrl } from "@/common/utils/function";
import { getDefaultPanelStyle } from "@/components/wukong/map/part-advanced-style/components/parts-panel";
import WPartsXZPanel from "@/components/wukong/map/part-advanced-style/components/parts-xz-panel";
import { nextTick } from "vue";

const regionQueryType: Map<number, number> = new Map([
    [0, 10],
    [1, 9],
    [2, 6],
    [3, 3],
    [4, 2],
    [5, 1]
]);

const regionQueryParams: Map<number, string> = new Map([
    [1, "cityCode"],
    [2, "distCode"],
    [3, "streetCode"],
    [4, "commCode"],
    [5, "cellCode"]
]);

// 区域过滤的属性值
const regionKeyFieldList = ["_citycode", "_distcode", "_streetcode", "_commcode", "_cellcode"];

const defaultPolylineStyle: any = {
    style: "line",
    color: "green",
    width: 1,
    cap: "round",
    join: "round"
};

const defaultPolygonStyle: any = {
    style: "solid",
    color: "rgba(239,65,22,0.5)",
    outlineStyle: "solid",
    outlineColor: "green",
    outlineWidth: 1,
    outlineCap: "round",
    outlineJoin: "round"
};
interface PartsLayerInfo {
    geomType: number;
    mainTypeName: string;
    mainUniqueCode: string;
    subTypeName: string;
    subUniqueCode: string;
    phyLayerID: string | number;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class PartsXZ2d extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    isShow: boolean = false;
    paramInteraction: any = {};
    activeID: any = undefined; // 作用同上
    mapId: any = undefined; //专题ID
    filterCondition: any = [];
    filterArray: any = "";
    pointPartsDataCache: any = []; // 点部件数据缓存
    pointPartsShowType: "point" | "heatmap" | "cluster" = "point"; // 点部件展示形式点或热力
    geomTypeCache: any = null;
    layerInit = {
        pointLayer: false,
        heatMapLayer: false
    }; // 图层是否已加载，如果加载后续只需控制显隐
    fillTypes: any = {
        "icon-wutianchong": "none",
        "icon-tianchong": "solid",
        "icon-wangge": "cross",
        "icon-xiewangge": "diagonal-cross",
        "icon-zuoxiexian": "forward-diagonal",
        "icon-youxiexian": "backward-diagonal",
        "icon-shuxian": "vertical",
        "icon-hengxian": "horizontal"
    };
    defalutSubType = "";
    backLayerCount = 0;
    shallowCurrentSelect: any = null;
    interactionList: any[] = [];
    regionChangePops: any[] = [];
    regionCodeCache: string = ""; // 未显示面板时，缓存外部行政区域切换传来的区划
    limitRegion: boolean = false;
    layerLoadingEnable = false;
    layerLoading = false;
    multiCount = 1;
    drawCount = 0;
    requestRevision = 0;
    clickRevision = 0;
    destroyed = false;
    lastPointOptions: any = null;
    renderTask: Promise<any> = Promise.resolve();
    pendingPartLoads = 0;
    pendingRenders = 0;
    heatMapLoading = false;
    layerVisible = false;
    geometryLayerNames: string[] = [];
    countHoverCleanup: (() => void) | null = null;
    resetCountHover: (() => void) | null = null;

    get isLayerVisible() {
        return !this.destroyed && this.layerVisible;
    }

    refreshLoading() {
        this.loadDataState(this.isLayerVisible && (this.pendingPartLoads > 0 || this.pendingRenders > 0 || this.heatMapLoading));
    }

    startPartLoad() {
        this.pendingPartLoads++;
        this.refreshLoading();
    }

    finishPartLoad(revision: number) {
        if (this.destroyed || revision !== this.requestRevision) return;
        this.pendingPartLoads = Math.max(0, this.pendingPartLoads - 1);
        this.refreshLoading();
    }

    async syncLayerVisibility(layerName: string) {
        const matchesType = layerName === this.heatMapLlayerName ? this.pointPartsShowType === "heatmap" : layerName !== this.layerName || this.pointPartsShowType !== "heatmap";
        try {
            await this.emap[this.isLayerVisible && matchesType ? "showLayer" : "hideLayer"](layerName);
        } catch (error) {
            console.error("同步部件图层显隐失败", error);
        }
    }

    queueLayerRemoval(layerNames: string[]) {
        this.renderTask = this.renderTask.then(async () => {
            for (const name of layerNames) {
                try {
                    await this.emap.removeLayer(name);
                } catch (error) {
                    console.error("清理部件图层失败", error);
                }
            }
        });
        return this.renderTask;
    }

    queueLayerDraw(revision: number, layerName: string, draw: () => any): Promise<boolean> {
        this.pendingRenders++;
        this.refreshLoading();
        const task = this.renderTask.then(async () => {
            try {
                if (this.destroyed || revision !== this.requestRevision) return false;
                await draw();
                if (this.destroyed || revision !== this.requestRevision) {
                    await this.emap.removeLayer(layerName);
                    return false;
                }
                await this.syncLayerVisibility(layerName);
                return true;
            } catch (error) {
                console.error("绘制部件图层失败", error);
                return false;
            } finally {
                if (!this.destroyed && revision === this.requestRevision) {
                    this.pendingRenders = Math.max(0, this.pendingRenders - 1);
                    this.refreshLoading();
                }
            }
        });
        this.renderTask = task;
        return task;
    }

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    @Watch("config", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv && this.$route.name !== "view") {
            let curConfig: any = reduceConfig(this.config.configuration);
            const mapId = curConfig?.layerTreeStyle?.mapId;
            this.updateMapId(mapId);
        }
    }

    updateMapId(mapId: any) {
        updateConfigData(this.config.configuration, "layerTreeStyle.partAdvancedStyle.mapId", mapId); //更新mapId值
        let config = reduceConfig(this.config.configuration);
    }

    @Watch("isShow")
    onInfo(nv: boolean) {
        if (nv) {
            this.$popup.open(this.partsPopup);
        } else {
            this.$popup.close("parts-panel-xz-2d");
        }
    }

    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer?.code;
    }

    get clusterStyle() {
        const cluster = this.developerSetting?.cluster;
        return {
            ...cluster,
            level: cluster?.level ?? 12,
            labelFont: cluster?.labelFont || { size: "12px" },
            symbol: cluster?.symbol || {}
        };
    }

    get partsPopup() {
        const { width, height, offsetX, offsetY, themeStyle } = this.partsPanelStyle;
        const {
            projectRegionType,
            projectRegionCode,
            regionPlaceHolder,
            enableRegionCell,
            defaultSubField,
            subTypeNumberLimit,
            scatterPointRegionType,
            isRegionLink,
            orderFiled,
            mainTypeOrder,
            customizeRequest
        } = this.developerSetting;
        let { buttonText } = this.developerSetting;
        if (!buttonText) {
            buttonText = {
                text: []
            };
        }
        buttonText.showPanel = buttonText.showPanel ? buttonText.showPanel : false;
        let isUseDefaultText: boolean = false;
        // 数据看板显示，但按钮文字少于3
        if (buttonText.showPanel && buttonText.text.length < 3) isUseDefaultText = true;
        // 不显示数据看板，但按钮文字少于2
        if (!buttonText.showPanel && buttonText.text.length < 2) isUseDefaultText = true;
        if (isUseDefaultText) {
            buttonText.text = ["落点", "取消勾选", "数据看板"];
        }
        return {
            popupWidth: width,
            popupHeight: height,
            popupPositionType: "custom",
            popupX: offsetX,
            popupY: offsetY,
            popupStyleTitle: false,
            popupStyleDrag: false,
            popupStyleFullScreen: false,
            popupStyleMask: false,
            animateIn: "animate__fadeIn",
            animateOut: "animate__fadeOut",
            id: "parts-panel-xz-2d",
            isForever: true,
            renderComponent: {
                props: {
                    is: WPartsXZPanel,
                    emap: this.emap,
                    panelStyle: this.partsPanelStyle,
                    developerSetting: {
                        projectRegionType,
                        projectRegionCode,
                        regionPlaceHolder,
                        enableRegionCell,
                        defaultSubField: this.defalutSubType || defaultSubField,
                        themeStyle: themeStyle || "deep",
                        buttonText,
                        subTypeNumberLimit,
                        scatterPointRegionType, // 允许多类型散点的行政区划级别
                        isRegionLink, // 重新选择区域后，是否自动选中部件
                        orderFiled,
                        mainTypeOrder,
                        customizeRequest
                    }
                },
                on: {
                    selected: this.onSelected,
                    close: this.onClose,
                    cancel: this.onCancel,
                    change: this.changeShowType,
                    showPopup: this.showPopup,
                    regionSelected: this.onRegionSelected
                }
            }
        };
    }

    get infoWindowStyle() {
        return this.infoData?.WPartInfoWindowConfig?.style;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get partPrimaryKey() {
        return this.developerSetting?.primaryKey ?? "gid";
    }

    get pgEnable() {
        return this.developerSetting?.pgEnable ?? true; // 默认直接查询PG
    }

    getPopupList(pdata: any, type: string) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === type, it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cdata: any, type: string) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === type, it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(info: any) {
        if (!this.isLayerVisible) return;
        const { defaultInfowindow, clickCenterZoom } = this.developerSetting;
        // 控制点位是否居中展示逻辑
        if (clickCenterZoom) this.clickCenterAndZoom(info.x, info.y);
        // 默认信息框触发逻辑控制
        if (defaultInfowindow !== false) this.$bus.$emit("parts-info-window", info, this.infoWindowStyle);
        // 增加部件交互触发
        this.emitInteration(info);
    }

    // 点击自动居中
    clickCenterAndZoom(lng: number, lat: number) {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        this.emap.centerAndZoom(lng || center2d[0], lat || center2d[1], center2d[2]);
    }

    // 获取部件信息后再触发相关交互
    async emitInteration(info: any) {
        const revision = this.requestRevision;
        const clickRevision = ++this.clickRevision;
        const params = {
            phyLayerId: info?.phyLayerID,
            keyField: info?.partPrimaryKey,
            keyFieldValues: [info[this.partPrimaryKey]],
            pgEnable: this?.pgEnable,
            outFields: [],
            outGeometryEnable: false
        };
        let res: any;
        try {
            res = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/event/execquerytask`), params);
        } catch (error) {
            console.error("获取部件详情失败", error);
            return;
        }
        if (res?.hasError || this.destroyed || !this.isLayerVisible || revision !== this.requestRevision || clickRevision !== this.clickRevision || !res?.result?.[0]) return;
        const data = { ...info, ...(res.result[0].attributes || {}) };
        let popupList = this.getPopupList(data, "click");
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));
        let infoWindowList = this.getInfoWindowList(data);
        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(data, item), this.infoWindowData);
        });
        let componentList = this.getComponentList(data, "click");
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
        let layerList = this.getLayerActionList(data);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.isMapv26) {
            this.syncLayerVisibility(this.lineLayerName);
            this.syncLayerVisibility(this.polygonLayerName);
            this.geometryLayerNames.forEach(name => this.syncLayerVisibility(name));
        } else if (this.themeStyle === "shallow") {
            this.syncLayerVisibility(this.lineLayerName);
        }
        this.syncLayerVisibility(this.layerName);
        this.syncLayerVisibility(this.heatMapLlayerName);
        this.refreshLoading();
    }

    hideActiveLayer() {
        this.clickRevision++;
        this.resetCountHover?.();
        this.syncLayerVisibility(this.heatMapLlayerName);
        this.syncLayerVisibility(this.layerName);
        if (this.themeStyle === "shallow" || this.isMapv26) {
            this.syncLayerVisibility(this.lineLayerName);
            if (this.isMapv26) this.syncLayerVisibility(this.polygonLayerName);
            if (this.isMapv26) this.geometryLayerNames.forEach(name => this.syncLayerVisibility(name));
            this.clustermouseOutCb();
        }
        this.loadDataState(false); //隐藏加载状态
        let infoWinId = "parts-info-window-uu-xuanzang-id";
        this.emap.hideInfoWindowEx(infoWinId);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean, info?: any) {
        this.isShow = active;
        this.layerVisible = active;
        if (active) {
            this.showActiveLayer();
            this.showOrRequest(info || {});
        } else {
            this.hideActiveLayer();
        }
    }

    // 菜单控制时判断是否需要重新请求数据
    showOrRequest(info: any) {
        const params: any = {};
        const regionCode = info.regionCode || this.regionCodeCache;
        const subType = info.subType;
        const limitRegion = typeof info.limitRegion === "undefined" ? this.limitRegion : info.limitRegion;
        if (regionCode) {
            params.regionCode = regionCode;
            params.limitRegion = limitRegion;
        }
        if (subType) {
            this.defalutSubType = subType;
            params.subType = subType;
        }
        if (regionCode || subType) {
            if (!subType) {
                params.subType = this.defalutSubType;
            }
            nextTick(() => {
                this.$bus.$emit("part-passive-interactive", params);
            });
        }
        this.regionCodeCache = "";
        this.limitRegion = false;
    }
    //元素聚焦
    layerFocus(active: any) {
        this.paramInteraction = merge({}, this.paramInteraction, active);
        this.activeID = this.paramInteraction?.id;
        if (this.mapId) {
            this.isShow = false;
            this.$nextTick(() => {
                if (this.mapId) this.partsPanelStyle.mapId = this.mapId;
                this.isShow = true;
            });
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }
    /**
     * 图层请求数据-传入regionCode：筛选的区域范围，不传默认全部数据。mainCode:大类编码，传了只显示该大类；
     * subCode：传了小类会直接显示,
     * subType:分类依据
     * @returns
     */
    layerRequest(idata?: any) {
        this.regionCodeCache = "";
        if ((idata?.changeVisible === false || idata?.changeVisible === "false") && !this.isShow) {
            if (idata.regionCode) {
                this.regionCodeCache = idata.regionCode;
                this.limitRegion = idata.limitRegion || false;
            }
            return;
        }
        const { regionCode, mainCode, subCode, subType, subTypes, mainTypes } = this.paramInteraction;
        this.defalutSubType = subType || "";
        this.isShow = true;
        this.layerVisible = true;
        this.showActiveLayer();
        if (!regionCode && !mainCode && !subCode && !subType && !subTypes && !mainTypes) {
            return;
        }
        nextTick(() => {
            this.layerStateChange(this.id, true);
            this.$bus.$emit("part-passive-interactive", this.paramInteraction);
        });
    }

    layerShow() {
        this.layerVisible = true;
        this.showActiveLayer();
    }
    layerHide() {
        this.layerVisible = false;
        this.hideActiveLayer();
    }

    // layerShowHide() {
    //     this.layerShow();
    // }

    //兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        this.activeID = this.paramInteraction?.id;
    }

    menu: any = {};

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, menu: any, info: any) => {
                    if (typeof active === "boolean") {
                        this.menu = menu;
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active, info);
                    } else this.layerInteration(active);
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
                    this.mapId = this.paramInteraction?.mapId;
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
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
        this.destroyed = true;
        this.layerVisible = false;
        this.$popup.close(this.partsPopup?.id);
        this.clear();
    }

    onSelected(item: any) {
        if (this.themeStyle === "shallow") {
            this.onShallowSelected(item);
            return;
        }
        const { parts, region } = item;
        this.clear();
        if (parts instanceof Array) {
            if (!parts || parts.length === 0) {
                return;
            }
            this.multiCount = parts.filter((part: PartsLayerInfo) => part.geomType === 1).length;
            const self = this;
            parts.forEach((p: PartsLayerInfo) => {
                self.showParts(p, region);
            });
        } else {
            this.showParts(parts, region);
        }
    }

    onClose() {
        this.isShow = false;
        this.layerVisible = false;
        this.clear();
        let infoWinId = "parts-info-window-uu-xuanzang-id";
        this.emap.hideInfoWindowEx(infoWinId);
        if (this.menu?.id) this.$bus.$emit(this.menu?.id, this.id, false); // 兼容旧版
        this.layerStateChange(this.id, false);
    }

    showPopup(item: any) {
        const { type, data } = item;
        if (this.interactionList.length > 0) {
            this.interactionList.forEach(item => {
                this.$popup.close(item.id);
            });
            this.interactionList = [];
        }
        let popupList = this.getPopupList(data, type);
        forEach(popupList, item => {
            this.interactionList.push(item.id);
        });
        this.interactionList = popupList;
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));
        let componentList = this.getComponentList(data, type);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    @Emit("layerStateChange")
    layerStateChange(id: string, state: boolean) {
        return {
            id,
            state,
            type: "LAYER"
        };
    }

    @Emit("queryStateChage")
    queryStateChage(state: boolean) {
        return state;
    }

    loadDataState(state: boolean) {
        if (!this.layerLoadingEnable || this.layerLoading === state) {
            return;
        }
        this.layerLoading = state;
        this.queryStateChage(state);
    }
    onCancel() {
        this.clear();
    }

    get mapBaseInfo() {
        return this.emap?.baseInfo;
    }

    get xzServerUrl() {
        return resolveXuanzangServerUrl(this.emap?.baseInfo?.serverURL);
    }

    get frontUrl() {
        return this.emap?.baseInfo?.frontUrl;
    }

    get sceneId() {
        return this.emap?.baseInfo?.sceneId;
    }

    getImgSize(url: string) {
        return new Promise((resolve, reject) => {
            let img: any = new Image();
            img.onload = function() {
                resolve({ width: img.width, height: img.height });
                img = null;
            };
            img.onerror = function() {
                resolve({ width: 0, height: 0 });
                img = null;
            };
            img.src = url;
        });
    }

    // 通过玄藏后端接口查询数据
    async getPartsData(options: { phyLayerId: number | string; keyField?: string; keyFieldValues?: any; where?: string; subUniqueCode?: string }, geomType: number = 1) {
        const { phyLayerId, keyField, keyFieldValues, subUniqueCode } = options;
        let params: any = {
            phyLayerId,
            outFields: [this.partPrimaryKey],
            pgEnable: this.pgEnable,
            whereStr: JSON.stringify(this.filterCondition)
        };
        if (keyField && keyFieldValues) {
            params = { ...params, keyField, keyFieldValues };
        }
        const res: any = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/event/execquerytask`), params);
        if (res.hasError) return [];
        const data = Array.isArray(res.result) ? res.result : [];

        const symbolUrl = cleanUrl(`${this.frontUrl}/symbol/${subUniqueCode}.png`);
        //验证图标是否可查询
        const size: any = await this.getImgSize(symbolUrl);

        const isSymbolExit = !!(size.width || size.height);
        let dataList: any = data;
        if (geomType === 1) {
            dataList = data.map((feature: any) => {
                return {
                    attributes: feature.attributes || {},
                    objectID: feature.objectID ?? feature.attributes?.[this.partPrimaryKey],
                    symbolType: -1,
                    symbolUrl: isSymbolExit ? symbolUrl : cleanUrl(`${this.frontUrl}/symbol/20100.png`),
                    scale: 0.5,
                    x: feature.geometry.x,
                    y: feature.geometry.y
                };
            });
        }
        return dataList;
    }

    //加载点部件
    async loadPointParts(part: any, region: any, partsData: any = null) {
        const revision = this.requestRevision;
        this.startPartLoad();
        try {
            const { geomType, phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
            const clickCallback = (e: any, pixel?: any, coordinate?: any, clusterSize?: number) => {
                if (this.destroyed || revision !== this.requestRevision) return;
                const point = this.getPointClickData(e, coordinate, clusterSize);
                if (!point) return;
                const info = {
                    ...point,
                    phyLayerID: point.phyLayerID ?? phyLayerID,
                    subUniqueCode: point.subUniqueCode ?? subUniqueCode,
                    subTypeName: point.subTypeName ?? subTypeName,
                    mainUniqueCode: point.mainUniqueCode ?? mainUniqueCode,
                    mainTypeName: point.mainTypeName ?? mainTypeName,
                    layerName: this.layerName,
                    clearLayerSelectStyle: true,
                    partPrimaryKey: this.partPrimaryKey,
                    pgEnable: this.pgEnable
                };
                this.clickCb(info);
            };

            const { regionKeyFieldList: regionKeyFieldListSeting, initailCenterZoom } = this.developerSetting;

            const clusterStyle = this.clusterStyle;
            const clusterOption = {
                clusterType: 0,
                ...clusterStyle,
                style: { url: clusterStyle.symbol?.url ? getPicUrl(clusterStyle.symbol.url) : undefined },
                ...(this.isMapv26 ? { labelStyle: { type: "text", xoffset: clusterStyle.labelXOffset, yoffset: clusterStyle.labelYOffset, font: clusterStyle.labelFont } } : {})
            };
            const pointConfig = this.customConfig(subUniqueCode) ? this.customConfig(subUniqueCode) : this.wPartDefaultConfig?.pointConfig;
            const drawOptions = {
                iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
                altitude: pointConfig?.altitude?.altitude
            };

            const queryParam: any = {
                phyLayerId: phyLayerID,
                subUniqueCode
            };
            if (region) {
                const currentFieldList = regionKeyFieldListSeting || regionKeyFieldList;
                const regionKeyField = currentFieldList[region.regionType - 1];
                queryParam.keyField = regionKeyField;
                queryParam.keyFieldValues = [region.regionCode];
            }

            const zoom = !initailCenterZoom ? false : true;
            if (!partsData) {
                // 从玄藏的接口获取数据
                try {
                    partsData = await this.getPartsData(queryParam);
                } catch (error) {
                    console.error("查询点部件失败", error);
                    partsData = [];
                }
            }
            if (this.destroyed || revision !== this.requestRevision) return;
            //点部件
            const options = {
                onlyGetData: true, // 只返回数据，绘制逻辑由组件内执行
                geomType: geomType,
                drawParam: {
                    tagName: this.layerName,
                    clusterOption: this.themeStyle === "shallow" ? null : clusterOption, //浅色模式不聚类
                    clickCallback: debounce(clickCallback, 200),
                    layerName: this.layerName,
                    drawOptions: drawOptions
                },
                subTypeName: subTypeName,
                subUniqueCode: subUniqueCode,
                phyLayerID,
                mainUniqueCode,
                mainTypeName,
                zoom
            };
            if (this.themeStyle === "deep") {
                await this.cachePointData(partsData || [], options);
            } else {
                await this.shallowCachePointData(partsData || [], options, part);
            }
        } finally {
            this.finishPartLoad(revision);
        }
    }

    getPointClickData(e: any, coordinate?: any, clusterSize?: number) {
        const feature = e?.[0];
        if (!feature || feature.childs || (this.isMapv26 && (clusterSize || 0) > 1)) return null;
        const position = this.isMapv26 ? (Array.isArray(coordinate) ? { x: coordinate[0], y: coordinate[1] } : {}) : e?.[1] || {};
        const { _partsObjectID, ...point } = feature;
        return { ...point, ...feature.attributes, ...position, objectID: _partsObjectID ?? feature.objectID ?? feature.attributes?.[this.partPrimaryKey] };
    }

    getGeometryClickData(eventOrData: any, data?: any) {
        if (typeof eventOrData === "string" && eventOrData !== "locateFeatureByIDsCallback") return null;
        const event = typeof eventOrData === "string" ? data : eventOrData;
        return Array.isArray(event) && event[0] ? event : null;
    }

    mapPointIds(data: any[]) {
        const counts = new Map<string, number>();
        data.forEach(point => {
            const key = String(point.objectID ?? point.id);
            counts.set(key, (counts.get(key) || 0) + 1);
        });
        const used = new Set(data.map(point => String(point.objectID ?? point.id)));
        return data.map((point, index) => {
            if ((counts.get(String(point.objectID ?? point.id)) || 0) < 2) return point;
            let id = `${this.layerName}:parts:${index}`;
            while (used.has(id)) id += ":";
            used.add(id);
            return { ...point, _partsObjectID: point.objectID ?? point.id, objectID: id };
        });
    }

    async drawPointData(data: any[], options: any) {
        const revision = this.requestRevision;
        this.lastPointOptions = options;
        const success = await this.queueLayerDraw(revision, this.layerName, () => {
            if (!this.isMapv26) return this.emap.drawParts(options, this.mapPointIds(data));
            return this.emap.showMultiObjectCurrentPosition(
                this.mapPointIds(data),
                options.zoom,
                true,
                null,
                null,
                null,
                this.layerName,
                options.drawParam.clickCallback,
                null,
                options.drawParam.clusterOption,
                false,
                this.layerName,
                null,
                {}
            );
        });
        if (!this.destroyed && revision === this.requestRevision) this.layerInit.pointLayer = success;
        return success;
    }

    async loadLineOrPlogyn(part: any, region: any) {
        const revision = this.requestRevision;
        this.startPartLoad();
        try {
            const layerNameCache = this.geometryLayerName(part.geomType, part);
            const { geomType, phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
            let style: any = this.getLineOrPlogynStyle(geomType, subUniqueCode),
                hStyle = {
                    color: "rgba(255, 0, 0, 0.5)",
                    width: "2px",
                    style: "solid",
                    cap: "round",
                    join: "round",
                    outlineColor: "red",
                    outlineWidth: "1px",
                    outlineStyle: "solid",
                    outlineCap: "round",
                    outlineJoin: "round"
                };
            const { cluster, regionKeyFieldList: regionKeyFieldListSeting, initailCenterZoom } = this.developerSetting;

            const queryParam: any = {
                phyLayerId: phyLayerID,
                subUniqueCode
            };
            if (region) {
                const currentFieldList = regionKeyFieldListSeting || regionKeyFieldList;
                const regionKeyField = currentFieldList[region.regionType - 1];
                queryParam.keyField = regionKeyField;
                queryParam.keyFieldValues = [region.regionCode];
            }

            let partsData: any[] = [];
            try {
                partsData = (await this.getPartsData(queryParam, geomType)) || [];
            } catch (error) {
                console.error("查询线面部件失败", error);
            }
            if (this.destroyed || revision !== this.requestRevision) return;
            if (partsData.length === 0) {
                if (this.themeStyle === "shallow") await this.completeShallowPartLoad();
                return;
            }

            const clickCallback = (eventOrData: any, data?: any) => {
                if (this.destroyed || revision !== this.requestRevision) return;
                const e = this.getGeometryClickData(eventOrData, data);
                if (!e) return;
                const info = {
                    ...e[0],
                    x: e?.[3]?.[0],
                    y: e?.[3]?.[1],
                    phyLayerID,
                    subUniqueCode,
                    subTypeName,
                    mainUniqueCode,
                    mainTypeName,
                    layerName: layerNameCache,
                    clearLayerSelectStyle: true,
                    partPrimaryKey: this.partPrimaryKey,
                    pgEnable: this.pgEnable
                };
                this.clickCb(info);
            };

            let partStyle = {
                ...style,
                type: "simple-line"
            };
            let parthStyle: any = {
                ...hStyle,
                type: "simple-line"
            };

            if (geomType === 3) {
                partStyle = {
                    type: "simple-fill",
                    color: style.color,
                    style: style.style,
                    outline: {
                        color: style.outlineColor,
                        width: style.outlineWidth,
                        style: style.outlineStyle,
                        cap: style.outlineCap,
                        join: style.outlineJoin
                    }
                };
                parthStyle = {
                    type: "simple-fill",
                    color: hStyle.color,
                    style: hStyle.style,
                    outline: {
                        // autocasts as new SimpleLineSymbol()
                        color: hStyle.outlineColor,
                        width: hStyle.outlineWidth,
                        style: hStyle.outlineStyle,
                        cap: hStyle.outlineCap,
                        join: hStyle.outlineJoin
                    }
                };
            }

            const params = [
                partsData,
                geomType === 3 ? "ploygon" : "ployline",
                layerNameCache,
                partStyle,
                parthStyle,
                true,
                null,
                null,
                null,
                null,
                true,
                true,
                {
                    layerId: layerNameCache
                },
                layerNameCache,
                clickCallback
            ];

            if (this.isMapv26 && !this.geometryLayerNames.includes(layerNameCache)) this.geometryLayerNames.push(layerNameCache);
            await this.queueLayerDraw(revision, layerNameCache, () => this.emap.locateFeatureByCoords(...params));
            if (!this.destroyed && revision === this.requestRevision && this.themeStyle === "shallow") {
                await this.completeShallowPartLoad();
            }
        } finally {
            this.finishPartLoad(revision);
        }
    }

    getLineOrPlogynStyle(geomType: number, subUniqueCode: any) {
        const customConfig: any = this.customConfig(subUniqueCode);
        let style: any = {};
        if (geomType == 2) {
            const polylineConfig = customConfig ? customConfig : this.wPartDefaultConfig?.polylineConfig;
            style = polylineConfig
                ? {
                      style: polylineConfig?.lineStyleLabel?.lineStyle,
                      color: polylineConfig?.lineColorLabel?.lineColor,
                      width: polylineConfig?.lineWidthLabel?.lineWidth,
                      cap: polylineConfig?.lineSidePointLabel?.lineSidePoint,
                      join: polylineConfig?.lineTurnPointLabel?.lineTurnPoint
                  }
                : defaultPolylineStyle;
        }
        if (geomType == 3) {
            const polygonConfig = customConfig ? customConfig : this.wPartDefaultConfig?.polygonConfig;
            style = polygonConfig
                ? {
                      style: this.fillTypes[polygonConfig?.pfillStyleLabel?.pfillStyle],
                      color: polygonConfig?.pfillColorLabel?.pfillColor,
                      outlineStyle: polygonConfig?.plineStyleLabel?.plineStyle,
                      outlineColor: polygonConfig?.plineColorLabel?.plineColor,
                      outlineWidth: polygonConfig?.plineWidthLabel?.plineWidth,
                      outlineCap: polygonConfig?.plineSidePointLabel?.plineSidePoint,
                      outlineJoin: polygonConfig?.plineTurnPointLabel?.plineTurnPoint
                  }
                : defaultPolygonStyle;
        }
        return style;
    }

    showParts(part: PartsLayerInfo, region: any) {
        const { geomType, subUniqueCode } = part;
        this.geomTypeCache = geomType;
        this.getFilterString(subUniqueCode);
        if (geomType == 1) this.loadPointParts(part, region);
        else this.loadLineOrPlogyn(part, region);
    }

    cachePointData(dataList: any, options: any) {
        this.lastPointOptions = options;
        const queryData = dataList.map((item: any) => {
            return {
                value: 1,
                ...item,
                ...this.pointSizeFields(options),
                phyLayerID: options.phyLayerID,
                subUniqueCode: options.subUniqueCode,
                subTypeName: options.subTypeName,
                mainUniqueCode: options.mainUniqueCode,
                mainTypeName: options.mainTypeName
            };
        });
        this.pointPartsDataCache = this.pointPartsDataCache.concat(queryData);
        this.drawCount += 1;
        if (this.drawCount === this.multiCount) {
            if (this.pointPartsShowType === "heatmap") {
                // 调用热力接口
                return this.showHeatImage();
            } else {
                return this.drawPointData(this.pointPartsDataCache, options);
            }
        }
    }

    // mapv26 支持单点尺寸，保留同层聚类，避免混选小类互相覆盖。
    pointSizeFields(options: any) {
        if (!this.isMapv26) return {};
        const iconSize = options.drawParam?.drawOptions?.iconSize || {};
        const width = Number(iconSize.width);
        const height = Number(iconSize.height);
        return {
            iconWidth: Number.isFinite(width) && width > 0 ? width : undefined,
            iconHeight: Number.isFinite(height) && height > 0 ? height : undefined
        };
    }

    async showHeatImage() {
        const revision = this.requestRevision;
        this.heatMapLoading = true;
        this.refreshLoading();
        const { heatMapOptions } = this.developerSetting;
        const option: any = {
            xField: "x",
            yField: "y",
            valueField: "value",
            zoom: true,
            gradient: {
                "1": "rgba(208,2,27, 0.2)",
                "0.2": "rgba(74,144,226, 0.2)",
                "0.4": "rgba(126,211,33, 0.2)",
                "0.6": "rgba(248,231,28, 0.2)",
                "0.8": "rgba(245,166,35, 0.2)"
            },
            ...heatMapOptions,
            id: this.heatMapLlayerName
        };
        option.loadCallBack = () => {
            if (this.destroyed || revision !== this.requestRevision) return;
            this.heatMapLoading = false;
            this.syncLayerVisibility(this.heatMapLlayerName);
            this.refreshLoading();
        };
        if (typeof this.sort === "number") option.order = this.sort * 10;
        let hmdata = { min: heatMapOptions?.min || 0, max: heatMapOptions?.max || 0, data: this.pointPartsDataCache };
        const success = await this.queueLayerDraw(revision, this.heatMapLlayerName, () => this.emap.addHeatMap(hmdata, option));
        if (!this.destroyed && revision === this.requestRevision) {
            this.layerInit.heatMapLayer = success;
            if (!success) this.heatMapLoading = false;
            this.refreshLoading();
        }
    }

    changeShowType(msg: { type: "point" | "heatmap" | "cluster"; only: boolean }) {
        const { type, only } = msg;
        if (this.themeStyle === "shallow") {
            this.onShallowTypeChange(type, only);
            return;
        }
        if (this.pointPartsShowType === type) {
            return;
        }
        this.pointPartsShowType = type;
        if (type !== "heatmap") this.heatMapLoading = false;
        if (this.pointPartsDataCache.length === 0) {
            return;
        }
        if (type !== "heatmap") {
            this.syncLayerVisibility(this.heatMapLlayerName);
            if (this.layerInit.pointLayer && !this.isMapv26) {
                this.syncLayerVisibility(this.layerName);
                return;
            }
            if (this.isMapv26) this.queueLayerRemoval([this.layerName]);
            if (this.lastPointOptions) this.drawPointData(this.pointPartsDataCache, this.lastPointOptions);
        } else {
            this.syncLayerVisibility(this.layerName);
            if (this.layerInit.heatMapLayer) {
                this.syncLayerVisibility(this.heatMapLlayerName);
                return;
            }
            this.showHeatImage();
        }
    }

    getStyle(config: any) {
        if (!config || !config.configuration) return {};
        let { layerTreeStyle } = reduceConfig(config.configuration);
        const { selectedPromptBtn, buttonText } = this.developerSetting;
        let { offsetX, offsetY, width, height, mapId, themeStyle } = layerTreeStyle;
        if (this.mapId) mapId = this.mapId; //被动点击mapId修改

        let partsPanelStyle = layerTreeStyle?.partAdvancedStyle?.WPartTreeConfig?.partsPanelStyle;
        // 添加部件图层时初始化面板，保证面板位置配置生效
        if (!partsPanelStyle || !this.themeMatchStyle(themeStyle, partsPanelStyle)) {
            partsPanelStyle = getDefaultPanelStyle(themeStyle);
        }
        // 兼容老版部件图层，没有新增的参数
        if (!partsPanelStyle.searchBar) {
            partsPanelStyle.searchBar = getDefaultPanelStyle(themeStyle).searchBar;
            partsPanelStyle.layerSelectionBar = getDefaultPanelStyle(themeStyle).layerSelectionBar;
        }
        let showPartNum = true;
        if ((Array.isArray(this.filterCondition) && this.filterCondition.length > 0) || (Array.isArray(this.filterArray) && this.filterArray.some((item: any) => item?.filterCondition?.length > 0)))
            showPartNum = false;
        return {
            ...partsPanelStyle,
            offsetX,
            offsetY,
            width,
            height,
            mapId,
            showPartNum,
            selectedPromptBtn,
            themeStyle,
            bottomBtns: buttonText?.style
        };
    }

    themeMatchStyle(themeStyle: string, style: any) {
        if (themeStyle === "shallow" && !style.mainSubBgColor) {
            return false;
        }

        if (themeStyle === "deep" && style.mainSubBgColor) {
            return false;
        }
        return true;
    }

    getFilterString(subUniqueCode: any) {
        this.filterCondition = this.paramInteraction?.filterCondition || [];
        this.filterArray = this.paramInteraction?.filterArray;
        const filterArray = this.filterArray;
        if (filterArray) {
            if (this.filterArray == "filterArray") this.filterArray = [];
            for (let i = 0, len = filterArray.length; i < len; i++) {
                let filterItem = filterArray[i];
                let layerId = filterItem.layerId;
                let layerFilterCondition = filterItem.filterCondition;
                if (subUniqueCode == layerId && layerFilterCondition?.length > 0) {
                    this.filterCondition = this.filterCondition.concat(layerFilterCondition);
                }
            }
        }
    }

    customConfig(subUniqueCode: any) {
        const wPartCustomConfig = this.infoData?.WPartCustomConfig;
        return wPartCustomConfig && wPartCustomConfig[subUniqueCode];
    }

    clear() {
        this.requestRevision++;
        this.clickRevision++;
        this.unbindCountHover();
        this.queueLayerRemoval([this.lineLayerName, ...(this.isMapv26 ? [this.polygonLayerName, ...this.geometryLayerNames] : []), this.layerName, this.heatMapLlayerName]);
        this.geometryLayerNames = [];
        if (this.themeStyle === "shallow") this.clustermouseOutCb();
        let infoWinId = "parts-info-window-uu-xuanzang-id";
        this.emap.hideInfoWindowEx(infoWinId);
        this.pointPartsDataCache = [];
        this.multiCount = 1;
        this.drawCount = 0;
        this.layerInit.pointLayer = false;
        this.layerInit.heatMapLayer = false;
        this.lastPointOptions = null;
        this.shallowCurrentSelect = null;
        this.backLayerCount = 0;
        this.pendingPartLoads = 0;
        this.pendingRenders = 0;
        this.heatMapLoading = false;
        this.loadDataState(false); //隐藏加载状态
    }

    // 加载统计数据
    async loadPartCountData(parts: PartsLayerInfo[], region: any) {
        const revision = this.requestRevision;
        if (!parts || parts.length === 0) {
            return;
        }
        // 最末级区划没有下一级统计，回退为散点，避免清空后无数据。
        if (region?.regionType >= 5) {
            this.pointPartsShowType = "point";
            this.shallowShowParts(parts, region);
            return;
        }
        let ids = parts.map((p: PartsLayerInfo) => {
            return p.phyLayerID;
        });
        let regionCode = -1;
        let keyField = 2;
        if (region) {
            keyField = region.regionType + 1;
            if (keyField < 2 || keyField > 5) {
                return;
            }
            regionCode = region.regionCode;
        }
        const params = {
            layerIDs: ids,
            regionCode: regionCode,
            // sceneUid: this.sceneId
            sceneUid: `eb9d918655c848079aa2105dc753e4bb`
        };
        this.startPartLoad();
        try {
            const res: any = await this.service.post(`${this.xzServerUrl}/unity/gis/stat/getsubregionstat`, params);
            if (res?.hasError || this.destroyed || revision !== this.requestRevision) return;
            await this.showPosition(res?.result || [], keyField);
        } catch (error) {
            console.error("查询部件统计失败", error);
        } finally {
            this.finishPartLoad(revision);
        }
    }

    // 浅色版展示数据
    shallowShowParts(parts: PartsLayerInfo[], region: any) {
        this.backLayerCount = parts.length;
        if (this.backLayerCount === 0) {
            return;
        }
        const { multiPartsQueryType } = this.developerSetting;
        if (multiPartsQueryType) {
            // 采用新的方式获取部件
            this.getPartsByInterface(parts, region);
        } else {
            parts.forEach((p: PartsLayerInfo) => {
                this.showParts(p, region);
            });
        }
    }

    // 新的获取部件展示方案
    async getPartsByInterface(parts: PartsLayerInfo[], region: any) {
        const revision = this.requestRevision;
        this.startPartLoad();
        const layerIds: number[] = [];
        parts.forEach((p: PartsLayerInfo) => {
            layerIds.push(<number>p.phyLayerID);
        });
        const params: any = {
            layerIds,
            partKeyField: this.partPrimaryKey
        };

        const regionType = <string>regionQueryParams.get(region?.regionType);
        if (regionType) params[regionType] = region?.regionCode;
        try {
            const res: any = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/datasource/queryfeatures`), params);
            if (!res?.result || res.hasError || this.destroyed || revision !== this.requestRevision) return;
            await this.showPartsByData(res.result, parts);
        } catch (error) {
            console.error("批量查询部件失败", error);
        } finally {
            if (!this.destroyed && revision === this.requestRevision) {
                this.backLayerCount = 0;
            }
            this.finishPartLoad(revision);
        }
    }

    // 部件优化后的上图逻辑（可在高级配置中配置相关的样式，为保持性能优化，暂不支持对单一部件设置不同的样式）
    async showPartsByData(partsData: any, parts: PartsLayerInfo[]) {
        if (!partsData || this.destroyed) return;
        const revision = this.requestRevision;
        const { multiPartsParams } = this.developerSetting;
        const { renderCanvas, symbolSize, lineStyle, planeStyle } = multiPartsParams;

        const clickCallback = (eventOrData: any, data?: any) => {
            if (this.destroyed || revision !== this.requestRevision) return;
            const e = this.getGeometryClickData(eventOrData, data);
            if (!e) return;
            const partItem = find(parts, (item: PartsLayerInfo) => String(item.phyLayerID) === String(e?.[0]?.phyLayerId ?? e?.[0]?.attributes?.phyLayerId));
            if (partItem) {
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = partItem;
                const info = {
                    ...e[0],
                    ...e[0]?.attributes,
                    x: e?.[3]?.[0],
                    y: e?.[3]?.[1],
                    phyLayerID,
                    subUniqueCode,
                    subTypeName,
                    mainUniqueCode,
                    mainTypeName,
                    layerName: e?.[2] || this.layerName,
                    clearLayerSelectStyle: true,
                    partPrimaryKey: this.partPrimaryKey,
                    pgEnable: this.pgEnable
                };
                this.clickCb(info);
            }
        };
        // 线部件上图
        const lineNormalStyle = { ...defaultPolylineStyle, ...(lineStyle.normal || {}) };
        const { color, width, style, cap, join } = lineNormalStyle;
        const lineHighlightStyle = { ...defaultPolylineStyle, ...(lineStyle.highlight || {}) };
        const { color: hColor, width: hWidth, style: hStyle, cap: hCap, join: hJoin } = lineHighlightStyle;
        const lineParams = [
            partsData.lines || [],
            "ployline",
            this.isMapv26 ? this.lineLayerName : this.layerName,
            {
                type: "simple-line",
                color: color || "blue",
                width: width || "2px",
                style: style || "solid",
                cap: cap || "round",
                join: join || "round"
            },
            {
                type: "simple-line",
                color: hColor || "red",
                width: hWidth || "2px",
                style: hStyle || "solid",
                cap: hCap || "round",
                join: hJoin || "round"
            },
            false, // zoom
            null, // keyField
            null, // labelField
            null, // labelStyle
            null, //randomColor
            renderCanvas, // renderCanvas
            true, // singleSelected
            {
                geometryType: "geojson",
                layerId: this.isMapv26 ? this.lineLayerName : this.layerName
            },
            this.isMapv26 ? this.lineLayerName : this.layerName,
            clickCallback // clickCallback
        ];
        await this.queueLayerDraw(revision, this.isMapv26 ? this.lineLayerName : this.layerName, () => this.emap.locateFeatureByCoords(...lineParams));
        if (this.destroyed || revision !== this.requestRevision) return;

        // 面部件
        const planeNormalStyle = { ...defaultPolygonStyle, ...(planeStyle.normal || {}) };
        const { style: pStyle, color: pColor, outlineStyle, outlineColor, outlineWidth, outlineCap, outlineJoin } = planeNormalStyle;
        const planeHighlightStyle = { ...defaultPolygonStyle, ...(planeStyle.highlight || {}) };
        const {
            style: phStyle,
            color: phColor,
            outlineStyle: hOutlineStyle,
            outlineColor: hOutlineColor,
            outlineWidth: hOutlineWidth,
            outlineCap: hOutlineCap,
            outlineJoin: hOutlineJoin
        } = planeHighlightStyle;
        const planeParams = [
            partsData.polygons || [],
            "ploygon",
            this.isMapv26 ? this.polygonLayerName : this.layerName,
            {
                type: "simple-fill",
                color: pColor || [51, 51, 204, 0.9],
                style: pStyle || "solid",
                outline: {
                    color: outlineColor || "blue",
                    width: outlineWidth || "1px",
                    style: outlineStyle || "solid",
                    cap: outlineCap || "round",
                    join: outlineJoin || "round"
                }
            },
            {
                type: "simple-fill",
                color: phColor || [51, 51, 204, 0.9],
                style: phStyle || "solid",
                outline: {
                    color: hOutlineColor || "blue",
                    width: hOutlineWidth || "1px",
                    style: hOutlineStyle || "solid",
                    cap: hOutlineCap || "round",
                    join: hOutlineJoin || "round"
                }
            },
            false, // zoom
            null, // keyField
            null, // labelField
            null, // labelStyle
            null, //randomColor
            renderCanvas, // renderCanvas
            true, // singleSelected
            {
                geometryType: "geojson",
                layerId: this.isMapv26 ? this.polygonLayerName : this.layerName
            },
            this.isMapv26 ? this.polygonLayerName : this.layerName,
            clickCallback // clickCallback
        ];
        await this.queueLayerDraw(revision, this.isMapv26 ? this.polygonLayerName : this.layerName, () => this.emap.locateFeatureByCoords(...planeParams));
        if (this.destroyed || revision !== this.requestRevision) return;

        // 点部件上图
        const drawOptions = {
            iconSize: { width: 10, height: 10, ...(symbolSize || {}) },
            altitude: 0
        };
        const pointClick = (e: any, pixel?: any, coordinate?: any, clusterSize?: number) => {
            if (this.destroyed || revision !== this.requestRevision) return;
            const point = this.getPointClickData(e, coordinate, clusterSize);
            if (!point) return;
            const partItem = find(parts, (item: PartsLayerInfo) => String(item.phyLayerID) === String(point.phyLayerId ?? point.phyLayerID));
            if (partItem) {
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = partItem;
                const info = {
                    ...point,
                    phyLayerID,
                    subUniqueCode,
                    subTypeName,
                    mainUniqueCode,
                    mainTypeName,
                    layerName: this.layerName,
                    clearLayerSelectStyle: true,
                    partPrimaryKey: this.partPrimaryKey,
                    pgEnable: this.pgEnable
                };
                this.clickCb(info);
            }
        };
        const param = [
            this.mapPointIds(partsData.points || []),
            true,
            false,
            null,
            null,
            renderCanvas, // renderCanvas
            this.layerName,
            debounce(pointClick, 200), // clickCallback
            null, // mouseOverCallback
            null, // clusterOption
            false,
            this.layerName,
            null,
            this.isMapv26 ? { iconWidth: drawOptions.iconSize.width, iconHeight: drawOptions.iconSize.height } : drawOptions
        ];
        if (this.pointPartsShowType === "heatmap") {
            this.pointPartsDataCache = (partsData.points || []).map((point: any) => ({ ...point, value: 1 }));
            await this.showHeatImage();
        } else {
            const success = await this.queueLayerDraw(revision, this.layerName, () => this.emap.showMultiObjectCurrentPosition(...param));
            if (!this.destroyed && revision === this.requestRevision) this.layerInit.pointLayer = success;
        }
    }

    // 浅色版选择
    onShallowSelected(item: any) {
        const { parts, region, visible } = item;
        if (visible === false) {
            this.clear();
            this.shallowCurrentSelect = { parts, region };
            return;
        }
        this.clear(); // 这步会清空shallowCurrentSelect
        this.shallowCurrentSelect = { parts, region };
        if (this.pointPartsShowType === "cluster") {
            this.loadPartCountData(parts, region);
        } else {
            this.shallowShowParts(parts, region);
        }
    }

    // 浅色图层type切换,only只切换类型，不执行后续逻辑
    onShallowTypeChange(type: "point" | "heatmap" | "cluster", only = false) {
        if (this.pointPartsShowType === type) {
            return;
        }
        this.pointPartsShowType = type;
        if (only || !this.shallowCurrentSelect) {
            return;
        }
        this.onShallowSelected(this.shallowCurrentSelect);
    }

    // 浅色模式缓存数据
    shallowCachePointData(dataList: any, options: any, part: any) {
        dataList.forEach((item: any) => {
            Object.assign(item, this.pointSizeFields(options));
            item.phyLayerID = part.phyLayerID;
            item.subTypeName = part.subTypeName;
            item.subUniqueCode = part.subUniqueCode;
            item.mainUniqueCode = part.mainUniqueCode;
            item.mainTypeName = part.mainTypeName;
        });
        if (this.pointPartsDataCache.length === 0) {
            this.pointPartsDataCache = dataList;
        } else {
            this.pointPartsDataCache = this.pointPartsDataCache.concat(dataList);
        }
        this.lastPointOptions = options;
        return this.completeShallowPartLoad();
    }

    // 点、线、面共用完成入口，最后返回的请求负责绘制缓存点位。
    async completeShallowPartLoad() {
        this.backLayerCount--;
        if (this.backLayerCount !== 0) return;
        const options = this.lastPointOptions;
        if (options) {
            const revision = this.requestRevision;
            const clickCallback = (e: any, pixel?: any, coordinate?: any, clusterSize?: number) => {
                if (this.destroyed || revision !== this.requestRevision) return;
                const point = this.getPointClickData(e, coordinate, clusterSize);
                if (!point) return;
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = point;
                const info = {
                    ...point,
                    phyLayerID,
                    subUniqueCode,
                    subTypeName,
                    mainUniqueCode,
                    mainTypeName,
                    layerName: this.layerName,
                    clearLayerSelectStyle: true,
                    partPrimaryKey: this.partPrimaryKey,
                    pgEnable: this.pgEnable
                };
                this.clickCb(info);
            };
            options.drawParam.clickCallback = debounce(clickCallback, 200);
            await this.drawPointData(cloneDeep(this.pointPartsDataCache), options);
        }
        this.refreshLoading();
    }
    // 展示统计点位
    async showPosition(data: any, keyField: number | string) {
        const revision = this.requestRevision;
        const { partsCountsStyle } = this.developerSetting;
        let symbolUrl = "point.png";
        let scale = 1;
        let mouseOverScale = 1.2;
        let labelStyle = {
            type: "text",
            color: [255, 255, 255, 1],
            yoffset: 0,
            xoffset: 0,
            font: {
                family: "Arial",
                size: 10
            }
        };
        if (partsCountsStyle) {
            if (partsCountsStyle.symbolUrl) {
                symbolUrl = getPicUrl(partsCountsStyle.symbolUrl);
            }
            if (partsCountsStyle.scale > 0) {
                scale = partsCountsStyle.scale;
            }
            if (partsCountsStyle.labelStyle) {
                labelStyle = merge(labelStyle, partsCountsStyle.labelStyle);
            }
            if (partsCountsStyle.mouseOverScale) {
                mouseOverScale = partsCountsStyle.mouseOverScale;
            }
        }
        const featureCache: any[] = [];
        for (const item of data) {
            const regionCount: any = {};
            item.subTypeStatInfos.map((subInfo: any) => {
                regionCount[subInfo.subTypeName] = subInfo.num;
            });
            featureCache.push({
                x: Number(item.coordinateX),
                y: Number(item.coordinateY),
                count: item.total,
                regionCount: regionCount,
                regionName: item.regionName,
                regionCode: item.regionCode ?? item.code
            });
        }
        const features: any[] = [];
        let obgId = 0;
        for (const item of featureCache) {
            let scaleCache = scale;
            if (partsCountsStyle?.scaleArray) {
                for (let k in partsCountsStyle.scaleArray) {
                    if (item.count >= Number(k)) {
                        scaleCache = partsCountsStyle.scaleArray[k];
                    }
                }
            }
            const info = {
                x: item.x,
                y: item.y,
                regionCount: item.regionCount,
                regionName: item.regionName,
                regionCode: item.regionCode,
                regionType: keyField,
                objectID: obgId,
                symbolType: -1,
                hSymbolType: -1,
                scale: scaleCache,
                symbolUrl,
                labelStyle: {
                    ...labelStyle,
                    type: "text",
                    text: item.count,
                    yoffset: labelStyle.yoffset * scaleCache,
                    xoffset: labelStyle.xoffset * scaleCache
                }
            };
            obgId++;
            features.push(info);
        }
        const zoom = true;
        const hasHover = true;
        const options = { singleSelected: true, mouseOverScale };
        await this.queueLayerDraw(revision, this.layerName, async () => {
            const layer = await this.emap.showMultiObjectCurrentPosition(
                features,
                zoom,
                true,
                null,
                null,
                null,
                this.layerName,
                this.clusterClickCb,
                this.clustermouseOverCb,
                null,
                hasHover,
                this.layerName,
                this.clustermouseOutCb,
                options
            );
            if (this.isMapv26 && !this.destroyed && revision === this.requestRevision) this.bindCountHover(layer, revision);
            return layer;
        });
    }

    // mapv26 的旧位置参数未接入悬浮回调，使用实际图层命中检测。
    bindCountHover(layer: any, revision: number) {
        this.unbindCountHover();
        const map = this.emap.getMapInstance?.();
        if (!map || !layer) return;
        let hovered: any = null;
        const leave = () => {
            if (hovered) this.clustermouseOutCb();
            hovered = null;
        };
        const move = (event: any) => {
            if (this.destroyed || revision !== this.requestRevision || !this.isLayerVisible || this.pointPartsShowType !== "cluster" || !layer.getVisible() || event.dragging) {
                leave();
                return;
            }
            const feature = map.forEachFeatureAtPixel(event.pixel, (item: any, hitLayer: any) => (hitLayer === layer ? item : undefined));
            if (feature === hovered) return;
            leave();
            const data = feature?.get("data");
            if (data) {
                hovered = feature;
                this.clustermouseOverCb([data]);
            }
        };
        const viewport = map.getViewport();
        map.on("pointermove", move);
        viewport.addEventListener("mouseleave", leave);
        this.resetCountHover = leave;
        this.countHoverCleanup = () => {
            map.un("pointermove", move);
            viewport.removeEventListener("mouseleave", leave);
            leave();
        };
    }

    unbindCountHover() {
        this.countHoverCleanup?.();
        this.countHoverCleanup = null;
        this.resetCountHover = null;
    }

    clusterClickCb(info: any) {
        this.$bus.$emit("cluster-region-click", info[0]);
    }

    clustermouseOverCb(featureInfo: any) {
        let data = { ...featureInfo[0] };
        const regionCount = data.regionCount;
        let content = '<div class="part-custom-info">' + '<div class="part2d-info-content">' + `<div class="title-region-name ellipsis">${data.regionName}</div><div class="parts-region-content">`;
        for (let key in regionCount) {
            const value = regionCount[key];
            content +=
                `<div class="content-bar" style="margin-top:8px">` +
                `<label class="sub-name-label ellipsis" style="color: #4D4B65;">${key}</label>:` +
                `<label class="sub-count-label ellipsis" style="color: #0095A2;">${value}</label>` +
                "</div>";
        }
        content += "</div></div>" + '<div class="triangle"></div>' + "</div>";
        const offset = this.developerSetting?.clusterPopupOffset;
        const param = {
            id: "parts-shallow-info",
            x: data.x,
            y: data.y,
            title: "",
            size: { width: 208 },
            options: {
                offsetY: offset?.y || 10,
                offsetX: offset?.x || -5
            },
            content: content
        };
        this.emap.showInfoWindowEx(param);
    }

    clustermouseOutCb() {
        this.emap.hideInfoWindowEx("parts-shallow-info");
    }

    onRegionSelected(region: any) {
        if (this.regionChangePops.length > 0) {
            this.regionChangePops.forEach(item => {
                this.$popup.close(item.id);
            });
            this.regionChangePops = [];
        }
        let popupList = this.getPopupList(region, "regionChange");
        this.regionChangePops = popupList;
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(region, item), getstringifyPara(region, item)));
        let componentList = this.getComponentList(region, "regionChange");
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(region, item)));
    }

    get infoData() {
        if (!this.config || !this.config.configuration) return {};
        let { layerTreeStyle } = reduceConfig(this.config.configuration);
        return layerTreeStyle?.partAdvancedStyle;
    }

    get wPartDefaultConfig() {
        return this.infoData?.WPartDefaultConfig;
    }

    get partsPanelStyle() {
        if (!this.config) return;

        return this.config && this.getStyle(this.config);
    }

    get themeStyle() {
        return this.partsPanelStyle?.themeStyle || "deep";
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    geometryLayerName(geomType: number, part?: PartsLayerInfo) {
        if (!this.isMapv26) return this.themeStyle === "deep" ? this.layerName : this.lineLayerName;
        const name = geomType === 3 ? this.polygonLayerName : this.lineLayerName;
        return part ? `${name}-${encodeURIComponent(JSON.stringify([part.phyLayerID, part.subUniqueCode]))}` : name;
    }

    get lineLayerName() {
        return `wukong-${this.id}-line`;
    }

    get polygonLayerName() {
        return `wukong-${this.id}-polygon`;
    }

    get heatMapLlayerName() {
        return `wukong-${this.id}-parts-heatmap`;
    }

    mounted() {
        this.layerLoadingEnable = this.developerSetting?.layerLoadingEnable || false;
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PartsXZ2d.staticData = data;
PartsXZ2d.staticConfig = settings;
PartsXZ2d.staticInteraction = interaction;
PartsXZ2d.getConfigs = getConfigs;

export default PartsXZ2d;
