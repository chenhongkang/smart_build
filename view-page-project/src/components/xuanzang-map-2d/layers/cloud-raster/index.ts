import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { forEach, isArray, mergeWith, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { renderRaster, RasterResult } from "./utils/raster";
import settings from "./config/settings.json";
import interaction from "./config/interaction.json";
import { getDynamicData, getStaticData, getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import data from "./config/data.json";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class CloudRasterXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    paramInteraction: any = {};
    private renderRevision = 0;
    private overlayTask: Promise<void> = Promise.resolve();
    private staticDataTimer: ReturnType<typeof setTimeout> | null = null;
    private disposed = false;
    private dataRequestRevision = 0;

    //只传参不请求
    showIsRequest: any;
    extent: { xmin: number; ymin: number; xmax: number; ymax: number } = {
        xmin: -1,
        ymin: -1,
        xmax: -1,
        ymax: -1
    };

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get cloudRasterOpt() {
        return this.config && getConfigs(this.config)?.cloudRasterOpt;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
        this.staticDataTimer = setTimeout(() => {
            this.staticDataTimer = null;
            if (!this.disposed) {
                this.init = true;
                this.cardData = getStaticData(nv || this.data, para, !!para);
            }
        }, 0);
    }

    getData(nv: any, para?: any) {
        if (this.isDynamicData) this.getCardData(nv, para);
        else this.getCardDataStatic(nv);
    }

    async getCardData(cdata: any, para?: any) {
        const revision = ++this.dataRequestRevision;
        this.loadDataState(true);
        await getDynamicData({
            that: this,
            data: cdata,
            para,
            cb: (resData: any, responseData: any) => {
                this.loadDataState(false);
                if (this.disposed || revision !== this.dataRequestRevision) return;
                this.init = true;
                this.cardData = resData;
                this.responseData = responseData;
            }
        });
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.isShow && this.isViewMode) {
            this.removeOverlay();
            return;
        }
        this.showCloudRaster();
    }

    get rasterConfig() {
        return { ...this.common, gradient: this.cloudRasterOpt?.gradient };
    }

    @Watch("rasterConfig", { deep: true })
    onRasterConfig() {
        if (this.cardData) this.showCloudRaster();
    }

    showCloudRaster() {
        if (!this.id || this.disposed || (this.isViewMode && !this.isShow)) return;
        const canvas = document.createElement("canvas");
        let result: RasterResult | null;
        try {
            result = renderRaster(canvas, this.cardData, this.common, this.cloudRasterOpt?.gradient);
        } catch (error) {
            console.error("云图生成失败", error);
            this.$message?.error("云图生成失败，请检查坐标转换类型和参数");
            result = null;
        }
        if (!result) {
            this.init = false;
            this.loadDataState(false);
            this.removeOverlay();
            return;
        }
        this.extent = result.sourceExtent;
        const extent = result.imageExtent;
        const revision = ++this.renderRevision;
        if (this.isMapv26) {
            const map = this.emap;
            this.overlayTask = this.overlayTask
                .catch(() => undefined)
                .then(async () => {
                    if (this.disposed || revision !== this.renderRevision || (this.isViewMode && !this.isShow)) return;
                    await map.addOverlayImage(this.layerName, {
                        image: canvas,
                        extent: [extent.xmin, extent.ymin, extent.xmax, extent.ymax],
                        ...(typeof this.sort === "number" ? { zIndex: this.sort * 10 } : {})
                    });
                    if (revision === this.renderRevision) this.init = true;
                })
                .catch(error => {
                    if (!this.disposed) console.error("云图叠加失败", error);
                });
            return;
        }

        this.emap.removeOverlayImageLayer(this.layerName);
        const img = new Image();
        img.src = canvas.toDataURL("image/png");
        this.emap.addOverlayImage(img, extent, canvas.width, canvas.height, this.layerName);
        this.init = true;
    }

    removeOverlay() {
        ++this.renderRevision;
        // 移除地图覆盖物时保留数据初始化状态，供“仅显隐”模式复用。
        if (!this.id || !this.emap) return;
        if (this.isMapv26) {
            const map = this.emap;
            this.overlayTask = this.overlayTask
                .catch(() => undefined)
                .then(async () => {
                    await map.removeLayer(this.layerName);
                })
                .catch(error => {
                    if (!this.disposed) console.error("云图移除失败", error);
                });
        } else {
            this.emap.removeOverlayImageLayer(this.layerName);
        }
    }

    emitInteractionList(eventName: string, data?: any) {
        const popupList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === eventName, it, data));
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(data, item), getstringifyPara(data, item)));
        const componentList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === eventName, it, data));
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
        const layerList = filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === eventName, it, data));
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(data, item)));
    }

    clear() {
        this.init = false;
        ++this.dataRequestRevision;
        if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
        this.staticDataTimer = null;
        this.removeOverlay();
        this.clearDataTimer();
    }

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.showCloudRaster();
            }
        } else this.getData(this.data, this.paramInteraction);
    }

    hideActiveLayer() {
        ++this.dataRequestRevision;
        if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
        this.staticDataTimer = null;
        this.clearDataTimer();
        this.removeOverlay();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        //组件配置面板控制的被动唤醒
        const awakenControl = typeof awaken !== undefined && awaken === "close" && !this.isShow;
        //兼容上游组件控制被动唤醒的情况
        if (this.showIsRequest) {
            this.isShow && this.getData(this.data, this.paramInteraction);
        } else if (!awakenControl) {
            this.isShow = true; // 被动唤醒需显示图层
            this.getData(this.data, this.paramInteraction);
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        ++this.dataRequestRevision;
        if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
        this.staticDataTimer = null;
        this.removeOverlay();
        this.clearDataTimer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }
    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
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
        }

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (idata: any, other: any) => {
                    this.showIsRequest = item?.layerExtendsSetings?.showIsRequest;
                    this.onInterationBus(idata, other, item);
                },
                this
            );
        });
    }

    onInterationBus(idata: any, other: any, item: any) {
        if (!isArray(idata)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, idata, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: idata }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
        }
    }

    created() {
        this.layerLoadingEnable = this.common?.layerLoadingEnable || false;
        this.layerLoadTag = "cloudRaster";
        this.onEventBus();
    }

    beforeDestroy() {
        this.disposed = true;
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

CloudRasterXZ2d.staticData = data;
CloudRasterXZ2d.staticConfig = settings;
CloudRasterXZ2d.staticInteraction = interaction;
CloudRasterXZ2d.getConfigs = getConfigs;

export default CloudRasterXZ2d;
