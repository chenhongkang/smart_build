import { Vue, Component } from 'vue-property-decorator';
import * as echarts from 'echarts';
import axios from 'axios';

const WithRender = require('./index.html');
require('./index.scss');

type Alert = { tag: string; title: string; time: string; content: string; loc: string; desc: string };
type TrendRange = {
  times: string[]; accepted: number[]; filed: number[]; closed: number[];
  total: number; deltaText: string; up: boolean;
};

// 接口不可用时，三档切换仍能有不同数据（静态回退）
function fallbackTrends(): { [key: string]: TrendRange } {
  const a = [40, 120, 90, 110, 150], f = [60, 150, 70, 130, 160], c = [90, 130, 80, 120, 140];
  const byDay = (days: number) => {
    const times: string[] = [], accepted: number[] = [], filed: number[] = [], closed: number[] = [];
    for (let i = 0; i < days; i++) {
      const k = i % 5;
      times.push(`11-${String(25 - days + i).padStart(2, '0')}`);
      accepted.push(a[k] * 5); filed.push(f[k] * 5); closed.push(c[k] * 5);
    }
    return { times, accepted, filed, closed, total: accepted.reduce((s, v) => s + v, 0), deltaText: '— 静态数据', up: false };
  };
  return {
    '当天': { times: ['13:00', '14:00', '15:00', '16:00', '17:00'], accepted: a, filed: f, closed: c,
             total: 1250, deltaText: '↓ 94 (-8.92%)', up: false },
    '近7天': byDay(7),
    '近30天': byDay(30)
  };
}

@Component
@WithRender
export default class CityOrderHifi extends Vue {
  // ===== 自适应缩放 =====
  // 以 .hifi-host 容器的真实尺寸为准（ResizeObserver 监听），避免嵌入预览/iframe 中
  // window.innerHeight 与实际可见高度不一致、或首屏 fit 时机过早导致画布被裁切。
  fitScale = 1;
  private fitHost: HTMLElement | null = null;
  private fitObserver: ResizeObserver | null = null;
  onResize = () => this.fit();
  // 取多个尺寸来源的最小值：嵌入预览/外层缩放时某些值会虚高，
  // 取最小可保证画布始终完整落入真实可见区，不再裁切标题和导航。
  private visibleSize(): [number, number] {
    const el = this.fitHost;
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const widths = [window.innerWidth, el && el.clientWidth, vv && vv.width].filter((v): v is number => typeof v === 'number' && v > 0);
    const heights = [window.innerHeight, el && el.clientHeight, vv && vv.height].filter((v): v is number => typeof v === 'number' && v > 0);
    return [widths.length ? Math.min(...widths) : 1920, heights.length ? Math.min(...heights) : 1080];
  }
  fit() {
    const [w, h] = this.visibleSize();
    const scale = Math.min(w / 1920, h / 1080);
    this.fitScale = scale > 0 ? scale : 1;
  }
  get screenStyle() {
    const [w, h] = this.visibleSize();
    // 用可见尺寸计算居中偏移，不依赖父容器（避免预览面板虚高导致画布被裁）
    const left = Math.max(0, (w - 1920 * this.fitScale) / 2);
    const top = Math.max(0, (h - 1080 * this.fitScale) / 2);
    return { transform: `translate(${left}px, ${top}px) scale(${this.fitScale})` };
  }

