# 悟空 MCP 两个接口工具实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有 FastMCP HTTP 服务中增加查询页面分组、上传本机页面 ZIP 两个工具，按调用请求转发用户的 Bearer Token。

**Architecture:** `server.py` 只负责注册工具、HTTP 入口及按请求获取凭据；`wukong.py` 封装悟空 API、路径校验和安全错误映射。使用本地模拟的悟空 HTTP 服务进行协议级测试，不访问真实悟空环境。

**Tech Stack:** Python 3.11+、FastMCP 3.4.x、httpx 0.28.x、标准库 unittest/http.server/zipfile。

**Spec:** `docs/superpowers/specs/2026-11-14-wukong-mcp-tools-design.md`

## Global Constraints

- 现有 MCP 地址 `/mcp`，默认监听 `127.0.0.1:8800`；`MCP_HOST`、`MCP_PORT` 继续可用。
- `WUKONG_BASE_URL` 默认 `http://10.250.1.250:8042/wukong-backend/`；不从工具参数接收服务地址。
- Token 从当前 MCP HTTP 请求 `Authorization: Bearer` 头读取；不缓存、不日志记录、不暴露为工具参数。
- 上传路径为 MCP 服务机器可访问的绝对 ZIP 路径，不设固定允许目录；进程仅以最小权限运行，harness 在调用上传前展示包路径与分组并取得明确同意。
- 不自动重试上传；上传超时或断线返回结果未知提示；不调用真实悟空服务或上传真实页面包。
- 遵循用户全局偏好：文档和说明使用简体中文，不自行提交 git commit。

## 文件职责

- 修改 `mcp/server.py`：FastMCP 工具装饰器、`get_http_request` 读取当前 Authorization、沿用现有启动入口。
- 新建 `mcp/wukong.py`：上游 HTTP 请求、JSON 响应校验、文件校验与错误映射；无 MCP 框架依赖，方便独立测试。
- 新建 `mcp/test_wukong.py`：使用本地 HTTP 假服务测试上游请求及错误分支。
- 修改 `mcp/test_server.py`：将现有“空工具列表”断言升级为两个工具、验证通过真实 MCP HTTP 连接按请求隔离 Authorization。
- 修改 `mcp/requirements.txt`：显式列出直接使用的 `httpx>=0.28,<1`。
- 修改 `mcp/README.md`：配置、工具契约、确认职责、无目录限制的风险边界与启动测试说明。

---

### Task 1: 注册工具并安全读取当前请求凭据

**Files:** Modify `mcp/server.py`, `mcp/test_server.py`.

**Interfaces:**
- Produces: `list_page_groups() -> list[dict[str, str]]`，`upload_page(file_path: str, group_id: str) -> object`；两者为注册工具，函数内部调用 `wukong.list_page_groups(token)` / `wukong.upload_page(file_path, group_id, token)`。
- Produces: `bearer_token() -> str`：从 `get_http_request().headers` 取 Token；缺失、空值、非 Bearer、额外空格/换行均抛出不含凭据的 `ValueError`。
- Consumes: Task 2/3 在 `wukong.py` 中实现的同名函数；Task 1 的工具注册可先以抛出 `NotImplementedError` 的本地占位转发函数完成 TDD，Task 2/3 随后替换；若选择先做 Task 2/3，则注册工作放在 Task 3 收尾，保持每个阶段可运行。

- [ ] **Step 1: 测试先写，断言真实 MCP 连接列出 `list_page_groups` 和 `upload_page`；使用本地 HTTP 客户端向 `/mcp` 发出无 Token 的工具调用，断言返回错误且未触达任何外部服务。** 修改现有 `test_server_starts_on_configured_port_and_accepts_mcp_connection` 中 `assertEqual(await client.list_tools(), [])` 为：

```python
names = {tool.name for tool in await client.list_tools()}
self.assertEqual(names, {"list_page_groups", "upload_page"})
```

在同一连接中用 `await client.call_tool("list_page_groups", {})` 捕获 `fastmcp.exceptions.ToolError`，断言提示缺少 Bearer 而非泄漏请求头。先执行测试，此时注册缺失应失败。

- [ ] **Step 2: 跑红灯。** 命令：`mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p 'test_server.py' -v`；预期工具名断言失败（当前工具列表为空）。

- [ ] **Step 3: 注册两个工具并加入最小凭据提取逻辑。** 在 `server.py` 中增加：

