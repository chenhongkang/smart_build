<script setup lang="ts">
import { computed, ref } from 'vue'

interface Vehicle {
  id: string
  vehicleNum: string
  vehicleTypeName: string
  vehicleBrand: string
  vehicleOwner: string
  onlineFlag: boolean
  address: string
}

const vehicles: Vehicle[] = [
  { id: 'vehicle-1', vehicleNum: '浙A12345', vehicleTypeName: '巡逻车', vehicleBrand: '大众', vehicleOwner: '杭州市公安局', onlineFlag: true, address: '上城区解放路' },
  { id: 'vehicle-2', vehicleNum: '浙A67890', vehicleTypeName: '环卫车', vehicleBrand: '东风', vehicleOwner: '杭州市环卫中心', onlineFlag: false, address: '拱墅区湖墅南路' },
  { id: 'vehicle-3', vehicleNum: '浙B23456', vehicleTypeName: '工程车', vehicleBrand: '福田', vehicleOwner: '市政工程管理处', onlineFlag: true, address: '西湖区文三路' },
  { id: 'vehicle-4', vehicleNum: '浙A34567', vehicleTypeName: '环卫车', vehicleBrand: '宇通', vehicleOwner: '杭州市环卫中心', onlineFlag: true, address: '滨江区江南大道' },
  { id: 'vehicle-5', vehicleNum: '浙C45678', vehicleTypeName: '巡逻车', vehicleBrand: '丰田', vehicleOwner: '宁波市公安局', onlineFlag: false, address: '海曙区中山路' },
  { id: 'vehicle-6', vehicleNum: '浙D56789', vehicleTypeName: '工程车', vehicleBrand: '徐工', vehicleOwner: '市政工程管理处', onlineFlag: true, address: '萧山区市心路' },
  { id: 'vehicle-7', vehicleNum: '浙A78901', vehicleTypeName: '巡逻车', vehicleBrand: '大众', vehicleOwner: '杭州市公安局', onlineFlag: false, address: '余杭区五常大道' },
  { id: 'vehicle-8', vehicleNum: '浙B89012', vehicleTypeName: '环卫车', vehicleBrand: '东风', vehicleOwner: '杭州市环卫中心', onlineFlag: true, address: '钱塘区下沙路' },
  { id: 'vehicle-9', vehicleNum: '浙C90123', vehicleTypeName: '工程车', vehicleBrand: '福田', vehicleOwner: '市政工程管理处', onlineFlag: true, address: '临平区世纪大道' },
  { id: 'vehicle-10', vehicleNum: '浙D01234', vehicleTypeName: '巡逻车', vehicleBrand: '丰田', vehicleOwner: '宁波市公安局', onlineFlag: false, address: '鄞州区天童北路' },
  { id: 'vehicle-11', vehicleNum: '浙A23456', vehicleTypeName: '环卫车', vehicleBrand: '宇通', vehicleOwner: '杭州市环卫中心', onlineFlag: true, address: '富阳区桂花路' },
  { id: 'vehicle-12', vehicleNum: '浙B34567', vehicleTypeName: '工程车', vehicleBrand: '徐工', vehicleOwner: '市政工程管理处', onlineFlag: false, address: '临安区衣锦街' },
]

const keyword = ref('')
const statusFilter = ref('')
const typeFilter = ref('')
const page = ref(1)
const jump = ref<number>()
const size = 6
const filteredVehicles = computed(() => vehicles.filter(vehicle =>
  vehicle.vehicleNum.toLowerCase().includes(keyword.value.trim().toLowerCase())
  && (!statusFilter.value || (statusFilter.value === '在线') === vehicle.onlineFlag)
  && (!typeFilter.value || vehicle.vehicleTypeName === typeFilter.value),
))
const total = computed(() => filteredVehicles.value.length)
const rows = computed(() => filteredVehicles.value.slice((page.value - 1) * size, page.value * size))
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / size)))
function resetPage() { page.value = 1 }
function go() {
  if (jump.value != null && Number.isInteger(jump.value)) page.value = Math.max(1, Math.min(jump.value, pageCount.value))
  jump.value = undefined
}
</script>

