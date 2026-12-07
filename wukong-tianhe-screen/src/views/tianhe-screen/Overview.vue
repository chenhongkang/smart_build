<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { watch } from 'vue'
import { init, use } from 'echarts/core'
import { PieChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { LegendComponent, TooltipComponent } from 'echarts/components'
import ScreenPanel from './components/ScreenPanel.vue'
import MapLayer from './components/MapLayer.vue'
import { createDefaultCards, EMPTY_VALUE, screenData as screenDataSeed } from './data/source'
import type { MetricItem, ScreenData } from './data/source'
import { applyWunengData } from './data/wuneng'

const images = import.meta.glob<string>('./assets/*.png', {
  eager: true,
  query: '?url',
  import: 'default'
})

const asset = (name: string): string => images[`./assets/${name}.png`] ?? ''
const art = (name: string): Record<string, string> => ({ backgroundImage: `url("${asset(name)}")` })

// 页面使用可响应副本，接口回填后卡片自动刷新；原始 screenDataSeed 只作空态底稿。
const live = reactive<ScreenData>(JSON.parse(JSON.stringify(screenDataSeed)) as ScreenData)
const defaults = createDefaultCards()
const hasValues = (items: MetricItem[]) => items.some(item => item.value !== EMPTY_VALUE)
const liveVehicles = computed(() => hasValues(live.vehicles))
const livePatrol = computed(() => hasValues(live.patrol))
const liveCases = computed(() => live.caseRecords !== undefined || hasValues([...live.caseSummary, ...Object.values(live.cases).flat()]))
const screenData = computed(() => ({ ...live,
  vehicles: liveVehicles.value ? live.vehicles : defaults.vehicles,
  patrol: livePatrol.value ? live.patrol : defaults.patrol,
  cases: liveCases.value ? live.cases : defaults.cases,
  caseSummary: liveCases.value ? live.caseSummary : defaults.caseSummary
}))
const dataSourceLabel = ref('悟能：正在查询天河区数据')
const dataSourceTip = ref('在 public/setting.js 配置 wunengUrl 后自动取数')

async function loadWuneng() {
  const result = await applyWunengData(live)
  if (!result.configured) {
    dataSourceLabel.value = '数据源：空态（未配置悟能地址）'
    dataSourceTip.value = result.reason || '未配置悟能服务地址'
    return
  }
  if (result.ok) {
    dataSourceLabel.value = `数据源：悟能已连接 · ${result.updated.length} 项`
    dataSourceTip.value = `已更新：${result.updated.join('、')}`
    return
  }
  dataSourceLabel.value = result.reason?.startsWith('未匹配到') ? `悟能：${result.reason}` : (result.updated.length ? '悟能：部分指标已更新' : '悟能：暂无可用数据')
  dataSourceTip.value = result.warnings.join('；') || result.reason || '悟能取数失败'
}

const scale = ref(1)
const clock = ref('')
let timer: number | undefined

const weekdays = ['日', '一', '二', '三', '四', '五', '六']
function tick() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  clock.value = `${d.getFullYear()}年${p(d.getMonth() + 1)}月${p(d.getDate())}日　${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}　星期${weekdays[d.getDay()]}`
}
function fit() {
  scale.value = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
}

onMounted(() => {
  tick()
  fit()
  timer = window.setInterval(tick, 1000)
  window.addEventListener('resize', fit)
  void loadWuneng()
})
onBeforeUnmount(() => {
  if (timer !== undefined) window.clearInterval(timer)
  window.removeEventListener('resize', fit)
})

const caseTabs = [
  { label: '来源分析', key: 'source' as const },
  { label: '类型分析', key: 'category' as const },
  { label: '处置分析', key: 'unit' as const }
]
const caseTab = ref(0)
const mapLayer=ref<InstanceType<typeof MapLayer>>()
const selectedCase=ref('')
const locationNotice=ref('')
function focusCase(row:NonNullable<ScreenData['caseRecords']>[number]) {
  selectedCase.value=row.id
  locationNotice.value=mapLayer.value?.locate(row.longitude,row.latitude,row.id) ?? '地图尚未就绪'
}
const records = computed(() => live.caseRecords ?? [])

