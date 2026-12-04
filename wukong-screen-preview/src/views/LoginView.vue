<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { login, safeInternalReturn, saveToken, validateSession, type WebSetting } from '../auth'

const props = defineProps<{ settings: WebSetting; returnTo: string }>()
const emit = defineEmits<{ authenticated: [] }>()
const router = useRouter()

const username = ref('')
const password = ref('')
const showPassword = ref(false)
const busy = ref(false)
const error = ref('')

const backgroundUrl = new URL('../assets/login/login-bg.png', import.meta.url).href
const logoUrl = new URL('../assets/login/logo.png', import.meta.url).href
const pageTitle = computed(() => {
  const configured = props.settings['login-title']
  return typeof configured === 'string' && configured.trim() ? configured.trim() : '欢迎使用悟空平台'
})

async function submit() {
  if (busy.value) return
  error.value = ''
  busy.value = true
  try {
    const token = await login(username.value, password.value, props.settings)
    saveToken(token)
    if (!await validateSession(token, props.settings)) throw new Error('登录成功但会话校验失败，请重试')
    emit('authenticated')
    await router.replace(safeInternalReturn(props.returnTo))
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '登录失败，请检查网络后重试'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <main class="v-login" :style="{ backgroundImage: `url(${backgroundUrl})` }">
    <section class="login-content">
      <div class="login-brand">
        <div class="login-logo" :style="{ backgroundImage: `url(${logoUrl})` }" role="img" aria-label="悟空平台" />
        <p>{{ pageTitle }}</p>
      </div>

      <form class="login-form" @submit.prevent="submit">
        <div class="login-field">
          <label class="sr-only" for="login-username">账号</label>
          <input
            id="login-username"
            v-model="username"
            type="text"
            spellcheck="false"
            autocomplete="username"
            placeholder="请输入账号"
            required
          />
        </div>

        <div class="login-field login-field--password">
          <label class="sr-only" for="login-password">密码</label>
          <input
            id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="密码"
            required
          />
          <button
            type="button"
            class="password-toggle"
            :aria-label="showPassword ? '隐藏密码' : '显示密码'"
            @click="showPassword = !showPassword"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5c-5 0-8.7 3.4-10 7 1.3 3.6 5 7 10 7s8.7-3.4 10-7c-1.3-3.6-5-7-10-7Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm0-6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z" />
              <path v-if="showPassword" d="M4 4 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
          </button>
        </div>

        <p class="login-error" role="alert" aria-live="polite">{{ error }}</p>
        <button type="submit" class="login-submit" :disabled="busy">{{ busy ? '正在登录…' : '登 录' }}</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.v-login {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 480px;
  overflow: auto;
  background-color: #0a1524;
  background-position: center;
  background-repeat: no-repeat;
  background-size: cover;
  color: #fff;
  font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.login-content {
  position: absolute;
  top: 50%;
  right: 191px;
  display: flex;
  width: 380px;
  flex-direction: column;
  align-items: center;
  transform: translateY(-50%);
}

.login-brand {
  width: 100%;
  margin-bottom: 32px;
  text-align: center;
}

.login-logo {
  width: 168px;
  height: 72px;
  margin: 0 auto 36px;
  background-position: center;
  background-repeat: no-repeat;
  background-size: contain;
}

.login-brand p {
  margin: 0;
  color: #fff;
  font-size: 20px;
  font-weight: 400;
  letter-spacing: 4px;
  text-align: center;
}

.login-form {
  position: relative;
  width: 380px;
}

.login-field {
  position: relative;
  width: 100%;
  height: 34px;
  margin-bottom: 24px;
}

.login-field input {
  width: 100%;
  height: 100%;
  padding: 0 0 6px;
  border: 0;
  border-bottom: 1px solid rgb(255 255 255 / 20%);
  border-radius: 0;
  outline: 0;
  background: transparent;
  color: #fff;
  font: inherit;
  font-size: 14px;
  letter-spacing: 0.5px;
  caret-color: #fff;
  transition: border-color 0.2s;
}

.login-field input::placeholder {
  color: #b6b6ba;
}

.login-field input:focus {
  border-bottom-color: rgb(255 255 255 / 55%);
}

.login-field input:-webkit-autofill,
.login-field input:-webkit-autofill:hover,
.login-field input:-webkit-autofill:focus {
  -webkit-text-fill-color: #fff;
  -webkit-box-shadow: 0 0 0 1000px transparent inset;
  transition: background-color 9999s ease-in-out 0s;
}

.login-field--password input {
  padding-right: 32px;
}

.password-toggle {
  position: absolute;
  top: 50%;
  right: 0;
  display: flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  padding: 0;
  transform: translateY(-50%);
  border: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
}

.password-toggle svg {
  width: 18px;
  height: 18px;
  fill: currentColor;
}

.password-toggle:focus-visible {
  outline: 2px solid #7bc2ff;
  outline-offset: 2px;
}

.login-error {
  min-height: 18px;
  margin: 0;
  color: #ff9b9b;
  font-size: 12px;
  line-height: 18px;
}

.login-submit {
  width: 380px;
  height: 48px;
  margin: 32px 0 0;
  border: 0;
  border-radius: 24px;
  background: #2167d9;
  color: #fff;
  font: inherit;
  font-size: 16px;
  letter-spacing: 2px;
  cursor: pointer;
  transition: background-color 0.2s, opacity 0.2s;
}

.login-submit:hover:not(:disabled) {
  background: #2f78ea;
}

.login-submit:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.login-submit:focus-visible {
  outline: 2px solid #7bc2ff;
  outline-offset: 3px;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 720px) {
  .login-content {
    right: 24px;
    left: 24px;
    width: auto;
  }

  .login-form,
  .login-field,
  .login-submit {
    width: 100%;
  }
}
</style>