<template>
  <div class="car-popup">
    <aside class="car-panel" aria-label="车辆列表">
      <h2><i>▰▰</i> 车辆列表</h2>
      <div class="filters">
        <label>车辆状态
          <select v-model="statusFilter" aria-label="车辆状态" @change="resetPage"><option value="">全部状态</option><option value="在线">在线</option><option value="离线">离线</option></select>
        </label>
        <label>车辆类型
          <select v-model="typeFilter" aria-label="车辆类型" @change="resetPage"><option value="">全部类型</option><option v-for="type in ['巡逻车', '环卫车', '工程车']" :key="type" :value="type">{{type}}</option></select>
        </label>
      </div>
      <form class="search" @submit.prevent="resetPage"><input v-model="keyword" placeholder="请输入车牌号" aria-label="车牌号" @input="resetPage"/><button type="submit">查询</button></form>
      <section class="vehicle-list">
        <p v-if="!rows.length" class="state">暂无车辆</p>
        <article v-for="vehicle in rows" :key="vehicle.id" class="vehicle-row" :data-testid="`vehicle-row-${vehicle.id}`">
          <span class="vehicle-icon">▰</span><span class="vehicle-info"><strong>{{vehicle.vehicleNum}}</strong><span>{{vehicle.vehicleTypeName}} · {{vehicle.vehicleBrand}}</span><span>所属单位　{{vehicle.vehicleOwner || '—'}}</span><span>位置　{{vehicle.address || '暂无位置'}}</span></span><span class="status" :class="vehicle.onlineFlag ? 'online' : 'offline'">{{vehicle.onlineFlag ? '在线' : '离线'}}</span>
        </article>
      </section>
      <footer>共 {{total}} 条 <button type="button" aria-label="上一页" :disabled="page<=1" @click="page--">&lt;</button><span aria-current="page">{{page}}</span><button type="button" aria-label="下一页" :disabled="page>=pageCount" @click="page++">&gt;</button> 跳至 <input v-model.number="jump" type="number" aria-label="跳转页码" min="1" :max="pageCount" @keydown.enter.prevent="go"/> 页</footer>
    </aside>
  </div>
</template>

<style scoped>
.car-popup{min-height:100dvh;color:#e5f6ff}.search input,footer input,select{box-sizing:border-box;min-width:0;padding:7px 10px;color:#e5f6ff;background:#07315b;border:1px solid #205779;border-radius:6px}select{width:100%;margin-top:4px}.search input{flex:1}.search input::placeholder{color:#b3d6e8}.search button{padding:0 18px;color:#e5f6ff;background:#12639b;border:1px solid #2586bd;border-radius:6px;cursor:pointer}.car-panel{box-sizing:border-box;width:min(470px,100vw);height:100dvh;max-height:1080px;display:flex;flex-direction:column;gap:10px;padding:20px 16px 12px;color:#dcf7ff;font:15px/1.45 'Microsoft YaHei',sans-serif;background:linear-gradient(110deg,#082e51,#083c6c 55%,#042748);border:5px double #347cb0;box-shadow:inset 0 0 13px #1885c4;clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)}h2{font-size:21px;font-style:italic;letter-spacing:2px;margin:0 0 3px;padding:3px 2px;border-bottom:2px solid #3474a5;background:linear-gradient(90deg,#11568a,transparent)}h2 i{color:#00d7f7}.filters{display:grid;grid-template-columns:1fr 1fr;gap:8px;color:#a8d4ed;font-size:13px}.search{display:flex;gap:8px}.vehicle-list{overflow:auto;flex:1;min-height:0;scrollbar-width:none}.vehicle-list::-webkit-scrollbar{display:none}.state{color:#a8d4ed;text-align:center;padding:20px}.vehicle-row{box-sizing:border-box;position:relative;width:100%;display:flex;align-items:center;gap:10px;min-height:105px;margin-bottom:9px;padding:12px;text-align:left;color:#99dcff;border:1px solid #34719d;background:linear-gradient(155deg,#124d80,#062d5d);box-shadow:inset 0 0 8px #164b80}.vehicle-icon{display:grid;place-items:center;flex:none;width:64px;height:64px;color:#5ee8ff;background:#083054;border:1px solid #347cb0;font-size:32px}.vehicle-info{min-width:0;display:grid;gap:3px;flex:1}.vehicle-info>*{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vehicle-info strong{color:#e4f8ff;font-size:17px}.vehicle-info span{font-size:13px}.status{align-self:flex-start;font-size:12px;white-space:nowrap}.online{color:#75efbd}.offline{color:#aab9c7}footer{display:flex;justify-content:center;align-items:center;gap:4px}footer input{width:48px;padding:4px}footer button{padding:0 6px;color:#bceaff;background:transparent;border:0;cursor:pointer}footer button:disabled{opacity:.4;cursor:not-allowed}
</style>
