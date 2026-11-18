import { Vue, Component, Prop, Emit } from "vue-property-decorator";
import { filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara, dealJump } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CascadeXZLayer extends Vue {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => ({}) }) data!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) id!: any;
    @Prop() infoWindowData!: any;
    @Prop() emap!: any;
    @Prop() pageLayerRequest!: boolean;
    @Prop() sort!: any;
    isShow: boolean = false;
    closeLayer: boolean = false;
    foucusInteration: any = null;
    paramInteraction: any = {};
    layers: any = [];
    currentLayer = {
        currentLevel: 0,
        currentField: "",
        currentFieldValue: ""
    };
    stateCache = {
        preLevel: 0,
        preField: "",
        preFieldValue: ""
    };
    mouseOverAttributes: any = null;
    mouseMoveAttributesCache: any = null;
    mouseWheelTouchTime: number = 0;
    mapShow: boolean = false;
    init: boolean = false;
    firstLoadLayer: boolean = false;
    levelZooms: any = {};
    zoomOffsetOption: any = {
        zoomoffset: false,
        zoomNumber: -1
    };

    mapInteractionTask: Promise<any> = Promise.resolve();
    mapEventsActive: boolean = false;
    mapWheelHandler = (event: any) => this.mouseWheel(event);

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    setMapOpacity(opacity: number) {
        return this.isMapv26 ? this.emap.setBasemapOpacity({ opacity }) : this.emap.setMapOpacity(opacity);
    }

    clearMask() {
        if (this.isMapv26) {
            const ids = new Set(this.customScheme.map((item: any) => item.layerId?.trim()).filter(Boolean));
            return Promise.all(Array.from(ids).map(id => this.emap.removeMaskLayer(`wukong-Grid-${id}-cascade-mask`)));
        }
        return this.emap.clearGraphic("", "MaskLayer");
    }

    enqueueMapInteractionTask(task: () => any) {
        const pending = this.mapInteractionTask.catch(() => undefined).then(task);
        this.mapInteractionTask = pending;
        pending.catch(error => {
            if (this.mapInteractionTask === pending) this.mapEventsActive = false;
            console.error("级联地图交互操作失败:", error);
        });
        return pending;
    }

    restoreMapEvents() {
        if (!this.isMapv26 || !this.mapEventsActive) return;
        this.mapEventsActive = false;
        return this.enqueueMapInteractionTask(async () => {
            await this.emap.offMapWheel({ callback: this.mapWheelHandler });
            await this.emap.setMapInteractions({ dragPan: true, mouseWheelZoom: true, doubleClickZoom: true, dragZoom: true });
        });
    }

    get layerName() {
        return `wukong-Grid`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get maskColor() {
        return this.config && getConfigs(this.config)?.maskColor;
    }

    get mask() {
        return this.config && getConfigs(this.config)?.mask;
    }

    get customScheme() {
        return (this.config && getConfigs(this.config)?.cascadeSet.customScheme) || [];
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get mouseWheelModel() {
        return this.common?.mouseWheelModel || "LEVEL";
    }

    get clickEvent() {
        return this.common?.clickEvent || "layer";
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getInfoWindowList(idata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, idata));
    }

    getComponentList(cpdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cpdata));
    }

    clickCb(evt: any) {
        const attributes = evt[0];
        const coordinates = evt[3];
        let info: any = {
            x: coordinates[0],
            y: coordinates[1],
            ...attributes
        };
        let infoWindowList = this.getInfoWindowList(info);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item), this.infoWindowData));
        let componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, info));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        let jumpList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "jump" && it.event === "click", it, info));
        forEach(jumpList, (item: any) => dealJump(item, info));
        let layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, info));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    showLayer(filterConfig?: any) {
        this.closeLayer = false;
        let layerId = this.getLayerId();
        this.emitInfo("show", layerId, filterConfig);
    }

    hidePreLayer() {
        let index = this.stateCache.preLevel;
        if (index >= 0 && index < this.customScheme.length) {
            let layerId = this.getLayerId(index);
            this.emitInfo("hide", layerId);
        }
    }

    layerTransparent(filterConfig?: any) {
        //设置图层透明
        this.closeLayer = false;
        let layerId = this.getLayerId();
        this.emitInfo("transparent", layerId, filterConfig);
    }

    layerShow() {
        if (this.isMapv26 && !this.mapEventsActive) {
            this.setMapEvents();
            this.init = true;
        }
        this.isShow = true;
        this.showLayer();
    }

    layerHide() {
        this.isShow = false;
        this.closeLayer = true;
        this.restoreMapEvents();
        this.setMapOpacity(1);
        this.clearMask();
        let layerId = this.getLayerId();
        this.emitInfo("hide", layerId);
    }

    layerControl(active: boolean) {
        if (!this.checkLayerState(active)) {
            if (active && this.isMapv26 && this.init && !this.mapEventsActive) this.setMapEvents();
            return;
        }
        if (active && (!this.init || (this.isMapv26 && !this.mapEventsActive))) {
            this.setMapEvents();
            this.init = true;
            this.firstLoadLayer = true;
        }

        let filterConfig = this.getFilterConfig(this.currentLayer.currentField, this.currentLayer.currentFieldValue);
        this.isShow = active;
        this.closeLayer = false;
        if (active) {
            this.showLayer(filterConfig);
        } else {
            if (this.common?.menuClose !== "close") {
                this.layerTransparent(filterConfig);
            } else {
                this.layerHide();
            }
        }
        if (!this.closeLayer) {
            this.baseMapVisible(active);
        }
    }

    setMapEvents() {
        let mouseWheelEnent: boolean = false;
        let options: any = {};
        switch (this.mouseWheelModel) {
            case "ZOOM": {
                // 地图常规缩放
                mouseWheelEnent = true;
                break;
            }
            case "LEVEL": // 图层切换 只响应向下钻取 只响应向上回滚
            case "LEVELDOWN":
            case "LEVELUP": {
                options = { mouseWheel: this.mouseWheel };
                break;
            }
        }

        if (this.isMapv26) {
            this.mapEventsActive = true;
            return this.enqueueMapInteractionTask(async () => {
                await this.emap.offMapWheel({ callback: this.mapWheelHandler });
                await this.emap.setMapInteractions({
                    dragPan: this.common.mapSpan,
                    mouseWheelZoom: mouseWheelEnent,
                    doubleClickZoom: mouseWheelEnent,
                    dragZoom: mouseWheelEnent
                });
                if (!mouseWheelEnent) await this.emap.onMapWheel({ callback: this.mapWheelHandler });
            });
        }
        this.emap.enableMapEvents(this.common.mapSpan, mouseWheelEnent, options);
    }

    baseMapVisible(active: boolean) {
        if (this.common.baseMapShow === "disabled") {
            this.mapShow = false;
            this.setMapOpacity(0.01);
            return;
        }

        if (this.common.mapShowType === "ALLSHOW") {
            this.mapShow = true;
        } else {
            this.mapShow = !active;
        }
    }

    getLayerId(index?: number) {
        let i = this.currentLayer.currentLevel;
        if (typeof index != "undefined" && index >= 0) {
            i = index;
        }

        let layerId = this.customScheme[i].layerId;
        return layerId ? layerId.replace(/(^\s*)|(\s*$)/g, "") : layerId;
    }

    hideCallBack(evt: any) {
        this.setBaseMapVisible(this.mapShow);
        if (evt) {
            if (this.stateCache.preLevel !== this.currentLayer.currentLevel) {
                this.hidePreLayer();
                this.stateCache.preLevel = this.currentLayer.currentLevel;
            }
        } else {
            this.reSetCurrent();
        }
        this.zoomCallBack();
    }

    emitInfo(tag: string, id: any, filterConfig?: any) {
        let option: any = { tag };
        if (tag === "show" || tag === "transparent") {
            let centerZoom = this.customScheme[this.currentLayer.currentLevel].centerZoom;
            centerZoom && (centerZoom = JSON.parse(centerZoom));
            let offsetZooms = centerZoom ? centerZoom.offsetZooms : null;
            this.mouseOverAttributes = null;
            option.callback = this.layerClick;
            if (centerZoom && !offsetZooms) {
                option.levelZoom = false;
                this.centerAndZoom(centerZoom, "emitInfo");
            } else {
                option.levelZoom = true;
                this.setOffsetZoom(offsetZooms, filterConfig, option);
            }

            this.setPreLevel();
            option.mouseMoveCallback = this.layerMouseMOve;
            option.hideCallBack = this.hideCallBack;
            if (filterConfig) {
                option.filterConfig = filterConfig;
            }
            if (this.showMaskLayer()) {
                option.showMask = true;
                option.maskColor = this.maskColor;
                option.expand = this.common.maskExpand;
            }
        }

        this.$bus.$emit(`Cascade-${id}`, option);
    }
    showMaskLayer() {
        if (!this.mask) {
            return false;
        }
        const currentLevel = this.currentLayer.currentLevel;
        if (this.common.maskModel === "FIRSTSHOW" && currentLevel > 0) {
            this.clearMask();
            return false;
        }
        if (this.common.maskModel === "DOWNSHOW" && currentLevel === 0) {
            this.clearMask();
            return false;
        }
        return true;
    }
    setOffsetZoom(offsetZooms: any, filterConfig: any, option: any) {
        if (!offsetZooms || !filterConfig) return;
        for (let item of offsetZooms) {
            if (item.value == filterConfig.value) {
                this.zoomOffsetOption.zoomoffset = true;
                this.zoomOffsetOption.zoomNumber = Number(item.offsetZoom);
                break;
            }
        }
    }

    zoomCallBack() {
        if (!this.zoomOffsetOption.zoomoffset) {
            return;
        }
        setTimeout(() => {
            this.zoomOffsetOption.zoomoffset = false;
            const zoomoffset = this.zoomOffsetOption.zoomNumber;
            const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
            const centerOragin = {
                x: center2d[0],
                y: center2d[1],
                zoom: center2d[2]
            };
            let position = [centerOragin.x, centerOragin.y, Number(centerOragin.zoom) + Number(zoomoffset)];
            this.emap.centerAndZoom(...position);
        }, 500);
    }

    setPreLevel() {
        if (this.stateCache.preLevel != this.currentLayer.currentLevel) {
            let id = this.getLayerId(this.stateCache.preLevel);
            let preId = this.getLayerId(this.currentLayer.currentLevel);
            if (id == preId) {
                this.stateCache.preLevel = this.currentLayer.currentLevel;
            }
        }
    }

    layerClick(event: any) {
        let attributes = event[0];
        this.clickEvent === "layer" ? this.getDownLayer(attributes, "click") : this.getDownLayer(attributes);
    }

    layerMouseMOve(type: any, event: any, layerId: any) {
        let currentId = this.getLayerId();
        if (layerId != currentId) {
            return;
        }

        if (type == "locateFeatureByIDsMouseOver") {
            this.mouseOverAttributes = event[0].attributes;
            this.mouseMoveAttributesCache = event[0].attributes;
        } else if (type == "locateFeatureByIDsMouseOut") {
            this.mouseOverAttributes = null;
            this.mouseMoveAttributesCache = null;
        }
    }

    //鼠标回滚上钻
    mouseWheelBack() {
        let nextLevel = this.currentLayer.currentLevel - 1;
        if (nextLevel < 0) {
            return;
        }
        let relationIndex = this.backUpZoom(nextLevel);
        if (relationIndex == -2) {
            this.setCurrentLevel(nextLevel);
        } else {
            let nextLayer = this.customScheme[nextLevel];
            if (relationIndex >= 0) {
                nextLayer = this.customScheme[relationIndex];
            }
            this.mouseMoveAttributesCache = nextLayer.attributes;
            let filterConfigCache = nextLayer.filterConfig;
            let name = filterConfigCache?.name || "";
            let value = filterConfigCache?.value ?? "";
            let filterConfig = this.getFilterConfig(name, value);
            this.setCurrentLevel(nextLevel);
            this.isShow ? this.showLayer(filterConfig) : this.layerTransparent(filterConfig);
        }
    }

    backUpZoom(level: number) {
        let upLevel = level + 1;
        let centerZoom = this.customScheme[upLevel].centerZoom;
        let id = this.getLayerId(level);
        let preId = this.getLayerId(upLevel);
        if (id == preId) {
            this.centerAndZoom(centerZoom, "delete");
            return -2;
        } else {
            let relationIndex = this.customScheme[level].relationIndex;
            if (typeof relationIndex == "undefined") {
                return -1;
            } else {
                return relationIndex;
            }
        }
    }

    //向下钻
    getDownLayer(attributes: any, eventType?: string) {
        let nextLevel = this.currentLayer.currentLevel + 1;
        if (eventType === "click") {
            nextLevel = this.calcNextLevel();
        }

        if (nextLevel >= this.customScheme.length) {
            return;
        }

        if (this.zoomOrAddLayer(nextLevel)) {
            this.setCurrentLevel(nextLevel);
        } else {
            let currentLayer = this.customScheme[this.currentLayer.currentLevel];
            currentLayer.attributes = attributes;
            let nextLayer = this.customScheme[nextLevel];
            let outField = currentLayer.outField;
            let nextLayerField = nextLayer.layerField;
            outField && (outField = outField.replace(/(^\s*)|(\s*$)/g, ""));
            let filterConfig = this.getFilterConfig(nextLayerField, attributes[outField]);
            nextLayer.filterConfig = filterConfig;
            this.setCurrentLevel(nextLevel);
            this.isShow ? this.showLayer(filterConfig) : this.layerTransparent(filterConfig);
        }
    }

    calcNextLevel() {
        let currentLevel = this.currentLayer.currentLevel;
        for (let i = currentLevel; i < this.customScheme.length - 1; i++) {
            currentLevel += 1;
            if (!this.zoomOrAddLayer(currentLevel, "calc")) {
                return currentLevel;
            }
        }
        return this.currentLayer.currentLevel + 1;
    }

    zoomOrAddLayer(level: number, type?: string) {
        let centerZoom = this.customScheme[level].centerZoom;
        let id = this.getLayerId(level);
        let preId = this.getLayerId(level - 1);
        if (!id) {
            this.customScheme[level].layerId = preId;
            id = preId;
        }

        if (id == preId && centerZoom) {
            this.setTopLayerIndex(level);
            if (type === "calc") {
                this.setLevelZoom(centerZoom, level);
            } else {
                this.centerAndZoom(centerZoom, "add", level);
            }
            return true;
        }
        return false;
    }

    setLevelZoom(levelCenter: any, level: number) {
        if (!levelCenter.zoomIn) {
            return;
        }

        let zoom = this.levelZooms[level - 1];
        if (zoom === undefined) {
            const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
            zoom = center2d[2];
        }

        this.levelZooms[level] = zoom + levelCenter.zoomIn;
    }

    setTopLayerIndex(level: number) {
        let preLevel = level - 1;
        let relationIndex = this.customScheme[level].relationIndex;
        let preIndex = this.customScheme[preLevel].relationIndex;
        if (typeof relationIndex == "undefined") {
            this.customScheme[level].relationIndex = typeof preIndex == "undefined" ? preLevel : preIndex;
        }
    }

    //滚轮事件
    mouseWheel(event: any) {
        if (this.closeLayer) {
            return;
        }
        if (this.overTimeInterval(1)) {
            this.mouseWheelTouchTime = Date.now();
            let deltaY = event.deltaY;
            if (deltaY < 0) {
                if (this.mouseWheelModel === "LEVELUP") {
                    // 只向上混滚，则返回
                    return;
                }
                //下钻
                if (this.mouseOverAttributes) {
                    this.getDownLayer(this.mouseOverAttributes);
                }
            } else {
                if (this.mouseWheelModel === "LEVELDOWN") {
                    // 只响应向下钻取，则返回
                    return;
                }
                //上钻
                this.mouseWheelBack();
            }
        }
    }

    overTimeInterval(v: number) {
        return Date.now() - this.mouseWheelTouchTime > v * 1000;
    }

    setCurrentLevel(v: number) {
        this.stateCache.preLevel = this.currentLayer.currentLevel;
        this.currentLayer.currentLevel = v;
    }

    setCurrentFieldValue(name: string, value: any) {
        this.stateCache.preFieldValue = this.currentLayer.currentFieldValue;
        this.stateCache.preField = this.currentLayer.currentField;
        this.currentLayer.currentField = name;
        this.currentLayer.currentFieldValue = value;
    }

    reSetCurrent() {
        this.currentLayer.currentLevel = this.stateCache.preLevel;
        this.currentLayer.currentFieldValue = this.stateCache.preFieldValue;
        this.currentLayer.currentField = this.stateCache.preField;
    }

    getFilterConfig(name: string, value: any) {
        if (!name || !name.replace(/(^\s*)|(\s*$)/g, "") || value === undefined || value === null || value === "") {
            this.setCurrentFieldValue("", "");
            return false;
        }

        this.setCurrentFieldValue(name, value);
        return {
            name,
            value
        };
    }

    checkLayerState(active: boolean) {
        if (this.customScheme.length == 0) {
            console.log("级联图层无数据");
            return false;
        }

        return this.isShow != active;
    }

    setBaseMapVisible(visible: boolean) {
        let opacity = visible ? 1 : 0.01;
        if (this.common.mapShowType === "ALLSHOW") return;
        this.setMapOpacity(opacity);
    }

    centerAndZoom(levelCenter: any, zoomType?: string, level?: number) {
        if (!levelCenter) {
            return;
        }

        if (typeof levelCenter == "string") {
            levelCenter = JSON.parse(levelCenter);
        }

        if (levelCenter.offsetZooms) {
            return;
        }

        const center2d = this.emap.getCenterPointAndLevel()?.[0].split(",");
        const centerOragin = {
            x: center2d[0],
            y: center2d[1],
            zoom: center2d[2]
        };
        let position = [levelCenter.x || centerOragin.x, levelCenter.y || centerOragin.y, levelCenter.zoom || centerOragin.zoom];
        if (levelCenter.zoomIn) {
            let zoom = position[2];
            if (zoomType == "delete") {
                zoom = Number(centerOragin.zoom) - Number(levelCenter.zoomIn);
            } else if (zoomType == "emitInfo") {
                if (this.levelZooms[this.currentLayer.currentLevel]) {
                    zoom = this.levelZooms[this.currentLayer.currentLevel];
                }
            } else {
                zoom = Number(centerOragin.zoom) + Number(levelCenter.zoomIn);
            }

            position = [centerOragin.x, centerOragin.y, zoom];
            if (level) {
                this.levelZooms[level] = zoom;
            }
        }

        this.emap.centerAndZoom(...position);
    }

    // 图层请求数据事件-该图层实际触发返回上一级功能
    layerRequest() {
        let nextLevel = this.currentLayer.currentLevel - 1;
        if (this.closeLayer) {
            if (this.isMapv26) this.setMapEvents();
            this.isShow = true;
            this.baseMapVisible(this.isShow);
            this.closeLayer = false;
            this.layerStateChange(this.id, true);

            if (nextLevel < 0) {
                let filterConfig = this.getFilterConfig(this.currentLayer.currentField, this.currentLayer.currentFieldValue);
                this.showLayer(filterConfig);
                return;
            }
        }
        if (nextLevel >= 0) {
            this.mouseWheelBack();
        }
    }

    @Emit("layerStateChange")
    layerStateChange(id: string, state: boolean) {
        return {
            id,
            state,
            type: "LAYER"
        };
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(this.id, this.layerControl, this);
        }
        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.foucusInteration = null;
                    this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                        if (Array.isArray(objValue)) {
                            return srcValue;
                        }
                    });
                    if (other) {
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
        if (this.isMapv26 && this.init) {
            this.closeLayer = true;
            this.restoreMapEvents();
            this.setMapOpacity(1);
            this.clearMask();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CascadeXZLayer.staticData = data;
CascadeXZLayer.staticConfig = settings;
CascadeXZLayer.staticInteraction = interaction;
CascadeXZLayer.getConfigs = getConfigs;

export default CascadeXZLayer;