  // ===== 静态数据（1:1 移植自 v0.2）=====
  kpis = [
    { icon: '▤', value: '1470', label: '立案累计', color: 'c-cyan' },
    { icon: '✓', value: '1200', label: '结案累计', color: 'c-green' },
    { icon: '◈', value: '92.4', label: '秩序指数', color: 'c-purple' },
    { icon: '▦', value: '6', label: '高发类型数', color: 'c-orange' },
    { icon: '⚠', value: '2', label: '预警数', color: 'c-pink' }
  ];
  disposals = [
    { icon: '▤', value: '1524', label: '上报数', color: 'c-cyan' },
    { icon: '▣', value: '1298', label: '处置数', color: 'c-orange' },
    { icon: '✓', value: '1470', label: '立案数', color: 'c-green' },
    { icon: '◈', value: '1200', label: '结案数', color: 'c-purple' },
    { icon: '⌕', value: '1341', label: '巡查数', color: 'c-cyan' },
    { icon: '☑', value: '1124', label: '办结数', color: 'c-green' }
  ];
  indicatorTabs = ['当天', '近7天', '近30天'];
  indicatorTab = '当天';
  highTabs = ['高发来源', '高发类型', '高发区域'];
  highTab = '高发来源';
  diagTabs = ['趋势', '类型', '区域'];
  diagTab = '趋势';
  navs = ['城市运行体征', '城管秩序', '智能分析', '物联管理', '考核评价'];
  // 中央玄奘地图：与 /map 预览使用同一套 scene-preview 场景
  sceneUid = '5dc686bb1e9a4cb6974794dcc46ea768';
  get sceneFrameUrl() {
    const base = process.env.BASE_URL || '/';
    return `${base}scene-preview/index.html#${encodeURIComponent(this.sceneUid)}`;
  }

  rankData: [string, number][] = [
    ['街面秩序', 120], ['市容环境', 120], ['户外广告', 90],
    ['公共设施', 60], ['道路交通', 150], ['垃圾处理', 19]
  ];
  rankMax = 160;

  // 高发类型：环形图 + 分类列表（示例图1）
  typeData = [
    { name: '街面秩序', value: '3', pct: '14%', color: '#2ee8ff', num: 3 },
    { name: '公共设施', value: '1个', pct: '5%', color: '#4a90ff', num: 1 },
    { name: '园林绿化设施', value: '9个', pct: '41%', color: '#e0a860', num: 9 },
    { name: '环境卫生', value: '5个', pct: '23%', color: '#43f0a8', num: 5 },
    { name: '宣传广告', value: '4个', pct: '18%', color: '#8fa9c0', num: 4 }
  ];
  typeTotal = 22;
  // 图表数据：接口返回后覆盖；接口不可用时保留以下静态值
  trendByRange: { [key: string]: TrendRange } = fallbackTrends();
  get trendData() { return this.trendByRange[this.indicatorTab] || fallbackTrends()['当天']; }
  get indicatorValue() { return String(this.trendData.total); }
  get indicatorDelta() { return this.trendData.deltaText; }
  get indicatorUp() { return this.trendData.up; }
  hotWords = [
    { name: '油烟扰民', value: 322, color: '#2ee8ff' },
    { name: '违规停车', value: 200, color: '#b98cff' },
    { name: '噪声扰民', value: 721, color: '#43f0a8' },
    { name: '加大整治力度', value: 150, color: '#ffb14e' }
  ];
  // 高发区域：区县表格（示例图2）
  areaData: [string, number, number, string][] = [
    ['汉阳区', 505, 460, '86.51%'],
    ['江岸区', 505, 460, '86.51%'],
    ['汉口区', 505, 460, '86.51%'],
    ['武昌区', 505, 460, '86.51%'],
    ['高新区', 505, 460, '86.51%']
  ];

  alerts: Alert[] = [
    { tag: '违法停车', title: '占道经营投诉', time: '2023-05-18 16:12:03', content: '上报内容：车辆占道', loc: '事件地址：天津市河西区', desc: '机动车占用人行道经营，占用面积约12平方米，已通知属地大队到场处置。' },
    { tag: 'APP投诉', title: '油烟扰民预警', time: '2023-05-18 16:12:03', content: '上报内容：均瑶大厦', loc: '事件地址：天津市河西区', desc: '餐饮门店油烟排放超标，周边居民多次投诉，预警等级为重大，建议联合环保部门核查。' },
    { tag: '噪声扰民', title: '施工噪声预警', time: '2023-05-18 14:30:11', content: '上报内容：解放东路', loc: '事件地址：天津市和平区', desc: '夜间施工噪声超标，累计发生3次，已推送至属地执法部门处理。' },
    { tag: '垃圾处理', title: '垃圾堆放预警', time: '2023-05-18 09:20:45', content: '上报内容：建设路', loc: '事件地址：天津市南开区', desc: '生活垃圾临时堆放点未及时清运，影响市容环境，建议属地环卫站加派清运车辆。' }
  ];
  alertStart = 0;
  get visibleAlerts() { return this.alerts.slice(this.alertStart, this.alertStart + 3); }

