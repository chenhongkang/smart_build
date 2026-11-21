import { Vue, Component } from "vue-property-decorator";
import { loadPreviewCards } from "../view/package-card";

const WithRender = require("./index.html");
require("./index.scss");

const publicPath = process.env.BASE_URL || "/";
const loadingComponents = new Map<string, Promise<any>>();

async function fetchJson(url: string) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`加载失败 (${response.status})：${url}`);
    return response.json();
}

function loadPackageScript(url: string) {
    return new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = url;
        script.onload = () => resolve();
        script.onerror = () => {
            script.remove();
            reject(new Error(`组件脚本加载失败：${url}`));
        };
        document.head.appendChild(script);
    });
}

/* ---------- 演示数据（口径待确认，仅用于形态演示；同源数字保持一致） ---------- */

const FACILITY = [
    { name: "0", text: "果皮箱", value: 2480, unit: "个" },
    { name: "1", text: "取水点", value: 86, unit: "个" },
    { name: "2", text: "公共厕所", value: 342, unit: "个" },
    { name: "3", text: "燃气站", value: 57, unit: "个" },
    { name: "4", text: "投放点", value: 1260, unit: "个" }
];

// 5 项图标指标卡：A202552 为固定 5 槽布局，数据必须给满 5 项，否则末槽留白
const PATROL = [
    { name: "1", text: "在岗人员", value: 216, unit: "人", total: 0, percent: "", tendency: "up", default: false },
    { name: "2", text: "巡查上报", value: 198, unit: "条", total: 0, percent: "", tendency: "up", default: false },
    { name: "3", text: "发现问题", value: 34, unit: "个", total: 0, percent: "", tendency: "up", default: false },
    { name: "4", text: "处置完成", value: 31, unit: "个", total: 0, percent: "", tendency: "up", default: false },
    { name: "5", text: "超时未处置", value: 3, unit: "个", total: 0, percent: "", tendency: "up", default: false }
];

const VEHICLE = [
    { name: "环卫清扫车", count: "32", online: "28", rate: "87.5%" },
    { name: "厨余运输车", count: "18", online: "16", rate: "88.9%" },
    { name: "环卫洒水车", count: "24", online: "21", rate: "87.5%" },
    { name: "厨余收集车", count: "15", online: "13", rate: "86.7%" }
].map((row, index) => [
    { name: "field7", text: "序号", value: "/files/iconfont/illustration/57yW57uEIDM1.png", styleValue: 10 },
    { name: "field1", text: "车辆类型", value: row.name, styleValue: 10 },
    { name: "field2", text: "车辆数", value: row.count, styleValue: 20 },
    { name: "field4", text: "在线数", value: row.online, styleValue: 30 },
    { name: "field6", text: "在线率", value: row.rate, styleValue: 40 + index }
]);

const KPI = [
    { name: "1", text: "设施总数", value: 4225, unit: "个", total: 0, percent: "", tendency: "up", default: false },
    { name: "2", text: "今日案件", value: 57, unit: "件", total: 0, percent: "", tendency: "up", default: false },
    { name: "3", text: "今日告警", value: 23, unit: "条", total: 0, percent: "", tendency: "up", default: false },
    { name: "4", text: "今日办结", value: 41, unit: "件", total: 0, percent: "", tendency: "up", default: false }
];

const CASE_SOURCE = [
    ["市民投诉", 316], ["巡查上报", 248], ["视频识别", 190], ["12345 热线", 142], ["上级派遣", 86]
].map(([text, value], index) => ({
    name: String(index),
    text: String(text),
    value: { count: Number(value), unit: "件", rate: Number((Number(value) / 982).toFixed(4)) }
}));

// 环形/饼图：扁平结构 { name, text, value, unit }
const CASE_BIG = [
    ["市容环境", 1086], ["街面秩序", 842], ["公共设施", 613], ["园林绿化", 428], ["环境卫生", 356]
].map(([text, value], index) => ({
    name: String(index),
    text: String(text),
    value: Number(value),
    unit: "件"
}));

// 排名组件：{ name, text, value, unit, percent, total, tendency }
const CASE_UNIT = [
    ["环卫一所", 326], ["执法一队", 241], ["市政维护中心", 188], ["园林绿化中心", 142]
].map(([text, value], index) => ({
    name: String(index + 1),
    text: String(text),
    value: Number(value),
    unit: "件",
    percent: "",
    total: 0,
    tendency: "up",
    default: false
}));

