import { Component, Prop, Watch, Mixins, Emit } from "vue-property-decorator";
import { merge, isBoolean, forEach, mergeWith, filter, cloneDeep } from "lodash-es";
import data from "./config/data.json";
import settings from "./config/setting.json";
import interaction from "./config/interaction.json";
import { getConfigs } from "./utils/get-config";
import { TrackPlayer } from "./track-player";
import dayjs from "dayjs";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { compareLowerCase, getDynamicData, getInteraction, getStaticData, resolveXuanzangServerUrl } from "@/common/utils/function";
import { PositionMapItem, QueryHistoryTrace, PanelInterface, ReturnData, TracePoint } from "./utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { TrackPlayer }
};

@WithRender
@Component(componentOpts)
class TraceXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    private static readonly SPEED_KEY_TYPES = new Set([100, 101]);
    $refs!: {
        trackPlayerRef: InstanceType<typeof TrackPlayer>;
    };
    playerShow = false;
    timeFormat: string = "YYYY-MM-DD HH:mm:ss";
    startDateTime: string = "";
    endDateTime: string = "";
    positionMap: Record<string, PositionMapItem> = {
        traceLength: { name: "巡查里程", unit: "km" },
        traceOnlineTime: { name: "在线时长", unit: "h" },
        keyPointNum: { name: "关键点位", unit: "个" },
        averageSpeed: { name: "平均速度", unit: "km/h" },
        minSpeed: { name: "最慢速度", unit: "km/h" },
        maxSpeed: { name: "最快速度", unit: "km/h" }
    };
    serviceUrl: string = "";
    traceData: TracePoint[] = [];
    traceStatistics: PanelInterface[] = [];
    objectName: string = "";
    private dataRequestVersion = 0;

    get commonConfig() {
        return this.config && getConfigs(this.config)?.commonConfig;
    }

    get dataWay() {
        return this.commonConfig?.dataWay;
    }

    get advancedConfig() {
        return this.config && getConfigs(this.config)?.advancedConfig;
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

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { immediate: true, deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.init || !this.isShow) return;

        if (nv && typeof nv === "object" && !Array.isArray(nv)) {
            this.traceData = nv.positionList || [];
            this.traceStatistics = this.getTraceStatistics(nv.positionStatistics || {});
        } else if (Array.isArray(nv)) {
            this.traceData = [...nv];
            this.traceStatistics = []; // 清空统计信息
        } else {
            this.traceData = [];
            this.traceStatistics = [];
        }
        this.playerShow = this.traceData.length > 0;
    }

    getData(nv: any, para?: any) {
        this.isShow = true;
        //人员或车辆名称
        this.objectName = this.paramInteraction?.objectName;
        //初始化筛选条件，默认为当天
        if (!this.paramInteraction?.startDateTime && !this.paramInteraction?.endDateTime) {
            this.initDateTime();
        }

        this.handleDataFetch(nv, para);
    }

    private async handleDataFetch(nv: any, para?: any) {
        if (this.dataWay === "xuanzang") {
            this.getInterfaceData();
            return;
        }

        const version = ++this.dataRequestVersion;
        if (compareLowerCase(nv?.type, "StaticData")) {
            setTimeout(() => {
                if (version !== this.dataRequestVersion || !this.isShow) return;
                this.init = true;
                this.cardData = getStaticData(nv || this.data);
            }, 0);
        } else if (compareLowerCase(nv?.type, "DynamicData")) {
            if (!para) para = cloneDeep(this.paramInteraction);
            this.loadDataState(true);
            getDynamicData({
                that: this,
                data: nv,
                para,
                cb: (resData: any, responseData: any) => {
                    this.loadDataState(false);
                    if (version !== this.dataRequestVersion || !this.isShow) return;
                    this.init = true;
                    this.cardData = resData;
                    this.responseData = responseData;
                }
            });
        }
    }

    private initDateTime() {
        const dayStr = dayjs().format("YYYY-MM-DD");
        this.paramInteraction.startDateTime = dayjs(`${dayStr} 00:00:00`).format(this.timeFormat);
        this.paramInteraction.endDateTime = dayjs(`${dayStr} 23:59:59`).format(this.timeFormat);
    }

    async getHistoryTrace<T>(params: Partial<QueryHistoryTrace>) {
        const res: any = await this.service.post<T>(`${this.serviceUrl}/free/gis/trace/tracedig/getpatroldigpositionlist`, params);
        return res?.result;
    }

    private getSpeedPointNum(): number {
        return this.traceData?.filter(point => TraceXZ2d.SPEED_KEY_TYPES.has(point.keyPointType)).length || 0;
    }

    getTraceStatistics(positionStatistics: {}) {
        this.traceStatistics = [];
        if (!positionStatistics) return this.traceStatistics;

        Object.entries(positionStatistics).forEach(([type, value]) => {
            //因后台将速度点统计为关键点，但是速度点非业主关注点，不需要在前端展示，此处减去速度点的数量
            if (type === "keyPointNum") {
                let speedPointNum = value as number;
                speedPointNum -= this.getSpeedPointNum();
                value = speedPointNum;
            }
            const entry = this.positionMap[type];
            if (!entry) return;
            const { name, unit } = entry;
            this.traceStatistics.push({
                name,
                value: value as string,
                unit,
                type
            });
        });
        return this.traceStatistics;
    }

    async getInterfaceData() {
        if (this.paramInteraction) {
            const version = ++this.dataRequestVersion;
            this.traceData = [];
            this.traceStatistics = [];
            this.playerShow = false;
            try {
                const res = await this.getHistoryTrace<ReturnData>({
                    objectId: this.paramInteraction?.id,
                    objectType: this.paramInteraction?.objectType,
                    startTime: this.paramInteraction?.startDateTime,
                    endTime: this.paramInteraction?.endDateTime
                });
                if (version !== this.dataRequestVersion) return;
                this.init = true;
                this.cardData = res?.positionList?.length ? res : { positionList: [], positionStatistics: {} };
            } catch (error) {
                if (version !== this.dataRequestVersion) return;
                this.init = true;
                this.cardData = { positionList: [], positionStatistics: {} } as any;
                this.$message.error("轨迹查询失败");
            }
        }
    }

    clear() {
        ++this.dataRequestVersion;
        this.isShow = false;
        this.playerShow = false;
        this.traceData = [];
        this.traceStatistics = [];
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.$refs.trackPlayerRef?.clear();
    }

    showTrackPlayerPanel(visible: boolean) {
        this.playerShow = visible;
    }

    paramInteraction: any = {};

    layerRequest() {
        if (this.isShow) {
            this.getData(this.data, { ...this.paramInteraction });
        }
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, { ...this.paramInteraction });
    }

    layerHide() {
        this.clear();
    }

    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    this.switchLogic = state.switchLogic;

                    if (isBoolean(active)) {
                        this.isShow = active;
                        this.playerShow = active;
                        if (!active) {
                            this.clear();
                        }
                        return;
                    }
                    this.paramInteraction = merge({}, this.paramInteraction, active);
                    this.getData(this.data, { ...this.paramInteraction });
                },
                this
            );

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
    }

    created() {
        this.serviceUrl = resolveXuanzangServerUrl(this.emap.baseInfo.serverURL);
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

TraceXZ2d.staticData = data;
TraceXZ2d.staticConfig = settings;
TraceXZ2d.staticInteraction = interaction;
TraceXZ2d.getConfigs = getConfigs;

export default TraceXZ2d;
