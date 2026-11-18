import { Vue, Component, Prop, Watch } from "vue-property-decorator";
import { getFunction } from "@/common/utils/function";
import { cloneDeep, isEmpty } from "lodash-es";
import { EarthTranslucentControl } from "../earth-translucent-control";
import { ToolBG, Position } from "../tool-bg";
import "./index.scss";
import { SliderPanelControl } from "../slider-panel-control";
import { WeatherSimulation } from "../weather-simulation";
import { getMeasureDistanceStateEvent, getMeasureDistanceToggleEvent } from "@/common/utils/measure-distance-events";

const WithRender = require("./index.html");
const componentOpts = {
    // template: WithRender,
    components: { EarthTranslucentControl, ToolBG, SliderPanelControl, WeatherSimulation }
};

@WithRender
@Component(componentOpts)
export default class LayerToolBase extends Vue {
    @Prop({ type: Array }) tools!: any[];
    @Prop({ default: null }) emap!: any;
    @Prop({ default: "" }) measureTargetId!: string;

    iconStyle = { color: "#fff" };
    bgFillColor = "rgba(0,58,96,0.8)";

    toolList: any[] = [];

    toolStartPosition: Position[] = [];
    toolEndPosition: Position[] = [];
    toolPosition: Position[] = [];

    btnPosition = {};
    bgStyle = {};

    showTranslucentPanel: boolean = false; // 是否显示地形透明控制面板
    translucentPanelStyleType: string = "dark"; // 配置面板样式类型，dark，light，custome三种
    customeStyle: any = {}; // 用户自定义样式，对象内的属性名必须满足css样式名规范

    sliderPanelState: boolean = false; // 是否显示滑块控制面板
    weatherSimulationState: boolean = false;
    sliderPanelOptions: any = {};
    sliderMin: number = 0;
    sliderMax: number = 100;
    sliderSuffix: string = "%";
    sliderFn: Function = () => {};
    slideArgFn: Function = () => {};
    slideCloseFn: Function = () => {};
    sliceCloseArg: Array<any> = [];
    isVertical: boolean = false;
    panelTitle: string = "";
    sliderStep: number = 1;
    measureStateEventName: string = "";
    measureDefaultTargetId: string = "";

    get toolCount() {
        return this.toolList?.length || 0;
    }

    @Watch("tools", { immediate: true, deep: true })
    onToolsUpdate(nv: any[]) {
        if (!nv || isEmpty(nv)) return;
        this.toolList = cloneDeep(nv).slice(0, 8);
        this.syncMeasureDefaultState();
    }

    @Watch("measureTargetId", { immediate: true })
    onMeasureTargetChange(targetId: string, previousTargetId: string) {
        if (previousTargetId && this.measureStateEventName) {
            this.$bus.$off(this.measureStateEventName, this.onMeasureStateChange, this);
        }
        this.measureStateEventName = targetId ? getMeasureDistanceStateEvent(targetId) : "";
        this.measureDefaultTargetId = "";
        if (this.measureStateEventName) this.$bus.$on(this.measureStateEventName, this.onMeasureStateChange, this);
        this.syncMeasureDefaultState();
    }

    onMeasureStateChange(payload: any) {
        const tool = this.toolList.find(item => item.name === "measureDistance");
        if (tool) tool.state = Boolean(payload?.active);
    }

    syncMeasureDefaultState() {
        this.$nextTick(() => {
            if (!this.measureTargetId || this.measureDefaultTargetId === this.measureTargetId) return;
            const tool = this.toolList.find(item => item.name === "measureDistance");
            if (!tool) return;
            this.measureDefaultTargetId = this.measureTargetId;
            this.$bus.$emit(getMeasureDistanceToggleEvent(this.measureTargetId), { active: Boolean(tool.state) });
        });
    }

    getBtnPosition(position: Position) {
        this.btnPosition = position;
    }

    getToolStartPosition(position: Position[]) {
        this.toolStartPosition = position;
        this.bgStyle = {
            "transform-origin": `${position[0].top || 0} ${position[0].left || 0}`
        };
        this.toolPosition = position;
    }

    getToolEndPosition(position: Position[]) {
        this.toolEndPosition = position;
    }

    getToolIcon(tool: any) {
        let icon = tool.icon;
        if (icon.includes(",")) {
            const iconArr = icon.split(",");
            icon = tool.state ? iconArr[0] : iconArr[1];
        }
        return icon;
    }

    dealHook(hookFun: string | undefined) {
        if (!hookFun || typeof hookFun !== "string") return;
        try {
            return getFunction(hookFun);
        } catch (error) {
            console.error(error);
        }
    }