  // ===== 案件列表弹窗（智能预警 · 查看更多）=====
  caseModalShow = false;
  selectedCaseId = '';
  caseSearch = '';
  caseTime = '全部时间';
  caseArea = '全部区域';
  caseType = '全部类型';
  casePage = 1;
  casePageSize = 6;
  caseTimeOptions = ['全部时间', '今日', '近7天', '近30天'];
  caseAreaOptions = ['全部区域', '汉阳区', '江岸区', '汉口区', '武昌区', '高新区'];
  caseTypeOptions = ['全部类型', '街面秩序', '市容环境', '户外广告', '公共设施', '道路交通', '垃圾处理'];
  caseList = [
    { id: '202205182801', type: '非机动车乱停放', source: '监督员上报', time: '2026-11-24 15:11:03', area: '汉阳区', cat: '街面秩序', status: '待受理', thumb: '▣' },
    { id: '202205182802', type: '出店经营', source: '视频巡查', time: '2026-11-24 11:32:08', area: '江岸区', cat: '市容环境', status: '处理中', thumb: '▤' },
    { id: '202205182803', type: '户外广告破损', source: '监督员上报', time: '2026-11-24 09:20:45', area: '汉口区', cat: '户外广告', status: '处置超期', thumb: '▧' },
    { id: '202205182804', type: '路灯损坏', source: '市民热线', time: '2026-11-23 16:48:12', area: '武昌区', cat: '公共设施', status: '立案派遣', thumb: '◈' },
    { id: '202205182805', type: '机动车乱停放', source: '视频巡查', time: '2026-11-23 10:15:30', area: '高新区', cat: '道路交通', status: '核查结案', thumb: '▣' },
    { id: '202205182806', type: '垃圾堆放', source: '监督员上报', time: '2026-11-22 14:22:09', area: '汉阳区', cat: '垃圾处理', status: '处理中', thumb: '▦' },
    { id: '202205182807', type: '占道经营', source: 'APP投诉', time: '2026-11-22 08:10:55', area: '江岸区', cat: '街面秩序', status: '待受理', thumb: '▤' },
    { id: '202205182808', type: '油烟扰民', source: '市民热线', time: '2026-11-20 19:33:21', area: '汉口区', cat: '市容环境', status: '处置超期', thumb: '◈' },
    { id: '202205182809', type: '道路破损', source: '视频巡查', time: '2026-11-20 07:45:00', area: '高新区', cat: '公共设施', status: '核查结案', thumb: '▧' },
    { id: '202205182810', type: '违法停车', source: '监督员上报', time: '2026-11-15 13:12:40', area: '武昌区', cat: '道路交通', status: '作废', thumb: '▣' },
    { id: '202205182811', type: '店外经营', source: 'APP投诉', time: '2026-11-15 09:08:17', area: '汉阳区', cat: '街面秩序', status: '处理中', thumb: '▤' },
    { id: '202205182812', type: '广告牌匾乱设', source: '视频巡查', time: '2026-11-05 16:55:03', area: '江岸区', cat: '户外广告', status: '立案派遣', thumb: '▧' },
    { id: '202205182813', type: '绿地占用', source: '监督员上报', time: '2026-11-05 10:20:11', area: '汉口区', cat: '市容环境', status: '待受理', thumb: '◈' },
    { id: '202205182814', type: '垃圾满溢', source: '市民热线', time: '2026-10-28 08:44:29', area: '高新区', cat: '垃圾处理', status: '处理中', thumb: '▦' }
  ];
  caseTotal = 14;
  remoteCases = false;
  get filteredCases() {
    if (this.remoteCases) return this.caseList; // 后端已完成筛选与分页
    const kw = this.caseSearch.trim().toLowerCase();
    return this.caseList.filter(c => {
      if (kw && ![c.id, c.type, c.source].some(v => v.toLowerCase().includes(kw))) return false;
      const d = c.time.slice(0, 10);
      if (this.caseTime === '今日' && d !== '2026-11-24') return false;
      if (this.caseTime === '近7天' && d < '2026-11-18') return false;
      if (this.caseTime === '近30天' && d < '2026-10-25') return false;
      if (this.caseArea !== '全部区域' && c.area !== this.caseArea) return false;
      if (this.caseType !== '全部类型' && c.cat !== this.caseType) return false;
      return true;
    });
  }
  get caseTotalPages() {
    if (this.remoteCases) return Math.max(1, Math.ceil(this.caseTotal / this.casePageSize));
    return Math.max(1, Math.ceil(this.filteredCases.length / this.casePageSize));
  }
  get pagedCases() {
    if (this.remoteCases) return this.caseList;
    return this.filteredCases.slice((this.casePage - 1) * this.casePageSize, this.casePage * this.casePageSize);
  }
  get caseTotalDisplay() { return this.remoteCases ? this.caseTotal : this.filteredCases.length; }
  statusClass(s: string) {
    return ({ '待受理': 's-wait', '处理中': 's-doing', '处置超期': 's-late', '立案派遣': 's-send', '核查结案': 's-done', '作废': 's-void' } as any)[s] || 's-wait';
  }

