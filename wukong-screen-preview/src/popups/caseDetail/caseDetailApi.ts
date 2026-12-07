export interface CaseDetail {
  taskNum?: string; eventSrcName?: string; eventTypeName?: string; eventDesc?: string; address?: string; eventStateName?: string; disposeUnitName?: string; mainTypeName?: string; subTypeName?: string; occurTime?: string
  createTime?: string; dutyGridName?: string; directorUnitName?: string; disposeDeadline?: string
  attachments?: { mediaPath: string; mediaUsage?: string }[]
  processes?: { id: string; actDefName?: string; humanName?: string; endTime?: string; roleName?: string; actStateName?: string }[]
}
export async function loadCaseDetail(id: string, signal: AbortSignal): Promise<CaseDetail | null> {
  if (!id.trim()) throw Error('缺少案件主键')
  const base = window.WUKONG_SETTINGS?.wunengUrl?.trim().replace(/\/+$/, '')
  if (!base) throw Error('未配置悟能服务地址')
  const response = await fetch(`${base}/api/cgdbstat/records/info?${new URLSearchParams({id})}`, { signal })
  if (!response.ok) throw Error(`悟能请求失败（${response.status}）`)
  const data = await response.json()
  if (data?.hasError !== false || !('result' in data)) throw Error('悟能返回数据异常')
  const row = data.result
  if (row === null) return null
  if (typeof row !== 'object' || Array.isArray(row) || [row.attachments, row.processes].some(x => x != null && !Array.isArray(x))) throw Error('案件详情格式异常')
  return Object.keys(row).length ? row : null
}
