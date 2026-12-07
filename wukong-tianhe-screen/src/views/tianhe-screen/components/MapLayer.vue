<script setup lang="ts">
/**
 * 全屏地图层 V1.1
 *
 * 设计结论：中央主视觉为全屏地图，左右卡片与主题装饰覆盖其上。
 * 实现：玄藏场景优先。URL 带 ?sceneUid=xxx（兼容 sceneId）时，以 iframe 加载
 * public/scene-preview/index.html#<uid>，由 egovamapv22 渲染玄藏真实底图；
 * 无场景 UID 时降级为抽象科技底纹占位，保证页面始终可用。
 *
 * 玄藏服务地址、公钥与鉴权由 scene-preview 内的玄藏 SDK 处理，前端不携带密钥。
 * 场景 UID 由部署方通过 URL 注入；天河区专属场景需研发/平台侧提供后联调。
 * 第三方地图对接需联系研发处理。
 */
import { computed, ref } from 'vue'
const frame = ref<HTMLIFrameElement>()
type SceneView = {getZoom:()=>number;getMaxZoom:()=>number;animate:(opts:{zoom:number;duration:number})=>void}
type Bridge = Window & {__sceneSdk?:{mapInstance?:{getMapInstance?:()=>{getView?:()=>SceneView}}};__clearCaseMarker?:()=>void; __showCaseOnMap?:(lng:number,lat:number,label:string)=>boolean}
function locate(lng:number|undefined,lat:number|undefined,label:string) {
  const bridge = frame.value?.contentWindow as Bridge | undefined
  bridge?.__clearCaseMarker?.()
  if (lng === undefined || lat === undefined || !Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng)>180 || Math.abs(lat)>85 || (!lat && !lng)) return '此案件无有效坐标'
  if (!bridge?.__showCaseOnMap?.(lng,lat,label)) {
    focus.value={lng,lat,id:label}
    return '案件坐标已居中 · 无底图坐标视图'
  }
  focus.value=null
  const view = bridge.__sceneSdk?.mapInstance?.getMapInstance?.()?.getView?.()
  if (view && view.getZoom() < 16) view.animate({zoom: Math.min(16,view.getMaxZoom()),duration:500})
  return '已聚焦案件点位'
}
defineExpose({locate})

interface MapPoint {
  id: string
  x: number
  y: number
  label: string
  kind: 'facility' | 'alert' | 'vehicle'
}

const props=withDefaults(defineProps<{ points?: MapPoint[]; cases?: {id:string;longitude?:number;latitude?:number}[] }>(), { points: () => [],cases:()=>[] })
const focus=ref<{lng:number;lat:number;id:string}|null>(null)
// 局部等距坐标视图：所选经纬度为中心，附近案件按实际相对距离绘制（约 2 米/像素）。
const nearby=computed(()=>{const c=focus.value;if(!c)return [];return props.cases.flatMap(r=>{
  if(r.longitude==null || r.latitude==null || r.id===c.id)return []
  const x=960+(r.longitude-c.lng)*111320*Math.cos(c.lat*Math.PI/180)/2, y=540-(r.latitude-c.lat)*111320/2
  return x>0&&x<1920&&y>0&&y<1080?[{id:r.id,x,y}]:[]
})})

const sceneUid = computed(() => {
  if (typeof window === 'undefined') return ''
  const query = new URLSearchParams(window.location.search)
  return query.get('sceneUid')?.trim() || query.get('sceneId')?.trim() || '68672e1d904e40e2bc50af7f670207b9'
})
const sceneFrameUrl = computed(() => {
  if (!sceneUid.value) return ''
  const base = import.meta.env.BASE_URL || './'
  return `${base}scene-preview/index.html#${encodeURIComponent(sceneUid.value)}`
})

const markerColor: Record<MapPoint['kind'], string> = {
  facility: '#4fe0ff',
  alert: '#ff8f8f',
  vehicle: '#ffd166'
}
</script>

