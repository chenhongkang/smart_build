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
class DrawGeometry3D extends Mixins(MapLayerBase) {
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

    drawEnd(info: any) {
        const range = info.range;
        const coordinates = info.coordinates;
        if (!range || !coordinates) {
            console.error("获取坐标信息失败");
        }
        const geometry = {
            rings: [coordinates],
            range: range,
            type: "Polygon"
        };
        this.clickCb({ geometry: geometry });
    }

    startDraw() {
        let drawType: null | string = this.paramInteraction.drawType;
        if (drawType && !this.drawTypes.includes(drawType)) {
            console.error("地图绘制图层：不支持的绘制类型");
            drawType = null;
        }
        const type = drawType || this.configs.drawType;
        this.emap.drawGeometry(type, this.configs.polygonStyle, true, this.drawEnd, { id: this.layerName, continuous: this.configs.continuous });
    }

    stopDraw() {
        this.emap.clearDrawGeometry();
        this.emap.removeLayer(this.layerName);
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.paramInteraction = {};
        this.isShow = active;
        active ? this.startDraw() : this.stopDraw();
    }

    //图层恢复初始状态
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
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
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

DrawGeometry3D.staticData = data;
DrawGeometry3D.staticConfig = settings;
DrawGeometry3D.staticInteraction = interaction;
DrawGeometry3D.getConfigs = getConfigs;

export default DrawGeometry3D;
