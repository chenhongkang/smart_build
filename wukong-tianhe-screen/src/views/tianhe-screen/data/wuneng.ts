/**
 * 悟能接口取数层（V1.2）
 *
 * 依据：wukong-code-development-expert/skills/api/wuneng 下的接口原文。
 * 服务前缀只读取 window.WUKONG_SETTINGS.wunengUrl，不复制任何环境地址，也不在前端放凭据。
 *
 * 已对接（有原文依据）：
 *   /api/cgdb/region/list                      区划（定位天河区）
 *   /api/cgdb/patrol/simple/list               巡查人员（在岗数取 totalCount）
 *   /api/cgdb/vehicle/count                    车辆总数 / 按类型计数
 *   /api/cgdb/vehicle-type/list                车辆类型
 *   /api/cgdb/recordsSource/list               案件来源（视频识别来源）
 *   /api/cgdbstat/records/count                案件数量（上报/结案/超期等）
 *   /api/cgdbstat/records/index/group?@state=recordsSource|eventType|disposeUnit
 *                                              案件来源 / 问题类型 / 处置单位分组统计
 *
 * 未接入：城市设施、视频资源、智能告警——悟能接口资料中没有对应对象，
 * 这些指标保持空态，不编造数据，也不拿案件数冒充告警数。
 */

import { EMPTY_VALUE, screenData as seed, type MetricItem, type ScreenData } from './source'

export interface WunengRegion {
  id: string
  regionCode: string
  regionName: string
}

export interface WunengOptions {
  baseUrl?: string
  regionName?: string
  fetchImpl?: typeof fetch
}

export interface WunengResult {
  configured: boolean
  ok: boolean
  updated: string[]
  warnings: string[]
  reason?: string
}

interface Envelope<T> {
  hasError?: boolean
  message?: string | null
  result?: T
  totalCount?: number
}

interface GroupRow {
  name?: string
  text?: string
  [key: string]: unknown
}

interface NamedRow {
  id: string
  [key: string]: unknown
}

const TIMEOUT_MS = 8000
const DEFAULT_REGION = '天河区'

export function readWunengBaseUrl(): string {
  if (typeof window === 'undefined') return ''
  return (window.WUKONG_SETTINGS?.wunengUrl || '').trim().replace(/\/+$/, '')
}

function normalizeBase(base: string): string {
  return base.trim().replace(/\/+$/, '')
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value)
  return undefined
}

// 悟能历史案件可能以米为单位传 EPSG:3857；地图桥接收经纬度。
export function caseCoordinates(rawX: unknown, rawY: unknown) {
  const x = toNumber(rawX), y = toNumber(rawY)
  if (x === undefined || y === undefined || (x === 0 && y === 0)) return {}
  if (Math.abs(x) <= 180 && Math.abs(y) <= 90) return {longitude:x, latitude:y}
  const radius = 6378137, limit = radius * Math.PI
  if (Math.abs(x) > limit || Math.abs(y) > limit) return {}
  return {longitude:x / radius * 180 / Math.PI, latitude:Math.atan(Math.sinh(y / radius)) * 180 / Math.PI}
}

function pad(value: unknown): string {
  const n = toNumber(value)
  return n === undefined ? EMPTY_VALUE : String(n)
}

function formatDate(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`
}

function todayRange(): { startTimestamp: string; endTimestamp: string } {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const end = new Date()
  end.setHours(23, 59, 59, 0)
  return { startTimestamp: formatDate(start), endTimestamp: formatDate(end) }
}

function recentRange(days: number): { startTimestamp: string; endTimestamp: string } {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  const end = new Date()
  end.setHours(23, 59, 59, 0)
  return { startTimestamp: formatDate(start), endTimestamp: formatDate(end) }
}

async function post<T>(base: string, path: string, body: Record<string, unknown>, fetchImpl: typeof fetch): Promise<Envelope<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetchImpl(`${base}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = (await response.json()) as Envelope<T>
    if (data?.hasError) throw new Error(data.message || '悟能接口返回错误')
    return data
  } finally {
    clearTimeout(timer)
  }
}

function cloneSeed(): ScreenData {
  return JSON.parse(JSON.stringify(seed)) as ScreenData
}

function resetDataFields(target: ScreenData): void {
  const fresh = cloneSeed()
  target.facilities = fresh.facilities
  target.vehicles = fresh.vehicles
  target.vehicleRows = fresh.vehicleRows
  target.patrol = fresh.patrol
  target.alerts = fresh.alerts
  target.alertTypes = fresh.alertTypes
  target.cases = fresh.cases
  target.caseStatusCounts = undefined
  target.caseRecords = undefined
  target.caseSummary = fresh.caseSummary
  target.videos = fresh.videos
  target.mapStats = fresh.mapStats
}

