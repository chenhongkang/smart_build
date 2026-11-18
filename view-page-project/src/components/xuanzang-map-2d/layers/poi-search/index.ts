// @ts-nocheck
import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { forEach, isBoolean, merge, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { resolveXuanzangServerUrl } from "@/common/utils/function";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import "./index.scss";
import "./indexmini.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

const POPUP_DOM_ID = "poiPopUp";

@WithRender
@Component(componentOpts)
class PoiSearchXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop({ default: "2d" }) mapType!: string;
    @Prop() resourcePack!: any;

    paramInteraction: any = {};

    currentPoiType: any;
    poiTypes: any[] = [];
    poiKey: string = "";
    poiTotal: number = 0;
    pageArray: Array<number> = [];
    currentPageNo: number = 1;
    poiResults: Array<any> = [];
    selectPoiId: string | number = "";
    resultContentShow: boolean = false;
    searchingServer: boolean = false;
    resultTipText: string = "";
    layerName: string = "poiSearchLayer";
    externalClick: ((info: any) => void) | null = null;
    externalPoiIconClick: ((info: any) => void) | null = null;
    externalCalcleClick: (() => void) | null = null;
    backInfoCache: any = {};
    regionSearchEnable: boolean = true;
    clickResultsClosePanelEnable: boolean = true;
    autoFoldEnable: boolean = false;
    tempPoiData: Array<any> = [];
    outerPopup: boolean = false;
    intervalTimer: number = 0;
    popWidth: number = 0;
    popHeight: number = 0;
    isShow: boolean = false;
    externalStyle: any = {};
    private poiSelectionRevision = 0;
    private poiLayerRevision = 0;
    private poiLayerTask: Promise<any> = Promise.resolve();
    private poiSearchRevision = 0;
    private poiDestroyed = false;

    enqueuePoiLayerTask(task: () => any) {
        this.poiLayerTask = this.poiLayerTask.catch(() => undefined).then(task);
        this.poiLayerTask.catch(error => console.error("兴趣点图层操作失败:", error));
        return this.poiLayerTask;
    }

    removePoiLayer() {
        this.poiLayerRevision++;
        if (this.isMapv26) return this.enqueuePoiLayerTask(() => this.emap.removeLayer(this.layerName));
        return this.emap.removeLayer(this.layerName);
    }

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    get layerConfig() {
        return this.config && getConfigs(this.config);
    }

    get style() {
        if (this.externalStyle.style) {
            return { ...this.layerConfig.style, ...this.externalStyle.style };
        }
        return this.layerConfig.style;
    }

    get panelStyle() {
        return this.layerConfig.panelStyle;
    }

    get resultStyle() {
        return this.layerConfig.resultStyle;
    }

    get poiConfig() {
        if (this.layerConfig?.poiConfig) {
            return this.layerConfig.poiConfig;
        }
    }

    get commonConfig() {
        return this.layerConfig.commonConfig;
    }

    get pageSize() {
        return this.poiConfig?.limitCount;
    }

    get customScheme() {
        const schemes: any[] = [];
        this.poiConfig?.customScheme.forEach((scheme: any) => {
            scheme.enable && schemes.push(scheme);
        });
        return schemes;
    }

    get maxPage() {
        return Math.ceil(this.poiTotal / this.pageSize);
    }

    get maxPageItemSize() {
        if (this.style.panelsize === "normal") {
            return 5;
        }
        return 3;
    }

    get resultTagConfig() {
        return this.layerConfig.resultTagConfig;
    }

    get resultTagField() {
        return this.layerConfig.resultTagConfig;
    }

    mounted() {
        if (this.$route.name !== "view") {
            this.isShow = true;
        }
        this.poiTypesFormat();
        if (this.$route.name !== "view") {
            this.poiKey = "超市";
            this.searchPoi();
        }
        this.autoFoldEnable = this.poiConfig?.autoFoldEnable;
    }

    initSampleData() {
        this.resultContentShow = true;
        this.poiResults = [
            {
                objectID: "poi1",
                symbolType: "geo1",
                hSymbolUrl: "custom_select1.gif",
                x: -1,
                y: -1,
                address: "字段",
                addressName: "字段",
                displayAddressName: "字段1字段1字段1字段1",
                imageInfo: {
                    src: this.resourcePack.xzFrontUrl + `/symbol/custom_geo1.gif`,
                    hSrc: this.resourcePack.xzFrontUrl + `/symbol/custom_select1.gif`
                },
                tagText: "标签",
                customField0: "字段1字段1字段1字段1",
                customField1: "字段2字段2字段2字段2",
                customField2: "字段3字段3字段3字段3",
                customField3: "字段4字段4字段4字段4",
                // 保留原本的属性
                originAttributes: {}
            }
        ];
    }

    poiKeyClear() {
        const searchValue = this.poiKey.trim();
        if (!searchValue) {
            this.clearResult();
        }
    }

    poiKeyChange(row: { type: string }) {
        const searchValue = this.poiKey.trim();

        if (row.type === "click") {
            if (this.externalCalcleClick && typeof this.externalCalcleClick === "function") {
                this.externalCalcleClick();
            }
            this.clearResult();
            return;
        }

        if (!searchValue) {
            this.clearResult();
            return;
        }

        if (row.type === "enter") {
            this.searchPoi();
            return;
        }
    }

    async searchPoi(page = 1) {
        if (this.poiDestroyed) return;
        const searchKey = this.poiKey.trim();
        if (searchKey.length === 0) {
            return;
        }
        if (!this.currentPoiType) {
            console.error("未配置兴趣点");
            return;
        }
        // 开始搜索代码
        this.poiSelectionRevision++;
        const revision = ++this.poiSearchRevision;
        const params = {
            configId: this.currentPoiType?.id,
            address: searchKey,
            pageSize: this.pageSize,
            pageNo: page - 1, // 后端接口分页从0开始,部分类型从1开始，需后端适配
            token: this.currentPoiType?.token,
            bounds: this.currentPoiType?.bounds,
            resourceType: this.commonConfig?.dataSourceType || 1,
            geometry: ""
        };
        this.searchingServer = true;
        if (this.poiConfig?.mapExtentFilter) {
            if (this.isMapv26) {
                const extent = this.emap.getMapExtent();
                if (Array.isArray(extent) && extent.length === 4 && extent.every(value => value !== undefined && value !== null)) {
                    params.bounds = extent.join(",");
                }
            } else {
                this.emap.getMapExtent(extent => {
                    if (extent && extent[0]) {
                        const { xmin, ymin, xmax, ymax } = extent[0];
                        if (xmin !== undefined && ymin !== undefined && xmax !== undefined && ymax !== undefined) {
                            params.bounds = `${xmin},${ymin},${xmax},${ymax}`;
                        }
                    }
                });
            }
        }
        try {
            const res: any = await this.service.post(resolveXuanzangServerUrl(this.resourcePack.serverURL) + "/unity/gis/resource-manager/poi/query", params);
            if (this.poiDestroyed || revision !== this.poiSearchRevision) return;
            const requestError = !res || res.hasError || !Array.isArray(res.result);
            if (requestError) this.resultTipText = "服务器请求错误";
            this.resultContentShow = true;
            this.searchPoiBack(requestError ? [] : res.result, page, requestError, searchKey, res?.totalCount ?? 0);
        } catch (error) {
            if (this.poiDestroyed || revision !== this.poiSearchRevision) return;
            console.error("兴趣点查询失败:", error);
            this.resultTipText = "服务器请求错误";
            this.resultContentShow = true;
            this.searchPoiBack([], page, true, searchKey, 0);
        } finally {
            if (revision === this.poiSearchRevision) this.searchingServer = false;
        }
    }

    searchPoiBack(data: any[], page: number, requestError: boolean, searchKey: string, totalCount: number) {
        if (this.poiDestroyed) return;
        this.backInfoCache = {};
        // 此处是为了避免清空兴趣点搜索框后，前面的搜索才返回结果
        const searchValue = this.poiKey.trim();
        if (!searchValue.length) {
            this.clearResult();
            return;
        }
        if (searchKey !== searchValue) {
            return;
        }
        // page===1代表第一次加载。需重新计算总数和页面
        if (page === 1) {
            this.poiTotal = totalCount;
            this.pageChange(1, true);
        }

        this.poiSelectionRevision++;
        this.selectPoiId = "";
        if (!data.length) {
            if (this.$route.name !== "view") {
                this.initSampleData();
            } else {
                this.removePoiLayer();
                this.poiResults = [];
                !requestError && (this.resultTipText = "没有相关搜索结果");
            }
            return;
        }

        this.tempPoiData = JSON.parse(JSON.stringify(data));
        this.drawPoints(data);
    }

    pageOption(type: string) {
        let currentPageCache = this.currentPageNo;
        if (type === "minus") {
            if (currentPageCache <= 1) {
                return;
            }
            currentPageCache -= 1;
        } else {
            if (currentPageCache >= this.maxPage) {
                return;
            }
            currentPageCache += 1;
        }
        this.pageChange(currentPageCache);
    }

    pageChange(page: number, force = false) {
        if (!force && this.currentPageNo === page) {
            return;
        }

        this.currentPageNo = page;
        if (page + 2 > 99) {
            this.computePageArray(3);
        } else {
            this.computePageArray(this.maxPageItemSize);
        }

        if (!force) {
            this.searchPoi(page);
        }
    }

    computePageArray(length: number) {
        const pageNo = this.currentPageNo;
        const centerIndex = Math.ceil(length / 2);
        const minInterval = centerIndex - 1;
        const maxInterval = length - centerIndex;
        const minValue = pageNo - minInterval;
        const maxValue = pageNo + maxInterval;
        if (minValue < 1) {
            this.setPageArray(length, 1);
            return;
        }

        if (maxValue >= this.maxPage) {
            let startPage = this.maxPage - length + 1;
            if (startPage < 1) {
                startPage = 1;
            }
            this.setPageArray(length, startPage);
            return;
        }

        this.setPageArray(length, minValue);
    }

    setPageArray(length: number, startPage: number) {
        const pageArrayCache = [];
        for (let i = 0; i < length; i++) {
            const page = startPage + i;
            if (page > this.maxPage) {
                break;
            }
            pageArrayCache.push(page);
        }
        this.pageArray = [...pageArrayCache];
    }

    KeyRegExp(val: string, keyword: string) {
        val = val + "";
        if (val.indexOf(keyword) !== -1 && keyword !== "") {
            return val.replace(keyword, '<font color="#3A90F6">' + keyword + "</font>");
        } else {
            return val;
        }
    }

    dateParse(data: any[], needConcate: boolean) {
        const searchValue = this.poiKey.trim();
        const jsonInfo = data.map((item: any, index: number) => {
            const id = index + 1;
            if (needConcate && this.commonConfig.concateAddressName) {
                if (item.name) {
                    item.address = item.name + "(" + item.address + ")";
                } else if (item.addressName) {
                    item.address = item.addressName + "(" + item.address + ")";
                }
            }
            const addressNameField = "address";
            return {
                id: id + "",
                objectID: `poi${id}`,
                symbolType: `geo${id}`,
                hSymbolUrl: `custom_select${id}.gif`,
                x: item.coordinateX,
                y: item.coordinateY,
                address: this.KeyRegExp(item.address, searchValue),
                addressName: item.addressName,
                // 新增用于展示的字段
                displayAddressName: this.KeyRegExp(<string>item[addressNameField], searchValue),
                imageInfo: {
                    src: this.resourcePack.xzFrontUrl + `/symbol/custom_geo${id}.gif`,
                    hSrc: this.resourcePack.xzFrontUrl + `/symbol/custom_select${id}.gif`
                },
                tagText: <string>item[this.poiConfig?.resultTagField],
                // 保留原本的属性
                originAttributes: {
                    ...item
                }
            };
        });
        return jsonInfo;
    }

    drawPoints(data: Array<any>) {
        if (this.poiDestroyed) return;
        this.poiSelectionRevision++;
        const jsonInfo = this.dateParse(data, true);
        this.poiResults = jsonInfo;
        if (this.isMapv26) {
            const revision = ++this.poiLayerRevision;
            this.enqueuePoiLayerTask(() => {
                if (revision !== this.poiLayerRevision) return;
                return this.emap.showMultiObjectCurrentPosition(this.layerName, {
                    data: jsonInfo,
                    zoom: true,
                    clear: true,
                    renderOptions: { singleSelected: true },
                    onClick: event => {
                        if (revision === this.poiLayerRevision) this.clickCallBack([event.data]);
                    }
                });
            });
            return;
        }
        const options = { singleSelected: true, mouseOverHighLight: false };
        this.emap.showMultiObjectCurrentPosition(jsonInfo, true, true, -1, null, true, this.layerName, this.clickCallBack, null, null, null, this.layerName, null, options);
    }

    clickCallBack(e: Array<any> | { id: string; properties: any }) {
        const data = e?.[0];
        if (!data) return;
        this.poiSelectionRevision++;
        const objectId = data.objectID as string;
        this.selectPoiId = objectId || "";
        const info = {
            objectId: this.selectPoiId,
            emap: this.emap,
            address: data.address,
            x: data.x as number,
            y: data.y as number
        };
        if (this.poiConfig.showPop) this.showPop(info);
    }

    async poiResultClick(item: any) {
        const revision = ++this.poiSelectionRevision;
        this.selectPoiId = item.objectID || "";
        this.callBack(item, false);
        if (this.clickResultsClosePanelEnable) {
            this.resultContentShow = false;
        }
        if (this.isMapv26) {
            await this.emap.highLightMultiObjectCurrentPosition(this.layerName, {
                objectIds: [this.selectPoiId],
                // The compat facade recognizes the standard signature by objectIDs.
                objectIDs: [this.selectPoiId],
                zoom: true
            });
            if (revision !== this.poiSelectionRevision) return;
            if (this.poiConfig.showPop) this.showPop(item);
        } else {
            this.emap.highLightMultiObjectCurrentPosition(this.selectPoiId, true, null, null, this.layerName, {});
        }
    }

    poiInputClick() {
        if (this.poiKey.length > 0) {
            this.resultContentShow = true;
        }
    }

    showPop = (info: any) => {
        const param = this.outerPopup
            ? this.showOuterPop(info)
            : {
                  id: "poiPop",
                  x: info.x,
                  y: info.y,
                  title: "兴趣点详情",
                  options: {
                      offsetY: 10,
                      offsetX: 0
                  },
                  content: `<div style="padding: 10px; background-color: #fff;border-radius: 4px;">${info.address}</div>`
              };
        if (this.isMapv26) {
            const content = this.outerPopup
                ? param.content
                : `<div style="padding: 16px; background: #fff; border-radius: 6px; color: #333; font-size: 16px; line-height: 24px; white-space: nowrap;">${info.address}</div>`;
            this.emap.showInfoWindow(param.id, content, Number(param.x), Number(param.y), { anchor: "top" }, this.outerPopup ? param.options : { ...param.options, offsetY: -48 });
        } else {
            this.emap.showInfoWindowEx(param);
        }
    };

    showOuterPop(info: any) {
        const infoContent = document.createElement("div");
        infoContent.setAttribute("id", POPUP_DOM_ID);
        infoContent.style.width = `${this.popWidth}px`;
        infoContent.style.height = `${this.popHeight}px`;
        const param = {
            id: "poiPop",
            x: info.x,
            y: info.y,
            title: "",
            content: infoContent,
            options: {
                offsetY: 10,
                offsetX: 0
            }
        };
        return param;
    }

    getDomWai(e: Array<any>) {
        // 先清除之前的定时器，防止连续频繁点击出现的循环回调问题
        window.clearInterval(this.intervalTimer);
        this.intervalTimer = window.setInterval(() => {
            const dom = document.getElementById(POPUP_DOM_ID);
            if (dom) {
                window.clearInterval(this.intervalTimer);
                this.callBack(e[0], true);
            }
        }, 300);
    }

    clearResult() {
        this.poiSearchRevision++;
        this.searchingServer = false;
        this.poiSelectionRevision++;
        this.poiResults = [];
        this.selectPoiId = "";
        this.resultContentShow = false;
        this.pageArray = [];
        this.poiTotal = 0;
        this.backInfoCache = {};
        this.removePoiLayer();
        if (this.isMapv26) {
            this.emap.hideInfoWindow("poiPop");
        } else {
            this.emap.hideInfoWindowEx("poiPop");
        }
    }

    changeType(config: any) {
        this.currentPoiType = { ...config };
        this.clearResult();
        this.searchPoi(1);
    }

    setRegion(region: any | null | undefined) {
        if (region) {
            const { code, name, type, regionId } = region;
            return { regionCode: code, regionName: name, regionType: type, regionId };
        }
        return null;
    }

    async getRegionInfo(info: any) {
        const { x, y, address, addressName, originAttributes } = info;
        if (originAttributes.objectId) originAttributes.objectId = `poi${originAttributes.objectId}`;
        const backInfo: any = {
            ...originAttributes,
            x,
            y,
            address,
            addressName,
            city: null,
            district: null,
            street: null,
            community: null,
            cell: null
        };
        if (!this.poiConfig?.regionEnable) {
            return backInfo;
        }
        this.service.get(`${resolveXuanzangServerUrl(this.resourcePack.serverURL)}/unity/gis/region/getallregionbyxy?x=${x}&y=${y}&packUid=${this.resourcePack.packUid}`).then((res: any) => {
            if (!res.hasError) {
                const regionInfo = <any>(<unknown>res.result);
                backInfo.city = this.setRegion(regionInfo?.city);
                backInfo.district = this.setRegion(regionInfo?.district);
                backInfo.street = this.setRegion(regionInfo?.street);
                backInfo.community = this.setRegion(regionInfo?.community);
                backInfo.cell = this.setRegion(regionInfo?.cell);
            } else {
                console.error("获取行政区划信息失败");
            }
            return backInfo;
        });
    }

    poiTypesFormat() {
        this.clickResultsClosePanelEnable = this.poiConfig?.clickResultsClosePanelEnable;
        this.poiTypes = this.customScheme;
        if (this.poiTypes.length > 0) {
            this.currentPoiType = this.poiTypes[0];
        } else {
            this.currentPoiType = undefined;
        }
    }

    @Watch("customScheme", { immediate: true, deep: true })
    onCustomScheme(nv: any) {
        this.poiTypesFormat();
    }

    @Watch("resultTagField", { immediate: true, deep: true })
    onResultTagField(nv: any) {
        this.updatePoiResults();
    }

    @Watch("isShow", { immediate: true, deep: true })
    onShow(nv: any) {
        if (!this.isShow) {
            this.clearResult();
        }
    }

    updatePoiResults() {
        const data = JSON.parse(JSON.stringify(this.tempPoiData));
        const jsonInfo = this.dateParse(data, false);
        this.poiResults = jsonInfo;
    }

    async callBack(info: any, isPoiIconClick: boolean) {
        if (typeof this.externalClick !== "function" || (isPoiIconClick && typeof this.externalPoiIconClick !== "function")) {
            return;
        }
        const objectId = info.objectID;
        let backInfo = null;
        if (objectId && this.backInfoCache[objectId]) {
            backInfo = this.backInfoCache[objectId];
        } else {
            // 查询行政区划信息
            backInfo = await this.getRegionInfo(info);
            backInfo.city && (this.backInfoCache[objectId] = backInfo);
        }
        if (isPoiIconClick) {
            this.externalPoiIconClick && this.externalPoiIconClick(backInfo);
        } else {
            this.externalClick && this.externalClick(backInfo);
        }
    }

    showActiveLayer() {
        this.isShow = true;
    }

    hideActiveLayer() {
        this.clearResult();
        this.isShow = false;
    }

    layerControl(active: boolean) {
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerShow() {}

    layerHide() {}

    created() {
        this.onEventBus();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                },
                this
            );
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
                    }
                },
                this
            );
        });
    }

    beforeDestroy() {
        this.poiDestroyed = true;
        this.clearResult();
        if (this.intervalTimer) window.clearInterval(this.intervalTimer);
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

PoiSearchXZ2d.staticData = data;
PoiSearchXZ2d.staticConfig = settings;
PoiSearchXZ2d.staticInteraction = interaction;
PoiSearchXZ2d.getConfigs = getConfigs;

export default PoiSearchXZ2d;
