<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { authenticate, loadSettings, type WebSetting } from './auth'
import LoginView from './views/LoginView.vue'

const route = useRoute()
const settings = ref<WebSetting | null>(null)
const authenticated = ref(false)
const loading = ref(true)
const error = ref('')

async function initialize() {
  loading.value = true
  error.value = ''
  try {
    const loaded = await loadSettings()
    settings.value = loaded
    authenticated.value = await authenticate(loaded, window.location.href)
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '初始化失败，请重试'
  } finally {
    loading.value = false
  }
}

onMounted(initialize)
</script>

<template>
  <main v-if="loading" class="auth-status" role="status">正在读取平台配置…</main>
  <main v-else-if="error" class="auth-status auth-status--error" role="alert">
    <p>暂时无法连接悟空服务：{{ error }}</p>
    <button type="button" @click="initialize">重试</button>
  </main>
  <LoginView v-else-if="!authenticated && settings" :settings="settings" :return-to="route.fullPath" @authenticated="authenticated = true" />
  <RouterView v-else />
</template>