```python
from fastmcp.server.dependencies import get_http_request


def bearer_token() -> str:
    value = get_http_request().headers.get("authorization", "")
    scheme, sep, token = value.partition(" ")
    if scheme.lower() != "bearer" or not sep or not token or token.strip() != token or any(c.isspace() for c in token):
        raise ValueError("缺少有效的 Bearer Token")
    return token


@mcp.tool()
async def list_page_groups() -> list[dict[str, str]]:
    """查询当前用户可见且未禁用的悟空页面分组。"""
    token = bearer_token()
    return await wukong.list_page_groups(token)


@mcp.tool()
async def upload_page(file_path: str, group_id: str) -> object:
    """上传指定绝对路径的页面 ZIP 至已获用户确认的页面分组。"""
    token = bearer_token()
    return await wukong.upload_page(file_path, group_id, token)
```

测试前可在 `wukong.py` 新建两个仅抛 `NotImplementedError` 的 async 函数以保持 import 可用；后续任务须由失败测试驱动替换，占位不作为完成品提交。

- [ ] **Step 4: 跑绿灯。** 再执行 Step 2 的命令；若报错源于客户端无 Token 在 initialize 阶段被框架拒绝，则将工具调用测试改为带错误的 Bearer 调用，并在单元测试直接验证 `bearer_token` 的缺失/格式分支。最终应通过启动、工具发现和本地缺 Token 测试。

### Task 2: 查询页面分组与上游失败映射

**Files:** Modify `mcp/wukong.py`; create `mcp/test_wukong.py`; modify `mcp/requirements.txt`.

**Interfaces:** `async def list_page_groups(token: str) -> list[dict[str, str]]`；内部使用 `httpx.AsyncClient(timeout=15, follow_redirects=False)` 对配置基址 `POST unity/page-group/list`，JSON `{"type": 1}`。基址须用字符串去尾 `/` 加 `/unity/...`，保留 `/wukong-backend` 路径；不要使用 `urljoin` 的根路径语义。

- [ ] **Step 1: 先写本地假 HTTP 服务的失败测试。** `test_wukong.py` 用 `ThreadingHTTPServer(("127.0.0.1", 0), Handler)` 在独立线程记录请求的 `path`、JSON body、Authorization，并通过 `patch.dict(os.environ, {"WUKONG_BASE_URL": f"http://127.0.0.1:{port}/wukong-backend/"})` 调用 `asyncio.run(wukong.list_page_groups("user-a"))`。测试应断言路径 `/wukong-backend/unity/page-group/list`，请求体 `{"type": 1}`，认证头 `Bearer user-a`；模拟含 `id`、`name`、`disabled` 的启用与禁用分组，只返回启用项的 id/name。用第二个 Token 调用确保不沿用上次 Token。

- [ ] **Step 2: 跑红灯。** 命令：`mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p 'test_wukong.py' -v`；预期 `NotImplementedError` / 缺函数。

- [ ] **Step 3: 实现最小查询。** 例如：

```python
BASE_URL = "http://10.250.1.250:8042/wukong-backend/"

def endpoint(path: str) -> str:
    return os.getenv("WUKONG_BASE_URL", BASE_URL).rstrip("/") + "/" + path.lstrip("/")

async def list_page_groups(token: str) -> list[dict[str, str]]:
    async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
        response = await client.post(
            endpoint("unity/page-group/list"),
            json={"type": 1},
            headers={"Authorization": f"Bearer {token}"},
        )
    check_response(response)  # 返回码只分类，不回显响应体/请求头
    data = parse_json(response)
    if not isinstance(data, list) or any(
        not isinstance(item, dict) or not isinstance(item.get("id"), str)
        or not isinstance(item.get("name"), str) or type(item.get("disabled")) is not bool
        for item in data
    ):
        raise ValueError("悟空分组响应格式无效")
    return [{"id": item["id"], "name": item["name"]} for item in data if item["disabled"] is False]
```

`check_response` 对 401/403 抛不同安全错误；其他非 2xx 只给状态码；`parse_json` 捕获 JSON 解码异常并报响应格式无效。上游 `httpx.RequestError` 统一映射不含 Token 的网络错误；禁止自动重试。

- [ ] **Step 4: 测试失败边界并跑绿灯。** 在假服务分别返回 401、403、500、对象非数组、缺失字段、非法 JSON；断言报错类别区分且不能包含测试 Token；使用连接不到的本地端口模拟网络失败。再次执行 Step 2 命令及 Task 1 测试；`requirements.txt` 增加 `httpx>=0.28,<1`。

