import { reactive } from "vue";
import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { KeyPoint } from "../utils/interface";
import { PanelInterface, QueryHistoryTrace, TracePoint, TraceLayer } from "@/components/xuanzang-map-2d/layers/trace/utils/interface";
import { KeyPointList } from "./key-point-list";
import "./index.scss";
import { message } from "ant-design-vue";
import VueDraggableResizable from "vue-draggable-resizable";
import "vue-draggable-resizable/dist/VueDraggableResizable.css";
import { getTextLength, showText } from "../utils/deal-data";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
    components: { KeyPointList, VueDraggableResizable }
};

@WithRender
@Component(componentOpts)
export class TrackPlayer extends Vue {
    @Prop({ default: "" })
    public id!: string;

    @Prop({})
    public emap!: any;

    @Prop({ default: "" })
    public objectName!: string;

    @Prop({ type: Array, required: true })
    public traceData!: TracePoint[];

    @Prop({ type: Array, required: true })
    public traceStatistics!: PanelInterface[];

    @Prop({ default: () => ({}) })
    public commonConfig!: any;

    @Prop({ default: () => ({}) })
    public advancedConfig!: any;

    @Prop({})
    public close!: Function;

    public panelData = reactive({
        personName: this.objectName || "速度图",
        visible: false,
        addressInfo: [
            {
                address: "",
                time: "",
                iconUrl: "",
                showToolTip: false
            },
            {
                address: "",
                time: "",
                iconUrl: "",
                showToolTip: false
            }
        ]
    });

    public positionData: PanelInterface[] = [];
    public keyPointData: KeyPoint[] = [];
    keyPointDataPanel = false; // 显示关键点面板
    public dataLength = 0;
    public options: Partial<QueryHistoryTrace> = {};
    public animationTimeOptions = [
        { value: 5, label: "5秒" },
        { value: 10, label: "10秒" },
        { value: 15, label: "15秒" }
    ];
    public animationPlaying = false;
    public animationPaused = false;
    public progressEnabled = false;
    public progressIndex = 0;
    private progressTimer: number | null = null;
    private autoPlayTimer: ReturnType<typeof setTimeout> | null = null;
    public mapLoading = false;
    public showDataPanel = false;
    public showPoint = true; // 显示轨迹点
    public showHeatPoint = false; // 显示热力图
    public disableControls = false;

    public viewState: boolean = false;
    layer: TraceLayer | null = null;
    private traceVersion = 0;
    private traceTask: Promise<void> = Promise.resolve();
    private disposed = false;
    private cleared = false;
    animationTime = this.commonConfig?.playTime ?? 10;
    dragPanelHeight: number = 110;
    dragPanelWidth: number = 280;
    // 0:正常点 100:最小速度点 101:最大速度点
    private static readonly NORMAL_TYPES = new Set([0, 100, 101]);
    private static readonly SPEED_KEY_TYPES = new Set([100, 101]);

    getTextLength = getTextLength;
    showText = showText;

    @Watch("traceData", { immediate: true, deep: true })
    onData(nv: TracePoint[]) {
        this.getKeyPointData();
        this.showTrace(nv, this.traceStatistics);
    }

    @Watch("objectName", { immediate: true })
    onObjectName(name: string) {
        this.panelData.personName = name || "速度图";
    }

    public get style() {
        return this.commonConfig?.style ?? {};
    }

    public get keyStyle() {
        return this.commonConfig?.keyStyle ?? {};
    }

    public get showKeyPointList() {
        return this.commonConfig?.showKeyPointList;
    }

    public get arrow() {
        return this.commonConfig?.arrow;
    }

    public async showTracePoint() {
        try {
            await Promise.resolve(this.emap.excuteTraceMethod("showPoint", [this.showPoint]));
        } catch (error) {
            this.showPoint = !this.showPoint;
            message.error("轨迹点切换失败");
        }
    }

    public async showHeatMapFunc() {
        try {
            await Promise.resolve(this.emap.excuteTraceMethod("showHeatMapFunc", [this.showHeatPoint]));
        } catch (error) {
            this.showHeatPoint = !this.showHeatPoint;
            message.error("热力图切换失败");
        }
    }

    getKeyPointData() {
        this.keyPointData = [];
        // 普通点 最大最小速度点
        const normalType = [0, 100, 101];
        this.traceData?.forEach((point: TracePoint, index: number) => {
            if (!normalType.includes(point.keyPointType)) {
                this.keyPointData.unshift({
                    type: point.keyPointType,
                    index,
                    time: point.stateTime
                });
            }
        });
    }

    showKeyPointPanel(pointType: string, visible: boolean) {
        if (pointType !== "keyPointNum") return;

        if (this.showKeyPointList) {
            this.keyPointDataPanel = visible;
        }
    }
    private stopAutoPlayTimer() {
        if (this.autoPlayTimer !== null) clearTimeout(this.autoPlayTimer);
        this.autoPlayTimer = null;
    }

