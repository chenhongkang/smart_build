<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { directive } from 'v-viewer'
import 'viewerjs/dist/viewer.css'
import { loadCaseDetail, type CaseDetail } from './caseDetailApi'

const props = defineProps<{open: boolean; caseId: string}>()
const emit = defineEmits<{ 'update:open': [boolean] }>()
const tab = ref<'案件信息'|'办理流程'>('案件信息')
const tabs = ['案件信息','办理流程'] as const
const row = ref<CaseDetail|null>(null), loading = ref(false), error = ref(''), attempt = ref(0)
const vViewer = directive()
const fields = [['eventTypeName','问题类型'],['mainTypeName','大类名称'],['subTypeName','小类名称'],['taskNum','案件编号'],['eventStateName','案件状态'],['eventSrcName','案件来源'],['directorUnitName','主管单位'],['disposeUnitName','责任单位'],['createTime','上报时间'],['disposeDeadline','处置时限'],['dutyGridName','所属网格'],['address','地址描述'],['eventDesc','问题描述']] as const
const photos = computed(() => (row.value?.attachments ?? []).flatMap(a => {
  if (!a?.mediaPath?.trim()) return []
  try {
    const base = new URL((window.WUKONG_SETTINGS?.wunengUrl || '').replace(/\/?$/, '/'), document.baseURI)
    const url = new URL(a.mediaPath, base)
    return ['http:', 'https:'].includes(url.protocol) ? [{src:url.href, label:a.mediaUsage || '案件图片'}] : []
  } catch { return [] }
}))
watch(() => [props.open, props.caseId, attempt.value] as const, async ([open,id], _, cleanup) => {
  row.value = null; error.value = ''; tab.value = '案件信息'; loading.value = open
  if (!open) return
  const controller = new AbortController()
  cleanup(() => controller.abort())
  try { const result = await loadCaseDetail(id, controller.signal); if (!controller.signal.aborted) row.value = result }
  catch (e) { if (!controller.signal.aborted) error.value = e instanceof Error ? e.message : '案件详情请求失败' }
  finally { if (!controller.signal.aborted) loading.value = false }
}, {immediate:true})
</script>
<template>
  <section v-if="open" class="case-dialog" role="dialog" aria-label="案件详情" @keydown.esc.stop="emit('update:open',false)">
    <button class="close" aria-label="关闭案件详情" @click="emit('update:open',false)">×</button>
    <nav aria-label="案件详情页签" :class="{flow:tab==='办理流程'}"><button v-for="name in tabs" :key="name" :aria-label="name" :aria-pressed="tab===name" @click="tab=name">{{name}}</button></nav>
    <main :aria-busy="loading"><p v-if="loading" role="status">正在加载案件详情…</p><p v-else-if="error" role="alert">{{error}} <button @click="attempt++">重试</button></p><p v-else-if="!row">暂无案件详情</p>
      <template v-else-if="tab==='案件信息'"><h3 class="info-heading">案件基本信息</h3><dl><div v-for="[key,label] in fields" :key="key"><dt>{{label}}</dt><dd>{{row[key] || '—'}}</dd></div></dl>
        <h3>案件图片</h3><div v-if="photos.length" v-viewer="{zIndex:4000}" class="photos"><figure v-for="(photo,i) in photos" :key="i"><img :src="photo.src" :alt="photo.label" tabindex="0" @keydown.enter="($event.currentTarget as HTMLImageElement).click()"/><figcaption>{{photo.label}}</figcaption></figure></div><p v-else>暂无图片</p>
      </template>
      <ol v-else-if="row.processes?.length"><li v-for="step in row.processes" :key="step.id">
        <div class="step-head"><strong>{{step.actDefName || '—'}}</strong><b><i aria-hidden="true"/>{{step.humanName || '—'}}</b></div>
        <div class="step-body">
          <p>结束时间：<time>{{step.endTime || '—'}}</time></p>
          <p>角色：<span>{{step.roleName || '—'}}</span></p>
          <p>操作：<span>{{step.actStateName || '—'}}</span></p>
        </div>
      </li></ol><p v-else>暂无办理流程</p>
    </main>
  </section>
</template>
<style scoped src="./detail.css"></style>
