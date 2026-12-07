import { afterEach, describe, expect, it, vi } from 'vitest'
import { authenticate, clearToken, loadSettings, safeInternalReturn, takeUrlParameter, validateSession, type WebSetting } from './auth'

const settings: WebSetting = { serviceUrl: '/dev', thirdSsoTokenParamName: 'code' }

afterEach(() => {
  sessionStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('preview authentication', () => {
  it('loads remote settings before using the local service path', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: { thirdSsoTokenParamName: 'auth', login: true } }) })
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadSettings()).resolves.toMatchObject({ serviceUrl: '/dev', thirdSsoTokenParamName: 'auth', login: true })
    expect(fetchMock).toHaveBeenCalledWith('/dev/free/option/group/web-setting', expect.objectContaining({ credentials: 'same-origin' }))
  })

  it('首次请求使用部署地址，远程配置不能覆盖三项服务地址', async () => {
    const addresses = { serviceUrl: '/project/', wunengUrl: '/wn', xingkuiUrl: '' }
    vi.stubGlobal('WUKONG_SETTINGS', addresses)
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: { serviceUrl: '/other', wunengUrl: '', xingkuiUrl: '/other' } }) })
    vi.stubGlobal('fetch', fetchMock)
    expect(await loadSettings()).toMatchObject(addresses)
    expect(fetchMock.mock.calls[0][0]).toBe('/project/free/option/group/web-setting')
  })

  it('blocks access when remote settings cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(loadSettings()).rejects.toThrow('offline')
  })

  it('reads and removes query or hash parameters using the supplied replacement', () => {
    const replace = vi.fn()
    expect(takeUrlParameter('auth', 'https://preview.test/preview/1?auth=once&keep=yes#section', replace)).toBe('once')
    expect(replace).toHaveBeenCalledWith('/preview/1?keep=yes#section')
    expect(takeUrlParameter('cas-type', 'https://preview.test/#/preview/1?cas-type=egova&keep=yes', replace)).toBe('egova')
    expect(replace).toHaveBeenLastCalledWith('/#/preview/1?keep=yes')
  })

  it('uses the configured auth parameter, validates the issued session, and clears tokens after expiry', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: { access_token: 'issued' } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ result: { user: { id: 1 } } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ hasError: true }) })
    vi.stubGlobal('fetch', fetchMock)
    const replaceState = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {})
    expect(await authenticate({ ...settings, thirdSsoTokenParamName: 'auth' }, 'https://preview.test/preview/1?auth=abc&cas-type=saml')).toBe(true)
    expect(replaceState).toHaveBeenCalled()
    expect(fetchMock.mock.calls[0][0]).toContain('/sso/client/token/exchange?code=abc&type=saml')
    expect(replaceState.mock.calls[0][2]).toContain('cas-type=saml')
    expect(fetchMock.mock.calls[1][0]).toBe('/dev/unity/user/composite')
    expect(await validateSession('issued', settings)).toBe(false)
    clearToken()
    expect(sessionStorage.getItem('wukong-preview-token')).toBeNull()
  })

  it('removes a credential from both query and fragment while preferring query', () => {
    const replace = vi.fn()
    expect(takeUrlParameter('auth', 'https://preview.test/preview/1?auth=first#panel?auth=second&view=1', replace)).toBe('first')
    expect(replace).toHaveBeenCalledWith('/preview/1#panel?view=1')
  })

  it('rejects a composite response without a user', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ result: {} }) }))
    expect(await validateSession('sample', settings)).toBe(false)
  })

  it('rejects external, protocol-relative, and backslash return paths', () => {
    expect(safeInternalReturn('/preview/1?view=a#panel')).toBe('/preview/1?view=a#panel')
    expect(safeInternalReturn('https://attacker.test/')).toBe('/preview/0')
    expect(safeInternalReturn('//attacker.test/')).toBe('/preview/0')
    expect(safeInternalReturn('/\\\\attacker.test')).toBe('/preview/0')
  })
})
