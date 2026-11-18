import { Vue, Component, Prop, Emit } from "vue-property-decorator";
import { filter, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import { getInteraction, getmappingPara, getstringifyPara, dealJump } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CascadeLayerXZ3d extends Vue {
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
    focusInteraction: any = null;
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
    init: boolean = false;
    firstLoadLayer: boolean = false;
    wheelEventBound: boolean = false;

    get layerName() {
        return `wukong-Grid`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get customScheme() {
        return (this.config && getConfigs(this.config)?.cascadeSet.customScheme) || [];
    }

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get mouseWheelModel() {
        const mouseWheelModel = this.common?.mouseWheelModel;
        return ["ZOOM", "LEVEL", "LEVELDOWN", "LEVELUP"].includes(mouseWheelModel) ? mouseWheelModel : "ZOOM";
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
        const { geoPos, properties } = evt;
        if (!geoPos?.longitude || !geoPos?.latitude) return;
        let info: any = {
            x: geoPos.longitude,
            y: geoPos.latitude,
            ...properties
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
        if (!layerId) {
            console.warn("级联图层当前层级图层ID为空，无法展示图层");
            return;
        }
        this.emitInfo("show", layerId, filterConfig);
    }

    hidePreLayer() {
        let index = this.stateCache.preLevel;
        if (index >= 0 && index < this.customScheme.length) {
            let layerId = this.getLayerId(index);
            this.emitInfo("hide", layerId);
        }
    }

    layerShow() {
        this.isShow = true;
        this.showLayer();
    }

    layerHide() {
        this.isShow = false;
        this.closeLayer = true;
        this.unbindCascadeWheel();
        let layerId = this.getLayerId();
        this.emitInfo("hide", layerId);
    }

    layerControl(active: boolean) {
        if (!this.init) {
            this.init = true;
            this.firstLoadLayer = true;
        }
        if (!active) {
            this.unbindCascadeWheel();
        }

        if (this.checkLayerState(active)) {
            let filterConfig = this.getFilterConfig(this.currentLayer.currentField, this.currentLayer.currentFieldValue);
            this.isShow = active;
            this.closeLayer = false;
            if (active) {
                this.setMapEvents();
                this.showLayer(filterConfig);
            } else {
                this.layerHide();
            }
        }
    }

    setMapEvents() {
        this.unbindCascadeWheel();
        switch (this.mouseWheelModel) {
            case "ZOOM": {
                // 地图常规缩放
                break;
            }
            case "LEVEL": // 图层切换 只响应向下钻取 只响应向上回滚
            case "LEVELDOWN":
            case "LEVELUP": {
                this.bindCascadeWheel();
                break;
            }
        }
    }

    bindCascadeWheel() {
        if (this.wheelEventBound) return;
        window.document.body.addEventListener("wheel", this.mouseWheel);
        this.wheelEventBound = true;
    }

    unbindCascadeWheel() {
        if (!this.wheelEventBound) return;
        window.document.body.removeEventListener("wheel", this.mouseWheel);
        this.wheelEventBound = false;
    }

    getLayerId(index?: number) {
        let i = this.currentLayer.currentLevel;
        if (typeof index != "undefined" && index >= 0) {
            i = index;
        }

        let layerId = this.customScheme[i]?.layerId;
        return layerId ? layerId.replace(/(^\s*)|(\s*$)/g, "") : layerId;
    }

    hideCallBack(evt: any) {
        if (evt) {
            if (this.stateCache.preLevel !== this.currentLayer.currentLevel) {
                this.hidePreLayer();
                this.stateCache.preLevel = this.currentLayer.currentLevel;
            }
        } else {
            this.reSetCurrent();
        }
    }

    emitInfo(tag: string, id: any, filterConfig?: any) {
        if (!id) {
            console.warn("级联图层图层ID为空，已跳过事件发送");
            return;
        }
        let option: any = { tag };
        if (tag === "show") {
            this.mouseOverAttributes = null;
            option.callback = this.layerClick;

            this.setPreLevel();
            option.mouseMoveCallback = this.layerMouseMove;
            option.hideCallBack = this.hideCallBack;
            if (filterConfig) {
                option.filterConfig = filterConfig;
            }
        }

        this.$bus.$emit(`CascadeXZ3d-${id}`, option);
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
        const { properties } = event;
        // 点击固定跳到下一个不同图层，历史“下钻一级”配置不再生效。
        this.getDownLayer(properties, "click");
    }

    layerMouseMove(feedBack: { properties: any; mouseMoveState: string }) {
        if (!feedBack) return;
        const { properties, mouseMoveState } = feedBack;
        if (mouseMoveState == "moveIn") {
            this.mouseOverAttributes = properties;
            this.mouseMoveAttributesCache = properties;
        } else if (mouseMoveState == "moveOut") {
            this.mouseOverAttributes = null;
            this.mouseMoveAttributesCache = null;
        }
    }

    // 鼠标回滚上钻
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
            let value = filterConfigCache?.value || "";
            let filterConfig = this.getFilterConfig(name, value);
            this.setCurrentLevel(nextLevel);
            this.isShow ? this.showLayer(filterConfig) : this.layerHide();
        }
    }

    backUpZoom(level: number) {
        let upLevel = level + 1;
        let id = this.getLayerId(level);
        let preId = this.getLayerId(upLevel);
        if (id == preId) {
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

    // 向下钻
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
            this.isShow ? this.showLayer(filterConfig) : this.layerHide();
        }
    }

    calcNextLevel() {
        // 连续层级绑定同一 layerId 时，点击会跳过这些内部层级。
        let currentLevel = this.currentLayer.currentLevel;
        for (let i = currentLevel; i < this.customScheme.length - 1; i++) {
            currentLevel += 1;
            if (!this.zoomOrAddLayer(currentLevel)) {
                return currentLevel;
            }
        }
        return this.currentLayer.currentLevel + 1;
    }

    zoomOrAddLayer(level: number) {
        let id = this.getLayerId(level);
        let preId = this.getLayerId(level - 1);
        if (!id) {
            this.customScheme[level].layerId = preId;
            id = preId;
        }

        if (id == preId) {
            this.setTopLayerIndex(level);
            return true;
        }
        return false;
    }

    setTopLayerIndex(level: number) {
        let preLevel = level - 1;
        let relationIndex = this.customScheme[level].relationIndex;
        let preIndex = this.customScheme[preLevel].relationIndex;
        if (typeof relationIndex == "undefined") {
            this.customScheme[level].relationIndex = typeof preIndex == "undefined" ? preLevel : preIndex;
        }
    }

    // 滚轮事件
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
                // 下钻
                if (this.mouseOverAttributes) {
                    this.getDownLayer(this.mouseOverAttributes);
                }
            } else {
                if (this.mouseWheelModel === "LEVELDOWN") {
                    // 只响应向下钻取，则返回
                    return;
                }
                // 上钻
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
        if (!name || !name.replace(/(^\s*)|(\s*$)/g, "") || !value) {
            this.setCurrentFieldValue("", "");
            return false;
        }

        this.setCurrentFieldValue(name, value);
        return [
            {
                filter: {
                    filterType: 0,
                    fieldName: name,
                    fieldValue: value
                }
            }
        ];
    }

    checkLayerState(active: boolean) {
        if (this.customScheme.length == 0) {
            console.log("级联图层无数据");
            return false;
        }
        if (active && !this.getLayerId(0)) {
            console.warn("级联图层第一级图层ID为空，无法展示图层");
            return false;
        }

        return this.isShow != active;
    }

    // 图层请求数据事件-该图层实际触发返回上一级功能
    layerRequest() {
        let nextLevel = this.currentLayer.currentLevel - 1;
        if (this.closeLayer) {
            this.isShow = true;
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
                    this.focusInteraction = null;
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
        this.unbindCascadeWheel();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CascadeLayerXZ3d.staticData = data;
CascadeLayerXZ3d.staticConfig = settings;
CascadeLayerXZ3d.getConfigs = getConfigs;

export default CascadeLayerXZ3d;
