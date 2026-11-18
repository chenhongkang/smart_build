"""悟空后端接口适配层。"""

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
from urllib.parse import quote, unquote
import zipfile

import httpx


BASE_URL = "http://wk.egova.com.cn:8042/wukong-backend/"
MAX_COMPONENT_JS_BYTES = 32 * 1024 * 1024
MAX_COMPONENT_IMAGES = 256
MAX_COMPONENT_IMAGE_BYTES = 64 * 1024 * 1024  # 单次组件下载的图片总量。
IMAGE_REFERENCE = re.compile(r"""(?P<quote>['"`])(?:\./)?static/img/(?P<path>[^'"`\r\n]+)(?P=quote)""")
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico", ".bmp", ".avif", ".apng", ".tif", ".tiff"}
COMPONENT_REQUEST = {
    "beGroup": False,
    "beTemplate": True,
    "pageId": "e2265940-076a-4159-a7ea-036229f2a9ea",
}


def endpoint(path: str) -> str:
    """保留后端基址内的 /wukong-backend 路径。"""
    return os.getenv("WUKONG_BASE_URL", BASE_URL).rstrip("/") + "/" + path.lstrip("/")


def check_response(response: httpx.Response) -> None:
    if not 200 <= response.status_code < 300:
        raise ValueError(f"悟空接口返回 HTTP {response.status_code}")


def parse_json(response: httpx.Response) -> object:
    try:
        return response.json()
    except ValueError as exc:
        raise ValueError("悟空接口响应格式无效") from None


def backend_message(data: dict) -> str:
    """提取后端响应里的错误描述，便于定位业务失败原因。"""
    for key in ("message", "errorMessage", "error", "msg"):
        value = data.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return "（响应未含 message 字段，其余键：" + ",".join(k for k in data.keys() if k != "result") + "）"


