import { Mixins, Component, Prop, Watch } from "vue-property-decorator";
import { filter, forEach, mergeWith } from "lodash-es";
import { getInteraction, getmappingPara, getstringifyPara } from "@/common/utils/function";
import { getMeasureDistanceStateEvent, getMeasureDistanceToggleEvent } from "@/common/utils/measure-distance-events";
import { InteractWithLayerOptions } from "@/components/map-3d/layer-menu/common/utils/interface";
import MapLayerBase from "@/common/mixins/mapLayerBase";
import { getConfigs } from "./utils/get-config";
import settings from "./config/settings.json";
import interaction from "../draw-geometry/config/interaction.json";
import data from "./config/data.json";
import "./index.scss";

interface WorldPosition {
    x: number;
    y: number;
    z: number;
}

interface ScreenPosition {
    x: number;
    y: number;
}

interface MeasurePoint {
    id: string;
    longitude: number;
    latitude: number;
    height: number;
    world: WorldPosition;
    screen: ScreenPosition | null;
    clickedAt: number;
}

interface MeasureSegment {
    id: string;
    startPointId: string;
    endPointId: string;
    distance: number;
    cumulativeDistance: number;
    labelVisible: boolean;
}

interface LabelRecord {
    handle: any;
    element: HTMLElement;
}

type MeasureState = "idle" | "drawing" | "retained";

interface MeasurementRecord {
    id: string;
    state: Exclude<MeasureState, "idle">;
    points: MeasurePoint[];
    segments: MeasureSegment[];
    totalDistance: number;
    totalLabelVisible: boolean;
}

interface ConfigRenderFlags {
    lines: boolean;
    markers: boolean;
    labels: boolean;
}

const DOUBLE_CLICK_INTERVAL = 350;
const DOUBLE_CLICK_PIXEL_DISTANCE = 6;
const DOUBLE_CLICK_FINISH_DELAY = 250;
const CONFIG_RENDER_DEBOUNCE = 100;

const WithRender = require("./index.html");

@WithRender
@Component({})
class MeasureDistanceXZ3d extends Mixins(MapLayerBase) {
    @Prop({ default: () => [] }) onInteraction!: Array<any>;
    @Prop() infoWindowData!: any;
    @Prop({ default: () => ({}) }) config!: any;
    @Prop({ default: () => ({}) }) interaction!: any;
    @Prop() emap!: any;

    active: boolean = false;
    startFreshOnNextPoint: boolean = false;
    measurements: MeasurementRecord[] = [];
    currentMeasurementId: string | null = null;
    previewPoint: MeasurePoint | null = null;

    eventHandle: any = null;
    pickingSession: any = null;
    pickingActivationVersion: number = 0;
    usingManagedPicking: boolean = false;
    measurementLineHandles: Map<string, any> = new Map();
    measurementSegmentLineHandles: Map<string, Map<string, any>> = new Map();
    measurementMarkerHandles: Map<string, any> = new Map();
    previewLineHandle: any = null;
    previewLabelRecord: LabelRecord | null = null;
    previewStartRecord: LabelRecord | null = null;
    previewEndRecord: LabelRecord | null = null;
    startLabelRecords: Map<string, LabelRecord> = new Map();
    segmentLabelRecords: Map<string, LabelRecord> = new Map();
    totalLabelRecords: Map<string, LabelRecord> = new Map();
    lineRequestVersions: Map<string, number> = new Map();
    markerRequestVersions: Map<string, number> = new Map();
    labelRequestVersions: Map<string, number> = new Map();
    lineRenderPromises: Map<string, Promise<void>> = new Map();
    markerRenderPromises: Map<string, Promise<void>> = new Map();
    queuedLineRenders: Set<string> = new Set();
    queuedMarkerRenders: Set<string> = new Set();
    lineRenderVersion: number = 0;
    markerRenderVersion: number = 0;
    labelVersion: number = 0;
    previewRenderVersion: number = 0;
    measurementSequence: number = 0;
    pointSequence: number = 0;
    lastClickAt: number = 0;
    previewTimer: number | null = null;
    doubleClickTimer: number | null = null;
    configRenderTimer: number | null = null;
    mapEventElement: HTMLElement | null = null;
    rightButtonPressed: boolean = false;
    usingPointerEvents: boolean = false;
    previewRenderQueued: boolean = false;
    previewRenderPromise: Promise<void> | null = null;
    pendingConfigRender: ConfigRenderFlags = { lines: false, markers: false, labels: false };
    lineConfigSignature: string = "";
    markerConfigSignature: string = "";
    labelConfigSignature: string = "";
    paramInteraction: any = {};

    get layerName() {
        return `wukong-measure-distance-${this.id}`;
    }

    get configs(): any {
        return getConfigs(this.config);
    }

    get interactionValues() {
        return this.interaction?.value || [];
    }

    get currentMeasurement() {
        return this.measurements.find(measurement => measurement.id === this.currentMeasurementId) || null;
    }

    get state(): MeasureState {
        return this.currentMeasurement?.state || (this.active ? "drawing" : "idle");
    }

    get points() {
        return this.currentMeasurement?.points || [];
    }

    get segments() {
        return this.currentMeasurement?.segments || [];
    }

    get totalDistance() {
        return this.getTotalDistance(this.currentMeasurement);
    }

    getTotalDistance(measurement: MeasurementRecord | null) {
        return measurement?.totalDistance || 0;
    }

    getCumulativeDistance(measurement: MeasurementRecord, index: number) {
        return measurement.segments[index]?.cumulativeDistance || 0;
    }

    get maxHistory() {
        return this.getBoundedInteger(this.configs.maxHistory, 20, 1, 100);
    }

    get maxPoints() {
        return this.getBoundedInteger(this.configs.maxPoints, 500, 2, 5000);
    }

    getBoundedInteger(value: any, fallback: number, min: number, max: number) {
        const numberValue = Number(value);
        return Number.isFinite(numberValue) ? Math.max(min, Math.min(max, Math.floor(numberValue))) : fallback;
    }

    created() {
        this.captureConfigSignatures();
        this.onEventBus();
    }

    beforeDestroy() {
        if (this.configRenderTimer !== null) window.clearTimeout(this.configRenderTimer);
        this.configRenderTimer = null;
        this.previewRenderQueued = false;
        this.stopInput();
        this.destroyGraphics();
    }

    @Watch("config", { deep: true })
    onConfigChange() {
        const configs = this.configs;
        const renderFlags = this.captureConfigSignatures(configs);
        this.trimMeasurementHistory();
        if (!configs.enabled && this.active) {
            this.deactivate(true);
            return;
        }
        if (this.measurements.length && (renderFlags.lines || renderFlags.markers || renderFlags.labels)) this.scheduleConfigRender(renderFlags);
    }

    getConfigSignatures(configs: any = this.configs) {
        return {
            lines: JSON.stringify(configs.lineStyle || {}),
            markers: JSON.stringify({
                pointStyle: configs.pointStyle || {},
                heightOffset: configs.lineStyle?.heightOffset
            }),
            labels: JSON.stringify({
                labelContent: configs.labelContent || {},
                labelTextStyle: configs.labelTextStyle || {},
                labelBoxStyle: configs.labelBoxStyle || {}
            })
        };
    }

    captureConfigSignatures(configs: any = this.configs): ConfigRenderFlags {
        const next = this.getConfigSignatures(configs);
        const flags = {
            lines: Boolean(this.lineConfigSignature && this.lineConfigSignature !== next.lines),
            markers: Boolean(this.markerConfigSignature && this.markerConfigSignature !== next.markers),
            labels: Boolean(this.labelConfigSignature && this.labelConfigSignature !== next.labels)
        };
        this.lineConfigSignature = next.lines;
        this.markerConfigSignature = next.markers;
        this.labelConfigSignature = next.labels;
        return flags;
    }

    scheduleConfigRender(flags: ConfigRenderFlags) {
        this.pendingConfigRender.lines = this.pendingConfigRender.lines || flags.lines;
        this.pendingConfigRender.markers = this.pendingConfigRender.markers || flags.markers;
        this.pendingConfigRender.labels = this.pendingConfigRender.labels || flags.labels;
        if (this.configRenderTimer !== null) window.clearTimeout(this.configRenderTimer);
        this.configRenderTimer = window.setTimeout(() => {
            this.configRenderTimer = null;
            const pending = { ...this.pendingConfigRender };
            this.pendingConfigRender = { lines: false, markers: false, labels: false };
            void this.refreshConfiguredGraphics(pending).catch(error => console.error("三维测距配置刷新失败", error));
        }, CONFIG_RENDER_DEBOUNCE);
    }

