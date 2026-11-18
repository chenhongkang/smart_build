import { Vue, Component, Prop, Emit, Watch } from "vue-property-decorator";
import { message } from "ant-design-vue";
import { cloneDeep, isNil } from "lodash-es";
import { fields, uavStatus, unknownStatus } from "./data";
import dayjs from "dayjs";
import "./index.scss";
import {
    HttpVideoTimeResult,
    VideoFragment,
    Trace,
    WaylineSet,
    HttpWayLineResult,
    GeoJSON,
    WaylinePoint,
    WebSoketResult,
    UavCurrentStatus,
    TracePoint,
    TarceExten,
    UavBySnInfo,
    RoutePoints,
    InputField,
    VideoPreviewProps,
    DeviceListInfo
} from "../utils/interface";
import Services from "./xk-services";
import createSocket, { XKSoceket } from "./websocket";
import Hls from "hls.js";
import flvjs from "flv.js";
import { formatDayTime, formatTime, formatValue, computeLength, computeTime, getLength, formatToPoint } from "./function";
import { getPicUrl } from "@/common/utils/function";
import { drawWayLineCommon, clearWayLine, getFrustumParams } from "./wayline-function";
import Cookies from "js-cookie";

const WithRender = require("./index.html");
const componentOpts = {};

@WithRender
@Component(componentOpts)
export class TrackPlayer extends Vue {
    @Prop({ default: () => ({}) })
    public traceOption!: any;

    @Prop({ default: "wukong-vt" })
    public layerName?: string;

    @Prop({ default: () => ({}) })
    public taskInfo!: InputField;

    @Prop({ default: () => ({}) })
    public backendServer!: any;

    @Prop({ default: () => ({}) })
    public layerStyle!: any;

    @Prop({ default: false })
    public showInfoPanel?: boolean;
    @Prop({ default: true })
    public showDownloadBtn?: boolean;
    @Prop({ default: true })
    public videoTypeControl?: boolean;

    @Prop({ default: () => ({ videoProjection: false, currentFlyModel: "follow" }) })
    public frustumParams!: { videoProjection: boolean; currentFlyModel: "freedom" | "follow"; flvVideoType: string };

    @Prop() emap!: any;

    @Prop({ default: () => ({}) })
    public params!: { parantDiv?: any };

    historyTrace = false;
    downloadShow = false;
    downLoading = false;
    downloadTxt = "";
    historyTraceTime = 0;
    traceDivStyle: { mapTraceDivStyle: { width: string; marginLeft: string }; videoDivStyle: { width: string; left: string }[] } = {
        mapTraceDivStyle: {
            width: "0px",
            marginLeft: "0px"
        },
        videoDivStyle: []
    };
    // 架次时间轴播放参数
    taskTimeInfo: any = {
        startTime: "",
        endTime: "",
        startTimestamp: 0, // 时间戳-毫秒级
        endTimestamp: 0, // 时间戳-毫秒级
        timeLength: 0, // 轨迹时长-毫秒级
        rafId: null,
        preTimestamp: 0, // 上一帧播放到时间（真实时间） 毫秒级
        preTraceTimestamp: 0, // 上一帧播放到时间（轨迹时间） 毫秒级
        finish: false // 播放完成标识
    };
    // 历史轨迹点信息
    traceInfoObject: {
        hasSyncTime: boolean;
        tracePoint: TracePoint[];
        uavCurrentPoints: UavCurrentStatus[];
        currentPoint: TracePoint | UavCurrentStatus | null;
        timeInterval: number;
        startTime: string;
        endTime: string;
        currentIndex: number;
    } = {
        tracePoint: [],
        timeInterval: 1,
        startTime: "",
        endTime: "",
        hasSyncTime: false,
        currentPoint: null,
        currentIndex: 0,
        uavCurrentPoints: []
    };
    // 计算里程和时长缓存
    traceComputeInfo = {
        mileage: 0, // 里程
        takeUpTime: 0, // 耗时
        startTimestamp: 0 // 开始时间戳；等待着为0；
    };
    // 设备信息
    deviceDetailInfo = {
        deviceCode: "", // 设备对应的视频id
        sn: "", // 设备sn
        flvUrl: "", // 设备原始直播地址
        aiFlvUrl: "", // 设备识别结果直播地址
        dockFlvUrl: "", // 机槽直播地址
        payloadIndex: "",
        dockPayloadIndex: "",
        nickName: ""
    };
    playSpeed = 1;
    speedListEnable = false;
    playStatus = false; // 暂停或者正在播放
    playStatusRecord = false; // 播放状态记录
    playSpeedOptions = [
        { value: 1, label: "x1" },
        { value: 2, label: "x2" },
        { value: 5, label: "x5" },
        { value: 10, label: "x10" }
    ];
    infoFields = cloneDeep(fields);
    videoFragments: VideoFragment[] = []; // hls视频录像
    currentPlayVideoIndex = 0; // hls历史视频当前播放标号
    reconnectionBtnEnable = false; // 是否重连
    currentTickTime = ""; // 当前轨迹时间
    mapLayerName = {
        traceLayerName: "traceLayerxkDrone",
        startPointLayerName: "route-start-point",
        routePointLayerName: "route-point",
        routeLineLayerName: "route-line",
        frustumlayer: "xk-Frustum"
    };
    wayLineLayerName = "route-wayline";
    webSocketCache: XKSoceket | null = null;
    videoErrorTip = "当前时刻无录像信息";
    videoNone = false;
    videoPlayInfo: { type: string; player: any } = {
        type: "", // 'flv'||'hls'
        player: null
    };
    videoAndTraceParams = {
        taskTime: 0, // 当前架次时间（自定义面板上）-毫秒
        tracePlaying: false,
        videoPlaying: false
    };
    hasAddTrace = false;
    speedSelect = this.playSpeedOptions[0];
    currentUavInfo = {
        deviceName: "-",
        statusLbael: "-",
        timeInfo: "-"
    };
    flvVideoType = ""; // uav无人机直播、dock机舱内部；ai智能识别
    flvtypeSize = 0;
    dockLiveStart = false; // 机舱识别开启直播了
    routeLineHeightInfo = {
        wayLineHeight: 0,
        startHeight: 0,
        flyRoute: [] as number[][]
    };
    routePoints: RoutePoints[] = []; // 航点信息
    // 视锥
    hasInitFrustum = false;
    preCameraTime = "";
    videoProjection = false; // 开启视频贴地
    currentFlyModel = "freedom";
    crossIndex = -1;
    lastCossPointIndex = -1;
    videoFull = false;
    mapStyleCache: any = { position: "", top: "", left: "", width: "", height: "", zIndex: "" };
    isViewMode: boolean = this.$route.name === "view";
    hasFirstFull = false;
    frustumParamsCache: any = {};

    get vidoTypeEnable() {
        return !this.isViewMode ? this.videoTypeControl : this.videoTypeControl && !this.historyTrace;
    }

    tipFormatter() {
        const percentage = this.historyTraceTime / 1000;
        const { startTimestamp, timeLength } = this.taskTimeInfo;
        if (!startTimestamp || !timeLength) {
            return this.historyTraceTime;
        }
        const nowTimestamp = startTimestamp + Math.floor(timeLength * percentage);
        return formatTime(dayjs(new Date(nowTimestamp)));
    }
    closeDownload() {
        this.downloadTxt = ``;
        this.downloadShow = false;
    }

    async downloadVideo() {
        if (!this.taskInfo?.jobId) {
            message.error("无任务信息!");
            return;
        }

        try {
            this.downLoading = true;
            const { jobId } = this.taskInfo;

            // 默认第1页,每页20条,后续可根据需求调整下载最大数量
            const PAGINATION = { page: 1, pageSize: 20 };
            const result = <any>await Services.getMediaList({
                jobId,
                ...PAGINATION
            });
            if (result.hasError || !result.result?.data) {
                message.error("获取视频列表失败!");
                return;
            }

            const resData: { totalCount: number; result: { url: string; videoName: string }[] } = result.result.data;

            const mediaList = resData.result;
            if (!mediaList.length) {
                message.error("视频列表为空!");
                return;
            }

            const validUrls = mediaList.filter(({ url, videoName }) => url && videoName).map(({ url, videoName }) => `${url} ${videoName}`);

            this.downloadTxt = `ffmpeg -i ${validUrls?.join(" ")}`;
            this.downloadShow = true;
        } catch (error) {
            message.error((error as Error).message);
        } finally {
            this.downLoading = false;
        }
    }

