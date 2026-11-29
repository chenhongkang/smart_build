import { Vue, Component } from 'vue-property-decorator';
import { loadPreviewCards } from '../../view/package-card';
import { getRouteUrl } from '@/common/utils/route-url';
const WithRender = require('./index.html');
require('./index.scss');

const cache = new Map<string, Promise<any>>();
const base = process.env.BASE_URL || '/';
const json = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw Error(String(r.status));
  return r.json();
};

// 单序列：折线/柱状通用
const series = (names: string[], values: number[], unit = '件') => ({
  type: 'StaticData',
  cardData: names.map((text, i) => ({ name: String(i + 1), text, value: values[i], unit, default: false }))
});
// 多序列折线
const multiSeries = (items: { text: string; values: number[]; unit: string }[], labels: string[]) => ({
  type: 'StaticData',
  cardData: items.map((it, i) => ({
    name: String(i + 1), text: it.text,
    value: labels.map((t, j) => ({ name: String(j), text: t, value: it.values[j], unit: it.unit }))
  }))
});
// 表格行数据
const rows = (headers: string[], data: any[][]) => ({
  type: 'StaticData',
  cardData: data.map(row => row.map((v, i) => ({ name: 'field' + i, text: headers[i], value: String(v) })))
});

function configured(source: any, changes: Record<string, Record<string, any>>) {
  const config = JSON.parse(JSON.stringify(source));
  for (const group of config.configuration) {
    for (const item of group.value || []) {
      if (changes[group.name] && Object.prototype.hasOwnProperty.call(changes[group.name], item.name)) {
        item.value = changes[group.name][item.name];
      }
    }
  }
  return config;
}

// 表格组件：自定义列宽、可点击行
const PackageGrid = Vue.extend({
  props: ['card', 'headers', 'rows', 'widths', 'slotId', 'height', 'selectable'],
  computed: {
    gridConfig(): any {
      return configured(this.card.config, {
        screen: { x: 0, y: 0, height: this.height },
        slides: { isLoop: false, isAutoplay: false, perview: this.rows.length },
        rowStyle: { customScheme: this.widths.map((size: number, i: number) => ({ name: i + 1, size, color: '#e6f5ff' })) },
        header: { height: 28, fontSize: 16, fillingColor: '#153c58' },
        body: { fontSize: 16, oddFillingColor: '#102e49', fillingColor: '#0d2941' }
      });
    },
    gridData(): any { return rows(this.headers, this.rows); }
  },
  mounted() {
    const annotate = () => {
      this.$el.setAttribute('role', 'table');
      this.$el.querySelectorAll('.card-content').forEach((row: Element, i: number) => {
        row.setAttribute('role', 'row');
        Array.from(row.children).forEach((cell: Element) => cell.setAttribute('role', i ? 'cell' : 'columnheader'));
        if (this.selectable && i) {
          row.classList.add('alert-row');
          row.setAttribute('tabindex', '0');
          row.setAttribute('aria-label', '查看详情：' + (row.textContent || '').trim());
        }
      });
    };
    annotate();
    const observer = new MutationObserver(annotate);
    observer.observe(this.$el, { childList: true, subtree: true });
    this.$once('hook:beforeDestroy', () => observer.disconnect());
  },
  render(h) {
    const activate = (e: Event) => {
      const row = (e.target as Element).closest('.alert-row');
      if (row && this.selectable) {
        const index = Array.from(this.$el.querySelectorAll('.alert-row')).indexOf(row);
        this.$emit('choose', index);
      }
    };
    return h(this.card.componentName, {
      class: 'uo-grid', attrs: { id: this.slotId },
      props: { config: this.gridConfig, data: this.gridData, packagesPath: this.card.packagePath },
      nativeOn: {
        click: activate,
        keydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(e); } }
      }
    });
  }
});

