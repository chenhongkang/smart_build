<template>
  <main class="lifeline-host">
    <div class="lifeline-screen" :style="{ transform: `translate(-50%, -50%) scale(${scale})` }">
      <header class="mast">
        <span class="weather"><img :src="asset('weather')" alt="" />多云 25～32°C</span>
        <h1>吴忠市城市生命线安全监管平台</h1>
        <time datetime="2026-08-24T12:58:24">2026年08月24日　12:58:24　星期二</time>
      </header>
      <footer class="regulators" aria-label="监管专题（设计稿展示状态）">
        <component
          :is="i === 0 ? 'GasMenu' : 'div'"
          v-for="(label, i) in navigation"
          :key="label"
          class="regulator"
          :class="{ current: i === 0 }"
          :style="{ top: [100, 90, 80, 90, 100][i] + 'px' }"
        >
          <img :src="asset('nav-' + (i + 1))" alt="" />{{ label }}
        </component>
      </footer>
      <div class="column left">
        <lifeline-panel title="基础数据"
          ><dl class="facilities">
            <div v-for="([label, value, unit], i) in facilities" :key="label">
              <img :src="asset('facility-' + (i + 1))" alt="" />
              <dt>{{ label }}</dt>
              <dd>
                <b>{{ value }}</b
                >{{ unit }}
              </dd>
            </div>
          </dl></lifeline-panel
        >
        <lifeline-panel title="管网数据"
          ><template #tools
            ><span class="tabs"><span>压力</span><span>管龄</span></span></template
          >
          <div class="pipe-total">燃气管网总长： <b>{{ pressureSummary.total }}</b><small>km</small></div>
          <div class="pressure-chart">
            <div class="dial">
              <g-ECharts class="ring" :option="pressureSummary.option" />
              <img :src="asset('pressure')" alt="" /><span>管网压力</span>
            </div>
            <div
              v-for="item in pressureSummary.items"
              :key="item.label"
              class="legend"
              :class="item.position"
              :title="`${item.label}：${item.value}，占比 ${item.percent}%`"
            >
              <span><i :style="{ background: item.color }" />{{ item.label }}</span
              ><strong>{{ item.value }} &nbsp;[{{ item.percent }}%]</strong>
            </div>
          </div>
        </lifeline-panel>
        <lifeline-panel title="实时监测"
          ><template #tools
            ><span class="tabs"><span>更多分析</span></span></template
          >
          <div class="devices">设备总数： <b>238713</b>个</div>
          <table aria-label="燃气设备实时监测">
            <thead>
              <tr>
                <th v-for="col in columns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in equipment" :key="row[0]">
                <td v-for="(val, i) in row" :key="i">{{ val }}</td>
              </tr>
            </tbody>
          </table>
        </lifeline-panel>
      </div>
      <div class="column right">
        <lifeline-panel title="监测预警"
          ><div class="status-row">
            <div v-for="([label, val], i) in statuses" :key="label" :style="art('status-' + (i + 1))">
              <b>{{ val }}</b
              >{{ label }}
            </div>
          </div>
          <div class="rate">
            <b>70.83<small>%</small></b
            >报警处置办结率
          </div>
          <div class="records alerts">
            <article v-for="i in 2" :key="i">
              <header>20268190394 <time>2026-08-01 17:24:22</time></header>
              <p><em>案件概要：</em>燃气-压力计调压器掉线20261...</p>
              <p><em>案件地址：</em>宁夏回族自治区吴忠市利通利...</p>
            </article>
          </div>
        </lifeline-panel>
        <lifeline-panel title="隐患管理"
          ><div class="hazard-totals">
            <div v-for="[label, val] in hazards" :key="label">
              <b>{{ val }}<small>个</small></b
              >{{ label }}
            </div>
          </div>
          <div class="records cases">
            <article v-for="(state, i) in ['待整改', '已销号']" :key="state">
              <header>R202607251022150000000101</header>
              <p><em>案件概要：</em>吴忠市新村街249号新南天然气有限责任公司</p>
              <p>
                <em>案件地址：</em><span :class="i ? 'closed' : 'pending'">{{ state }}</span>
              </p>
            </article>
          </div>
        </lifeline-panel>
        <lifeline-panel title="风险管理"
          ><div class="risks">
            <div v-for="([label, val], i) in risks" :key="label" :style="art('risk-bg-' + (i + 1))">
              <img class="pedestal" :src="asset('base-' + (i + 1))" alt="" /><img
                class="risk-icon"
                :src="asset('risk-' + (i + 1))"
                alt=""
              /><span
                ><b>{{ val }}<small>次</small></b
                >{{ label }}</span
              >
            </div>
          </div></lifeline-panel
        >
      </div>
    </div>
  </main>
</template>
<script>
import LifelinePanel from './LifelinePanel.vue';
import GasMenu from './GasMenu.vue';
import { buildPressureSummary } from './pressure-summary';
const images = require.context('./assets', false, /\.png$/);
export default {
  name: 'WuzhongLifeline',
  components: { LifelinePanel, GasMenu },
  data: () => ({
    scale: 1,
    navigation: ['燃气监管', '供热监管', '供水监管', '排水监管', '桥梁监管'],
    facilities: [
      ['燃气企业', '3', '家'],
      ['天然气调压站', '1', '座'],
      ['液化石油气供应站', '2', '家'],
      ['液化石油气充装站', '2', '座'],
      ['汽车加气站', '22k', '座'],
      ['燃气管网', '605.55', 'km']
    ],
    pressures: [
      { label: '燃气高压管网', value: '1378.27', color: '#ff4b23', position: 'ne' },
      { label: '燃气次高压管网', value: '2549.06', color: '#129bd1', position: 'se' },
      { label: '燃气中压管网', value: '3389.33', color: '#b88e08', position: 'sw' },
      { label: '燃气低压管网', value: '2390.12', color: '#00a5a2', position: 'nw' }
    ],
    columns: ['设备类型', '报警数', '在线数', '离线数', '总数'],
    equipment: [
      ['燃气-压力技', 482, 482, 482, 482],
      ['燃气-新南-流量计', 0, 0, 0, 0],
      ['燃气-新南-阀井监测', 37, 37, 37, 37],
      ['燃气-新南-商业报警器', 2, 2, 2, 2]
    ],
    statuses: [
      ['待受理', 2],
      ['待派遣', 3],
      ['待处置', 0],
      ['结案', 3]
    ],
    hazards: [
      ['隐患总数', 145],
      ['待整改', 45],
      ['待核查', 31],
      ['已销号', 69]
    ],
    risks: [
      ['重大风险', 1],
      ['较大风险', 3],
      ['一般风险', 2],
      ['低风险', 4]
    ]
  }),
  computed: {
    pressureSummary() {
      return buildPressureSummary(this.pressures);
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
    asset(name) {
      return images('./' + name + '.png');
    },
    art(name) {
      return { backgroundImage: `url("${this.asset(name)}")` };
    },
    fit() {
      this.scale = Math.min(this.$el.clientWidth / 1920, this.$el.clientHeight / 1080);
    }
  }
};
</script>
<style lang="scss" src="./screen.scss"></style>
