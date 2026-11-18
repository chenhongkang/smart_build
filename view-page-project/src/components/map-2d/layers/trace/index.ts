import { Component, Prop, Watch, Mixins } from "vue-property-decorator";
import { merge, isBoolean, forEach, mergeWith, filter } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import { dealTraceData } from "./utils/deal-data";
import { TrackPlayer } from "./track-player";
import dayjs from "dayjs";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import { getmappingPara, getstringifyPara, getInteraction, getPicUrl } from "@/common/utils/function";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { TrackPlayer }
};

@WithRender
@Component(componentOpts)
class Trace2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    playerShow = false;
    chartData: Array<any> = []; //处理后的轨迹chart上图数据
    batch = 4; //分批次请求

    loading: boolean = false;
    day: any = dayjs();
    nodata: boolean = false;
    timeFormat: string = "YYYY-MM-DD HH:mm:ss";

    objectID: string = "";
    symbolType: any = 1;
    datetime: any = "";
    timeslot: any = {
        startHour: "",
        endHour: ""
    };
    currentTime: string = "";
    startDateTime: string = "";
    endDateTime: string = "";
    symbolPic: string | null = null;
    queryCondition = {};
    optimizeParams = {};

    get opt() {
        return this.config && getConfigs(this.config)?.options;
    }

    get optex() {
        return this.config && getConfigs(this.config)?.optex;
    }

    get control() {
        return this.config && getConfigs(this.config)?.control;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "timeChange", it, pdata));
    }

    getComponentList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "timeChange", it, cdata));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "timeChange", it, cdata));
    }

    dateChange(day: any) {
        this.datetime = day;
        this.showTrace();
    }

    trackRepaint(timeslot: any) {
        let startTime = timeslot[0];
        let startHour = parseInt(startTime);
        let startMinute = (startTime - startHour) * 60;
        startTime = dayjs(`${startHour}:${startMinute}:00`, "HH:mm:ss").format("HH:mm:ss");
        let endTime = timeslot[1];
        let endHour = parseInt(endTime);
        let endMinute = (endTime - endHour) * 60;
        endTime = dayjs(`${endHour}:${endMinute}:00`, "HH:mm:ss").format("HH:mm:ss");
        this.timeslot = {
            startHour: startTime,
            endHour: endTime
        };
        this.showTrace();
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        this.showTrace();
    }

    onFast(status: number) {
        const curTime = dayjs(this.currentTime, this.timeFormat);
        let time;
        if (status > 0) time = curTime.add(30, "m");
        else time = curTime.subtract(30, "m");
        this.currentTime = time.format(this.timeFormat);
        this.emap.updatePositionByTime(this.currentTime);
    }

    getDefaultDateStr() {
        if (this.opt?.defaultDate === "TODAY") {
            return dayjs();
        } else if (this.opt?.defaultDate === "YESTERDAY") {
            return dayjs().subtract(1, "day");
        }
        return dayjs();
    }

    onDatetimeChange(startTime: string, endTime: string) {
        const params = {
            startTimestamp: startTime,
            endTimestamp: endTime
        };
        const popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(params, item), getstringifyPara(params, item)));

        const componentList = this.getComponentList(params);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(params, item)));

        const layerList = this.getLayerActionList(params);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(params, item)));
    }

    showTrace() {
        // 调试方法改为在高级配置里设置
        const objectID: string | undefined = this.objectID || this.optex.objectID;
        if (!objectID) return;

        this.playerShow = true;
        this.loading = true;
        this.emap.clearGraphic(null, "trace");
        const { queryCondition, symbolPic, optimizeParams, symbolType } = this.optex;
        const tempOptimizeParams = { ...optimizeParams };
        if (tempOptimizeParams.zIndex !== undefined && typeof this.sort === "number") {
            tempOptimizeParams.zIndex = tempOptimizeParams.zIndex || this.sort + 1;
        }
        if (this.datetime !== "") {
            tempOptimizeParams.dateTime = undefined;
        }
        this.datetime = this.datetime || this.getDefaultDateStr();
        if (this.optex?.defaultTraceSelectTime) this.datetime = "";
        typeof this.datetime !== "string" && (this.datetime = this.datetime.format("YYYY-MM-DD"));
        const infoCallback = (info: any) => {
            this.onDatetimeChange(dayjs(info[3]).format("YYYY-MM-DD HH:mm:ss"), dayjs(info[4]).format("YYYY-MM-DD HH:mm:ss"));
            this.loading = false;
            if (info[2].length === 0) {
                this.nodata = true;
                return;
            }
            this.currentTime = dayjs(info[2][0].time).format(this.timeFormat);
            this.chartData = dealTraceData(this.datetime, info[2], "time");
            this.nodata = false;
        };
        const updatePositionCallback = (time: any) => {
            this.currentTime = time[0];
        };
        const closePanelCallback = () => {
            this.isShow = false;
        };
        tempOptimizeParams.startHour = this.timeslot.startHour ? this.timeslot.startHour : tempOptimizeParams.startHour;
        tempOptimizeParams.endHour = this.timeslot.endHour ? this.timeslot.endHour : tempOptimizeParams.endHour;
        tempOptimizeParams.startDateTime = this.startDateTime; // 当使用第三方轨迹查询接口时，暂时可传入 yyyy-mm-dd hh:mm:ss 支持跨天查询
        tempOptimizeParams.endDateTime = this.endDateTime;
        if (this.optex?.defaultTraceSelectTime) tempOptimizeParams.defaultTraceSelectTime = this.optex?.defaultTraceSelectTime;
        const hidePanel = this.opt?.panelStyle === "normal" ? false : true;
        let customPic = symbolPic;
        if (this.symbolPic) customPic = this.symbolPic;
        if (customPic?.indexOf("files") > -1) {
            customPic = getPicUrl(customPic);
        }
        this.emap.showObjectTrace(
            objectID,
            symbolType || this.symbolType || 1,
            this.datetime,
            { ...queryCondition, ...this.queryCondition },
            hidePanel,
            customPic || this.opt?.symbolPic,
            {
                ...tempOptimizeParams,
                ...this.opt,
                ...this.optimizeParams
            },
            infoCallback,
            updatePositionCallback,
            closePanelCallback
        );
        this.init = true;
        this.isShow = true;
    }

    clear() {
        this.emap.clearGraphic("", "trace");
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.symbolPic = null;
        this.queryCondition = {};
        this.optimizeParams = {};
    }

    clearTrace() {
        this.clear();
        this.playerShow = false;
    }

    paramInteraction: any = {};

    layerRequest() {
        this.datetime = this.paramInteraction.date && dayjs(this.paramInteraction.date);
        this.timeslot.startHour = this.paramInteraction.startHour ? this.paramInteraction.startHour : undefined;
        this.timeslot.endHour = this.paramInteraction.endHour ? this.paramInteraction.endHour : undefined;
        this.startDateTime = this.paramInteraction?.startDateTime;
        this.endDateTime = this.paramInteraction?.endDateTime;
        if (this.isShow) {
            this.getData(this.data, { ...this.paramInteraction });
        }
    }

    layerShow() {
        this.isShow = true;
        this.objectID = this.paramInteraction?.id;
        this.symbolType = this.paramInteraction?.type;
        if (this.paramInteraction.date) {
            this.datetime = dayjs(this.paramInteraction.date);
        } else {
            this.datetime = "";
        }
        this.timeslot.startHour = this.paramInteraction.startHour ? this.paramInteraction.startHour : undefined;
        this.timeslot.endHour = this.paramInteraction.endHour ? this.paramInteraction.endHour : undefined;
        this.startDateTime = this.paramInteraction?.startDateTime;
        this.endDateTime = this.paramInteraction?.endDateTime;
        this.symbolPic = this.paramInteraction?.symbolPic;
        this.queryCondition = this.paramInteraction?.queryCondition;
        this.optimizeParams = this.paramInteraction?.optimizeParams;
        this.getData(this.data, { ...this.paramInteraction });
    }

    layerHide() {
        this.isShow = false;
        this.clearTrace();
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
                    this.objectID = this.paramInteraction?.id;
                    this.symbolType = this.paramInteraction?.type;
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

Trace2d.staticData = {};
Trace2d.staticConfig = {};
Trace2d.staticInteraction = {};
Trace2d.getConfigs = getConfigs;

export default Trace2d;
