<template>
  <main class="order-host">
    <div class="order-screen" :style="{ transform: `translate(-50%, -50%) scale(${scale})` }">
      <header class="order-mast">
        <span>城市运行监测 · 演示数据</span>
        <h1>城管秩序监测大屏</h1>
        <time>样例日期　2026-11-24</time>
      </header>
      <div class="order-column order-left">
        <panel title="基础信息"
          ><dl class="basic-grid">
            <div v-for="[name, value, unit] in basic" :key="name">
              <dt>
                <span class="basic-icon" aria-hidden="true"><city-icon :type="basicIcons[name]"/></span
                >{{ name }}
              </dt>
              <dd>
                {{ number(value) }}<small>{{ unit }}</small>
              </dd>
            </div>
          </dl></panel
        >
        <panel :title="flowTab"
          ><template #tools
            ><div class="switches">
              <button
                v-for="name in ['实时告警', '案件指数']"
                :key="name"
                :aria-pressed="flowTab === name"
                @click="flowTab = name"
              >
                {{ name }}
              </button>
            </div></template
          >
          <div class="order-banner">
            当日上报 <b>{{ number(reported) }}</b
            ><small>件</small>
          </div>
          <div v-if="flowTab === '案件指数'" class="index-dial">
            <g-ECharts
              class="index-ring"
              :init-options="{ width: 220, height: 206 }"
              :option="ring.option"
              @click="ringClick"
            />
            <span class="dial-label"><city-icon type="apartment" />案件流转</span>
            <button
              v-for="item in ring.items"
              :key="item.name"
              class="ring-key"
              :title="`${item.name}：${item.value} 件，占四项环节计数的 ${item.share}%`"
              @click="lookup('stage', item.name)"
            >
              <span><i :style="{ background: item.itemStyle.color }" />{{ item.name }}</span>
              <strong>{{ number(item.value) }} 件</strong><small>{{ item.share }}%</small>
            </button>
          </div>
          <div v-else class="flow-grid">
            <button v-for="[name, value] in stages" :key="name" @click="lookup('stage', name)">
              <span>{{ name }}</span
              ><strong>{{ number(value) }}<small>件</small></strong>
            </button>
          </div>
        </panel>
        <panel title="区域分析"
          ><div class="order-banner region-banner">
            整体结案率 <b>{{ rate(regionRows[regionRows.length - 1]) }}</b>
          </div>
          <table class="regions">
            <thead>
              <tr>
                <th v-for="label in ['区域', '上报', '立案', '处置', '结案', '结案率']" :key="label">
                  {{ label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in regionRows" :key="row[0]" @click="regionLookup(row[0])">
                <th>
                  <button @click.stop="regionLookup(row[0])">{{ row[0] }}</button>
                </th>
                <td v-for="(v, i) in row.slice(1)" :key="i">{{ number(v) }}</td>
                <td>{{ rate(row) }}</td>
              </tr>
            </tbody>
          </table>
          <p class="section-tip">结案率 = 结案数 ÷ 立案数</p></panel
        >
      </div>
      <div class="order-column order-right">
        <panel :title="analysisTab"
          ><template #tools
            ><div class="switches">
              <button
                v-for="name in ['来源分析', '类型分析']"
                :key="name"
                :aria-pressed="analysisTab === name"
                @click="analysisTab = name"
              >
                {{ name }}
              </button>
            </div></template
          >
          <div class="order-banner">
            上报总数 <b>{{ number(reported) }}</b
            ><small>件</small>
          </div>
          <div class="ranks">
            <button
              v-for="([name, value], i) in ranking"
              :key="name"
              :title="`${name}：${value} 件，点击反查`"
              @click="lookup(analysisTab === '来源分析' ? 'source' : 'type', name)"
            >
              <small>{{ String(i + 1).padStart(2, '0') }}</small
              ><span>{{ name }}</span
              ><i><em :style="{ width: (100 * value) / rankMax + '%' }"/></i><strong>{{ value }}</strong
              ><span v-if="analysisTab === '来源分析'" class="share"
                >{{ ((100 * value) / reported).toFixed(1) }}%</span
              >
            </button>
          </div>
        </panel>
        <panel :title="trendTab"
          ><template #tools
            ><div class="switches">
              <button
                v-for="name in ['趋势分析', '热词分析']"
                :key="name"
                :aria-pressed="trendTab === name"
                @click="trendTab = name"
              >
                {{ name }}
              </button>
            </div></template
          >
          <template v-if="trendTab === '趋势分析'"
            ><g-ECharts
              class="order-line"
              :init-options="{ width: 436, height: 154 }"
              :option="trendOption"
              @click="chartClick"
            />
            <div class="date-links" aria-label="按日期反查">
              <button
                v-for="[date, n] in trend"
                :key="date"
                :title="`${date}：${n} 件`"
                @click="lookup('date', date)"
              >
                {{ date.slice(5).replace('-', '/') }}
              </button>
            </div>
            <div class="diagnoses">
              <button
                v-for="([name], i) in diagnoses"
                :key="name"
                :aria-pressed="diagnosis === i"
                @click="diagnosis = i"
              >
                {{ name }}
              </button>
            </div>
            <p v-if="diagnoses[diagnosis]" class="diagnosis-text">{{ diagnoses[diagnosis][1] }}</p></template
          >
          <div v-else class="words">
            <button v-for="[name, value] in words" :key="name" @click="lookup('word', name)">
              {{ name }} <b>{{ value }}</b>
            </button>
          </div>
        </panel>
        <panel title="实时案件"
          ><template #tools
            ><div class="switches">
              <button @click="lookup('all', '全部案件')">查看列表 ›</button>
            </div></template
          >
          <div class="live-cases">
            <button v-for="item in cases" :key="item.id" @click="showDetail(item)">
              <b>{{ item.type }}</b
              ><time>{{ item.time }}</time
              ><span
                ><em>{{ item.source }}</em> · {{ item.region }} · {{ item.address }}</span
              >
            </button>
          </div></panel
        >
      </div>
      <footer class="order-foot">
        <nav aria-label="城管秩序专题导航">
          <ul class="order-topics">
            <li v-for="topic in topics" :key="topic.icon" :aria-current="topic.current ? 'page' : null">
              <span class="topic-medallion" aria-hidden="true"><city-icon :type="topic.icon" /></span>
              <span>{{ topic.label }}</span>
            </li>
          </ul>
        </nav>
      </footer>
    </div>
    <case-lookup v-if="dialog" :filter="dialog.filter" :record="dialog.record" @closed="dialog = null" />
  </main>
</template>
<script>
import CityIcon from 'ant-design-vue/es/icon';
import { indexRing } from './index-ring';
import Panel from '../../project-wuzhong/page-lifeline/LifelinePanel.vue';
import CaseLookup from './CaseLookup.vue';
import { basic, stages, indexes, sources, types, words, regions, trend, cases, diagnoses } from './data';
export default {
  name: 'CityOrderSingleScreen',
  components: { Panel, CaseLookup, CityIcon },
  data: () => ({
    basic,
    topics: [
      { label: '城市运行监测', icon: 'dashboard' },
      { label: '城管秩序', icon: 'safety-certificate', current: true },
      { label: '单屏总览', icon: 'appstore' }
    ],
    basicIcons: {
      社区数: 'bank',
      网格数: 'appstore',
      网格员数: 'team',
      在线人员数: 'user',
      车辆数: 'car',
      在线车辆数: 'environment'
    },
    stages,
    indexes,
    sources,
    types,
    words,
    regions,
    trend,
    cases,
    diagnoses,
    scale: 1,
    flowTab: '案件指数',
    analysisTab: '来源分析',
    trendTab: '趋势分析',
    diagnosis: 0,
    dialog: null
  }),
  computed: {
    ring() {
      return indexRing(this.indexes);
    },
    ranking() {
      return this.analysisTab === '来源分析' ? this.sources : this.types;
    },
    rankMax() {
      return Math.max(1, ...this.ranking.map(row => row[1]));
    },
    reported() {
      return this.sources.reduce((sum, row) => sum + row[1], 0);
    },
    regionRows() {
      const rows = this.regions.filter(row => row[0] !== '合计');
      return [...rows, ['合计', ...[1, 2, 3, 4].map(i => rows.reduce((sum, row) => sum + row[i], 0))]];
    },
    trendOption() {
      return {
        grid: { left: 42, right: 28, top: 24, bottom: 8 },
        tooltip: { trigger: 'axis', renderMode: 'richText', confine: true },
        xAxis: {
          type: 'category',
          data: this.trend.map(row => row[0]),
          axisLabel: { show: false },
          axisTick: { show: false },
          axisLine: { lineStyle: { color: '#367493' } }
        },
        yAxis: {
          type: 'value',
          name: '件',
          min: 0,
          max: 1500,
          interval: 300,
          nameGap: 5,
          nameTextStyle: { color: '#b8daeb' },
          axisLabel: { color: '#acccdb' },
          splitLine: { lineStyle: { color: '#235171' } }
        },
        series: [
          {
            name: '上报数',
            type: 'line',
            data: this.trend.map(row => row[1]),
            symbolSize: 9,
            itemStyle: { color: '#58deff' },
            lineStyle: { width: 2 },
            areaStyle: { color: '#167bb844' }
          }
        ]
      };
    }
  },
  mounted() {
    this.fit();
    window.addEventListener('resize', this.fit);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.fit);
  },
  methods: {
    fit() {
      this.scale = Math.min(this.$el.clientWidth / 1920, this.$el.clientHeight / 1080);
    },
    number(n) {
      return n.toLocaleString('zh-CN');
    },
    rate(row) {
      return row[2] ? ((100 * row[4]) / row[2]).toFixed(1) + '%' : '—';
    },
    regionLookup(name) {
      this.lookup(name === '合计' ? 'all' : 'region', name);
    },
    lookup(field, value) {
      const labels = {
        stage: '案件环节',
        region: '区域',
        source: '来源',
        type: '类型',
        date: '上报日期',
        word: '热词'
      };
      this.dialog = {
        filter: { field, value, caption: labels[field] ? `${labels[field]} · ${value}` : '全部案件' },
        record: null
      };
    },
    showDetail(record) {
      this.dialog = { filter: { field: 'all', value: '', caption: '全部案件' }, record };
    },
    ringClick(e) {
      if (e.componentType === 'series') this.lookup('stage', e.name);
    },
    chartClick(e) {
      if (e.componentType === 'series' && this.trend[e.dataIndex])
        this.lookup('date', this.trend[e.dataIndex][0]);
    }
  }
};
</script>
<style lang="scss" src="./screen.scss"></style>