// 案件识别告警：排行榜（按条数降序）
const ALARM_CASE = [
    ["垃圾分类投放点", 15], ["厨余车辆运输", 11], ["燃气场站", 8], ["门前三包", 6]
].map(([text, value], index) => ({
    name: String(index + 1),
    text: String(text),
    value: Number(value),
    unit: "条",
    percent: "",
    total: 0,
    tendency: "up",
    default: false
}));

// 车辆/人员异常：柱状图（分组序列）
const ALARM_ABNORMAL = [
    {
        name: "abnormal",
        text: "异常条数",
        value: [["车辆超速", 9], ["车辆偏离", 7], ["人员离岗", 5], ["超时停留", 4], ["设备离线", 2]]
            .map(([text, value], index) => ({ name: String(index), text: String(text), value: Number(value) }))
    }
];

/* ---------- 区域与组件定义 ---------- */

interface RegionSpec {
    id: string;
    title: string;
    pkg: string;
    data: any;
    boxW: number;
    boxH: number;
    designW: number;
    designH: number;
    crop?: boolean;
    /** 组件画布内内容的实际留白 [左, 右, 上, 下]（设计尺寸 px），用于把可见内容摆到卡片正中 */
    trim?: [number, number, number, number];
}

const REGIONS: RegionSpec[] = [
    // 左列
    { id: "R1", title: "城市设施情况", pkg: "PM202409207", data: { type: "StaticData", cardData: FACILITY }, boxW: 468, boxH: 269, designW: 464, designH: 260, trim: [4, 44, 20, 35] },
    { id: "R2", title: "巡查人员情况", pkg: "A202552", data: { type: "StaticData", cardData: PATROL }, boxW: 468, boxH: 154, designW: 464, designH: 160, trim: [5, 18, 1, 44] },
    { id: "R3", title: "车辆数据情况", pkg: "D20240904-2", data: { type: "StaticData", cardData: VEHICLE }, boxW: 468, boxH: 282, designW: 464, designH: 300, trim: [11, 24, 15, 95] },
    // 中部：核心指标横向数值条（按宽度铺满，多余高度裁切）
    { id: "R5", title: "核心指标", pkg: "A2025248", data: { type: "StaticData", cardData: KPI }, boxW: 852, boxH: 101, designW: 464, designH: 160, crop: true, trim: [0, 4, 1, 5] },
    // 右列
    { id: "R7A", title: "案件识别告警", pkg: "PM202409118", data: { type: "StaticData", cardData: ALARM_CASE }, boxW: 468, boxH: 219, designW: 464, designH: 280, trim: [67, 86, 12, 10] },
    { id: "R7B", title: "车辆/人员异常", pkg: "B2024242", data: { type: "StaticData", cardData: ALARM_ABNORMAL }, boxW: 468, boxH: 267, designW: 464, designH: 300, trim: [28, 49, 6, 16] }
];

const CASE_TABS = [
    { id: "T1", label: "案件来源", pkg: "PM202409020", data: { type: "StaticData", cardData: CASE_SOURCE }, designW: 464, designH: 260, trim: [48, 64, 10, 13] as [number, number, number, number] },
    { id: "T2", label: "案件大小类", pkg: "PM202409219", data: { type: "StaticData", cardData: CASE_BIG }, designW: 464, designH: 250, trim: [95, 118, 33, 26] as [number, number, number, number] },
    { id: "T3", label: "处置单位", pkg: "PM202409119", data: { type: "StaticData", cardData: CASE_UNIT }, designW: 464, designH: 300, trim: [71, 94, 12, 57] as [number, number, number, number] }
];

const VIDEO_TILES = ["广州市智感云", "垃圾分类点", "建废点", "厨余点", "燃气便民服务站"];

@WithRender
@Component
export default class BigScreen extends Vue {
    loading = true;
    error = "";
    // ?plain=1：去掉卡片背景与页面底色（纯洋红），仅用于量取组件内容范围
    plain = false;
    clock = "";
    tabIndex = 0;
    fitScale = 1;
    loaded: Record<string, any> = {};
    regions = REGIONS;
    tabs = CASE_TABS;
    videoTiles = VIDEO_TILES;
    timer: number | null = null;
    clockTimer: number | null = null;
    fitObserver: ResizeObserver | null = null;

    get currentTab() {
        return this.tabs[this.tabIndex];
    }

    created() {
        this.tick();
        this.clockTimer = window.setInterval(this.tick, 1000);
    }