    showText(text: string) {
        if (text.length > 56) {
            return text.slice(0, 62) + "...";
        }
        return text;
    }

    copyText() {
        if (!navigator.clipboard) {
            const textArea = document.createElement("textarea");
            textArea.value = this.downloadTxt;
            // 使text area不在viewport，同时设置不可见
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            message.success("复制成功");
            return new Promise(() => {
                // 执行复制命令并移除文本框
                document.execCommand("copy");
                textArea.remove();
            });
        } else {
            return navigator.clipboard.writeText(this.downloadTxt).then(
                function() {
                    message.success("复制成功");
                    return "success";
                },
                function(err) {
                    message.error(err);
                    return false;
                }
            );
        }
    }

    speedChange(speedItem: any) {
        this.changePlayStatus(false);
        this.playSpeed = speedItem.value || 1;
        this.speedSelect = speedItem;
        this.speedListEnable = false;
    }

    debounceTimer: number | null = null;
    sliderChange(value: number) {
        this.taskTimeInfo.finish = false;
        this.playStatusRecord = this.playStatus;
        this.changePlayStatus(false);
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }
        this.debounceTimer = setTimeout(() => {
            this.debounceTimer = null;
            const percentage = value / 1000;
            const { startTimestamp, timeLength } = this.taskTimeInfo;
            const currentTime = Math.floor(timeLength * percentage); // 当前播放进度
            const nowTimestamp = startTimestamp + currentTime;
            this.updateTracetime(nowTimestamp, true);
            this.updateVideotime(nowTimestamp, { play: false, setTime: true });
            // 继续播放
            if (this.playStatusRecord) {
                setTimeout(() => {
                    this.changePlayStatus(true);
                }, 200);
            }
        }, 200);
    }

    speedEnableChange(b: boolean) {
        this.speedListEnable = b;
    }

    // 绘制轨迹
    drawTrace(data: any[]) {
        let opt: any = cloneDeep(this.traceOption);
        opt.packetOpt.id = this.layerName;
        opt.commonOpt.tickCallback = this.tickCallback;
        if (!this.historyTrace) {
            opt.eventOpt.posPoints = this.routePoints;
            opt.eventOpt.posListener = this.posListenerBack;
        }
        opt.packetOpt.shouldAnimate = !this.historyTrace;
        opt.enabledPolyline = this.historyTrace;
        this.emap.traceOperation(data, opt);
        this.hasAddTrace = true;
    }

    tickCallback(info: { time: string; position: { longitude: number; latitude: number; height: number } }) {
        if (!info || !info.time) {
            return;
        }
        const position = info.position;
        this.showFrustum(position, info.time);
        if (this.historyTrace) {
            return;
        }
        const { tracePoint, hasSyncTime } = this.traceInfoObject;
        if (!hasSyncTime && tracePoint.length > 2) {
            console.log("同步tick");
            this.traceInfoObject.hasSyncTime = true;
            const lastPoint = tracePoint[tracePoint.length - 1];
            this.traceInfoObject.currentPoint = lastPoint;
            this.moveTrace(lastPoint.createTime);
        }
        this.currentTickTime = formatDayTime(info.time);
    }

    posListenerBack(e: { point: RoutePoints }) {
        const point = e.point;
        const options = {
            position: [point.longitude, point.latitude, point.height],
            yOffset: 0
        };
        this.emap.lockOnPoint(options);
    }

    /**
     *
     * @param time // '2023-12-12 00:00:00'
     */
    moveTrace(time: string) {
        if (!this.hasAddTrace) {
            return;
        }
        this.emap.traceOperation(null, {
            id: this.layerName,
            currentTime: time
        });
    }

    clearTrace() {
        if (!this.hasAddTrace) {
            return;
        }
        this.hasAddTrace = false;
        this.emap.traceOperation(null, {
            id: this.layerName,
            clear: true
        });
    }
    // 绘制起飞点
    async drawStartPoint(id: string) {
        const result = <any>await Services.getRouteSettingById(id);
        if (result.hasError) {
            console.log("获取起飞点失败");
            return;
        }
        const data = <WaylineSet>result.result;
        const { takeoffRefLongitude, takeoffRefLatitude } = data;
        if (takeoffRefLongitude && takeoffRefLatitude) {
            const { symbolUrl, scale } = this.layerStyle?.startPointStyle;
            const point = {
                x: takeoffRefLongitude,
                y: takeoffRefLatitude,
                textValue: "起飞点",
                symbolUrl: ""
            };
            if (symbolUrl) {
                point.symbolUrl = getPicUrl(symbolUrl);
            }
            const options = {
                common: {
                    zoom: false,
                    clear: true,
                    scale,
                    clampToGround: false,
                    mouseClickEnabled: false,
                    mouseOverEnabled: false
                },
                textStyle: {
                    symbolUrl: "",
                    enableText: true,
                    textScale: 1,
                    scale,
                    textStartY: -10,
                    fillColor: "#fff",
                    backgroundFillColor: "rgba(0, 0, 0, 0.6)",
                    textBackground: true
                }
            };
            this.emap.drawPoints(this.mapLayerName.startPointLayerName, [point], options);
        }
    }

    async drawWayLine(id: string) {
        const result = <any>await Services.getRouteShowById(id);
        const wayLineName = this.wayLineLayerName;
        if (!result || result.hasError) {
            return;
        }
        const { lineColor, lineWidth } = this.layerStyle.routeLineStyle;
        const option = {
            mapHandle: this.emap,
            wayLineName,
            hideGuideLine: false,
            lineColor,
            lineWidth: lineWidth / 10
        };
        const showResultData = <HttpWayLineResult | { data: { [k: string]: HttpWayLineResult[] } }>result.result;
        let showData;
        if (showResultData.data) {
            showData = showResultData.data[id];
        } else {
            showData = showResultData;
        }
        const wl = drawWayLineCommon(showData, option);
        const { wayLineHeight, flyRoute, startHeight } = wl;
        this.routeLineHeightInfo.startHeight = startHeight;
        this.routeLineHeightInfo.wayLineHeight = wayLineHeight;
        this.routeLineHeightInfo.flyRoute = flyRoute;
    }

    async drawRoutePoint(id: string) {
        const result = <any>await Services.getWayLineById(id);
        if (result.hasError) {
            console.warn("航点获取失败", 1);
            return;
        }
        const resData = <GeoJSON>result.result;
        const formatData = formatToPoint(resData, id);
        const points = formatData.pointsArr;
        this.routePoints = [];
        const { symbolUrl, scale } = this.layerStyle?.routePointStyle;
        // 绘制带指地效果的三维航点
        const pointsArr2D = points.map((item: WaylinePoint, index: number) => {
            const pHeight = this.routeLineHeightInfo.flyRoute.filter(poi => Math.abs(item.longitude - poi[0]) < 1e-5 && Math.abs(item.latitude - poi[1]) < 1e-5);
            const p = {
                x: item.longitude,
                y: item.latitude,
                z: pHeight.length ? pHeight[0][2] : item.heightRef,
                textValue: index + 1,
                symbolUrl: ""
            };
            if (symbolUrl) {
                p.symbolUrl = getPicUrl(symbolUrl);
            }
            this.routePoints.push({
                longitude: item.longitude,
                latitude: item.latitude,
                height: pHeight.length ? pHeight[0][2] : item.heightRef,
                id: index + 1
            });
            return p;
        });
        const options = {
            common: {
                zoom: true,
                clear: true,
                scale,
                clampToGround: false,
                mouseClickEnabled: false,
                mouseOverEnabled: false
            },
            textStyle: {
                symbolUrl: "",
                enableText: true,
                textScale: 1,
                scale,
                textStartY: 15,
                fillColor: "#fff",
                backgroundFillColor: "rgba(0, 0, 0, 0.6)",
                textBackground: true
            }
        };
        this.emap.drawPoints(this.mapLayerName.routePointLayerName, pointsArr2D, options);
        // 连接线
        const lineArr = points.map((item: WaylinePoint, index: number) => {
            const pHeight = this.routeLineHeightInfo.flyRoute.filter(poi => Math.abs(item.longitude - poi[0]) < 1e-5 && Math.abs(item.latitude - poi[1]) < 1e-5);
            return {
                id: "line-" + index,
                positions: [
                    {
                        x: item.longitude,
                        y: item.latitude,
                        z: pHeight.length ? pHeight[0][2] : item.heightRef
                    },
                    {
                        x: item.longitude,
                        y: item.latitude,
                        z: 0
                    }
                ],
                color: "#FFF",
                width: 1,
                type: "dash",
                gapColor: "rgba(0.0, 0.0, 0.0, 0.0)",
                dashLength: 5
            };
        });
        const lineOptions = {
            heading: 0,
            pitch: -90,
            range: null,
            minZoom: 0,
            maxZoom: 24,
            clickColor: "rgb(255, 255, 0.0)",
            clickWidth: 30,
            bloom: false
        };
        const zoom = false;
        const clear = true;
        const layerName = this.mapLayerName.routeLineLayerName;
        const clickEnable = false;
        const mouseOverEnable = false;
        this.emap.showPolyline(lineArr, zoom, clear, lineOptions, layerName, clickEnable, mouseOverEnable);
    }

    clearLayer(layerName: string) {
        this.emap.clearLayer(layerName);
    }
    // 查询航线
    async getRoutePoint() {
        const fileId = this.taskInfo?.fileId;
        if (!fileId) {
            return;
        }
        await this.drawWayLine(fileId);
        await this.drawRoutePoint(fileId);
        await this.drawStartPoint(fileId);
    }

    // websoket
    preWebSoketTime = "";
    webSoketHandle(info: WebSoketResult) {
        if (!info || !info.sn || !info.host) {
            return;
        }
        const deviceInfo = <UavCurrentStatus>info.host;
        const sn = info.sn;
        const time = deviceInfo.dateTime;
        if (sn === this.deviceDetailInfo.sn && this.preWebSoketTime !== time) {
            this.updateUavInfoByUav(deviceInfo);
            this.preWebSoketTime = time;
        }
    }

    creatWebSoket() {
        const tenantId = (window as any).globalPara.xkTenantId;
        const token = (window as any).globalPara.xkAccessToken || Cookies.get("admin_sso_token");
        const params = {
            socketUrl: this.backendServer?.xkServer,
            token,
            tenantId
        };
        this.webSocketCache = createSocket(params);
        const sn = this.deviceDetailInfo.sn;
        this.webSocketCache?.registerDeviceOsdHandler(sn, this.webSoketHandle);
    }

    // 播放flv视频
    lastDecodedFrames = 0;
    repeatSize = 0;
    async playFlvVideo() {
        this.lastDecodedFrames = 0;
        this.repeatSize = 0;
        const videoUrl = this.getFlvUrl();
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        let liveStart = true;
        if (this.flvVideoType === "dock") {
            liveStart = await this.openDockLive();
        }
        if (!videoContain || !videoUrl || !liveStart) {
            this.reconnectionBtnEnable = true;
            this.videoNone = true;
            return;
        }
        this.reconnectionBtnEnable = false;
        this.videoNone = false;
        flvjs.LoggingControl.enableVerbose = false;
        const flvPlayer = flvjs.createPlayer(
            {
                type: "flv",
                url: videoUrl,
                duration: 0,
                isLive: true,
                hasAudio: false,
                hasVideo: true
            },
            {
                enableStashBuffer: false,
                enableWorker: false, // 启用分离的线程进行转换
                fixAudioTimestampGap: false,
                isLive: true,
                lazyLoad: true,
                autoCleanupSourceBuffer: true
            }
        );
        flvPlayer.attachMediaElement(videoContain);
        let videoEnd = false;
        flvPlayer.on(flvjs.Events.ERROR, () => {
            console.log("播放失败");
            this.reconnectionBtnEnable = true;
            videoEnd = true;
        });

        flvPlayer.on(flvjs.Events.LOADING_COMPLETE, () => {
            console.log("直播结束");
            this.reconnectionBtnEnable = true;
            videoEnd = true;
        });

        flvPlayer.on(flvjs.Events.STATISTICS_INFO, res => {
            const paused = videoContain?.paused; // 视频暂停状态
            if (videoEnd || paused) {
                return;
            }
            const decodedFrames = res.decodedFrames;
            if (this.lastDecodedFrames === decodedFrames) {
                this.repeatSize++;
                console.log("卡顿", this.repeatSize);
                if (this.repeatSize > 10) {
                    console.log("断线重连");
                    this.reConnectionFlv();
                }
                return;
            }
            if (this.repeatSize > 0) {
                this.videoPlayerBack();
            }
            this.lastDecodedFrames = decodedFrames;
            this.repeatSize = 0;
        });
        this.videoPlayInfo.player = flvPlayer;
        this.videoPlayInfo.type = "flv";
        setTimeout(() => {
            flvPlayer.load();
            videoContain.addEventListener("play", this.videoPlayerBack.bind(this));
        }, 300);
    }

    getFlvUrl() {
        if (this.flvVideoType === "ai") {
            return this.deviceDetailInfo.aiFlvUrl;
        } else if (this.flvVideoType === "dock") {
            return this.deviceDetailInfo.dockFlvUrl;
        } else {
            return this.deviceDetailInfo.flvUrl;
        }
    }

    async openDockLive() {
        try {
            const dockPayloadIndex = this.deviceDetailInfo.dockPayloadIndex;
            if (!dockPayloadIndex) {
                return false;
            }
            const vedioId = `${this.taskInfo.sn}/${dockPayloadIndex}/normal-0`;
            const result = <any>await Services.openLive(vedioId);
            if (result.hasError) {
                return false;
            }
            this.dockLiveStart = true;
            return true;
        } catch (error) {
            return false;
        }
    }

    async closeDockLive() {
        const dockPayloadIndex = this.deviceDetailInfo.dockPayloadIndex;
        if (!dockPayloadIndex) {
            return false;
        }
        const vedioId = `${this.taskInfo.sn}/${dockPayloadIndex}/normal-0`;
        const result = <any>await Services.closeLive(vedioId);
        if (result.hasError) {
            return false;
        }
        this.dockLiveStart = false;
        return true;
    }

    videoPlayerBack() {
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (!videoContain) {
            return;
        }
        const end = (<flvjs.Player>this.videoPlayInfo.player).buffered.end(0) - 1;
        (<flvjs.Player>this.videoPlayInfo.player).currentTime = end;
    }

    destroyFlv() {
        if (this.videoPlayInfo.type !== "flv") {
            return;
        }
        if (this.dockLiveStart) {
            this.closeDockLive();
        }
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (!videoContain) {
            return;
        }
        videoContain.removeEventListener("play", this.videoPlayerBack);
        const videoPlayer = <flvjs.Player>this.videoPlayInfo.player;
        if (videoPlayer) {
            videoPlayer.pause();
            videoPlayer.unload();
            videoPlayer.detachMediaElement();
            videoPlayer.destroy();
            this.videoPlayInfo.player = null;
            this.videoPlayInfo.type = "";
        }
    }

    async reConnectionFlv() {
        this.destroyFlv();
        if (!this.deviceDetailInfo.flvUrl) {
            await this.getUavSn(false);
        }
        this.playFlvVideo();
    }

    // 初始化轨迹时间
    initTarceTimes() {
        const task = this.taskInfo;
        if (!task) {
            return;
        }
        const startTime = task.executeTime;
        const endTime = task.completeTime;
        if (!startTime || !endTime) {
            console.warn("轨迹开始或结束时间缺失");
            return;
        }

        if (endTime < startTime) {
            console.warn("结束时间小于开始时间");
            return;
        }

        const startTimestamp = new Date(startTime).getTime();
        const endTimestamp = new Date(endTime).getTime();
        this.taskTimeInfo.startTime = formatTime(startTime);
        this.taskTimeInfo.endTime = formatTime(endTime);
        this.taskTimeInfo.startTimestamp = startTimestamp;
        this.taskTimeInfo.endTimestamp = endTimestamp;
        this.taskTimeInfo.timeLength = endTimestamp - startTimestamp;
    }
    getCurrentTime() {
        const now = dayjs(new Date());
        return now.format("YYYY-MM-DD HH:mm:ss");
    }

    // 查询历史轨迹
    async getTrace() {
        const task = this.taskInfo;
        if (!task || !task.executeTime) {
            console.warn("缺少轨迹开始时间");
            return;
        }
        const sn = this.deviceDetailInfo.sn;
        if (!sn) {
            console.warn("缺少无人机sn");
            return;
        }
        this.traceComputeInfo.startTimestamp = new Date(task.executeTime).getTime();
        const startTime = task.executeTime;
        let endTime = task.completeTime;
        if (!endTime) {
            if (this.historyTrace) {
                console.warn("缺少结束时间");
                return;
            }
            endTime = this.getCurrentTime();
        }
        if (endTime <= startTime) {
            return;
        }
        const params = {
            startTime,
            endTime,
            deviceSn: sn
        };
        const result = <any>await Services.getTraceByJobId(<string>task.jobId);
        if (result.hasError) {
            console.warn("查询历史轨迹失败");
            return;
        }
        const data = <Trace[]>result.result;
        const dataCache: Trace[] = [];
        let prePoint: Trace | null = null;
        data.forEach((point: TracePoint) => {
            if (point.createTime && point.longitude && point.latitude) {
                point.heightCache = point.height;
                point.height = point.height - this.routeLineHeightInfo.startHeight;
                if (point.height < 0) {
                    point.height = 0;
                }
                point.createTime = formatDayTime(point.createTime);
                if (prePoint) {
                    const length = computeLength(prePoint, point);
                    this.traceComputeInfo.mileage = this.traceComputeInfo.mileage + length;
                }
                prePoint = point;
                point.mileage = this.traceComputeInfo.mileage;
                dataCache.push(point);
            }
        });

        if (dataCache.length < 2) {
            console.warn("未查询到该时间段轨迹信息");
            return;
        }

        if (dataCache.length !== data.length) {
            console.warn("存在缺少时间属性的轨迹点");
        }
        this.drawTrace(dataCache);
        if (this.historyTrace) {
            // 历史轨迹需显示有轨迹的地方
            this.traceInfoObject.startTime = dataCache[0].createTime;
            this.traceInfoObject.endTime = dataCache[dataCache.length - 1].createTime;
            const startTimeStamp = Date.parse(this.traceInfoObject.startTime) / 1000;
            const endTimeStamp = Date.parse(this.traceInfoObject.endTime) / 1000;
            const taskStatrTimestamp = Date.parse(startTime) / 1000;
            const taskEndTimestamp = Date.parse(endTime) / 1000;
            const taskLength = taskEndTimestamp - taskStatrTimestamp;
            let ml = (startTimeStamp - taskStatrTimestamp) / taskLength;
            ml = ml * 100;
            if (ml <= 0) {
                this.traceDivStyle.mapTraceDivStyle.marginLeft = "0px";
            } else {
                this.traceDivStyle.mapTraceDivStyle.marginLeft = ml.toFixed(1) + "%";
            }
            let startLength = startTimeStamp - taskStatrTimestamp; // 开始时间的间隔
            if (startLength < 0) {
                startLength = 0;
            }
            const traceLength = endTimeStamp - taskStatrTimestamp - startLength;
            const width = (traceLength / taskLength) * 100;
            if (width <= 0) {
                this.traceDivStyle.mapTraceDivStyle.width = "0px";
            } else if (width >= 100) {
                this.traceDivStyle.mapTraceDivStyle.width = "100%";
            } else {
                this.traceDivStyle.mapTraceDivStyle.width = width.toFixed(1) + "%";
            }
            this.interTracePoint(dataCache);
        } else {
            this.traceInfoObject.tracePoint = dataCache;
        }
    }

    interTracePoint(data: Trace[]) {
        if (data.length < 2) {
            console.warn("未查询到该时间段轨迹信息");
            return;
        }
        const dataCache: Trace[] = [];
        let index = 0;
        let startTimeStamp = Date.parse(data[0].createTime) / 1000;
        while (index < data.length - 1) {
            const currentPoint = data[index];
            const nextPoint = data[index + 1];
            const nextTimeStamp = Date.parse(nextPoint.createTime) / 1000;
            if (startTimeStamp < nextTimeStamp) {
                const newPoint = cloneDeep(currentPoint);
                newPoint.createTime = formatDayTime(dayjs(new Date(startTimeStamp * 1000)));
                this.calCrossPoint(newPoint, index);
                dataCache.push(newPoint);
                startTimeStamp++;
            } else {
                index++;
            }
        }
        dataCache.push(data[data.length - 1]);
        this.traceInfoObject.tracePoint = dataCache;
        this.traceInfoObject.timeInterval = 1;
        this.historyUavStatusPlay(dataCache[0].createTime);
    }

    calCrossPoint(point: TracePoint, index: number) {
        if (this.routePoints.length === 0 || this.crossIndex === index) {
            return;
        }
        const { longitude, latitude } = point;
        const x = this.routePoints[0].longitude;
        const y = this.routePoints[0].latitude;
        const length = getLength(longitude, latitude, x, y);
        if (length < 10) {
            point.cropsPoint = this.routePoints[0];
            this.crossIndex = index;
            this.routePoints.shift();
        }
    }

    // 获取历史记录录像
    async queryVideoTimes() {
        try {
            const task = this.taskInfo;
            if (!task || !this.deviceDetailInfo.deviceCode) {
                console.warn("缺失查询录像相关参数deviceCode");
                return;
            }
            const executeTime = task.executeTime;
            if (!executeTime) {
                console.warn("查询飞行录像需要执行时间参数");
                return;
            }
            const day = executeTime?.slice(0, 10);
            const result = <any>await Services.getPlayTimes({
                deviceCode: this.deviceDetailInfo.deviceCode,
                videoDate: <string>day
            });
            if (result.hasError) {
                return;
            }
            const dataList = (<HttpVideoTimeResult>result.result).dataList;
            const dataCache: VideoFragment[] = [];
            const endTime = task.completeTime;
            dataList.forEach(item => {
                const vStartTime = formatDayTime(item.startTime);
                const time = item.time;
                const timelength = item.timeLen;
                const endTimestamp = time + timelength * 1000;
                const vEndTimeDay = dayjs(new Date(endTimestamp));
                const vEndTime = formatDayTime(vEndTimeDay);
                item.endTime = vEndTime;
                item.startTimestamp = time;
                item.endTimestamp = endTimestamp;
                if (!vStartTime || !vEndTime) {
                    return;
                }
                if (vStartTime <= executeTime && executeTime < vEndTime) {
                    dataCache.push(item);
                    return;
                }
                if (!endTime) {
                    return;
                }
                if (vStartTime <= endTime && endTime < vEndTime) {
                    dataCache.push(item);
                    return;
                }
                if (vStartTime >= executeTime && vStartTime < endTime) {
                    dataCache.push(item);
                }
            });
            if (dataCache.length === 0) {
                this.videoNone = true;
                this.videoErrorTip = "无录像信息";
                return;
            }
            this.videoFragments = dataCache;
            this.setVideoDiv();
        } catch (error) {
            this.$message.warn("获取历史录像失败");
        }
    }

    setVideoDiv() {
        const { startTimestamp, timeLength } = this.taskTimeInfo;
        const taskStatrTimestamp = startTimestamp / 1000;
        const taskLength = timeLength / 1000;
        this.videoFragments.forEach(vf => {
            const singleElement = {
                width: "0px",
                left: "0px"
            };
            const vStartTimestamp = vf.startTimestamp / 1000;
            const vEndTimestamp = vf.endTimestamp / 1000;
            let ml = (vStartTimestamp - taskStatrTimestamp) / taskLength;
            ml = ml * 100;
            if (ml <= 0) {
                singleElement.left = "0px";
            } else {
                singleElement.left = ml.toFixed(1) + "%";
            }
            let startLength = vStartTimestamp - taskStatrTimestamp; // 开始时间的间隔
            if (startLength < 0) {
                startLength = 0;
            }
            const traceLength = vEndTimestamp - taskStatrTimestamp - startLength;
            const width = (traceLength / taskLength) * 100;
            if (width <= 0) {
                return;
            }
            if (width >= 100) {
                singleElement.width = "100%";
            }
            singleElement.width = width.toFixed(1) + "%";
            this.traceDivStyle.videoDivStyle.push(singleElement);
        });
    }

    // 获取视频url
    async queryVideoUrl(video: VideoFragment) {
        if (video.url || video.url === "") {
            return video.url;
        }
        const task = this.taskInfo;
        if (!task) {
            return null;
        }
        const executeTime = task.executeTime;
        if (!executeTime) {
            console.warn("未查询到实际飞行时间");
            return null;
        }
        const day = executeTime?.slice(0, 10);
        const result = <any>await Services.getPlayurl({
            deviceCode: this.deviceDetailInfo.deviceCode,
            videoDate: <string>day,
            period: video.period
        });
        if (result.hasError) {
            return null;
        }
        const url = (<{ url: string }>result.result).url;
        if (!url) {
            video.url = url;
        }
        return url;
    }

    // 播放历史视频
    async palyHlstoryVideo(index = 0) {
        if (index >= this.videoFragments.length) {
            return;
        }
        this.videoNone = false;
        this.currentPlayVideoIndex = index;
        const videoInfo = this.videoFragments[index];
        const url = await this.queryVideoUrl(videoInfo);
        if (url) {
            this.destroyHls();
            this.playHlsVideo(url);
        }
    }

    hasAddHlsEvent = false;
    hlsPlayTimeEvent() {
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (!videoContain || this.hasAddHlsEvent) {
            // 防止重复添加事件
            return;
        }
        videoContain.addEventListener("timeupdate", this.timeUpdateCallBack.bind(this));
        this.hasAddHlsEvent = true;
    }

    timeUpdateCallBack() {
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (videoContain) {
            const time = videoContain.currentTime; // 播放进度，单位秒
            const videoInfo = this.videoFragments[this.currentPlayVideoIndex];
            const asyncTime = this.checkTime(videoInfo.time + time * 1000, videoInfo);
            if (asyncTime) {
                console.log("同步时间");
                this.setVideoTime(this.videoAndTraceParams.taskTime);
            }
        }
    }

    checkTime(timestamp: number, videoInfo: VideoFragment) {
        const taskTime = this.videoAndTraceParams.taskTime;
        if (!taskTime) {
            return false;
        }
        if (taskTime > videoInfo.endTimestamp || taskTime < videoInfo.startTimestamp) {
            return false;
        }
        const xcTime = Math.abs(timestamp - taskTime) / 1000;
        return xcTime > 2;
    }

    // 播放hls视频
    playHlsVideo(url: string) {
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (!videoContain) {
            return;
        }
        if (Hls.isSupported()) {
            const hls = new Hls();
            hls.attachMedia(videoContain);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
                // 当manifest加载并解析后开始播放
                this.hlsPlayTimeEvent();
            });
            hls.loadSource(url);
            this.videoPlayInfo.player = hls;
            this.videoPlayInfo.type = "hls";
        } else {
            // 如果浏览器不支持HLS
            this.$message.warn("浏览器不支持hls播放");
        }
    }

    // 销毁hls播放器
    destroyHls(removeEvent = false) {
        if (this.videoPlayInfo.type !== "hls") {
            return;
        }
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        if (removeEvent && videoContain) {
            videoContain.removeEventListener("timeupdate", this.timeUpdateCallBack);
            this.hasAddHlsEvent = false;
        }
        const videoPlayer = <Hls>this.videoPlayInfo.player;
        if (videoPlayer) {
            videoPlayer.stopLoad();
            videoPlayer.detachMedia();
            videoPlayer.destroy();
            this.videoPlayInfo.player = null;
            this.videoPlayInfo.type = "";
        }
    }

    getPalyIndex(nowTimestamp: number) {
        for (let i = 0; i < this.videoFragments.length; i++) {
            const videoInfo = this.videoFragments[i];
            if (nowTimestamp <= videoInfo.endTimestamp && nowTimestamp >= videoInfo.startTimestamp) {
                return i;
            }
        }
        return -1;
    }

    /**
     * 更新视频时间
     * @param nowTimestamp 当前时间戳-到毫秒
     */
    updateVideotime(nowTimestamp: number, option = { play: false, setTime: false }) {
        this.videoAndTraceParams.taskTime = nowTimestamp; // 必须放在这
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        const videoPlayer = <Hls>this.videoPlayInfo.player;
        if (!videoContain || !videoPlayer) {
            return false;
        }
        if (!this.videoNone) {
            const videoInfo = this.videoFragments[this.currentPlayVideoIndex];
            if (nowTimestamp <= videoInfo.endTimestamp && nowTimestamp >= videoInfo.startTimestamp) {
                this.videoNone = false;
                if (option.setTime) {
                    this.setVideoTime(nowTimestamp);
                }
                if (option.play) {
                    this.videoPlay(true);
                }
                return false;
            }
        }
        const vIndex = this.getPalyIndex(nowTimestamp);
        if (vIndex < 0) {
            this.videoNone = true;
            this.videoPlay(false);
            return false;
        }

        if (vIndex === this.currentPlayVideoIndex) {
            this.videoNone = false;
            this.setVideoTime(nowTimestamp);
            this.videoPlay(this.playStatus);
            return false;
        }
        this.changePlayStatus(false); // 切换视频，先暂停播放
        this.palyHlstoryVideo(vIndex);
        return true;
    }

    setVideoTime(nowTimestamp: number) {
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        const videoPlayer = <Hls>this.videoPlayInfo.player;
        if (!videoContain || !videoPlayer) {
            return false;
        }
        const videoInfo = this.videoFragments[this.currentPlayVideoIndex];
        const currentVTimestamp = nowTimestamp - videoInfo.startTimestamp;
        const nextTime = formatValue(Math.floor(currentVTimestamp / 1000), 0, videoInfo.timeLen);
        if (videoContain.currentTime === nextTime) {
            return false;
        }
        videoContain.currentTime = nextTime;
    }
    /**
     * 更新轨迹时间
     * @param nowTimestamp 当前时间戳-到毫秒
     */
    updateTracetime(nowTimestamp: number, setTime = false) {
        if (this.traceInfoObject.tracePoint.length === 0) {
            return;
        }
        const nextTimeDay = dayjs(new Date(nowTimestamp));
        let nowTime = formatDayTime(nextTimeDay);
        const { startTime, endTime } = this.traceInfoObject;
        let inTimes = true;
        if (nowTime < startTime) {
            nowTime = startTime;
            inTimes = false;
        }
        if (nowTime > endTime) {
            nowTime = endTime;
            inTimes = false;
        }
        this.historyUavStatusPlay(nowTime);
        if (setTime) {
            this.moveTrace(nowTime);
        }
        if (!this.videoAndTraceParams.tracePlaying && this.playStatus && inTimes) {
            this.tracePlay(true);
        }
    }

    // 播放或暂停进度条
    changePlayStatus(status?: boolean) {
        let nextStatus = !this.playStatus;
        if (status !== undefined) {
            nextStatus = status;
        }
        if (this.playStatus === nextStatus || this.taskTimeInfo.finish) {
            return;
        }
        this.playStatus = nextStatus;
        if (this.playStatus) {
            if (this.taskTimeInfo.rafId) {
                window.cancelAnimationFrame(this.taskTimeInfo.rafId);
                this.taskTimeInfo.rafId = null;
            }
            this.playHistoryTask();
        } else {
            this.tracePause();
            this.videoPlay(this.playStatus);
            this.tracePlay(this.playStatus);
        }
    }

    // 视频播放
    videoPlay(status: boolean) {
        if (this.videoAndTraceParams.videoPlaying === status) {
            return;
        }
        const videoContain = <HTMLVideoElement>this.$refs.videoRef;
        const videoPlayer = <Hls>this.videoPlayInfo.player;
        if (!videoContain || !videoPlayer) {
            return;
        }

        this.videoAndTraceParams.videoPlaying = status;
        if (status) {
            videoContain.playbackRate = this.playSpeed;
            videoContain.play();
        } else {
            videoContain.pause();
        }
    }

    // 轨迹播放
    tracePlay(status: boolean) {
        if (!this.hasAddTrace) {
            return;
        }
        this.videoAndTraceParams.tracePlaying = status;
        const params = {
            shouldAnimate: status, // 动画是否开始，或者停止;不播放动画，根据视频进度来移动位置
            id: this.layerName, // 图层id
            multiplier: this.playSpeed
        };
        this.emap.traceOperation(null, params);
    }

    playHistoryTask() {
        const nowTimestamp = new Date().getTime();
        const { startTimestamp, timeLength, endTimestamp, preTimestamp } = this.taskTimeInfo;
        if (preTimestamp === 0) {
            if (timeLength === 0) {
                return;
            }
            const percentage = this.historyTraceTime / 1000;
            const currentTime = Math.floor(timeLength * percentage); // 当前播放进度
            const nowTraceTimestamp = startTimestamp + currentTime; // 当前轨迹上的时刻
            this.taskTimeInfo.preTimestamp = nowTimestamp;
            this.taskTimeInfo.preTraceTimestamp = nowTraceTimestamp;
            this.updateTracetime(nowTraceTimestamp, true); // 开始播放轨迹
            const changeVideo = this.updateVideotime(nowTraceTimestamp, { play: true, setTime: true }); // 开始播放视频
            if (changeVideo) {
                return;
            }
        } else {
            const speed = this.playSpeed;
            const { preTimestamp, preTraceTimestamp } = this.taskTimeInfo;
            const timestampInterval = nowTimestamp - preTimestamp;
            const nowVideoTimestamp = preTraceTimestamp + timestampInterval * speed;
            const sliderPresent = (nowVideoTimestamp - startTimestamp) / timeLength;
            const currentHT = formatValue(Math.floor(sliderPresent * 1000), 0, 1000);
            this.historyTraceTime = currentHT;
            this.taskTimeInfo.preTimestamp = nowTimestamp;
            this.taskTimeInfo.preTraceTimestamp = nowVideoTimestamp;
            if (nowVideoTimestamp >= endTimestamp) {
                this.changePlayStatus(false); // 播放完成暂停
                this.taskTimeInfo.finish = true;
                return;
            }
            this.updateTracetime(nowVideoTimestamp);
            const changeVideo = this.updateVideotime(nowVideoTimestamp);
            if (changeVideo) {
                return;
            }
        }
        this.taskTimeInfo.rafId = window.requestAnimationFrame(() => {
            this.playHistoryTask();
        });
    }

    // 暂停轨迹播放
    tracePause() {
        this.playStatus = false;
        this.taskTimeInfo.preTimestamp = 0;
        this.taskTimeInfo.preTraceTimestamp = 0;
        const rafId = this.taskTimeInfo.rafId;
        if (rafId) {
            window.cancelAnimationFrame(rafId);
            this.taskTimeInfo.rafId = null;
        }
    }

    historyUavStatusPlay(time: string) {
        const tracePoint = this.traceInfoObject.tracePoint;
        if (tracePoint.length === 0) {
            return;
        }
        const traceStartTime = this.traceInfoObject.startTime;
        let pointIndex = 0;
        if (time > traceStartTime) {
            const startTimeStamp = Date.parse(traceStartTime) / 1000;
            const endTimeStamp = Date.parse(time) / 1000;
            const traceIndex = Math.floor(endTimeStamp - startTimeStamp);
            pointIndex = traceIndex;
            if (pointIndex >= tracePoint.length) {
                pointIndex = tracePoint.length - 1;
            }
        }
        this.traceInfoObject.currentPoint = tracePoint[pointIndex];
        this.updateUavInfoByTrace(tracePoint[pointIndex], pointIndex);
    }

    // 更改当前无人机状态
    updateUavInfoByTrace(info: TracePoint, pointIndex: number) {
        if (this.lastCossPointIndex === pointIndex) {
            return;
        }
        const point: TarceExten = {
            homeDistance: info.homeDistance,
            verticalSpeed: info.verticalSpeed,
            horizontalSpeed: info.horizontalSpeed,
            rtkNumber: info.rtkNumber,
            batteryPercent: info.batteryCapacityPercent,
            height: info.height,
            elevation: info.elevation,
            windSpeed: info.windSpeed,
            time: info.createTime,
            mileage: info.mileage,
            takeUpTime: computeTime(this.traceComputeInfo.startTimestamp, new Date(info.createTime).getTime())
        };
        const status = info.modeCode;
        const statusText = uavStatus[status] || unknownStatus;
        point.statusText = statusText;
        point.deviceName = this.deviceDetailInfo.nickName;
        this.currentUavInfo.deviceName = point.deviceName;
        this.currentUavInfo.statusLbael = statusText.label;
        this.currentUavInfo.timeInfo = point.time || "-";
        this.setFieldValue(point);
        if (info.cropsPoint) {
            this.posListenerBack({ point: info.cropsPoint });
        }
        this.lastCossPointIndex = pointIndex;
    }

    // 实时无人机状态更改
    preUavLocation = { latitude: 0, longitude: 0, height: 0 };
    preStatus = 0;
    updateUavInfoByUav(info: UavCurrentStatus) {
        if (!info.dateTime) {
            console.warn(info.dateTime);
            return;
        }
        const time = formatDayTime(info.dateTime);
        const point: TarceExten = {
            homeDistance: info.homeDistance,
            verticalSpeed: info.verticalSpeed,
            horizontalSpeed: info.horizontalSpeed,
            rtkNumber: info.rtkNumber,
            batteryPercent: info.capacityPercent,
            height: info.height,
            elevation: info.elevation,
            windSpeed: info.windSpeed,
            time,
            mileage: this.traceComputeInfo.mileage,
            takeUpTime: this.traceComputeInfo.takeUpTime
        };
        const status = info.modeCode;
        const statusText = uavStatus[status] || unknownStatus;
        point.statusText = statusText;
        point.deviceName = this.deviceDetailInfo.nickName;
        this.currentUavInfo.deviceName = point.deviceName;
        this.currentUavInfo.statusLbael = statusText.label;
        this.currentUavInfo.timeInfo = point.time || "-";
        this.setFieldValue(point);

        const longitude = info.longitude || 0;
        const latitude = info.latitude || 0;
        const height = Math.max(info.height - this.routeLineHeightInfo.startHeight, 0);
        if (time && longitude > 0 && latitude > 0) {
            // if (longitude === this.preUavLocation.longitude && latitude === this.preUavLocation.latitude && height === this.preUavLocation.height) {
            //     return;
            // }
            const tracePoint = {
                latitude,
                longitude,
                height,
                createTime: time
            };

            const nowTime = new Date(time).getTime();
            const length = computeLength(this.preUavLocation, tracePoint);
            this.traceComputeInfo.mileage = this.traceComputeInfo.mileage + length;
            this.traceComputeInfo.takeUpTime = computeTime(this.traceComputeInfo.startTimestamp, nowTime);
            point.mileage = this.traceComputeInfo.mileage;
            point.takeUpTime = this.traceComputeInfo.takeUpTime;
            this.setFieldValue(point);
            this.preUavLocation = tracePoint;
            this.drawTrace([tracePoint]);
            this.traceInfoObject.uavCurrentPoints.push(info);
            if (this.preStatus === 0 && status !== 0) {
                if (!this.traceComputeInfo.startTimestamp) {
                    this.traceComputeInfo.startTimestamp = nowTime;
                }
                this.traceInfoObject.hasSyncTime = true;
                this.moveTrace(time);
            } else if (this.currentTickTime) {
                const nowTimestamp = nowTime / 1000;
                const traceTimestamp = new Date(this.currentTickTime).getTime() / 1000;
                const ts = Math.abs(nowTimestamp - traceTimestamp);
                if (ts > 5) {
                    this.traceInfoObject.hasSyncTime = true;
                    this.moveTrace(time);
                }
            }
            this.preStatus = status;
        }
    }

    setFieldValue(uavInfo: TarceExten) {
        if (!this.showInfoPanel) {
            return;
        }
        this.infoFields.forEach(item => {
            if (!uavInfo) {
                return;
            }
            let value = uavInfo[item.key as keyof TarceExten];
            if (isNil(value) || value === "") {
                value = "-";
            } else {
                if (item.accuracy) {
                    value = Number(value).toFixed(<number>item.accuracy);
                }
            }
            item.value = <string>value;
        });
    }

    async initTrace() {
        if (!this.taskInfo) {
            this.$message.warn("缺少架次信息", 1);
            return;
        }
        const task = this.taskInfo;
        const status = Number(task.status);
        if (task.fileId) {
            await this.getRoutePoint();
        }
        switch (status) {
            case 1:
            case 4:
            case 7: {
                // 待执行
                this.historyTrace = false;
                this.creatWebSoket();
                this.$nextTick(() => {
                    this.playFlvVideo();
                });
                break;
            }
            case 2:
            case 6: {
                // 执行中-查看航线-查询已有轨迹点-查询实时位置
                this.historyTrace = false;
                await this.getTrace(); // 查看已有轨迹
                this.creatWebSoket();
                this.$nextTick(() => {
                    this.playFlvVideo();
                });
                break;
            }
            case 3:
            case 5:
            case 8:
            case 9: {
                // 已完成-播放历史轨迹
                this.historyTrace = true;
                this.initTarceTimes();
                await this.queryVideoTimes();
                await this.getTrace();
                this.$nextTick(() => {
                    this.palyHlstoryVideo();
                });
                break;
            }
            default: {
                // 取消、失败、未知状态
                this.historyTrace = true;
                break;
            }
        }
        this.finish();
    }

    @Emit("finish")
    finish() {
        return true;
    }

    @Emit("close")
    close() {
        return false;
    }

    @Emit("statusChange")
    statusChange(type: string, value: string | boolean) {
        return { type, value };
    }
    // 初始化直播地址
    async setLiveParams(deviceSn: string, info: UavBySnInfo) {
        this.deviceDetailInfo.sn = info.childSn || deviceSn;
        this.deviceDetailInfo.deviceCode = info.deviceCode || "";
        if (deviceSn === this.deviceDetailInfo.sn) {
            // 单兵
            this.deviceDetailInfo.nickName = info.droneNickName || "-";
        } else {
            this.deviceDetailInfo.nickName = info.dockNickName || "-";
        }
        this.flvtypeSize = 0;
        const url = this.backendServer.flvUrl;
        const aiurl = this.backendServer.aiUrl || url;
        if (info.firmType && info.firmType !== 0) {
            if (deviceSn) {
                const liveUrlDock = ((await Services.getVideoStream(deviceSn)) as unknown) as VideoPreviewProps;
                this.deviceDetailInfo.dockFlvUrl = liveUrlDock.result[0].url;
            }
            const liveUrlUav = ((await Services.getVideoStream(this.deviceDetailInfo.sn)) as unknown) as VideoPreviewProps;
            this.deviceDetailInfo.flvUrl = liveUrlUav.result[0].url;
        } else if (url) {
            const uavSuffix = this.deviceDetailInfo.payloadIndex;
            if (uavSuffix) {
                const videoSn = `${this.deviceDetailInfo.sn}-${uavSuffix}`;
                this.deviceDetailInfo.flvUrl = url.replace("{sn}", videoSn);
                this.flvtypeSize++;
            }
            const dockPayloadIndex = this.deviceDetailInfo.dockPayloadIndex;
            if (dockPayloadIndex) {
                const videoSn = `${deviceSn}-${dockPayloadIndex}`;
                this.deviceDetailInfo.dockFlvUrl = url.replace("{sn}", videoSn);
                this.flvtypeSize++;
                this.flvVideoType = "dock";
            }
        }
        if (this.deviceDetailInfo.deviceCode) {
            this.deviceDetailInfo.aiFlvUrl = aiurl.replace("{sn}", this.deviceDetailInfo.deviceCode);
            this.flvtypeSize++;
        }
        if (!this.flvVideoType) {
            this.flvVideoType = "uav";
        }
    }

    // 获取设备信息
    async getUavSn(init = true) {
        if (!this.taskInfo || !this.taskInfo.sn) {
            return;
        }
        const sn = this.taskInfo.sn;
        const result = <any>await Services.getDockUavList({});
        if (result.hasError) {
            return;
        }
        const dock = (<DeviceListInfo[]>result.result)?.find(item => item.deviceSn === this.taskInfo.sn);
        if (dock) {
            if (dock.firmType === 0) {
                const result = <any>await Services.getUavSnByParantSn(sn);
                if (result.hasError) {
                    return;
                }
                const res = <UavBySnInfo>result.result;
                this.deviceDetailInfo.payloadIndex = res.dronePayloadIndex || "";
                this.deviceDetailInfo.dockPayloadIndex = res.dockPayloadIndex || "";
            }
            const uav = dock.uavs.find(item => item.deviceSn === this.taskInfo.childSn);
            const data = {
                deviceCode: uav?.deviceCode ?? "",
                childSn: this.taskInfo.childSn ?? "",
                droneName: uav?.deviceName ?? "",
                droneNickName: uav?.nickName ?? "",
                dockName: dock.deviceName ?? "", // 机场名称
                dockNickName: dock.nickName ?? "", // 机场昵称
                firmType: dock.firmType
            };
            await this.setLiveParams(sn, data);
        }
        if (init) {
            this.initTrace();
        }
    }

    setHisTory() {
        if (!this.taskInfo || !this.taskInfo.status) {
            return;
        }
        const status = Number(this.taskInfo.status);
        if (status === 1 || status === 2) {
            this.historyTrace = false;
            return;
        }

        this.historyTrace = true;
    }

    closeWebSockte() {
        if (this.webSocketCache) {
            this.webSocketCache.unregisterDeviceOs(this.deviceDetailInfo.sn);
        }
    }

    clearAllLayer() {
        this.clearTrace();
        clearWayLine(this.emap, this.wayLineLayerName);
        for (const [key, value] of Object.entries(this.mapLayerName)) {
            this.emap.clearLayer(value);
        }
    }

    changeFlvType(type: string, external = false) {
        if (this.flvVideoType === type) {
            return;
        }
        this.flvVideoType = type;
        this.destroyFlv();
        this.playFlvVideo();
        if (!external) {
            this.statusChange("flvType", type);
        }
    }

    showFrustum(position: { longitude: number; latitude: number; height: number }, time: string) {
        if (this.preCameraTime === time) {
            return;
        }
        if (!this.historyTrace) {
            this.queryCurrentPoint(time);
        }
        const { currentPoint } = this.traceInfoObject;
        if (!position || !this.emap || !currentPoint) {
            return;
        }
        this.preCameraTime = time;
        const { longitude, latitude, height } = position;
        const { gimbalPitch, attitudeHead } = currentPoint;
        if (isNil(attitudeHead) || isNil(gimbalPitch)) {
            console.log("缺失相机姿态");
            return;
        }
        if (!this.hasInitFrustum && this.$refs.videoRef) {
            const fsoptions = {
                id: this.mapLayerName.frustumlayer,
                optType: "add",
                longitude,
                latitude,
                height,
                heading: attitudeHead,
                pitch: gimbalPitch,
                groundPlaneSettings: {
                    videoElement: this.$refs.videoRef,
                    videoVisible: false,
                    enabled: true, // 历史轨迹不展示
                    updateFrameNum: 1
                },
                ...getFrustumParams()
            };
            this.hasInitFrustum = true;
            this.emap.frustumOperation(fsoptions);
            setTimeout(() => {
                this.controlVideoGorund(this.frustumParams.videoProjection);
                this.changeFlyModel(this.frustumParams.currentFlyModel);
            }, 500);
        } else {
            const fsoptions = {
                id: this.mapLayerName.frustumlayer,
                optType: "set",
                heading: attitudeHead,
                pitch: gimbalPitch,
                longitude,
                latitude,
                height
            };
            this.emap.frustumOperation(fsoptions);
        }
    }

    closeFrustum = () => {
        const fsoptions = {
            id: this.mapLayerName.frustumlayer,
            optType: "remove"
        };
        this.emap.frustumOperation(fsoptions);
        this.hasInitFrustum = false;
    };

    // 实时轨迹根据时间查询当前点
    queryCurrentPoint(time: string) {
        const { uavCurrentPoints, currentIndex } = this.traceInfoObject;
        if (currentIndex >= uavCurrentPoints.length) {
            return;
        }

        const trcaeTime = Date.parse(time);
        let query = true;
        let curIndex = currentIndex;
        while (query) {
            const nowPoint = uavCurrentPoints[curIndex];
            const nextIndex = curIndex + 1;
            if (nextIndex >= uavCurrentPoints.length) {
                query = false;
                this.traceInfoObject.currentPoint = nowPoint;
                return;
            }
            const nextPoint = uavCurrentPoints[nextIndex];
            const nextTime = Date.parse(nextPoint.dateTime);
            if (nextTime > trcaeTime) {
                query = false;
                this.traceInfoObject.currentPoint = nowPoint;
                this.traceInfoObject.currentIndex = curIndex;
                return;
            }
            curIndex++;
        }
    }

    @Watch("frustumParams", { deep: true, immediate: false })
    onCardData(nv: any) {
        this.commonControl(nv);
    }

    // 通用控制视锥
    commonControl(nv: any) {
        if (nv.videoProjection !== this.frustumParamsCache.videoProjection) {
            this.controlVideoGorund(this.frustumParams.videoProjection);
        }
        if (nv.currentFlyModel !== this.frustumParamsCache.currentFlyModel) {
            this.changeFlyModel(this.frustumParams.currentFlyModel);
        }
        if (nv.flvVideoType !== this.frustumParamsCache.flvVideoType) {
            this.changeFlvType(this.frustumParams.flvVideoType, true);
        }
        this.frustumParamsCache = cloneDeep(this.frustumParams);
    }

    // 控制是否显示贴地视频
    controlVideoGorund(b: boolean) {
        if (this.videoProjection === b || typeof b !== "boolean") {
            return;
        }
        this.videoProjection = b;
        const fsoptions = {
            id: this.mapLayerName.frustumlayer,
            optType: "set",
            videoVisible: b
        };
        this.emap.frustumOperation(fsoptions);
    }

    changeFlyModel(type: string) {
        if (type === this.currentFlyModel) {
            return;
        }
        this.currentFlyModel = type;
        const f = type === "follow";
        const fsoptions = {
            id: this.mapLayerName.frustumlayer,
            optType: "set",
            linkEnabled: f
        };
        this.emap.frustumOperation(fsoptions);
    }

    videoFullScreen() {
        this.videoFull = !this.videoFull;
        this.statusChange("videoFull", this.videoFull);
        const videodiv: any = this.$refs.xkVideoMap;
        const videoContain: any = this.$refs.xkVideoContain;
        const mapContain = document.getElementById("map-contain-main");
        const map = document.getElementById("map-3d");
        const tracePlayerDiv = this.params.parantDiv;
        if (!mapContain || !map || !videoContain || !videodiv || !tracePlayerDiv) {
            return;
        }

        if (this.videoFull) {
            const offsetTop = tracePlayerDiv.offsetTop;
            const offsetLeft = tracePlayerDiv.offsetLeft;
            this.mapStyleCache.position = map.style.position || "";
            this.mapStyleCache.top = map.style.top || "";
            this.mapStyleCache.left = map.style.left || "";
            this.mapStyleCache.width = map.style.width || "";
            this.mapStyleCache.height = map.style.height || "";
            this.mapStyleCache.zIndex = map.style.zIndex || "";
            map.style.position = "absolute";
            map.style.top = offsetTop + 30 + "px";
            map.style.left = offsetLeft + 12 + "px";
            map.style.width = videoContain.offsetWidth + "px";
            map.style.height = videoContain.offsetHeight + "px";
            map.style.zIndex = "100";
            mapContain.appendChild(videoContain);
            this.elemntToFix(tracePlayerDiv, mapContain);
            this.changeToFollow(true);
        } else {
            videodiv.appendChild(videoContain);
            for (const key in this.mapStyleCache) {
                this.setStyleProperty(map, key, this.mapStyleCache[key]);
            }
            map.style.zIndex = "unset";
            this.changeToFollow(false);
        }
    }

    // 小窗口开启跟随模式，还原恢复
    changeToFollow(follow: boolean) {
        if (this.currentFlyModel === "follow") {
            return;
        }
        const fsoptions = {
            id: this.mapLayerName.frustumlayer,
            optType: "set",
            linkEnabled: follow
        };
        this.emap.frustumOperation(fsoptions);
    }

    setStyleProperty(element: any, field: string, value: string) {
        if (value) {
            element.style.position = value;
        } else {
            element.style.removeProperty(field);
        }
    }

    // 将部分样式设置成fix
    elemntToFix(tracePlayerDiv: any, mapContain: any) {
        if (this.hasFirstFull) {
            return;
        }
        const iconDiv: any = this.$refs.xkChangeIcon;
        const offsetTop = tracePlayerDiv.offsetTop;
        const offsetLeft = tracePlayerDiv.offsetLeft;
        const offsetWidth = tracePlayerDiv.offsetWidth;
        if (iconDiv) {
            mapContain.appendChild(iconDiv);
            iconDiv.style.position = "absolute";
            iconDiv.style.top = offsetTop + 35 + "px";
            iconDiv.style.left = offsetLeft + offsetWidth - 37 + "px";
            iconDiv.style.zIndex = "101";
            this.hasFirstFull = true;
        }
    }

    // 退出时如果全屏地图复原
    resetMap() {
        if (!this.hasFirstFull) {
            return;
        }
        if (this.videoFull) {
            const map = document.getElementById("map-3d");
            if (map) {
                for (const key in this.mapStyleCache) {
                    this.setStyleProperty(map, key, this.mapStyleCache[key]);
                }
                map.style.zIndex = "unset";
            }
        }

        const mapContain = document.getElementById("map-contain-main");
        const videoContain: any = this.$refs.xkVideoContain;
        const iconDiv: any = this.$refs.xkChangeIcon;
        if (!mapContain) {
            return;
        }
        if (this.videoFull && videoContain) {
            mapContain.removeChild(videoContain);
        }
        if (iconDiv) {
            mapContain.removeChild(iconDiv);
        }
    }

    destroyVideo() {
        this.destroyFlv();
        this.destroyHls(true);
    }

    mounted() {
        this.frustumParamsCache = cloneDeep(this.frustumParams);
        if (this.taskInfo) {
            this.setHisTory();
            this.getUavSn();
        }
    }

    beforeDestroy() {
        this.clearAllLayer();
        // this.closeWebSockte();
        this.destroyVideo();
        this.closeFrustum();
        if (this.historyTrace) {
            this.tracePause();
        }
        this.resetMap();
    }
}