use([PieChart, LegendComponent, TooltipComponent, CanvasRenderer])
const ringMount = ref<HTMLDivElement>()
let chart: ReturnType<typeof init> | undefined
let observer: ResizeObserver | undefined
function drawRing() {
  const vehicles = screenData.value.vehicles
  const total = Number(vehicles[0].value)
  const items = vehicles.slice(1).map(v => ({ name: v.label, value: Number(v.value) }))
  const sum = items.reduce((n, v) => n + v.value, 0)
  const valid = items.every(v => Number.isFinite(v.value) && v.value >= 0) && Number.isFinite(total) && total >= sum
  if (valid && total > sum) items.push({name: '其他车辆', value: total - sum})
  chart?.setOption({ animation: false, color: ['#ffa045','#36d8ff','#7194bd'], tooltip: { trigger: 'item', renderMode: 'richText' },
    legend: {orient:'vertical', right:15, top:'center', selectedMode:false, textStyle:{color:'#e7f6ff',fontSize:15}, formatter:(name:string) => `${name}  ${vehicles.find(v=>v.label===name)?.value ?? (total-sum)} 辆`},
    series: [{type:'pie', center:['30%','50%'], radius:['50%','80%'], label:{show:false}, stillShowZeroSum:false,
      data: valid ? items : items.map(v => ({...v,value:0}))}] }, true)
}
onMounted(() => {
  if (!ringMount.value) return
  chart = init(ringMount.value, undefined, { renderer: 'canvas' })
  drawRing()
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(ringMount.value)
})
watch(drawRingDependencies, drawRing)
function drawRingDependencies() { return screenData.value.vehicles.map(item => `${item.label}:${item.value}`) }
onBeforeUnmount(() => { observer?.disconnect(); chart?.dispose() })

