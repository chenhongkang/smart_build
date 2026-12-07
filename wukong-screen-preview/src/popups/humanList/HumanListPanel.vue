<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { InputSearch, Select, InputNumber, Button, ConfigProvider, theme } from 'ant-design-vue'
import { loadPeople, loadTypes, type HumanRow } from './humanApi'

const word=ref(''),keyword=ref(''),typeId=ref<string>(),state=ref<'true'|'false'>()
const types=ref<{id:string;displayName:string}[]>([]),rows=ref<HumanRow[]>([]),total=ref(0),page=ref(1),jump=ref<number>()
const loading=ref(false)
const size=6
let revision=0
async function query(nextPage=1) {
  const current=++revision
  loading.value=true;page.value=nextPage
  try {
    const data=await loadPeople({page:nextPage,size,keyword:keyword.value||undefined,typeId:typeId.value,state:state.value===undefined?undefined:state.value==='true'})
    if(current===revision){rows.value=data.result;total.value=data.totalCount}
  } catch {
    if(current===revision){rows.value=[];total.value=0;page.value=1}
  } finally {if(current===revision)loading.value=false}
}
function search(){keyword.value=word.value;query(1)}
function go(){if(jump.value!=null&&Number.isInteger(jump.value))query(Math.max(1,Math.min(jump.value,Math.max(1,Math.ceil(total.value/size)))));jump.value=undefined}
async function loadTypeOptions(){try{types.value=await loadTypes()}catch{types.value=[]}}
onMounted(()=>{query();loadTypeOptions()})
</script>

<template>
  <ConfigProvider :theme="{algorithm:theme.darkAlgorithm,token:{colorBgContainer:'#07315b',colorText:'#e5f6ff',colorBorder:'#205779',colorBgElevated:'#093158',colorTextPlaceholder:'#b3d6e8'}}">
    <aside class="human-panel" aria-label="人员列表">
      <h2><i>▰▰</i> 人员列表</h2>
      <InputSearch v-model:value="word" allow-clear placeholder="请输入人员姓名" aria-label="关键词" @search="search" />
      <div class="filters">
        <Select v-model:value="state" aria-label="在线状态" placeholder="全部状态" allow-clear :options="[{value:'true',label:'在线'},{value:'false',label:'离线'}]" @change="query(1)" />
        <Select v-model:value="typeId" aria-label="全部类型" placeholder="全部类型" allow-clear :options="types.map(t=>({value:t.id,label:t.displayName}))" @change="query(1)" />
      </div>
      <section :aria-busy="loading">
        <p v-if="loading" class="state">正在加载人员…</p>
        <img v-else-if="!rows.length" class="empty-list" src="../../assets/images/empty-cases.png" alt="暂无数据" />
        <article v-else v-for="person in rows" :key="person.id" class="human-row">
          <div class="avatar"><img v-if="person.attachments?.[0]?.mediaPath" :src="person.attachments[0].mediaPath" alt="人员头像" /><span v-else>暂无图片</span></div>
          <div class="info"><strong>{{person.patrolName||'未登记姓名'}}</strong><span>人员类型　<b>{{person.patrolType?.displayName||'—'}}</b></span><span>所属单位　<b>{{person.human?.unitName||'—'}}</b></span><span>联系方式　<b>{{[person.human?.telMobile,person.human?.telOffice].filter(Boolean).join(' / ')||'—'}}</b></span><time>更新时间　{{person.patrolState?.updateTime||'—'}}</time></div>
          <span class="status" :class="person.patrolState?.patrolStateId===1?'online':'offline'">{{person.patrolState?.patrolStateId===1?'在线':'离线'}}</span>
        </article>
      </section>
      <footer>共{{total}}条 <Button type="text" aria-label="上一页" :disabled="page<=1||loading" @click="query(page-1)">&lt;</Button><span aria-current="page">{{page}}</span><Button type="text" aria-label="下一页" :disabled="page*size>=total||loading" @click="query(page+1)">&gt;</Button> 跳至 <InputNumber v-model:value="jump" size="small" aria-label="跳转页码" :controls="false" :min="1" @pressEnter="go"/> 页</footer>
    </aside>
  </ConfigProvider>
</template>

<style scoped>
.empty-list { display: block; width: 210px; max-width: 100%; height: 100%; margin: 0 auto; object-fit: contain; }
.human-panel{box-sizing:border-box;width:min(470px,100vw);height:100dvh;max-height:1080px;display:flex;flex-direction:column;gap:9px;padding:20px 16px 12px;color:#dcf7ff;font:15px/1.4 'Microsoft YaHei',sans-serif;background:linear-gradient(110deg,#082e51,#083c6c 55%,#042748);border:5px double #347cb0;box-shadow:inset 0 0 13px #1885c4;clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)}
h2{font-size:21px;font-style:italic;letter-spacing:2px;margin:0 0 3px;padding:3px 2px;border-bottom:2px solid #3474a5;background:linear-gradient(90deg,#11568a,transparent)}h2 i{color:#00d7f7}.filters{display:flex;gap:12px}.filters>*{flex:1;min-width:0}section{overflow:auto;flex:1;min-height:0;scrollbar-width:none}section::-webkit-scrollbar{display:none}.state{color:#a8d4ed;text-align:center;padding:20px}.human-row{position:relative;display:flex;align-items:center;gap:10px;min-height:110px;box-sizing:border-box;margin-bottom:9px;padding:7px;border:1px solid #34719d;background:linear-gradient(155deg,#124d80,#062d5d);box-shadow:inset 0 0 8px #164b80}
.avatar{width:32%;height:86px;flex:none;display:grid;grid-template:minmax(0,1fr) / minmax(0,1fr);place-items:center;overflow:hidden;padding-right:6px;border-right:1px dashed #5d94b7;color:#8fbad2;background:#083054}
.avatar img{width:100%;height:100%;object-fit:cover}
.info{min-width:0;flex:1;display:grid;color:#99dcff;line-height:1.6}
.info>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.info strong{padding-right:65px;font-size:18px;line-height:1.4;letter-spacing:1px;color:#e4f8ff}
.info b{font-weight:500;color:#eefaff}
.status{position:absolute;right:8px;top:12px;padding:1px 12px;color:#ddffff;font-size:13px;white-space:nowrap}
.online{background:linear-gradient(transparent,#007596)}.offline{background:linear-gradient(transparent,#536776)}
footer{display:flex;justify-content:center;align-items:center;gap:4px}footer :deep(.ant-input-number){width:40px}footer button{padding:0 6px}.notice{color:#ffe1ab;background:#133452;border:1px solid #5789a9;cursor:pointer}
</style>
