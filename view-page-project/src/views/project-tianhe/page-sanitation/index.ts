import { Vue, Component } from "vue-property-decorator";
import { loadPreviewCards } from "../../view/package-card";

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

/* ---------- 演示数据（口径待确认；同源数字保持一致，全部记录在交接文档） ---------- */

const FACILITY = [
    { name: "0", text: "果皮箱", value: 2480, unit: "个" },
    { name: "1", text: "环卫取水点", value: 86, unit: "个" },
    { name: "2", text: "公共厕所", value: 342, unit: "个" },
    { name: "3", text: "燃气便民服务站点", value: 57, unit: "个" },
    { name: "4", text: "垃圾分类投放点", value: 1260, unit: "个" }
];

// A202552 固定 5 槽布局，数据必须给满 5 项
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

const CASE_BIG = [
    ["市容环境", 1086], ["街面秩序", 842], ["公共设施", 613], ["园林绿化", 428], ["环境卫生", 356]
].map(([text, value], index) => ({
    name: String(index),
    text: String(text),
    value: Number(value),
    unit: "件"
}));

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
    trim?: [number, number, number, number];
}

const REGIONS: RegionSpec[] = [
    { id: "R1", title: "城市设施情况", pkg: "PM202409207", data: { type: "StaticData", cardData: FACILITY }, boxW: 468, boxH: 269, designW: 464, designH: 260, trim: [0, 6, 4, 10] },
    { id: "R2", title: "巡查人员情况", pkg: "A202552", data: { type: "StaticData", cardData: PATROL }, boxW: 468, boxH: 154, designW: 464, designH: 160, trim: [4, 6, 2, 6] },
    { id: "R3", title: "车辆数据情况", pkg: "D20240904-2", data: { type: "StaticData", cardData: VEHICLE }, boxW: 468, boxH: 282, designW: 464, designH: 300, trim: [8, 10, 6, 12] },
    { id: "R5", title: "核心指标", pkg: "A2025248", data: { type: "StaticData", cardData: KPI }, boxW: 852, boxH: 101, designW: 464, designH: 160, crop: true, trim: [0, 6, 0, 112] },
    { id: "R7A", title: "案件识别告警", pkg: "PM202409118", data: { type: "StaticData", cardData: ALARM_CASE }, boxW: 468, boxH: 219, designW: 464, designH: 280, trim: [8, 12, 6, 12] },
    { id: "R7B", title: "车辆/人员异常", pkg: "B2024242", data: { type: "StaticData", cardData: ALARM_ABNORMAL }, boxW: 468, boxH: 267, designW: 464, designH: 300, trim: [8, 10, 6, 12] }
];

const CASE_TABS = [
    { id: "T1", label: "案件来源", pkg: "PM202409020", data: { type: "StaticData", cardData: CASE_SOURCE }, designW: 464, designH: 260, trim: [48, 64, 10, 13] as [number, number, number, number] },
    { id: "T2", label: "案件大小类", pkg: "PM202409219", data: { type: "StaticData", cardData: CASE_BIG }, designW: 464, designH: 250, trim: [95, 118, 33, 26] as [number, number, number, number] },
    { id: "T3", label: "处置单位", pkg: "PM202409119", data: { type: "StaticData", cardData: CASE_UNIT }, designW: 464, designH: 300, trim: [71, 94, 12, 57] as [number, number, number, number] }
];

const VIDEO_TILES = ["广州市智感云", "垃圾分类点", "建废点", "厨余点", "燃气便民服务站"];

/* 垂直方向对称留白比例：可见内容上下各留内胆高度的该比例。
   避免组件顶住内胆上下沿（贴边）；缩放收紧后可见内容中心仍对齐内胆中心，故上下留白天然一致。 */
const VERTICAL_INSET_RATIO = 0.05;

/* 组件缩放增益：用户要求 R3（车辆数据）/R7A（案件识别告警）宽高调大一些。
   在常规等比缩放结果上乘该系数整体放大（不变形、中心对齐不变，故上下留白仍对称），
   并由 cardStyle 内的 sCeil 钳制到"不溢出内胆"的几何上限。 */
const REGION_SCALE_BOOST: Record<string, number> = {
    R3: 1.2,
    R7A: 1.2
};

/* 内容重心垂直补偿（画布 px，正=下移）：UMD 组件内部真实内容的重心常与 widget 框中心不重合
   （如车辆表格只有4行、组件画布预留更多高度，内容压在上半部），trim 声明的可见边界框不准真实重心。
   经截图图像分析实测各卡片内容区上下留白差校准，把真实内容重心拉回内容区中心，使上下留白一致。 */
const CONTENT_NUDGE_Y: Record<string, number> = {
    R1: 4, R2: 10, R3: 33, R7A: -3
};

/* ---------- 区域几何表：卡片背景(card-bg)的位置尺寸 + 内胆留白 ----------
   组件用固定 top/left 定位到内胆中心（SKILL.md 第 59-63 行要求）。
   与 SCSS 中 .ths-r* 的坐标保持一致；bar/bh/pad-x 为卡片内胆上/下/左右留白。 */