async function resolveDistrict(base: string, regionName: string, fetchImpl: typeof fetch): Promise<WunengRegion | undefined> {
  const env = await post<WunengRegion[]>(base, '/api/cgdb/region/list', { regionType: 2 }, fetchImpl)
  const rows = Array.isArray(env.result) ? env.result : []
  return rows.find((row) => row.regionName === regionName && row.id != null && String(row.id).trim() !== '')
}

async function resolveSourceId(base: string, keyword: string, fetchImpl: typeof fetch): Promise<string | undefined> {
  const env = await post<NamedRow[]>(base, '/api/cgdb/recordsSource/list', {}, fetchImpl)
  const rows = Array.isArray(env.result) ? env.result : []
  const row = rows.find((item) => String(item.eventSrcName ?? '').includes(keyword))
  return row?.id ? String(row.id) : undefined
}

function groupRows(rows: GroupRow[] | undefined, metricKey: string, fallback: MetricItem[], limit: number): MetricItem[] {
  if (!Array.isArray(rows)) return fallback
  const mapped: MetricItem[] = rows.slice(0, limit).map((row, i) => ({
    label: String(row.text ?? row.name ?? fallback[i]?.label ?? `分类 ${i + 1}`),
    value: pad(row[metricKey]),
    unit: '件'
  }))
  while (mapped.length < fallback.length) mapped.push({ ...fallback[mapped.length] })
  return mapped
}