const hovered = ref(false)
const focused = ref(false)
const dismissed = ref(false)
const submenuOpen = computed(() => !dismissed.value && (hovered.value || focused.value))
function leaveFocus(event: Event) {
  const current = event.currentTarget as HTMLElement
  focused.value = current.contains((event as FocusEvent).relatedTarget as Node | null)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && submenuOpen.value) dismissed.value = true
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <main class="tianhe-host">
    <div class="tianhe-screen" :style="{ transform: `translate(-50%, -50%) scale(${scale})` }">
      <MapLayer ref="mapLayer" :cases="records" /><output v-if="locationNotice" class="focus-notice">{{ locationNotice }}</output>

      <header class="mast">
        <span class="weather"><img :src="asset('weather')" alt="" />{{ screenData.weather }}</span>
        <h1>{{ screenData.title }}</h1>
        <span class="source-status" :title="dataSourceTip">{{ dataSourceLabel }}</span>
        <time>{{ clock }}</time>
      </header>

      <div class="column left">
        <ScreenPanel title="城市设施情况">
          <dl class="facilities">
            <div v-for="(item, i) in screenData.facilities" :key="item.label">
              <img :src="asset('facility-' + (i + 1))" alt="" />
              <dt>{{ item.label }}</dt>
              <dd><b>{{ item.value }}</b>{{ item.unit }}</dd>
            </div>
          </dl>
        </ScreenPanel>

        <ScreenPanel title="车辆数据情况">
          <div class="facility-total">车辆总数： <b>{{ screenData.vehicles[0].value }}</b><small>辆</small></div>
          <div ref="ringMount" style="width:100%;height:172px" role="img" :aria-label="`环卫车辆 ${screenData.vehicles[1].value} 辆，厨余车辆 ${screenData.vehicles[2].value} 辆`"></div>
        </ScreenPanel>

        <ScreenPanel title="巡查人员情况">
          <template #tools><span class="tabs"><span>更多分析</span></span></template>
          <div class="devices">在岗人员： <b>{{ screenData.patrol[0].value }}</b>人</div>
          <table aria-label="巡查实时监测">
            <thead><tr><th>指标</th><th>数值</th></tr></thead>
            <tbody>
              <tr v-for="item in screenData.patrol.slice(1)" :key="item.label">
                <td>{{ item.label }}</td><td>{{ item.value }}</td>
              </tr>
            </tbody>
          </table>
        </ScreenPanel>
      </div>

      <div class="column right">
        <ScreenPanel title="告警分析">
          <div class="status-row" aria-label="案件状态数量" title="悟能案件状态统计 · 2025年3–5月">
            <span v-if="!live.caseStatusCounts?.length">{{ live.caseStatusCounts ? '该时段暂无案件' : '尚未取得案件状态统计' }}</span>
            <div v-for="(item, i) in live.caseStatusCounts" :key="item.label" :style="art('status-' + (i % 4 + 1))">
              <b>{{ item.value }}</b>{{ item.label }}
            </div>
          </div>
          <div class="rate"><b>{{ screenData.alerts[5].value }}<small>%</small></b>报警处置办结率</div>
          <div class="records alerts">
            <article v-for="i in 2" :key="i">
              <header>告警记录 {{ String(i).padStart(2, '0') }} <small>今日共 {{ screenData.alerts[0].value }} 条</small></header>
              <p><em>告警类型：</em>{{ screenData.alertTypes[i - 1].label }}</p>
              <p><em>数量：</em>{{ screenData.alertTypes[i - 1].value }}{{ screenData.alertTypes[i - 1].unit }}</p>
            </article>
          </div>
        </ScreenPanel>

        <ScreenPanel title="案件情况">
          <template #tools>
            <span class="tabs"><span v-for="(tab, i) in caseTabs" :key="tab.key" :class="{ active: i === caseTab }" @click="caseTab = i">{{ tab.label }}</span></span>
          </template>
          <div class="hazard-totals">
            <div v-for="item in screenData.caseSummary" :key="item.label">
              <b>{{ item.value }}<small>{{ item.unit }}</small></b>{{ item.label }}
            </div>
          </div>
          <div class="records cases">
            <article>
              <!-- 案件明细直接展示，不保留二级标题栏 -->
              <div class="case-scroll"><button v-for="r in records" :key="r.id" type="button" class="case-item" :aria-pressed="selectedCase===r.id" :title="`${r.title} · ${r.address} · 点击定位`" @click="focusCase(r)"><strong>{{ r.title }}</strong><span class="case-status">{{ r.status }}</span><span>{{ r.id }} · {{ r[caseTabs[caseTab].key] }}</span><time>{{ r.time }}</time><span class="case-address">地点：{{ r.address }}</span></button><p v-if="!records.length">{{ live.caseRecords === undefined ? '尚未取得案件列表' : '暂无案件记录' }}</p></div>
            </article>
          </div>
        </ScreenPanel>

        <ScreenPanel title="视频资源">
          <ul class="videos">
            <li v-for="(item, i) in screenData.videos" :key="item.label">
              <img :src="asset('risk-' + (i + 1))" alt="" />
              <span>{{ item.label }}</span>
              <b>{{ item.value }}<small>{{ item.unit }}</small></b>
            </li>
          </ul>
        </ScreenPanel>
      </div>

      <footer class="regulators" aria-label="监管专题导航">
        <div
          v-for="(item, i) in screenData.navigation"
          :key="item.label"
          class="regulator"
          :class="{ current: item.active }"
          :style="{ top: [100, 90, 80, 90, 100][i] + 'px' }"
          @mouseenter="i === 0 && (hovered = true)"
          @mouseleave="i === 0 && (hovered = false)"
          @focusin="i === 0 && (focused = true)"
          @focusout="i === 0 && leaveFocus($event)"
        >
          <button v-if="i === 0" class="regulator-trigger" type="button" aria-controls="tianhe-subtopics" :aria-expanded="submenuOpen" @click="dismissed = false">
            <img :src="asset('nav-' + (i + 1))" alt="" />{{ item.label }}
          </button>
          <template v-else>
            <img :src="asset('nav-' + (i + 1))" alt="" />{{ item.label }}
          </template>
          <div v-if="i === 0 && item.children" v-show="submenuOpen" id="tianhe-subtopics" class="submenus" role="group" aria-label="综合态势二级导航">
            <span v-for="(child, ci) in item.children" :key="child" tabindex="0" :aria-current="ci === 0 ? 'page' : undefined">{{ child }}</span>
          </div>
        </div>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.case-scroll {max-height:124px;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain}
