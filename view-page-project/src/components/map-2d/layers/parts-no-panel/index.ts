import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import { debounce, filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import data from "./config/data.json";
import { reduceConfig, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";

const regionQueryType: Map<number, number> = new Map([
    [0, 10],
    [1, 9],
    [2, 6],
    [3, 3],
    [4, 2],
    [5, 1]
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
interface LayerInfo {
    region?: {
        regionCode: string;
        regionType: number;
    };
    part?: PartsLayerInfo;
}

const WithRender = require("./index.html");
@WithRender
@Component({})
class PartsNoPanel2d extends Vue {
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
    mapId: any = undefined; //专题ID
    filterString: any = "";
    filterArray: any = "";
    geomTypeCache: any = null;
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
    layerLoadingEnable = false;
    layerLoading = false;
    subTree: any = {};
    layerInfo: LayerInfo = {};

    @Watch("config", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv && this.$route.name === "view") {
            let curConfig: any = reduceConfig(this.config.configuration);
            this.mapId = curConfig?.layerTreeStyle?.mapId;
            this.getPartsData();
        }
    }

    @Watch("isShow")
    showChange() {
        this.layerStateChange(this.id, this.isShow);
    }

    get developerSetting() {
        return this.config && getConfigs(this.config)?.developer?.code;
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
        let popupList = this.getPopupList(data, "click");
        let infoWindowList = this.getInfoWindowList(data);
        let componentList = this.getComponentList(data, "click");
        let layerList = this.getLayerActionList(data);
        const eventLength = popupList.length + infoWindowList.length + componentList.length + layerList.length;
        if (eventLength === 0) {
            return;
        }
        this.emap.queryFeature(
            {
                layerID: info?.phyLayerID,
                featureIds: info?.OBJECTID,
                outGeometry: false
            },
            (res: any) => {
                const data = { ...info, ...(res[0].attributes || {}) };
                forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));

                forEach(infoWindowList, (item: any) => {
                    this.$bus.$emit(item.id, getmappingPara(data, item), this.infoWindowData);
                });

                forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));

                forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
            }
        );
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.emap.showLayer(this.layerName);
    }

    hideActiveLayer() {
        this.emap.hideLayer(this.layerName);
        this.loadDataState(false); //隐藏加载状态
        let infoWinId = "parts-info-window-uu-id";
        this.emap.hideInfoWindowEx(infoWinId);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        if (active) {
            this.showActiveLayer();
        } else {
            this.hideActiveLayer();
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
        if (idata?.awaken === false || idata?.awaken === "false") {
            return;
        }
        if ((idata?.changeVisible === false || idata?.changeVisible === "false") && !this.isShow) {
            return;
        }
        this.isShow = true;
        this.showPartLayer();
    }

    showPartLayer() {
        this.emap.removeLayer(this.layerName);
        const { regionCode, subCode, regionType } = this.paramInteraction;
        const key = subCode + "";
        if (!subCode || !this.subTree[key]) {
            console.warn("缺少待展示的小类编码");
            return;
        }
        this.layerInfo = { part: this.subTree[key] };
        this.layerInfo.region = this.getRegion(regionCode, regionType);
        this.showParts(<PartsLayerInfo>this.layerInfo.part, this.layerInfo.region);
    }

    getRegion(code: string, type: number) {
        let region: any = null;
        const regionType = type;
        const regionCode = code;
        if (regionCode) {
            region = {
                regionCode,
                regionType
            };
            if (!regionType && regionType !== 0) {
                let length = regionCode.length / 3;
                if (regionCode.length === 6 && regionCode.substring(3, 6) === "000") {
                    length = 1;
                }
                region.regionType = length;
            }
        }
        return region;
    }

    layerShow() {
        this.isShow = true;
        this.showPartLayer();
    }

    layerHide() {
        this.isShow = false;
        this.emap.removeLayer(this.layerName);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any) => {
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        // this.paramInteraction = {};
                        this.layerControl(active);
                    }
                },
                this
            );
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
                    this.filterString = this.paramInteraction?.filterString;
                    this.filterArray = this.paramInteraction?.filterArray;
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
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
            const info = { ...e[0], ...e[1], ...e[0]?.attributes, phyLayerID, subUniqueCode, subTypeName, mainUniqueCode, mainTypeName, layerName: this.layerName, clearLayerSelectStyle: true };
            this.clickCb(info);
        };

        const { cluster, regionFilter } = this.developerSetting;
        const clusterOption = {
            clusterType: 0,
            level: cluster?.level ?? 24,
            distance: cluster?.distance
        };
        const pointConfig = this.customConfig(subUniqueCode) ? this.customConfig(subUniqueCode) : this.wPartDefaultConfig?.pointConfig;
        const drawOptions = {
            iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
            altitude: pointConfig?.altitude?.altitude
        };

        const queryParam: any = {
            phyLayerIDs: phyLayerID,
            where: where,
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

        //点部件
        const options = {
            onlyGetData: false, // 是否只返回数据
            geomType: geomType,
            queryParam: queryParam,
            drawParam: {
                tagName: this.layerName,
                clusterOption: clusterOption,
                clickCallback: debounce(clickCallback, 200),
                layerName: this.layerName,
                drawOptions: drawOptions
            },
            subTypeName: subTypeName,
            subUniqueCode: subUniqueCode
        };
        if (!partsData) {
            this.loadDataState(true);
        }
        this.emap.drawParts(options, partsData, (dataList: any) => {
            this.cachePointData(dataList, options);
        });
    }

    loadLineOrPlogyn(part: any, where: string) {
        const layerNameCache = this.layerName;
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
                where: where,
                layerName: layerNameCache,
                options: {
                    comCallbak: () => {
                        this.loadDataState(false);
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
        this.loadDataState(true);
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
        else this.loadLineOrPlogyn(part, where);
    }

    cachePointData(dataList: any, options: any) {
        // this.emap.drawParts(options, dataList);
        this.loadDataState(false);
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
        this.emap.removeLayer(this.layerName);
        this.loadDataState(false); //隐藏加载状态
    }

    get infoData() {
        if (!this.config || !this.config.configuration) return {};
        let { layerTreeStyle } = reduceConfig(this.config.configuration);
        return layerTreeStyle?.partAdvancedStyle;
    }

    get wPartDefaultConfig() {
        return this.infoData?.WPartDefaultConfig;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    async getPartsData() {
        const params = {
            orderfield: "SUB_UNIQUE_CODE",
            returntree: true,
            mapId: this.mapId,
            queryAll: true
        };
        this.emap.getMainSubTypeTree(params, (tree: any) => {
            this.subTree = {};
            for (const mainItem of tree) {
                const mainTypeName = mainItem.mainTypeName;
                const mainUniqueCode = mainItem.mainUniqueCode;
                const childrens = mainItem.childrens;
                for (const subItem of childrens) {
                    const subUniqueCode = subItem.subUniqueCode + "";
                    this.subTree[subUniqueCode] = { ...subItem, mainTypeName, mainUniqueCode };
                }
            }
        });
    }

    mounted() {
        this.layerLoadingEnable = this.developerSetting?.layerLoadingEnable || false;
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PartsNoPanel2d.staticData = data;
PartsNoPanel2d.staticConfig = {};
PartsNoPanel2d.staticInteraction = {};
PartsNoPanel2d.getConfigs = getConfigs;

export default PartsNoPanel2d;
