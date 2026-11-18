import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, merge, mergeWith, isArray, find } from "lodash-es";
import { getConfigs } from "./utils/get-config";
// import settings from "./config/settings.json";
// import data from "./config/data.json";
// import interaction from "./config/interaction.json";
import { getStaticData, getInteraction, getmappingPara, getstringifyPara, dealJump } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class Grid extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    usageId?: number = undefined;
    options: any = undefined;
    filterString: string = "";
    paramInteraction: any = {};
    foucusInteration: any = null;
    popShow: boolean = false;
    popupInfo: any = {};
    subFieldColor: any = {};
    /**
     * 选中网格的信息存储
     */
    selectedGrid: any = null;
    tempMouseMoveEventInfo: string = "";
    infoWindowList: Array<object> = [];

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get layerInterConfig() {
        return this.config && getConfigs(this.config)?.other;
    }

    get otherConfig() {
        return this.config && getConfigs(this.config)?.other?.config;
    }

    get customConfig() {
        return this.config && getConfigs(this.config);
    }

    get keyIdFiled() {
        return this.otherConfig?.keyFieldName || "id";
    }

    get clickConfig() {
        return this.config && getConfigs(this.config)?.clickConfig;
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
        this.showGridLayer();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    dealData() {
        const selectedConditions = this.customConfig?.selectedCondition;
        if (!Array.isArray(selectedConditions) || selectedConditions.length === 0) {
            return null;
        }
        let selected = selectedConditions.map((d: any) => {
            return {
                ...d,
                selectID: d.id
            };
        });
        return {
            keyFieldName: (selectedConditions[0] as any)?.keyFiled,
            selected
        };
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    getMovePopupList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "mouseOver", it, cpdata));
    }

    getMoveInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "mouseOver", it, idata));
    }

    calGeometryExtent(rings: any) {
        let xmin = Infinity,
            xmax = -Infinity,
            ymin = Infinity,
            ymax = -Infinity;
        rings.forEach((row: any) => {
            row.forEach((point: any) => {
                const x = point[0],
                    y = point[1];
                xmin = Math.min(xmin, x);
                xmax = Math.max(xmax, x);
                ymin = Math.min(ymin, y);
                ymax = Math.max(ymax, y);
            });
        });
        return { xmin, xmax, ymin, ymax };
    }

    clickCb(evt: any) {
        const attributes = evt[0];
        const coordinates = evt[3];
        const geometry = evt[1] ? evt[1].toJSON() : null;
        let info = {
            x: coordinates[0],
            y: coordinates[1],
            ...attributes,
            geometry
        };

        if (this.clickConfig.isClickZoom === "autoZoom") {
            let lng = coordinates[0],
                lat = coordinates[1];
            if (geometry && geometry.rings && geometry.rings.length > 0) {
                const extent = this.calGeometryExtent(geometry.rings);
                const { xmin, xmax, ymin, ymax } = extent;
                lng = (xmin + xmax) / 2;
                lat = (ymin + ymax) / 2;
            }
            const offdistance = this.clickConfig.pointOffsetDistance || 0;
            if (offdistance !== 0) {
                const screenPoint: { x: number; y: number } = this.emap.convertMapToScreen({ x: lng, y: lat });
                let { x: screenX, y: screenY } = screenPoint;
                screenY -= offdistance;
                const mapPoint: { x: number; y: number } = this.emap.convertScreenToMap({ x: screenX, y: screenY });
                lng = mapPoint.x;
                lat = mapPoint.y;
            }
            let center2d = null;
            if (this.clickConfig.clickZoomLevelEnable && this.clickConfig.clickZoomLevel) {
                center2d = this.clickConfig.clickZoomLevel;
            } else {
                center2d = this.emap.getCenterPointAndLevel()?.[0]?.split(",")[2];
            }
            this.emap.centerAndZoom(lng, lat, center2d);
        }

        /**
         * 判断是否为反选
         */
        if (this.selectedGrid && isEqual(this.selectedGrid, attributes)) {
            info = { inverse: true };
            this.selectedGrid = null;
        } else this.selectedGrid = attributes;

        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        let componentParaMap: any = {};
        forEach(componentList, (item: any) => {
            if (!componentParaMap[item.groupId]) {
                componentParaMap[item.groupId] = getmappingPara(info, item);
            }
            this.$bus.$emit(item.id, componentParaMap[item.groupId]);
        });
        let popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, info));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        let jumpList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, info));
        forEach(jumpList, (item: any) => dealJump(item, info));
        let layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, info));
        let layerParaMap: any = {};
        forEach(layerList, (item: any) => {
            if (!layerParaMap[item.groupId]) {
                layerParaMap[item.groupId] = getmappingPara(info, item);
            }
            this.$bus.$emit(item.id, layerParaMap[item.groupId]);
        });
    }

    mouseMoveCb(type: any, event: any) {
        if (type == "locateFeatureByIDsMouseOver") {
            this.showPopup(event);
            this.showInfoWindow(event);
            return;
        }
        this.closePopup();
        if (this.tempMouseMoveEventInfo !== "") {
            this.tempMouseMoveEventInfo = "";
            forEach(this.infoWindowList, (item: any) => this.emap.hideInfoWindowEx(item.id));
        }
    }

    showInfoWindow(event: any) {
        if (event[3] != this.layerName) {
            return;
        }
        const attributes = event[0].attributes;
        let info = {
            x: (event[0].extent.xmax + event[0].extent.xmin) / 2,
            y: (event[0].extent.ymax + event[0].extent.ymin) / 2,
            ...attributes
        };
        this.infoWindowList = this.getMoveInfoWindowList(info);
        const tempInfo = JSON.stringify(info);
        if (this.tempMouseMoveEventInfo !== tempInfo) {
            this.tempMouseMoveEventInfo = tempInfo;
            forEach(this.infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        }
    }

    showPopup(evt: any) {
        if (evt[3] != this.layerName) {
            return;
        }
        const info = evt[0].attributes;
        if (this.popShow && info == this.popupInfo) return;
        const center = evt[0].extent.center;
        const centers = this.emap.convertMapToScreen({ x: center.x || center.longitude, y: center.y || center.latitude });
        let popupList = this.getMovePopupList(info);
        forEach(popupList, (item: any) => {
            if (item.popupPositionType === "custom") {
                const offsetX = -item.popupWidth / 2;
                const offsetY = -item.popupHeight;
                const scale = this.getScale();
                let popupX = centers.x ? centers.x * scale + offsetX : item.popupX;
                let popupY = centers.y ? centers.y * scale + offsetY : item.popupY;
                popupY -= 100;
                let maxWidth = document.body.clientWidth * scale - item.popupWidth;
                let maxHeight = document.body.clientHeight * scale - item.popupHeight;
                if (popupX < 0) popupX = 0;
                if (popupY < 0) popupY = 0;
                if (popupX > maxWidth) popupX = maxWidth;
                if (popupY > maxHeight) popupY = maxHeight;
                this.$popup.open({ ...item, popupX, popupY }, getmappingPara(info, item), getstringifyPara(info, item));
            } else {
                this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item));
            }
        });
        this.popShow = true;
        this.popupInfo = info;
    }

    getScale() {
        let element = document.getElementById("map-2d");
        if (!element) {
            return 1;
        }
        let scale: string = element.style?.transform || "";
        if (!scale || !scale.includes("scale")) {
            return 1;
        }
        scale = scale.split("scale(")[1].split(")")[0];
        return Number(scale.split(",")[0]);
    }

    closePopup() {
        if (!this.popShow) {
            return;
        }

        let popupList = this.getMovePopupList({});
        forEach(popupList, (item: any) => {
            this.$popup.close(item.id);
        });
        this.popShow = false;
    }

    /**
     * 检测到数据变动时执行
     */
    showGridLayer(): void {
        this.removeLayer();
        let options = this.getOptions();
        this.filterString && (options.idbSetting.filterString = this.filterString);
        if (typeof this.sort == "number") {
            options.order = this.sort * 10;
            options.option.zIndex = this.sort + 1;
        }
        this.setConditionColor(options);
        this.showLayer(options);
        this.init = true;
    }

    setConditionColor(options: any) {
        const keyFiled: any = this.otherConfig?.keyFiled;
        const condition: any = this.otherConfig?.condition;
        const multiFiled: any = this.otherConfig?.multiFiled; // 多种条件样式切换
        if ((keyFiled && condition && condition.length !== 0) || (multiFiled && multiFiled.length > 0)) {
            options.setFieldColor = true;
            options.layeredColor = this.layeredColor;
            if (multiFiled && multiFiled.length > 0) {
                this.curConditionKeyFiled = this.curConditionKeyFiled ? this.curConditionKeyFiled : multiFiled[0].keyFiled; // 默认取第一个条件分色逻辑
                const curCondition = find(multiFiled, item => item.keyFiled === this.curConditionKeyFiled);
                if (!curCondition) return;
                this.conditionSetting = curCondition;
            } else {
                this.conditionSetting.keyFiled = this.otherConfig?.keyFiled;
                this.conditionSetting.condition = this.otherConfig?.condition;
            }
        }
    }

    curConditionKeyFiled = "";
    conditionSetting = { keyFiled: "", condition: [] };
    layeredColor(gridData: any[]) {
        this.subFieldColor = {};
        const keyFiled: any = this.conditionSetting.keyFiled;
        const condition: any = this.conditionSetting.condition;
        let newData = cloneDeep(gridData);
        condition.forEach((item: any) => {
            for (let i = 0; i < newData.length; i++) {
                let grid: any = newData[i];
                if (!this.subFieldColor[item.name]) this.subFieldColor[item.name] = item.fillColor;
                if (!grid?.attributes) continue;
                const minWhere = parseFloat(grid.attributes[keyFiled]) >= parseFloat(item?.min);
                const maxWhere = parseFloat(grid.attributes[keyFiled]) < parseFloat(item.max);
                const conMin = item?.min && !item?.max && minWhere;
                const conMax = !item?.min && item?.max && maxWhere;
                const conRange = item?.min && item?.max && minWhere && maxWhere;
                const conEqual = item?.equal && grid.attributes[keyFiled] === item?.equal;
                if (conEqual || conRange || conMax || conMin) {
                    gridData[i].attributes["subFieldColor"] = item.name;
                }
            }
        });
        return {
            data: gridData,
            color: this.subFieldColor
        };
    }

    showLayer(options: any) {
        const dataWay = this.customConfig?.commonSetting?.dataWay;
        let gridData = null;
        if (dataWay === "panel") {
            gridData = cloneDeep(this.cardData);
            options.idbSetting.usageID = null;
        } else {
            if (!options.idbSetting?.usageID) {
                this.$message.warn("未选图层用途！", 1);
                return;
            }
            this.loadDataState(true);
            this.usageId = this.options.idbSetting.usageID;
        }
        if (options.separationField) {
            const option = {
                separationColor: options.separationColor,
                separationField: options.separationField
            };
            options.option = options.option ? { ...options.option, ...option } : option;
        }
        if (options?.idbSetting?.filterString) {
            options.idbSetting.filterString = this.replaceVar(options?.idbSetting?.filterString);
        }
        this.emap.regionOperation(
            options,
            gridData,
            () => {
                this.foucusInteration && this.layerActive();
            },
            () => {
                this.loadDataState(false);
            }
        );
    }

    removeLayer() {
        this.emap.removeLayer(this.layerName);
    }

    clear() {
        this.removeLayer();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    getOptions(): any {
        let options = { layerName: this.layerName, ...getConfigs(this.config) };
        options.eventSetting.clickCallback = this.clickCb;
        options.inverse = true;
        if (this.getMovePopupList({}).length > 0 || this.getMoveInfoWindowList({}).length > 0) {
            options.eventSetting.mouseMoveCallback = this.mouseMoveCb;
        }

        if (options?.specialArea) {
            options.selectedSetting = {
                ...options.selectedSetting,
                ...this.dealData()
            };
            if (!options.selectedSetting?.keyFieldName) {
                options.selectedSetting.keyFieldName = options.keyFieldName;
            }
        }
        this.options = options;
        return cloneDeep(this.options);
    }

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName);
            }
        } else this.getData(this.data);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        if (this.needReload()) {
            this.removeLayer();
        } else {
            this.emap.hideLayer(this.layerName);
        }
        this.clearOther();
    }

    layerControl(active: boolean) {
        //二维网格暂时没有隐藏 直接remove
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    layerActive() {
        if (!this.init) console.log(`${this.layer.name}图层未加载`);
        let config = { type: "active", zoom: true };
        let keyFieldName = this.paramInteraction?.filterKey ?? this.keyFieldName;
        let ids = [this.paramInteraction.id];
        if (typeof this.paramInteraction.id == "string") ids = this.paramInteraction.id.split(",");
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.paramInteraction.id) this.layerActive();
        else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.getData(this.data);
        }
    }

    //元素聚焦
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!(this.isShow || this.layerInterConfig?.focusWithLayerHide)) return;
        this.isShow = true;
        if (this.init) {
            this.showActiveLayer();
            this.layerActive();
        } else {
            this.foucusInteration = true;
            this.getData(this.data, this.paramInteraction);
        }
    }

    //以下为新版交互

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.filterString = "";
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        if (!(this.isShow || this.layerInterConfig?.awakenWithLayerHide)) return;
        this.isShow = true;
        const dataWay = this.customConfig?.commonSetting?.dataWay;
        this.paramInteraction?.conditionKeyField && (this.curConditionKeyFiled = this.paramInteraction.conditionKeyField);
        if (dataWay === "panel") {
            this.getData(this.data, this.paramInteraction);
        } else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.showGridLayer();
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.removeLayer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
        this.isShow = true;
    }

    cascadeControl(option: any) {
        switch (option.tag) {
            case "transparent": {
                this.cascadeLayerShow(option);
                break;
            }
            case "hide": {
                this.isShow = false;
                this.emap.clearGraphic(null, this.layerName);
                break;
            }
            case "show": {
                this.cascadeLayerShow(option);
                break;
            }
        }
    }
    cascadeLayerShow(option: any) {
        let { tag, callback, mouseMoveCallback, filterConfig, hideCallBack, levelZoom, maskColor, showMask } = option;
        let options = this.getOptions();
        if (this.selectedGrid) this.selectedGrid = null;
        let delayTime = 100;
        this.usageId = this.options.idbSetting.usageID;
        this.emap.clearGraphic(null, this.layerName);
        if (tag == "transparent") {
            delayTime = 0;
            options.style = {
                color: "rgba(0,255,46,0)",
                outline: {
                    color: "rgba(0,255,46,0)",
                    width: 0,
                    type: "esriSLS",
                    style: "esriSLSSolid"
                },
                type: "esriSFS",
                style: "esriSFSSolid"
            };
            options.customColor = ["rgba(0,255,46,0)", "rgba(0,255,46,0)"];
            options.labelFieldName = null;
            options.highlightStyle = options.style;
        }
        options.commonSetting.zoom = levelZoom;
        options.eventSetting.clickCallback = (evt: any) => {
            if (this.interactionValues.length > 0) {
                this.clickCb(evt);
            }
            callback(evt);
        };
        if (mouseMoveCallback) {
            options.eventSetting.mouseMoveCallback = (type: any, event: any) => {
                option.mouseMoveCallback(type, event, this.id);
                if (this.getMovePopupList({}).length > 0) {
                    this.mouseMoveCb(type, event);
                }
            };
        }
        if (!options.idbSetting?.usageID) {
            this.$message.warn("未选图层用途！", 1);
            return;
        }
        if (filterConfig) {
            options.idbSetting.filterString = this.getFilterString(filterConfig);
        } else {
            this.filterString && (options.idbSetting.filterString = this.filterString);
        }
        if (typeof this.sort == "number") options.order = this.sort * 10;
        if (tag == "show") {
            const keyFiled: any = this.otherConfig?.keyFiled;
            const condition: any = this.otherConfig?.condition;
            if (keyFiled && condition && condition.length !== 0) {
                options.setFieldColor = true;
                options.layeredColor = this.layeredColor;
            }
        }
        this.init = true;
        this.isShow = true;
        if (!options.option) {
            options.option = {};
        }
        if (showMask) {
            options.option.maskSet = {
                expand: options.expand || 5,
                maskStyle: {
                    type: "simple-fill",
                    style: "solid",
                    color: maskColor || [0, 0, 0, 1],
                    outline: {
                        type: "simple-line",
                        style: "solid",
                        color: [20, 124, 255, 0],
                        width: 1
                    }
                }
            };
        }
        if (options?.idbSetting?.filterString) {
            options.idbSetting.filterString = this.replaceVar(options?.idbSetting?.filterString);
        }
        this.emap.regionOperation(options, null, null, (evt: any) => {
            if (hideCallBack) {
                hideCallBack(evt);
            }
        });
    }

    getFilterString(filterConfig: any) {
        if (typeof filterConfig.value == "number") {
            return `${filterConfig.name}=${filterConfig.value}`;
        } else {
            return `${filterConfig.name}='${filterConfig.value}'`;
        }
    }
    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    this.layerControl(active);
                },
                this
            );
            this.$bus.$on(`Cascade-${this.id}`, this.cascadeControl, this);
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.foucusInteration = null;
                    if (!isArray(info)) {
                        this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                            if (Array.isArray(objValue)) {
                                return srcValue;
                            }
                        });
                    } else {
                        this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                            if (Array.isArray(objValue)) {
                                return srcValue;
                            }
                        });
                    }
                    if (other) {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
                    }
                },
                this
            );
        });
    }

    created() {
        this.layerLoadingEnable = this.otherConfig?.layerLoadingEnable || false;
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Grid.staticData = {};
Grid.staticConfig = {};
Grid.staticInteraction = {};
Grid.getConfigs = getConfigs;

export default Grid;
