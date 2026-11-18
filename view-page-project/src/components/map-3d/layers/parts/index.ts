import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getConfigs } from "./utils/get-config";
import WPartsPanel, { getDefaultPanelStyle } from "@/components/wukong/map/part-advanced-style/components/parts-panel";
import { forEach, mergeWith } from "lodash-es";
import { nextTick } from "vue";
import { reduceConfig } from "@/common/utils/function";

const regionQueryType: Map<number, number> = new Map([
    [0, 10],
    [1, 9],
    [2, 6],
    [3, 3],
    [4, 2]
]);

const fillTypes: Map<string, string> = new Map([
    ["icon-wutianchong", "none"],
    ["icon-tianchong", "solid"],
    ["icon-wangge", "cross"],
    ["icon-xiewangge", "diagonal-cross"],
    ["icon-zuoxiexian", "forward-diagonal"],
    ["icon-youxiexian", "backward-diagonal"],
    ["icon-shuxian", "vertical"],
    ["icon-hengxian", "horizontal"]
]);

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Parts3d extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() emap!: any;
    isShow: boolean = false;
    gisServerURL: string = "";
    currentLayerName = "";

    paramInteraction: any = {};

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
            id: "parts-panel-3d",
            isForever: true,
            renderComponent: {
                props: {
                    is: WPartsPanel,
                    emap: this.emap,
                    panelStyle: this.partsPanelStyle,
                    developerSetting: this.developer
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

    get developer() {
        return this.config && getConfigs(this.config)?.developer.code;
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

    get heatMapLlayerName() {
        return `wukong-${this.id}-parts-heatmap`;
    }
    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer?.code;
    }
    pointPartsDataCache: any = []; // 点部件数据缓存
    multiCount = 1;
    drawCount = 0;
    pointPartsShowType: "point" | "heatmap" = "point"; // 点部件展示形式点或热力
    geomTypeCache: any = null;
    layerInit = {
        pointLayer: false,
        heatMapLayer: false
    }; // 图层是否已加载，如果加载后续只需控制显隐
    changeShowType(msg: { type: "point" | "heatmap"; only: boolean }) {
        const { type, only } = msg;
        if (this.pointPartsShowType === type) {
            return;
        }
        this.pointPartsShowType = type;
        if (this.pointPartsDataCache.length === 0 || this.geomTypeCache !== 1) {
            return;
        }
        if (type === "point") {
            this.emap.hideLayer(this.heatMapLlayerName);
            this.emap.showLayer(this.currentLayerName ?? this.layerName);
            if (this.layerInit.pointLayer) {
                return;
            }
            this.layerInit.pointLayer = true;
            this.loadPointParts({}, "", null, this.pointPartsDataCache);
        } else {
            this.emap.hideLayer(this.currentLayerName ?? this.layerName);
            this.emap.showLayer(this.heatMapLlayerName);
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
    //加载点部件
    loadPointParts(part: any, where: string, region: any, partsData: any = null, callback?: Function) {
        const { geomType, phyLayerID, subTypeName, subUniqueCode } = part;
        let clickCallback = (e: any) => {
            const info = { ...e?.attributes, phyLayerID: part?.phyLayerID, subTypeName, x: e?.mousePostion3D.longitude, y: e?.mousePostion3D.latitude, ...e };
            info.mediaRootURL = this.developer?.mediaRootURL;
            this.clickCb(info);
        };

        const customConfig = this.wPartCustomConfig && this.wPartCustomConfig[subUniqueCode];
        let clusterOption = {
            clusterType: 1,
            level: 24
        };
        const pointConfig = customConfig ? customConfig : this.wPartDefaultConfig?.pointConfig;
        let drawOptions = {
            iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
            altitude: pointConfig?.altitude?.altitude
        };

        let queryParam: any = {
            phyLayerIDs: phyLayerID,
            where,
            gisServerURL: this.gisServerURL,
            params: {
                returnEmptyProperty: true
            }
        };
        if (region) {
            let queryType = regionQueryType.get(region?.regionType);
            if (queryType) {
                queryParam.queryType = queryType;
                queryParam.queryValue = region.regionCode + "";
            }
        }

        //点部件
        const options = {
            onlyGetData: true, // 只返回数据，绘制逻辑由组件内执行
            geomType: geomType,
            queryParam: queryParam,
            drawParam: {
                tagName: this.currentLayerName,
                clusterOption,
                clickCallback,
                layerName: this.currentLayerName,
                drawOptions,
                disableDepthTestDistance:
                    this.developerSetting.disableDepthTestDistance !== undefined && !isNaN(Number(this.developerSetting.disableDepthTestDistance))
                        ? Number(this.developerSetting.disableDepthTestDistance)
                        : undefined
            },
            subTypeName: subTypeName,
            subUniqueCode: subUniqueCode
        };
        this.emap.drawParts(options, partsData, (dataList: any) => {
            this.cachePointData(dataList, options);
            if (callback) {
                callback();
            }
        });
    }

    cachePointData(dataList: any, options: any) {
        const queryData = dataList.map((item: any) => {
            return {
                ...item,
                value: 1,
                attributes: {
                    OBJECTID: item.attributes.OBJECTID,
                    phyLayerID: options.queryParam.phyLayerIDs,
                    subTypeName: options.subTypeName
                }
            };
        });
        this.pointPartsDataCache.push(...queryData);
        this.drawCount += 1;
        if (this.drawCount === this.multiCount) {
            if (this.pointPartsShowType === "heatmap") {
                // 调用热力接口
                this.showHeatImage();
            } else {
                this.emap.drawParts(options, this.pointPartsDataCache);
                this.layerInit.pointLayer = true;
            }
        }
    }

    clickCb(info: any) {
        this.$bus.$emit("parts-info-window", info, this.infoWindowStyle);
    }

    onSelected(item: any) {
        const { parts, region } = item;
        this.clear();
        // multi
        if (parts instanceof Array) {
            if (!parts || parts.length === 0) {
                return;
            }
            this.multiCount = parts.length;
            this.showMultiParts(parts, region, 0); // 三维每次查询会清空回调，这里需要等到获取前次数据后再执行下次数据
            // parts.forEach((p) => {
            //     self.showParts(p, region);
            // });
        } else {
            this.showParts(parts, region);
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

    showParts(part: any, region: any, callback?: Function) {
        const { geomType, phyLayerID, subTypeName, subUniqueCode } = part;
        this.geomTypeCache = geomType;
        const where = "1=1";
        const customConfig = this.wPartCustomConfig && this.wPartCustomConfig[subUniqueCode];
        let clusterOption = {
            clusterType: 1,
            level: 24
        };
        const pointConfig = customConfig ? customConfig : this.wPartDefaultConfig?.pointConfig;
        let drawOptions = {
            iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
            altitude: pointConfig?.altitude?.altitude
        };
        let queryParam: any = {
            phyLayerIDs: phyLayerID,
            where,
            gisServerURL: this.gisServerURL,
            params: {
                returnEmptyProperty: true
            }
        };
        if (region) {
            let queryType = regionQueryType.get(region?.regionType);
            if (queryType) {
                queryParam.queryType = queryType;
                queryParam.queryValue = region.regionCode + "";
            }
        }

        this.currentLayerName = this.getLayerName(geomType);
        //geomType 1:点|2:线|3:面
        if (geomType == 1) {
            this.loadPointParts(part, where, region, null, callback);
        } else {
            let clickCallback = (e: any) => {
                const feature = e[0];
                const info = { ...feature?.attributes, phyLayerID: part?.phyLayerID, subTypeName, x: feature?.mousePostion3D.longitude, y: feature?.mousePostion3D.latitude };
                info.mediaRootURL = this.developer?.mediaRootURL;
                this.clickCb(info);
            };
            this.emap.drawOtherParts({
                geomType: geomType,
                queryParam: queryParam,
                drawParam: {
                    tagName: this.currentLayerName,
                    clusterOption,
                    clickCallback,
                    layerName: this.currentLayerName,
                    drawOptions
                },
                subTypeName: subTypeName,
                subUniqueCode: subUniqueCode
            });
        }
    }
    showHeatImage() {
        const { heatMapCommonOptions, heatMapOptions } = this.developerSetting;

        const heatmapOption = {
            commonOpt: {
                zoom: false,
                clear: true,
                maxDataLength: 5,
                ...heatMapCommonOptions
            },
            heatOpt: {
                heatType: 1,
                renderType: "line",
                dynamicGranularity: false,
                granularity: 300,
                height: 1000,
                maxHeight: 1000,
                radius: 40,
                radiusScale: 1,
                gradient: {
                    "0.3": "rgba(179,239,155, 1)",
                    "0.4": "rgba(197,235,167, 1)",
                    "0.6": "rgba(178,238,95, 1)",
                    "0.8": "rgba(206,238,95, 1)",
                    "1.0": "rgba(232,240,74, 1)"
                },
                ...heatMapOptions
            }
        };
        this.emap.showHeatImage3D_BI(this.heatMapLlayerName, this.pointPartsDataCache, heatmapOption);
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

        if (this.currentLayerName && this.currentLayerName != currentLayerName) {
            this.clear();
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
        let infoWinId = "parts-info-window-uu-id";
        this.emap.clearLayer(infoWinId);
    }

    clear() {
        this.pointPartsDataCache = [];
        this.multiCount = 1;
        this.drawCount = 0;
        this.layerInit.pointLayer = false;
        this.layerInit.heatMapLayer = false;
        this.emap.clearLayer(this.currentLayerName ?? this.layerName);
        // this.emap.clearLayer(this.layerName);
        this.emap.clearLayer(this.heatMapLlayerName);
        this.closeInfoWindow();
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.isShow = true;
        if (this.geomTypeCache === 1) {
            if (this.pointPartsShowType === "heatmap") {
                this.emap.showLayer(this.heatMapLlayerName);
                return;
            }
        }
        this.emap.showLayer(this.currentLayerName ?? this.layerName);
    }

    hideActiveLayer() {
        this.isShow = false;
        this.closeInfoWindow();
        this.emap.hideLayer(this.currentLayerName ?? this.layerName);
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
        this.emap.getMapConfig("serverURL", (key: string, data: any) => {
            this.gisServerURL = data;
        });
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

Parts3d.staticData = data;
Parts3d.staticConfig = settings;
Parts3d.getConfigs = getConfigs;

export default Parts3d;
