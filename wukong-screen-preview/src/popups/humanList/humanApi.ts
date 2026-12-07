export interface HumanRow {
  id: string
  patrolName?: string
  attachments?: { mediaPath?: string }[]
  patrolType?: { displayName?: string }
  human?: { unitName?: string; telMobile?: string; telOffice?: string }
  patrolState?: { patrolStateId?: number; updateTime?: string }
}

async function request<T>(path: string, body: object) {
  const base = window.WUKONG_SETTINGS?.wunengUrl?.trim().replace(/\/+$/, '')
  if (!base) throw new Error('未配置悟能服务地址')
  const response = await fetch(`${base}/api/cgdb/${path}`, {
    signal: AbortSignal.timeout(30_000),
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`悟能请求失败（${response.status}）`)
  const data = await response.json()
  if (data?.hasError !== false || !Array.isArray(data.result)) throw new Error(data?.message || '悟能返回数据异常')
  return data as { result: T[]; totalCount: number }
}

export async function loadPeople(query: {page: number; size: number; keyword?: string; typeId?: string; state?: boolean}) {
  const data = await request<HumanRow>('patrol/page', {
    condition: { attachmentFlag: true, patrolName: query.keyword?.trim() || undefined, patrolTypeId: query.typeId || undefined, state: query.state },
    paging: {pageIndex: query.page, pageSize: query.size},
  })
  if (!Number.isInteger(data.totalCount) || data.totalCount < 0) throw new Error('悟能返回的人员总数异常')
  return data
}

export async function loadTypes() {
  return (await request<{id: string; displayName: string}>('patrol-type/list', {})).result
}
