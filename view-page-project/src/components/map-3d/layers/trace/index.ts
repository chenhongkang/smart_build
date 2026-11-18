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
class Trace extends Mixins(MapLayerBase) {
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
    traceLayerName: string = "traceLayer";
    firstViewEnabled: boolean = false;
    gisServerURL: string = "";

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

    get traceDigLayerName(): string {
        return `wukong-tracedig-${this.id}`;
    }

    get tooltipLayerName(): string {
        return `wukong-tooltip-${this.id}`;
    }

    get mouseOverEventName() {
        return `showMultiObjectCurrentPositionMouseover${this.traceDigLayerName}`;
    }

    get isDynamic() {
        return this.config && getConfigs(this.config)?.isDynamic;
    }

    //Moment类型
    filterStaticData(startTime: any, endTime: any) {
        if (!startTime || !endTime) return;
        let staticData = getStaticData(this.data); //静态数据从填入的数据中筛选
        this.cardData = staticData.filter((d: any) => {
            let dMoment = dayjs(d[this.opt.posOpt.timeKey]);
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
                    const day = (self.cardData[0] as any)[self.opt.posOpt.timeKey].split(" ")[0];
                    self.chartData = dealTraceData(day, self.cardData, self.opt.posOpt.timeKey);
                    self.day = dayjs(day);
                }
                self.loading = false;
            }
        });
    }

    getStaticData(day: any) {
        const { startTimestamp, endTimestamp } = this.paramInteraction;
        this.filterStaticData(startTimestamp, endTimestamp);
        this.chartData = dealTraceData(day, this.cardData, this.opt.posOpt.timeKey);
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
            this.emap.traceOperation(null, {
                id: this.layerName,
                clear: true
            });
            this.nodata = true;
        }
        if (this.opt.traceDigEnable) {
            this.drawTraceDigPoint();
        }
    }

    showTrace() {
        if (!this.isDynamic) {
            this.emap.traceOperation(null, {
                id: this.layerName,
                clear: true
            });
        }
        let opt: any = cloneDeep(this.opt);
        this.firstViewEnabled = opt.firstViewOpt.firstViewEnabled;
        if (!this.controlInfo?.shouldAnimate) {
            opt.firstViewOpt.firstViewEnabled = false;
        }
        opt.packetOpt.id = this.layerName;
        opt.commonOpt.tickCallback = this.tickCallback;
        this.nodata = false;
        this.emap.traceOperation(cloneDeep(this.cardData), opt);
        this.$bus.$emit("tracePlay" + this.id);
        this.init = true;
    }
    tickCallback(e: any) {
        this.traceTime = e;
    }
    clear() {
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        // 清除轨迹挖掘点和轨迹挖掘信息框
        this.emap.clearLayer(this.traceDigLayerName);
        this.emap.clearLayer(this.tooltipLayerName);
        this.emap.removeEventBind(this.mouseOverEventName);
    }

    clearTrace() {
        this.clear();
        this.playerShow = false;
        this.isShow = false;
    }

    //菜单控制图层显隐逻辑
    // showActiveLayer() {
    //     if (this.init) {
    //         //图层已经加载
    //         this.playerShow = true;
    //         if (this.needReload()) {
    //             this.getData(this.data, this.paramInteraction);
    //         } else {
    //             this.emap.showLayer(this.traceLayerName);
    //         }
    //     } else {
    //         this.getData(this.data);
    //     }
    // }

    // hideActiveLayer() {
    //     //动态接口清除图层并清除定时器，静态数据则隐藏图层
    //     if (compareLowerCase(this.data?.type, "DynamicData")) {
    //         this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
    //         this.emap.traceOperation(null, {
    //             id: this.layerName,
    //             clear: true
    //         });
    //         this.emap.clearLayer(this.traceLayerName);
    //     } else {
    //         this.emap.hideLayer(this.traceLayerName);
    //     }
    //     this.playerShow = false;
    //     this.paramInteraction = {};
    // }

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
        this.emap.showLayer(this.traceLayerName);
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
        this.emap.clearLayer(this.traceLayerName);
        // 清除轨迹挖掘点和轨迹挖掘信息框
        this.emap.clearLayer(this.traceDigLayerName);
        this.emap.clearLayer(this.tooltipLayerName);
        this.emap.removeEventBind(this.mouseOverEventName);
    }
    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }
    //图层请求数据
    layerRequest() {
        this.isShow = true;
        this.emap.showLayer(this.traceLayerName);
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
        this.emap.getMapConfig("serverURL", (key: string, data: any) => {
            this.gisServerURL = data;
        });
    }

    beforeDestroy() {
        this.clear();
    }

    // 请求轨迹挖掘点数据
    async getTraceDigPoint() {
        // 添加服务检查
        if (!this.service?.get) {
            console.error("GIS服务不可用");
            return [];
        }
        const idKey = this.opt?.traceDigStyle?.idKey || "id";
        const patrolID = this.paramInteraction[idKey];
        if (!patrolID || !this.gisServerURL) return [];
        try {
            const requestURL = `${this.gisServerURL}/home/gis/patrol/getpatroltracedig.htm`;
            const params = {
                patrolID: patrolID,
                startTime: this.paramInteraction?.startTimestamp,
                endTime: this.paramInteraction?.endTimestamp,
                montionlessSpan: "20,360,0",
                lostSignalSpan: 500,
                address: true,
                queryrec: true,
                histrec: false,
                requestType: this.opt?.traceDigStyle?.requestType || 1
            };
            let res: any = await this.service.get(requestURL, { params });
            return res || [];
        } catch (error) {
            console.error("获取轨迹挖掘点数据失败:", error);
            return [];
        }
    }

    dealTraceDigPointOptions() {
        if (!this.opt?.traceDigStyle) return;
        let common = {
            mouseOverEnabled: true
        };
        let textStyle = cloneDeep(this.opt.traceDigStyle);
        for (const key in textStyle) {
            if (key.indexOf("Color") > -1) textStyle[key] = getRgbaPointOne(textStyle[key], 1);
            if (key == "customScheme") {
                let customScheme = textStyle[key];
                let newScheme: any = [];
                customScheme.forEach((item: any) => {
                    if (item.imageUrl) {
                        item.imageUrl = getPicUrl(item.imageUrl);
                        newScheme.push(cloneDeep(item));
                    }
                });
                textStyle[key] = newScheme;
            }
        }
        return {
            common,
            textStyle
        };
    }
    // 绘制轨迹挖掘点
    async drawTraceDigPoint() {
        const traceDigPoint = await this.getTraceDigPoint();
        this.emap.clearLayer(this.traceDigLayerName);
        if (!traceDigPoint?.length) return;
        this.emap.drawPoints(this.traceDigLayerName, traceDigPoint, this.dealTraceDigPointOptions());
        this.emap.removeEventBind(this.mouseOverEventName);
        this.emap.bindEvent(this.mouseOverEventName, (info: any) => {
            const tooltip = document.createElement("div");
            tooltip.style.width = "auto";
            tooltip.style.height = "auto";
            tooltip.style.background = "rgba(255,255,255,1.0)";
            tooltip.style.borderRadius = "8px";

            const eleTemp = document.createElement("div");
            eleTemp.style.cssText = "position:fixed;z-index:-999;visibility:hidden;";
            eleTemp.appendChild(tooltip);
            document.body.appendChild(eleTemp);
            const createHtmlCb = function(evt: any) {
                if (!evt?.[0]?.[0]) return;
                const iframe = <HTMLObjectElement>document.getElementsByClassName("globemap-iframe")[0];
                const iframeDoc: any = iframe?.contentDocument;
                const container = <HTMLObjectElement>iframeDoc.getElementById(evt[0][0]);
                if (!container) return;
                container.style.pointerEvents = "auto";
                container.innerHTML = "";
                container.appendChild(tooltip);
                eleTemp.remove();
            };
            let text = "";
            const jsonInfo = info.args[0];
            if (jsonInfo.eventType === "mouseover") {
                if (jsonInfo.detail != "轨迹起始点" && jsonInfo.detail != "轨迹终止点") {
                    try {
                        const startDate = new Date(jsonInfo.start);
                        const endDate = new Date(jsonInfo.end);
                        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
                            text = "时间数据无效";
                        } else {
                            const delay = new Date(jsonInfo.end).getTime() - new Date(jsonInfo.start).getTime();
                            text = `从${jsonInfo.start}\n开始，在此${jsonInfo.detail}${Number(delay / 1000 / 60).toFixed(1)}分钟`;
                        }
                    } catch (e) {
                        text = "时间解析错误";
                    }
                } else {
                    text = jsonInfo.start;
                }
                const textInfo = document.createElement("div");
                textInfo.style.width = "100%";
                textInfo.style.padding = "5px";
                textInfo.style.color = "rgba(0,0,0,1.0)";
                textInfo.style.fontSize = "12px";
                textInfo.innerText = text;
                const arrow = document.createElement("div");
                arrow.style.width = "0px";
                arrow.style.height = "0px";
                arrow.style.padding = "0px";
                arrow.style.top = "100%";
                arrow.style.left = "50%";
                arrow.style.borderWidth = "4px";
                arrow.style.borderStyle = "solid";
                arrow.style.borderColor = "rgba(255, 255, 255, 1.0) transparent transparent rgba(255, 255, 255, 1.0)";
                arrow.style.overflow = "hidden";
                arrow.style.position = "absolute";
                tooltip.innerHTML = "";
                tooltip.appendChild(textInfo);
                tooltip.appendChild(arrow);
                const panelInfo = [
                    {
                        x: Number(jsonInfo.x),
                        y: Number(jsonInfo.y),
                        height: 0,
                        id: jsonInfo.id,
                        offsetLeft: -tooltip.clientWidth / 2,
                        offsetTop: -tooltip.clientHeight - 20
                    }
                ];
                this.emap.createInnerHtml(panelInfo, false, true, this.tooltipLayerName, createHtmlCb);
            } else {
                this.emap.clearLayer(this.tooltipLayerName);
            }
        });
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

Trace.staticData = data;
Trace.staticConfig = settings;
//Trace.staticInteraction = interaction;
Trace.getConfigs = getConfigs;

export default Trace;