.case-scroll::-webkit-scrollbar {display:none;width:0;height:0}
.case-item {width:100%;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 8px;text-align:left;padding:6px 9px;margin:3px 0;color:#d8edfc;background:#10314e;border:1px solid #235374;border-left:3px solid #3795b5;cursor:pointer;font:13px/1.3 inherit;font-family:inherit}
.case-item>* {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cases .case-item > .case-status {grid-area:1 / 2;justify-self:end;align-self:start;margin-right:-8px;color:#8ae6ff;font-size:16px;line-height:1.2;font-weight:400}.case-item strong {font-size:15px}.case-address {grid-column:1/-1}.case-item:hover,.case-item[aria-pressed=true],.case-item:focus-visible {background:#164666;border-color:#51cbe9}
.records .case-line {display:grid;grid-template-columns:minmax(0,1fr) 96px 74px;gap:6px}
.case-line > * {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tianhe-host {
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: #031321;
}
.tianhe-screen {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  color: #e9f8ff;
  font: 16px/1.35 'Microsoft YaHei', sans-serif;
  background: linear-gradient(90deg, #041525bf, transparent 31%, transparent 69%, #041525bf);
  transform-origin: center center;
}
.tianhe-screen::before {
  content: '';
  position: absolute;
  inset: 60px -1px 19px;
  background: url('./assets/edges.png') center / 100% 100%;
  pointer-events: none;
  z-index: 3;
}
.tianhe-screen b,
.tianhe-screen strong {
  color: #f6fbff;
  font-family: 'Arial Narrow', 'Microsoft YaHei', sans-serif;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.tianhe-screen b { font-size: 24px; }
.tianhe-screen small { font-size: 14px; }
.mast {
  position: absolute;
  inset: 0 0 auto;
  z-index: 5;
  height: 140px;
  background: url('./assets/header.png') center / 100% 100%;
}
.mast h1 {
  position: absolute;
  inset: 17px 0 auto;
  margin: 0;
  text-align: center;
  font: bold 44px/60px 'SimSun', serif;
  letter-spacing: 8px;
  color: #e7f5ff;
  text-shadow: 0 4px 6px #001d2c;
}
.weather,
.mast time {
  position: absolute;
  top: 28px;
  line-height: 24px;
}
.weather {
  left: 40px;
  display: flex;
  gap: 8px;
  align-items: center;
}
.weather img { width: 24px; height: 20px; }
.mast time { right: 40px; }
.source-status {
  position: absolute;
  top: 78px;
  left: 50%;
  transform: translateX(-50%);
  max-width: 700px;
  font-size: 13px;
  line-height: 18px;
  color: #a9e6ff;
  text-shadow: 0 1px 3px #001d2c;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.column {
  position: absolute;
  z-index: 4;
  top: 80px;
  display: grid;
  gap: 15px;
}
.left { left: 30px; }
.right { right: 30px; }
.facilities {
  margin: 4px 20px;
  display: grid;
  grid-template-columns: 213px 1fr;
  row-gap: 2px;
}
.facilities > div {
  position: relative;
  height: 70px;
  padding: 4px 0 0 74px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}
.facilities img { position: absolute; left: 0; top: 0; width: 70px; height: 70px; }
.facilities dd { order: -1; margin: 0; }
.facilities dt { white-space: nowrap; }
.tabs { display: inline-flex; flex: none; align-items: center; gap: 6px; font-size: 14px; white-space: nowrap; }
.tabs > span { flex: none; }
.tabs span {
  padding: 3px 10px;
  border: 1px solid #66caff88;
  border-radius: 4px;
  background: linear-gradient(#2076a7, #164674);
  color: white;
  cursor: pointer;
}
.tabs span.active { background: linear-gradient(115deg, #429db3, #177dbe); }
.facility-total,
.devices {
  text-align: center;
  font-size: 18px;
  line-height: 44px;
  margin: 4px auto 0;
  width: 434px;
  height: 44px;
  background: url('./assets/pipe-total.png') center / 100% 100%;
}
.devices { background-image: url('./assets/devices.png'); width: 420px; height: 60px; margin-top: 6px; line-height: 52px; }
.dial-wrap { position: absolute; top: 62px; left: 12px; width: 436px; height: 220px; }
.dial {
  position: absolute;
  left: 118px;
  width: 200px;
  height: 200px;
  background: url('./assets/dial.png') center / contain;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0;
}
.dial img { width: 50px; height: 50px; }
.dial span { font-size: 13px; }
.dial strong { font-size: 16px; }
.ring { position: absolute; inset: 0; width: 100%; height: 100%; }
.legend { position: absolute; font-size: 14px; }
.legend span { display: flex; gap: 5px; align-items: center; }
.legend i { width: 10px; height: 10px; }
.legend strong { display: block; margin-top: 4px; font-size: 14px; }
.legend.nw, .legend.sw { left: 0; text-align: right; }
.legend.nw span, .legend.sw span { flex-direction: row-reverse; }
.legend.ne, .legend.se { left: 325px; white-space: nowrap; }
.legend.ne, .legend.nw { top: 44px; }
.legend.se, .legend.sw { top: 116px; }
table { width: 420px; margin: 12px auto 0; border-collapse: collapse; text-align: center; font-size: 14px; color: #e1faff; }
th, td { height: 32px; padding: 0 2px; }
th { color: white; background: linear-gradient(transparent, #1877bb99); font-weight: 500; }
td { background: #063757aa; border-bottom: 1px solid #187ca3; }
td:nth-child(2) { color: #ffdc50; }
td:nth-child(3) { color: #3dffce; }
.status-row { display:flex; margin:10px; overflow-x:auto; }
.status-row > div {flex:0 0 25%}
.status-row > div, .hazard-totals > div {
  width: 106px;
  height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 14px;
  background-size: 100% 100%;
}
.status-row b { font-size: 20px; }
.rate {
  position: absolute;
  top: 92px;
  left: 8px;
  width: 136px;
  height: 150px;
  background: url('./assets/resolution.png') top center / 140px 140px no-repeat;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
}
.rate b { font-size: 26px; }
.records { position: absolute; display: grid; gap: 5px; font-size: 14px; }
.alerts { top: 88px; right: 10px; width: 276px; }
.cases { top: 80px; left: 10px; width: 412px; }
.records article { padding: 4px 10px; height: 92px; background: url('./assets/case-wide.png') center / 100% 100%; overflow: hidden; }
.alerts article { background-image: url('./assets/case-small.png'); height: 76px; }
.records.cases article { height:164px; padding:0; background:none; }
.cases .case-scroll {max-height:100%}
.cases .case-item {background:transparent url('./assets/case-small.png') center / 100% 100% no-repeat; border:1px solid transparent; padding:8px 14px;}
.cases .case-item[aria-pressed=true], .cases .case-item:focus-visible {border-color:#51cbe9;}
.focus-notice {position:absolute;z-index:4;top:64%;left:50%;transform:translateX(-50%);color:#dcf6ff;background:#072438ed;padding:4px 12px;border-radius:4px;font-size:14px;pointer-events:none}
.records header { display: flex; justify-content: space-between; align-items: center; height: 20px; color: white; font-size: 15px; }
.records time { font-size: 11px; }
.records p { margin: 1px 0 0; line-height: 19px; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.records em { font-style: normal; color: #2ce1ff; }
.hazard-totals {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  width: 420px;
  height: 58px;
  margin: 6px auto;
  background: url('./assets/hazards.png') center / 100% 100%;
}
.hazard-totals > div { width: 90px; }
.hazard-totals b { font-size: 20px; }
.videos {
  list-style: none;
  margin: 8px 0 0;
  padding: 0 4px;
  display: grid;
  gap: 5px;
}
.videos li {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 10px;
  font-size: 14px;
  background: url('./assets/case-wide.png') center / 100% 100%;
}
.videos img { width: 24px; height: 24px; }
.videos span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.videos b { font-size: 18px; }
.videos small { font-size: 12px; margin-left: 2px; }
.regulators {
  position: absolute;
  z-index: 6;
  left: 70px;
  bottom: 0;
  width: 1780px;
  height: 248px;
  background: url('./assets/footer.png') bottom center / 1780px 106px no-repeat;
  display: flex;
  gap: 50px;
  padding-left: 590px;
  align-items: flex-start;
}
.regulator { position: relative; width: 80px; display: grid; gap: 10px; text-align: center; white-space: nowrap; font-size: 20px; }
.regulator img { width: 80px; height: 80px; }
.regulator.current { color: #ffdf34; }
.regulator-trigger { display: grid; gap: 10px; padding: 0; border: 0; border-radius: 8px; background: transparent; font: inherit; color: inherit; cursor: pointer; }
.submenus { position: absolute; z-index: 1; bottom: 100%; left: 50%; transform: translateX(-50%); padding-bottom: 12px; display: grid; gap: 8px; }
.submenus span { width: 100px; height: 40px; line-height: 40px; text-align: center; font-size: 18px; background: url('./assets/submenu.png') center / contain; cursor: pointer; }
.submenus span:first-child { background-image: url('./assets/submenu-active.png'); }
.regulator-trigger:focus-visible, .submenus span:focus-visible, .tabs span:focus-visible { outline: 2px solid #a9edff; outline-offset: 3px; }
.tabs span:hover { border-color: #a9edff; box-shadow: 0 0 8px #40caff99, inset 0 0 6px #40caff55; }
.tabs span:focus-visible { outline: 2px solid #a9edff; outline-offset: 2px; }
.panel-body :deep(.tabs span) { user-select: none; }
</style>
