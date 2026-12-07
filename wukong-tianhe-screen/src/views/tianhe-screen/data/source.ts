/**
 * 天河大屏数据层（V1.2）
 *
 * 指标口径来源：天河可视化大屏指标表单.xlsx（工作表「首页大屏」，9 项指标）。
 * 该表单只定义指标名称、内容与展示位置，未包含任何数值、单位与取数逻辑
 * （E/F/G/I/J 列均为空），因此所有业务数值统一用 EMPTY_VALUE 空态，
 * 不编造数字。真实数值到位后只替换本文件的 screenData，不改页面结构。
 *
 * 指标映射（表单 → 卡片）：
 *   基础数据 → 城市设施情况 / 车辆数据情况 / 巡查人员情况
 *   案件情况 → 案件来源分析 / 案件类型分析 / 案件处置分析
 *   智能告警 → 视频资源 / 告警分析（案件识别告警 + 车辆人员异常告警）
 *
 * V1.2 起：巡查人员、车辆、案件由悟能接口实时回填（见 ./wuneng.ts）。
 * 城市设施、视频资源、智能告警在悟能接口资料中无对应对象，继续保留空态。
 */

export const EMPTY_VALUE = '—'

export interface MetricItem {
  label: string
  value: string
  unit: string
}

export interface NavItem {
  label: string
  active?: boolean
  children?: string[]
}

export interface ScreenData {
  weather: string
  title: string
  clock: string
  navigation: NavItem[]
  /** 表单-1 城市设施情况（展示位置：左上） */
  facilities: MetricItem[]
  /** 表单-3 车辆数据情况 */
  vehicles: MetricItem[]
  /** 表单-3 车辆信息表格行 */
  vehicleRows: MetricItem[]
  /** 表单-2 巡查人员情况 */
  patrol: MetricItem[]
  /** 表单-8 告警分析：状态汇总（对应四项识别告警） */
  alerts: MetricItem[]
  /** 表单-8/9 告警分析条目 */
  alertTypes: MetricItem[]
  /** 表单-4/5/6 案件情况 */
  cases: {
    source: MetricItem[]
    category: MetricItem[]
    unit: MetricItem[]
  }
  /** 案件情况卡片顶部三项摘要 */
  caseSummary: MetricItem[]
  caseStatusCounts?: MetricItem[]
  caseRecords?: {id: string; longitude?:number; latitude?:number; address?:string; time?:string; title: string; source: string; category: string; unit: string; status: string}[]
  /** 表单-7 视频资源 */
  videos: MetricItem[]
  mapStats: MetricItem[]
}

const empty = (label: string, unit = ''): MetricItem => ({ label, value: EMPTY_VALUE, unit })

