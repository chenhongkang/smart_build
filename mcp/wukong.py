"""悟空后端接口适配层。"""

import os
from pathlib import Path
import zipfile

import httpx


BASE_URL = "http://10.250.1.250:8042/wukong-backend/"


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