/** 把悟能接口结果写入传入的响应式 ScreenData；任何失败都保留空态，不写入模拟值。 */
export async function applyWunengData(target: ScreenData, options: WunengOptions = {}): Promise<WunengResult> {
  const base = normalizeBase(options.baseUrl ?? readWunengBaseUrl())
  const updated: string[] = []
  const warnings: string[] = []

  if (!base) {
    return {
      configured: false,
      ok: false,
      updated,
      warnings,
      reason: '未配置悟能服务地址，指标保持空态'
    }
  }

  // 每次取数先清空旧值，失败时不会把上一次的结果当成新数据展示。
  resetDataFields(target)

  const fetchImpl = options.fetchImpl ?? fetch
  const regionName = options.regionName ?? DEFAULT_REGION
  const range = recentRange(30)
  const today = todayRange()

  // 案件明细直接读取服务可见的最新记录，不依赖区划字典。
  const pageRequest = post<Record<string, unknown>[]>(base, '/api/cgdbstat/records/list', {
    startCreateTime: '2025-03-01 00:00:00', endCreateTime: '2025-05-31 23:59:59'
  }, fetchImpl).then(env => {
    if (!Array.isArray(env.result)) throw new Error('案件列表响应格式异常')
    const counts = new Map<string, number>()
    for (const row of env.result) {
      const state = String(row.eventStateName ?? '').trim() || '未标注状态'
      counts.set(state, (counts.get(state) ?? 0) + 1)
    }
    target.caseStatusCounts = [...counts].sort((a,b) => b[1]-a[1]).map(([label,n]) => ({label,value:String(n),unit:'件'}))
    target.caseRecords = env.result.slice(0,10).map(r => ({id: String(r.taskNum || r.id), title: String(r.eventDesc || r.subTypeName || '未提供描述'),
      ...caseCoordinates(r.longitude, r.latitude), address: String(r.address || '地址未提供'), time: String(r.createTime || '—'),
      source: String(r.eventSrcName || '—'), category: String(r.subTypeName || r.eventTypeName || '—'), unit: String(r.disposeUnitName || '—'), status: String(r.eventStateName || '—')}))
    updated.push('案件列表')
  }).catch(error => { warnings.push(`案件列表：${errorText(error)}`) })
  let district: WunengRegion | undefined
  try {
    district = await resolveDistrict(base, regionName, fetchImpl)
    if (!district) warnings.push(`未匹配到${regionName}，已暂停区级统计`)
  } catch (error) {
    warnings.push(`区划定位失败：${errorText(error)}`)
  }

  await pageRequest
  if (!district) return { configured: true, ok: false, updated, warnings, reason: warnings[0] }
  const districtId = district.id
  const regionId = district?.id
  const run = async (label: string, task: () => Promise<boolean>) => {
    try {
      if (await task()) updated.push(label)
    } catch (error) {
      warnings.push(`${label}：${errorText(error)}`)
    }
  }

  const count = async (body: Record<string, unknown>): Promise<number | undefined> => {
    const env = await post<number>(base, '/api/cgdbstat/records/count', { ...today, districtId, ...body }, fetchImpl)
    return toNumber(env.result)
  }

  const tasks: Promise<void>[] = []

  tasks.push(run('巡查人员情况-在岗人员', async () => {
    const env = await post<unknown[]>(base, '/api/cgdb/patrol/simple/list', {
      regionId, regionExtendFlag: true, state: true
    }, fetchImpl)
    const total = toNumber(env.totalCount)
    if (total === undefined) return false
    target.patrol[0].value = String(total)
    return true
  }))

  const patrolCounts: Array<{ index: number; body: Record<string, unknown> }> = [
    { index: 1, body: { reportNum: 1 } },
    { index: 2, body: {} },
    { index: 3, body: { archiveNum: 1 } },
    { index: 4, body: { overtimeToDisposeNum: 1 } }
  ]
  for (const item of patrolCounts) {
    tasks.push(run(`巡查人员情况-${target.patrol[item.index].label}`, async () => {
      const value = await count(item.body)
      if (value === undefined) return false
      target.patrol[item.index].value = String(value)
      if (item.index === 2) target.patrol[item.index].label = '案件总数'
      return true
    }))
  }

  tasks.push(run('车辆数据情况-车辆总数', async () => {
    const env = await post<number>(base, '/api/cgdb/vehicle/count', { regionId }, fetchImpl)
    const value = toNumber(env.result)
    if (value === undefined) return false
    target.vehicles[0].value = String(value)
    return true
  }))

  tasks.push(run('车辆数据情况-车辆类型', async () => {
    const env = await post<NamedRow[]>(base, '/api/cgdb/vehicle-type/list', {}, fetchImpl)
    const rows = Array.isArray(env.result) ? env.result : []
    const picks: Array<{ keyword: string; index: number }> = [
      { keyword: '环卫', index: 1 },
      { keyword: '厨余', index: 2 }
    ]
    let done = false
    for (const pick of picks) {
      const type = rows.find((row) => String(row.vehicleTypeName ?? '').includes(pick.keyword))
      if (!type) continue
      const typeId = String(type.id ?? '')
      if (!typeId) continue
      const counted = await post<number>(base, '/api/cgdb/vehicle/count', { regionId, vehicleTypeId: typeId }, fetchImpl)
      const value = toNumber(counted.result)
      if (value === undefined) continue
      target.vehicles[pick.index] = {
        label: String(type.vehicleTypeName),
        value: String(value),
        unit: '辆'
      }
      done = true
    }
    return done
  }))

  const groupStates: Array<{ state: string; key: 'source' | 'category' | 'unit'; extra: Record<string, unknown> }> = [
    { state: 'recordsSource', key: 'source', extra: { customFlag: true, sortField: 'report', desc: 1 } },
    { state: 'eventType', key: 'category', extra: { customFlag: true, eventTypeCondition: { grade: '2' }, sortField: 'report', desc: 1 } },
    { state: 'disposeUnit', key: 'unit', extra: { sortField: 'report', desc: 1 } }
  ]
  for (const group of groupStates) {
    tasks.push(run(`案件情况-${group.key}`, async () => {
      const env = await post<GroupRow[]>(base, `/api/cgdbstat/records/index/group?@state=${group.state}`, {
        groupList: ['report'], districtId, top: 5, ...range, ...group.extra
      }, fetchImpl)
      if (!Array.isArray(env.result) || env.result.length === 0) return false
      target.cases[group.key] = groupRows(env.result, 'report', seed.cases[group.key], 5)
      return true
    }))
  }

  tasks.push(run('案件情况-今日案件', async () => {
    const value = await count({})
    if (value === undefined) return false
    target.caseSummary[0].value = String(value)
    return true
  }))

  tasks.push(run('案件情况-巡查上报', async () => {
    const value = await count({ reportNum: 1 })
    if (value === undefined) return false
    target.caseSummary[1].value = String(value)
    return true
  }))

  tasks.push(run('案件情况-视频识别', async () => {
    const sourceId = await resolveSourceId(base, '视频', fetchImpl)
    if (!sourceId) return false
    const value = await count({ eventSrcId: sourceId })
    if (value === undefined) return false
    target.caseSummary[2].value = String(value)
    return true
  }))

  await Promise.all(tasks)

  return {
    configured: true,
    ok: warnings.length === 0 && updated.length > 0,
    updated,
    warnings,
    reason: updated.length ? `已更新 ${updated.length} 项取数` : '悟能接口未返回可用数据'
  }
}