// 图表组件：自定义画布尺寸与留白
const PackageChart = Vue.extend({
  props: ['card', 'data', 'w', 'h', 'configPatch'],
  computed: {
    chartConfig(): any {
      return configured(this.card.config, Object.assign({
        screen: { x: 0, y: 0, width: this.w, height: this.h },
        slider: { openLoop: false, number: 6 },
        legendConfig: { legendShow: false },
        centerConfig: { titleContent: '合计（件）', iconShow: false },
        legend: { show: false },
        margin: { open: true, left: 40, right: 15, top: 22, bottom: 32 },
        yAxis: { unit: '件' },
        label: { labelShow: true, fontSize: 14 },
        xAxis: { axisLabelFontSize: 13, maxAxisLabelNum: 8 }
      }, this.configPatch || {}));
    }
  },
  render(h) {
    return h(this.card.componentName, {
      props: { config: this.chartConfig, data: this.data, packagesPath: this.card.packagePath },
      style: { width: this.w + 'px', height: this.h + 'px' }
    });
  }
});

@WithRender
@Component({ components: { PackageGrid, PackageChart } })
export default class CityOrder extends Vue {
  url = getRouteUrl('/view/urban-operation/city-order');
  theme = base + 'theme/5c72565d-8264-4773-83b4-d1c55f8a3558/';

  cards: Record<string, any> = {};
  kpiGrain = '天';
  typeTab = '街面秩序';
  roadRegion = '全域';
  diagTab = 0;
  areaPeriod = '本周';
  moreAlerts = false;
  selectedAlert = -1;

  // 顶部 5 KPI：立案累计 / 结案累计 / 秩序指数 / 高发类型数 / 预警数
  kpi = {
    type: 'StaticData',
    cardData: [
      { name: '1', text: '立案累计', value: 1470, unit: '件', total: 0, percent: '', tendency: 'up', default: false },
      { name: '2', text: '结案累计', value: 1200, unit: '件', total: 0, percent: '', tendency: 'up', default: false },
      { name: '3', text: '秩序指数', value: 92.4, unit: '分', total: 0, percent: '', tendency: 'up', default: false },
      { name: '4', text: '高发类型数', value: 6, unit: '类', total: 0, percent: '', tendency: 'equal', default: false },
      { name: '5', text: '预警数', value: 2, unit: '条', total: 0, percent: '', tendency: 'down', default: false }
    ]
  };

  typeNames = ['街面秩序', '市容环境', '户外广告', '公共设施', '道路交通', '垃圾处理'];
  typeCounts: Record<string, number[]> = {
    '街面秩序': [86, 64, 42, 38, 55, 31],
    '市容环境': [64, 86, 42, 38, 55, 31],
    '户外广告': [42, 64, 86, 38, 55, 31],
    '公共设施': [38, 64, 42, 86, 55, 31],
    '道路交通': [55, 64, 42, 38, 86, 31],
    '垃圾处理': [31, 64, 42, 38, 55, 86]
  };

  get orderLabels() {
    return this.kpiGrain === '时'
      ? ['08:00', '10:00', '12:00', '14:00', '16:00']
      : this.kpiGrain === '天'
        ? ['13:00', '14:00', '15:00', '16:00', '17:00']
        : ['周一', '周二', '周三', '周四', '周五'];
  }
  get orderValues() {
    return this.kpiGrain === '时'
      ? { a: [70, 88, 120, 96, 110], b: [52, 66, 92, 74, 88], c: [40, 58, 80, 63, 76] }
      : this.kpiGrain === '天'
        ? { a: [95, 120, 105, 138, 150], b: [60, 85, 72, 95, 110], c: [45, 62, 58, 80, 95] }
        : { a: [110, 132, 98, 142, 160], b: [72, 90, 66, 102, 118], c: [58, 74, 52, 88, 104] };
  }
  get orderData() {
    const v = this.orderValues;
    return multiSeries(
      [{ text: '受理', values: v.a, unit: '件' }, { text: '立案', values: v.b, unit: '件' }, { text: '结案', values: v.c, unit: '件' }],
      this.orderLabels
    );
  }
  get typeData() { return series(this.typeNames, this.typeCounts[this.typeTab]); }
  get typeBarData() {
    // A2025111 柱状需嵌套系列
    return { type:'StaticData', cardData: [{ name:'count', text:'案件数', value: series(this.typeNames, this.typeCounts[this.typeTab]).cardData }] };
  }
  get typeRows() {
    const idx = this.typeNames.indexOf(this.typeTab);
    return this.typeNames.map((name, i) => [name, this.typeCounts[this.typeTab][i], i === idx ? '聚焦' : '—']);
  }