interface RegionBox {
    left: number;
    top: number;
    width: number;
    height: number;
    bar: number;   // 顶栏高
    bh: number;    // 底留白
    padX: number;  // 左右留白
}
const REGION_BOX: Record<string, RegionBox> = {
    R1: { left: 0, top: 96, width: 508, height: 350, bar: 43, bh: 38, padX: 14 },
    R2: { left: 0, top: 458, width: 508, height: 235, bar: 43, bh: 38, padX: 14 },
    R3: { left: 0, top: 705, width: 508, height: 363, bar: 43, bh: 38, padX: 14 },
    R4: { left: 520, top: 96, width: 880, height: 587, bar: 77, bh: 67, padX: 14 },
    R5: { left: 520, top: 695, width: 880, height: 161, bar: 32, bh: 28, padX: 14 },
    R6: { left: 1412, top: 96, width: 508, height: 300, bar: 43, bh: 38, padX: 14 },
    R7A: { left: 1412, top: 408, width: 508, height: 300, bar: 43, bh: 38, padX: 14 },
    R7B: { left: 1412, top: 720, width: 508, height: 348, bar: 43, bh: 38, padX: 14 },
    R8: { left: 520, top: 868, width: 880, height: 200, bar: 39, bh: 35, padX: 14 }
};

@WithRender
@Component
export default class SanitationScreen extends Vue {
    loading = true;
    error = "";
    clock = "";
    tabIndex = 0;
    fitScale = 1;
    canvasWidth = 1920;
    sceneFrameUrl = "";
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

