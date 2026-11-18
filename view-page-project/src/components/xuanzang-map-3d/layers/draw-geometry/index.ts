import { Mixins, Component, Prop } from "vue-property-decorator";
import { forEach, mergeWith, filter } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import data from "./config/data.json";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import MapLayerBase from "@/common/mixins/mapLayerBase";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class DrawGeometryXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    get layerName() {
        return `wukong-${this.id}`;
    }

    paramInteraction: any = {};
    drawTypes = ["polygon", "rectangle", "circle"];
    layerHandle: any = null;
    regionHandle: any = null;

    get configs() {
        return this.config && getConfigs(this.config);
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCb(info: any) {
        const popupList = this.getPopupList(info);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(info, item), getstringifyPara(info, item)));
        const componentList = this.getComponentList(info);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
        let layerList = this.getLayerActionList(info);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(info, item)));
    }

    async drawEnd(info: any) {
        if (!info?.features) return;
        const geom = info.features[0].geometry;
        const geometry = {
            rings: geom.coordinates,
            type: "Polygon"
        };
        const { continuous, keepRegion } = this.configs;
        if (keepRegion) {
            this.drawRegion(info);
        }
        this.clickCb({ geometry: geometry });
        // 持续绘制
        if (continuous) {
            this.startDraw();
        }
    }
    async drawRegion(info: any) {
        this.regionHandle = await this.emap.region({
            layerName: `wukong-drawRegion-${this.id}`,
            dataSettings: {
                data: info
            },
            styleMapping: {
                default: {
                    surfaceStyle: {
                        color: "rgba(255,255,0, 0.15)"
                    }
                }
            },
            statisticalStyle: {},
            combinedMarkerStyle: {},
            combinedOutlineStyle: {
                color: "#FF8C00"
            },
            advSettings: {
                guiEnabled: false,
                asynConstruction: false,
                perFrameLoading: false,
                enabledHeightTransitionEffect: false,
                enabledOutline: true,
                enabledMarker: false,
                enabledCombinedMarkerAndOutline: true,
                heightOffset: 1,
                clampToGround: true
            }
        });
    }

    async startDraw() {
        let drawType: null | string = this.paramInteraction.drawType;
        if (drawType && !this.drawTypes.includes(drawType)) {
            console.error("地图绘制图层：不支持的绘制类型");
            drawType = null;
        }
        const type = drawType || this.configs.drawType;
        const opt = this.getOptions();
        const options = { layerName: "drawRegion", ...opt };
        if (type === "polygon") {
            this.layerHandle = await this.emap.drawRegion(options);
        } else if (type === "rectangle") {
            options.layerName = "drawRectangle";
            this.layerHandle = await this.emap.drawRectangle(options);
        } else {
            options.layerName = "drawCircle";
            this.layerHandle = await this.emap.drawCircle(options);
        }
        this.layerHandle.bindEvent("ON_DRAW_CONFIRMED", this.drawEnd);
    }
    getOptions() {
        return {
            styleMapping: {
                default: {
                    pointStyle: {
                        pixelSize: 10,
                        color: "rgba(255,255,0,1)",
                        outlineColor: "rgba(0,0,0,0)",
                        outlineWidth: 0
                    },
                    regionStyle: {
                        surfaceColor: "rgba(255,255,0, 0.15)"
                    }
                },
                hover: {
                    pointStyle: {
                        pixelSize: 12,
                        color: "rgba(255,255,0,1)",
                        outlineColor: "rgba(255,140,0,1)",
                        outlineWidth: 2
                    }
                },
                pause: {
                    regionStyle: {
                        surfaceColor: "rgba(255,255,0, 0.3)"
                    }
                }
            },
            advSettings: {
                simpleMode: true,
                showTip: true,
                addPointCursor: "/images/cursor/draw_mouseTarget.svg",
                editableCursor: "/images/cursor/draw_rightClick.svg",
                confirmCursor: "/images/cursor/draw_leftClick.svg"
            }
        };
    }

    stopDraw() {
        if (this.layerHandle) {
            this.layerHandle.stop();
            this.layerHandle.unBindEvent("ON_DRAW_CONFIRMED", this.drawEnd);
            this.layerHandle.destroy();
            this.layerHandle = null;
        }
        if (this.regionHandle) {
            this.regionHandle.destroy();
            this.regionHandle = null;
        }
    }

    // 控制图层的显示隐藏
    layerControl(active: boolean) {
        this.paramInteraction = {};
        this.isShow = active;
        active ? this.startDraw() : this.stopDraw();
    }

    // 图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
    }

    layerShow() {
        this.isShow = true;
        this.startDraw();
    }

    layerHide() {
        this.isShow = false;
        this.stopDraw();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    layerRequest() {
        this.isShow = true;
        this.startDraw();
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.stopDraw();
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    if (typeof active === "boolean") this.layerControl(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.onInteractionBus(idata, other, item);
                },
                this
            );
        });
    }

    onInteractionBus(idata: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (other && item.layerDownstreamAction !== "layerFocus") {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction]();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

DrawGeometryXZ3d.staticData = data;
DrawGeometryXZ3d.staticConfig = settings;
DrawGeometryXZ3d.staticInteraction = interaction;
DrawGeometryXZ3d.getConfigs = getConfigs;

export default DrawGeometryXZ3d;