    async mounted() {
        const query = new URLSearchParams(window.location.search);
        const initialTab = Number(query.get("tab"));
        if (Number.isInteger(initialTab) && initialTab >= 0 && initialTab < this.tabs.length) this.tabIndex = initialTab;
        this.plain = query.get("plain") === "1";
        this.updateFit();
        window.addEventListener("resize", this.updateFit);
        if (typeof ResizeObserver !== "undefined") {
            this.fitObserver = new ResizeObserver(() => this.updateFit());
            this.fitObserver.observe(this.$el as HTMLElement);
        }
        try {
            const names = [...new Set([...REGIONS.map(r => r.pkg), ...CASE_TABS.map(t => t.pkg)])];
            const cards = await loadPreviewCards(
                names.map(name => ({ name, style: {} })),
                publicPath,
                {
                    fetchStyle: fetchJson,
                    fetchData: fetchJson,
                    loadScript: loadPackageScript,
                    getExport: name => (window as any)[name],
                    register: (name, component) => Vue.component(name, component)
                },
                loadingComponents
            );
            cards.forEach((card: any) => {
                if ("config" in card) this.loaded[card.name] = card;
            });
            this.loading = false;
            this.timer = window.setInterval(() => {
                this.tabIndex = (this.tabIndex + 1) % this.tabs.length;
            }, 12000);
        } catch (error) {
            this.error = error instanceof Error ? error.message : String(error);
            this.loading = false;
        }
    }

    beforeDestroy() {
        if (this.timer) window.clearInterval(this.timer);
        if (this.clockTimer) window.clearInterval(this.clockTimer);
        if (this.fitObserver) this.fitObserver.disconnect();
        window.removeEventListener("resize", this.updateFit);
    }

    updateFit() {
        const host = this.$el as HTMLElement | undefined;
        const width = host ? host.clientWidth : window.innerWidth;
        const height = host ? host.clientHeight : window.innerHeight;
        const scale = Math.min(width / 1920, height / 1080);
        this.fitScale = scale > 0 && Number.isFinite(scale) ? scale : 1;
    }

    tick() {
        const now = new Date();
        const pad = (value: number) => String(value).padStart(2, "0");
        this.clock = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }

    card(pkg: string) {
        return this.loaded[pkg];
    }

    /**
     * 组件按自身设计尺寸渲染后整体等比缩放。
     * crop=true：只按宽度铺满，多余高度由容器裁切（适用于自身画布留白大的横条组件）。
     */
    scaleFor(pkg: string, boxW: number, boxH: number, designW: number, designH: number, crop?: boolean) {
        const scale = crop ? boxW / designW : Math.min(boxW / designW, boxH / designH);
        return scale > 0 && Number.isFinite(scale) ? scale : 1;
    }

    stageStyle() {
        // 舞台占满卡片内胆，组件在其中居中
        return {
            width: "100%",
            height: "100%"
        };
    }

    /**
     * 组件定位：
     * - 默认按 trim（组件画布内内容的实际留白）把可见内容摆到内胆正中
     * - crop：按宽度铺满、顶对齐，多余高度由舞台裁切
     */
    canvasStyle(pkg: string, boxW: number, boxH: number, designW: number, designH: number, moduleStyle: any, crop?: boolean, trim?: [number, number, number, number]) {
        const scale = this.scaleFor(pkg, boxW, boxH, designW, designH, crop);
        const base = {
            ...moduleStyle,
            position: "absolute" as const,
            width: designW + "px",
            height: designH + "px"
        };
        if (crop) {
            const [left, right] = trim || [0, 0];
            const dx = -((left - right) / 2) * scale;
            return {
                ...base,
                left: `calc(50% + ${dx.toFixed(2)}px)`,
                top: "0px",
                transform: `translate(-50%, 0) scale(${scale})`,
                transformOrigin: "center top"
            };
        }
        if (!trim) {
            return {
                ...base,
                left: "0px",
                top: "0px",
                transform: `scale(${scale})`,
                transformOrigin: "top left"
            };
        }
        const [left, right, top, bottom] = trim;
        const dx = -((left - right) / 2) * scale;
        const dy = -((top - bottom) / 2) * scale;
        return {
            ...base,
            left: `calc(50% + ${dx.toFixed(2)}px)`,
            top: `calc(50% + ${dy.toFixed(2)}px)`,
            transform: `translate(-50%, -50%) scale(${scale})`,
            transformOrigin: "center center"
        };
    }
}