  // ===== 后端接口 =====
  async loadDashboard() {
    try {
      const { data } = await axios.get('/api/dashboard');
      this.kpis = data.kpis;
      this.disposals = data.disposals;
      this.rankData = data.highSource.map((r: any[]) => [r[0], r[1]] as [string, number]);
      this.typeData = data.highType;
      this.typeTotal = data.typeTotal;
      this.areaData = data.highArea.map((r: any[]) => [r[0], r[1], r[2], r[3]] as [string, number, number, string]);
      if (data.trends) this.trendByRange = data.trends;
      this.hotWords = data.hotWords;
      this.alerts = data.alerts;
    } catch (e) {
      console.warn('[city-order-hifi] dashboard 接口不可用，使用静态数据', e);
    }
  }
  async loadCases() {
    try {
      const { data } = await axios.get('/api/cases', {
        params: {
          time: this.caseTime, area: this.caseArea, type: this.caseType,
          keyword: this.caseSearch, page: this.casePage, pageSize: this.casePageSize
        }
      });
      this.caseList = data.list;
      this.caseTotal = data.total;
      this.remoteCases = true;
    } catch (e) {
      this.remoteCases = false;
      console.warn('[city-order-hifi] cases 接口不可用，使用静态数据', e);
    }
  }

  // ===== 弹层 =====
  modalShow = false;
  modalTitle = '预警详情';
  modalKV: [string, string][] = [];

  // ===== 交互 =====
  switchTab(field: 'indicatorTab' | 'highTab' | 'diagTab', value: string) {
    (this as any)[field] = value;
    if (field === 'indicatorTab') {
      this.updateLineChart();
    }
    if (field === 'highTab' && value === '高发类型') {
      this.$nextTick(() => this.ensureTypeChart());
    }
  }
  moreAlert() {
    this.caseModalShow = true;
    this.casePage = 1;
    this.selectedCaseId = '';
    this.caseSearch = ''; this.caseTime = '全部时间'; this.caseArea = '全部区域'; this.caseType = '全部类型';
    this.loadCases();
  }
  // 点击案件 → 在玄奘地图上定位并打点
  locateCase(c: any) {
    this.selectedCaseId = c.id;
    if (typeof c.lng !== 'number' || typeof c.lat !== 'number') return;
    const frame = this.$refs.mapFrame as HTMLIFrameElement;
    const win: any = frame && frame.contentWindow;
    if (win && typeof win.__showCaseOnMap === 'function') {
      win.__showCaseOnMap(c.lng, c.lat, `${c.id} · ${c.type}`);
    }
  }
  closeCaseModal() {
    this.caseModalShow = false;
    this.selectedCaseId = '';
    const frame = this.$refs.mapFrame as HTMLIFrameElement;
    const win: any = frame && frame.contentWindow;
    if (win && typeof win.__clearCaseMarker === 'function') win.__clearCaseMarker();
  }
  onCaseFilter() { this.casePage = 1; this.loadCases(); }
  casePageTo(p: number) {
    if (p >= 1 && p <= this.caseTotalPages) { this.casePage = p; this.loadCases(); }
  }
  showAlert(i: number) {
    const a = this.alerts[i];
    this.modalTitle = '预警详情 · ' + a.title;
    this.modalKV = [
      ['预警类型', a.tag],
      ['发生时间', a.time],
      ['事件地址', a.loc.replace('事件地址：', '')],
      ['上报内容', a.content.replace('上报内容：', '')],
      ['详细描述', a.desc],
      ['预警编号', 'W-00' + (i + 1)]
    ];
    this.modalShow = true;
  }