    onLayerToolClick(tool: any) {
        if (tool.name === "backCenter") {
            // 回到中心点功能，调用父组件内部封装函数，支持二三维及晶石
            (<any>this.$parent).backMapCenter();
        }
        if (tool.name === "getMapCenter") {
            // 获取中心点功能，调用父组件内部封装函数，支持二三维及晶石
            (<any>this.$parent).getCenter();
        }
        if (tool.name === "measureDistance") {
            if (!this.measureTargetId) return;
            tool.state = !tool.state;
            this.$bus.$emit(getMeasureDistanceToggleEvent(this.measureTargetId), { active: tool.state });
        }
        if (tool.name === "mapSwitch") {
            tool.state = !tool.state;
            // 二三维切换功能：支持三维、晶石地图
            if (tool.state) {
                this.emap.showGlobe3dMode();
            } else {
                this.emap.showGlobe2dMode();
            }
        }
        if (tool.name === "mapRotate") {
            // 地图旋转功能，支持三维、晶石地图
            this.emap.startLoopView(60);
        }
        if (tool.name === "setTerrainTranscluent") {
            // 设置地形半透明功能，支持三维及晶石
            const fn = this.dealHook(tool.fn);
            const state = (tool.state = !tool.state);
            this.setTerrainTranscluent(state, fn);
        }
        if (tool.name === "sliderTool") {
            const fn = this.dealHook(tool.fn);
            const state = (tool.state = !tool.state);
            this.showSliderPanel(state, fn);
        }
        if (tool.name === "weatherSimulation") {
            const state = (tool.state = !tool.state);
            this.showWeatherSimulation(state);
        }
        if (tool.name === "migrate" || tool.name === "customTool") {
            const fn = this.dealHook(tool.fn);
            tool.state = !tool.state;
            fn(this.emap, tool.state);
        }
        if (tool.name === "mapRotate_TG") {
            let jsonData = {
                enabled: true,
                duration: 60,
                direction: "clockwise",
                interruptable: true
            };

            this.emap.uniCall("rotateCamera", jsonData, (result: any) => {
                console.log("开始地图旋转", result);
            });
        }
        if (tool.name === "getMapCenter_TG") {
            (<any>this.$parent).getCenter();
        }
        if (tool.name === "backCenter_TG") {
            (<any>this.$parent).backMapCenter();
        }
        if (tool.name === "hideLayerFromLayerMenus") {
            (<any>this.$parent).hideLayerFromLayerMenus();
        }
    }

    setTerrainTranscluent(state: boolean, fn: Function) {
        this.showTranslucentPanel = state;
        if (state) {
            let { styleType, customeStyle } = fn(this.emap, state);
            if (!["dark", "light", "custome"].includes(styleType)) {
                console.log("styleType只能属于dark,light,custome三者其一");
                return;
            }
            this.translucentPanelStyleType = styleType;
            this.customeStyle = customeStyle;
        }
    }

    closeTranslucentPanel() {
        this.showTranslucentPanel = false;
        let tool = this.toolList.find(t => t.name === "setTerrainTranscluent");
        if (tool) {
            tool.state = false;
        }
    }

    showSliderPanel(state: boolean, fn: Function) {
        this.sliderPanelState = state;
        if (state) {
            const { slideRange, mapFn, argFn, suffix, closeFn, closeArg, style } = fn(this.emap, state);
            if (typeof mapFn !== "function" || !Array.isArray(slideRange) || slideRange.length !== 2) {
                console.log("自定义滑动条组件参数格式不对，请检查");
            }
            const { panelTitle, isVertical, step } = style;
            this.sliderMin = slideRange[0];
            this.sliderMax = slideRange[1];
            this.sliderSuffix = suffix ?? "%";
            this.slideCloseFn = closeFn;
            this.sliceCloseArg = closeArg;
            this.sliderFn = mapFn;
            this.slideArgFn = argFn;
            isVertical && (this.isVertical = isVertical);
            panelTitle && (this.panelTitle = panelTitle);
            step && (this.sliderStep = step);
        }
    }
    closeSliderPanel() {
        this.sliderPanelState = false;
        let tool = this.toolList.find(t => t.name === "sliderTool");
        if (tool) {
            tool.state = false;
        }
    }
    closeWeatherSimulation() {
        this.weatherSimulationState = false;
        let tool = this.toolList.find(t => t.name === "weatherSimulation");
        if (tool) {
            tool.state = false;
        }
    }

    showWeatherSimulation(state: boolean) {
        if (!state) this.emap.changeWeather({ type: "close" }); // 传递没有的类型就会清除效果
        this.weatherSimulationState = state;
    }

    onmouseover() {
        this.toolPosition = this.toolEndPosition;
    }

    onmouseout() {
        this.toolPosition = this.toolStartPosition;
    }

    beforeDestroy() {
        if (this.measureStateEventName) this.$bus.$off(this.measureStateEventName, this.onMeasureStateChange, this);
    }
}
