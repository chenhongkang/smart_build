interface Query { page:number; size:number; keyword?:string; category?:string[]; state?:number; source?:string; range?:[string,string] | null }
export interface Option { value:string; label:string; children?:Option[] }
export interface CaseRow { id:string; taskNum:string; subTypeName:string; eventSrcName:string; createTime:string; eventStateName:string; attachments?:{mediaPath:string}[] }
export const states = ['待受理','','立案派遣','处理中','核查结案','结案','作废','挂账','督查'].map((label,i)=>({label,value:i+1})).filter(x=>x.label)
export function bodyFor(q:Query) {
 const condition:Record<string,unknown> = {}, word=q.keyword?.trim(), path=q.category || []
 if(word) condition.keyword={taskNum:word,eventDesc:word,address:word}
 if(path.length) condition[['eventTypeId','mainTypeId','subTypeId'][path.length-1]]=path[path.length-1]
 if(q.state!=null) condition.eventStateId=q.state
 if(q.source) condition.eventSrcId=q.source
 if(q.range?.[0] && q.range[1]) {
   condition.startCreateTime=`${q.range[0]} 00:00:00`
   condition.endCreateTime=`${q.range[1]} 23:59:59`
 }
 return {condition,paging:{pageIndex:q.page,pageSize:q.size}}
}
async function post<T>(path:string, body:object) {
 const base=window.WUKONG_SETTINGS?.wunengUrl?.trim().replace(/\/+$/,'')
 if(!base) throw Error('未配置悟能服务地址')
 const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok) throw Error(`悟能请求失败（${response.status}）`)
 const data=await response.json()
 if(data.hasError!==false || !Array.isArray(data.result)) throw Error('悟能返回数据异常')
 return data as {result:T[];totalCount:number}
}
export async function loadCases(q:Query){return post<CaseRow>('/api/cgdbstat/records/page',bodyFor(q))}
export async function loadSources(){return (await post<{id:string;eventSrcName:string}>('/api/cgdb/recordsSource/list',{})).result.map(x=>({value:x.id,label:x.eventSrcName}))}
export async function loadCategories(){
 const {result}=await post<{id:string;typeName:string;parentId:string;grade?:string;typeLevel?:string}>('/api/cgdb/eventType/list',{})
 const selectable=result.filter(x=>x.typeLevel ? ['FIRST_GRADE','SECOND_GRADE','THIRD_GRADE'].includes(x.typeLevel) : Number(x.grade)>=1 && Number(x.grade)<=3)
 const nodes=new Map(selectable.map(x=>[x.id,{value:x.id,label:x.typeName} as Option])), roots:Option[]=[]
 for(const item of selectable){const node=nodes.get(item.id)!, parent=nodes.get(item.parentId); if(item.parentId==='0' || Number(item.grade)===1) roots.push(node); else if(parent && parent!==node) (parent.children??=[]).push(node)}
 return roots
}
