# 悟空 MCP 服务

本目录通过 FastMCP 的 Streamable HTTP 提供四个工具：查询页面分组、上传页面 ZIP、下载固定组件的编译后 JS、分页查询组件样式模板。**测试只连接本地假服务，不会调用真实悟空或上传真实页面。**

## 安装与启动

需要 Python 3.11+。在项目根目录执行：

```bash
python -m venv mcp/.venv
mcp/.venv/Scripts/python.exe -m pip install -r mcp/requirements.txt
mcp/.venv/Scripts/python.exe mcp/server.py
```

第一条命令创建隔离环境；第二条安装依赖；第三条启动服务。Linux/macOS 请用 `mcp/.venv/bin/python` 代替示例中的 Windows 路径。

如果已经完成依赖安装，在项目根目录直接启动即可：

```bash
mcp/.venv/Scripts/python.exe mcp/server.py
```

此命令使用 MCP 专属虚拟环境中的 Python 运行服务；保持终端打开即可持续提供 MCP 接口，按 Ctrl+C 停止。

默认监听 `127.0.0.1:8800`，MCP 地址为 `http://127.0.0.1:8800/mcp`。可通过 `MCP_HOST`、`MCP_PORT` 修改监听地址和端口；`WUKONG_BASE_URL` 指定悟空后端基址。这些地址由服务端配置，工具调用方不能指定上游地址。

### Linux 启动脚本

将 [start.sh](start.sh) 与服务源码、依赖清单放在同一个目录。进入该服务目录后，首次部署执行：

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
bash start.sh
```

第一条在 Linux 上创建虚拟环境，第二条安装依赖，第三条以前台方式启动 MCP 服务。依赖已安装时只需执行第三条；在仓库根目录也可运行 `bash mcp/start.sh`。脚本默认监听 `127.0.0.1:8800`，组件文件默认保存在脚本同级的 `downloads/`，可通过 `WUKONG_COMPONENT_DOWNLOAD_DIR` 覆盖。脚本不会安装依赖，也不存储 Token。

## 工具及使用顺序

1. `list_page_groups()`：请求悟空 `POST /unity/page-group/list`，JSON `{"type":1}`，返回当前用户可见且未禁用的分组 `id`、`name`。
2. harness 向用户展示**待上传 ZIP 的绝对路径、所选分组名称和 ID**，取得该次导入的明确确认。
3. `upload_page(file_path, group_id)`：从 MCP 进程可读取的绝对路径加载 ZIP，向悟空 `POST /unity/page/batch-import` 发送 `multipart/form-data`；字段为 `file`（ZIP 二进制）、`groupId`（选定分组 ID）、`setStaticData`（固定文本 `false`）。返回悟空成功响应；上传并不自动查询分组或替用户选组。

4. `download_component_js(template_id, card_id, folder_name)`：组件模板 ID、卡片 ID 和文件夹名称均必填；请求体中的 `templateId`、`cardId` 使用对应参数，`beGroup=false`、`beTemplate=true` 和 `pageId=e2265940-076a-4159-a7ea-036229f2a9ea` 保持固定，调用悟空 `POST /unity/page-card`。校验响应 `result.base` 中编码、版本和 `/files/card/<编码>/<版本>`，从同一后端下载 `<编码>.umd.min.js`，并将完整 `result.style` 保存为 `style.json`，将 `result.data.cardData` 保存为 `data.json`（不保存完整接口响应）。缺少 `cardData` 时拒绝下载；显式 `null` 原样保存。文件存入以必填的安全单级 `folder_name` 命名的全新文件夹，无默认名称。读取 JS 中形如 `"static/img/chart-bg.png"` 或 `"./static/img/icons/icon.png"` 的图片路径，从同一组件版本下载并在 JS 同级保留 `static/img/` 及子目录，重复引用只下载一次。不会执行 JS、枚举远端目录或跟随重定向；动态拼接的文件名及外部 URL 不在下载范围内。没有匹配的图片时不创建图片目录；图片下载失败会使本次下载失败。返回 MCP 服务本机的 `folder_path`、`file_path`、`style_path`、`data_path`、`code`、`version`、JS 的 `size` 和 `sha256`。不使用浏览器 debug 地址，不下载 CSS 或 ZIP；目标文件夹已存在则拒绝覆盖，失败时清理本次新建的文件夹。下载根目录由 `WUKONG_COMPONENT_DOWNLOAD_DIR` 配置；默认在启动目录的 `mcp/downloads` 下。
5. `list_component_style_templates(page_size=20000, page_index=1)`：查询悟空 `POST /unity/card-template/page`。`condition` 固定为 `keyword/mainModelType/subModelType/templateStyle` 均为空字符串及 `noParentId=true`；分页参数由调用方提供，`page_size` 限 1–20000，`page_index` 为正整数。仅返回当前页 `templates` 中的 `name`、`cardId`、`styleConfigId`、`beGroup`（保留后端的 `null`）以及 `totalCount`、`pageSize`、`pageIndex`。工具不自动翻页，调用方可依据总数继续查询下一页；单页结果不代表全部模板。

`file_path` 是 **MCP 服务所在机器**可访问的路径；如果 harness 在另一台机器上，须先通过其生成流程将包保存到 MCP 可访问的共享目录。没有固定允许读取的根目录：运行服务的账户应只具备必要的文件读取权限，不得向不可信客户端直接开放上传工具。

## 鉴权与上传确认边界

harness 在连接器配置中按用户安全保存悟空 Token，每次 MCP HTTP 请求带上 `Authorization: Bearer <token>`；服务仅从当前请求读取、转发，不通过工具参数接收 Token，也不记录 Token。缺少 Bearer 时工具拒绝调用悟空。harness 负责在调用上传工具**之前**取得用户对指定页面包和分组的确认；MCP 服务目前信任 harness 的调用，不能自行核验确认记录。悟空接口最终判定实际分组权限。默认只监听本机；如部署到共享网络，需由可信网关/平台完成 TLS、访问控制和调用方隔离，不能把任意传入的 Bearer 请求视为已认证的 harness 请求。

本地只检查 ZIP 容器能否读取，无法替代悟空的页面包/组件兼容性检查。上传发生超时或网络中断时，**结果未知，不自动重试**：先到悟空核查页面是否已创建，再决定是否重新调用。

## 验证

```bash
mcp/.venv/Scripts/python.exe -m unittest discover -s mcp -p "test_*.py" -v
```

该命令运行本地启动、MCP 握手、工具调用及模拟悟空接口测试，不使用真实凭据。
