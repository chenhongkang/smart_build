<script setup lang="ts">
import { ref,onMounted } from 'vue'
import { RangePicker, InputSearch, Cascader, Select, InputNumber, Button, ConfigProvider, theme } from 'ant-design-vue'
import { loadCases,loadCategories,loadSources,states,type Option,type CaseRow } from './caseApi'
import zhCN from 'ant-design-vue/es/date-picker/locale/zh_CN'
const dateLocale = { ...zhCN, lang: { ...zhCN.lang, shortWeekDays: ['日','一','二','三','四','五','六'], shortMonths: Array.from({length: 12}, (_, i) => `${i + 1}月`), monthFormat: 'M月' } }
import CaseDetailPopup from '../caseDetail/CaseDetailPopup.vue'
const detailId = ref(''), detailOpen = ref(false)
function openDetail(id: string) { detailId.value = id; detailOpen.value = true }
const reportedRange=ref<[string,string]>()
const word=ref(''),keyword=ref(''),category=ref<string[]>([]),state=ref<number>(),source=ref<string>(),categories=ref<Option[]>([]),sources=ref<Option[]>([])
const rows=ref<CaseRow[]>([]),total=ref(0),page=ref(1),jump=ref<number>(),loading=ref(false),error=ref(''),dictError=ref(''); const size=6; let revision=0
async function query(n=1){
 const current=++revision; loading.value=true;error.value='';page.value=n
 try{const data=await loadCases({keyword:keyword.value,category:category.value,state:state.value,source:source.value,range:reportedRange.value,page:n,size}); if(current===revision){rows.value=data.result;total.value=data.totalCount}}
 catch(e){if(current===revision){rows.value=[];total.value=0;error.value=e instanceof Error?e.message:'案件查询失败'}}
 finally{if(current===revision)loading.value=false}
}
function search(){keyword.value=word.value;query()}
function go(){if(jump.value!=null && Number.isInteger(jump.value)) query(Math.max(1,Math.min(jump.value,Math.ceil(total.value/size))));jump.value=undefined}
async function dictionaries(){dictError.value='';const [c,s]=await Promise.allSettled([loadCategories(),loadSources()]); if(c.status==='fulfilled')categories.value=c.value;if(s.status==='fulfilled')sources.value=s.value;if(c.status==='rejected'||s.status==='rejected')dictError.value='筛选选项加载失败'}
onMounted(()=>{query();dictionaries()})
</script>
<template><ConfigProvider :theme="{algorithm:theme.darkAlgorithm,token:{colorBgContainer:'#07315b',colorText:'#e5f6ff',colorBorder:'#205779',colorBgElevated:'#093158',colorTextPlaceholder:'#b3d6e8'}}"><div class="case-host"><aside v-show="!detailOpen" class="case-panel" aria-label="案件列表">
<h2><i>▰▰</i> 案件列表</h2>
<InputSearch v-model:value="word" allow-clear placeholder="请输入案件编号/案件描述/地址" @search="search" />
<RangePicker :locale="dateLocale" v-model:value="reportedRange" class="reported-range" allow-clear format="YYYY-MM-DD" value-format="YYYY-MM-DD" :placeholder="['上报开始日期', '上报结束日期']" @change="query(1)" />
<Cascader style="width: 100%" v-model:value="category" :options="categories" change-on-select allow-clear placeholder="所有类型案件-大类-小类" aria-label="案件类别" @change="query()" />
<div class="filters"><Select v-model:value="state" aria-label="案件流程" placeholder="全部流程案件" allow-clear :options="states" @change="query()"/><Select v-model:value="source" aria-label="案件来源" placeholder="全部案件来源" allow-clear :options="sources" @change="query()"/></div>
<button v-if="dictError" class="notice" @click="dictionaries">{{dictError}}，点击重试</button>
<section :aria-busy="loading"><p v-if="loading">正在加载…</p><button v-else-if="error" class="notice" @click="query(page)">{{ error }}，点击重试</button><div v-else-if="!rows.length" class="empty-cases" role="img" aria-label="暂无案件"></div>
<article v-else v-for="r in rows" :key="r.id" role="button" tabindex="0" :aria-label="`查看案件 ${r.taskNum}`" @click="openDetail(r.id)" @keydown.enter.prevent="openDetail(r.id)" @keydown.space.prevent="openDetail(r.id)"><div class="photo"><img v-if="r.attachments?.[0]?.mediaPath" :src="r.attachments[0].mediaPath" alt="案件图片"/><span v-else>暂无图片</span></div><div class="info"><strong>{{r.taskNum}}</strong><span class="badge" :data-state="r.eventStateName">{{r.eventStateName}}</span><div>案件小类　<b>{{r.subTypeName}}</b></div><div>案件来源　<b>{{r.eventSrcName}}</b></div><time>{{r.createTime}}</time></div></article></section>
<footer>共{{total}}条 <Button type="text" aria-label="上一页" :disabled="page<=1||loading" @click="query(page-1)">&lt;</Button><span aria-current="page">{{ page }}</span><Button type="text" aria-label="下一页" :disabled="page*size>=total||loading" @click="query(page+1)">&gt;</Button> 跳至 <InputNumber v-model:value="jump" size="small" aria-label="跳转页码" :controls="false" :min="1" @pressEnter="go"/> 页</footer>
</aside><CaseDetailPopup v-model:open="detailOpen" :case-id="detailId" /></div></ConfigProvider></template>
<style scoped>
.case-host{width:470px;max-width:100%;height:100%;max-height:100dvh}.reported-range { width: 100%; }
.reported-range :deep(.ant-picker-input > input) { text-align: center; }
.empty-cases {
  width: 210px;
  margin: 0 auto;
  height: 100%;
  background: url('../../assets/images/empty-cases.png') center / contain no-repeat;
}
.case-panel{box-sizing:border-box;width:min(470px,100vw);height:100dvh;max-height:1080px;display:flex;flex-direction:column;gap:9px;padding:20px 16px 12px;color:#dcf7ff;font:15px/1.4 'Microsoft YaHei',sans-serif;background:linear-gradient(110deg,#082e51,#083c6c 55%,#042748);border:5px double #347cb0;box-shadow:inset 0 0 13px #1885c4;clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)}h2{font-size:21px;font-style:italic;letter-spacing:2px;margin:0 0 3px;padding:3px 2px;border-bottom:2px solid #3474a5;background:linear-gradient(90deg,#11568a,transparent)}i{color:#00d7f7}.filters{display:flex;gap:12px}.filters>*{flex:1;min-width:0}section{overflow:auto;flex:1;min-height:0;scrollbar-width:none}section::-webkit-scrollbar{display:none}article{position:relative;display:flex;align-items:center;gap:10px;min-height:110px;box-sizing:border-box;margin-bottom:9px;padding:7px;border:1px solid #34719d;background:linear-gradient(155deg,#124d80,#062d5d);box-shadow:inset 0 0 8px #164b80}.photo{width:32%;height:86px;flex:none;color:#8fbad2;background:#083054;display:grid;grid-template:minmax(0,1fr) / minmax(0,1fr);place-items:center;overflow:hidden;border-right:1px dashed #5d94b7;padding-right:6px}.photo img{width:100%;height:100%;object-fit:cover}.info{min-width:0;color:#99dcff;line-height:1.6}.info div,.info strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.info strong{font: bold 18px/1.4 monospace;color:#e4f8ff;letter-spacing:1px;padding-right:65px}.info b{font-weight:500;color:#eefaff}.badge{position:absolute;right:8px;top:12px;padding:1px 12px;color:#ddffff;background:linear-gradient(transparent,#007596);font-size:13px}.badge[data-state='处置超期']{background:linear-gradient(transparent,#ae6424)}.badge[data-state='立案派遣']{background:linear-gradient(transparent,#73932a)}.badge[data-state='核查结案']{background:linear-gradient(transparent,#544ea1)}footer{display:flex;justify-content:center;align-items:center;gap:4px}footer :deep(.ant-input-number){width:40px}footer button{padding:0 6px}.notice{color:#ffe1ab;background:#133452;border:1px solid #5789a9;cursor:pointer}
</style>
