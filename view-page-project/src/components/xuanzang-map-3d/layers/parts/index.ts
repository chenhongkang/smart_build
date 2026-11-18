import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getConfigs } from "./utils/get-config";
import { getDefaultPanelStyle } from "@/components/wukong/map/part-advanced-style/components/parts-panel";
import WPartsXZPanel from "@/components/wukong/map/part-advanced-style/components/parts-xz-panel";
import { cloneDeep, forEach, mergeWith, filter } from "lodash-es";
import { nextTick } from "vue";
import interaction from "./config/interaction.json";
import { reduceConfig, getPicUrl, cleanUrl, getInteraction, getmappingPara, getstringifyPara, resolveXuanzangServerUrl } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};
// 区域过滤的属性值
const regionKeyFieldList = ["_citycode", "_distcode", "_streetcode", "_commcode", "_cellcode"];

@WithRender
@Component(componentOpts)
class PartsXZ3d extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() emap!: any;
    isShow: boolean = false;
    gisServerURL: string = "";
    pointLayerName = "";
    lineLayerName = "";
    polygonLayerName = "";
    filterCondition: any = [];

    paramInteraction: any = {};
    pointStyleMap: any = this.pointOptions;
    pointHandle: any = null;
    lineHandle: any = null;
    polygonHandle: any = null;
    heatMapHandle: any = null;
    filterArray: any = "";
    lineCount: number = 0;
    pointCount: number = 0;
    polygonCount: number = 0;

    @Watch("isShow")
    onInfo(nv: boolean) {
        if (nv) {
            this.$popup.open(this.partsPopup);
        } else {
            this.$popup.hide(this.partsPopup);
        }
        this.layerStateChange(this.id, nv);
    }

    get partsPopup() {
        const { width, height, offsetX, offsetY } = this.partsPanelStyle;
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
            id: "parts-panel-XZ3d",
            isForever: true,
            renderComponent: {
                props: {
                    is: WPartsXZPanel,
                    emap: this.emap,
                    panelStyle: this.partsPanelStyle,
                    developerSetting: this.developerSetting
                },
                on: {
                    selected: this.onSelected,
                    close: this.onClose,
                    cancel: this.clear,
                    change: this.changeShowType
                }
            }
        };
    }

    get infoData() {
        return this.config && getConfigs(this.config)?.partAdvancedStyle;
    }

    get panelBaseConfig() {
        return this.config && getConfigs(this.config)?.panelBaseConfig;
    }

    get partsPanelStyle() {
        if (!this.config) return;

        return this.config && this.getStyle(this.config);
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get infoWindowStyle() {
        return this.infoData?.WPartInfoWindowConfig?.style;
    }

    get wPartDefaultConfig() {
        return this.infoData?.WPartDefaultConfig;
    }

    get wPartCustomConfig() {
        return this.infoData?.WPartCustomConfig;
    }

    get heatMapLayerName() {
        return `wukong-${this.id}-parts-heatmap`;
    }
    get partPrimaryKey() {
        return this.developerSetting?.primaryKey ?? "gid";
    }
    get lineOptions() {
        return this.config && getConfigs(this.config)?.lineOptions;
    }
    get pointOptions() {
        return this.config && getConfigs(this.config)?.pointOptions;
    }
    get polygonOptions() {
        return this.config && getConfigs(this.config)?.polygonOptions;
    }
    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer;
    }
    get pgEnable() {
        return this.developerSetting?.pgEnable ?? true; // 默认直接查询PG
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
    pointPartsDataCache: any = []; // 点部件数据缓存
    linePartsDataCache: any = []; // 点部件数据缓存
    polygonPartsDataCache: any = []; // 点部件数据缓存
    multiCount = { line: 1, polygon: 1, point: 1 }; // 点部件数据缓存
    pointPartsShowType: "point" | "heatmap" = "point"; // 点部件展示形式点或热力
    geomTypeCache: any = null;
    layerInit = {
        pointLayer: false,
        heatMapLayer: false
    }; // 图层是否已加载，如果加载后续只需控制显隐
    async changeShowType(msg: { type: "point" | "heatmap"; only: boolean }) {
        const { type, only } = msg;
        if (this.pointPartsShowType === type) {
            return;
        }
        this.pointPartsShowType = type;
        if (!this.pointPartsDataCache.length || this.geomTypeCache !== 1) {
            return;
        }
        if (type === "point") {
            await this.emap.hide({ layerName: [this.heatMapLayerName] });
            await this.emap.show({ layerName: [this.pointLayerName ?? this.layerName] });
            if (this.layerInit.pointLayer) {
                return;
            }
            this.layerInit.pointLayer = true;
            this.loadParts({}, null, this.pointPartsDataCache);
        } else {
            await this.emap.hide({ layerName: [this.pointLayerName ?? this.layerName] });
            await this.emap.show({ layerName: [this.heatMapLayerName] });
            if (this.layerInit.heatMapLayer) {
                return;
            }
            setTimeout(() => {
                this.showHeatImage();
            }, 10);
        }
    }
    getStyle(config: any) {
        if (!config || !config.configuration) return {};
        let { layerTreeStyle } = reduceConfig(config.configuration);
        const { selectedPromptBtn, buttonText, showLayerSwitchBtn } = this.developerSetting;
        let { offsetX, offsetY, width, height, themeStyle } = layerTreeStyle;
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
        partsPanelStyle.layerSelectionBar.active = showLayerSwitchBtn;
        return {
            ...partsPanelStyle,
            offsetX,
            offsetY,
            width,
            height,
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
    customConfig(subUniqueCode: any) {
        const wPartCustomConfig = this.infoData?.WPartCustomConfig;
        return wPartCustomConfig && wPartCustomConfig[subUniqueCode];
    }

    // 通过玄藏后端接口查询数据
    async getPartsData(options: { phyLayerId: number | string; keyField?: string; keyFieldValues?: any; where?: string; subUniqueCode?: string }, geomType: number = 1) {
        const { phyLayerId, keyField, keyFieldValues, subUniqueCode } = options;
        let params: any = {
            phyLayerId,
            outFields: [this.partPrimaryKey],
            pgEnable: this.pgEnable,
            whereStr: this.filterCondition.length ? JSON.stringify(this.filterCondition) : "",
            outGeoJsonEnable: true
        };
        if (keyField && keyFieldValues) {
            params = { ...params, keyField, keyFieldValues };
        }
        const res: any = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/event/execquerytask`), params);
        if (res.hasError) return;
        const data = res.result;

        const symbolUrl = cleanUrl(`${this.frontUrl}/symbol/${subUniqueCode}.png`);
        //验证图标是否可查询
        const size: any = await this.getImgSize(symbolUrl);

        const isSymbolExit = !!(size.width || size.height);
        let id = 1;
        let dataList: any = data;
        if (geomType === 1) {
            if (!subUniqueCode) return;
            this.pointStyleMap.styleMapping[subUniqueCode] = cloneDeep(this.pointStyleMap.styleMapping.default);
            this.pointStyleMap.styleMapping[subUniqueCode].billboardStyle.image = getPicUrl(isSymbolExit ? symbolUrl : cleanUrl(`${this.frontUrl}/symbol/20100.png`));
            dataList = data.map((feature: any) => {
                return {
                    ...feature,
                    x: feature.geometry.coordinates[0],
                    y: feature.geometry.coordinates[1],
                    subUniqueCode,
                    id: id++
                };
            });
        } else {
            dataList = data.map((feature: any) => {
                return {
                    ...feature,
                    subUniqueCode,
                    id: id++
                };
            });
        }
        return dataList;
    }

    //加载点部件
    async loadParts(part: any, region: any, partsData: any = null, callback?: Function) {
        const { geomType, phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
        const { regionKeyFieldList: regionKeyFieldListSeting } = this.developerSetting;

        const queryParam: any = {
            phyLayerId: phyLayerID,
            subUniqueCode,
            subTypeName
        };
        if (region) {
            const currentFieldList = regionKeyFieldListSeting || regionKeyFieldList;
            const regionKeyField = currentFieldList[region.regionType - 1];
            queryParam.keyField = regionKeyField;
            queryParam.keyFieldValues = [region.regionCode];
        }

        if (!partsData) {
            // 从玄藏的接口获取数据
            partsData = await this.getPartsData(queryParam, geomType);
            if (geomType === 1) await this.cachePointData(partsData, { ...queryParam, geomType, mainUniqueCode, mainTypeName });
            else if (geomType === 2) await this.cacheLineData(partsData, { ...queryParam, geomType, mainUniqueCode, mainTypeName });
            else if (geomType === 3) await this.cachePolygonData(partsData, { ...queryParam, geomType, mainUniqueCode, mainTypeName });
            if (callback) {
                callback();
            }
        }
    }

    async cacheLineData(dataList: any, options: any) {
        const lineData = dataList.map((item: any) => {
            return {
                ...item,
                properties: {
                    ...item.properties,
                    OBJECTID: item.properties[this.partPrimaryKey],
                    phyLayerID: options.phyLayerId,
                    subTypeName: options.subTypeName
                }
            };
        });
        this.linePartsDataCache.push(...lineData);
        this.lineCount += 1;
        if (this.lineCount === this.multiCount.line) {
            const lineStyle = this.lineOptions;
            if (!lineStyle) return;
            this.lineLayerName = this.getLayerName(options.geomType);
            lineStyle.layerName = this.lineLayerName;
            lineStyle.dataSettings.data = {
                type: "FeatureCollection",
                features: this.linePartsDataCache
            };
            // lineStyle.dataSettings.data = this.linePartsDataCache;
            this.lineHandle = await this.emap.line(lineStyle);
            this.developerSetting.lineZoom && this.lineHandle?.zoom?.();
            this.lineHandle.bindEvent("LEFT_CLICK", this.clickCb);
            // this.layerInit.pointLayer = true;
        }
    }

    async cachePolygonData(dataList: any, options: any) {
        const polygonData = dataList.map((item: any) => {
            return {
                ...item,
                properties: {
                    ...item.properties,
                    OBJECTID: item.properties[this.partPrimaryKey],
                    phyLayerID: options.phyLayerId,
                    subTypeName: options.subTypeName
                }
            };
        });
        this.polygonPartsDataCache.push(...polygonData);
        this.polygonCount += 1;
        if (this.polygonCount === this.multiCount.polygon) {
            const polygonStyle = this.polygonOptions;
            if (!polygonStyle) return;
            this.polygonLayerName = this.getLayerName(options.geomType);
            polygonStyle.layerName = this.polygonLayerName;
            // polygonStyle.dataSettings.data = this.polygonPartsDataCache;
            polygonStyle.dataSettings.data = {
                type: "FeatureCollection",
                features: this.polygonPartsDataCache
            };
            this.polygonHandle = await this.emap.region(polygonStyle);
            this.developerSetting.polygonZoom && (await this.polygonHandle?.zoom?.());
            this.polygonHandle.bindEvent("LEFT_CLICK", this.clickCb);
            // this.layerInit.pointLayer = true;
        }
    }

    async cachePointData(dataList: any, options: any) {
        const queryData = dataList.map((item: any) => {
            return {
                ...item,
                value: 1,
                OBJECTID: item.properties[this.partPrimaryKey],
                phyLayerID: options.phyLayerId,
                subTypeName: options.subTypeName
            };
        });
        this.pointPartsDataCache.push(...queryData);
        this.pointCount += 1;
        if (this.pointCount === this.multiCount.point) {
            if (this.pointPartsShowType === "heatmap") {
                // 调用热力接口
                this.showHeatImage();
            } else {
                this.pointLayerName = this.getLayerName(options.geomType);
                this.pointStyleMap.layerName = this.pointLayerName;
                this.pointStyleMap.dataSettings.data = this.pointPartsDataCache;
                this.pointHandle = await this.emap.marker(this.pointStyleMap);
                this.developerSetting.pointZoom && (await this.pointHandle?.zoom?.());
                this.pointHandle.bindEvent("LEFT_CLICK", this.clickCb);
                this.layerInit.pointLayer = true;
            }
        }
    }

    clickCb(info: any) {
        // this.$bus.$emit("partsXz3d-info-window", info, this.infoWindowStyle);
        if (info) this.emitInteration(info);
    }

    // 获取部件信息后再触发相关交互
    async emitInteration(info: any) {
        const params = {
            phyLayerId: info.properties?.phyLayerID,
            keyField: this.partPrimaryKey,
            keyFieldValues: [info.properties[this.partPrimaryKey]],
            pgEnable: this?.pgEnable,
            outFields: [],
            outGeometryEnable: false
        };
        const res: any = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/event/execquerytask`), params);
        if (res.hasError) return;
        const data = {
            ...info.properties,
            ...(res.result[0].attributes || {}),
            x: info?.properties?.stdPosition?.longitude || info?.geoPos?.longitude,
            y: info?.properties?.stdPosition?.latitude || info?.geoPos?.latitude
        };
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

    onSelected(item: any) {
        const { parts, region } = item;
        this.clear();
        // multi
        if (parts instanceof Array) {
            if (!parts || parts.length === 0) {
                return;
            }
            this.setGeometryCount(parts);
            this.showMultiParts(parts, region, 0); // 三维每次查询会清空回调，这里需要等到获取前次数据后再执行下次数据
        } else {
            this.showParts(parts, region);
        }
    }

    setGeometryCount(parts: any) {
        if (!parts.length) return;
        this.multiCount = { line: 0, polygon: 0, point: 0 };
        for (const part of parts) {
            if (part.geomType === 1) {
                this.multiCount.point++;
            } else if (part.geomType === 2) {
                this.multiCount.line++;
            } else if (part.geomType === 3) {
                this.multiCount.polygon++;
            }
        }
    }

    showMultiParts(parts: any[], region: any, index: number) {
        if (index >= parts.length) {
            return;
        }
        const part = parts[index];
        this.showParts(part, region, () => {
            this.showMultiParts(parts, region, index + 1);
        });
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

    showParts(part: any, region: any, callback?: Function) {
        const { geomType, subUniqueCode } = part;
        this.geomTypeCache = geomType;
        this.getFilterString(subUniqueCode);
        this.loadParts(part, region, null, callback);
    }
    async showHeatImage() {
        //  const { heatMapCommonOptions, heatMapOptions } = this.developerSetting;

        const options = this.developerSetting?.heatMapOptions
            ? this.developerSetting?.heatMapOptions
            : {
                  layerName: this.heatMapLayerName,
                  dataSettings: {
                      data: this.pointPartsDataCache
                  },
                  styleSettings: {
                      backgroundColor: undefined,
                      gradient: undefined,
                      radius: 40,
                      opacity: undefined,
                      minOpacity: 0,
                      maxOpacity: 0.6,
                      blur: 0.85,
                      xField: "x",
                      yField: "y",
                      valueField: "value"
                  },
                  advSettings: {
                      canvasWidth: 1080,
                      radiusScale: 2.15,
                      clampToGround: false,
                      wireFrame: false,
                      type: "2D",
                      heightOffset: 10
                  }
              };
        this.heatMapHandle = await this.emap.heatmap(options);
        this.developerSetting.initailCenterZoom && (await this.heatMapHandle?.zoom?.());
        this.layerInit.heatMapLayer = true;
    }

    getLayerName(geomType: any) {
        let currentLayerName = this.layerName;
        if (geomType == 1) {
            currentLayerName += "point";
        } else if (geomType == 2) {
            currentLayerName += "line";
        } else {
            currentLayerName += "polygon";
        }
        return currentLayerName;
    }

    onClose() {
        this.isShow = false;
        this.clear();
        this.closeInfoWindow();
        if (this.menu?.id) this.$bus.$emit(this.menu?.id, this.id, false); // 兼容旧版
        this.layerStateChange(this.id, false);
    }

    @Emit("layerStateChange")
    layerStateChange(id: string, state: boolean) {
        return {
            id,
            state,
            type: "LAYER"
        };
    }

    closeInfoWindow() {
        this.$bus.$emit("parts-info-window", null, this.infoWindowStyle);
    }

    clear() {
        this.pointStyleMap = this.pointOptions;
        this.pointPartsDataCache = [];
        this.linePartsDataCache = [];
        this.polygonPartsDataCache = [];
        this.multiCount = { line: 1, polygon: 1, point: 1 };
        this.lineCount = 0;
        this.pointCount = 0;
        this.polygonCount = 0;
        this.layerInit.pointLayer = false;
        this.layerInit.heatMapLayer = false;
        this.pointHandle?.destroy?.();
        this.lineHandle?.destroy?.();
        this.polygonHandle?.destroy?.();
        this.heatMapHandle?.destroy?.();
        this.closeInfoWindow();
    }

    //菜单控制图层显隐逻辑
    async showActiveLayer() {
        this.isShow = true;
        if (this.geomTypeCache === 1) {
            if (this.pointPartsShowType === "heatmap") {
                await this.emap.show([this.heatMapLayerName]);
                return;
            }
        }
        await this.emap.show([this.pointLayerName, this.lineLayerName, this.polygonLayerName]);
    }

    async hideActiveLayer() {
        this.isShow = false;
        this.closeInfoWindow();
        await this.emap.hide([this.pointLayerName, this.pointLayerName, this.lineLayerName, this.polygonLayerName, this.heatMapLayerName]);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    regionCodeCache: string = "";
    limitRegion: boolean = false;
    defalutSubType = "";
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
        const { regionCode, mainCode, subCode, subType } = this.paramInteraction;
        this.defalutSubType = subType || "";
        this.isShow = true;
        this.showActiveLayer();
        if (!regionCode && !mainCode && !subCode && !subType) {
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

    menu: any = {};

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, menu) => {
                    if (typeof active === "boolean") {
                        this.menu = menu;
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

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PartsXZ3d.staticData = data;
PartsXZ3d.staticConfig = settings;
PartsXZ3d.staticInteraction = interaction;
PartsXZ3d.getConfigs = getConfigs;

export default PartsXZ3d;
