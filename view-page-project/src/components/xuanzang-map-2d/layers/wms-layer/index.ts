import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class WMSLayerXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    // 上游传参
    interactionFilter: string = "";
    wmsInited = false;
    currentName = this.layerName;

    get usageId() {
        return this.config && getConfigs(this.config)?.common?.layerUsageID;
    }

    get filterString() {
        return this.config && getConfigs(this.config)?.common?.filterString;
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    wfsLayerName = "wk_wms_click_layer";
    clickZoomSetting = {
        focusZoomEnable: true,
        focusZoomLevel: -1,
        init: false
    };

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
        this.addWmsLayer();
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(type: any, info: any) {
        if (type !== "identifyQueryCallback") {
            return;
        }
        const layername = info[2];
        // 仅限当前图层的数据才能触发回调
        if (layername !== this.currentName) {
            return;
        }
        let features = info[0];
        if (!features || !features.length) {
            this.clearOther();
            this.emap.clearGraphic(null, this.wfsLayerName);
            return;
        }
        let position = info[1];
        if (!features.length) return;
        let feature = features[0];
        this.showCurIdentifyFeature(feature.geometry);
        const attrs = feature.attributes;
        const geometry = {
            paths: feature.geometry.paths || [],
            rings: feature.geometry.rings || [],
            x: feature.geometry.x || 0,
            y: feature.geometry.y || 0,
            type: feature.geometry.type || "point"
        };
        let pt = position;
        let lng = pt.x;
        let lat = pt.y;
        const centroid = feature.geometry.centroid;
        if (centroid && centroid.x && centroid.y) {
            lng = centroid.x;
            lat = centroid.y;
        }
        const point = {
            geometry: geometry,
            x: lng,
            y: lat,
            ...attrs
        };
        this.centerAndZoom(lng, lat);
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    centerAndZoom(x: number, y: number) {
        if (!this.clickZoomSetting.init) {
            const focusZoomEnable = this.common.focusZoomEnable === "zoom";
            const focusZoomLevel = this.common.focusZoomLevel;
            this.clickZoomSetting.init = true;
            this.clickZoomSetting.focusZoomEnable = focusZoomEnable;
            this.clickZoomSetting.focusZoomLevel = focusZoomLevel;
        }
        if (!this.clickZoomSetting.focusZoomEnable) {
            return;
        }
        let zoomLevel = this.clickZoomSetting.focusZoomLevel;
        if (zoomLevel < 0) {
            const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
            zoomLevel = center2d[2];
        }
        this.emap.centerAndZoom(x, y, zoomLevel);
    }

    getGeometry(geometry: any) {
        if (!geometry) return geometry;

        const { type, spatialReference } = geometry;
        const geometryMap: any = {
            point: {
                x: geometry.x,
                y: geometry.y
            },
            polygon: {
                rings: geometry.rings?.[0]
            },
            polyline: {
                paths: geometry.paths
            }
        };
        const result = geometryMap[type] || geometry;
        if (spatialReference && result !== geometry) {
            result.spatialReference = spatialReference;
        }
        return result;
    }
    showCurIdentifyFeature(geometry: any) {
        const featureLayerName = this.wfsLayerName;
        this.emap.clearGraphic(null, featureLayerName);
        const outlineColor = this.common.outlineColor || "rgba(0,255,255,1)";
        const outlineWidth = this.common.outlineWidth || 3;
        let pointRadius = 20;
        if (this.developer && this.developer.code) {
            pointRadius = this.developer.code.pointRadius || 20;
        }
        const identifyFeatureStyle: any = {
            polygon: {
                type: "simple-fill",
                color: "rgba(255,255,255,0)",
                width: 2,
                style: "solid",
                outline: {
                    color: outlineColor,
                    width: outlineWidth
                }
            },
            polyline: {
                type: "simple-line",
                color: outlineColor,
                width: outlineWidth
            },
            point: {
                type: "simple-marker",
                style: "circle",
                color: "rgba(255,255,255,0)",
                size: pointRadius + "px",
                outline: {
                    color: outlineColor,
                    width: outlineWidth
                }
            }
        };
        const style = identifyFeatureStyle[geometry.type] || identifyFeatureStyle.polyline;
        const geometryRings = geometry.toJSON ? geometry.toJSON() : this.getGeometry(geometry);
        this.emap.locateFeatureByCoords(
            [geometryRings],
            geometry.type,
            featureLayerName,
            style,
            null,
            false,
            null,
            null,
            null,
            null,
            null,
            null,
            { layerId: featureLayerName, order: 999, minZoom: 0 },
            featureLayerName
        );
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    async addWmsLayer() {
        if (!this.id) return;
        if (!this.usageId) {
            this.$message.warn("未选图层用途！", 1);
            return;
        }

        this.removeLayer();
        let wmsName = this.layerName;
        if (this.currentName === this.layerName && this.wmsInited) {
            wmsName = this.layerName + "_1";
        }
        this.currentName = wmsName;
        let wmsOpt: any = {};
        if (typeof this.sort == "number") wmsOpt.order = this.sort * 10;
        const filterString = this.interactionFilter || this.filterString;
        const styleName = this.common.styleName || "";
        if (styleName) {
            wmsOpt.style = styleName;
        }
        if (this.emap?.baseInfo?.mapEngineVersion === "mapv26") {
            await this.emap.showWMSLayer(wmsName, { layerId: this.usageId, where: filterString, style: styleName, zIndex: this.sort });
        } else {
            this.emap.showWMSLayer(this.usageId, null, null, null, filterString, wmsName, wmsOpt);
        }

        this.startIdentify();
        this.wmsInited = true;
        this.init = true;
    }

    startIdentify() {
        let mapCursorDefault = true;
        if (this.developer && this.developer.code) {
            mapCursorDefault = this.developer.code.mapCursorDefault ?? true;
        }
        let options = {
            layerName: this.currentName,
            mapCursorDefault,
            callback: this.clickCb
        };

        this.emap.identifyV22(options);
    }

    stopIdentify() {
        this.emap.identifyV22({ layerName: this.currentName, stopIdentify: true });
    }

    removeLayer() {
        if (this.wmsInited) {
            this.stopIdentify();
        }
        this.emap.removeLayer("showWMS_" + this.layerName);
        this.emap.removeWMSLayer(this.layerName);
        this.emap.removeWMSLayer(this.layerName + "_1");
        this.emap.removeLayer(this.wfsLayerName);
    }

    clear() {
        this.clearOther();
        this.removeLayer();
    }

    paramInteraction: any = {};
    //菜单控制图层显隐逻辑
    showActiveLayer() {
        this.addWmsLayer();
    }

    hideActiveLayer() {
        this.clear();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });

        //交互根据条件加载图层的情况
        if (!this.paramInteraction.id) this.getData(this.data, this.paramInteraction);
    }

    //元素聚焦
    layerFocus() {
        //this.emitClickLayer(this.paramInteraction?.id);
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.interactionFilter = "";
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        this.interactionFilter = this.paramInteraction?.filterString || "";
        if (!this.isShow && this.common.awaken === "close") {
            return;
        }
        this.isShow = true;
        this.addWmsLayer();
    }

    layerShow() {
        this.isShow = true;
        this.addWmsLayer();
    }

    layerHide() {
        this.isShow = false;
        this.clear();
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.layerControl(this.isShow);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: boolean, state: InteractWithLayerOptions, info: any) => {
                    // info 为传参
                    if (info?.filterString) this.interactionFilter = info.filterString;
                    this.switchLogic = state.switchLogic;
                    this.layerControl(active);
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

        // 手动关闭信息框
        this.$bus.$on(
            `info-window-close-${this.id}`,
            () => {
                this.emap.clearGraphic(null, this.wfsLayerName);
            },
            this
        );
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

WMSLayerXZ2d.staticData = data;
WMSLayerXZ2d.staticConfig = settings;
WMSLayerXZ2d.staticInteraction = interaction;
WMSLayerXZ2d.getConfigs = getConfigs;

export default WMSLayerXZ2d;