    private stopProgressTimer() {
        if (this.progressTimer !== null) window.clearInterval(this.progressTimer);
        this.progressTimer = null;
    }

    private startProgressTimer(version: number) {
        this.stopProgressTimer();
        if (!this.progressEnabled) return;
        this.progressTimer = window.setInterval(async () => {
            try {
                const index = await Promise.resolve(this.emap.excuteTraceMethod("getProperties", ["currentIndex"]));
                if (version === this.traceVersion && this.animationPlaying && typeof index === "number" && Number.isFinite(index)) {
                    this.progressIndex = Math.max(0, Math.min(this.traceData.length - 1, index));
                }
            } catch (error) {
                this.stopProgressTimer();
            }
        }, 250);
    }

    progressTip(index: number) {
        return this.traceData[Math.round(index)]?.stateTime || "";
    }

    async pauseTraceAnimation() {
        if (!this.animationPlaying) return false;
        const version = this.traceVersion;
        try {
            const paused = await Promise.resolve(this.emap.excuteTraceMethod("pause", []));
            if (version !== this.traceVersion || this.disposed) return false;
            if (paused === false) throw new Error("pause failed");
            this.animationPlaying = false;
            this.animationPaused = true;
            this.disableControls = false;
            this.stopProgressTimer();
            return true;
        } catch (error) {
            if (version === this.traceVersion && !this.disposed) message.error("轨迹暂停失败");
            return false;
        }
    }

    async seekTrace(index: number) {
        if (!this.progressEnabled || !this.layer || this.mapLoading) return;
        const version = this.traceVersion;
        if (this.animationPlaying && !(await this.pauseTraceAnimation())) return;
        if (version !== this.traceVersion || this.disposed) return;
        const target = Math.max(0, Math.min(this.traceData.length - 1, Math.round(index)));
        try {
            const moved = await Promise.resolve(this.emap.excuteTraceMethod("setRun", [this.traceData[target].stateTime]));
            if (version !== this.traceVersion || this.disposed) return;
            if (moved === false) throw new Error("setRun failed");
            this.progressIndex = target;
            this.animationPaused = true;
        } catch (error) {
            if (version === this.traceVersion && !this.disposed) message.error("轨迹定位失败");
        }
    }

    async playTraceAnimation() {
        if (!this.layer || this.mapLoading || this.disableControls) {
            message.warn("无轨迹数据");
            return;
        }
        const version = this.traceVersion;
        this.disableControls = true;
        try {
            const frameCount = Number(await Promise.resolve(this.emap.excuteTraceMethod("getProperties", ["totalAnimationFrame"])));
            if (version !== this.traceVersion || this.disposed) return;
            if (!Number.isFinite(frameCount) || frameCount <= 0) {
                message.warn("当前轨迹无法播放");
                return;
            }
            const perFrameTime = (Number(this.animationTime) * 1000) / frameCount;
            if (!Number.isFinite(perFrameTime) || perFrameTime <= 0) {
                message.warn("播放时长无效");
                return;
            }
            const speedSet = await Promise.resolve(this.emap.excuteTraceMethod("setSpeed", [perFrameTime]));
            if (version !== this.traceVersion || this.disposed) return;
            if (speedSet === false) throw new Error("setSpeed failed");
            this.animationPlaying = true;
            this.animationPaused = false;
            const started = await Promise.resolve(
                this.emap.excuteTraceMethod("start", [
                    "notMouseHandler",
                    (params: string) => {
                        if (version === this.traceVersion && !this.disposed) this.playCallback(params);
                    }
                ])
            );
            if (version !== this.traceVersion || this.disposed) return;
            if (started === false) throw new Error("start failed");
            if (this.animationPlaying) this.startProgressTimer(version);
        } catch (error) {
            if (version === this.traceVersion && !this.disposed) {
                this.animationPlaying = false;
                this.animationPaused = false;
                this.stopProgressTimer();
                message.error("轨迹播放失败");
            }
        } finally {
            if (version === this.traceVersion && !this.disposed && !this.animationPlaying) this.disableControls = false;
        }
    }

    playCallback(params: string) {
        if (params === "runCallback") {
            this.animationPlaying = false;
            this.animationPaused = false;
            this.progressIndex = Math.max(0, this.traceData.length - 1);
            this.stopProgressTimer();
            if (this.positionData.length) {
                this.showDataPanel = true;
            }
            this.disableControls = false;
        }
    }

    showTrackPlayerPanel(visible: boolean) {
        this.$emit("show-track-player-panel", visible);
    }