async def list_page_groups(token: str) -> list[dict[str, str]]:
    """获取当前用户的有效页面分组。"""
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
            response = await client.post(
                endpoint("unity/page-group/list"),
                json={"type": 1},
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.RequestError:
        raise ValueError("悟空分组查询网络不可用") from None
    check_response(response)
    data = parse_json(response)
    if not isinstance(data, dict) or type(data.get("hasError")) is not bool:
        raise ValueError("悟空分组响应格式无效")
    if data["hasError"]:
        raise ValueError(f"悟空分组接口返回业务错误: {backend_message(data)}")
    result = data.get("result")
    if not isinstance(result, list) or any(
        not isinstance(item, dict)
        or not isinstance(item.get("id"), str)
        or not isinstance(item.get("name"), str)
        or type(item.get("disabled")) is not bool
        for item in result
    ):
        raise ValueError("悟空分组响应格式无效")
    groups = [{"id": item["id"], "name": item["name"]} for item in result if item["disabled"] is False]
    reject_credentials(groups, token)
    return groups


async def list_component_style_templates(
    token: str, page_size: int = 20000, page_index: int = 1,
) -> dict[str, object]:
    """按传入页码查询组件样式模板，并只返回选择所需字段。"""
    if type(page_size) is not int or not 1 <= page_size <= 20000:
        raise ValueError("分页大小必须为 1 到 20000 的整数")
    if type(page_index) is not int or page_index < 1:
        raise ValueError("页码必须为正整数")
    body = {
        "condition": {"keyword": "", "mainModelType": "", "subModelType": "",
                      "templateStyle": "", "noParentId": True},
        "paging": {"pageSize": page_size, "pageIndex": page_index},
    }
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
            response = await client.post(
                endpoint("unity/card-template/page"),
                json=body,
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.RequestError:
        raise ValueError("悟空组件样式模板查询网络不可用") from None
    check_response(response)
    data = parse_json(response)
    if not isinstance(data, dict) or type(data.get("hasError")) is not bool:
        raise ValueError("悟空组件样式模板响应格式无效")
    if data["hasError"]:
        raise ValueError(f"悟空组件样式模板接口返回业务错误: {backend_message(data)}")
    items, total_count = data.get("result"), data.get("totalCount")
    if (not isinstance(items, list) or type(total_count) is not int or total_count < 0
            or any(not isinstance(item, dict)
                   or not {"name", "cardId", "id", "beGroup"} <= item.keys()
                   or not isinstance(item["name"], str)
                   or any(item[key] is not None and not isinstance(item[key], str)
                          for key in ("cardId", "id"))
                   or item["beGroup"] is not None and type(item["beGroup"]) is not bool
                   for item in items)):
        raise ValueError("悟空组件样式模板响应格式无效")
    templates = [
        {key: item[key] for key in ("name", "cardId", "id", "beGroup")}
        for item in items
    ]
    reject_credentials(templates, token)
    return {"templates": templates, "totalCount": total_count,
            "pageSize": page_size, "pageIndex": page_index}


def validate_folder_name(name: str) -> None:
    """限定为当前操作系统上安全的单级目录名。"""
    if (not isinstance(name, str) or not name.strip() or name != name.strip()
            or len(name) > 120 or name in (".", "..") or name.endswith((".", " "))
            or any(char in name for char in '/\\:*?"<>|')
            or any(ord(char) < 32 for char in name)
            or name.split(".")[0].upper() in {"CON", "PRN", "AUX", "NUL",
                                            *(f"COM{i}" for i in range(1, 10)),
                                            *(f"LPT{i}" for i in range(1, 10))}):
        raise ValueError("文件夹名称必须是安全的单级目录名")


def component_image_paths(script_path: Path) -> list[str]:
    """从构建产物中提取带引号的静态图片相对路径，不执行脚本。"""
    paths: dict[str, None] = {}
    for match in IMAGE_REFERENCE.finditer(script_path.read_text(encoding="utf-8-sig")):
        raw = re.split(r"[?#]", match["path"], maxsplit=1)[0]
        if match["quote"] == "`" and "${" in raw:
            continue
        parts = [unquote(part, errors="strict") for part in raw.split("/")]
        if Path(parts[-1]).suffix.lower() not in IMAGE_SUFFIXES:
            continue
        for part in parts:
            validate_folder_name(part)
            if "%" in part:
                raise ValueError("悟空组件图片路径包含不支持的百分号编码")
        paths["/".join(parts)] = None
        if len(paths) > MAX_COMPONENT_IMAGES:
            raise ValueError("悟空组件图片数量超出限制")
    return list(paths)


async def download_component_images(
    client: httpx.AsyncClient, package_url: str, folder: Path, script_path: Path, token: str,
) -> None:
    total_size = 0
    for relative in component_image_paths(script_path):
        url = endpoint(f"{package_url}/static/img/{quote(relative, safe='/')}")
        target = folder / "static" / "img" / relative
        async with client.stream("GET", url, headers={"Authorization": f"Bearer {token}"}) as response:
            check_response(response)
            mime = response.headers.get("content-type", "").split(";", 1)[0].strip().lower()
            if not (mime.startswith("image/") or mime == "application/octet-stream"):
                raise ValueError("悟空组件图片下载返回非图片内容")
            target.parent.mkdir(parents=True, exist_ok=True)
            size = 0
            with target.open("xb") as stream:
                async for chunk in response.aiter_bytes():
                    size += len(chunk)
                    total_size += len(chunk)
                    if total_size > MAX_COMPONENT_IMAGE_BYTES:
                        raise ValueError("悟空组件图片超出下载总量限制")
                    stream.write(chunk)
            if not size:
                raise ValueError("悟空组件图片内容为空")


async def download_component_js(
    token: str, template_id: str, card_id: str, folder_name: str,
) -> dict[str, object]:
    """下载组件 JS、样式、卡片数据和 JS 引用的图片，保存至全新目录。"""
    if not token or token.strip() != token or any(char.isspace() for char in token):
        raise ValueError("缺少有效的 Bearer Token")
    if any(not isinstance(value, str) or not value.strip() for value in (template_id, card_id)):
        raise ValueError("组件模板 ID 和卡片 ID 均不能为空")
    validate_folder_name(folder_name)
    body = {**COMPONENT_REQUEST, "templateId": template_id, "cardId": card_id}
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
            response = await client.post(
                endpoint("unity/page-card"),
                json=body,
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.RequestError:
        raise ValueError("悟空组件查询网络不可用") from None
    check_response(response)
    data = parse_json(response)
    if not isinstance(data, dict) or type(data.get("hasError")) is not bool:
        raise ValueError("悟空组件响应格式无效")
    if data["hasError"]:
        raise ValueError(f"悟空组件接口返回业务错误: {backend_message(data)}")
    result = data.get("result")
    base = result.get("base") if isinstance(result, dict) else None
    if not isinstance(base, dict):
        raise ValueError("悟空组件响应格式无效")
    code, version, package_url = (base.get(key) for key in ("code", "version", "packageUrl"))
    if (not isinstance(code, str) or not re.fullmatch(r"[A-Z][A-Za-z0-9]*", code)
            or not isinstance(version, str) or not re.fullmatch(r"v\d+\.\d+\.\d+", version)
            or package_url != f"/files/card/{code}/{version}"):
        raise ValueError("悟空组件下载路径无效")
    style = result.get("style")
    if not isinstance(style, dict):
        raise ValueError("悟空组件样式配置格式无效")
    card = result.get("data")
    if not isinstance(card, dict) or "cardData" not in card:
        raise ValueError("悟空组件响应缺少 result.data.cardData")
    card_data = card["cardData"]
    reject_credentials({"code": code, "version": version, "packageUrl": package_url,
                        "style": style, "cardData": card_data}, token)
    parent = Path(os.getenv("WUKONG_COMPONENT_DOWNLOAD_DIR", "mcp/downloads")).resolve()
    folder = parent / folder_name
    path = folder / f"{code}.umd.min.js"
    style_path = folder / "style.json"
    data_path = folder / "data.json"
    url = endpoint(f"{package_url.lstrip('/')}/{code}.umd.min.js")
    created = False
    try:
        parent.mkdir(parents=True, exist_ok=True)
        folder.mkdir()
        created = True
        async with httpx.AsyncClient(timeout=httpx.Timeout(5, read=60), follow_redirects=False) as client:
            async with client.stream("GET", url, headers={"Authorization": f"Bearer {token}"}) as response:
                check_response(response)
                if response.headers.get("content-type", "").lower().startswith(("text/html", "application/json")):
                    raise ValueError("悟空组件下载返回非 JS 内容，未保存")
                digest = hashlib.sha256()
                size = 0
                prefix = b""
                with path.open("xb") as stream:
                    async for chunk in response.aiter_bytes():
                        size += len(chunk)
                        if size > MAX_COMPONENT_JS_BYTES:
                            raise ValueError("悟空组件 JS 超出下载大小限制")
                        prefix = (prefix + chunk)[:256]
                        stream.write(chunk)
                        digest.update(chunk)
                    if size == 0:
                        raise ValueError("悟空组件 JS 内容为空")
                    if prefix.lstrip().lower().startswith((b"<!doctype html", b"<html", b"{\"haserror\"")):
                        raise ValueError("悟空组件下载返回非 JS 内容，未保存")
            await download_component_images(client, package_url, folder, path, token)
        for json_path, content in ((style_path, style), (data_path, card_data)):
            with json_path.open("x", encoding="utf-8") as stream:
                json.dump(content, stream, ensure_ascii=False, indent=2)
                stream.write("\n")
    except BaseException as exc:
        if created:
            shutil.rmtree(folder)
        if isinstance(exc, httpx.RequestError):
            raise ValueError("悟空组件文件下载网络不可用") from None
        if isinstance(exc, OSError) and not isinstance(exc, FileExistsError):
            raise ValueError("悟空组件文件无法保存") from None
        if isinstance(exc, FileExistsError):
            raise FileExistsError("目标文件夹已存在，拒绝覆盖") from None
        raise
    return {"folder_path": str(folder), "file_path": str(path), "style_path": str(style_path),
            "data_path": str(data_path), "size": size, "sha256": digest.hexdigest(),
            "code": code, "version": version}


def reject_credentials(data: object, token: str) -> None:
    """防止悟空响应中的凭据或当前 Token 被工具结果带回 harness。"""
    if isinstance(data, dict):
        if any(key.lower() in {"access_token", "refresh_token", "authorization", "cookie"} for key in data):
            raise ValueError("悟空接口响应包含敏感凭据，已阻止返回")
        for value in data.values():
            reject_credentials(value, token)
    elif isinstance(data, list):
        for value in data:
            reject_credentials(value, token)
    elif isinstance(data, str) and token and token in data:
        raise ValueError("悟空接口响应包含敏感凭据，已阻止返回")


async def upload_page(file_path: str, group_id: str, token: str) -> object:
    """单次上传经过本地格式检查的页面 ZIP。"""
    path = Path(file_path)
    if not group_id.strip() or not path.is_absolute() or path.suffix.lower() != ".zip" or not path.is_file():
        raise ValueError("分组 ID 或页面 ZIP 路径无效")
    try:
        with zipfile.ZipFile(path) as archive:
            archive.infolist()
        with path.open("rb") as stream:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(connect=5, read=60, write=60, pool=5),
                follow_redirects=False,
            ) as client:
                try:
                    response = await client.post(
                        endpoint("unity/page/batch-import"),
                        headers={"Authorization": f"Bearer {token}"},
                        files={"file": (path.name, stream, "application/zip")},
                        data={"groupId": group_id, "setStaticData": "false"},
                    )
                except httpx.RequestError:
                    raise ValueError("页面上传结果未知，请先在悟空核查，勿直接重试") from None
    except (OSError, zipfile.BadZipFile):
        raise ValueError("页面 ZIP 无法读取或格式损坏") from None
    check_response(response)
    data = parse_json(response)
    reject_credentials(data, token)
    return data
