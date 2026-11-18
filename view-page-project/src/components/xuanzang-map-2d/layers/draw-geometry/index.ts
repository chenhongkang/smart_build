import { Mixins, Component, Prop } from "vue-property-decorator";
import { forEach, mergeWith, filter } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { getConfigs } from "./utils/get-config";
import { toDrawPolygon } from "./utils/draw-polygon";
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
class DrawGeometryXZ2d extends Mixins(MapLayerBase) {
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
    private drawRevision = 0;
    private drawDestroyed = false;
    private drawTask: Promise<void> = Promise.resolve();

    get isMapV26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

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
        const geometry = Array.isArray(info) ? info[0] : null;
        if (!geometry || typeof geometry !== "object" || typeof geometry.type !== "string") return;
        if (!this.configs.continuous) {
            this.drawRevision++;
            this.runDrawTask(() => this.emap.stopDraw(this.layerName), "地图绘制停止失败");
        }
        const geometryJson = JSON.parse(JSON.stringify(geometry));
        // ArcGIS 的 toJSON 可能省略 type；旧版继续透传原有字段。
        geometryJson.type = geometry.type;
        const backInfo = this.isMapV26 ? toDrawPolygon(geometryJson) : geometryJson;
        if (backInfo) this.clickCb({ geometry: backInfo });
    }

    private runDrawTask(task: () => any, errorMessage: string) {
        const run = async () => {
            try {
                await task();
            } catch (error) {
                console.error(errorMessage, error);
            }
        };
        // mapv26 要等待异步启动完成再停止、清理；mapv22 仍即时发起调用。
        this.drawTask = this.isMapV26 ? this.drawTask.then(run) : run();
        return this.drawTask;
    }

    startDraw() {
        if (this.drawDestroyed) return;
        const revision = ++this.drawRevision;
        let drawType: null | string = this.paramInteraction.drawType;
        if (drawType && !this.drawTypes.includes(drawType)) {
            console.error("地图绘制图层：不支持的绘制类型");
            drawType = null;
        }
        const type = drawType || this.configs.drawType;
        return this.runDrawTask(() => {
            if (revision !== this.drawRevision || !this.isShow || this.drawDestroyed) return;
            return this.emap.drawGeometry(
                type,
                this.configs.polygonStyle,
                true,
                (info: any) => {
                    if (revision === this.drawRevision && this.isShow && !this.drawDestroyed) this.drawEnd(info);
                },
                { id: this.layerName }
            );
        }, "地图绘制启动失败");
    }

    stopDraw() {
        this.drawRevision++;
        this.runDrawTask(() => this.emap.stopDraw(this.layerName), "地图绘制停止失败");
        return this.runDrawTask(() => this.emap.removeLayer(this.layerName), "地图绘制清除失败");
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
        this.drawDestroyed = true;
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

DrawGeometryXZ2d.staticData = data;
DrawGeometryXZ2d.staticConfig = settings;
DrawGeometryXZ2d.staticInteraction = interaction;
DrawGeometryXZ2d.getConfigs = getConfigs;

export default DrawGeometryXZ2d;
