import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, filter, forEach, isEqual, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
class DroneLayer3D extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    layerName?: string = undefined;
    createMode: boolean = this.$route.name !== "view";

    constructor() {
        super();
        this.layerName = `wukong-${this.id}`;
    }

    get layer() {
        return this.config && getConfigs(this.config)?.layer;
    }

    get developer() {
        return this.config && getConfigs(this.config)?.developer;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clearLayer();
    }

    getDataDefault() {
        if (this.isShow) {
            this.getData(this.data);
        } else {
            this.clearLayer();
        }
    }

    // 和config一起发生改变
    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.createMode && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        // 清除图层
        // this.clearLayer();
        this.renderDrone();
    }

    clearLayer() {
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    modifyOpt(data: never[], opt: { id: string | undefined; labelOpt: { text: string }; packetOpt: { id: string } }): void {
        opt.id = this.layerName;

        const { droneID, labelText } = this.paramInteraction;
        if (opt?.labelOpt && labelText) {
            opt.labelOpt.text = labelText;
        }
        if (opt?.packetOpt && droneID) {
            opt.packetOpt.id = droneID;
        }
    }

    renderDrone(): void {
        const opt = this.dealOptions();
        const data = cloneDeep(this.cardData);
        this.modifyOpt(data, opt);
        this.emap.traceOperation(data, opt);
        this.init = true;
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

    isStaticData() {
        return isEqual(this.cardData, this.data.cardData);
    }

    dealOptions() {
        const options: any = cloneDeep(this.developer);
        return options;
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

    clickCb(featureInfo: any) {
        // const feature = featureInfo[0];
        // const lineProperties = omit(feature, ["globePosition3D", "mousePostion3D", "mouseWindowPosition", "positions", "type", "width", "color", "dashLength"]);
        const { position, properties } = featureInfo;
        const point = {
            x: position.longitude,
            y: position.latitude,
            ...properties
        };
        const popupList = this.getPopupList(point);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(point, item), getstringifyPara(point, item)));
        const infoWindowList = this.getInfoWindowList(point);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item), this.infoWindowData));
        const componentList = this.getComponentList(point);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
        const layerList = this.getLayerActionList(point);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(point, item)));
    }

    clearOther() {
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        const infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        const componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    paramInteraction: any = {};

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.getData(this.data, this.paramInteraction) : this.clearLayer();
    }

    //元素聚焦
    layerFocus() {}
    layerReset() {
        this.paramInteraction = {};
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }
    layerHide() {
        this.isShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        // 导航同点
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;
                    if (typeof active === "boolean") this.layerControl(active);
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    if (item.action === "layer") {
                        this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                            if (Array.isArray(objValue)) {
                                return srcValue;
                            }
                        });
                        if (other) {
                            (<any>this)?.[other.layerOnType]?.();
                        } else {
                            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
                        }
                    }
                },
                this
            );
        });
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

DroneLayer3D.staticData = data;
DroneLayer3D.staticConfig = settings;
DroneLayer3D.staticInteraction = interaction;
DroneLayer3D.getConfigs = getConfigs;

export default DroneLayer3D;
