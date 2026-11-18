import { Vue, Component, Prop, Watch, Emit } from "vue-property-decorator";
import { debounce, filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { reduceConfig, getInteraction, getmappingPara, getstringifyPara, cleanUrl, resolveXuanzangServerUrl } from "@/common/utils/function";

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
class PartsNoPanelXZ2d extends Vue {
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
    filterCondition: any = []; // 查询条件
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
    drawVersion = 0;
    statVersion = 0;
    partsStatTask: Promise<any> | null = null;
    partsStatLoaded = false;
    partsStatRegionCode: string | undefined = undefined;
    interactionVersion = 0;
    downstreamVersion = 0;
    renderTask: Promise<any> = Promise.resolve();
    layerRendered = false;
    dataDirtyWhileHidden = false;
    isDestroyed = false;
    busListeners: Array<{ event: string; handler: Function }> = [];
    openedPopups: any[] = [];
    static activeInfoWindowByMap: WeakMap<object, PartsNoPanelXZ2d> = new WeakMap();

    @Watch("config", { immediate: true, deep: true })
    onData(nv: any) {
        if (nv?.configuration && this.emap?.baseInfo && this.$route.name === "view") {
            let curConfig: any = reduceConfig(this.config.configuration);
            this.mapId = curConfig?.layerTreeStyle?.mapId;
            const downstreamVersion = this.downstreamVersion;
            const task = this.getPartsData(this.paramInteraction?.regionCode);
            const statVersion = this.statVersion;
            task.then(() => {
                if (this.isDestroyed || downstreamVersion !== this.downstreamVersion || statVersion !== this.statVersion || !this.partsStatLoaded) return;
                if (this.isShow && this.paramInteraction?.subCode) this.showPartLayer();
            });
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

    get partPrimaryKey() {
        return this.developerSetting?.primaryKey ?? "gid";
    }

    get pgEnable() {
        return this.developerSetting?.pgEnable ?? true; // 默认直接查询PG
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
        const { defaultInfowindow, clickCenterZoom } = this.developerSetting || {};
        // 控制点位是否居中展示逻辑
        if (clickCenterZoom) this.clickCenterAndZoom(info.x, info.y);
        // 默认信息框触发逻辑控制
        if (defaultInfowindow !== false) {
            PartsNoPanelXZ2d.activeInfoWindowByMap.set(this.emap, this);
            this.$bus.$emit("parts-info-window", info, this.infoWindowStyle);
        }
        // 增加部件交互触发
        this.emitInteration(info);
    }

    // 点击自动居中
    clickCenterAndZoom(lng: number, lat: number) {
        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        this.emap.centerAndZoom(lng ?? center2d?.[0], lat ?? center2d?.[1], center2d?.[2]);
    }

    // 获取部件信息后再触发相关交互
    async emitInteration(info: any) {
        const hasClickInteraction = this.interactionValues.some(
            (item: any) => item?.interactionEnable && item.event === "click" && ["popup", "infoWindow", "component", "layer"].includes(item.action)
        );
        if (!hasClickInteraction) return;
        const keyValue = info?.[this.partPrimaryKey];
        if (keyValue === undefined || keyValue === null) return;
        const version = ++this.interactionVersion;

        const params = {
            phyLayerId: info?.phyLayerID,
            keyField: info?.partPrimaryKey,
            keyFieldValues: [keyValue],
            pgEnable: this?.pgEnable,
            outFields: [],
            outGeometryEnable: false
        };
        let res: any;
        try {
            res = await this.service.post(cleanUrl(`${this.xzServerUrl}/unity/gis/event/execquerytask`), params);
        } catch (error) {
            console.error("部件详情查询失败", error);
            return;
        }
        if (version !== this.interactionVersion || this.isDestroyed || !this.isShow || res?.hasError || !Array.isArray(res?.result) || !res.result[0]) return;
        const interationInfo = { ...info, ...(res.result[0].attributes || {}) };
        const popupList = this.getPopupList(interationInfo, "click");
        const infoWindowList = this.getInfoWindowList(interationInfo);
        const componentList = this.getComponentList(interationInfo, "click");
        const layerList = this.getLayerActionList(interationInfo);
        forEach(popupList, (item: any) => {
            this.$popup.open(item, getmappingPara(interationInfo, item), getstringifyPara(interationInfo, item));
            this.openedPopups.push(item);
        });

        forEach(infoWindowList, (item: any) => {
            this.$bus.$emit(item.id, getmappingPara(interationInfo, item), this.infoWindowData);
        });

        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(interationInfo, item)));

        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(interationInfo, item)));
    }

    //菜单控制图层显隐逻辑
    async showActiveLayer() {
        if (!this.isShow || this.isDestroyed || !this.paramInteraction?.subCode) return;
        if (this.partsStatTask) {
            const version = ++this.downstreamVersion;
            const drawVersion = this.drawVersion;
            // 恢复显示时接管待执行的绘制，等待最新分类树，避免漏绘或使用旧区域的分类。
            while (this.partsStatTask) {
                await this.partsStatTask;
                if (version !== this.downstreamVersion || !this.isShow || this.isDestroyed) return;
            }
            // 配置更新可能已触发绘制，无需再次重绘。
            if (!this.partsStatLoaded || drawVersion !== this.drawVersion) return;
        }
        if (!this.layerRendered || this.dataDirtyWhileHidden || this.isMapV22CanvasGeometry) {
            this.dataDirtyWhileHidden = false;
            this.showPartLayer();
            return;
        }
        this.queueLayerVisibility(true);
    }

    hideActiveLayer() {
        // 复用已绘制图层时保留点击回调版本，仅取消未完成或需要移除的绘制。
        if (!this.layerRendered || this.isMapV22CanvasGeometry) ++this.drawVersion;
        ++this.interactionVersion;
        ++this.downstreamVersion;
        if (this.isMapV22CanvasGeometry) {
            this.layerRendered = false;
            this.queueLayerRemoval(this.drawVersion);
        } else {
            this.queueLayerVisibility(false);
        }
        this.clearInteractionContent();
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
        this.dataDirtyWhileHidden = false;
        this.clear();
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
            this.dataDirtyWhileHidden = true;
            return;
        }
        this.isShow = true;
        this.showPartLayer();
    }

    showPartLayer() {
        const version = ++this.drawVersion;
        ++this.interactionVersion;
        this.clearInteractionContent();
        this.layerRendered = false;
        this.dataDirtyWhileHidden = false;
        this.queueLayerRemoval(version);
        const { regionCode, subCode, regionType } = this.paramInteraction;
        const key = subCode + "";
        if (!subCode || !this.subTree[key]) {
            this.loadDataState(false);
            return;
        }
        this.layerInfo = { part: this.subTree[key] };
        this.layerInfo.region = this.getRegion(regionCode, regionType);
        this.showParts(<PartsLayerInfo>this.layerInfo.part, this.layerInfo.region);
    }

    queueLayerRemoval(version: number) {
        const task = this.renderTask
            .catch(() => undefined)
            .then(async () => {
                if (version !== this.drawVersion || this.isDestroyed) return;
                await this.emap?.removeLayer(this.layerName);
            });
        this.renderTask = task.catch(error => console.error("部件图层删除失败", error));
    }

    queueLayerVisibility(visible: boolean) {
        const task = this.renderTask
            .catch(() => undefined)
            .then(async () => {
                if (this.isDestroyed) return;
                if (this.emap?.baseInfo?.mapEngineVersion === "mapv26" && typeof this.emap?.changeLayerVisible === "function") {
                    const success = await this.emap.changeLayerVisible(this.layerName, visible);
                    if (success === false) throw new Error("图层" + (visible ? "显示" : "隐藏") + "失败");
                } else if (visible) {
                    await this.emap?.showLayer?.(this.layerName);
                } else {
                    await this.emap?.hideLayer?.(this.layerName);
                }
            });
        this.renderTask = task.catch(error => console.error("部件图层" + (visible ? "显示" : "隐藏") + "失败", error));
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
        this.hideActiveLayer();
    }

    onEventBus() {
        if (this.id) {
            const handler = (active: any) => {
                if (typeof active === "boolean") this.layerControl(active);
            };
            this.$bus.$on(this.id, handler, this);
            this.busListeners.push({ event: this.id, handler });
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            const handler = async (idata: any, other: any) => {
                if (this.isDestroyed) return;
                const action = other ? other.layerOnType : item.layerDownstreamAction;
                // 控制动作不依赖分类树，立即执行并使待执行的绘制交互失效。
                if (["layerHide", "layerReset", "onCancel", "clear"].includes(action)) {
                    (<any>this)[action]();
                    return;
                }
                const version = ++this.downstreamVersion;
                const previousRegionCode = this.paramInteraction?.regionCode;
                this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                    if (Array.isArray(objValue)) return srcValue;
                });
                const regionChanged = idata?.regionCode !== undefined && idata.regionCode !== previousRegionCode;
                if (regionChanged) {
                    if (idata.regionType === undefined) delete this.paramInteraction.regionType;
                }
                if (regionChanged || (!this.partsStatTask && (!this.partsStatLoaded || this.partsStatRegionCode !== this.paramInteraction?.regionCode))) {
                    this.getPartsData(this.paramInteraction?.regionCode);
                }
                // 同一区域的后续交互也要等待分类树，且只执行最后一次选择。
                while (this.partsStatTask) {
                    await this.partsStatTask;
                    if (version !== this.downstreamVersion || this.isDestroyed) return;
                }
                if (version !== this.downstreamVersion || this.isDestroyed) return;
                if (other) {
                    (<any>this)?.[other.layerOnType]?.();
                } else {
                    (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
                }
            };
            this.$bus.$on(item.id, handler, this);
            this.busListeners.push({ event: item.id, handler });
        });
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.isDestroyed = true;
        ++this.statVersion;
        forEach(this.busListeners, ({ event, handler }) => this.$bus.$off(event, handler, this));
        this.busListeners = [];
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

    async renderLayer(version: number, draw: () => Promise<any>) {
        this.renderTask = this.renderTask
            .catch(() => undefined)
            .then(async () => {
                if (version !== this.drawVersion || !this.isShow || this.isDestroyed) return;
                await draw();
                if (version !== this.drawVersion || !this.isShow || this.isDestroyed) {
                    this.layerRendered = false;
                    await this.emap.removeLayer(this.layerName);
                } else {
                    this.layerRendered = true;
                }
            });
        await this.renderTask;
    }

    //加载点部件
    async loadPointParts(part: any, region: any, partsData: any = null) {
        const version = this.drawVersion;
        this.loadDataState(true);
        const { phyLayerID, subTypeName, subUniqueCode, mainUniqueCode, mainTypeName } = part;
        const clickCallback = (e: any, _pixel: any, _coordinate: any, clusterSize?: number) => {
            if (!Array.isArray(e) || !e[0] || e[0].childs || (clusterSize || 0) > 1 || version !== this.drawVersion || !this.isShow) return;
            const info = {
                ...e?.[0],
                ...e?.[1],
                ...e[0]?.attributes,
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
        const { cluster, regionKeyFieldList: regionKeyFieldListSeting } = this.developerSetting || {};
        const clusterOption = {
            clusterType: 0,
            level: cluster?.level ?? 24,
            distance: cluster?.distance ?? 50,
            style: {
                type: "simple-marker",
                style: "circle",
                color: [255, 0, 0, 0.6],
                size: "20px",
                outline: { color: [255, 168, 0, 1], width: 2 }
            },
            critical: 10,
            labelStyle: { type: "text", color: [255, 255, 255, 1], text: "", zlevel: 1, xoffset: "0px", yoffset: "0px", font: { family: "Arial", size: 10 } }
        };
        const pointConfig = this.customConfig(subUniqueCode) ? this.customConfig(subUniqueCode) : this.wPartDefaultConfig?.pointConfig;
        const iconWidth = Number(pointConfig?.iconSize?.iconSizeW);
        const iconHeight = Number(pointConfig?.iconSize?.iconSizeH);
        const drawOptions = {
            iconSize: { width: pointConfig?.iconSize?.iconSizeW, height: pointConfig?.iconSize?.iconSizeH },
            altitude: pointConfig?.altitude?.altitude,
            ...(Number.isFinite(iconWidth) && iconWidth > 0 ? { iconWidth } : {}),
            ...(Number.isFinite(iconHeight) && iconHeight > 0 ? { iconHeight } : {})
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

        try {
            if (partsData === null) partsData = await this.getPartsMapData(queryParam);
            if (version !== this.drawVersion || !this.isShow || this.isDestroyed) return;
            if (!Array.isArray(partsData) || partsData.length === 0) return;
            const params = [partsData, true, false, null, null, false, this.layerName, debounce(clickCallback, 200), null, clusterOption, false, this.layerName, null, drawOptions];
            await this.renderLayer(version, () => this.emap.showMultiObjectCurrentPosition(...params));
        } catch (error) {
            console.error("点部件绘制失败", error);
        } finally {
            if (version === this.drawVersion) this.loadDataState(false);
        }
    }

    @Watch("emap")
    onEmap(nv: any) {
        if (nv?.baseInfo && this.config?.configuration && this.$route.name === "view") this.onData(this.config);
    }

    async loadLineOrPlogyn(part: any, region: any) {
        const version = this.drawVersion;
        this.loadDataState(true);
        const layerNameCache = this.layerName;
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
        const { regionKeyFieldList: regionKeyFieldListSeting } = this.developerSetting || {};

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

        let partsData: any[];
        try {
            partsData = await this.getPartsMapData(queryParam, geomType);
        } catch (error) {
            console.error("线面部件查询失败", error);
            if (version === this.drawVersion) this.loadDataState(false);
            return;
        }
        if (version !== this.drawVersion || !this.isShow || this.isDestroyed) return;
        if (!partsData.length) {
            this.loadDataState(false);
            return;
        }

        const clickCallback = (mapV22Evt: any, mapV26Args: any) => {
            const e = mapV26Args ?? mapV22Evt;
            if (version !== this.drawVersion || !this.isShow || !Array.isArray(e) || !e[0] || !Array.isArray(e[3])) return;
            const info = {
                ...e[0],
                x: e[3][0],
                y: e[3][1],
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
            geomType === 3 ? "polygon" : "polyline",
            layerNameCache,
            partStyle,
            parthStyle,
            true,
            this.partPrimaryKey,
            null,
            null,
            null,
            this.emap?.baseInfo?.mapEngineVersion === "mapv26" ? null : true,
            true,
            {
                layerId: this.layerName
            },
            this.layerName,
            clickCallback
        ];

        try {
            await this.renderLayer(version, () => this.emap.locateFeatureByCoords(...params));
        } catch (error) {
            console.error("线面部件绘制失败", error);
        } finally {
            if (version === this.drawVersion) this.loadDataState(false);
        }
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
    async getPartsMapData(options: { phyLayerId: number | string; keyField?: string; keyFieldValues?: any; where?: string; subUniqueCode?: string }, geomType: number = 1) {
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
        if (res?.hasError || !Array.isArray(res?.result)) throw new Error("部件查询返回无效结果");
        const data = res.result;
        if (geomType !== 1) {
            const isMapV26 = this.emap?.baseInfo?.mapEngineVersion === "mapv26";
            return data.flatMap((feature: any) => {
                const attributes = feature?.attributes || feature?.properties || {};
                const id = attributes[this.partPrimaryKey];
                const geometry = feature?.geometry;
                if (id == null || !geometry) return [];
                // 转换为 EsriJSON 后移除 GeoJSON 坐标，避免引擎优先按 coordinates 解析。
                const { coordinates, ...geometryProperties } = geometry;
                if (geomType === 2) {
                    const paths = Array.isArray(geometry.paths)
                        ? geometry.paths
                        : Array.isArray(coordinates)
                        ? geometry.type === "MultiLineString" || Array.isArray(coordinates?.[0]?.[0])
                            ? coordinates
                            : [coordinates]
                        : null;
                    if (!paths?.length) return [];
                    const normalizedGeometry = { ...geometryProperties, type: "polyline", paths };
                    return [{ ...feature, id, attributes, geometry: normalizedGeometry, ...(isMapV26 ? { paths } : {}) }];
                }
                const rings = Array.isArray(geometry.rings)
                    ? geometry.rings
                    : Array.isArray(coordinates)
                    ? geometry.type === "MultiPolygon" || Array.isArray(coordinates?.[0]?.[0]?.[0])
                        ? coordinates.flat()
                        : coordinates
                    : null;
                if (!rings?.length) return [];
                const normalizedGeometry = { ...geometryProperties, type: "polygon", rings };
                return [{ ...feature, id, attributes, geometry: normalizedGeometry, ...(isMapV26 ? { rings } : {}) }];
            });
        }
        if (!data.length) return [];
        const symbolUrl = cleanUrl(`${this.frontUrl}/symbol/${subUniqueCode}.png`);
        const size: any = await this.getImgSize(symbolUrl);
        const iconUrl = size.width || size.height ? symbolUrl : cleanUrl(`${this.frontUrl}/symbol/20100.png`);
        return data.flatMap((feature: any) => {
            const id = feature?.attributes?.[this.partPrimaryKey];
            if (id == null || feature?.geometry?.x == null || feature?.geometry?.y == null) return [];
            const x = Number(feature?.geometry?.x);
            const y = Number(feature?.geometry?.y);
            if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
            return [{ id, objectID: id, attributes: feature.attributes, symbolType: -1, symbolUrl: iconUrl, scale: 0.5, x, y }];
        });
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

    getFilterString(subUniqueCode: any) {
        this.filterCondition = this.paramInteraction?.filterCondition || [];
        this.filterArray = this.paramInteraction?.filterArray;
        const filterArray = Array.isArray(this.filterArray) ? this.filterArray : [];
        if (filterArray.length) {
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

    get isMapV22CanvasGeometry() {
        return this.emap?.baseInfo?.mapEngineVersion !== "mapv26" && (this.geomTypeCache === 2 || this.geomTypeCache === 3);
    }

    clearInteractionContent() {
        forEach(this.openedPopups, item => this.$popup.close(item));
        this.openedPopups = [];
        if (this.emap && PartsNoPanelXZ2d.activeInfoWindowByMap.get(this.emap) === this) {
            this.emap.hideInfoWindowEx("parts-info-window-uu-xuanzang-id");
            PartsNoPanelXZ2d.activeInfoWindowByMap.delete(this.emap);
        }
        this.loadDataState(false);
    }

    clear() {
        ++this.statVersion;
        this.partsStatTask = null;
        this.partsStatLoaded = false;
        ++this.drawVersion;
        ++this.interactionVersion;
        ++this.downstreamVersion;
        this.layerRendered = false;
        this.dataDirtyWhileHidden = false;
        this.emap?.removeLayer(this.layerName);
        this.clearInteractionContent();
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

    // 查询统计数据
    getPartsData(regionCode?: string) {
        this.partsStatLoaded = false;
        this.partsStatRegionCode = regionCode;
        const task = this.fetchPartsData(regionCode).finally(() => {
            if (this.partsStatTask === task) this.partsStatTask = null;
        });
        this.partsStatTask = task;
        return task;
    }

    async fetchPartsData(regionCode?: string) {
        const version = ++this.statVersion;
        const { serverURL, sceneId } = this.emap?.baseInfo || {};
        if (!serverURL || sceneId == null) return;
        const resolvedServerUrl = resolveXuanzangServerUrl(serverURL);
        const params: any = { sceneUid: sceneId };
        if (this.mapId) params.themeId = this.mapId;
        if (regionCode) params.regionCode = regionCode;
        let res: any;
        try {
            res = await this.service.post(cleanUrl(`${resolvedServerUrl}/unity/gis/stat/querypartregionstat`), params);
        } catch (error) {
            if (version === this.statVersion) this.subTree = {};
            console.error("部件统计查询失败", error);
            return;
        }
        if (version !== this.statVersion || this.isDestroyed) return;
        if (res?.hasError || !Array.isArray(res?.result)) {
            this.subTree = {};
            console.error("部件统计查询返回无效结果", res);
            return;
        }
        const data = res.result;
        const resData = data
            .filter((item: any) => item?.extraData)
            .map((item: any) => {
                const { mainUniqueCode, mainTypeName, num } = item.extraData;
                return {
                    mainUniqueCode,
                    mainTypeName,
                    nums: num,
                    childrens:
                        Array.isArray(item.children) && item.children.length > 0
                            ? item.children
                                  .filter((cItem: any) => cItem?.extraData)
                                  .map((cItem: any) => {
                                      const { subTypeName, geomType, num, subUniqueCode, phyLayerId } = cItem.extraData;
                                      return {
                                          subTypeName,
                                          geomType,
                                          subUniqueCode,
                                          phyLayerID: phyLayerId,
                                          nums: num
                                      };
                                  })
                            : []
                };
            });

        this.subTree = {};
        for (const mainItem of resData) {
            const mainTypeName = mainItem.mainTypeName;
            const mainUniqueCode = mainItem.mainUniqueCode;
            const childrens = mainItem.childrens;
            for (const subItem of childrens) {
                const subUniqueCode = subItem.subUniqueCode + "";
                this.subTree[subUniqueCode] = { ...subItem, mainTypeName, mainUniqueCode };
            }
        }
        this.partsStatLoaded = true;
        return resData;
    }

    mounted() {
        this.layerLoadingEnable = this.developerSetting?.layerLoadingEnable || false;
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PartsNoPanelXZ2d.staticData = data;
PartsNoPanelXZ2d.staticConfig = settings;
PartsNoPanelXZ2d.staticInteraction = interaction;
PartsNoPanelXZ2d.getConfigs = getConfigs;

export default PartsNoPanelXZ2d;