    showTrace(traceData: TracePoint[], traceStatistics: PanelInterface[]) {
        if (!traceData?.length) {
            this.clear();
            return;
        }
        this.cleared = false;
        const version = ++this.traceVersion;
        this.layer = null;
        this.mapLoading = true;
        this.animationPlaying = false;
        this.animationPaused = false;
        this.progressEnabled = false;
        this.progressIndex = 0;
        this.stopProgressTimer();
        this.stopAutoPlayTimer();
        this.disableControls = true;
        this.showDataPanel = traceData.length === 1;
        this.keyPointDataPanel = false;
        this.positionData = traceStatistics || [];
        this.showTrackPlayerPanel(true);
        this.updatePanelData(traceData);
        this.traceTask = this.traceTask
            .catch(() => undefined)
            .then(async () => {
                if (version !== this.traceVersion || this.disposed) return;
                let callbackLayer: TraceLayer | undefined;
                let resolveCallback!: (layer: TraceLayer) => void;
                const callbackReady = new Promise<TraceLayer>(resolve => {
                    resolveCallback = resolve;
                });
                const optimizeParams = { arrow: this.arrow, drawlinewidth: 0.5, drawlinezoom: 0.5 };
                const result = this.emap.showTraceGradientLayer(traceData, optimizeParams, (layer: TraceLayer) => {
                    callbackLayer = layer;
                    resolveCallback(layer);
                });
                const returnedLayer = await Promise.resolve(result);
                // mapv22 无返回值，必须等待真实创建回调，后续清理和重绘才能安全执行。
                const layer = callbackLayer || returnedLayer || (await callbackReady);
                if (version !== this.traceVersion || this.disposed) return;
                this.layer = layer;
                if (!this.layer) throw new Error("trace layer missing");
                await Promise.resolve(this.emap.excuteTraceMethod("showPoint", [this.showPoint]));
                if (this.showHeatPoint) await Promise.resolve(this.emap.excuteTraceMethod("showHeatMapFunc", [true]));
                const currentIndex = await Promise.resolve(this.emap.excuteTraceMethod("getProperties", ["currentIndex"]));
                if (version !== this.traceVersion || this.disposed) return;
                this.progressEnabled = traceData.length > 1 && typeof currentIndex === "number" && Number.isFinite(currentIndex);
                this.mapLoading = false;
                this.disableControls = false;
                // Preserve autoplay after the layer and its icons finish loading.
                this.autoPlayTimer = setTimeout(() => {
                    this.autoPlayTimer = null;
                    if (version === this.traceVersion && !this.disposed) this.playTraceAnimation();
                }, 3000);
            })
            .catch(async () => {
                if (version !== this.traceVersion || this.disposed) return;
                try {
                    await this.releaseTraceLayer();
                } catch (error) {
                    // The failed layer has no usable controls; keep the UI reset.
                }
                this.layer = null;
                this.mapLoading = false;
                this.disableControls = false;
                this.animationPlaying = false;
                this.animationPaused = false;
                this.progressEnabled = false;
                message.error("轨迹加载失败");
            });
    }

    calAddressLength(address: string) {
        const length = address.split("").length;
        return length * 14;
    }

    getIconUrl(isStart: boolean) {
        return isStart ? require("./assets/resource/start.png") : require("./assets/resource/end.png");
    }

    createPointInfo(point: TracePoint, isStart: boolean) {
        return {
            address: point.address,
            time: point.stateTime,
            iconUrl: this.getIconUrl(isStart),
            showToolTip: this.calAddressLength(point.address) > 246
        };
    }

    updatePanelData(data: TracePoint[]) {
        if (!data?.length) {
            return;
        }

        const startPoint = data[0];
        const endPoint = data[data.length - 1];
        this.panelData.visible = true;
        this.panelData.addressInfo.splice(0, 1, this.createPointInfo(startPoint, true));
        this.panelData.addressInfo.splice(1, 1, this.createPointInfo(endPoint, false));
    }

    private async releaseTraceLayer() {
        if (!this.emap?.excuteTraceMethod) return;
        if (this.emap.baseInfo?.mapEngineVersion === "mapv26" && typeof this.emap.removeTraceGradientLayer === "function") {
            await Promise.resolve(this.emap.removeTraceGradientLayer());
            return;
        }
        await Promise.resolve(this.emap.excuteTraceMethod("clear", []));
        if (this.showHeatPoint) await Promise.resolve(this.emap.excuteTraceMethod("showHeatMapFunc", [false]));
        await Promise.resolve(this.emap.excuteTraceMethod("showPoint", [false]));
    }

    clear() {
        if (this.cleared) return;
        this.cleared = true;
        ++this.traceVersion;
        this.layer = null;
        this.mapLoading = false;
        this.animationPlaying = false;
        this.animationPaused = false;
        this.progressEnabled = false;
        this.progressIndex = 0;
        this.stopProgressTimer();
        this.stopAutoPlayTimer();
        this.disableControls = false;
        this.showDataPanel = false;
        this.keyPointDataPanel = false;
        this.panelData.visible = false;
        this.positionData = [];
        this.traceTask = this.traceTask
            .catch(() => undefined)
            .then(async () => {
                await this.releaseTraceLayer();
            })
            .catch(() => undefined);
    }

    public closeTracePanel() {
        this.close();
        this.clear();
    }

    public mounted() {}

    public created() {}

    public beforeDestroy() {
        if (!this.disposed) {
            this.clear();
            this.disposed = true;
        }
    }
}
