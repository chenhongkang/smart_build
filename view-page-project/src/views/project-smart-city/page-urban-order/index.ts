import { Vue, Component } from 'vue-property-decorator';
import { loadPreviewCards } from '../../view/package-card';
import { getRouteUrl } from '@/common/utils/route-url';
const WithRender = require('./index.html');
require('./index.scss');
const cache = new Map<string, Promise<any>>();
const base = process.env.BASE_URL || '/';
const json = async (url: string) => { const r = await fetch(url); if (!r.ok) throw Error(String(r.status)); return r.json(); };
// 仅登记已核验底图和叠加层来源的场景；不能由 URL 参数声明图源。
const verifiedScenes: ReadonlyArray<{uid: string; provider: '腾讯'|'高德'|'百度'|'天地图'}> = [];
const series = (names: string[], values: number[]) => ({type:'StaticData', cardData:names.map((text,i)=>({name:String(i+1), text,value:values[i],unit:'件',default:false}))});
function configured(source:any, changes:Record<string,Record<string,any>>) {
  const config=JSON.parse(JSON.stringify(source));
  for(const group of config.configuration) for(const item of group.value || []) {
    if(changes[group.name] && Object.prototype.hasOwnProperty.call(changes[group.name],item.name)) item.value=changes[group.name][item.name];
  }
  return config;
}
const PackageGrid=Vue.extend({
  props:['card','headers','rows','widths','slotId','height','selectable'],
  computed:{
    gridConfig():any {return configured(this.card.config,{
      screen:{x:0,y:0,height:this.height},slides:{isLoop:false,isAutoplay:false,perview:this.rows.length},
      rowStyle:{customScheme:this.widths.map((size:number,i:number)=>({name:i+1,size,color:'#e6f5ff'}))},
      header:{height:28,fontSize:16,fillingColor:'#153c58'},body:{fontSize:16,oddFillingColor:'#102e49',fillingColor:'#0d2941'}
    });},
    gridData():any {return {type:'StaticData',cardData:this.rows.map((row:any[])=>row.map((v,i)=>({name:'field'+i,text:this.headers[i],value:String(v)})))};}
  },
  mounted(){const annotate=()=>{this.$el.setAttribute('role','table');this.$el.querySelectorAll('.card-content').forEach((row,i)=>{row.setAttribute('role','row');Array.from(row.children).forEach(cell=>cell.setAttribute('role',i?'cell':'columnheader'));if(this.selectable && i){row.classList.add('alert-row');row.setAttribute('tabindex','0');row.setAttribute('aria-label','查看详情：'+row.textContent!.trim());}});};annotate();const observer=new MutationObserver(annotate);observer.observe(this.$el,{childList:true,subtree:true});this.$once('hook:beforeDestroy',()=>observer.disconnect());},
  render(h){const activate=(e:Event)=>{const row=(e.target as Element).closest('.alert-row');if(row && this.selectable){const index=Array.from(this.$el.querySelectorAll('.alert-row')).indexOf(row);this.$emit('choose',index);}};
    return h(this.card.componentName,{class:'uo-grid',attrs:{id:this.slotId},props:{config:this.gridConfig,data:this.gridData,packagesPath:this.card.packagePath},nativeOn:{click:activate,keydown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e);}}}});
  }
});
const PackageChart = Vue.extend({
  props:['card','data','w','h'],
  computed:{chartConfig():any {return configured(this.card.config,{
    screen:{x:0,y:0,width:this.w,height:this.h}, slider:{openLoop:false,number:6},
    legendConfig:{legendShow:false}, centerConfig:{titleContent:'合计（件）',iconShow:false},
    legend:{show:false}, margin:{open:true,left:40,right:15,top:22,bottom:32},
    yAxis:{unit:'件'},label:{labelShow:true,fontSize:14},xAxis:{axisLabelFontSize:13,maxAxisLabelNum:8}
  });}},
  render(h){return h(this.card.componentName,{props:{config:this.chartConfig,data:this.data,packagesPath:this.card.packagePath},style:{width:this.w+'px',height:this.h+'px'}});}
});
@WithRender
@Component({components:{PackageGrid,PackageChart}})
export default class UrbanOrder extends Vue {
  url = getRouteUrl('/view/smart-city/urban-order');
  theme = base+'theme/5c72565d-8264-4773-83b4-d1c55f8a3558/';
  cards: Record<string,any> = {}; grain='小时'; compare='环比'; district='甲区'; period='本周'; more=false; selected=-1; offset=0;
  kpi=series(['受理','立案','处置','结案'],[286,248,219,198]);
  types=['街面秩序','市容环境','户外广告','公共设施','道路交通','垃圾处理']; counts=[72,56,42,35,26,17]; previous=[64,60,0,28,26,20]; yearly=[60,48,36,0,20,16];
  compareAt(i:number){const b=(this.compare==='环比'?this.previous:this.yearly)[i];return b?((this.counts[i]-b)/b*100).toFixed(1)+'%':'—';}
  // 预聚合样例：同一行依次为甲区本周、甲区上周、乙区本周、乙区上周。空项表示无记录。
  roads=[[16,8,5,0],[9,18,0,7],[14,12,11,0],[21,9,0,12],[8,13,9,5]];
  get ranking(){const c=(this.district==='甲区'?0:2)+(this.period==='本周'?0:1);const r=this.roads.map((v,i)=>({text:'示例路段 '+String.fromCharCode(65+i),n:v[c]})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n).slice(0,4);return series(r.map(x=>x.text),r.map(x=>x.n));}
  warnings=[['DEMO-003','11-23 09:40','示例路段 D','请核查临时占道样例。'],['DEMO-002','11-23 08:15','示例路段 A','请核查设施堆放样例。'],['DEMO-001','11-22 16:20','示例路段 C','请核查广告摆放样例。']];
  areas=[{name:'甲区',filed:88,closed:70,score:86,prior:84},{name:'乙区',filed:71,closed:59,score:89,prior:86},{name:'丙区',filed:54,closed:42,score:85,prior:86},{name:'丁区',filed:35,closed:27,score:88,prior:88}];
  get typeRows(){return this.types.map((name,i)=>[name,this.counts[i],this.compareAt(i)]);}
  get alertRows(){return this.warnings.slice(0,this.more?3:2).map(w=>[w[0],w[1],w[2]]);}
  get areaRows(){return this.areas.slice(this.offset,this.offset+3).map(a=>[a.name,a.filed,a.closed,a.score,a.prior?((a.score-a.prior)/a.prior*100).toFixed(1)+'%':'—']);}
  get detailRows(){return this.warnings[this.selected].map((v,i)=>[['编号','时间','地点','描述'][i],v]);}
  diagnosis=[['近周趋势','11-17 至 11-23，指数从 80 分升至 87 分'],['类型分布','街面秩序 72 件，在六类中最多'],['区域分布','甲区立案 88 件，在四区中最多']];
  get variant(){const v=this.$route.query.variant;return v==='b'||v==='c'?v:'a';}
  get typeCode(){return this.variant==='a'?'PM202409203':'A2025111';}
  get typeData(){const d=series(this.types,this.counts);return this.variant==='a'?d:this.bars('案件数',d);}
  bars(text:string,d:ReturnType<typeof series>){return {type:'StaticData',cardData:[{name:'count',text,value:d.cardData}]};}
  get areaData(){const rows=this.areaRows;return {type:'StaticData',cardData:['立案','结案'].map((text,i)=>({name:String(i),text,value:series(rows.map(r=>String(r[0])),rows.map(r=>Number(r[i+1]))).cardData}))};}
  get lineData(){
    const hourly=this.grain==='小时';
    const labels=hourly?['06:00','09:00','12:00','15:00','18:00','21:00']:['11-17','11-18','11-19','11-20','11-21','11-22','11-23'];
    const scores=hourly?[85,79,82,86,81,87]:[80,82,81,84,83,85,87];
    return {type:'StaticData',cardData:[{name:'orderIndex',text:'示例指数',value:labels.map((text,i)=>({name:String(i),text,value:scores[i],unit:'分'}))}]};
  }
  get lineConfig(){return configured(this.cards.A2025108.config,{screen:{x:0,y:0,width:506,height:100},margin:{top:8,bottom:4},legend:{show:false},animateConfig:{show:false},xAxis:{maxAxisLabelNum:7}});}
  viewport = { '--uo-vw': window.innerWidth+'px', '--uo-vh': window.innerHeight+'px' };
  resizeBackdrop(){this.viewport = { '--uo-vw': window.innerWidth+'px', '--uo-vh': window.innerHeight+'px' };}
  get sceneFrameUrl() {
    const raw = this.$route.query.sceneUid;
    const scene = typeof raw === 'string' && verifiedScenes.find(s => s.uid === raw.trim());
    return scene ? `${base}scene-preview/index.html#${encodeURIComponent(scene.uid)}` : '';
  }
  async mounted(){window.addEventListener('resize',this.resizeBackdrop);const loaded=await loadPreviewCards(['A2025248','PM202409118','A2025121','A2025108','PM202409203','A2025111','A2025109'].map(name=>({name,style:{}})),base,{fetchStyle:async url=>JSON.parse(JSON.stringify(await json(url)),(_k,v)=>typeof v==='string' && /^https?:\/\//i.test(v)?'':v),fetchData:json,loadScript:url=>new Promise<void>((ok,fail)=>{const s=document.createElement('script');s.onload=()=>ok();s.onerror=()=>fail(Error(url));s.src=url;document.head.appendChild(s);}),getExport:n=>(window as any)[n],register:(n,c)=>Vue.component(n,c)},cache);loaded.forEach(c=>this.$set(this.cards,c.name,c));}
  beforeDestroy(){window.removeEventListener('resize',this.resizeBackdrop);}
}
