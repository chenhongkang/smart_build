<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CaseDetailPopup from './CaseDetailPopup.vue'
import { loadCases } from '../caseList/caseApi'

const route = useRoute(), router = useRouter()
const id = ref(''), message = ref('')
watch(() => route.query.id, async (value, _, cleanup) => {
  let active = true
  cleanup(() => { active = false })
  id.value = typeof value === 'string' ? value.trim() : ''
  if (id.value) return
  message.value = '正在选择预览案件…'
  try {
    const { result } = await loadCases({page:1,size:1})
    if (active) { id.value = result[0]?.id || ''; message.value = '暂无可预览的案件' }
  } catch { if (active) message.value = '无法加载案件。请刷新重试，或通过 ?id=案件主键 预览。' }
}, { immediate:true })
</script>
<template><CaseDetailPopup v-if="id" open :case-id="id" @update:open="router.push('/popups/case-list')"/><p v-else role="status">{{message}}</p></template>
