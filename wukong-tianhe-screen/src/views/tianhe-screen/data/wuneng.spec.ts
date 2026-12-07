import { afterEach, describe, expect, it, vi } from 'vitest'
import { applyWunengData, caseCoordinates } from './wuneng'

it('案件米制坐标逆投影；已有经纬度不重复转换', () => {
  const p = caseCoordinates(12719313,3559286.2)
  expect(p.longitude).toBeCloseTo(114.259533, 6)
  expect(p.latitude).toBeCloseTo(30.432659, 6)
  expect(caseCoordinates(p.longitude,p.latitude)).toEqual(p)
  expect(caseCoordinates(undefined,3559286.2)).toEqual({})
})
import { screenData as seed, type ScreenData } from './source'

function freshData(): ScreenData {
  return JSON.parse(JSON.stringify(seed)) as ScreenData
}

function envelope(result: unknown, extra: Record<string, unknown> = {}) {
  return { hasError: false, result, message: null, tag: null, totalCount: 1, ...extra }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('悟能接口对接', () => {
  it('未配置服务地址时保持空态且不发请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const data = freshData()

    const result = await applyWunengData(data, { baseUrl: '', fetchImpl: fetchMock as unknown as typeof fetch })

    expect(result.configured).toBe(false)
    expect(result.reason).toContain('未配置')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(data.patrol[0].value).toBe('—')
    expect(data.vehicles[0].value).toBe('—')
  })

  it('区划不匹配时不查询其他地区，三个模拟卡片仍有数据', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => envelope([{ id: '1', regionName: '其他区' }]) }))
    const data = freshData()
    const result = await applyWunengData(data, { baseUrl: '/wn', fetchImpl: fetchMock as unknown as typeof fetch })
    expect(result.ok).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0]).toContain('/wn/api/cgdbstat/records/list')
    expect(data.vehicles[0].value).toBe('—')
    expect([...data.facilities, ...data.alerts, ...data.videos].every(item => item.value !== '—')).toBe(true)
  })

  it('按接口原文映射人员、车辆、案件指标', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>
      if (url.includes('/api/cgdb/region/list')) {
        expect(body).toEqual({regionType: 2})
        return { ok: true, json: async () => envelope([{ id: '440106', regionCode: '440106', regionName: '天河区' }]) }
      }
      if (url.includes('/api/cgdb/patrol/simple/list')) {
        return { ok: true, json: async () => envelope([], { totalCount: 88 }) }
      }
      if (url.includes('/api/cgdb/vehicle-type/list')) {
        return { ok: true, json: async () => envelope([
          { id: '1', vehicleTypeName: '环卫车辆' },
          { id: '2', vehicleTypeName: '厨余车辆' }
        ]) }
      }
      if (url.includes('/api/cgdb/vehicle/count')) {
        const value = body.vehicleTypeId === '1' ? 80 : body.vehicleTypeId === '2' ? 40 : 120
        return { ok: true, json: async () => envelope(value) }
      }
      if (url.includes('/api/cgdb/recordsSource/list')) {
        return { ok: true, json: async () => envelope([{ id: '9', eventSrcName: '视频识别上报' }]) }
      }
      if (url.includes('@state=recordsSource')) {
        return { ok: true, json: async () => envelope([{ name: '1', text: '信息采集员上报', report: 7 }]) }
      }
      if (url.includes('@state=eventType')) {
        return { ok: true, json: async () => envelope([{ name: '2', text: '街面秩序', report: 6 }]) }
      }
      if (url.includes('@state=disposeUnit')) {
        return { ok: true, json: async () => envelope([{ name: '3', text: '环卫一所', report: 5 }]) }
      }
      if (url.includes('/api/cgdbstat/records/list')) {
        expect(body).toEqual({startCreateTime:'2025-03-01 00:00:00', endCreateTime:'2025-05-31 23:59:59'})
        return {ok:true,json:async()=>envelope(Array.from({length:15},(_,i)=>({id:String(i+1),taskNum:i===0?'TH01':`TH-${i}`,eventDesc:'路面破损',eventStateName:i<10?'处理中':'待处置'})))}
      }
      if (url.includes('/api/cgdbstat/records/count')) {
        const value = body.reportNum ? 12 : body.archiveNum ? 10 : body.overtimeToDisposeNum ? 2 : body.eventSrcId ? 3 : 25
        return { ok: true, json: async () => envelope(value) }
      }
      throw new Error(`未预期的请求：${url}`)
    }) as unknown as typeof fetch

    vi.stubGlobal('fetch', fetchMock)
    const data = freshData()

    const result = await applyWunengData(data, { baseUrl: 'http://wn.test/', regionName: '天河区', fetchImpl: fetchMock })

    expect(result.configured).toBe(true)
    expect(result.ok).toBe(true)
    expect(result.warnings).toEqual([])
    expect(data.patrol.map((item) => item.value)).toEqual(['88', '12', '25', '10', '2'])
    expect(data.patrol[2].label).toBe('案件总数')
    expect(data.vehicles.map((item) => item.value)).toEqual(['120', '80', '40'])
    expect(data.vehicles[1].label).toBe('环卫车辆')
    expect(data.caseRecords).toHaveLength(10)
    expect(data.caseStatusCounts).toEqual([{label:'处理中',value:'10',unit:'件'},{label:'待处置',value:'5',unit:'件'}])
    expect(data.caseRecords?.[0]).toMatchObject({id:'TH01',title:'路面破损',status:'处理中'})
    expect(data.cases.source[0]).toMatchObject({ label: '信息采集员上报', value: '7' })
    expect(data.cases.category[0]).toMatchObject({ label: '街面秩序', value: '6' })
    expect(data.cases.unit[0]).toMatchObject({ label: '环卫一所', value: '5' })
    expect(data.caseSummary.map((item) => item.value)).toEqual(['25', '12', '3'])
  })

  it('取数失败时清空旧值并保持空态，不回填模拟数据', async () => {
    const fetchMock = vi.fn(async () => { throw new Error('network down') }) as unknown as typeof fetch
    vi.stubGlobal('fetch', fetchMock)
    const data = freshData()
    data.patrol[0].value = '999'

    const result = await applyWunengData(data, { baseUrl: 'http://wn.test', fetchImpl: fetchMock })

    expect(result.configured).toBe(true)
    expect(result.ok).toBe(false)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(data.patrol.every((item) => item.value === '—')).toBe(true)
    expect(data.vehicles.every((item) => item.value === '—')).toBe(true)
  })
})