  // ===== 图表实例 =====
  private charts: echarts.ECharts[] = [];

  mounted() {
    this.fitHost = this.$el as HTMLElement;
    this.fit();
    window.addEventListener('resize', this.onResize);
    // 监听宿主容器尺寸变化（iframe / 侧栏预览等场景下 innerHeight 可能滞后）
    if (typeof ResizeObserver !== 'undefined' && this.fitHost) {
      this.fitObserver = new ResizeObserver(() => this.fit());
      this.fitObserver.observe(this.fitHost);
    }
    if (window.visualViewport) window.visualViewport.addEventListener('resize', this.onResize);
    // 多时机兜底：首帧、下一帧、加载完成后各算一次，确保拿到最终可见尺寸
    requestAnimationFrame(() => this.fit());
    this.$nextTick(() => this.fit());
    // 先取接口数据，再用接口值初始化图表（ref 此时可用）
    this.$nextTick(async () => {
      await this.loadDashboard();
      this.fit();
      this.initLineChart();
      this.initHotChart();
      window.addEventListener('resize', this.onChartResize);
    });
  }
  beforeDestroy() {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('resize', this.onChartResize);
    if (window.visualViewport) window.visualViewport.removeEventListener('resize', this.onResize);
    if (this.fitObserver) { this.fitObserver.disconnect(); this.fitObserver = null; }
    this.charts.forEach(c => c.dispose());
    this.charts = [];
  }
  onChartResize = () => this.charts.forEach(c => c.resize());

  // 折线图：案件指标分析（三档共用配置，切换时整体替换数据）
  private lineChart: echarts.ECharts | null = null;
  private lineChartOption() {
    const d = this.trendData;
    const peak = Math.max(1, ...d.accepted, ...d.filed, ...d.closed);
    const step = peak > 1000 ? 500 : peak > 400 ? 100 : peak > 200 ? 50 : 20;
    const yMax = Math.ceil(peak * 1.15 / step) * step;
    const labelInterval = d.times.length > 10 ? Math.ceil(d.times.length / 8) - 1 : 0;
    return {
      backgroundColor: 'transparent',
      grid: { left: 46, right: 12, top: 34, bottom: 26 },
      tooltip: { trigger: 'axis', backgroundColor: 'rgba(6,26,46,.95)', borderColor: '#2ee8ff', textStyle: { color: '#dff2ff', fontSize: 12 } },
      legend: { data: ['受理', '立案', '结案'], top: 2, right: 6, itemWidth: 12, itemHeight: 8, textStyle: { color: '#a9cfe9', fontSize: 10 } },
      xAxis: { type: 'category', boundaryGap: false, data: d.times,
        axisLine: { lineStyle: { color: 'rgba(120,180,230,.4)' } },
        axisLabel: { color: '#8fb9d9', fontSize: 10, interval: labelInterval }, axisTick: { show: false } },
      yAxis: { type: 'value', max: yMax, splitNumber: 6, axisLabel: { color: '#8fb9d9', fontSize: 10 },
        splitLine: { lineStyle: { color: 'rgba(90,150,210,.14)' } }, axisLine: { show: false } },
      series: [
        { name: '受理', type: 'line', smooth: true, symbol: 'circle', symbolSize: d.times.length > 10 ? 3 : 6, data: d.accepted,
          lineStyle: { width: 2, color: '#ffb14e', shadowColor: '#ffb14e', shadowBlur: 8 }, itemStyle: { color: '#ffb14e' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(255,177,78,.22)' }, { offset: 1, color: 'rgba(255,177,78,0)' }]) } },
        { name: '立案', type: 'line', smooth: true, symbol: 'circle', symbolSize: d.times.length > 10 ? 3 : 6, data: d.filed,
          lineStyle: { width: 2, color: '#b98cff', shadowColor: '#b98cff', shadowBlur: 8 }, itemStyle: { color: '#b98cff' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(185,140,255,.18)' }, { offset: 1, color: 'rgba(185,140,255,0)' }]) } },
        { name: '结案', type: 'line', smooth: true, symbol: 'circle', symbolSize: d.times.length > 10 ? 3 : 6, data: d.closed,
          lineStyle: { width: 2, color: '#43f0a8', shadowColor: '#43f0a8', shadowBlur: 8 }, itemStyle: { color: '#43f0a8' },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: 'rgba(67,240,168,.18)' }, { offset: 1, color: 'rgba(67,240,168,0)' }]) } }
      ]
    };
  }
  private initLineChart() {
    const el = this.$refs.lineChart as HTMLElement;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chart.setOption(this.lineChartOption());
    this.lineChart = chart;
    this.charts.push(chart);
  }
  private updateLineChart() {
    if (!this.lineChart) return;
    this.lineChart.setOption(this.lineChartOption(), true);
  }

