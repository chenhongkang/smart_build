import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { createZoomAdapter, clamp, formatScaleLabel, normalizeZoomControlConfig } from "./utils";
import { NormalizedZoomControlConfig, WukongMapType, WukongZoomControlConfig, ZoomAdapter } from "./interface";
import "./index.scss";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender
};

const ZOOM_CONTROL_BASE_SIZE = {
    button: { w: 56, h: 171 },
    slider: { w: 72, h: 332 }
};
const ZOOM_SCALE_LINE_BASE_WIDTH = 54;

@WithRender
@Component(componentOpts)
export default class WukongMapZoomControl extends Vue {
    @Prop() emap!: any;
    @Prop({ default: "map" }) mapType!: WukongMapType;
    @Prop({ default: () => ({}) }) zoomControl!: WukongZoomControlConfig;
    @Prop({ default: null }) onResetCenter!: (() => void) | null;

    adapter: ZoomAdapter | null = null;
    currentZoom = 1;
    dragZoom = 1;
    minZoom = 1;
    maxZoom = 20;
    isDragging = false;
    currentHeading = 0;
    unwatchZoomChange: (() => void) | null = null;
    unwatchHeadingChange: (() => void) | null = null;
    initZoomTimers: number[] = [];

    get normalizedConfig(): NormalizedZoomControlConfig {
        return normalizeZoomControlConfig(this.zoomControl);
    }

    get isSliderMode() {
        return this.normalizedConfig.mode === "slider";
    }

    get rootStyle() {
        const config = this.normalizedConfig;
        const baseSize = ZOOM_CONTROL_BASE_SIZE[config.mode];
        const boxWidth = Math.max(config.w, baseSize.w);
        const boxHeight = Math.max(config.h, baseSize.h);
        const scale = this.zoomControlScale;
        return {
            left: `${config.x}px`,
            top: `${config.y}px`,
            width: `${boxWidth}px`,
            height: `${boxHeight}px`,
            "--zoom-control-base-width": `${baseSize.w}px`,
            "--zoom-control-base-height": `${baseSize.h}px`,
            "--zoom-control-scale": `${scale}`
        };
    }

    get displayZoom() {
        return Math.round(this.isDragging ? this.dragZoom : this.currentZoom);
    }

    get sliderPercent() {
        const value = this.isDragging ? this.dragZoom : this.currentZoom;
        const range = this.maxZoom - this.minZoom;
        if (range <= 0) return 0;
        return ((value - this.minZoom) / range) * 100;
    }

    get sliderThumbStyle() {
        return {
            bottom: `${this.sliderPercent}%`
        };
    }

    get sliderFillStyle() {
        return {
            height: `${this.sliderPercent}%`
        };
    }

    get canZoomIn() {
        return this.currentZoom < this.maxZoom;
    }

    get canZoomOut() {
        return this.currentZoom > this.minZoom;
    }

    get scaleLabel() {
        return formatScaleLabel(this.currentZoom, this.mapType, this.emap, this.scaleLinePixelWidth);
    }

    get scaleLinePixelWidth() {
        return ZOOM_SCALE_LINE_BASE_WIDTH * this.zoomControlScale;
    }

    get zoomControlScale() {
        const config = this.normalizedConfig;
        const baseSize = ZOOM_CONTROL_BASE_SIZE[config.mode];
        const boxWidth = Math.max(config.w, baseSize.w);
        const boxHeight = Math.max(config.h, baseSize.h);
        return Math.min(boxWidth / baseSize.w, boxHeight / baseSize.h);
    }

    get canRotateMap() {
        return this.mapType === "globe";
    }

    get compassPointerStyle() {
        return {
            transform: `rotate(${this.currentHeading}deg)`
        };
    }

    @Watch("emap", { immediate: true })
    onEmapChange() {
        this.bindAdapter();
    }

    @Watch("mapType")
    onMapTypeChange() {
        this.bindAdapter();
    }

    @Watch("zoomControl", { deep: true })
    onZoomControlChange() {
        if (this.normalizedConfig.visible) this.initZoomState();
    }

    beforeDestroy() {
        this.clearZoomWatcher();
        this.clearHeadingWatcher();
        this.clearInitZoomTimers();
        this.removeDragListeners();
    }

    bindAdapter() {
        this.clearZoomWatcher();
        this.clearHeadingWatcher();
        this.adapter = null;
        if (!this.emap) return;
        this.adapter = createZoomAdapter(this.emap, this.mapType);
        this.initZoomState();
        this.unwatchZoomChange = this.adapter.onZoomChange(zoom => this.syncZoom(zoom));
        this.syncHeading();
        this.unwatchHeadingChange = this.adapter.onHeadingChange(heading => this.syncHeading(heading));
    }

    initZoomState() {
        this.clearInitZoomTimers();
        this.syncZoomRange();
        this.syncZoom();
        const refreshZoomState = () => {
            this.syncZoomRange();
            this.syncZoom();
        };
        refreshZoomState();
        [100, 300, 800].forEach(delay => {
            const timer = window.setTimeout(refreshZoomState, delay);
            this.initZoomTimers.push(timer);
        });
    }
    syncZoomRange() {
        if (!this.adapter) return;
        const applyRange = (range: { minZoom?: number; maxZoom?: number } | undefined) => {
            if (!range) return;
            this.minZoom = range.minZoom ?? this.minZoom;
            this.maxZoom = range.maxZoom ?? this.maxZoom;
            if (this.maxZoom < this.minZoom) {
                const minZoom = this.minZoom;
                this.minZoom = this.maxZoom;
                this.maxZoom = minZoom;
            }
            this.currentZoom = clamp(this.currentZoom, this.minZoom, this.maxZoom);
            this.dragZoom = clamp(this.dragZoom, this.minZoom, this.maxZoom);
        };
        let rangeAppliedByCallback = false;
        const range = this.adapter.getZoomRange(rangeFromCallback => {
            rangeAppliedByCallback = true;
            applyRange(rangeFromCallback);
        });
        if (!rangeAppliedByCallback) applyRange(range);
    }

