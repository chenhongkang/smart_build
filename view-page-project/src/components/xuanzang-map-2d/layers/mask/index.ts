import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { cloneDeep, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { normalizeMaskData } from "./utils/mask-data";
import { getDynamicData, getStaticData, resolveXuanzangServerUrl } from "@/common/utils/function";
import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
@WithRender
@Component({})
class MaskLayerXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;
    paramInteraction = {};
    filterString: string = "";
    layerName = "MaskLayerV22"; // 遮罩图层只能有一个存在，固定id
    serviceUrl: string = "";
    sceneId: string = "";
    private maskRevision = 0;
    private dataRevision = 0;
    private maskTask: Promise<void> = Promise.resolve();
    private staticDataTimer: ReturnType<typeof setTimeout> | null = null;
    private disposed = false;
    private maskHidden = false;

    get isMapv26() {
        return this.emap?.baseInfo?.mapEngineVersion === "mapv26";
    }

    private canRenderMask() {
        return !this.disposed && !this.maskHidden && (!this.isViewMode || this.isShow);
    }

    private queueMaskOperation(operation: () => Promise<void>) {
        this.maskTask = this.maskTask.then(operation).catch(error => {
            if (!this.disposed) console.error("遮罩图层操作失败", error);
        });
        return this.maskTask;
    }

    private invalidateMaskRequests() {
        ++this.maskRevision;
        ++this.dataRevision;
        if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
        this.staticDataTimer = null;
    }

    getData(nv: any, para?: any) {
        if (!this.canRenderMask()) return;
        if (this.isDynamicData) {
            this.getCardData(nv, para);
        } else {
            const revision = ++this.dataRevision;
            if (this.staticDataTimer) clearTimeout(this.staticDataTimer);
            this.staticDataTimer = setTimeout(() => {
                this.staticDataTimer = null;
                if (revision === this.dataRevision && this.canRenderMask()) this.cardData = getStaticData(nv);
            }, 0);
        }
    }

    async getCardData(cdata: any, para?: any) {
        const revision = ++this.dataRevision;
        this.loadDataState(true);
        await getDynamicData({
            that: this,
            data: cdata,
            para,
            cb: (resData: any, responseData: any) => {
                this.loadDataState(false);
                if (revision !== this.dataRevision || !this.canRenderMask()) return;
                this.cardData = resData;
                this.responseData = responseData;
            }
        });
    }

    get options() {
        return this.config && getConfigs(this.config);
    }

    get name() {
        return this.config && getConfigs(this.config)?.layer?.name;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view") this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData() {
        if (!this.canRenderMask()) return;
        this.addMask();
    }

    async addMask() {
        if (!this.canRenderMask()) return;
        const revision = ++this.maskRevision;
        this.init = false;
        const params = { ...this.options, ...this.paramInteraction };
        try {
            if (params.dataWay === "panel") {
                params.data = cloneDeep(this.cardData);
            } else {
                if (!params?.layerID) {
                    this.$message.warn("遮罩图层未指定图层用途!");
                    return;
                }
                params.data = await this.execQueryTask(params.layerID, this.sceneId);
                params.layerID = undefined;
            }
            if (revision !== this.maskRevision || !this.canRenderMask()) return;
            if (this.isMapv26) {
                params.data = normalizeMaskData(params.data);
                const map = this.emap;
                await this.queueMaskOperation(async () => {
                    if (revision !== this.maskRevision || !this.canRenderMask()) return;
                    await map.addMaskLayerV22(params);
                    if (revision === this.maskRevision && this.canRenderMask()) this.init = true;
                });
            } else {
                this.emap.addMaskLayerV22(params);
                this.init = true;
            }
        } catch (error) {
            if (revision === this.maskRevision && !this.disposed) console.error("加载遮罩图层失败", error);
        }
    }

    async execQueryTask(layerID: number, sceneUid = "") {
        let whereStr = "";
        if (this.options.where?.length > 0) {
            whereStr = JSON.stringify(this.options.where);
        }
        const res: any = await this.service.post(`${this.serviceUrl}/unity/gis/event/execquerytask`, { phyLayerId: layerID, sceneUid: sceneUid, whereStr });
        if (!res?.result || res.result?.hasError) {
            console.error("查询矢量服务失败");
            return [];
        }
        return res.result;
    }

    removeLayer() {
        this.invalidateMaskRequests();
        this.init = false;
        const map = this.emap;
        if (this.isMapv26) {
            return this.queueMaskOperation(async () => {
                await map.removeLayer(this.layerName);
            });
        }
        map.removeLayer(this.layerName);
    }

    clear() {
        this.removeLayer();
        this.clearDataTimer();
    }

    showActiveLayer() {
        this.maskHidden = false;
        if (this.init) {
            // 图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                if (this.isMapv26) {
                    const map = this.emap;
                    this.queueMaskOperation(async () => {
                        if (this.canRenderMask()) await map.showLayer(this.layerName);
                    });
                } else this.emap.showLayer(this.layerName);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.maskHidden = true;
        this.clearDataTimer();
        if (this.needReload()) {
            this.removeLayer();
        } else {
            this.invalidateMaskRequests();
            if (this.isMapv26) {
                const map = this.emap;
                this.queueMaskOperation(async () => {
                    await map.hideLayer(this.layerName);
                });
            } else this.emap.hideLayer(this.layerName);
        }
    }

    layerControl(active: boolean) {
        // 二维网格暂时没有隐藏 直接remove
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 图层请求数据
    layerRequest() {
        this.maskHidden = false;
        this.isShow = true;
        if (this.options.dataWay !== "panel") {
            this.getData(this.data);
        } else {
            this.addMask();
        }
    }

    layerShow() {
        this.maskHidden = false;
        this.isShow = true;
        this.getData(this.data);
    }

    layerHide() {
        this.maskHidden = true;
        this.isShow = false;
        this.init = false;
        this.removeLayer();
        this.clearDataTimer();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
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
                (info: any, other: any) => {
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
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
        this.sceneId = this.emap.baseInfo.sceneId;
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

MaskLayerXZ2d.staticData = data;
MaskLayerXZ2d.staticConfig = settings;
MaskLayerXZ2d.staticInteraction = interaction;
MaskLayerXZ2d.getConfigs = getConfigs;

export default MaskLayerXZ2d;
