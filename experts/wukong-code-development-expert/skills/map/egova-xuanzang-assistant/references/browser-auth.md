# Browser Session Authentication

Use the user's existing Xuanzang login for every API-backed project creation, project configuration/check, and scene check. Manual retrieval is the default. Do not inspect, attach to, close, or restart the user's browser before showing the manual steps and receiving an explicit request for the backup option.

## Default Manual Flow

When no usable token is retained for the active conversation, show this text before any API call and wait for the user to send the credential:

**获取登录凭证的步骤（Chrome 或 Edge）**

1. 在已登录玄藏的页面按 `F12`（或 `Ctrl+Shift+I`）打开开发者工具。
2. 打开 `Network（网络）` 面板，切到 `Fetch/XHR`，然后刷新玄藏页面。
3. 在过滤框输入 `xuanzang-api`；若无结果再输入 `/unity/`。
4. 选一条状态 `200`、地址包含 `/xuanzang-api/` 的请求，不要选 `OPTIONS` 预检。
5. 打开 `Headers（标头）` → `Request Headers（请求标头）`，找到 `x-authorization`。
6. 只把 `x-authorization` 的值发给我（`bearer ...` 整串或去掉 `bearer ` 的纯 token 都可以）。不要发 Cookie、完整请求头截图或 `Copy as cURL` 内容。

Then add this backup offer:

> 备选方案：我可以用调试模式启动 Chrome 并复用你现有的 Cookie（**会关闭当前所有 Chrome 窗口**），再自动抓取该请求头。需要的话告诉我一声，我先等你保存好手头页面。

Treat a supplied value as sensitive input: trim whitespace, remove one case-insensitive `bearer ` prefix, reject an empty result, do not echo it, and retain it only in volatile memory. Stream `{"token":"RAW_TOKEN"}` directly to each helper process through stdin with `--auth-stdin`. If the user cannot see `x-authorization`, ask them to confirm that they selected a successful `Fetch/XHR` request after login and refresh. Do not direct them to IndexedDB because its value may be encrypted.

## Opt-In Debugging Backup

Use this flow only after the user explicitly asks for the backup. Before taking action, repeat that it **will close all current Chrome windows**, ask the user to save open pages or in-progress work, and wait for explicit confirmation that they are ready. A prior request for help is not permission to close Chrome.

After confirmation, and only when the runtime can launch Chrome in debugging mode and observe request headers:

1. Close all current Chrome windows without terminating other browsers or unrelated applications.
2. Start Chrome in debugging mode using the user's existing profile so the existing cookies are reused. Do not copy, scrape, or export the browser profile or Cookie database.
3. Open or reuse the Xuanzang deployment associated with the user-supplied `玄藏服务地址`; ask the user to log in if the reused session is not authenticated.
4. Observe network requests and select a non-`OPTIONS`, status-`200` request whose URL contains `/xuanzang-api/`.
5. Read `x-authorization` case-insensitively, require a nonempty bearer credential, remove one `bearer ` prefix, and retain the raw token only in volatile memory.
6. If the tooling cannot perform the launch or observe headers, stop and return to the manual steps. Do not claim success or invent a token.

If an API call returns `401` or `403`, treat the credential as expired and discard it. Ask the user to log in again, show the default manual steps, and keep debugging-mode acquisition as an opt-in backup. Retry the failed operation once after obtaining a fresh token. A mutation may be retried only when the first response proves no write occurred; otherwise inspect read-back state before deciding whether another write is safe.

## Secret Handling

- Never print, quote, summarize, log, persist, export, or place the manually supplied or backup-observed token in a command argument or environment variable.
- Never echo the full `x-authorization` header or token in assistant messages, reports, screenshots, tool output, or error messages after it has been observed or supplied.
- Reuse the in-memory token for the active conversation only. When context is lost, show the manual steps again; use debugging-mode acquisition only if the user explicitly chooses it.
- Fixed API headers remain `x-authorization: bearer {token}` and `app-id: gis`.
- Browser-session authentication authorizes API access; it does not replace the explicit confirmation required immediately before each mutation.
