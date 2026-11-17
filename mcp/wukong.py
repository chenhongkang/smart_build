"""悟空后端接口适配层。"""

import hashlib
import os
from pathlib import Path
import re
import zipfile

import httpx


BASE_URL = "http://wk.egova.com.cn:8042/wukong-backend/"
MAX_COMPONENT_JS_BYTES = 32 * 1024 * 1024
COMPONENT_REQUEST = {
    "beGroup": False,
    "beTemplate": True,
    "templateId": "715f72d9-de2c-4ea9-9dd7-4b0eca6f825d",
    "pageId": "e2265940-076a-4159-a7ea-036229f2a9ea",
    "cardId": "1b703d8e-da7a-436f-bbd1-22565ad3692b",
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
        raise ValueError("悟空分组接口返回业务错误")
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
        raise ValueError("悟空组件样式模板接口返回业务错误")
    items, total_count = data.get("result"), data.get("totalCount")
    if (not isinstance(items, list) or type(total_count) is not int or total_count < 0
            or any(not isinstance(item, dict)
                   or not {"name", "cardId", "styleConfigId", "beGroup"} <= item.keys()
                   or not isinstance(item["name"], str)
                   or any(item[key] is not None and not isinstance(item[key], str)
                          for key in ("cardId", "styleConfigId"))
                   or item["beGroup"] is not None and type(item["beGroup"]) is not bool
                   for item in items)):
        raise ValueError("悟空组件样式模板响应格式无效")
    templates = [
        {key: item[key] for key in ("name", "cardId", "styleConfigId", "beGroup")}
        for item in items
    ]
    reject_credentials(templates, token)
    return {"templates": templates, "totalCount": total_count,
            "pageSize": page_size, "pageIndex": page_index}


async def download_component_js(token: str) -> dict[str, object]:
    """按固定页面组件参数下载编译后的 JS，不创建组件 ZIP。"""
    if not token or token.strip() != token or any(char.isspace() for char in token):
        raise ValueError("缺少有效的 Bearer Token")
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=False) as client:
            response = await client.post(
                endpoint("unity/page-card"),
                json=COMPONENT_REQUEST,
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.RequestError:
        raise ValueError("悟空组件查询网络不可用") from None
    check_response(response)
    data = parse_json(response)
    if not isinstance(data, dict) or type(data.get("hasError")) is not bool:
        raise ValueError("悟空组件响应格式无效")
    if data["hasError"]:
        raise ValueError("悟空组件接口返回业务错误")
    result = data.get("result")
    base = result.get("base") if isinstance(result, dict) else None
    if not isinstance(base, dict):
        raise ValueError("悟空组件响应格式无效")
    code, version, package_url = (base.get(key) for key in ("code", "version", "packageUrl"))
    if (not isinstance(code, str) or not re.fullmatch(r"[A-Z][A-Za-z0-9]*", code)
            or not isinstance(version, str) or not re.fullmatch(r"v\d+\.\d+\.\d+", version)
            or package_url != f"/files/card/{code}/{version}"):
        raise ValueError("悟空组件下载路径无效")
    reject_credentials({"code": code, "version": version, "packageUrl": package_url}, token)
    folder = Path(os.getenv("WUKONG_COMPONENT_DOWNLOAD_DIR", "mcp/downloads")).resolve()
    path = folder / f"{code}-{version}.umd.min.js"
    if path.exists():
        raise FileExistsError("组件 JS 文件已存在，拒绝覆盖")
    url = endpoint(f"{package_url.lstrip('/')}/{code}.umd.min.js")
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5, read=60), follow_redirects=False) as client:
            async with client.stream("GET", url, headers={"Authorization": f"Bearer {token}"}) as response:
                check_response(response)
                if response.headers.get("content-type", "").lower().startswith(("text/html", "application/json")):
                    raise ValueError("悟空组件下载返回非 JS 内容，未保存")
                digest = hashlib.sha256()
                size = 0
                prefix = b""
                folder.mkdir(parents=True, exist_ok=True)
                created = False
                try:
                    with path.open("xb") as stream:
                        created = True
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
                except BaseException:
                    if created:
                        path.unlink(missing_ok=True)
                    raise
    except httpx.RequestError:
        raise ValueError("悟空组件 JS 下载网络不可用") from None
    except OSError:
        raise ValueError("悟空组件 JS 无法保存") from None
    return {"file_path": str(path), "size": size, "sha256": digest.hexdigest(),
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
