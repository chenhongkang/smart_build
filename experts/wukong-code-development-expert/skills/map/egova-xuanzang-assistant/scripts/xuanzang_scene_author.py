"""Scene authoring helpers. Call with an authenticated Client and in-memory inputs."""

import copy
import json
from pathlib import Path
from urllib.parse import urlencode

from xuanzang_config import sm2_encrypt_values
from xuanzang_project import XuanzangError, unwrap
from xuanzang_scene import component_data, component_style, flatten_components, resolve_scene


def require_confirmation(confirmed):
    if confirmed is not True:
        raise XuanzangError("Explicit confirmation of the planned writes is required")


def read_detail(client, uid):
    detail = unwrap(client.request("GET", "/unity/gis/scene/getscenedetail?" + urlencode({"uid": uid})))
    if not isinstance(detail, dict) or not isinstance(detail.get("info"), dict):
        raise XuanzangError("Scene detail contract drift")
    return detail


def create_scene(client, name, pack_uid, category_code, kind="1", *, confirmed=False):
    require_confirmation(confirmed)
    if not all(isinstance(value, str) and value.strip() for value in (name, pack_uid, category_code)) or kind not in ("1", "2"):
        raise XuanzangError("Require exact scene name, project UID, scene group code and valid kind")
    def find_matches():
        matches = []
        for page in range(1, 101):
            rows = unwrap(client.request("POST", "/unity/gis/scene/pagescene", {
                "condition": {"packUid": pack_uid, "name": name},
                "paging": {"pageIndex": page, "pageSize": 500},
            }))
            if not isinstance(rows, list):
                raise XuanzangError("Scene page contract drift")
            matches.extend(item for item in rows if item.get("name") == name)
            if len(rows) < 500:
                return matches
        raise XuanzangError("Scene scan exceeded safe limit")
    if find_matches():
        raise XuanzangError("Scene name exists; do not overwrite")
    style = json.loads((Path(__file__).parent.parent / "references/scene-default-style.json").read_text(encoding="utf-8"))
    dimensions = (1920, 1080) if kind == "1" else (360, 700)
    for field in style:
        if field.get("name") in ("name", "width", "height"):
            field["value"] = {"name": name, "width": dimensions[0], "height": dimensions[1]}[field["name"]]
    unwrap(client.request("POST", "/unity/gis/scene/postscene", {
        "name": name, "packUid": pack_uid, "categoryCode": category_code, "kind": kind, "style": style,
    }))
    matches = find_matches()
    if len(matches) != 1 or not matches[0].get("uid"):
        raise XuanzangError("Creation submitted but unverified; inspect before retry")
    detail = read_detail(client, matches[0]["uid"])
    if detail["info"].get("name") != name or detail["info"].get("packUid") != pack_uid:
        raise XuanzangError("Scene readback mismatch")
    return detail


def add_component(client, scene_ref, component_id, level, *, confirmed=False):
    require_confirmation(confirmed)
    if type(component_id) is not int or component_id <= 0 or type(level) is not int or level < 0:
        raise XuanzangError("Require positive live definition ID and nonnegative level")
    scene, detail = resolve_scene(client, str(scene_ref))
    before = {item["id"] for item in flatten_components(detail)}
    unwrap(client.request("POST", "/unity/gis/scene-component/postscenecomponent", {
        "sceneId": detail["info"]["id"], "componentId": component_id, "level": level,
    }))
    added = [item for item in flatten_components(read_detail(client, scene["uid"])) if item.get("id") not in before]
    if len(added) != 1 or added[0].get("componentId", added[0].get("base", {}).get("id")) != component_id:
        raise XuanzangError("Addition unverified or concurrent change; inspect before retry")
    return added[0]


def patch_style(style, changes):
    result = copy.deepcopy(style)
    for path, value in changes.items():
        parts = path.split(".")
        if len(parts) != 2:
            raise XuanzangError("Use canonical group.field paths; merge nested objects first")
        groups = [item for item in result.get("configuration", []) if item.get("name") == parts[0]]
        fields = [item for group in groups for item in group.get("value", []) if item.get("name") == parts[1]]
        if len(fields) != 1:
            raise XuanzangError("Style field missing or ambiguous")
        fields[0]["value"] = copy.deepcopy(value)
    return result


def configure_component(client, scene_ref, instance_id, changes, *, confirmed=False):
    require_confirmation(confirmed)
    if not changes or set(changes) - {"styleValues", "data", "compUsageId", "showEnable", "name"}:
        raise XuanzangError("Empty or unsupported configuration")
    scene, detail = resolve_scene(client, str(scene_ref))
    matches = [item for item in flatten_components(detail) if item.get("id") == instance_id]
    if len(matches) != 1:
        raise XuanzangError("Instance must belong to the exact scene")
    component = matches[0]
    style = patch_style(component_style(component), changes.get("styleValues", {}))
    data = copy.deepcopy(component_data(component))
    if "data" in changes:
        if not isinstance(changes["data"], dict) or not data.get("id") or "id" in changes["data"]:
            raise XuanzangError("Data patch requires the preserved live data configuration ID")
        data.update(changes["data"])
    write = {"id": instance_id}
    for key in ("compUsageId", "showEnable", "name"):
        if key in changes:
            write[key] = changes[key]
    if "showEnable" in write and (type(write["showEnable"]) is not int or write["showEnable"] not in (0, 1)):
        raise XuanzangError("showEnable must be integer 0/1")
    if "compUsageId" in write and (type(write["compUsageId"]) is not int or write["compUsageId"] <= 0):
        raise XuanzangError("Select a positive live usage dictionary ID")
    plaintext = []
    if changes.get("styleValues"):
        plaintext.append(json.dumps(style, ensure_ascii=False))
    if "data" in changes:
        plaintext.append(json.dumps(data, ensure_ascii=False))
    encrypted = iter(sm2_encrypt_values(client, plaintext) if plaintext else [])
    if changes.get("styleValues"):
        write["style"] = next(encrypted)
    encrypted_data = next(encrypted) if "data" in changes else None
    if len(write) > 1:
        unwrap(client.request("POST", "/unity/gis/scene-component/postscenecomponent", write))
    if encrypted_data is not None:
        unwrap(client.request("POST", "/unity/gis/scene-component/data/postdataconfigstring", {"data": encrypted_data}))
    current = [item for item in flatten_components(read_detail(client, scene["uid"])) if item.get("id") == instance_id]
    if len(current) != 1:
        raise XuanzangError("Instance missing on readback; inspect partial writes before retry")
    verified = current[0]
    if changes.get("styleValues") and patch_style(component_style(verified), changes["styleValues"]) != component_style(verified):
        raise XuanzangError("Style readback mismatch; inspect partial writes before retry")
    if "data" in changes and any(component_data(verified).get(key) != value for key, value in changes["data"].items()):
        raise XuanzangError("Data readback mismatch; inspect partial writes before retry")
    if any(verified.get(key) != value for key, value in write.items() if key not in ("id", "style")):
        raise XuanzangError("Metadata readback mismatch")
    return verified
