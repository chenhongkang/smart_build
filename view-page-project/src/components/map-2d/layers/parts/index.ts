import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import { cloneDeep, debounce, filter, find, forEach, isFunction, merge, mergeWith } from "lodash-es";
import { getConfigs, updateConfigData } from "./utils/get-config";
import { reduceConfig, getInteraction, getmappingPara, getstringifyPara, getPicUrl } from "@/common/utils/function";
import WPartsPanel, { getDefaultPanelStyle } from "@/components/wukong/map/part-advanced-style/components/parts-panel";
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
class Parts2d extends Vue {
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
    filterString: any = "";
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
            this.$popup.close("parts-panel-2d");
        }
    }

    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer?.code;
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
            customizeRequest,
            resetButtonEnable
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
            id: "parts-panel-2d",
            isForever: true,
            renderComponent: {
                props: {
                    is: WPartsPanel,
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
                        customizeRequest,
                        resetButtonEnable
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
    emitInteration(info: any) {
        this.emap.queryFeature(
            {
                layerID: info?.phyLayerID,
                featureIds: info?.OBJECTID,
                outGeometry: false
            },
            (res: any) => {
                const data = { ...info, ...(res[0].attributes || {}) };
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
        );
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.themeStyle === "shallow") {
            this.emap.showLayer(this.lineLayerName);
        }
        if (this.geomTypeCache === 1) {
            if (this.pointPartsShowType === "heatmap") {
                this.emap.showLayer(this.heatMapLlayerName);
                return;
            }
        }
        this.emap.showLayer(this.layerName);
    }

    hideActiveLayer() {
        this.emap.hideLayer(this.heatMapLlayerName);
        this.emap.hideLayer(this.layerName);
        if (this.themeStyle === "shallow") {
            this.emap.hideLayer(this.lineLayerName);
            this.clustermouseOutCb();
        }
        this.backLayerCount = 0;
        this.loadDataState(false); //隐藏加载状态
        let infoWinId = "parts-info-window-uu-id";
        this.emap.hideInfoWindowEx(infoWinId);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean, info?: any) {
        this.isShow = active;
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
        this.showActiveLayer();
    }
    layerHide() {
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
                    this.filterString = this.paramInteraction?.filterString;
                    this.filterArray = this.paramInteraction?.filterArray;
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
            this.multiCount = parts.length;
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
        this.clear();
        let infoWinId = "parts-info-window-uu-id";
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

    //加载点部件
    loadPointParts(part: any, where: string, region: any, partsData: any = null) {
        const { geomType, phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
        const clickCallback = (e: any) => {
            if (e[0]?.childs) return; //点击聚类不响应
            const info = { ...e[1], ...e[0]?.attributes, phyLayerID, subUniqueCode, subTypeName, mainUniqueCode, mainTypeName, layerName: this.layerName, clearLayerSelectStyle: true, ...e[0] };
            this.clickCb(info);
        };

        const { cluster, regionFilter, initailCenterZoom } = this.developerSetting;
        if (cluster?.symbol?.url) cluster.symbol.url = getPicUrl(cluster?.symbol?.url);
        const clusterOption = { clusterType: 0, ...cluster };
        const pointConfig = this.customConfig(subUniqueCode) ? this.customConfig(subUniqueCode) : this.wPartDefaultConfig?.pointConfig;
        const drawOptions = {
            iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
            altitude: pointConfig?.altitude?.altitude
        };

        const queryParam: any = {
            phyLayerIDs: phyLayerID,
            whereStr: where,
            params: {
                returnEmptyProperty: true
            }
        };
        if (region) {
            let queryType = regionQueryType.get(region?.regionType);
            if (queryType) {
                queryParam.queryType = queryType;
                if (regionFilter && regionFilter?.type === 1) queryParam.queryValue = -1;
                else queryParam.queryValue = region.regionCode + "";
            }
        }

        const zoom = !initailCenterZoom ? false : true;

        //点部件
        const options = {
            onlyGetData: true, // 只返回数据，绘制逻辑由组件内执行
            geomType: geomType,
            queryParam: queryParam,
            drawParam: {
                tagName: this.layerName,
                clusterOption: this.themeStyle === "shallow" ? null : clusterOption, //浅色模式不聚类
                clickCallback: debounce(clickCallback, 200),
                layerName: this.layerName,
                drawOptions: drawOptions
            },
            subTypeName: subTypeName,
            subUniqueCode: subUniqueCode,
            zoom
        };
        if (this.themeStyle === "deep" && !partsData) {
            this.loadDataState(true);
        }
        this.emap.drawParts(options, partsData, (dataList: any) => {
            if (this.themeStyle === "deep") {
                this.cachePointData(dataList, options);
            } else {
                this.shallowCachePointData(dataList, options, part);
            }
        });
    }

    loadLineOrPlogyn(part: any, where: string, region: any) {
        const layerNameCache = this.themeStyle === "deep" ? this.layerName : this.lineLayerName;
        const { geomType, phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
        let style: any = this.getLineOrPlogynStyle(geomType, subUniqueCode),
            hStyle = {};
        let options = {
            geomType: geomType, // 1:点|2:线|3:面
            queryParam: {
                phyLayerIDs: phyLayerID,
                clearMap: false,
                style: style,
                hStyle: hStyle,
                whereStr: where,
                layerName: layerNameCache,
                options: {
                    comCallbak: () => {
                        if (this.themeStyle === "deep") {
                            this.loadDataState(false);
                        } else {
                            this.backLayerCount--;
                            if (this.backLayerCount <= 0) {
                                this.loadDataState(false);
                            }
                        }
                    }
                },
                clickCallback: (e: any) => {
                    const info = { ...e[0], x: e[3][0], y: e[3][1], phyLayerID, subUniqueCode, subTypeName, mainUniqueCode, mainTypeName, layerName: this.layerName, clearLayerSelectStyle: true };
                    this.clickCb(info);
                },
                mouseOverCallback: () => {}
            },
            subTypeName: subTypeName,
            subUniqueCode: subUniqueCode
        };
        if (this.themeStyle === "deep") {
            this.loadDataState(true);
        }
        this.emap.drawOtherParts(options);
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
        const { regionFilter } = this.developerSetting;
        let where = this.getFilterString(subUniqueCode);
        // 部件区划过滤使用属性过滤
        if (regionFilter && regionFilter?.type === 1 && region) {
            // region为null是不加region筛选条件
            const currentFieldList = regionFilter?.keyFieldList || regionKeyFieldList;
            const regionKeyField = currentFieldList[region.regionType - 1];
            where += ` and ${regionKeyField}='${region.regionCode}'`;
        }
        if (geomType == 1) this.loadPointParts(part, where, region);
        else this.loadLineOrPlogyn(part, where, region);
    }

    cachePointData(dataList: any, options: any) {
        const queryData = dataList.map((item: any) => {
            return {
                value: 1,
                ...item,
                phyLayerID: options.queryParam.phyLayerIDs,
                subUniqueCode: options.subUniqueCode,
                subTypeName: options.subTypeName
            };
        });
        this.pointPartsDataCache = this.pointPartsDataCache.concat(queryData);
        this.drawCount += 1;
        if (this.drawCount === this.multiCount) {
            if (this.pointPartsShowType === "heatmap") {
                // 调用热力接口
                this.showHeatImage();
            } else {
                this.emap.drawParts(options, this.pointPartsDataCache);
                this.layerInit.pointLayer = true;
                this.loadDataState(false);
            }
        }
    }

    showHeatImage() {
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
            this.loadDataState(false);
        };
        if (typeof this.sort === "number") option.order = this.sort * 10;
        let hmdata = { min: heatMapOptions?.min || 0, max: heatMapOptions?.max || 0, data: this.pointPartsDataCache };
        this.emap.addHeatMap(hmdata, option);
        this.layerInit.heatMapLayer = true;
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
        if (this.pointPartsDataCache.length === 0 || this.geomTypeCache !== 1) {
            return;
        }
        if (type === "point") {
            this.emap.hideLayer(this.heatMapLlayerName);
            if (this.layerInit.pointLayer) {
                this.emap.showLayer(this.layerName);
                return;
            }
            this.layerInit.pointLayer = true;
            this.loadPointParts({}, "", null, this.pointPartsDataCache);
        } else {
            this.emap.hideLayer(this.layerName);
            if (this.layerInit.heatMapLayer) {
                this.emap.showLayer(this.heatMapLlayerName);
                return;
            }
            this.loadDataState(true);
            setTimeout(() => {
                this.showHeatImage();
            }, 10);
        }
    }

    getStyle(config: any) {
        if (!config || !config.configuration) return {};
        let { layerTreeStyle } = reduceConfig(config.configuration);
        const { selectedPromptBtn, buttonText, outerShowPartsNumEnable, outerShowPartsNum } = this.developerSetting;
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
        if (this.filterString || Object.prototype.toString.call(this.filterArray) == "[object Array]") showPartNum = false;
        if (outerShowPartsNumEnable) showPartNum = !!outerShowPartsNum;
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
        let filterStr = "1=1";

        if (this.filterString) {
            if (this.filterString == "filterString") this.filterString = "";
            if (this.filterString) filterStr += " and ";
            filterStr += this.filterString;
        }
        const filterArray = this.filterArray;
        if (filterArray) {
            if (this.filterArray == "filterArray") this.filterArray = [];
            for (let i = 0, len = filterArray.length; i < len; i++) {
                let filterItem = filterArray[i];
                let layerId = filterItem.layerId;
                let layerFilterStr = filterItem.filterString;
                let keyField = filterItem.keyField;
                let keyValue = filterItem.keyValue;
                if (subUniqueCode == layerId && ((keyField && keyValue) || layerFilterStr)) {
                    if (filterStr) filterStr += " and ";
                    if (keyValue) filterStr += keyField + " = " + keyValue;
                    else if (layerFilterStr) filterStr += layerFilterStr;
                }
            }
        }
        return filterStr;
    }

    customConfig(subUniqueCode: any) {
        const wPartCustomConfig = this.infoData?.WPartCustomConfig;
        return wPartCustomConfig && wPartCustomConfig[subUniqueCode];
    }

    clear() {
        if (this.themeStyle === "shallow") {
            this.emap.removeLayer(this.lineLayerName);
            this.clustermouseOutCb();
        }
        this.emap.removeLayer(this.layerName);
        this.emap.removeLayer(this.heatMapLlayerName);
        let infoWinId = "parts-info-window-uu-id";
        this.emap.hideInfoWindowEx(infoWinId);
        this.pointPartsDataCache = [];
        this.multiCount = 1;
        this.drawCount = 0;
        this.layerInit.pointLayer = false;
        this.layerInit.heatMapLayer = false;
        this.shallowCurrentSelect = null;
        this.backLayerCount = 0;
        this.loadDataState(false); //隐藏加载状态
    }

    // 加载统计数据
    async loadPartCountData(parts: PartsLayerInfo[], region: any) {
        if (!parts || parts.length === 0) {
            return;
        }
        const self = this;
        let ids = "";
        parts.forEach((p: PartsLayerInfo) => {
            if (ids) {
                ids += ",";
            }
            ids += p.phyLayerID;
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
            keyFieldType: keyField
        };
        this.emap.getPartCount(params, (data: any) => {
            self.showPosition(data, keyField);
        });
    }

    // 浅色版展示数据
    shallowShowParts(parts: PartsLayerInfo[], region: any) {
        this.backLayerCount = parts.length;
        if (this.backLayerCount === 0) {
            return;
        }
        this.loadDataState(true);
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
        const layerIds: number[] = [];
        parts.forEach((p: PartsLayerInfo) => {
            layerIds.push(<number>p.phyLayerID);
        });
        this.emap.getMapConfig("serverURL", async (key: string, data: any) => {
            const requestURL = data + "/home/gis/geometry/queryfeatures";
            const params = new FormData();
            params.append("layerIds", layerIds.join(","));

            const regionType = <string>regionQueryParams.get(region?.regionType);
            if (regionType) params.append(regionType, region?.regionCode);

            const res: any = await this.service.post(requestURL, params, { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
            const { data: partsData } = res;
            this.showPartsByData(partsData, parts);
        });
    }

    // 部件优化后的上图逻辑（可在高级配置中配置相关的样式，为保持性能优化，暂不支持对单一部件设置不同的样式）
    showPartsByData(partsData: any, parts: PartsLayerInfo[]) {
        const { multiPartsParams } = this.developerSetting;
        const { renderCanvas, symbolSize, lineStyle, planeStyle } = multiPartsParams;

        const clickCallback = (e: any) => {
            const partItem = find(parts, (item: PartsLayerInfo) => item.phyLayerID === e[0].phyLayerId);
            if (partItem) {
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = partItem;
                const info = { ...e[0], x: e[3][0], y: e[3][1], phyLayerID, subUniqueCode, subTypeName, mainUniqueCode, mainTypeName, layerName: this.layerName, clearLayerSelectStyle: true };
                this.clickCb(info);
            }
        };
        // 线部件上图
        const lineNormalStyle = { ...defaultPolylineStyle, ...(lineStyle.normal || {}) };
        const { color, width, style, cap, join } = lineNormalStyle;
        const lineHighlightStyle = { ...defaultPolylineStyle, ...(lineStyle.highlight || {}) };
        const { color: hColor, width: hWidth, style: hStyle, cap: hCap, join: hJoin } = lineHighlightStyle;
        const lineParams = [
            partsData.lines,
            "ployline",
            this.layerName,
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
                layerId: this.layerName
            },
            this.layerName,
            clickCallback // clickCallback
        ];
        this.emap.locateFeatureByCoords(...lineParams);

        // 面部件
        const planeNormalStyle = { ...defaultPolygonStyle, ...(planeStyle.normal || {}) };
        const { style: pStyle, color: pColor, outlineStyle, outlineColor, outlineWidth, outlineCap, outlineJoin } = planeNormalStyle;
        const planeHighlightStyle = { ...defaultPolygonStyle, ...(planeStyle.highlight || {}) };
        const { style: phStyle, color: phColor, hOutlineStyle, hOutlineColor, hOutlineWidth, hOutlineCap, hOutlineJoin } = planeHighlightStyle;
        const planeParams = [
            partsData.polygons,
            "ployline",
            this.layerName,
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
                layerId: this.layerName
            },
            this.layerName,
            clickCallback // clickCallback
        ];
        this.emap.locateFeatureByCoords(...planeParams);

        // 点部件上图
        const drawOptions = {
            iconSize: { width: 10, height: 10, ...(symbolSize || {}) },
            altitude: 0
        };
        const pointClick = (e: any) => {
            if (e[0]?.childs) return; //点击聚类不响应
            const partItem = find(parts, (item: PartsLayerInfo) => item.phyLayerID === e[0].attributes.phyLayerId);
            if (partItem) {
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = partItem;
                const info = {
                    ...e[0],
                    ...e[1],
                    ...e[0]?.attributes,
                    phyLayerID,
                    subUniqueCode,
                    subTypeName,
                    mainUniqueCode,
                    mainTypeName,
                    layerName: this.layerName,
                    clearLayerSelectStyle: true
                };
                this.clickCb(info);
            }
        };
        const param = [
            partsData.points,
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
            drawOptions
        ];
        this.emap.showMultiObjectCurrentPosition(...param);
    }

    // 浅色版选择
    onShallowSelected(item: any) {
        const { parts, region, visible } = item;
        if (visible === false) {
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
        this.backLayerCount--;
        dataList.forEach((item: any) => {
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
        if (this.backLayerCount <= 0) {
            const clickCallback = (e: any) => {
                if (e[0]?.childs) return; //点击聚类不响应
                const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = e[0];
                const info = { ...e[0], ...e[1], ...e[0]?.attributes, phyLayerID, subUniqueCode, subTypeName, mainUniqueCode, mainTypeName, layerName: this.layerName, clearLayerSelectStyle: true };
                this.clickCb(info);
            };
            options.drawParam.clickCallback = debounce(clickCallback, 200);
            this.emap.drawParts(options, cloneDeep(this.pointPartsDataCache));
            this.loadDataState(false);
        }
    }
    // 展示统计点位
    showPosition(res: any, keyField: number | string) {
        if (!res.success) {
            console.error("查询部件统计数据失败");
            return;
        }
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

        const data = res.data;
        const { centers, partCounts } = data;
        const featureCache: any = {};
        for (let key in centers) {
            const center = centers[key].split(",");
            featureCache[key] = {
                x: Number(center[0]),
                y: Number(center[1]),
                count: 0,
                regionCount: {},
                regionName: key
            };
        }
        partCounts.forEach((item: any) => {
            for (let subName in item) {
                const value = item[subName];
                for (let regionName in value) {
                    const count = value[regionName];
                    if (featureCache[regionName]) {
                        featureCache[regionName].count += Number(count);
                        featureCache[regionName].regionCount[subName] = Number(count);
                    }
                }
            }
        });
        const features = [];
        let obgId = 0;
        for (let key in featureCache) {
            let scaleCache = scale;
            const item = featureCache[key];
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
        this.emap.showMultiObjectCurrentPosition(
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

    get lineLayerName() {
        return `wukong-${this.id}-line`;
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

Parts2d.staticData = {};
Parts2d.staticConfig = {};
Parts2d.staticInteraction = {};
Parts2d.getConfigs = getConfigs;

export default Parts2d;
