import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isBoolean, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

declare const QueryTask: any;

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class GridUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    filterString: string = "";
    needInteration: boolean = false; // 聚焦时，如果没有初始化，则利用该标识符保证初始化以后继续聚焦
    activeID: any = undefined; // 作用同上
    isPartInteraction: boolean = false;

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get dataWay() {
        return this.config && getConfigs(this.config)?.dataWay;
    }

    get interactive() {
        return this.config && getConfigs(this.config)?.interactive;
    }

    get keyFieldName() {
        return this.config && getConfigs(this.config)?.keyFieldName;
    }

    get regionType() {
        return this.config && getConfigs(this.config)?.regionType;
    }

    get layerName() {
        return `wukong-Grid-${this.id}`;
    }

    get options() {
        return { layerName: this.layerName, ...getConfigs(this.config) };
    }

    get developer() {
        return this.options?.developer;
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

    dealData(options: any) {
        if (Object.prototype.toString.call(this.cardData) !== "[object Array]" || this.cardData.length === 0) {
            return null;
        }
        let selected = this.cardData.map((d: any) => {
            return {
                ...options?.selectedSetting,
                selectID: d.id
            };
        });
        return {
            keyFieldName: (this.cardData[0] as any)?.keyFiled,
            selected
        };
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }
    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }
    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(evt: any) {
        const { position, properties, postion } = evt || {};
        const info: any = {
            x: position?.longitude || postion?.longitude,
            y: position?.latitude || postion?.latitude,
            ...properties
        };
        if (this.developer?.focusViewSettingOptions?.focusViewSettingEnable) {
            const { level, heading, pitch } = this.developer.focusViewSettingOptions;
            info.level = level;
            info.heading = heading;
            info.pitch = pitch;
            this.emap?.centerAndZoom(info.x, info.y, level, heading, pitch);
        }
        const infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));

        // 与下游组件交互
        const componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));

        const popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));

        const layerList = this.getLayerActionList(info);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));

        // 级联图层点击
        this.cascadeStatus && this.onCascadeClick(info);
    }

    regionOperation(options: any, geojson: any) {
        if (!geojson) {
            return;
        }
        let conditionKeyFieldName;
        if (this?.developer?.keyFieldName && this.developer.keyFieldName !== "") {
            conditionKeyFieldName = this.developer.keyFieldName;
        } else {
            conditionKeyFieldName = "colorType";
        }
        // 如果使用的是标准五分色
        if (options.conditionColorSettings && options.conditionColorSettings.fillType === 3) {
            // 先判断是否有特殊区域高亮
            if (options.specialArea && options.selectedSetting.selected.length !== 0) {
                // 有特殊区域高亮,则需要对区域高亮的数据先进行处理
                const selectedKeyFieldName = options.selectedSetting.keyFieldName;
                for (let sp of options.selectedSetting.selected) {
                    // spIDs.push(sp.selectID);
                    const f = geojson.features.find((e: { [x: string]: any }) => {
                        return e.properties?.[selectedKeyFieldName] === sp.selectID;
                    });
                    if (f) {
                        f.properties[conditionKeyFieldName] = 0; // 对于特殊区域，强行添加或者修改colorType属性
                        sp.selectID = 0; // 将原本设置的特殊区域里面每一项的selectID的值，均调整为colorType的特殊值0
                    }
                }
            } else {
                // 如果没有配置特殊区域高亮，则需要提前准备一个空数组
                options.selectedSetting.selected = [];
            }
            // 开始处理五分色
            let i = 1;
            for (; i <= 5; i++) {
                const color = options.conditionColorSettings[`conditionColor${i}`];
                options.selectedSetting.selected.push({
                    selectID: i,
                    colorString: color
                });
            }
            // 如果高级配置里面有备用颜色数组，则一并进行添加
            if (this?.developer?.backupColor && Array.isArray(this.developer.backupColor)) {
                for (let col of this.developer.backupColor) {
                    options.selectedSetting.selected.push({
                        selectID: i++,
                        colorString: col
                    });
                }
            }
            options.selectedSetting.keyFieldName = conditionKeyFieldName;
        }
        this.emap?.regionOperation(options, geojson);
        this.init = true;

        // 判断聚焦标识符，如果需要，则进行前面未完成的聚焦
        if (this.needInteration) {
            this.needInteration = false;
            //防止图层未加载的情况定位
            this.layerActive(undefined);
        }
        if (this.developer?.viewSettingOptions?.viewSettingEnable && !this.needInteration) {
            let { x, y, level, heading, pitch } = this.developer.viewSettingOptions;
            if (this.isPartInteraction) {
                x = this.paramInteraction.regionData?.coordinateX || x;
                y = this.paramInteraction.regionData?.coordinateY || y;
            }
            this.emap?.centerAndZoom(x, y, level, heading, pitch, { auto: true });
        }
    }

    showGridLayer() {
        this.emap.clearLayer(this.layerName, "polygon");
        let options = cloneDeep(this.options);
        options.eventSetting.clickCallback = this.clickCb;
        if (options?.specialArea) {
            options.selectedSetting = this.dealData(options) || {
                keyFieldName: options.keyFieldName,
                selected: []
            };
            !options.selectedSetting?.keyFieldName && (options.selectedSetting.keyFieldName = options.keyFieldName);
        }
        this.filterString && (options.idbSetting.filterString = this.filterString);
        this.emap.showLayer(this.layerName, "polygon"); //网格显示时把图层visible设置为true
        // this.emap.regionOperation(options);
        // this.init = true;
        let curData = cloneDeep(this.cardData);
        if (this.dataWay) {
            if (this.dataWay === "panel") {
                if (!this.isValidData()) this.$message.warn("无数据可用！", 1);
                else {
                    this.regionOperation(options, curData[0]);
                }
                return;
            }
            if (this.dataWay === "usage" && !options.idbSetting?.usageID) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        } else {
            //兼容原有动态数据和图层用途配置
            if (this.isDynamicData) {
                this.regionOperation(options, curData[0]);
                return;
            } else if (!options.idbSetting?.usageID && !this.isValidData()) {
                this.$message.warn("未选择图层用途！", 1);
                return;
            }
        }

        let layer = options.idbSetting.usageID,
            where = this.filterString || options.idbSetting.filterString || `1=1`,
            geometry = null,
            outputField = `*`,
            returnGeometry = true,
            pointTolorence = "",
            startIndex = 0,
            maxFeatures = 10000,
            queryID = null,
            callback = (geojson: any) => {
                this.regionOperation(options, geojson);
            },
            sortBy = "";

        QueryTask.default.queryFeature(layer, where, geometry, outputField, returnGeometry, pointTolorence, startIndex, maxFeatures, queryID, callback, sortBy);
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

    clear() {
        this.emap.clearLayer(this.layerName, "polygon");
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    clearInfoWindow() {
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
    }

    paramInteraction: any = {};

    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.emap.showLayer(this.layerName, "polygon");
            }
        } else {
            this.getData(this.data);
        }
    }
    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.emap.clearLayer(this.layerName, "polygon") : this.emap.hideLayer(this.layerName, "polygon");
        this.clearInfoWindow();
    }

    layerControl(active: boolean) {
        this.isShow = active;
        if (active) this.showActiveLayer();
        else this.hideActiveLayer();
    }

    activeLayerCB(evt: any) {}

    layerActive(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            this.showActiveLayer();
        }
        active = active ? active : this.paramInteraction;
        if (!this.init) console.log(`${this.layer.name}图层未加载`);
        let config = { type: "active", zoom: true, activeLayerCB: this.activeLayerCB };
        config.zoom = !this.developer?.focusViewSettingOptions?.focusViewSettingEnable;
        let keyFieldName = active?.filterKey ?? this.keyFieldName;
        let ids = [active.id];
        if (typeof active.id == "string") ids = active.id.split(",");
        // this.interactive && (config = { ...config, ...this.interactive });
        this.emap.activeLayer(this.layerName, config, { keyFieldName, values: ids });
    }

    layerInteration(active: any) {
        if (!this.isShow) {
            console.log("图层未显示");
            return;
        }
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (this.paramInteraction.id) this.layerActive(this.paramInteraction);
        else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.getData(this.data);
        }
    }

    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus(active: any) {
        // 图层未显示时，强制显示图层后再进行元素聚焦
        if (!this.isShow && this.paramInteraction?.id) {
            this.needInteration = true;
            this.init = false; // 防止采用交互layerHide但是菜单是hideLayer的情况。
            this.layerShow();
            return;
        }
        // this.layerInteration(active);
        this.layerActive(active);
    }
    //图层请求数据
    layerRequest() {
        // this.getData(this.data, this.paramInteraction);
        // 从部件过来的交互
        if (this.paramInteraction?.regionData && this.keyFieldName) {
            this.isShow = true;
            if (this.regionType === this.paramInteraction.regionData?.regionType) {
                this.isPartInteraction = true;
                if (this.paramInteraction.regionData?.operationType === "select") {
                    // 如果数据匹配，则进行对应区划网格展示
                    this.filterString = this.paramInteraction?.regionData?.keyFieldValue ? `${this.keyFieldName}=${this.paramInteraction?.regionData?.keyFieldValue}` : "";
                    this.getData(this.data);
                } else if (this.paramInteraction.regionData?.operationType === "show") {
                    this.layerShow();
                } else if (this.paramInteraction.regionData?.operationType === "hide") {
                    this.layerHide();
                } else if (this.paramInteraction.regionData?.operationType === "active") {
                    // 现场可能会需要聚焦效果
                    // 即聚焦显示选中区划的同时，其它区划也同时显示，在此处预留该部分逻辑
                }
            } else {
                // 如果数据不匹配，则不匹配的这些网格图层，需要隐藏已经展示的网格
                this.layerHide();
            }
        } else {
            this.filterString = this.paramInteraction?.filterString ?? "";
            this.layerShow();
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false; // 避免与菜单逻辑产生关联
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.clearLayer(this.layerName, "polygon");
        this.clearInfoWindow();
    }

    //图层恢复初始状态
    layerReset() {
        //条件置空
        this.paramInteraction = {};
        this.filterString = "";
        //设置为未加载
        this.init = false;
        this.layerControl(this.isShow);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    // === 级联图层相关 ===
    cascadeStatus: boolean = false; // 是否为级联状态
    onCascadeLayer(option: any) {
        if (option?.show) {
            this.cascadeStatus = true;
            option.filterString && (this.filterString = option.filterString);
            this.layerShow();
        } else {
            this.filterString = "";
            this.layerHide();
            this.cascadeStatus = false;
        }
    }

    onCascadeClick(info: any) {
        this.$bus.$emit(`cascade-click`, info);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.filterString = "";
                    this.isPartInteraction = false;
                    this.switchLogic = opt.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else this.layerInteration(active);
                },
                this
            );
            this.$bus.$on(`cascade-${this.id}`, this.onCascadeLayer, this);
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.filterString = "";
                    this.isPartInteraction = false;
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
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

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GridUnity.staticData = data;
GridUnity.staticConfig = settings;
GridUnity.staticInteraction = interaction;
GridUnity.getConfigs = getConfigs;

export default GridUnity;
