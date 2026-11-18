import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { cloneDeep, isEmpty, forEach, merge, isBoolean, mergeWith, filter } from "lodash-es";
import { compareLowerCase, getDynamicData, getInteraction, getmappingPara, getStaticData, getstringifyPara } from "@/common/utils/function";
import data from "./config/data.json";
import settings from "./config/setting.json";
import interaction from "./config/interaction.json";
import { getConfigs, migrateConfig } from "./utils/get-config";
import { dealTraceData } from "./utils/deal-data";
import { UnityTrackPlayer } from "./track-player";
import dayjs from "dayjs";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { UnityTrackPlayer }
};

@WithRender
@Component(componentOpts)
class TraceUnity extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    playerShow = false;
    chartData: Array<any> = []; //处理后的轨迹chart上图数据
    batch = 4; //分批次请求
    loading: boolean = false;
    day: any = dayjs();
    nodata: boolean = false;

    get opt() {
        return this.config && getConfigs(this.config);
    }

    get control() {
        return this.config && getConfigs(this.config)?.control;
    }

    get useEnginePanel() {
        return this.config && getConfigs(this.config)?.advOpt?.useEnginePanel;
    }

    get controlInfo() {
        if (this.config) {
            let config = getConfigs(this.config);
            return {
                multiplier: config.packetOpt.multiplier,
                shouldAnimate: config.packetOpt.shouldAnimate
            };
        } else {
            return null;
        }
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    get viewOpt() {
        return this.config && getConfigs(this.config)?.viewOpt;
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get isNewDataType() {
        if (this.cardData.length !== 1) {
            return false;
        }
        const ele = this.cardData[0] as any;
        if (!Array.isArray(ele.tracePoints) || !Array.isArray(ele.keyPoints)) {
            return false;
        }
        return true;
    }

    getCompatibleTraceData() {
        if (!this.isNewDataType) {
            if (this.cardData.length === 1 && Array.isArray(this.cardData[0])) {
                return this.cardData[0];
            }
            return this.cardData;
        }
        const { originData, tracePoints } = this.cardData[0] as any;
        return Array.isArray(originData) ? originData : tracePoints;
    }

    getTraceOperationData() {
        if (this.isNewDataType && this.useEnginePanel) {
            return this.cardData;
        }
        return this.getCompatibleTraceData();
    }

    getTraceDay(traceData: any[]) {
        const time = traceData?.[0]?.[this.opt.posOpt.timeKey];
        return time ? String(time).split(" ")[0] : dayjs().format("YYYY-MM-DD");
    }

    //Moment类型
    filterStaticData(startTime: any, endTime: any) {
        if (!this.useEnginePanel && startTime && endTime) {
            const staticDataForNewType: any[] = getStaticData(this.data);
            const staticItem: any = staticDataForNewType?.[0] || {};
            if (staticDataForNewType.length === 1 && (Array.isArray(staticItem.originData) || Array.isArray(staticItem.tracePoints))) {
                const traceData: any[] = Array.isArray(staticItem.originData) ? staticItem.originData : staticItem.tracePoints;
                const filteredTraceData = traceData.filter((d: any) => {
                    let dMoment = dayjs(d[this.opt.posOpt.timeKey]);
                    return (dMoment.isAfter(startTime) || dMoment.isSame(startTime)) && (dMoment.isBefore(endTime) || dMoment.isSame(endTime));
                });
                this.cardData = [
                    {
                        ...staticItem,
                        originData: filteredTraceData
                    }
                ] as any;
                return;
            }
        }
        if (this.useEnginePanel) {
            // 如果使用内置面板，则不需要进行数据过滤等操作，直接将数据传递即可
            this.cardData = getStaticData(this.data);
            return;
        }
        if (!startTime || !endTime) return;
        let staticData = getStaticData(this.data); //静态数据从填入的数据中筛选
        this.cardData = staticData.filter((d: any) => {
            let dMoment = dayjs(d[this.opt.posOpt.timeKey]);
            return (dMoment.isAfter(startTime) || dMoment.isSame(startTime)) && (dMoment.isBefore(endTime) || dMoment.isSame(endTime));
        });
        // this.cardData = staticData;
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
                    const day = self.getTraceDay(self.getCompatibleTraceData());
                    if (this.useEnginePanel && this.isNewDataType) {
                        const { tracePoints } = self.cardData[0];
                        self.chartData = dealTraceData(day, tracePoints, self.opt.posOpt.timeKey);
                    } else {
                        // 兼容新的默认静态data
                        let traceData = self.getCompatibleTraceData();
                        self.chartData = dealTraceData(day, traceData, self.opt.posOpt.timeKey);
                    }
                    self.day = dayjs(day);
                }
                self.loading = false;
            }
        });
    }

    getStaticData(day: any) {
        const { startTimestamp, endTimestamp } = this.paramInteraction;
        this.filterStaticData(startTimestamp, endTimestamp);
        if (this.useEnginePanel && this.isNewDataType) {
            const { tracePoints } = this.cardData[0];
            this.chartData = dealTraceData(day, tracePoints, this.opt.posOpt.timeKey);
        } else {
            // 兼容新的默认静态data
            let traceData = this.getCompatibleTraceData();
            this.chartData = dealTraceData(day, traceData, this.opt.posOpt.timeKey);
        }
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
        if (!this.useEnginePanel) {
            this.playerShow = true;
        }
        this.loading = true;
        //初始化筛选条件，默认为当天
        if (!this.useEnginePanel && !this.paramInteraction?.startTimestamp && !this.paramInteraction?.endTimestamp) {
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
            this.emap.traceOperation(null, {
                id: this.layerName,
                clear: true
            });
            this.nodata = true;
        }
    }

    showTrace() {
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
        let opt = cloneDeep(this.opt);
        const traceData = this.cardData?.[0] as { keyPoints?: unknown } | undefined;
        const keyPoints = traceData?.keyPoints;
        opt.advOpt.waypointData = Array.isArray(keyPoints) ? cloneDeep(keyPoints) : [];
        opt.packetOpt.id = this.layerName;
        opt.commonOpt.mouseClickEnabled = true;
        opt.commonOpt.clickCallback = this.clickCbFn;
        this.nodata = false;
        this.emap.traceOperation(cloneDeep(this.getTraceOperationData()), opt);
        this.init = true;
        if (opt.viewSettingOptions?.viewSettingEnable) {
            const { x, y, level, heading, pitch } = opt.viewSettingOptions;
            this.emap?.centerAndZoom(x, y, level, heading, pitch, { auto: true });
        }
    }

    clear() {
        this.emap.clearLayer(this.layerName);
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    }

    getPopupList(pdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "popup" && it.event === "click", it, pdata));
    }

    getInfoWindowList(infoWindowList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "infoWindow" && it.event === "click", it, infoWindowList));
    }

    getComponentList(componentList: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "component" && it.event === "click", it, componentList));
    }

    getLayerActionList(cdata: any) {
        return filter(this.interactionValues, it => getInteraction(it.interactionEnable && it.action === "layer" && it.event === "click", it, cdata));
    }

    clickCbFn(featureInfo: any) {
        const popupList = this.getPopupList(featureInfo);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(featureInfo, item), getstringifyPara(featureInfo, item)));
        const infoWindowList = this.getInfoWindowList(featureInfo);
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item), this.infoWindowData));
        const componentList = this.getComponentList(featureInfo);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
        const layerList = this.getLayerActionList(featureInfo);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(featureInfo, item)));
    }

    clearTrace() {
        this.clear();
        this.playerShow = false;
    }

    // //菜单控制图层显隐逻辑
    // showActiveLayer() {
    //     if (this.init) {
    //         //图层已经加载
    //         if (this.needReload()) {
    //             this.getData(this.data, this.paramInteraction);
    //         } else {
    //             this.emap.showLayer(this.layerName);
    //         }
    //         this.playerShow = true;
    //     } else {
    //         this.getData(this.data);
    //     }
    // }

    // hideActiveLayer() {
    //     this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    //     if (this.needReload()) {
    //         this.emap.traceOperation(null, {
    //             id: this.layerName,
    //             clear: true
    //         });
    //     } else {
    //         this.emap.hideLayer(this.layerName);
    //     }
    //     this.playerShow = false;
    // }

    paramInteraction: any = {};

    layerReset() {
        this.paramInteraction = {};
        this.isShow ? this.layerShow() : this.layerHide();
    }
    layerShow() {
        this.isShow = true;
        this.emap.showLayer(this.layerName);
        this.getData(this.data);
    }
    layerHide() {
        this.isShow = false;
        this.playerShow = false;
        this.init = false;
        this.nodata = true;
        this.paramInteraction = {};
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.emap.showLayer(this.layerName);
        this.getData(this.data, this.paramInteraction);
    }

    layerControl(active: boolean) {
        this.isShow = active;
        // 轨迹图层相对特殊，为了解决重新显隐时的时间问题。图层全部全部重新加载
        active ? this.layerShow() : this.layerHide();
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
                        // 兼容旧版图层交互
                        if (!(<any>this)[item.layerDownstreamAction]) this.layerControl(!this.isShow);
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
    static migrateConfig: typeof migrateConfig;
}

TraceUnity.staticData = data;
TraceUnity.staticConfig = settings;
TraceUnity.staticInteraction = interaction;
TraceUnity.getConfigs = getConfigs;
TraceUnity.migrateConfig = migrateConfig;

export default TraceUnity;
