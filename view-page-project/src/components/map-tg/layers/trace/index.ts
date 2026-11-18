import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { isEmpty, cloneDeep, filter, isArray, forEach, merge, debounce, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
// 控件
import { TrackPlayer } from "./track-player";
import { dealTraceData } from "./utils/deal-data";
import dayjs from "dayjs";

import settings from "./config/settings.json";
import data from "./config/data.json";
import interaction from "./config/interaction.json";
import { getInteraction, getmappingPara, getPicUrl, compareLowerCase, getDynamicData, getStaticData, getstringifyPara } from "@/common/utils/function";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

interface LayerState {
    id: string;
    state: boolean;
    type: "LAYER" | "SUBLAYER";
}

interface TrailLayerOpt {
    id: string;
    name: string;
    coordType: number;
    coordTypeZ: number;
    trackStyle: string;
    trackDuration: number;
    trackWidth: number;
    duration: number;
    iconRotate: string;
    objLife: number;
    visible: boolean;
    legends: [
        {
            name: string;
            iconName: string;
            iconScale: number;
            labelScale: number;
            trackColor: string;
        }
    ];
    data: Array<any>;
}

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
    components: { TrackPlayer }
};

@WithRender
@Component(componentOpts)
class TraceTG extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    foucusInteration: boolean = false; // 标识符，用来判断当前是否为聚焦状态
    dataInfo: any[] = [];
    // 控件
    speed = 0;
    playerShow = false;
    chartData: Array<any> = []; //处理后的轨迹chart上图数据
    batch = 4; //分批次请求
    loading: boolean = false;
    day: any = dayjs();
    nodata: boolean = false;
    traceTime: any = { time: null }; //当前轨迹时间，例：{isStop: false，time: "2023-12-18T15:05:28.9095000023553439Z"}
    traceLayerName: string = "traceLayer";
    updateTraceTimer: any = null;
    pathPoints: Array<any> = [];
    pathLoaded: boolean = false;

    get common() {
        return this.config && getConfigs(this.config)?.common;
    }

    get jsonData() {
        return this.config && getConfigs(this.config).jsonData;
    }

    get pathData() {
        return this.config && getConfigs(this.config).pathData;
    }

    get pathPointData() {
        return this.config && getConfigs(this.config).pathPointData;
    }

    get display() {
        return this.config && getConfigs(this.config).display;
    }
    // 控件
    get control() {
        return this.config && getConfigs(this.config)?.control;
    }
    get isDynamic() {
        return this.config && getConfigs(this.config)?.isDynamic;
    }
    get controlInfo() {
        if (this.config) {
            let config = getConfigs(this.config);
            return {
                multiplier: config.display.multiplier,
                shouldAnimate: config.shouldAnimate
            };
        } else {
            return null;
        }
    }

    get style() {
        return this.config && getConfigs(this.config).style;
    }

    get layerName(): string {
        return `wukong-${this.id}`;
    }

    get pathLayerName(): string {
        return `wukong-path-${this.id}`;
    }

    get pathStartPointName(): string {
        return `wukong-pathstart-${this.id}`;
    }

    get pathEndPointName(): string {
        return `wukong-pathend-${this.id}`;
    }

    // 控件
    //Moment类型
    filterStaticData(startTime: any, endTime: any) {
        if (!startTime || !endTime) return;
        let staticData = getStaticData(this.data); //静态数据从填入的数据中筛选
        this.cardData = staticData.filter((d: any) => {
            let dMoment = dayjs(d[this.common.timeField]);
            return (dMoment.isAfter(startTime) || dMoment.isSame(startTime)) && (dMoment.isBefore(endTime) || dMoment.isSame(endTime));
        });
    }
    getStaticData(day: any) {
        const { startTimestamp, endTimestamp } = this.paramInteraction;
        this.filterStaticData(startTimestamp, endTimestamp);
        this.chartData = dealTraceData(day, this.cardData, this.common.timeField);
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
                    const day = (self.cardData[0] as any)[self.common.timeField].split(" ")[0];
                    self.chartData = dealTraceData(day, self.cardData, self.common.timeField);
                    self.day = dayjs(day);
                }
                self.loading = false;
            }
        });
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
    changeSpeed(nv: number) {
        this.speed = nv;
    }
    clearTrace() {
        this.clear();
    }

    getData(nv: any, para?: any) {
        // this.commonGetData(nv, para);
        // 控件
        this.playerShow = true;
        this.loading = true;
        // this.stateChange(this.id, true, "LAYER");
        // 控件 初始化筛选条件，默认为当天
        let self = this;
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

    @Watch("isShow")
    showChange() {
        if (this.isSubLayer) {
            return;
        }
        const layerInfo: LayerState = {
            id: this.id,
            state: this.isShow,
            type: "LAYER"
        };
        // this.layerStateChange(layerInfo);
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
            this.addTrail();
        } else {
            this.clearLayer();
            this.nodata = true;
        }
    }

    dealData(opts: any) {
        let curData: Array<any> = cloneDeep(this.cardData);
        const { xField, yField, zField, timeField } = this.common;
        const { rotateMatchField, enableText, matchField } = this.style;
        const { legends } = opts;
        const validData = curData.filter(
            val => Object.prototype.hasOwnProperty.call(val, xField) && Object.prototype.hasOwnProperty.call(val, yField) && Object.prototype.hasOwnProperty.call(val, timeField)
        );
        let filterData: any[] = [];
        validData.sort((a: any, b: any) => Date.parse(a[timeField]) - Date.parse(b[timeField]));
        validData.forEach(item => {
            const coord = [item[xField], item[yField]];
            const coordZ = item[zField] ? item[zField] : 0;
            const formatItem = {
                id: item.name,
                coord,
                coordZ,
                label: enableText ? item[matchField] : "",
                yaw: item[rotateMatchField],
                type: legends[0].name
            };
            const pathItem = {
                coord,
                coordZ: this.pathData?.height || coordZ
            };
            this.pathPoints.push(pathItem);
            const existItem = filterData.find(obj => obj.timestamp === item.timestamp);
            if (existItem) {
                existItem.items.push(formatItem);
            } else {
                filterData.push({
                    timestamp: item.timestamp,
                    items: [formatItem]
                });
            }
        });
        return filterData;
    }

    dealOptions() {
        const jsonData = (this.jsonData ?? {}) as TrailLayerOpt;
        jsonData.id = this.layerName;
        return jsonData;
    }

    get interactionValues() {
        return this.interaction?.value || [];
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

    setOverlayVisibility(visible: boolean): void {
        this.isShow = visible;
        let jsonData = {
            id: this.layerName,
            overlayType: "trailLayer",
            visible
        };
        this.emap.uniCall("setOverlayVisibility", jsonData, (result: any) => {
            console.log(result);
        });
    }

    clearLayer(): Promise<void> {
        this.clearTraceTimer();
        this.dataInfo = [];
        // this.pointDataInfo = [];
        return new Promise(resolve => {
            let jsonData = {
                id: this.layerName,
                overlayType: "trailLayer"
            };
            this.emap.uniCall("removeOverlay", jsonData, (result: any) => {
                resolve();
                console.log(result, "清除轨迹图");
            });
            this.clearPath();
        });
    }

    clearPath() {
        let pathData = {
            id: this.pathLayerName,
            overlayType: "path"
        };

        this.emap.uniCall("removeOverlay", pathData, (result: any) => {
            console.log(result, "清除路径");
        });

        let pathStartData = {
            id: this.pathStartPointName,
            overlayType: "landmark"
        };

        this.emap.uniCall("removeOverlay", pathStartData, (result: any) => {
            console.log(result, "清除路径起点");
        });

        let pathEndData = {
            id: this.pathEndPointName,
            overlayType: "landmark"
        };

        this.emap.uniCall("removeOverlay", pathEndData, (result: any) => {
            console.log(result, "清除路径终点");
        });
        this.pathLoaded = false;
    }

    mounted() {}

    async addTrail(): Promise<void> {
        if (!this.isDynamic) {
            await this.clearLayer();
        }
        const opts = this.dealOptions();
        const dataInfo = this.dealData(opts);
        if (!this.pathLoaded) {
            this.addPath();
            this.pathLoaded = true;
        }
        // if (dataInfo.length < 1) return;
        opts.data = dataInfo[0].items;
        this.dataInfo = dataInfo;
        // 添加轨迹图
        this.nodata = false;
        this.traceTime.time = dataInfo[0].timestamp;
        await this.emap.uniCall("addTrailLayer", opts, (result: any) => {
            console.log(result, "添加轨迹图");
            this.init = true;
        });
        // 镜头切换
        this.common?.zoom && this.zoomToLayer(dataInfo, opts);
        // 动画
        this.controlInfo?.shouldAnimate && this.updateTrail(opts, dataInfo);
    }

    async addPath() {
        this.clearPath();
        this.addPathPoint();
        const pathOptions = this.pathData;
        let pathData = {};
        if (this.pathPoints.length > 0) pathData = { id: this.pathLayerName, points: this.pathPoints, ...pathOptions };
        await this.emap.uniCall("addPath", pathData, (result: any) => {
            console.log(result, "添加路径");
        });
    }

    async addPathPoint() {
        const startPoint = this.pathPointData;
        let startPointData = {};
        let endPointData = {};
        if (this.pathPoints.length > 1) {
            const startCoord = this.pathPoints[0].coord || [];
            const endCoord = this.pathPoints[this.pathPoints.length - 1].coord || [];
            startPointData = { id: this.pathStartPointName, iconName: startPoint?.startIconName, coord: startCoord, ...startPoint };
            endPointData = { id: this.pathEndPointName, iconName: startPoint?.endIconName, coord: endCoord, ...startPoint };
        }
        await this.emap.uniCall("addLandmark", startPointData, (result: any) => {
            console.log(result, "添加路径起点");
        });

        await this.emap.uniCall("addLandmark", endPointData, (result: any) => {
            console.log(result, "添加路径终点");
        });
    }

    updateTrail(opts: any, dataInfo: any) {
        let updateData = {
            id: opts.id,
            name: opts.name,
            coordType: opts.coordType,
            coordTypeZ: opts.coordType,
            isAppend: true,
            duration: 0,
            data: null
        };
        let updateIndex = 1;
        const self = this;
        function updateTimer() {
            const speed = self.speed !== 0 ? self.speed : self.controlInfo?.multiplier;
            const timeGap = (Date.parse(dataInfo[updateIndex].timestamp) - Date.parse(dataInfo[updateIndex - 1].timestamp)) / speed;
            updateData.data = dataInfo[updateIndex].items;
            updateData.duration = timeGap / 1000;
            self.updateTraceTimer = setTimeout(() => {
                if (updateIndex < dataInfo.length) {
                    self.emap.uniCall("updateTrailLayerCoord", updateData, (result: any) => {
                        if (result.result === 1) {
                            updateIndex++;
                            updateTimer();
                        }
                    });
                    self.traceTime.time = dataInfo[updateIndex].timestamp;
                }
            }, timeGap);
        }
        updateTimer();
        if (this.controlInfo) {
            this.controlInfo.shouldAnimate = this.config && getConfigs(this.config)?.shouldAnimate;
        }
    }

    zoomToLayer(dataInfo: any, opts: any) {
        const { distance, pitch } = this.common;
        this.emap.uniCall("setCamera", {
            centerCoord: dataInfo[0].items[0].coord,
            coordType: opts.coordType,
            coordTypeZ: opts.coordTypeZ,
            coordZ: dataInfo[0].items[0].coordZ,
            distance,
            heading: 0,
            pitch
        });
    }

    clearOther() {
        // 控件
        this.playerShow = false;
        let popupList = this.getPopupList({});
        forEach(popupList, (item: any) => this.$popup.close(item));
        let infoWindowList = this.getInfoWindowList({});
        forEach(infoWindowList, (item: any) => this.$bus.$emit(item.id));
        let componentList = this.getComponentList({});
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, {}, { tab: false }));
    }

    clearTraceTimer() {
        clearTimeout(this.updateTraceTimer);
        this.updateTraceTimer = null;
        this.traceTime.time = "";
    }

    clear() {
        // clearLayer新增第二个参数用于飞渡，如果是晶石，也不会影像
        this.clearLayer();
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.clearOther();
    }

    clickElement(id: string, layerName?: string) {
        if (!id) {
            console.error("对应gis交互id有误!", id);
            return;
        }
        // this.emap.clickLayerElement(layerName ?? this.topPointLayerName, id);
    }

    paramInteraction: any = {};

    //菜单控制图层显隐逻辑
    showActiveLayer() {
        if (this.init) {
            //图层已经加载
            if (this.needReload()) {
                this.getData(this.data, this.paramInteraction);
            } else {
                this.setOverlayVisibility(true);
            }
        } else {
            this.getData(this.data);
        }
    }

    hideActiveLayer() {
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        this.needReload() ? this.clearLayer() : this.setOverlayVisibility(false);
        this.clearOther();
    }

    //控制图层的显示隐藏
    layerControl(active: boolean) {
        this.isShow = active;
        active ? this.showActiveLayer() : this.hideActiveLayer();
    }

    // 1
    //元素聚焦
    // hth 兼容旧版组件，替代触发layerInteration
    layerFocus() {
        //判断此时图层是否初始化，初始化了就显示图层，未初始化则先初始化
        if (!this.isShow) {
            this.foucusInteration = true;
            this.init = false;
            this.layerShow();
        } else {
            this.clickElement(this.paramInteraction?.id);
        }
    }

    //图层恢复初始状态
    layerReset() {
        this.paramInteraction = {};
        this.layerControl(this.isShow);
    }

    //图层请求数据
    layerRequest() {
        const { awaken } = this.common;
        if (typeof awaken !== "undefined" && awaken == "close" && !this.isShow) return;
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerShow() {
        this.isShow = true;
        this.getData(this.data, this.paramInteraction);
    }

    layerHide() {
        this.isShow = false;
        // 控件
        this.playerShow = false;
        this.init = false;
        this.$timer.clearInterval(this, `${this.data.type}${this.data.id}`);
        // this.clearLayer();
        this.emap.clearLayer(this.layerName);
        // this.emap.clearLayer(this.topPointLayerName);
    }

    layerShowHide() {
        this.isShow = !this.isShow;
        this.isShow ? this.layerShow() : this.layerHide();
    }

    //兼容旧版图层交互
    layerInteration(active: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, active, (objValue, srcValue) => {
            if (Array.isArray(objValue)) {
                return srcValue;
            }
        });
        if (active.id && this.init) {
            //防止图层未加载的情况定位
            this.clickElement(active.id);
        }
        //交互根据条件加载图层的情况
        if (!active.id) this.getData(this.data, this.paramInteraction);
    }

    //数据传递
    layerParam(upstreamData: Array<any>) {
        this.getCardDataStatic(this.data, upstreamData);
    }

    getCardDataStatic(nv?: any, para?: Array<any>) {
        setTimeout(() => (this.cardData = getStaticData(nv || this.data, para, !!para)), 0);
    }

    onEventBus() {
        // 兼容旧版图层交互
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    this.switchLogic = opt.switchLogic;
                    if (typeof active === "boolean") {
                        //菜单控制显示隐藏时，清空条件（重置）
                        this.paramInteraction = {};
                        this.layerControl(active);
                    } else {
                        this.layerInteration(active);
                    }
                },
                this
            );

        // 组件同图层
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(
                item.id,
                (info: any, other: any) => {
                    this.onInterationBus(info, other, item);
                },
                this
            );
        });
    }

    onInterationBus(info: any, other: any, item: any) {
        this.foucusInteration = false;
        if (!isArray(info)) {
            this.paramInteraction = mergeWith({}, this.paramInteraction, info, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        } else {
            this.paramInteraction = mergeWith({}, this.paramInteraction, { data: info }, (objValue, srcValue) => {
                if (Array.isArray(objValue)) {
                    return srcValue;
                }
            });
        }
        if (other) {
            (<any>this)?.[other.layerOnType]?.();
        } else {
            (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](info);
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

TraceTG.staticData = data;
TraceTG.staticConfig = settings;
TraceTG.staticInteraction = interaction;
TraceTG.getConfigs = getConfigs;

export default TraceTG;