<template>
  <div class="map-layer" aria-label="全屏地图主视觉容器">
    <iframe
      ref="frame" v-if="sceneFrameUrl"
      class="map-frame"
      :src="sceneFrameUrl"
      title="天河区玄藏 GIS 底图"
      referrerpolicy="no-referrer"
      allow="fullscreen"
    />
    <template v-else>
    <div id="tianhe-map-mount" class="map-mount" />
    <svg class="map-texture" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="thGlow">
          <stop offset="0%" stop-color="#1b6ba8" stop-opacity=".42" />
          <stop offset="100%" stop-color="#1b6ba8" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="thLine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#2fc8ff" stop-opacity=".34" />
          <stop offset="100%" stop-color="#2fc8ff" stop-opacity=".08" />
        </linearGradient>
      </defs>
      <g stroke="#12405f" stroke-width="1" stroke-dasharray="4 10" opacity=".7">
        <path v-for="x in 16" :key="'v' + x" :d="`M${x * 120} 0V1080`" />
        <path v-for="y in 9" :key="'h' + y" :d="`M0 ${y * 120}H1920`" />
      </g>
      <ellipse cx="960" cy="540" rx="520" ry="360" fill="url(#thGlow)" />
      <g fill="none" stroke="url(#thLine)" stroke-width="2">
        <ellipse cx="960" cy="540" rx="360" ry="240" />
        <ellipse cx="960" cy="540" rx="240" ry="160" stroke-dasharray="8 12" />
        <path d="M560 620 760 420 1010 500 1240 360 1420 470" />
        <path d="M620 760 880 640 1120 700 1380 590" stroke-dasharray="6 12" />
      </g>
      <g fill="#4fe0ff" opacity=".55">
        <circle cx="760" cy="420" r="3" />
        <circle cx="1010" cy="500" r="3" />
        <circle cx="1240" cy="360" r="3" />
        <circle cx="880" cy="640" r="3" />
        <circle cx="1120" cy="700" r="3" />
      </g>
    </svg>
    <div class="map-center">
      <span class="map-center__ring" />
      <span class="map-center__label">天河区 · 全屏地图容器</span>
    </div>
    <div v-if="points.length" class="map-points">
      <div
        v-for="point in points"
        :key="point.id"
        class="map-point"
        :style="{ left: point.x + 'px', top: point.y + 'px', background: markerColor[point.kind] }"
        :title="point.label"
      />
    </div>
    </template>
    <svg v-if="focus" class="coordinate-view" viewBox="0 0 1920 1080" role="img" :aria-label="`案件 ${focus.id} 的坐标视图`"><defs><pattern id="case-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#174058"/></pattern></defs><rect width="1920" height="1080" fill="#082034"/><rect width="1920" height="1080" fill="url(#case-grid)"/><circle v-for="p in nearby" :key="p.id" :cx="p.x" :cy="p.y" r="5" fill="#60d2ff"/><g transform="translate(960 540)" text-anchor="middle" fill="white"><circle r="20" fill="#e8843940" stroke="#ffa956"/><circle r="6" fill="#ffa956"/><text y="-34">案件 {{ focus.id }}</text><text y="45">{{ focus.lng.toFixed(6) }}°, {{ focus.lat.toFixed(6) }}°</text><text y="74" fill="#a1cde0">坐标视图 · 每格约 100 米</text></g></svg>
  </div>
</template>

<style scoped>
.map-layer {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: linear-gradient(180deg, #041525 0%, #031321 100%);
}
.map-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: #031321;
}
.coordinate-view {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.map-mount {
  position: absolute;
  inset: 0;
}
.map-texture {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.map-center {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  justify-items: center;
  gap: 12px;
  pointer-events: none;
}
.map-center__ring {
  width: 108px;
  height: 108px;
  border: 2px dashed rgba(94, 200, 255, .65);
  border-radius: 50%;
  box-shadow: 0 0 36px rgba(47, 200, 255, .18) inset;
}
.map-center__label {
  font-size: 16px;
  letter-spacing: 2px;
  color: #8fd9ff;
}
.map-points {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.map-point {
  position: absolute;
  width: 10px;
  height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  border: 1px solid #fff;
  box-shadow: 0 0 12px currentColor;
}
</style>