  roadNames = ['建设路', '人民大道', '解放东路', '中山南路'];
  roadBase = [96, 89, 82, 76];
  get roadData() {
    const shift = this.roadRegion === '全域' ? 0 : -8;
    // PM202409118 排行：扁平 {name,text,value,unit}
    return {
      type: 'StaticData',
      cardData: this.roadNames.map((text, i) => ({
        name: String(i + 1), text,
        value: Math.max(1, this.roadBase[i] + shift), unit: '件'
      }))
    };
  }

  warnings = [
    ['W-001', '11-24 10:32', '建设路', '油溢路面'],
    ['W-002', '11-24 09:18', '人民大道', '井盖破损'],
    ['W-003', '11-23 16:05', '解放东路', '占道经营']
  ];
  get alertRows() { return this.warnings.slice(0, this.moreAlerts ? 3 : 2).map(w => [w[0], w[1], w[2]]); }
  get detailRows() { return this.warnings[this.selectedAlert].map((v, i) => [['编号', '时间', '地点', '描述'][i], v]); }

  diagnosis = [
    ['趋势诊断', '近周秩序指数由 88 分升至 92 分，整体平稳上行'],
    ['类型诊断', '街面秩序 86 件，在六类问题中最多'],
    ['区域诊断', '建设路、人民大道为高发路段，需加强巡查']
  ];

  areaData = [
    ['甲区', 520, 460, 92.4],
    ['乙区', 480, 430, 88.6],
    ['丙区', 410, 380, 85.2],
    ['丁区', 360, 330, 83.7]
  ];
  get areaRows() {
    return this.areaData.slice(0, 3).map(a => [a[0], a[1], a[2], a[3], '—']);
  }
  get areaChartData() {
    const rowsData = this.areaRows;
    return {
      type: 'StaticData',
      cardData: ['立案', '结案'].map((text, i) => ({
        name: String(i), text,
        value: rowsData.map((r, j) => ({ name: String(j), text: String(r[0]), value: Number(r[i + 1]), unit: '件' }))
      }))
    };
  }

  lineConfig = {
    screen: { x: 0, y: 0, width: 506, height: 130 },
    margin: { top: 10, bottom: 6 },
    legend: { show: false },
    animateConfig: { show: false },
    xAxis: { maxAxisLabelNum: 7 }
  };

  viewport = { '--city-vw': window.innerWidth + 'px', '--city-vh': window.innerHeight + 'px' };
  fitScale = 1;
  resizeBackdrop() {
    this.viewport = { '--city-vw': window.innerWidth + 'px', '--city-vh': window.innerHeight + 'px' };
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    this.fitScale = s > 0 && Number.isFinite(s) ? s : 1;
  }

  async mounted() {
    this.resizeBackdrop();
    window.addEventListener('resize', this.resizeBackdrop);
    const names = ['A2025248', 'A2025108', 'A2025111', 'PM202409118'];
    const loaded = await loadPreviewCards(
      names.map(name => ({ name, style: {} })),
      base,
      {
        fetchStyle: async (url: string) => JSON.parse(JSON.stringify(await json(url)), (_k, v) => (typeof v === 'string' && /^https?:\/\//i.test(v) ? '' : v)),
        fetchData: json,
        loadScript: (url: string) => new Promise<void>((ok, fail) => {
          const s = document.createElement('script');
          s.onload = () => ok();
          s.onerror = () => fail(Error(url));
          s.src = url;
          document.head.appendChild(s);
        }),
        getExport: (n: string) => (window as any)[n],
        register: (n: string, c: any) => Vue.component(n, c)
      },
      cache
    );
    loaded.forEach(c => this.$set(this.cards, c.name, c));
  }
  beforeDestroy() { window.removeEventListener('resize', this.resizeBackdrop); }
}