  // 高发类型环形图（切到该 Tab 时才初始化，v-show 保证 DOM 已存在）
  private typeChart: echarts.ECharts | null = null;
  private ensureTypeChart() {
    if (this.typeChart) { this.typeChart.resize(); return; }
    const el = this.$refs.typeChart as HTMLElement;
    if (!el || !el.clientWidth) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', backgroundColor: 'rgba(6,26,46,.95)', borderColor: '#2ee8ff',
        textStyle: { color: '#dff2ff', fontSize: 12 }, formatter: '{b}: {c} 件 ({d}%)' },
      series: [
        { type: 'pie', radius: ['56%', '76%'], center: ['50%', '50%'], startAngle: 90,
          label: { show: false }, labelLine: { show: false },
          itemStyle: { borderColor: '#06182c', borderWidth: 3 },
          data: this.typeData.map(t => ({ value: t.num, name: t.name, itemStyle: { color: t.color } })) },
        { type: 'pie', radius: ['0%', '52%'], center: ['50%', '50%'], silent: true,
          label: { show: true, position: 'center', formatter: '{a|' + this.typeTotal + '}\n{b|案件总数}',
            rich: { a: { color: '#fff', fontSize: 30, fontWeight: 700, lineHeight: 40, textShadowBlur: 10, textShadowColor: '#2ee8ff' },
                    b: { color: '#8fc6ef', fontSize: 12, lineHeight: 20 } } },
          labelLine: { show: false }, data: [{ value: 1, itemStyle: { color: 'rgba(8,32,58,.35)' } }] }
      ]
    });
    this.typeChart = chart;
    this.charts.push(chart);
  }

  // 热词环形图
  private initHotChart() {
    const el = this.$refs.hotChart as HTMLElement;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: 'canvas' });
    chart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', backgroundColor: 'rgba(6,26,46,.95)', borderColor: '#2ee8ff', textStyle: { color: '#dff2ff' } },
      series: [
        { type: 'pie', radius: ['52%', '72%'], center: ['50%', '52%'], startAngle: 90,
          label: { show: false }, labelLine: { show: false }, itemStyle: { borderColor: '#051628', borderWidth: 3 },
          data: this.hotWords.map(h => ({ value: h.value, name: h.name, itemStyle: { color: h.color } })) },
        { type: 'pie', radius: ['0%', '50%'], center: ['50%', '52%'], silent: true,
          label: { show: true, position: 'center', formatter: '热词\n分析', color: '#dff2ff', fontSize: 16, lineHeight: 24, fontWeight: 600 },
          labelLine: { show: false }, data: [{ value: 1, itemStyle: { color: 'rgba(10,44,78,.4)' } }] }
      ],
      graphic: this.hotWords.map((h, hi) => {
        const pos = [
          { left: 'center', top: '10%' }, { left: '5%', top: '30%' },
          { right: '5%', top: '44%' }, { left: 'center', bottom: '8%' }
        ][hi] || { left: 'center', bottom: '8%' };
        return { type: 'text', ...pos, style: { text: `${h.name} ${h.value}`, fill: h.color, font: '12px Microsoft YaHei' } };
      })
    });
    this.charts.push(chart);
  }
}
