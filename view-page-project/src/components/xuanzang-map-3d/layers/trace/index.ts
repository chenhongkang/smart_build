import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, isEmpty, forEach, merge, isBoolean, mergeWith } from "lodash-es";
import { compareLowerCase, getDynamicData, getPicUrl, getRgbaPointOne, getStaticData } from "@/common/utils/function";
import data from "./config/data.json";
import settings from "./config/setting.json";
import interaction from "./config/interaction.json";
import { getConfigs } from "./utils/get-config";
import { dealTraceData } from "./utils/deal-data";
import { TrackPlayer } from "./track-player";
import dayjs from "dayjs";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { TrackPlayer }
};

@WithRender
@Component(componentOpts)
class TraceXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop() emap!: any;

    playerShow = false;
    chartData: Array<any> = []; //处理后的轨迹chart上图数据
    batch = 4; //分批次请求
    loading: boolean = false;
    day: any = dayjs();
    nodata: boolean = false;
    traceTime: any = {}; //当前轨迹时间，例：{isStop: false，time: "2022-08-23T15:05:28.9095000023553439Z"}
    //traceLayerName: string = "traceLayer";
    firstViewEnabled: boolean = false;
    gisServerURL: string = "";
    traceHandle: any = {};

    get opt() {
        return this.config && getConfigs(this.config);
    }

    get control() {
        return this.config && getConfigs(this.config)?.control;
    }

    get controlInfo() {
        if (this.config) {
            let config = getConfigs(this.config);
            return {
                speed: config.options?.advSettings.speed,
                isStop: config.options?.advSettings.isStop
            };
        } else {
            return null;
        }
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get tooltipLayerName(): string {
        return `wukong-tooltip-${this.id}`;
    }

    //Moment类型
    filterStaticData(startTime: any, endTime: any) {
        if (!startTime || !endTime) return;
        let staticData = getStaticData(this.data); //静态数据从填入的数据中筛选
        this.cardData = staticData.filter((d: any) => {
            let dMoment = dayjs(d[this.opt.options?.dataSettings.timeKey]);
            return (dMoment.isAfter(startTime) || dMoment.isSame(startTime)) && (dMoment.isBefore(endTime) || dMoment.isSame(endTime));
        });
    }

    async getCardData(cdata: any, para?: any) {
        const self = this;
        getDynamicData({
            that: this,
            data: cloneDeep(cdata),
            para: cloneDeep(para),
            cb: (resData: any, responseData: any) => {
                self.cardData = resData;
                self.responseData = responseData;

                if (self.cardData.length > 0) {
                    const day = (self.cardData[0] as any)[this.opt.options?.dataSettings.timeKey].split(" ")[0];
                    self.chartData = dealTraceData(day, self.cardData, this.opt.options?.dataSettings.timeKey);
                    self.day = dayjs(day);
                }
                self.loading = false;
            }
        });
    }

    getStaticData(day: any) {
        const { startTimestamp, endTimestamp } = this.paramInteraction;
        this.filterStaticData(startTimestamp, endTimestamp);
        this.chartData = dealTraceData(day, this.cardData, this.opt.options?.dataSettings.timeKey);
        this.loading = false;
    }

    dateChange(day: any) {
        this.loading = true;
        this.day = day;
        let dayStr = day.format("YYYY-MM-DD");
        let matStr = "YYYY-MM-DD HH:mm:ss";
        this.paramInteraction = merge({}, this.paramInteraction, {
            startTimestamp: dayjs(`${dayStr} 00:00:00`, matStr).format(matStr),
            endTimestamp: dayjs(`${dayStr} 23:59:59`, matStr).format(matStr)
        });
        if (compareLowerCase(this.data?.type, "StaticData")) {
            day = day.format("YYYY-MM-DD");
            this.getStaticData(day);
        }
        if (compareLowerCase(this.data?.type, "DynamicData")) {
            this.getCardData(this.data, this.paramInteraction);
        }
    }

    trackRepaint(timeslot: any) {
        const day = this.day.format("YYYY-MM-DD");
        let startTime = timeslot[0];
        let startHour = parseInt(startTime);
        let startMinute = (startTime - startHour) * 60;
        startTime = dayjs(`${day} ${startHour}:${startMinute}:00`, "YYYY-MM-DD HH:mm:ss");
        let endTime = timeslot[1];
        let endHour = parseInt(endTime);
        let endMinute = (endTime - endHour) * 60;
        endTime = dayjs(`${day} ${endHour}:${endMinute}:00`, "YYYY-MM-DD HH:mm:ss");
        const self = this;
        this.paramInteraction = merge({}, this.paramInteraction, {
            startTimestamp: startTime.format("YYYY-MM-DD HH:mm:ss"),
            endTimestamp: endTime.format("YYYY-MM-DD HH:mm:ss")
        });
        if (compareLowerCase(this.data?.type, "StaticData")) {
            setTimeout(() => {
                self.filterStaticData(startTime, endTime);
            }, 0);
        }
        if (compareLowerCase(this.data?.type, "DynamicData")) {
            this.getCardData(this.data, this.paramInteraction);
        }
    }

    getData(nv: any, para?: any) {
        let self = this;
        this.playerShow = true;
        this.loading = true;
        //初始化筛选条件，默认为当天
        if (!this.paramInteraction?.startTimestamp && !this.paramInteraction?.endTimestamp) {
            let dayStr = dayjs().format("YYYY-MM-DD");
            let matStr = "YYYY-MM-DD HH:mm:ss";
            this.paramInteraction.startTimestamp = dayjs(`${dayStr} 00:00:00`, matStr).format(matStr);
            this.paramInteraction.endTimestamp = dayjs(`${dayStr} 23:59:59`, matStr).format(matStr);
        }
        if (compareLowerCase(nv?.type, "StaticData")) {
            setTimeout(() => {
                self.getStaticData(dayjs().format("YYYY-MM-DD")); //初始化筛选当天
            }, 0);
        }
        if (compareLowerCase(nv?.type, "DynamicData")) {
            if (!para) para = cloneDeep(this.paramInteraction);
            this.getCardData(nv, para);
        }
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (this.init && !this.isShow && this.isViewMode) {
            return;
        }
        if (!isEmpty(nv)) {
            this.showTrace();
        } else {
            this.traceHandle.destroy();
            this.nodata = true;
        }
    }

    async showTrace() {
        this.traceHandle?.destroy?.();
        let options: any = cloneDeep(this.opt.options);
        this.firstViewEnabled = options.advSettings.viewType === "firstPersonView";
        options.layerName = this.layerName;
        options.dataSettings.data = cloneDeep(this.cardData);
        this.nodata = false;
        this.traceHandle = await this.emap.trace(options);
        if (this.opt.zoom) this.traceHandle.zoom();
        this.traceHandle.bindEvent("ON_TICK", this.tickCallback);
        this.$bus.$emit("tracePlay" + this.id);
        this.init = true;
    }
    tickCallback(e: any) {
        this.traceTime = e;
    }
    clear() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        // 清除轨迹挖掘点和轨迹挖掘信息框
        this.traceHandle.destroy();
    }

    clearTrace() {
        this.clear();
        this.playerShow = false;
        this.isShow = false;
    }

    paramInteraction: any = {};

    layerControl(active: boolean) {
        this.isShow = active;
        // 轨迹图层相对特殊，为了解决重新显隐时的时间问题。图层全部全部重新加载
        active ? this.layerShow() : this.layerHide();
    }
    layerReset() {
        this.paramInteraction = {};
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.getData(this.data);
    }
    layerHide() {
        this.isShow = false;
        this.playerShow = false;
        this.init = false;
        this.nodata = true;
        this.paramInteraction = {};
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        // this.emap.hideLayer([this.traceLayerName]);
        this.clearTrace();
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    onEventBus() {
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (isBoolean(active)) this.layerControl(active);
                    else {
                        //上游组件交互的非object参数,接口就合并参数重新请求，静态数据就展示即可
                        this.paramInteraction = merge({}, this.paramInteraction, active);
                        this.layerShow();
                    }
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
                    if (other && item.layerDownstreamAction !== "layerFocus") {
                        (<any>this)?.[other.layerOnType]?.();
                    } else {
                        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info, item);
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
        this.clear();
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

TraceXZ3d.staticData = data;
TraceXZ3d.staticConfig = settings;
TraceXZ3d.getConfigs = getConfigs;

export default TraceXZ3d;