### Task 3: 上传 ZIP 文件并避免重复导入

**Files:** Modify `mcp/wukong.py`, `mcp/test_wukong.py`, `mcp/test_server.py`.

**Interfaces:** `async def upload_page(file_path: str, group_id: str, token: str) -> object`；严格按单次 POST 使用 `httpx.AsyncClient(timeout=httpx.Timeout(connect=5, read=60, write=60, pool=5), follow_redirects=False)`，不在循环中重试。

- [ ] **Step 1: 写上传测试。** 用 `tempfile.TemporaryDirectory`、`zipfile.ZipFile` 生成最小 ZIP，假服务读取 multipart 请求体并确认有 `file`（字节等于 ZIP 原文）、`groupId`（用户选定值）、`setStaticData`（文本 `false`）、`Authorization`（Bearer 当前用户），请求路径为 `/wukong-backend/unity/page/batch-import`；断言工具返回上游安全的 JSON 内容。不把用户对分组的选择固化为常量。

- [ ] **Step 2: 跑红灯。** 命令：`mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p 'test_wukong.py' -v`；预期占位异常 / 上传调用缺失。

- [ ] **Step 3: 最小实现文件验证与 multipart 提交。** 在 `wukong.py` 用 `Path(file_path).is_absolute()`、`path.suffix.lower() == '.zip'`、`path.is_file()`、`zipfile.ZipFile(path).infolist()` 验证存在且目录结构可读取，不解压；读取文件必须在 `with path.open('rb') as stream:` 内，以 `files={"file": (path.name, stream, "application/zip")}`、`data={"groupId": group_id, "setStaticData": "false"}` 提交。分组为空/全空白拒绝；不要设任意固定读取根目录。调用 `check_response`、`parse_json`；上游响应中如出现 `access_token`、`refresh_token` 等凭据字段，拒绝原样返回并报告响应不安全，而不是将其转发给 harness。`OSError` / `BadZipFile` 映射为本地文件错误，不回显敏感内容。

- [ ] **Step 4: 添加失败测试并跑绿灯。** 用假服务计数确保缺路径、相对路径、坏 ZIP、空分组、无 Token 均不会发送上传请求；模拟 401/403/500 与非法 JSON，断言错误安全；模拟服务端断开/超时，断言提示“上传结果未知，请先在悟空核查，勿直接重试”且 HTTP 请求次数为 1。再次执行 Step 2 命令及 `mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p 'test_server.py' -v`。

### Task 4: 完整 HTTP 端到端与接入说明

**Files:** Modify `mcp/test_server.py`, `mcp/README.md`.

**Interfaces:** 使用 `StreamableHttpTransport(url, headers={"Authorization": "Bearer test-user"})` + `Client(transport)` 完成真实 MCP HTTP `call_tool`；悟空请求指向本地假服务，不接触真实平台。

- [ ] **Step 1: 写 MCP 端到端测试并跑红灯。** 以本地假悟空服务启动 MCP 子进程（`WUKONG_BASE_URL` 指向假服务），两个不同 `StreamableHttpTransport` 请求分别携带 `Bearer user-a`、`Bearer user-b` 调用分组查询；假服务记录两次不同 Authorization，测试断言两次工具结果只含 id/name。再以测试 ZIP 和所选分组 ID 调用上传，验证导入只在明确调用后发生。此测试可在 Task 2/3 完成后先行运行以核对是否仍有未实现的请求隔离/响应格式；若已绿，单独写无 Token 端到端失败断言并先验证红灯后修正缺口。

- [ ] **Step 2: 更新 README。** 写明两个工具参数和调用顺序、必须由 harness 在上传前展示 ZIP 绝对路径与目标分组名称并取得确认、MCP 不自行验证确认记录；`WUKONG_BASE_URL`、`MCP_HOST`、`MCP_PORT` 的配置；每个连接请求携带用户 Bearer；默认只监听本机，网络部署需网关鉴权/TLS；无路径限制需最小权限；超时导入结果未知不自动重试；示例 Token 仅用占位符。

- [ ] **Step 3: 全量验证。** 命令：`mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p 'test_*.py' -v`，预期全部通过；命令：`git diff --check -- mcp docs/superpowers`，预期无空白错误；命令：`git status --short -- mcp docs/superpowers`，确认没有误改用户其他文件。若任何测试未能跑通，明确报告实际失败，不宣称完成。不运行真实上传，不自动提交。
