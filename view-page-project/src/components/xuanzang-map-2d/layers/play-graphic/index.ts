import { Component, Prop, Watch, Mixins, Emit } from "vue-property-decorator";
import { cloneDeep, forEach, mergeWith } from "lodash-es";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import data from "./config/data.json";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

@WithRender
@Component(componentOpts)
class GraphicPlayerXZ2d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;
    @Prop() sort!: any;

    loadData: any = []; //加载的点位数据
    keyIdFiled: string = "OBJECTID";
    busNameLayerOn = false; // 是否已监听控件面板
    lastBusName = ""; // 时间面板
    dataFilteParams = {
        playStatus: "", //'report'|'archive'|'all',
        currentTime: "",
        startTime: "",
        currentDate: ""
    };
    playing = false; // 是否播放状态
    playCount = 0;
    playIndex = 0;
    playStatusChange = false;
    get pointConfig() {
        return this.config && getConfigs(this.config);
    }
    get name() {
        return this.pointConfig?.layer?.name;
    }

    get developer() {
        return this.pointConfig?.developer;
    }

    get layerName() {
        return `wukong-${this.id}`;
    }

    @Watch("data", { immediate: true, deep: true })
    onData(nv: any) {
        this.setIsDynamicData(nv?.type);
        if (nv && this.$route.name !== "view" && this.pageLayerRequest) this.getData(nv, this.paramInteraction);
    }

    @Watch("cardData", { deep: true })
    onCardData(nv: any, ov: any) {
        if (!this.isShow && this.isViewMode) {
            this.showLoading(false);
            return;
        }
        this.showMultiObjectCurrentPosition();
    }

    getDataCustom() {
        if (this.paramInteraction.date) {
            this.showLoading(true);
            this.getData(this.data, this.paramInteraction);
        }
    }

    showMultiObjectCurrentPosition() {
        this.emap.removeLayer(this.layerName);
        const loadData = cloneDeep(this.cardData);
        const { statusDescribe, zoom } = this.developer?.code;
        const { customScheme, common } = this.pointConfig;
        let status = this.dataFilteParams.playStatus;
        const keys = Object.keys(statusDescribe);
        if (!statusDescribe || keys.length === 0) {
            this.showLoading(false);
            console.warn("高级配置中至少配置一个状态时间字段");
            return;
        }
        if (!status) {
            this.dataFilteParams.playStatus = keys[0];
        }

        const params: any = {
            data: loadData,
            layerName: this.layerName,
            action: "create",
            zoom: zoom || common?.zoom,
            customScheme,
            currentTime: this.dataFilteParams.currentTime,
            currentDate: this.dataFilteParams.currentDate,
            playTag: this.dataFilteParams.playStatus,
            statusDescribe
        };
        if (typeof this.sort == "number") params.order = this.sort * 10;
        params.callBack = () => {
            this.dataReadyNotice();
        };
        this.emap.playPoint(params);
        this.init = true;
    }

    clear() {
        this.emap.removeLayer(this.layerName);
    }

    paramInteraction: any = {};

    layerControl(active: boolean) {
        // 播放图层暂不支持菜单控制，只支持播放进度组件控制
    }

    //元素聚焦-播放图层暂不考虑聚焦
    layerFocus() {}

    //图层请求数据
    layerRequest(idata: any) {
        const busNameLayer = `${this.id}${this.lastBusName}`;
        if (idata.playStatus) {
            // 只是更改播放点状态
            this.dataFilteParams.playStatus = idata.playStatus;
            if (this.init && this.isShow) {
                if (this.playing) {
                    this.playStatusChange = true;
                    this.$bus.$emit(this.lastBusName, { status: "suspend", busNameLayer });
                } else {
                    this.dataShow();
                }
            }
            return;
        }
        if (this.init && this.isShow) {
            this.dataFilteParams.currentTime = this.dataFilteParams.startTime;
            this.$bus.$emit(this.lastBusName, { status: "reset", busNameLayer });
            this.getDataCustom();
        }
    }

    layerShow() {
        this.isShow = true;
    }

    layerHide() {
        this.isShow = false;
        this.init = false;
        this.emap.removeLayer(this.layerName);
    }

    // 显隐切换
    layerShowHide() {
        const active = !this.isShow;
        active ? this.layerShow() : this.layerHide();
    }

    layerPlay(idata: any) {
        if (idata.status === "request") {
            if (idata.busName) {
                if (this.lastBusName !== idata.busName) {
                    this.busNameLayerOn = false;
                }
                this.lastBusName = idata.busName;
                this.isShow = true;
                this.dataFilteParams.currentTime = idata.startTime;
                this.dataFilteParams.currentDate = idata.date + " 00:00:00";
                this.dataFilteParams.startTime = idata.startTime;
                setTimeout(() => {
                    this.getDataCustom();
                }, 250);
            }
            return;
        }
    }
    onEventBus() {
        if (this.id)
            this.$bus.$on(
                this.id,
                (active: any, opt: InteractWithLayerOptions) => {
                    if (typeof active === "boolean") {
                        this.layerControl(active);
                    }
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
        (<any>this)[item.layerDownstreamAction] && (<any>this)[item.layerDownstreamAction](idata);
    }

    // 数据初始化后返回状态给时间面板
    dataReadyNotice() {
        this.showLoading(false);
        if (!this.lastBusName) {
            return;
        }
        const busNameLayer = `${this.id}${this.lastBusName}`;
        if (!this.busNameLayerOn) {
            this.busNameLayerOn = true;
            this.$bus.$on(
                busNameLayer,
                (data: any) => {
                    this.playing = data.playing;
                    if (data.status === "play") {
                        // 开始播放
                        if (data.playing) {
                            this.$bus.$emit(this.lastBusName, { status: "start", busNameLayer });
                            this.statusPlay(data);
                            return;
                        }
                        return;
                    }
                    if (data.status === "suspend") {
                        if (this.playStatusChange || data.startTime !== this.dataFilteParams.currentTime) {
                            this.dataFilteParams.currentTime = data.startTime;
                            const playClear = data.startTime === data.firstTime;
                            this.playStatusChange = false;
                            this.dataShow(playClear);
                        } else {
                            this.$bus.$emit(this.lastBusName, { status: "end", busNameLayer });
                        }
                    }
                },
                this
            );
        }
        this.$bus.$emit(this.lastBusName, { status: "ready", busNameLayer });
    }

    // 筛选并展示数据
    dataShow(playClear = false, callBack?: Function) {
        if (!this.isViewMode) {
            return;
        }
        if (!this.dataFilteParams.currentTime) {
            console.warn("请先选择当前日期");
            return;
        }
        let status = this.dataFilteParams.playStatus;
        const { statusDescribe } = this.developer?.code;
        if (!statusDescribe[status]) {
            console.warn(`请在高级配置中先配置${status}相关字段信息`);
            return;
        }
        const params: any = {
            layerName: this.layerName,
            action: "play",
            currentTime: this.dataFilteParams.currentTime,
            currentDate: this.dataFilteParams.currentDate,
            playTag: this.dataFilteParams.playStatus,
            playClear
        };
        if (callBack) {
            params.callBack = callBack;
        } else {
            params.callBack = () => {
                const busNameLayer = `${this.id}${this.lastBusName}`;
                setTimeout(() => {
                    this.$bus.$emit(this.lastBusName, { status: "end", busNameLayer });
                }, 50);
            };
        }
        this.emap.playPoint(params);
    }

    playDispatch(times: string[], timestamps: number[]) {
        this.playCount = times.length;
        this.playIndex = 0;
        this.dataFilteParams.currentTime = times[this.playIndex];
        const callBack = () => {
            if (!this.playing) {
                this.playCount = 0;
                this.playIndex = 0;
                return;
            }
            const endTime = new Date().getTime();
            let timeWait = timestamps[this.playIndex] - endTime;
            if (timeWait < 0) {
                timeWait = 0;
            }
            this.playIndex++;
            if (this.playIndex < this.playCount) {
                this.dataFilteParams.currentTime = times[this.playIndex];
                setTimeout(() => {
                    this.dataShow(false, callBack);
                }, timeWait);
            } else {
                const busNameLayer = `${this.id}${this.lastBusName}`;
                if (timeWait < 50) {
                    timeWait = 50;
                }
                setTimeout(() => {
                    this.$bus.$emit(this.lastBusName, { status: "end", busNameLayer });
                }, timeWait);
            }
        };
        this.dataShow(false, callBack);
    }
    // 播放数据
    statusPlay(playData: any) {
        const speed = playData.speed || 1;
        const startTime = playData.startTime;
        const endTime = playData.endTime;
        const { times, timestamps } = this.getPlayTimes(startTime, endTime, speed);
        this.playDispatch(times, timestamps);
    }

    getPlayTimes(startTime: string, endTime: string, speed: number) {
        const startDate = new Date(startTime).getTime();
        const endDate = new Date(endTime).getTime();
        const timespace = Math.floor((endDate - startDate) / speed);
        const times: string[] = [];
        const timestamps: number[] = [];
        let nowTimestamps = new Date().getTime();
        let startTimestamp = startDate;
        for (let i = 0; i < speed; i++) {
            nowTimestamps += 1000;
            timestamps.push(nowTimestamps);
            if (i === speed - 1) {
                times.push(endTime);
            } else {
                startTimestamp += timespace;
                const time = this.timestampToTime(startTimestamp);
                times.push(time);
            }
        }
        return { timestamps, times };
    }

    timestampToTime(timestamp: number) {
        const date = new Date(timestamp);
        const Y = date.getFullYear() + "-";
        const M = (date.getMonth() + 1 < 10 ? "0" + (date.getMonth() + 1) : date.getMonth() + 1) + "-";
        const D = (date.getDate() < 10 ? "0" + date.getDate() : date.getDate()) + " ";
        let h: any = date.getHours();
        if (h < 10) {
            h = "0" + h;
        }
        let m: any = date.getMinutes();
        if (m < 10) {
            m = "0" + m;
        }
        let s: any = date.getSeconds();
        if (s < 10) {
            s = "0" + s;
        }
        return Y + M + D + h + ":" + m + ":" + s;
    }

    created() {
        this.onEventBus();
    }

    beforeDestroy() {
        this.clear();
    }

    showLoading(state: boolean) {
        const { layerLoadingEnable } = this.developer?.code;
        if (layerLoadingEnable) {
            this.queryStateChage(state);
        }
    }

    @Emit("queryStateChage")
    queryStateChage(state: boolean) {
        return state;
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

GraphicPlayerXZ2d.staticData = data;
GraphicPlayerXZ2d.staticConfig = settings;
GraphicPlayerXZ2d.getConfigs = getConfigs;

export default GraphicPlayerXZ2d;
