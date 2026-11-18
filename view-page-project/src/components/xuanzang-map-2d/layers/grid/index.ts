import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, merge, mergeWith, isArray, find } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getStaticData, getInteraction, getmappingPara, getstringifyPara, dealJump, hexToRgbaArray, hexToRgbA255, resolveXuanzangServerUrl } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { interpolateColor } from "./utils/utils";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class GridXZ2d extends Mixins(MapLayerBase) {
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
    serviceUrl: string = "";
    /**
     * 选中网格的信息存储
     */
    selectedGrid: any = null;
    tempMouseMoveEventInfo: string = "";
    infoWindowList: Array<object> = [];
    private layerRevision = 0;
    private maskTask: Promise<any> = Promise.resolve();
    private cascadeMaskOptions: any = undefined;
    private layerReady = false;
    private layerTask: Promise<any> = Promise.resolve();

    enqueueLayerTask(task: () => any) {
        // 绘制、显隐和清理共用队列，清理必须等待已进入 SDK 的绘制完成。
        this.layerTask = this.layerTask.catch(() => undefined).then(task);
        this.layerTask.catch(error => console.error("网格图层操作失败:", error));
        return this.layerTask;
    }

    updateCascadeMask(options?: any, revision = this.layerRevision, rememberOptions = true) {
        if (revision === this.layerRevision && rememberOptions) this.cascadeMaskOptions = options;
        // 串行处理遮罩，确保隐藏操作在已开始的异步创建完成后执行。
        this.maskTask = this.maskTask
            .catch(() => undefined)
            .then(async () => {
                if (revision !== this.layerRevision) return;
                if (options) {
                    await this.emap.showMaskLayer(this.cascadeMaskLayerName, options);
                } else {
                    await this.emap.removeMaskLayer(this.cascadeMaskLayerName);
                }
            });
        this.maskTask.catch(error => console.error("网格遮罩操作失败:", error));
        return this.maskTask;
    }

    get cascadeMaskLayerName() {
        return `${this.layerName}-cascade-mask`;
    }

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
        if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") return [];
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "mouseOver", it, cpdata));
    }

    getMoveInfoWindowList(idata: any) {
        if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") return [];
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
        const geometry = evt[1] ? (evt[1].toJSON ? evt[1].toJSON() : { rings: evt[1] }) : null;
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
        const isInverse = this.selectedGrid && isEqual(this.selectedGrid, attributes);

        if (isInverse) {
            // 必须使用原始 info 查找对应的信息框配置
            const infoWindowList = this.getInfoWindowList(info);

            this.selectedGrid = null;
            this.emap.clearLayerSelectStyle(this.layerName);

            // 不传数据，明确触发信息框 clear()
            forEach(infoWindowList, (item: any) => {
                this.$bus.$emit(item.id);
            });

            return;
        }

        this.selectedGrid = attributes;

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
        if (typeof this.sort == "number") options.order = this.sort * 10;
        this.setConditionColor(options);
        this.showLayer(options);
    }

    setConditionColor(options: any) {
        const keyFiled: any = this.otherConfig?.keyFiled;
        const condition: any = this.otherConfig?.condition;
        const multiFiled: any = this.otherConfig?.multiFiled; // 多种条件样式切换
        if ((keyFiled && condition && condition.length !== 0) || (multiFiled && multiFiled.length > 0)) {
            options.option = {
                ...(options.option || {}),
                conditionField: this.otherConfig?.keyFiled,
                conditionStyles: this.otherConfig?.condition
            };
            if (multiFiled && multiFiled.length > 0) {
                this.curConditionKeyFiled = this.curConditionKeyFiled ? this.curConditionKeyFiled : multiFiled[0].keyFiled; // 默认取第一个条件分色逻辑
                const curCondition = find(multiFiled, item => item.keyFiled === this.curConditionKeyFiled) || multiFiled[0];
                this.curConditionKeyFiled = curCondition.keyFiled;
                this.conditionSetting = curCondition;
            } else {
                this.conditionSetting = { keyFiled: this.otherConfig?.keyFiled, condition: this.otherConfig?.condition };
            }
        } else {
            this.conditionSetting = { keyFiled: "", condition: [] };
        }
    }

    curConditionKeyFiled = "";
    conditionSetting: { keyFiled: string; condition: any[] } = { keyFiled: "", condition: [] };

    async showLayer(options: any) {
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
        this.showGridXzLayer(
            options,
            gridData,
            (state: boolean) => {
                this.loadDataState(false);
            },
            () => {
                this.foucusInteration && this.layerActive();
            }
        );
    }

    getConditionStyle(attributes: any, style: any) {
        const { keyFiled, condition } = this.conditionSetting;
        if (!keyFiled || !Array.isArray(condition) || !attributes) return;

        const value = attributes[keyFiled];
        const matched = condition.find((item: any) => {
            const equal = [item?.equal, item?.euqal, item?.value].find(value => value !== undefined && value !== null && value !== "");
            if (equal !== undefined && equal !== null && equal !== "") return value != null && String(value) === String(equal);
            const hasMin = item?.min !== undefined && item?.min !== null && item?.min !== "";
            const hasMax = item?.max !== undefined && item?.max !== null && item?.max !== "";
            if (!hasMin && !hasMax) return false;
            const number = Number(value);
            return value != null && value !== "" && !Number.isNaN(number) && (!hasMin || number >= Number(item.min)) && (!hasMax || number < Number(item.max));
        });
        const color = matched?.fillColor ?? matched?.color;
        return color ? { ...style, color } : undefined;
    }

    getStyledGeometries(options: any, data: any[], colors: any) {
        const selected = options.specialArea && Array.isArray(options.selectedSetting?.selected) ? options.selectedSetting.selected : [];
        const selectedIds = new Set(selected.map((item: any) => String(item.selectID)));
        const selectedField = options.selectedSetting?.keyFieldName || options.keyFieldName;
        const defaultStyle =
            this.emap?.baseInfo?.mapEngineVersion === "mapv26" && options.styleType === "condition" && this.config?.configuration ? find(this.config.configuration, ["name", "defaultStyle"]) : null;
        const noFill = defaultStyle?.value && find(defaultStyle.value, ["name", "isFill"])?.value === "0";
        const specialLabelStyle = options.specialAreaLabelStyle && { ...options.specialAreaLabelStyle };
        if (specialLabelStyle && this.emap?.baseInfo?.mapEngineVersion !== "mapv26") {
            delete specialLabelStyle.haloSize;
            delete specialLabelStyle.haloColor;
        }

        return data.map((geometry: any, index: number) => {
            const attributes = geometry.attributes;
            const id = attributes?.[selectedField];
            const isSpecial = id != null && selectedIds.has(String(id));
            const separationColor = options.separationField && options.separationColor?.[attributes?.[options.separationField]];
            const paletteColor = Array.isArray(colors) ? colors[index % colors.length] : null;
            const normalStyle = separationColor || paletteColor ? { ...options.style, color: separationColor || paletteColor } : options.style;
            const conditionStyle = noFill ? undefined : this.getConditionStyle(attributes, normalStyle);
            const featureStyle = isSpecial
                ? options.specialAreaStyle
                : conditionStyle || (this.emap?.baseInfo?.mapEngineVersion === "mapv26" && separationColor ? { ...normalStyle, style: "solid" } : undefined);
            return {
                ...geometry,
                attributes: attributes ? { ...attributes } : attributes,
                ...(featureStyle ? { style: { ...featureStyle } } : undefined),
                labelStyle: isSpecial ? (options.selectedSetting.showLabel ? specialLabelStyle : null) : options.labelSetting.showLabel ? options.labelStyle : null
            };
        });
    }

    async execQueryTask(params: any) {
        const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, params);
        return res.hasError ? [] : res.result;
    }

    removeLayer() {
        this.layerRevision++;
        this.layerReady = false;
        this.init = false;
        if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") this.updateCascadeMask();
        this.enqueueLayerTask(async () => {
            await this.emap.removeLayer(this.layerName);
            await this.emap.removeLayer(this.layerName + "-animatedLayer");
        });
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
        options.eventSetting.clickCallback = (evt: any, mapV26Evt: any) => {
            this.clickCb(mapV26Evt ?? evt);
        };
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
        if (this.init && this.layerReady) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                const revision = this.layerRevision;
                this.enqueueLayerTask(async () => {
                    if (revision !== this.layerRevision) return;
                    await this.emap.showLayer(this.layerName);
                    await this.emap.showLayer(this.layerName + "-animatedLayer");
                    if (revision !== this.layerRevision) return;
                    if (this.emap?.baseInfo?.mapEngineVersion === "mapv26" && this.cascadeMaskOptions) await this.updateCascadeMask(this.cascadeMaskOptions, revision);
                });
            }
        } else this.getData(this.data);
    }

    hideActiveLayer() {
        this.clearDataTimer();
        if (this.needReload()) {
            this.removeLayer();
        } else {
            this.layerRevision++;
            if (!this.layerReady) this.init = false;
            if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") this.updateCascadeMask(undefined, this.layerRevision, false);
            this.enqueueLayerTask(async () => {
                await this.emap.hideLayer(this.layerName);
                await this.emap.hideLayer(this.layerName + "-animatedLayer");
            });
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
        if (!(this.isShow || this.layerInterConfig?.awakenWithLayerHide)) return;
        this.isShow = true;
        this.foucusInteration = true;
        if (this.init) {
            this.showActiveLayer();
            this.layerActive();
        } else {
            this.getData(this.data, this.paramInteraction);
        }
    }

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
        this.clearOther();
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
                this.layerRevision++;
                this.layerReady = false;
                this.init = false;
                this.isShow = false;
                this.enqueueLayerTask(async () => {
                    await this.emap.clearGraphic(null, this.layerName);
                    await this.emap.removeLayer(this.layerName + "-animatedLayer");
                });
                if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") this.updateCascadeMask();
                break;
            }
            case "show": {
                this.cascadeLayerShow(option);
                break;
            }
        }
    }
    cascadeLayerShow(option: any) {
        let { tag, callback, mouseMoveCallback, filterConfig, hideCallBack, levelZoom, maskColor, showMask, expand } = option;
        let options = this.getOptions();
        if (filterConfig && filterConfig.name && filterConfig.value !== undefined && filterConfig.value !== null && filterConfig.value !== "") {
            const filterParams = [
                {
                    filter: [
                        {
                            filterType: 0,
                            fieldName: filterConfig.name,
                            fieldValue: filterConfig.value
                        }
                    ]
                }
            ];
            options.cascadeWhereStr = JSON.stringify(filterParams);
        }
        if (this.selectedGrid) this.selectedGrid = null;
        let delayTime = 100;
        this.usageId = this.options.idbSetting.usageID;
        this.enqueueLayerTask(() => this.emap.clearGraphic(null, this.layerName));
        if (tag == "transparent") {
            delayTime = 0;
            this.conditionSetting = { keyFiled: "", condition: [] };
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
        options.eventSetting.clickCallback = (evt: any, mapV26Evt: any) => {
            if (this.interactionValues.length > 0) {
                this.clickCb(mapV26Evt ?? evt);
            }
            callback(mapV26Evt ?? evt);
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

        this.filterString && (options.idbSetting.filterString = this.filterString);

        if (typeof this.sort == "number") options.order = this.sort * 10;
        if (tag == "show") {
            this.setConditionColor(options);
        }
        this.isShow = true;
        if (!options.option) {
            options.option = {};
        }
        if (showMask) {
            options.option.maskSet = {
                expand: expand ?? 5,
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

        this.showGridXzLayer(options, null, (evt: any) => {
            if (hideCallBack) {
                hideCallBack(evt);
            }
        });
    }

    async showGridXzLayer(options: any, data: any, dataRequestCallback: any, comCallback?: any) {
        const revision = ++this.layerRevision;
        this.layerReady = false;
        this.init = false;
        try {
            const params: {
                phyLayerId: any;
                whereStr?: string;
                pgEnable: boolean;
                sortBy?: string;
                outFields?: any[];
            } = {
                phyLayerId: options.idbSetting.layerId,
                pgEnable: this.otherConfig?.pgEnable ?? false
            };
            if (params.pgEnable) {
                params.sortBy = this.otherConfig?.sortBy ?? "gid";
                const outFields = this.otherConfig?.outFields ?? [];
                if (Array.isArray(outFields) && outFields.length > 0) params.outFields = outFields;
            }

            const filterGroups = options.idbSetting?.filterString;
            if (Array.isArray(filterGroups)) {
                const validFilterGroups = filterGroups
                    .map((group: any) => ({
                        ...group,
                        filter: Array.isArray(group?.filter)
                            ? group.filter.filter((item: any) => {
                                  const fieldName = String(item?.fieldName ?? "").trim();
                                  const fieldValue = item?.fieldValue;

                                  return fieldName !== "" && fieldValue !== null && fieldValue !== undefined && (typeof fieldValue !== "string" || fieldValue.trim() !== "");
                              })
                            : []
                    }))
                    .filter((group: any) => group.filter.length > 0);

                if (validFilterGroups.length > 0) {
                    params.whereStr = JSON.stringify(validFilterGroups);
                }
            }

            if (options.cascadeWhereStr) {
                params.whereStr = options.cascadeWhereStr;
            }

            const gridData = data ? data : await this.execQueryTask(params);
            if (revision !== this.layerRevision) return;
            await this.locateFeature(options, gridData, dataRequestCallback, comCallback, revision);
        } catch (error) {
            if (revision !== this.layerRevision) return;
            console.error("网格图层加载失败:", error);
            this.removeLayer();
            dataRequestCallback?.(false);
        }
    }

    getBorderLineGeometry(geometries: any, color: string) {
        const borderLineGeometries: any[] = [];
        const isMapv26 = this.emap?.baseInfo?.mapEngineVersion === "mapv26";
        geometries.forEach((item: any) => {
            if (item.geometry) {
                const geometry = {
                    paths: item.geometry.rings || item.geometry.coordinates || [],
                    type: "polyline"
                };
                const lienGeometry = {
                    attributes: {
                        color: hexToRgbaArray(color)
                    },
                    ...(isMapv26 ? geometry : { geometry })
                };
                borderLineGeometries.push(lienGeometry);
            }
        });
        return borderLineGeometries;
    }

    async locateFeature(options: any, data: any, dataRequestCallback: any, comCallback?: any, revision = this.layerRevision) {
        return this.enqueueLayerTask(() => this.drawFeatures(options, data, dataRequestCallback, comCallback, revision));
    }

    async drawFeatures(options: any, data: any, dataRequestCallback: any, comCallback?: any, revision = this.layerRevision) {
        if (revision !== this.layerRevision) return;
        if (!data.length) {
            if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") await this.updateCascadeMask(undefined, revision);
            if (revision !== this.layerRevision) return;
            dataRequestCallback && dataRequestCallback(false);
            return;
        }

        const lfcOpt = {
            minZoom: options.visiblitySetting.beginLevel,
            maxZoom: options.visiblitySetting.endLevel,
            layerId: options.layerName,
            comCallbak: (...args: any[]) => {
                if (revision === this.layerRevision) comCallback?.(...args);
            },
            order: options.order,
            inverse: options.inverse,
            ...options.option
        };
        const isMapv26 = this.emap?.baseInfo?.mapEngineVersion === "mapv26";
        if (isMapv26 && options.specialAreaStyle) {
            const areaStyle = { ...options.specialAreaStyle };
            delete areaStyle.haloSize;
            delete areaStyle.haloColor;
            options.specialAreaStyle = areaStyle;
        }
        if (isMapv26 && options.styleType === "condition") {
            const defaultStyle = find(this.config?.configuration, ["name", "defaultStyle"]);
            const values = defaultStyle?.value || [];
            const valueOf = (name: string) => find(values, ["name", name])?.value;
            options.style = {
                ...options.style,
                color: valueOf("isFill") === "0" ? "rgba(0,0,0,0)" : hexToRgbA255(valueOf("beginColorStr")),
                outline: {
                    ...options.style.outline,
                    color: hexToRgbA255(valueOf("stroke")),
                    style: valueOf("outlineStyle")
                }
            };
        }
        if (isMapv26) {
            const common = find(this.config?.configuration, ["name", "common"]);
            const zoomType = find(common?.value, ["name", "zoomParamsType"])?.value;
            const zoomLevel = find(common?.value, ["name", "zoomLevel"])?.value;
            if (zoomType === "manual" && zoomLevel !== undefined) lfcOpt.zoomLevel = zoomLevel;
        }
        if (options.labelSetting.labelZoomEnabled == "show") {
            lfcOpt.labelMinZoom = options.labelSetting.labelMinZoom;
            lfcOpt.labelMaxZoom = options.labelSetting.labelMaxZoom;
        }

        const color = options.customColor ? interpolateColor(options.customColor[0], options.customColor[1], Math.min(data.length, 10)) : 10;
        const layerStyle = isMapv26 && options.style?.style === "pentachromatic-separation" ? { ...options.style, style: "solid" } : options.style;
        const geometries = this.getStyledGeometries({ ...options, style: layerStyle }, data, color);
        const clickCallback = isMapv26
            ? (type: string, event: any) => {
                  if (revision !== this.layerRevision) return;
                  if (type === "locateFeatureByIDsMouseOver" || type === "locateFeatureByIDsMouseOut") {
                      options.eventSetting.mouseMoveCallback?.(type, event);
                  } else if (type === "locateFeatureByIDsCallback") {
                      options.eventSetting.clickCallback?.(type, event);
                  }
              }
            : options.eventSetting.clickCallback;

        await this.emap.locateFeatureByCoords(
            geometries,
            "polygon",
            options.layerName,
            layerStyle,
            options.highlightStyle,
            options.commonSetting.zoom,
            options.keyFieldName,
            (options.labelSetting.showLabel || (options.specialArea && options.selectedSetting?.showLabel)) && options.labelFieldName,
            null,
            color,
            false,
            true,
            lfcOpt,
            options.layerName,
            clickCallback,
            options.eventSetting.mouseMoveCallback
        );

        if (revision !== this.layerRevision) return;
        if (isMapv26) {
            const mask = options.option?.maskSet;
            if (mask) {
                await this.updateCascadeMask(
                    {
                        ...mask,
                        data: geometries.map((item: any) => ({ ...item, geometry: item.geometry || item })),
                        zoom: false
                    },
                    revision
                );
            } else {
                await this.updateCascadeMask(undefined, revision);
            }
            if (revision !== this.layerRevision) return;
        }

        if (options.animatedLinesOptions) {
            const borderFeatures = this.getBorderLineGeometry(data, options.animatedLinesOptions.color);
            options.animatedLinesOptions.id = this.layerName + "-animatedLayer";
            options.animatedLinesOptions.cycle = 1;
            if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") {
                await this.emap.locateFeatureByCoords(
                    borderFeatures,
                    "polyline",
                    options.animatedLinesOptions.id,
                    options.style?.outline,
                    {},
                    false,
                    null,
                    null,
                    null,
                    null,
                    false,
                    null,
                    {
                        animatedLinesEnable: true,
                        flowAnimationColor: hexToRgbaArray(options.animatedLinesOptions.color),
                        flowAnimationWidth: options.animatedLinesOptions.width,
                        disabledClick: true,
                        minZoom: options.animatedLinesOptions.minZoom,
                        maxZoom: options.animatedLinesOptions.maxZoom
                    },
                    options.animatedLinesOptions.id
                );
            } else {
                this.emap.addAnimatedLines(borderFeatures, options.animatedLinesOptions);
            }
        }
        if (revision !== this.layerRevision) return;
        this.layerReady = true;
        this.init = true;
        if (isMapv26) {
            this.foucusInteration && this.layerActive();
        }
        dataRequestCallback && dataRequestCallback(true);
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

        // 手动关闭信息框
        this.$bus.$on(
            `info-window-close-${this.id}`,
            () => {
                this.selectedGrid = null;
                this.emap.clearLayerSelectStyle(this.layerName);
            },
            this
        );
    }

    created() {
        this.layerLoadingEnable = this.otherConfig?.layerLoadingEnable || false;
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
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

GridXZ2d.staticData = data;
GridXZ2d.staticConfig = settings;
GridXZ2d.staticInteraction = interaction;
GridXZ2d.getConfigs = getConfigs;

export default GridXZ2d;
