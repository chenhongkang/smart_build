declare global {
  interface Window {
    WUKONG_SETTINGS?: { serviceUrl?: string; wunengUrl?: string; xingkuiUrl?: string }
  }
}

export interface WebSetting {
  wunengUrl?: string
  xingkuiUrl?: string
  [key: string]: unknown
  serviceUrl: string
  thirdSsoTokenParamName?: string
  ssoLoginType?: string
  login?: boolean
}

export interface AuthState {
  settings: WebSetting | null
  authenticated: boolean
  loading: boolean
  error: string
}

const LOCAL_SETTINGS: WebSetting = {
  serviceUrl: '/dev',
  thirdSsoTokenParamName: 'code',
  login: true,
}
const TOKEN_KEY = 'wukong-preview-token'

export function toApiPath(path: string, settings: WebSetting): string {
  const base = settings.serviceUrl || '/dev'
  const url = `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
  return url
}

export function takeUrlParameter(key: string, locationHref: string, replace: (url: string) => void): string {
  const url = new URL(locationHref)
  let value = url.searchParams.get(key)
  url.searchParams.delete(key)
  const hashIndex = url.hash.indexOf('?')
  if (hashIndex >= 0) {
    const hashPath = url.hash.slice(0, hashIndex)
    const hashParams = new URLSearchParams(url.hash.slice(hashIndex + 1))
    if (hashParams.has(key)) {
      value ??= hashParams.get(key)
      hashParams.delete(key)
      url.hash = hashParams.size ? `${hashPath}?${hashParams}` : hashPath
    }
  }
  if (value === null) return ''
  replace(`${url.pathname}${url.search}${url.hash}`)
  return value
}

function hasUrlParameter(key: string, href: string): boolean {
  const url = new URL(href)
  if (url.searchParams.has(key)) return true
  const hashIndex = url.hash.indexOf('?')
  return hashIndex >= 0 && new URLSearchParams(url.hash.slice(hashIndex + 1)).has(key)
}

export function safeInternalReturn(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/preview/0'
  try {
    const parsed = new URL(value, window.location.origin)
    if (parsed.origin !== window.location.origin) return '/preview/0'
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return '/preview/0'
  }
}

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: 'same-origin', ...init })
  if (!response.ok) throw new Error(`服务请求失败（${response.status}）`)
  return response.json() as Promise<T>
}

function unwrap<T>(response: { hasError?: boolean; message?: string; result?: T }): T {
  if (!response || response.hasError || response.result === undefined) throw new Error(response?.message || '服务返回无效结果')
  return response.result
}

export async function loadSettings(): Promise<WebSetting> {
  const config = window.WUKONG_SETTINGS
  const addresses = {
    serviceUrl: config?.serviceUrl || LOCAL_SETTINGS.serviceUrl,
    wunengUrl: config?.wunengUrl || '',
    xingkuiUrl: config?.xingkuiUrl || '',
  }
  const result = await jsonRequest<{ hasError?: boolean; message?: string; result?: Record<string, unknown> }>(
    toApiPath('/free/option/group/web-setting', addresses),
  )
  const remote = unwrap(result)
  if (!remote || typeof remote !== 'object' || Array.isArray(remote)) throw new Error('远程配置无效')
  return { ...LOCAL_SETTINGS, ...remote, ...addresses }
}

export function readToken(): string {
  try { return sessionStorage.getItem(TOKEN_KEY) || '' } catch { return '' }
}

export function saveToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY)
}

export async function exchangeCode(code: string, casType: string, settings: WebSetting): Promise<string> {
  const query = new URLSearchParams({ code, type: casType || settings.ssoLoginType || 'egova' })
  const result = await jsonRequest<{ hasError?: boolean; message?: string; result?: { access_token?: string } }>(
    `${toApiPath('/sso/client/token/exchange', settings)}?${query}`,
  )
  const token = unwrap(result).access_token
  if (!token) throw new Error('单点登录未返回访问令牌')
  return token
}

export async function validateSession(token: string, settings: WebSetting): Promise<boolean> {
  const response = await jsonRequest<{ hasError?: boolean; result?: { user?: object } }>(toApiPath('/unity/user/composite', settings), {
    headers: { Authorization: `Bearer ${token}` },
  })
  return Boolean(response && !response.hasError && response.result?.user && typeof response.result.user === 'object')
}

async function encryptPassword(password: string, settings: WebSetting): Promise<string> {
  const [keyResponse, typeResponse] = await Promise.all([
    jsonRequest<{ hasError?: boolean; result?: string }>(toApiPath('/oauth/extras/public-key', settings)),
    jsonRequest<{ hasError?: boolean; result?: string }>(toApiPath('/oauth/extras/alg', settings)),
  ])
  const publicKey = unwrap(keyResponse)
  const algorithm = unwrap(typeResponse).toLowerCase()
  if (!publicKey) throw new Error('服务端未提供密码加密公钥')

  if (algorithm === 'rsa') {
    const { default: JSEncrypt } = await import('jsencrypt')
    const rsa = new JSEncrypt()
    rsa.setPublicKey(publicKey)
    const encrypted = rsa.encrypt(password)
    if (!encrypted) throw new Error('密码加密失败')
    return encrypted
  }
  if (algorithm === 'sm2') {
    const smCrypto = await import('sm-crypto')
    return smCrypto.sm2.doEncrypt(password, publicKey, 1)
  }
  throw new Error(`不支持的服务端密码加密算法：${algorithm}`)
}

export async function login(username: string, password: string, settings: WebSetting): Promise<string> {
  if (!username.trim() || !password) throw new Error('请输入账号和密码')
  const encryptedPassword = await encryptPassword(password, settings)
  const response = await jsonRequest<{ hasError?: boolean; message?: string; result?: { access_token?: string }; access_token?: string }>(
    toApiPath('/oauth/extras/token', settings),
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grant_type: 'password', username: username.trim(), password: encryptedPassword }) },
  )
  const token = response.result?.access_token || response.access_token
  if (response.hasError || !token) throw new Error(response.message || '账号或密码错误')
  return token
}

export async function authenticate(settings: WebSetting, currentHref: string): Promise<boolean> {
  const paramName = typeof settings.thirdSsoTokenParamName === 'string' && settings.thirdSsoTokenParamName.trim()
    ? settings.thirdSsoTokenParamName.trim() : 'code'
  let href = currentHref
  const replace = (url: string) => {
    window.history.replaceState(null, '', url)
    href = new URL(url, window.location.origin).href
  }
  const code = takeUrlParameter(paramName, href, replace)
  let casType = ''
  let queryToken = ''
  if (hasUrlParameter('cas-type', href)) casType = takeUrlParameter('cas-type', href, replace)
  if (hasUrlParameter('token', href)) queryToken = takeUrlParameter('token', href, replace)
  const token = queryToken || (code ? await exchangeCode(code, casType, settings) : readToken())
  if (!token) return false
  saveToken(token)
  try {
    if (await validateSession(token, settings)) return true
  } catch {
    // 令牌过期或服务端校验失败时清理会话并显示登录页。
  }
  clearToken()
  return false
}

export const localSettings = LOCAL_SETTINGS
