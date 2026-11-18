"""悟空 MCP 连接器的 HTTP 服务入口。"""

import os

from fastmcp import FastMCP
from fastmcp.server.dependencies import get_http_request

import wukong


mcp = FastMCP("悟空连接器")


def bearer_token() -> str:
    """从当前 MCP HTTP 请求提取悟空访问凭据。"""
    value = get_http_request().headers.get("authorization", "")
    scheme, sep, token = value.partition(" ")
    if (
        scheme.lower() != "bearer"
        or not sep
        or not token
        or token.strip() != token
        or any(char.isspace() for char in token)
    ):
        raise ValueError("缺少有效的 Bearer Token")
    return token


@mcp.tool()
async def list_page_groups() -> list[dict[str, str]]:
    """查询当前用户可见且未禁用的悟空页面分组。"""
    return await wukong.list_page_groups(bearer_token())


@mcp.tool()
async def upload_page(file_path: str, group_id: str) -> object:
    """上传指定绝对路径的页面 ZIP 至已获用户确认的页面分组。"""
    return await wukong.upload_page(file_path, group_id, bearer_token())


@mcp.tool()
async def list_component_style_templates(
    page_size: int = 20000, page_index: int = 1,
) -> dict[str, object]:
    """按页查询悟空组件样式模板的名称、组件包及样式配置 ID。"""
    return await wukong.list_component_style_templates(bearer_token(), page_size, page_index)


@mcp.tool()
async def download_component_js(
    template_id: str, card_id: str, folder_name: str,
) -> dict[str, object]:
    """下载组件 UMD JavaScript、样式、卡片数据及 JS 引用的静态图片。"""
    return await wukong.download_component_js(bearer_token(), template_id, card_id, folder_name)


if __name__ == "__main__":
    mcp.run(
        transport="http",
        host=os.getenv("MCP_HOST", "127.0.0.1"),
        port=int(os.getenv("MCP_PORT", "8800")),
    )