    syncHeading(headingFromEvent?: number) {
        if (!this.adapter) return;
        const applyHeading = (heading: number | undefined) => {
            if (heading === undefined) return;
            this.currentHeading = this.normalizeHeading(heading);
        };
        if (headingFromEvent !== undefined) {
            applyHeading(headingFromEvent);
            return;
        }
        this.adapter.getHeading(applyHeading);
    }

    syncZoom(zoomFromEvent?: number) {
        if (!this.adapter || this.isDragging) return;
        const applyZoom = (zoom: number | undefined, state?: { heading?: number }) => {
            if (zoom === undefined || this.isDragging) return;
            this.currentZoom = clamp(zoom, this.minZoom, this.maxZoom);
            this.dragZoom = this.currentZoom;
        };
        if (zoomFromEvent !== undefined) {
            applyZoom(zoomFromEvent);
            return;
        }
        this.adapter.getZoom(applyZoom);
    }
    onZoomIn() {
        if (!this.adapter || !this.canZoomIn) return;
        this.adapter.zoomIn();
        this.refreshAfterZoom();
    }

    onZoomOut() {
        if (!this.adapter || !this.canZoomOut) return;
        this.adapter.zoomOut();
        this.refreshAfterZoom();
    }

    onResetNorth() {
        if (!this.adapter) return;
        this.currentHeading = 0;
        this.adapter.resetNorth();
        this.refreshAfterRotate();
    }

    onRotateClockwise() {
        this.rotateMap(45);
    }

    onRotateAntiClockwise() {
        this.rotateMap(-45);
    }

    rotateMap(delta: number) {
        if (!this.adapter || !this.canRotateMap) return;
        this.currentHeading = this.normalizeHeading(this.currentHeading + delta);
        this.adapter.rotateBy(delta);
        this.refreshAfterRotate();
    }

    handleResetCenter() {
        if (typeof this.onResetCenter === "function") {
            this.onResetCenter();
        } else {
            console.warn("[WukongMapZoomControl] missing reset center handler");
        }
        this.refreshAfterZoom();
    }

    onTrackClick(event: MouseEvent) {
        if (this.isDragging) return;
        const zoom = this.getZoomFromEvent(event);
        this.dragZoom = zoom;
        this.commitSliderZoom();
    }

    onThumbMouseDown(event: MouseEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragging = true;
        this.dragZoom = this.currentZoom;
        document.addEventListener("mousemove", this.onDragMove);
        document.addEventListener("mouseup", this.onDragEnd);
    }

    onDragMove = (event: MouseEvent) => {
        this.dragZoom = this.getZoomFromEvent(event);
    };

    onDragEnd = () => {
        this.commitSliderZoom();
        this.removeDragListeners();
    };

    commitSliderZoom() {
        if (!this.adapter) return;
        const nextZoom = clamp(Math.round(this.dragZoom), this.minZoom, this.maxZoom);
        this.currentZoom = nextZoom;
        this.dragZoom = nextZoom;
        this.adapter.setZoom(nextZoom);
        this.refreshAfterZoom();
    }

    refreshAfterZoom() {
        window.setTimeout(() => this.syncZoom(), 120);
        window.setTimeout(() => this.syncZoom(), 360);
    }

    refreshAfterRotate() {
        window.setTimeout(() => this.syncHeading(), 120);
        window.setTimeout(() => this.syncHeading(), 360);
    }

    normalizeHeading(heading: number) {
        const normalizedHeading = ((heading % 360) + 360) % 360;
        return normalizedHeading < 0.5 || 360 - normalizedHeading < 0.5 ? 0 : normalizedHeading;
    }

    getZoomFromEvent(event: MouseEvent) {
        const track = this.$refs.track as HTMLElement;
        if (!track) return this.currentZoom;
        const rect = track.getBoundingClientRect();
        const percent = clamp((rect.bottom - event.clientY) / rect.height, 0, 1);
        const zoom = this.minZoom + percent * (this.maxZoom - this.minZoom);
        return clamp(Math.round(zoom), this.minZoom, this.maxZoom);
    }

    removeDragListeners() {
        this.isDragging = false;
        document.removeEventListener("mousemove", this.onDragMove);
        document.removeEventListener("mouseup", this.onDragEnd);
    }

    clearInitZoomTimers() {
        this.initZoomTimers.forEach(timer => window.clearTimeout(timer));
        this.initZoomTimers = [];
    }
    clearZoomWatcher() {
        if (this.unwatchZoomChange) {
            this.unwatchZoomChange();
            this.unwatchZoomChange = null;
        }
    }

    clearHeadingWatcher() {
        if (this.unwatchHeadingChange) {
            this.unwatchHeadingChange();
            this.unwatchHeadingChange = null;
        }
    }
}