    async refreshConfiguredGraphics(flags: ConfigRenderFlags) {
        if (flags.lines) this.destroyLineGraphics();
        if (flags.markers) this.destroyMarkerGraphics();
        if (flags.labels) {
            if (!flags.lines) this.destroyPreview();
            this.destroyLabels();
        }
        await Promise.all([
            ...(flags.lines ? this.measurements.map(measurement => this.requestMeasurementLineRender(measurement.id)) : []),
            ...(flags.markers ? this.measurements.map(measurement => this.renderMeasurementMarkers(measurement)) : []),
            ...(flags.labels ? [this.renderLabels(false)] : [])
        ]);
        if ((flags.lines || flags.labels) && this.active && this.previewPoint) await this.renderPreview();
    }

    getPopupList(payload: any) {
        return filter(this.interactionValues, item => getInteraction(item.interactionEnable && item.action === "popup" && item.event === "click", item, payload));
    }

    getComponentList(payload: any) {
        return filter(this.interactionValues, item => getInteraction(item.interactionEnable && item.action === "component" && item.event === "click", item, payload));
    }

    getLayerActionList(payload: any) {
        return filter(this.interactionValues, item => getInteraction(item.interactionEnable && item.action === "layer" && item.event === "click", item, payload));
    }

    emitMeasureResult(reason: "complete", measurement: MeasurementRecord | null = this.currentMeasurement) {
        const payload = this.getResult(reason, measurement);
        const popupList = this.getPopupList(payload);
        forEach(popupList, (item: any) => this.$popup.open(item, getmappingPara(payload, item), getstringifyPara(payload, item)));
        const componentList = this.getComponentList(payload);
        forEach(componentList, (item: any) => this.$bus.$emit(item.id, getmappingPara(payload, item)));
        const layerList = this.getLayerActionList(payload);
        forEach(layerList, (item: any) => this.$bus.$emit(item.id, getmappingPara(payload, item)));
    }

    getResult(reason: string, measurement: MeasurementRecord | null = this.currentMeasurement) {
        const points = measurement?.points || [];
        const segments = measurement?.segments || [];
        return {
            reason,
            measurementId: measurement?.id || null,
            totalDistance: this.getTotalDistance(measurement),
            unit: "m",
            geometry: {
                type: "LineString",
                coordinates: points.map(point => this.toCoordinate(point))
            },
            points: points.map(point => ({
                id: point.id,
                longitude: point.longitude,
                latitude: point.latitude,
                height: point.height
            })),
            segments: segments.map(segment => ({
                id: segment.id,
                startPointId: segment.startPointId,
                endPointId: segment.endPointId,
                distance: segment.distance,
                labelVisible: segment.labelVisible
            }))
        };
    }

    createMeasurement(): MeasurementRecord {
        const measurement: MeasurementRecord = {
            id: `measurement-${++this.measurementSequence}`,
            state: "drawing",
            points: [],
            segments: [],
            totalDistance: 0,
            totalLabelVisible: true
        };
        this.measurements.push(measurement);
        this.currentMeasurementId = measurement.id;
        this.trimMeasurementHistory(measurement.id);
        return measurement;
    }

    trimMeasurementHistory(preserveMeasurementId: string | null = this.currentMeasurementId) {
        while (this.measurements.length > this.maxHistory) {
            const removable = this.measurements.find(measurement => measurement.id !== preserveMeasurementId);
            if (!removable) break;
            this.removeMeasurement(removable.id);
        }
    }