        // 玄奘地图场景接入：参照 /map（MapPreview.vue）的 scene-preview 机制。
        // 支持 ?sceneUid=<场景UID>（也兼容 sceneId），有 UID 则加载真实底图；无 UID 降级为 SVG 占位。
        const sceneUid = (query.get("sceneUid") || query.get("sceneId") || "").trim();
        if (sceneUid) {
            this.sceneFrameUrl = `${publicPath}scene-preview/index.html#${encodeURIComponent(sceneUid)}`;
        }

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
        // 画布逻辑宽度随视口扩展：按当前缩放比例反算能铺满视口的宽度；
        // 多余宽度由中列（地图 R4/R5/R8）吸收、右列右移贴边，从而消除两侧留白且组件不拉伸变形
        this.canvasWidth = Math.max(1920, Math.round(width / this.fitScale));
    }

    /* 区域几何：以 1920 基准表为底，按画布实际宽度派生。
       中列 R4/R5/R8 加宽吸收多余宽度，右列 R6/R7A/R7B 整体右移贴右边界，左列保持 left:0 贴左边界 */
    box(regionId: string): RegionBox {
        const b = { ...REGION_BOX[regionId] };
        const dw = this.canvasWidth - 1920;
        if (dw <= 0) return b;
        if (regionId === "R4" || regionId === "R5" || regionId === "R8") {
            b.width += dw;
        } else if (regionId === "R6" || regionId === "R7A" || regionId === "R7B") {
            b.left += dw;
        }
        return b;
    }

    tick() {
        const now = new Date();
        const pad = (value: number) => String(value).padStart(2, "0");
        this.clock = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    }

    card(pkg: string) {
        return this.loaded[pkg];
    }

    /* 卡片背景(card-bg)的样式：由几何表精确控制位置尺寸，作为组件居中的参照框 */
    cardBgStyle(regionId: string) {
        const b = this.box(regionId);
        return {
            position: "absolute" as const,
            left: b.left + "px",
            top: b.top + "px",
            width: b.width + "px",
            height: b.height + "px",
            "--bar": b.bar + "px",
            "--bh": b.bh + "px",
            "--pad-x": b.padX + "px"
        } as any;
    }

    /* 卡片标题样式：定位在 card-bg 顶栏内（标题是 card-bg 的子节点，坐标相对 card-bg 左上角） 
       R4/R5/R8 顶栏更高、标题缩进更大，与原 .ths-r* 设计保持一致 */
    titleStyle(regionId: string) {
        const b = this.box(regionId);
        const titleLeft = regionId === "R4" ? 30 : regionId === "R5" ? 40 : regionId === "R8" ? 49 : 52;
        const titleSize = regionId === "R4" ? 17 : regionId === "R5" ? 13 : regionId === "R8" || regionId === "R7A" || regionId === "R7B" ? 14 : 15;
        return {
            left: titleLeft + "px",
            top: "0px",
            height: b.bar + "px",
            fontSize: titleSize + "px"
        };
    }

    /* R4/R8 等纯 DOM 内容节点：定位到 card-bg 内胆（顶栏之下、底留白之上、左右留白之间）
       R4 地图不设卡片背景，地图铺满整个区域框，不再内缩留白 */
    contentStyle(regionId: string) {
        const b = this.box(regionId);
        if (regionId === "R4") {
            return {
                position: "absolute" as const,
                left: b.left + "px",
                top: b.top + "px",
                width: b.width + "px",
                height: b.height + "px"
            };
        }
        return {
            position: "absolute" as const,
            left: (b.left + b.padX) + "px",
            top: (b.top + b.bar) + "px",
            width: (b.width - b.padX * 2) + "px",
            height: (b.height - b.bar - b.bh) + "px"
        };
    }

    /* 组件样式（SKILL.md：组件与背景分离，用固定 top/left 让可见内容在背景内胆中居中）
       核心：trim = 组件设计画布内“真正有内容的区域”相对画布四边的留白 [左,右,上,下]。
       缩放按“可见内容尺寸”铺满内胆（而非整块设计画布），再把“可见内容中心”严格对齐内胆中心。
       这样既消除画布内透明留白造成的偏小/偏心，也把上下留白降到最小。 */
    cardStyle(regionId: string, pkg: string, boxW: number, boxH: number, designW: number, designH: number, moduleStyle: any, crop?: boolean, trim?: [number, number, number, number]) {
        const b = this.box(regionId);
        const innerX = b.left + b.padX;
        const innerY = b.top + b.bar;
        const innerW = b.width - b.padX * 2;
        const innerH = b.height - b.bar - b.bh;

        const [tl, tr, tt, tb] = trim || [0, 0, 0, 0];
        const visW = Math.max(1, designW - tl - tr);  // 可见内容宽（设计坐标）
        const visH = Math.max(1, designH - tt - tb);  // 可见内容高（设计坐标）
        const visCx = tl + visW / 2;                   // 可见内容中心（设计坐标）
        const visCy = tt + visH / 2;
        const innerCx = innerX + innerW / 2;
        const innerCy = innerY + innerH / 2;

        if (regionId === "R3") {
            // 只取表头和实际四行：组件把 260px 表体按六个槽位排版。
            const tableH = 40 + (designH - 40) * VEHICLE.length / 6;
            const inset = 3 / this.fitScale;
            return {
                ...moduleStyle, position: "absolute" as const,
                left: (b.left + inset) + "px", top: (innerY + 1 + inset) + "px", // 标题定位起点含 1px 卡片边框
                width: designW + "px", height: designH + "px",
                clipPath: `inset(0 0 ${designH - tableH}px 0)`,
                transformOrigin: "top left",
                transform: `scale(${(b.width - 2 * inset) / designW}, ${(b.height - b.bar - 1 - 2 * inset) / tableH})`
            };
        }
        if (crop) {
            // 横向铺满条（R5）：横纵独立缩放（sx 铺满内胆宽、sy 按留白后的可用高度缩放），
            // 让 4 个 KPI 条在任意画布宽度下都完整显示、不裁切不超出，且上下留白一致（各留 5%）。
            // trim 已按组件真实内容边界校准（visH≈48px），sy 不会过度压缩导致布局崩坏。
            const sx = innerW / visW;
            const sy = (innerH * (1 - 2 * VERTICAL_INSET_RATIO)) / visH;
            const left = innerX - tl * sx;
            // 可见内容顶部 = innerY + 上留白；top = 内容顶部 - tt*sy
            const top = (innerY + innerH * VERTICAL_INSET_RATIO) - tt * sy;
            return {
                ...moduleStyle,
                position: "absolute" as const,
                left: left.toFixed(2) + "px",
                top: top.toFixed(2) + "px",
                width: designW + "px",
                height: designH + "px",
                transform: `scale(${sx.toFixed(5)}, ${sy.toFixed(5)})`,
                transformOrigin: "top left"
            };
        }

        // 常规组件：按可见内容等比例铺满内胆（高度方向预留上下对称留白），可见内容中心严格对齐内胆中心。
        // 宽度安全钳制：缩放不得让整块设计画布（designW）横向溢出内胆，避免 trim 估算偏小时右侧文字被裁。
        const sWidthSafe = innerW / designW;
        const sHeightWithInset = (innerH * (1 - 2 * VERTICAL_INSET_RATIO)) / visH;
        const baseScale = Math.min(innerW / visW, sHeightWithInset, sWidthSafe * 1.06);
        const boost = REGION_SCALE_BOOST[regionId];
        // 保留左右内边距，上下至少保留 2% 的可见区域间距。
        const sCeil = Math.min(sWidthSafe, innerH * 0.96 / visH);
        const s = boost ? Math.min(baseScale * boost, sCeil) : baseScale;
        // 巡查人员：仅扩展横向可见内容，每边减少 10 个视口像素的留白。
        const sx = regionId === "R2" ? s + 20 / (this.fitScale * visW) : s;
        const left = innerCx - visCx * sx;
        // 叠加内容重心补偿（画布坐标，与 top 同系），抵消组件内部内容偏上/偏下，使真实内容上下留白一致
        const top = innerCy - visCy * s + (CONTENT_NUDGE_Y[regionId] || 0) * (s / baseScale)
            + (regionId === "R7A" || regionId === "R2" ? 5 / this.fitScale : 0);
        return {
            ...moduleStyle,
            position: "absolute" as const,
            left: left.toFixed(2) + "px",
            top: top.toFixed(2) + "px",
            width: designW + "px",
            height: designH + "px",
            transform: `scale(${sx.toFixed(5)}, ${s.toFixed(5)})`,
            transformOrigin: "top left"
        };
    }
}