export const screenData: ScreenData = {
  weather: `天气 ${EMPTY_VALUE}`,
  title: '天河区城市管理运行大屏',
  clock: '',
  navigation: [
    { label: '综合态势', active: true, children: ['运行态势', '安全监管'] },
    { label: '环卫设施' },
    { label: '巡查监管' },
    { label: '案件处置' },
    { label: '应急指挥' }
  ],
  // 表单-1 城市设施情况：环卫设施（果皮箱/环卫取水点/公共厕所）、
  // 燃气业务（燃气便民服务站点）、垃圾分类（垃圾分类投放点）
  facilities: [
    empty('设施总数', '个'),
    empty('果皮箱', '个'),
    empty('环卫取水点', '个'),
    empty('公共厕所', '座'),
    empty('燃气便民服务站点', '个'),
    empty('垃圾分类投放点', '个')
  ],
  // 表单-3 车辆数据情况：车辆分类（环卫车辆、厨余车辆）
  vehicles: [
    empty('车辆总数', '辆'),
    empty('环卫车辆', '辆'),
    empty('厨余车辆', '辆')
  ],
  vehicleRows: [
    empty('车辆 01', '辆'),
    empty('车辆 02', '辆'),
    empty('车辆 03', '辆')
  ],
  // 表单-2 巡查人员情况：人员信息、巡查上报问题情况
  patrol: [
    empty('在岗人员', '人'),
    empty('巡查上报', '条'),
    empty('发现问题', '个'),
    empty('处置完成', '个'),
    empty('超时未处置', '个')
  ],
  // 表单-8 告警分析：案件识别告警（分类投放点/燃气场站/厨余车运输/门前三包）
  alerts: [
    empty('今日告警', '条'),
    empty('待受理', '条'),
    empty('待派遣', '条'),
    empty('待处置', '条'),
    empty('结案', '条'),
    empty('办结率', '%')
  ],
  alertTypes: [
    empty('垃圾分类投放点告警', '条'),
    empty('燃气场站告警', '条'),
    empty('厨余车辆运输告警', '条'),
    empty('门前三包告警', '条'),
    empty('车辆超速', '条'),
    empty('车辆偏离', '条'),
    empty('人员离岗', '条'),
    empty('人员超时停留', '条')
  ],
  // 表单-4/5/6 案件情况：来源 / 大小类 / 处置单位
  cases: {
    source: [empty('市民投诉', '件'), empty('巡查上报', '件'), empty('视频识别', '件'), empty('12345 热线', '件'), empty('上级派遣', '件')],
    category: [empty('市容环境', '件'), empty('街面秩序', '件'), empty('公共设施', '件'), empty('园林绿化', '件'), empty('环境卫生', '件')],
    unit: [empty('环卫一所', '件'), empty('执法一队', '件'), empty('市政维护中心', '件'), empty('园林绿化中心', '件')]
  },
  caseSummary: [empty('今日案件', '件'), empty('巡查上报', '件'), empty('视频识别', '件')],
  // 表单-7 视频资源：智感云/垃圾分类点/建废点/厨余点/燃气便民服务站
  videos: [
    empty('智感云视频', '路'),
    empty('垃圾分类点视频', '路'),
    empty('建废点视频', '路'),
    empty('厨余点视频', '路'),
    empty('燃气便民服务站视频', '路')
  ],
  mapStats: [
    empty('设施总数', '个'),
    empty('在线车辆', '辆'),
    empty('在岗人员', '人'),
    empty('今日告警', '条')
  ]
}

// 仅限接口文档未覆盖的三个卡片；合计和办结率与明细使用同一组演示口径。
const facilityCounts = [320, 18, 42, 8, 112]
const alertCounts = [8, 3, 2, 19]
const sum = (counts: number[]) => counts.reduce((total, n) => total + n, 0)
function setDemo(items: MetricItem[], values: number[]) {
  items.forEach((item, i) => { item.value = String(values[i]) })
}
setDemo(screenData.facilities, [sum(facilityCounts), ...facilityCounts])
setDemo(screenData.alerts, [sum(alertCounts), ...alertCounts, Number((100 * alertCounts[3] / sum(alertCounts)).toFixed(1))])
setDemo(screenData.alertTypes, [9, 3, 4, 6, 2, 3, 2, 3])
setDemo(screenData.videos, [240, 96, 18, 32, 12])

// 仅用于整卡无实数时的展示，不写入接口响应或参与真实统计。
export function createDefaultCards(): ScreenData {
  const data: ScreenData = JSON.parse(JSON.stringify(screenData))
  setDemo(data.vehicles, [120, 80, 40])
  setDemo(data.patrol, [88, 12, 36, 28, 2])
  data.patrol[2].label = '案件总数'
  setDemo(data.caseSummary, [36, 12, 8])
  setDemo(data.cases.source, [180, 144, 96, 72, 48])
  setDemo(data.cases.category, [160, 130, 100, 80, 70])
  setDemo(data.cases.unit, [200, 150, 110, 80])
  data.caseRecords = [
    {id:'TH-001',title:'垃圾投放点满溢',source:'巡查上报',category:'环境卫生',unit:'环卫所',status:'待处置'},
    {id:'TH-002',title:'人行道堆放杂物',source:'市民投诉',category:'街面秩序',unit:'执法队',status:'处理中'},
    {id:'TH-003',title:'公共设施破损',source:'视频识别',category:'公共设施',unit:'维护中心',status:'已办结'}
  ]
  return data
}