    async startMeasure() {
        if (!this.configs.enabled) {
            this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: false });
            return;
        }
        if (this.active) return;
        const activationVersion = ++this.pickingActivationVersion;
        this.active = true;
        this.isShow = true;
        this.startFreshOnNextPoint = this.currentMeasurement?.state === "retained";
        try {
            this.eventHandle = this.eventHandle || (await this.emap.globeEvent({ enabledPicking: false }));
            if (!this.isInputActivationCurrent(activationVersion)) return;
            const leftClickReady = await this.activateLeftClickPicking(activationVersion);
            if (!leftClickReady) {
                if (this.isInputActivationCurrent(activationVersion)) {
                    this.stopInput();
                    this.isShow = false;
                    this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: false });
                }
                return;
            }
            await this.eventHandle.bindEvent("MOUSE_MOVE", this.handleMouseMove);
            if (!this.isInputActivationCurrent(activationVersion)) return;
            this.bindMapInput();
            this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: true });
        } catch (error) {
            if (!this.isInputActivationCurrent(activationVersion)) return;
            console.error("三维测距输入事件激活失败", error);
            this.stopInput();
            this.isShow = false;
            this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: false });
        }
    }

    isInputActivationCurrent(version: number) {
        return this.active && version === this.pickingActivationVersion;
    }

    async activateLeftClickPicking(activationVersion: number) {
        this.usingManagedPicking = false;
        if (typeof this.emap?.activatePicking === "function") {
            try {
                const result = await this.emap.activatePicking({
                    callback: this.handleLeftClick,
                    needProperties: false,
                    conflictPolicy: "replace"
                });
                if (!this.isInputActivationCurrent(activationVersion)) {
                    if (result?.status === "active") await result.session?.dispose?.();
                    return false;
                }
                if (result?.status === "active") {
                    this.pickingSession = result.session;
                    this.usingManagedPicking = true;
                    return true;
                }
                console.warn(`三维测距激活失败，场景左键当前由 ${result?.owner || "其他工具"} 占用`);
                return false;
            } catch (error) {
                console.warn("当前三维引擎无法启用受管拾取，已降级为兼容模式", error);
            }
        }
        if (!this.isInputActivationCurrent(activationVersion)) return false;
        await this.eventHandle.bindEvent("LEFT_CLICK", this.handleLeftClick);
        return this.isInputActivationCurrent(activationVersion);
    }

    stopInput() {
        this.pickingActivationVersion++;
        const pickingSession = this.pickingSession;
        this.pickingSession = null;
        if (pickingSession) {
            void pickingSession.dispose?.().catch((error: unknown) => console.error("三维测距释放拾取会话失败", error));
        } else if (!this.usingManagedPicking) {
            this.eventHandle?.unBindEvent?.("LEFT_CLICK");
        }
        this.usingManagedPicking = false;
        this.eventHandle?.unBindEvent?.("MOUSE_MOVE");
        this.active = false;
        this.previewPoint = null;
        this.destroyPreview();
        this.lastClickAt = 0;
        if (this.previewTimer !== null) {
            window.clearTimeout(this.previewTimer);
            this.previewTimer = null;
        }
        if (this.doubleClickTimer !== null) {
            window.clearTimeout(this.doubleClickTimer);
            this.doubleClickTimer = null;
        }
        this.unbindMapInput();
    }

    deactivate(retainResult: boolean = true) {
        if (!this.active && retainResult) return;
        this.stopInput();
        this.isShow = false;
        this.startFreshOnNextPoint = false;
        const measurement = this.currentMeasurement;
        if (!measurement) {
            // No draft was created during this activation.
        } else if (!retainResult || measurement.points.length < 2) {
            this.removeMeasurement(measurement.id);
        } else {
            measurement.state = "retained";
            measurement.totalLabelVisible = true;
            void this.requestMeasurementLineRender(measurement.id);
            this.renderLastPointAsEnd(measurement);
            this.renderTotalLabel(measurement);
        }
        this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: false });
    }

    finishMeasure() {
        const measurement = this.currentMeasurement;
        if (!measurement || measurement.points.length < 2) return;
        this.stopInput();
        this.isShow = false;
        measurement.state = "retained";
        this.startFreshOnNextPoint = false;
        measurement.totalLabelVisible = true;
        void this.requestMeasurementLineRender(measurement.id);
        this.renderLastPointAsEnd(measurement);
        this.renderTotalLabel(measurement);
        this.emitMeasureResult("complete", measurement);
        this.$bus.$emit(getMeasureDistanceStateEvent(this.id), { id: this.id, active: false });
    }

    handleLeftClick(info: any) {
        if (!this.active) return;
        const point = this.toMeasurePoint(info);
        if (!point) return;
        const now = Date.now();
        let measurement = this.currentMeasurement;

        if (this.startFreshOnNextPoint) {
            if (!this.configs.keepResult) this.clearAllMeasurements();
            measurement = this.createMeasurement();
            this.startFreshOnNextPoint = false;
        }
        if (!measurement) measurement = this.createMeasurement();
        if (measurement.points.length >= this.maxPoints) {
            if (measurement.points.length >= 2) this.finishMeasure();
            return;
        }
        this.lastClickAt = now;
        measurement.state = "drawing";
        this.previewPoint = null;
        this.destroyPreview();
        measurement.points.push(point);
        const pointIndex = measurement.points.length - 1;
        if (pointIndex === 0) this.renderStartLabel(measurement);
        if (pointIndex > 0) {
            const segment = this.createSegment(measurement.points[pointIndex - 1], point, measurement.totalDistance);
            measurement.segments.push(segment);
            measurement.totalDistance = segment.cumulativeDistance;
            this.renderSegmentLabel(measurement, segment, pointIndex - 1);
            void this.requestMeasurementLineRender(measurement.id);
        }
        void this.requestMeasurementMarkerRender(measurement.id);
    }

    handleRightClick() {
        const measurement = this.currentMeasurement;
        if (!this.active || this.startFreshOnNextPoint || !measurement?.points.length) return;
        this.removeLastPoint(measurement);
        this.lastClickAt = 0;
    }

    handleMouseMove(info: any) {
        if (!this.active) return;
        const point = this.toMeasurePoint(info, false);
        if (!point) return;
        this.previewPoint = point;
        if (this.previewTimer !== null) return;
        this.previewTimer = window.setTimeout(() => {
            this.previewTimer = null;
            if (this.active && this.previewPoint) this.renderPreview();
        }, 40);
    }

    bindMapInput() {
        const root = (this.$el as HTMLElement)?.closest?.(".map");
        this.mapEventElement = (root?.querySelector?.(".map-3d") as HTMLElement) || null;
        if (!this.mapEventElement) return;
        this.mapEventElement.addEventListener("dblclick", this.handleDoubleClick, true);
        this.mapEventElement.addEventListener("contextmenu", this.handleMapContextMenu, true);
        this.usingPointerEvents = typeof window.PointerEvent !== "undefined";
        if (this.usingPointerEvents) {
            this.mapEventElement.addEventListener("pointerdown", this.handleRightButtonDown, true);
            this.mapEventElement.addEventListener("pointerup", this.handleRightButtonUp, true);
        } else {
            this.mapEventElement.addEventListener("mousedown", this.handleRightButtonDown, true);
            this.mapEventElement.addEventListener("mouseup", this.handleRightButtonUp, true);
        }
    }

    unbindMapInput() {
        if (!this.mapEventElement) return;
        this.mapEventElement.removeEventListener("dblclick", this.handleDoubleClick, true);
        this.mapEventElement.removeEventListener("contextmenu", this.handleMapContextMenu, true);
        if (this.usingPointerEvents) {
            this.mapEventElement.removeEventListener("pointerdown", this.handleRightButtonDown, true);
            this.mapEventElement.removeEventListener("pointerup", this.handleRightButtonUp, true);
        } else {
            this.mapEventElement.removeEventListener("mousedown", this.handleRightButtonDown, true);
            this.mapEventElement.removeEventListener("mouseup", this.handleRightButtonUp, true);
        }
        this.rightButtonPressed = false;
        this.usingPointerEvents = false;
        this.mapEventElement = null;
    }

    consumeRightButtonEvent(event: MouseEvent) {
        if (!this.active || event.button !== 2) return false;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        return true;
    }

    handleRightButtonDown(event: MouseEvent) {
        if (!this.consumeRightButtonEvent(event)) return;
        this.rightButtonPressed = true;
    }

    handleRightButtonUp(event: MouseEvent) {
        if (!this.consumeRightButtonEvent(event)) return;
        const shouldUndo = this.rightButtonPressed;
        this.rightButtonPressed = false;
        if (shouldUndo) this.handleRightClick();
    }

    handleMapContextMenu(event: MouseEvent) {
        if (!this.consumeRightButtonEvent(event)) return;
        const shouldUndo = this.rightButtonPressed;
        this.rightButtonPressed = false;
        if (shouldUndo) this.handleRightClick();
    }

    handleDoubleClick(event: MouseEvent) {
        if (!this.active) return;
        event.preventDefault();
        event.stopPropagation();
        const measurement = this.currentMeasurement;
        if (!measurement) return;
        const measurementId = measurement.id;
        if (this.doubleClickTimer !== null) window.clearTimeout(this.doubleClickTimer);
        this.doubleClickTimer = window.setTimeout(() => {
            this.doubleClickTimer = null;
            const currentMeasurement = this.measurements.find(item => item.id === measurementId);
            if (!currentMeasurement || currentMeasurement.state !== "drawing") return;
            this.removeDoubleClickDuplicate(currentMeasurement);
            this.finishMeasure();
        }, DOUBLE_CLICK_FINISH_DELAY);
    }

    removeDoubleClickDuplicate(measurement: MeasurementRecord) {
        const lastPoint = measurement.points[measurement.points.length - 1];
        const previousPoint = measurement.points[measurement.points.length - 2];
        if (!lastPoint?.screen || !previousPoint?.screen) return;
        const clickInterval = lastPoint.clickedAt - previousPoint.clickedAt;
        const dx = lastPoint.screen.x - previousPoint.screen.x;
        const dy = lastPoint.screen.y - previousPoint.screen.y;
        if (clickInterval >= 0 && clickInterval <= DOUBLE_CLICK_INTERVAL && Math.sqrt(dx * dx + dy * dy) <= DOUBLE_CLICK_PIXEL_DISTANCE) {
            this.removeLastPoint(measurement);
        }
    }

    toMeasurePoint(info: any, allocateId: boolean = true): MeasurePoint | null {
        const geo = info?.geoPos;
        const world = info?.worldPos;
        if (!geo || !world) return null;
        const longitude = Number(geo.longitude);
        const latitude = Number(geo.latitude);
        const height = Number(geo.height || 0);
        const x = Number(world.x);
        const y = Number(world.y);
        const z = Number(world.z);
        if (![longitude, latitude, height, x, y, z].every(Number.isFinite)) return null;
        const screenX = Number(info?.screenPos?.x);
        const screenY = Number(info?.screenPos?.y);
        return {
            id: allocateId ? `point-${++this.pointSequence}` : "preview",
            longitude,
            latitude,
            height,
            world: { x, y, z },
            screen: Number.isFinite(screenX) && Number.isFinite(screenY) ? { x: screenX, y: screenY } : null,
            clickedAt: Date.now()
        };
    }

    distance3d(start: WorldPosition, end: WorldPosition) {
        const dx = start.x - end.x;
        const dy = start.y - end.y;
        const dz = start.z - end.z;
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    createSegment(start: MeasurePoint, end: MeasurePoint, previousDistance: number = 0, labelVisible: boolean = true): MeasureSegment {
        const distance = this.distance3d(start.world, end.world);
        return {
            id: `segment-${start.id}-${end.id}`,
            startPointId: start.id,
            endPointId: end.id,
            distance,
            cumulativeDistance: previousDistance + distance,
            labelVisible
        };
    }

    rebuildSegments(measurement: MeasurementRecord) {
        const visibility = measurement.segments.reduce((result: Record<string, boolean>, segment) => {
            result[`${segment.startPointId}-${segment.endPointId}`] = segment.labelVisible;
            return result;
        }, {});
        let cumulativeDistance = 0;
        measurement.segments = measurement.points.slice(1).map((point, index) => {
            const start = measurement.points[index];
            const key = `${start.id}-${point.id}`;
            const segment = this.createSegment(start, point, cumulativeDistance, visibility[key] !== false);
            cumulativeDistance = segment.cumulativeDistance;
            return segment;
        });
        measurement.totalDistance = cumulativeDistance;
    }

    removeLastPoint(measurement: MeasurementRecord) {
        const point = measurement.points.pop();
        if (!point) return;
        this.previewPoint = null;
        this.destroyPreview();
        const segment = measurement.segments.pop();
        if (segment) {
            this.destroyMeasurementSegmentLine(measurement.id, segment.id);
            this.destroySegmentLabel(segment.id);
        }
        measurement.totalDistance = measurement.segments[measurement.segments.length - 1]?.cumulativeDistance || 0;
        if (!measurement.points.length) this.destroyStartLabel(measurement.id);
        this.destroyTotalLabel(measurement.id);
        void this.requestMeasurementMarkerRender(measurement.id);
        void this.requestMeasurementLineRender(measurement.id);
    }

    renderLastPointAsEnd(measurement: MeasurementRecord) {
        void this.requestMeasurementMarkerRender(measurement.id);
    }

    getPointRole(measurement: MeasurementRecord, index: number) {
        if (index === 0) return "start";
        if (measurement.state === "retained" && index === measurement.points.length - 1) return "end";
        return "middle";
    }

    getMeasurementLineData(measurement: MeasurementRecord) {
        return {
            type: "FeatureCollection",
            features: measurement.segments.map((segment, index) => ({
                type: "Feature",
                properties: { measurementId: measurement.id, segmentId: segment.id, kind: "segment", index },
                geometry: {
                    type: "LineString",
                    coordinates: [this.toCoordinate(measurement.points[index]), this.toCoordinate(measurement.points[index + 1])]
                }
            }))
        };
    }

    getMeasurementSegmentLineData(measurement: MeasurementRecord, segment: MeasureSegment) {
        const index = measurement.segments.findIndex(item => item.id === segment.id);
        const start = measurement.points[index];
        const end = measurement.points[index + 1];
        if (index < 0 || !start || !end) return null;
        return {
            type: "FeatureCollection",
            features: [
                {
                    type: "Feature",
                    properties: { measurementId: measurement.id, segmentId: segment.id, kind: "segment", index },
                    geometry: { type: "LineString", coordinates: [this.toCoordinate(start), this.toCoordinate(end)] }
                }
            ]
        };
    }

    getPreviewLineData() {
        const measurement = this.currentMeasurement;
        if (!this.previewPoint || !measurement?.points.length) return null;
        return {
            type: "FeatureCollection",
            features: [
                {
                    type: "Feature",
                    properties: { measurementId: measurement.id, kind: "preview" },
                    geometry: {
                        type: "LineString",
                        coordinates: [this.toCoordinate(measurement.points[measurement.points.length - 1]), this.toCoordinate(this.previewPoint)]
                    }
                }
            ]
        };
    }

    getMeasurementMarkerData(measurement: MeasurementRecord) {
        return measurement.points.map((point, index) => ({
            id: point.id,
            x: point.longitude,
            y: point.latitude,
            z: point.height,
            measurementId: measurement.id,
            role: this.getPointRole(measurement, index),
            textValue: index === 0 ? "起点" : ""
        }));
    }

    toCoordinate(point: MeasurePoint) {
        return [point.longitude, point.latitude, point.height];
    }

    async renderGraphics() {
        this.destroyLineGraphics();
        this.destroyMarkerGraphics();
        await Promise.all([
            ...this.measurements.map(measurement => this.requestMeasurementLineRender(measurement.id)),
            ...this.measurements.map(measurement => this.renderMeasurementMarkers(measurement)),
            this.renderPreview()
        ]);
    }

    nextRequestVersion(versions: Map<string, number>, key: string) {
        const version = (versions.get(key) || 0) + 1;
        versions.set(key, version);
        return version;
    }

    requestMeasurementLineRender(measurementId: string): Promise<void> {
        this.queuedLineRenders.add(measurementId);
        const existing = this.lineRenderPromises.get(measurementId);
        if (existing) return existing;
        const promise = this.flushMeasurementLineRender(measurementId)
            .catch(error => console.error("三维测距线段渲染失败", error))
            .then(() => {
                this.lineRenderPromises.delete(measurementId);
                if (this.queuedLineRenders.has(measurementId)) void this.requestMeasurementLineRender(measurementId);
            });
        this.lineRenderPromises.set(measurementId, promise);
        return promise;
    }

    async flushMeasurementLineRender(measurementId: string) {
        while (this.queuedLineRenders.delete(measurementId)) {
            const measurement = this.measurements.find(item => item.id === measurementId);
            if (!measurement) return;
            await this.renderMeasurementLine(measurement);
        }
    }

    requestMeasurementMarkerRender(measurementId: string): Promise<void> {
        this.queuedMarkerRenders.add(measurementId);
        const existing = this.markerRenderPromises.get(measurementId);
        if (existing) return existing;
        const promise = this.flushMeasurementMarkerRender(measurementId)
            .catch(error => console.error("三维测距关键点渲染失败", error))
            .then(() => {
                this.markerRenderPromises.delete(measurementId);
                if (this.queuedMarkerRenders.has(measurementId)) void this.requestMeasurementMarkerRender(measurementId);
            });
        this.markerRenderPromises.set(measurementId, promise);
        return promise;
    }

    async flushMeasurementMarkerRender(measurementId: string) {
        while (this.queuedMarkerRenders.delete(measurementId)) {
            const measurement = this.measurements.find(item => item.id === measurementId);
            if (!measurement) return;
            await this.renderMeasurementMarkers(measurement, true);
        }
    }

    async renderMeasurementLine(measurement: MeasurementRecord) {
        if (!measurement.segments.length) {
            this.destroyMeasurementLine(measurement.id);
            return;
        }
        if (measurement.state === "drawing") {
            await this.renderMeasurementSegmentLines(measurement);
            return;
        }
        if (this.measurementLineHandles.has(measurement.id)) return;
        const epoch = this.lineRenderVersion;
        const requestVersion = this.nextRequestVersion(this.lineRequestVersions, measurement.id);
        const segmentIds = measurement.segments.map(segment => segment.id);
        const lineHandle = await this.emap.line({
            layerName: `${this.layerName}-${measurement.id}-lines-${epoch}-${requestVersion}`,
            dataSettings: { data: this.getMeasurementLineData(measurement), idKey: "segmentId" },
            styleMapping: { default: { styleType: "normal", color: this.configs.lineStyle.color || "#18D8FF" } },
            advSettings: {
                width: Number(this.configs.lineStyle.width || 2),
                heightOffset: Number(this.configs.lineStyle.heightOffset || 0),
                enableFeatureCombined: false,
                asynConstruction: false
            }
        });
        const measurementStillMatches = this.measurements.some(
            item => item.id === measurement.id && item.state === "retained" && item.segments.length === segmentIds.length && item.segments.every((segment, index) => segment.id === segmentIds[index])
        );
        if (epoch !== this.lineRenderVersion || requestVersion !== this.lineRequestVersions.get(measurement.id) || !measurementStillMatches) {
            lineHandle?.destroy?.();
            return;
        }
        lineHandle?.bindEvent?.("LEFT_CLICK", this.handleLineClick);
        this.measurementLineHandles.get(measurement.id)?.destroy?.();
        this.measurementLineHandles.set(measurement.id, lineHandle);
        this.destroyMeasurementSegmentLines(measurement.id, true);
    }

    async renderMeasurementSegmentLines(measurement: MeasurementRecord) {
        const epoch = this.lineRenderVersion;
        const segmentIds = new Set(measurement.segments.map(segment => segment.id));
        this.measurementLineHandles.get(measurement.id)?.destroy?.();
        this.measurementLineHandles.delete(measurement.id);
        const handles = this.getMeasurementSegmentLineHandles(measurement.id);
        Array.from(handles.keys()).forEach(segmentId => {
            if (!segmentIds.has(segmentId)) this.destroyMeasurementSegmentLine(measurement.id, segmentId);
        });
        for (const segment of measurement.segments) {
            if (handles.has(segment.id)) continue;
            const lineData = this.getMeasurementSegmentLineData(measurement, segment);
            if (!lineData) continue;
            const lineHandle = await this.emap.line({
                layerName: `${this.layerName}-${measurement.id}-line-${segment.id}-${epoch}`,
                dataSettings: { data: lineData, idKey: "segmentId" },
                styleMapping: { default: { styleType: "normal", color: this.configs.lineStyle.color || "#18D8FF" } },
                advSettings: {
                    width: Number(this.configs.lineStyle.width || 2),
                    heightOffset: Number(this.configs.lineStyle.heightOffset || 0),
                    enableFeatureCombined: false,
                    asynConstruction: false
                }
            });
            const segmentStillExists = this.measurements.some(item => item.id === measurement.id && item.segments.some(candidate => candidate.id === segment.id));
            if (epoch !== this.lineRenderVersion || !segmentStillExists) {
                lineHandle?.destroy?.();
                continue;
            }
            lineHandle?.bindEvent?.("LEFT_CLICK", this.handleLineClick);
            const currentHandles = this.getMeasurementSegmentLineHandles(measurement.id);
            currentHandles.get(segment.id)?.destroy?.();
            currentHandles.set(segment.id, lineHandle);
        }
    }

    renderPreview(): Promise<void> {
        this.previewRenderQueued = true;
        if (!this.previewRenderPromise) {
            this.previewRenderPromise = this.flushPreviewRender()
                .catch(error => console.error("三维测距预览渲染失败", error))
                .then(() => {
                    this.previewRenderPromise = null;
                    if (this.previewRenderQueued) void this.renderPreview();
                });
        }
        return this.previewRenderPromise;
    }

    async flushPreviewRender() {
        while (this.previewRenderQueued) {
            this.previewRenderQueued = false;
            const hasCommittedStart = !this.startFreshOnNextPoint && Boolean(this.currentMeasurement?.points.length);
            if (hasCommittedStart) await this.renderPreviewLine();
            else await this.renderPreviewStart();
        }
    }

    async renderPreviewStart() {
        const version = ++this.previewRenderVersion;
        const point = this.previewPoint;
        if (!this.active || !point) return;
        const existingRecord = this.previewStartRecord;
        const record = existingRecord || {
            handle: await this.emap.geoAnchor({
                layerName: `${this.layerName}-start-preview-${version}`,
                geoPosition: [point.longitude, point.latitude, point.height],
                advSettings: {
                    enabledTransition: false,
                    horizontalAlignment: "center",
                    verticalAlignment: "center",
                    leftOffset: 0,
                    topOffset: 0
                }
            }),
            element: this.createPreviewStartElement()
        };
        if (existingRecord) await record.handle?.updatePosition?.([point.longitude, point.latitude, point.height]);
        const hasCommittedStart = !this.startFreshOnNextPoint && Boolean(this.currentMeasurement?.points.length);
        if (version !== this.previewRenderVersion || !this.active || !this.previewPoint || hasCommittedStart) {
            if (!existingRecord) this.destroyLabelRecord(record);
            return;
        }
        if (!existingRecord) record.handle?.addDom?.(record.element);
        this.previewStartRecord = record;
    }

    async renderPreviewLine() {
        const version = ++this.previewRenderVersion;
        const lineData = this.getPreviewLineData();
        const measurement = this.currentMeasurement;
        if (!lineData || !measurement) return;
        const previewPoint = this.previewPoint;
        const lastPoint = measurement.points[measurement.points.length - 1];
        if (!previewPoint || !lastPoint) return;
        const previewDistance = this.getTotalDistance(measurement) + this.distance3d(lastPoint.world, previewPoint.world);
        const existingLabelRecord = this.previewLabelRecord;
        const existingEndRecord = this.previewEndRecord;
        const [lineHandle, labelRecord, endRecord] = await Promise.all([
            this.emap.line({
                layerName: `${this.layerName}-${measurement.id}-line-preview-${version}`,
                dataSettings: { data: lineData },
                styleMapping: { default: { styleType: "normal", color: this.configs.lineStyle.color || "#18D8FF" } },
                advSettings: {
                    width: Number(this.configs.lineStyle.width || 2),
                    heightOffset: Number(this.configs.lineStyle.heightOffset || 0),
                    enableFeatureCombined: false,
                    asynConstruction: false
                }
            }),
            existingLabelRecord
                ? this.updatePreviewLabel(existingLabelRecord, previewPoint, previewDistance)
                : this.createLabel(
                      previewPoint,
                      previewDistance,
                      this.configs.labelContent.segmentPrefix || "",
                      false,
                      () => undefined,
                      "upper-right",
                      `${this.layerName}-${measurement.id}-label-preview-${version}`,
                      undefined,
                      false
                  ),
            existingEndRecord ? this.updatePreviewEnd(existingEndRecord, previewPoint) : this.createPreviewEnd(previewPoint, `${this.layerName}-${measurement.id}-end-preview-${version}`)
        ]);
        if (version !== this.previewRenderVersion || this.previewPoint !== previewPoint || this.currentMeasurementId !== measurement.id) {
            lineHandle?.destroy?.();
            if (!existingLabelRecord) this.destroyLabelRecord(labelRecord);
            if (!existingEndRecord) this.destroyLabelRecord(endRecord);
            return;
        }
        this.preparePreviewLabel(labelRecord.element);
        if (!existingLabelRecord) labelRecord.handle?.addDom?.(labelRecord.element);
        if (!existingEndRecord) endRecord.handle?.addDom?.(endRecord.element);
        this.disablePreviewLabelPointerEvents(labelRecord.element);
        this.disablePreviewLabelPointerEvents(endRecord.element);
        this.previewLineHandle?.destroy?.();
        this.previewLineHandle = lineHandle;
        this.previewLabelRecord = labelRecord;
        this.previewEndRecord = endRecord;
    }

    async createPreviewEnd(point: MeasurePoint, layerName: string): Promise<LabelRecord> {
        const handle = await this.emap.geoAnchor({
            layerName,
            geoPosition: [point.longitude, point.latitude, point.height],
            advSettings: {
                enabledTransition: false,
                horizontalAlignment: "center",
                verticalAlignment: "center",
                leftOffset: 0,
                topOffset: 0
            }
        });
        return { handle, element: this.createPreviewEndElement() };
    }

    async updatePreviewEnd(record: LabelRecord, point: MeasurePoint) {
        await record.handle?.updatePosition?.([point.longitude, point.latitude, point.height]);
        return record;
    }

    async updatePreviewLabel(record: LabelRecord, point: MeasurePoint, distance: number) {
        const element = this.createLabelElement(distance, this.configs.labelContent.segmentPrefix || "", false, () => undefined, undefined, false);
        element.style.transform = "translate(12px, calc(-100% - 12px))";
        this.preparePreviewLabel(element);
        await record.handle?.updatePosition?.([point.longitude, point.latitude, point.height]);
        record.handle?.updateDom?.(element);
        record.element = element;
        this.disablePreviewLabelPointerEvents(element);
        return record;
    }

    preparePreviewLabel(element: HTMLElement) {
        element.classList.add("wk-measure-distance-label--preview");
        element.style.pointerEvents = "none";
    }

    disablePreviewLabelPointerEvents(element: HTMLElement) {
        window.requestAnimationFrame(() => {
            if (element.parentElement) element.parentElement.style.pointerEvents = "none";
        });
    }

    async renderMeasurementMarkers(measurement: MeasurementRecord, force: boolean = false) {
        if (!measurement.points.length) {
            this.destroyMeasurementMarkers(measurement.id);
            return;
        }
        if (!force && this.measurementMarkerHandles.has(measurement.id)) return;
        const epoch = this.markerRenderVersion;
        const requestVersion = this.nextRequestVersion(this.markerRequestVersions, measurement.id);
        const pointIds = measurement.points.map(point => point.id);
        const measurementState = measurement.state;
        const markerHandle = await this.emap.marker({
            layerName: `${this.layerName}-${measurement.id}-points-${epoch}-${requestVersion}`,
            dataSettings: { data: this.getMeasurementMarkerData(measurement), styleKey: "role", idKey: "id", lonKey: "x", latKey: "y", altKey: "z" },
            styleMapping: this.getMarkerStyles(),
            advSettings: { enabledPoint: true, enabledLabel: true, heightOffset: Number(this.configs.lineStyle.heightOffset || 0) }
        });
        const measurementStillMatches = this.measurements.some(
            item => item.id === measurement.id && item.state === measurementState && item.points.length === pointIds.length && item.points.every((point, index) => point.id === pointIds[index])
        );
        if (epoch !== this.markerRenderVersion || requestVersion !== this.markerRequestVersions.get(measurement.id) || !measurementStillMatches) {
            markerHandle?.destroy?.();
            return;
        }
        const previousHandle = this.measurementMarkerHandles.get(measurement.id);
        if (measurementState === "retained") this.destroyRuntimeLayers([previousHandle]);
        else previousHandle?.destroy?.();
        this.measurementMarkerHandles.set(measurement.id, markerHandle);
    }

    getMarkerStyles() {
        const point = this.configs.pointStyle;
        const common = (color: string) => ({
            pointStyle: {
                show: true,
                color,
                pixelSize: Number(point.pixelSize || 10),
                outlineColor: point.outlineColor || "#FFFFFF",
                outlineWidth: Number(point.outlineWidth || 2)
            },
            labelStyle: { show: false }
        });
        const start = common(point.startColor || "#32E875");
        return {
            default: common(point.middleColor || "#18D8FF"),
            start,
            middle: common(point.middleColor || "#18D8FF"),
            end: common(point.endColor || "#FF4D4F")
        };
    }

    handleLineClick(info: any) {
        const measurementId = info?.properties?.measurementId;
        const segmentId = info?.properties?.segmentId;
        if (!segmentId) return;
        const measurement = this.measurements.find(item => (!measurementId || item.id === measurementId) && item.segments.some(segment => segment.id === segmentId));
        const segment = measurement?.segments.find(item => item.id === segmentId);
        if (!measurement || !segment) return;
        segment.labelVisible = true;
        this.renderSegmentLabel(measurement, segment, measurement.segments.indexOf(segment));
        if (measurement.segments[measurement.segments.length - 1]?.id === segmentId) {
            measurement.totalLabelVisible = true;
            this.renderTotalLabel(measurement);
        }
    }

    async renderLabels(reset: boolean = true) {
        if (reset) this.destroyLabels();
        await Promise.all(
            this.measurements.flatMap(measurement => [
                this.renderStartLabel(measurement),
                ...measurement.segments.map((segment, index) => this.renderSegmentLabel(measurement, segment, index)),
                this.renderTotalLabel(measurement)
            ])
        );
    }

    async renderStartLabel(measurement: MeasurementRecord) {
        this.destroyStartLabel(measurement.id);
        const start = measurement.points[0];
        if (!start) return;
        const key = `${measurement.id}-start`;
        const epoch = this.labelVersion;
        const requestVersion = this.nextRequestVersion(this.labelRequestVersions, key);
        const element = this.createStartLabelElement();
        const handle = await this.emap.geoAnchor({
            layerName: `${this.layerName}-${measurement.id}-label-start`,
            geoPosition: [start.longitude, start.latitude, start.height],
            advSettings: {
                enabledTransition: false,
                horizontalAlignment: "left",
                verticalAlignment: "top",
                leftOffset: 0,
                topOffset: 0
            }
        });
        const startStillExists = this.measurements.some(item => item.id === measurement.id && item.points[0]?.id === start.id);
        const record = { handle, element };
        if (epoch !== this.labelVersion || requestVersion !== this.labelRequestVersions.get(key) || !startStillExists) {
            this.destroyLabelRecord(record);
            return;
        }
        handle?.addDom?.(element);
        this.configureLabelPointerEvents(element);
        this.startLabelRecords.set(measurement.id, record);
    }

    async renderSegmentLabel(measurement: MeasurementRecord, segment: MeasureSegment, index: number) {
        this.destroySegmentLabel(segment.id);
        const content = this.configs.labelContent;
        if (content.showSegment === false) return;
        const replacedByTotal = measurement.state === "retained" && content.showTotal !== false && index === measurement.segments.length - 1;
        if (replacedByTotal) return;
        const start = measurement.points[index];
        const end = measurement.points[index + 1];
        if (!start || !end) return;
        const epoch = this.labelVersion;
        const requestVersion = this.nextRequestVersion(this.labelRequestVersions, segment.id);
        const anchor = {
            longitude: end.longitude,
            latitude: end.latitude,
            height: end.height
        };
        const record = segment.labelVisible
            ? await this.createLabel(
                  anchor,
                  this.getCumulativeDistance(measurement, index),
                  content.segmentPrefix || "",
                  false,
                  () => this.hideSegmentLabel(measurement.id, segment.id),
                  "upper-right",
                  `${this.layerName}-${measurement.id}-label-${segment.id}`,
                  () => this.showSegmentLabel(measurement.id, segment.id)
              )
            : await this.createRestoreTarget(anchor, measurement.id, segment.id);
        const liveMeasurement = this.measurements.find(item => item.id === measurement.id && item.segments.some(candidate => candidate.id === segment.id));
        const replacedByTotalNow = liveMeasurement?.state === "retained" && content.showTotal !== false && liveMeasurement.segments[liveMeasurement.segments.length - 1]?.id === segment.id;
        if (epoch !== this.labelVersion || requestVersion !== this.labelRequestVersions.get(segment.id) || !liveMeasurement || replacedByTotalNow) {
            this.destroyLabelRecord(record);
            return;
        }
        record.handle?.addDom?.(record.element);
        this.configureLabelPointerEvents(record.element);
        this.segmentLabelRecords.set(segment.id, record);
    }

    async renderTotalLabel(measurement: MeasurementRecord) {
        this.destroyTotalLabel(measurement.id);
        const content = this.configs.labelContent;
        if (measurement.state !== "retained" || content.showTotal === false || !measurement.totalLabelVisible || !measurement.segments.length) return;
        const lastSegment = measurement.segments[measurement.segments.length - 1];
        const segmentRecord = this.takeSegmentLabelRecord(lastSegment.id);
        const end = measurement.points[measurement.points.length - 1];
        if (!end) {
            this.destroyLabelRecord(segmentRecord);
            return;
        }
        const key = `${measurement.id}-total`;
        const epoch = this.labelVersion;
        const requestVersion = this.nextRequestVersion(this.labelRequestVersions, key);
        const record = segmentRecord
            ? await this.updateLabelRecord(segmentRecord, end, this.createTotalLabelElement(measurement))
            : await this.createLabel(
                  end,
                  this.getTotalDistance(measurement),
                  content.totalPrefix || "",
                  true,
                  () => this.hideTotalLabel(measurement.id),
                  "lower-right",
                  `${this.layerName}-${measurement.id}-label-total`,
                  undefined,
                  true,
                  measurement.id
              );
        const measurementStillExists = this.measurements.some(item => item.id === measurement.id && item.state === "retained" && item.totalLabelVisible);
        if (epoch !== this.labelVersion || requestVersion !== this.labelRequestVersions.get(key) || !measurementStillExists) {
            this.destroyLabelRecord(record);
            return;
        }
        if (!segmentRecord) record.handle?.addDom?.(record.element);
        this.configureLabelPointerEvents(record.element);
        this.totalLabelRecords.set(measurement.id, record);
    }

    createTotalLabelElement(measurement: MeasurementRecord) {
        const element = this.createLabelElement(
            this.getTotalDistance(measurement),
            this.configs.labelContent.totalPrefix || "",
            true,
            () => this.hideTotalLabel(measurement.id),
            undefined,
            true,
            measurement.id
        );
        element.style.transform = "translate(12px, 12px)";
        return element;
    }

    async updateLabelRecord(record: LabelRecord, anchor: { longitude: number; latitude: number; height: number }, element: HTMLElement): Promise<LabelRecord> {
        await record.handle?.updatePosition?.([anchor.longitude, anchor.latitude, anchor.height]);
        if (typeof record.handle?.updateDom === "function") record.handle.updateDom(element);
        else {
            record.handle?.clearDom?.();
            record.element?.remove?.();
            record.handle?.addDom?.(element);
        }
        record.element = element;
        return record;
    }

    hideSegmentLabel(measurementId: string, segmentId: string) {
        const measurement = this.measurements.find(item => item.id === measurementId);
        const segment = measurement?.segments.find(item => item.id === segmentId);
        if (segment) segment.labelVisible = false;
        if (measurement && segment) this.renderSegmentLabel(measurement, segment, measurement.segments.indexOf(segment));
    }

    showSegmentLabel(measurementId: string, segmentId: string) {
        this.handleLineClick({ properties: { measurementId, segmentId } });
    }

    hideTotalLabel(measurementId: string) {
        const measurement = this.measurements.find(item => item.id === measurementId);
        if (!measurement) return;
        measurement.totalLabelVisible = false;
        this.destroyTotalLabel(measurementId);
    }

    async createLabel(
        anchor: { longitude: number; latitude: number; height: number },
        distance: number,
        prefix: string,
        canClear: boolean,
        hide: () => void,
        placement: "upper-right" | "lower-right",
        layerName: string,
        restore?: () => void,
        showActions: boolean = true,
        clearMeasurementId?: string
    ): Promise<LabelRecord> {
        const element = this.createLabelElement(distance, prefix, canClear, hide, restore, showActions, clearMeasurementId);
        const upper = placement === "upper-right";
        element.style.transform = upper ? "translate(12px, calc(-100% - 12px))" : "translate(12px, 12px)";
        const handle = await this.emap.geoAnchor({
            layerName,
            geoPosition: [anchor.longitude, anchor.latitude, anchor.height],
            advSettings: {
                enabledTransition: false,
                horizontalAlignment: "left",
                verticalAlignment: "top",
                leftOffset: 0,
                topOffset: 0
            }
        });
        return { handle, element };
    }

    async createRestoreTarget(anchor: { longitude: number; latitude: number; height: number }, measurementId: string, segmentId: string): Promise<LabelRecord> {
        const element = document.createElement("button");
        element.type = "button";
        element.className = "wk-measure-distance-segment-hit";
        element.title = "显示距离";
        element.setAttribute("aria-label", "显示距离");
        Object.assign(element.style, { width: "36px", height: "36px", padding: "0", border: "0", background: "transparent", cursor: "pointer" });
        element.addEventListener("click", event => {
            event.stopPropagation();
            this.showSegmentLabel(measurementId, segmentId);
        });
        const handle = await this.emap.geoAnchor({
            layerName: `${this.layerName}-${measurementId}-restore-${segmentId}`,
            geoPosition: [anchor.longitude, anchor.latitude, anchor.height],
            advSettings: { enabledTransition: false, horizontalAlignment: "center", verticalAlignment: "center", leftOffset: 0, topOffset: 0 }
        });
        return { handle, element };
    }

    createLabelElement(distance: number, prefix: string, canClear: boolean, hide: () => void, restore?: () => void, showActions: boolean = true, clearMeasurementId?: string) {
        const element = document.createElement("div");
        element.className = "wk-measure-distance-label";
        this.applyLabelStyle(element);
        const textStyle = this.configs.labelTextStyle;
        const formatted = this.formatDistance(distance);
        if (prefix) element.appendChild(this.createTextSpan("wk-measure-distance-label__prefix", `${prefix} `));
        const value = this.createTextSpan("wk-measure-distance-label__value", formatted.value);
        value.style.color = textStyle.valueColor || "#86EBFF";
        element.appendChild(value);
        element.appendChild(this.createTextSpan("wk-measure-distance-label__unit", ` ${formatted.unit}`));

        if (showActions && this.configs.labelContent.showActions !== false) {
            const actions = document.createElement("span");
            actions.className = "wk-measure-distance-label__actions";
            actions.appendChild(this.createActionButton("隐藏距离", "iconfont icon-guanbi", hide, "wk-measure-distance-label__button--hide"));
            if (canClear && clearMeasurementId) actions.appendChild(this.createActionButton("清除测量", "iconfont icon-shanchu1", () => this.removeMeasurement(clearMeasurementId)));
            element.appendChild(actions);
        }
        if (restore) {
            element.addEventListener("click", event => {
                if ((event.target as HTMLElement).closest("button")) return;
                restore();
            });
        }
        return element;
    }

    createStartLabelElement() {
        const element = document.createElement("div");
        element.className = "wk-measure-distance-label wk-measure-distance-label--start";
        element.textContent = "起点";
        element.style.transform = "translate(-50%, 12px)";
        element.style.pointerEvents = "none";
        this.applyLabelStyle(element, 1);
        return element;
    }

    createPreviewStartElement() {
        const element = document.createElement("div");
        element.className = "wk-measure-distance-start-preview";
        const pointStyle = this.configs.pointStyle;
        const pixelSize = Number(pointStyle.pixelSize || 10);
        const outlineWidth = Number(pointStyle.outlineWidth || 2);
        const marker = document.createElement("span");
        marker.className = "wk-measure-distance-start-preview__point";
        Object.assign(marker.style, {
            width: `${pixelSize}px`,
            height: `${pixelSize}px`,
            backgroundColor: pointStyle.startColor || "#32E875",
            border: `${outlineWidth}px solid ${pointStyle.outlineColor || "#FFFFFF"}`
        });
        const label = this.createStartLabelElement();
        label.classList.add("wk-measure-distance-start-preview__label");
        element.appendChild(marker);
        element.appendChild(label);
        return element;
    }

    createPreviewEndElement() {
        const element = document.createElement("div");
        element.className = "wk-measure-distance-end-preview";
        const pointStyle = this.configs.pointStyle;
        const pixelSize = Number(pointStyle.pixelSize || 10);
        const outlineWidth = Number(pointStyle.outlineWidth || 2);
        const marker = document.createElement("span");
        marker.className = "wk-measure-distance-end-preview__point";
        Object.assign(marker.style, {
            width: `${pixelSize}px`,
            height: `${pixelSize}px`,
            backgroundColor: pointStyle.endColor || "#FF4D4F",
            border: `${outlineWidth}px solid ${pointStyle.outlineColor || "#FFFFFF"}`
        });
        element.appendChild(marker);
        return element;
    }

    applyLabelStyle(element: HTMLElement, fontSizeOffset: number = 0) {
        const textStyle = this.configs.labelTextStyle;
        const boxStyle = this.configs.labelBoxStyle;
        Object.assign(element.style, {
            color: textStyle.textColor || "#FFFFFF",
            fontFamily: textStyle.fontFamily || "Microsoft YaHei",
            fontSize: `${Number(textStyle.fontSize || 14) + fontSizeOffset}px`,
            fontWeight: textStyle.fontWeight || "normal",
            backgroundColor: boxStyle.backgroundColor || "#003B66E6",
            border: `${Number(boxStyle.borderWidth || 1)}px solid ${boxStyle.borderColor || "#16BCEB"}`,
            borderRadius: `${Number(boxStyle.borderRadius || 3)}px`,
            padding: `${Number(boxStyle.paddingY || 6)}px ${Number(boxStyle.paddingX || 8)}px`
        });
    }

    createTextSpan(className: string, text: string) {
        const span = document.createElement("span");
        span.className = className;
        span.textContent = text;
        return span;
    }

    createActionButton(title: string, icon: string, action: () => void, className?: string) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "wk-measure-distance-label__button";
        if (className) button.classList.add(className);
        button.title = title;
        button.setAttribute("aria-label", title);
        const iconElement = document.createElement("em");
        iconElement.className = icon;
        button.appendChild(iconElement);
        button.addEventListener("click", event => {
            event.stopPropagation();
            action();
        });
        return button;
    }

    configureLabelPointerEvents(element: HTMLElement) {
        element.style.pointerEvents = element instanceof HTMLButtonElement ? "auto" : "none";
        if (element.parentElement) element.parentElement.style.pointerEvents = "none";
        element.querySelectorAll<HTMLElement>("button").forEach(button => {
            button.style.pointerEvents = "auto";
        });
    }

    formatDistance(distance: number) {
        const content = this.configs.labelContent;
        const precision = Math.max(0, Math.min(6, Number(content.precision ?? 2)));
        const unitMode = content.unitMode || "auto";
        const useKilometer = unitMode === "km" || (unitMode === "auto" && distance >= 1000);
        return {
            value: (useKilometer ? distance / 1000 : distance).toFixed(precision),
            unit: useKilometer ? "公里" : "米"
        };
    }

    destroyLabelRecord(record: LabelRecord | null | undefined) {
        record?.handle?.destroy?.();
        record?.element?.remove?.();
    }

    destroySegmentLabel(segmentId: string) {
        this.nextRequestVersion(this.labelRequestVersions, segmentId);
        this.destroyLabelRecord(this.segmentLabelRecords.get(segmentId));
        this.segmentLabelRecords.delete(segmentId);
    }

    takeSegmentLabelRecord(segmentId: string) {
        this.nextRequestVersion(this.labelRequestVersions, segmentId);
        const record = this.segmentLabelRecords.get(segmentId) || null;
        this.segmentLabelRecords.delete(segmentId);
        return record;
    }

    destroyTotalLabel(measurementId: string) {
        this.nextRequestVersion(this.labelRequestVersions, `${measurementId}-total`);
        this.destroyLabelRecord(this.totalLabelRecords.get(measurementId));
        this.totalLabelRecords.delete(measurementId);
    }

    destroyStartLabel(measurementId: string) {
        this.nextRequestVersion(this.labelRequestVersions, `${measurementId}-start`);
        this.destroyLabelRecord(this.startLabelRecords.get(measurementId));
        this.startLabelRecords.delete(measurementId);
    }

    destroyLabels() {
        this.labelVersion++;
        this.startLabelRecords.forEach(record => this.destroyLabelRecord(record));
        this.startLabelRecords.clear();
        this.segmentLabelRecords.forEach(record => this.destroyLabelRecord(record));
        this.segmentLabelRecords.clear();
        this.totalLabelRecords.forEach(record => this.destroyLabelRecord(record));
        this.totalLabelRecords.clear();
        this.destroyLabelRecord(this.previewLabelRecord);
        this.previewLabelRecord = null;
        this.labelRequestVersions.clear();
    }

    destroyMeasurementLine(measurementId: string) {
        this.queuedLineRenders.delete(measurementId);
        this.nextRequestVersion(this.lineRequestVersions, measurementId);
        const handles = [this.measurementLineHandles.get(measurementId), ...Array.from(this.measurementSegmentLineHandles.get(measurementId)?.values() || [])];
        this.destroyRuntimeLayers(handles);
        this.measurementLineHandles.delete(measurementId);
        this.measurementSegmentLineHandles.delete(measurementId);
    }

    getMeasurementSegmentLineHandles(measurementId: string) {
        let handles = this.measurementSegmentLineHandles.get(measurementId);
        if (!handles) {
            handles = new Map();
            this.measurementSegmentLineHandles.set(measurementId, handles);
        }
        return handles;
    }

    destroyMeasurementSegmentLine(measurementId: string, segmentId: string) {
        const handles = this.measurementSegmentLineHandles.get(measurementId);
        handles?.get(segmentId)?.destroy?.();
        handles?.delete(segmentId);
        if (!handles?.size) this.measurementSegmentLineHandles.delete(measurementId);
    }

    destroyMeasurementSegmentLines(measurementId: string, syncLayerDirectory: boolean = false) {
        const handles = this.measurementSegmentLineHandles.get(measurementId);
        if (syncLayerDirectory) this.destroyRuntimeLayers(Array.from(handles?.values() || []));
        else handles?.forEach(handle => handle?.destroy?.());
        this.measurementSegmentLineHandles.delete(measurementId);
    }

    destroyLineGraphics() {
        this.lineRenderVersion++;
        this.queuedLineRenders.clear();
        const handles = [
            ...Array.from(this.measurementLineHandles.values()),
            ...Array.from(this.measurementSegmentLineHandles.values()).flatMap(segmentHandles => Array.from(segmentHandles.values()))
        ];
        this.destroyPreview();
        this.destroyRuntimeLayers(handles);
        this.measurementLineHandles.clear();
        this.measurementSegmentLineHandles.clear();
        this.lineRequestVersions.clear();
    }

    destroyPreview() {
        this.previewRenderVersion++;
        this.previewRenderQueued = false;
        this.previewLineHandle?.destroy?.();
        this.previewLineHandle = null;
        this.destroyLabelRecord(this.previewLabelRecord);
        this.previewLabelRecord = null;
        this.destroyLabelRecord(this.previewStartRecord);
        this.previewStartRecord = null;
        this.destroyLabelRecord(this.previewEndRecord);
        this.previewEndRecord = null;
    }

    destroyMeasurementMarkers(measurementId: string) {
        this.queuedMarkerRenders.delete(measurementId);
        this.nextRequestVersion(this.markerRequestVersions, measurementId);
        this.destroyRuntimeLayers([this.measurementMarkerHandles.get(measurementId)]);
        this.measurementMarkerHandles.delete(measurementId);
    }

    destroyMarkerGraphics() {
        this.markerRenderVersion++;
        this.queuedMarkerRenders.clear();
        this.destroyRuntimeLayers(Array.from(this.measurementMarkerHandles.values()));
        this.measurementMarkerHandles.clear();
        this.markerRequestVersions.clear();
    }

    destroyRuntimeLayers(handles: any[]) {
        const uniqueHandles = Array.from(new Set(handles.filter(Boolean)));
        if (!uniqueHandles.length) return;
        const notifierIndex = typeof this.emap?.removeLayers === "function" ? uniqueHandles.findIndex(handle => Boolean(handle?.layerName || handle?.name)) : -1;
        const notifier = notifierIndex >= 0 ? uniqueHandles.splice(notifierIndex, 1)[0] : null;
        uniqueHandles.forEach(handle => handle?.destroy?.());
        if (!notifier) return;
        const layerName = notifier.layerName || notifier.name;
        try {
            const removal = this.emap.removeLayers([layerName]);
            void Promise.resolve(removal).catch((error: unknown) => {
                console.error("三维测距运行时图层移除失败", error);
                notifier?.destroy?.();
            });
        } catch (error) {
            console.error("三维测距运行时图层移除失败", error);
            notifier?.destroy?.();
        }
    }

    destroyGraphics() {
        this.destroyLineGraphics();
        this.destroyMarkerGraphics();
        this.destroyLabels();
    }

    destroyMeasurementGraphics(measurement: MeasurementRecord) {
        this.destroyMeasurementLine(measurement.id);
        this.destroyMeasurementMarkers(measurement.id);
        measurement.segments.forEach(segment => this.destroySegmentLabel(segment.id));
        this.destroyStartLabel(measurement.id);
        this.destroyTotalLabel(measurement.id);
        if (measurement.id === this.currentMeasurementId) this.destroyPreview();
    }

    removeMeasurement(measurementId: string) {
        const index = this.measurements.findIndex(measurement => measurement.id === measurementId);
        if (index < 0) return;
        const measurement = this.measurements[index];
        this.destroyMeasurementGraphics(measurement);
        this.measurements.splice(index, 1);
        if (this.currentMeasurementId === measurementId) {
            this.currentMeasurementId = this.measurements[this.measurements.length - 1]?.id || null;
        }
    }

    clearAllMeasurements() {
        this.previewPoint = null;
        this.startFreshOnNextPoint = false;
        this.destroyGraphics();
        this.measurements = [];
        this.currentMeasurementId = null;
    }

    layerControl(active: boolean) {
        active ? this.startMeasure() : this.deactivate(true);
    }

    layerReset() {
        this.clearAllMeasurements();
    }

    layerShow() {
        this.startMeasure();
    }

    layerHide() {
        this.deactivate(true);
    }

    layerShowHide() {
        this.layerControl(!this.active);
    }

    layerRequest() {
        this.startMeasure();
    }

    onEventBus() {
        this.$bus.$on(
            getMeasureDistanceToggleEvent(this.id),
            (payload: any) => {
                this.layerControl(Boolean(payload?.active));
            },
            this
        );
        if (this.id) {
            this.$bus.$on(
                this.id,
                (active: any, state: InteractWithLayerOptions) => {
                    if (typeof active === "boolean") this.layerControl(active);
                },
                this
            );
        }
        forEach(this.onInteraction, (item: any) => {
            this.$bus.$on(item.id, (payload: any, other: any) => this.onInteractionBus(payload, other, item), this);
        });
    }

    onInteractionBus(payload: any, other: any, item: any) {
        this.paramInteraction = mergeWith({}, this.paramInteraction, payload, (objectValue, sourceValue) => {
            if (Array.isArray(objectValue)) return sourceValue;
        });
        if (other && item.layerDownstreamAction !== "layerFocus") {
            (<any>this)?.[other.layerOnType]?.();
        } else if ((<any>this)[item.layerDownstreamAction]) {
            (<any>this)[item.layerDownstreamAction]();
        }
    }

    static staticConfig: any;
    static staticData: any;
    static staticInteraction: any;
    static getConfigs: (config: { configuration: any[] }) => any;
}

MeasureDistanceXZ3d.staticData = data;
MeasureDistanceXZ3d.staticConfig = settings;
MeasureDistanceXZ3d.staticInteraction = interaction;
MeasureDistanceXZ3d.getConfigs = getConfigs;

export default MeasureDistanceXZ3d;
