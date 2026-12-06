#!/usr/bin/env python3
"""Inspect and configure Xuanzang project resources through bearer-authenticated HTTP APIs."""

from __future__ import annotations

import argparse
import copy
import json
import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import quote, urlsplit, urlunsplit

from xuanzang_project import (
    DEFAULT_TIMEOUT,
    SYSTEM_CATEGORY_CODE,
    Client,
    XuanzangError,
    compact_json,
    normalize_root,
    query_groups,
    query_projects,
    read_auth_stdin,
    resolve_region,
    unwrap,
)


VECTOR_TYPE_ALIASES = {
    "geoserver": ("geoserver",),
    "tongtu": ("通图gis", "egovagisserver"),
}
POI_SERVICE_TYPES = {
    ("tianditu", False): "TIANDITU",
    ("baidu", False): "BAIDU",
    ("gaode", False): "GAODE",
    ("tianditu", True): "TIANDITU_REVERSE",
    ("baidu", True): "BAITU_REVERSE",
    ("gaode", True): "GAODE_REVERSE",
}
POI_SERVICE_NAMES = {
    ("tianditu", False): "天地图兴趣点",
    ("baidu", False): "百度兴趣点",
    ("gaode", False): "高德兴趣点",
    ("tianditu", True): "天地图逆向兴趣点",
    ("baidu", True): "百度逆向兴趣点",
    ("gaode", True): "高德逆向兴趣点",
}
SYSTEM_CHECK_ENDPOINTS = {
    "usage": "/unity/gis/resource-manager/checklayerusage",
    "poi": "/unity/gis/poi/checkpoidata",
    "region": "/unity/gis/region/checkregion",
    "tile": "/unity/gis/tile/checktile",
    "vector": "/unity/gis/vector/checkvector",
    "theme": "/unity/gis/vector/checktheme",
    "index": "/unity/gis/index/checkindex",
}
TIANDITU_SERVICE_TYPE_IDS = {25, 27, 31, 47}
STANDARD_MAP_TARGETS = {
    "baidu": "百度平面坐标（BD-09 MC）",
    "tianditu_projected": "天地图平面坐标（WGS84 Web Mercator）",
    "gaode": "高德平面坐标（GCJ-02 Mercator）",
    "tianditu_lonlat": "天地图经纬度坐标（CGCS2000/WGS84-like）",
}
FORWARD_CONVERSIONS = {
    "baidu": {
        "baidu": "bdll2bdmc",
        "tianditu_projected": "bdll2mkt",
        "gaode": "bdll2gjcmc",
        "tianditu_lonlat": "bdll2wgs84ll",
    },
    "tianditu": {
        "baidu": "wgs84ll2bdmc",
        "tianditu_projected": "MKT",
        "gaode": "wgs84ll2gcjmc",
        "tianditu_lonlat": "",
    },
    "gaode": {
        "baidu": "gcjll2bdmc",
        "tianditu_projected": "gcjll2wgs84mc",
        "gaode": "MKT",
        "tianditu_lonlat": "gcj02ll2wgs84ll",
    },
}
REVERSE_CONVERSIONS = {
    "baidu": {
        "baidu": "bdmc2bdll",
        "tianditu_projected": "mkt2bdll",
        "gaode": "gjcmc2bdll",
        "tianditu_lonlat": "wgs84ll2bdll",
    },
    "tianditu": {
        "baidu": "bdmc2wgs84ll",
        "tianditu_projected": "mkt2wgs84ll",
        "gaode": "gcjmc2wgs84ll",
        "tianditu_lonlat": "",
    },
    "gaode": {
        "baidu": "bdmc2gcjll",
        "tianditu_projected": "wgs84mc2gcjll",
        "gaode": "mkt2ll",
        "tianditu_lonlat": "wgs84ll2gcj02ll",
    },
}


def endpoint(path: str, **params: Any) -> str:
    values = [(key, value) for key, value in params.items() if value is not None]
    if not values:
        return path
    query = "&".join(f"{quote(str(key))}={quote(str(value), safe='')}" for key, value in values)
    return f"{path}?{query}"


def as_list(value: Any, label: str) -> list[dict[str, Any]]:
    value = unwrap(value)
    if not isinstance(value, list):
        raise XuanzangError(f"{label} result is not a list")
    return value


def require_confirmation(actual: str | None, expected: str, option: str) -> None:
    if actual != expected:
        raise XuanzangError(f"{option} must exactly match {expected!r}")


def normalize_text(value: Any) -> str:
    return re.sub(r"[\s_()（）/\\-]", "", str(value or "")).lower()


def resolve_project(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    if args.project_uid:
        candidates = query_projects(client, {"uid": args.project_uid, "categoryCode": args.category_code})
        matches = [item for item in candidates if str(item.get("uid")) == args.project_uid]
    else:
        candidates = query_projects(client, {"name": args.project_name, "categoryCode": args.category_code})
        matches = [item for item in candidates if item.get("name") == args.project_name]
    if len(matches) != 1:
        requested = args.project_uid or args.project_name
        raise XuanzangError(f"Project must resolve exactly once in category {args.category_code}: {requested!r} (matches={len(matches)})")
    project = matches[0]
    if not project.get("uid"):
        raise XuanzangError("Resolved project has no uid")
    return project


def resolve_project_for_check(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    """Resolve one exact project across every live project group for read-only checks."""
    groups_by_code = {group["code"]: group for group in query_groups(client)}
    selector_key = "uid" if args.project_uid else "name"
    selector = args.project_uid or args.project_name
    matches: list[tuple[dict[str, Any], dict[str, str]]] = []

    for group in groups_by_code.values():
        candidates = query_projects(client, {selector_key: selector, "categoryCode": group["code"]})
        for candidate in candidates:
            if str(candidate.get(selector_key) or "") == selector:
                matches.append((candidate, group))

    if not matches:
        raise XuanzangError(
            f"Project was not found in any live project group: {selector!r} "
            f"(groups searched={len(groups_by_code)})"
        )
    if len(matches) != 1:
        choices = [
            {
                "name": project.get("name"),
                "uid": project.get("uid"),
                "groupName": group["name"],
                "groupCode": group["code"],
            }
            for project, group in matches
        ]
        raise XuanzangError(
            f"Project must resolve exactly once across all live project groups: {selector!r}; "
            f"matches={compact_json(choices)}. Use the exact project UID to disambiguate."
        )

    project, group = matches[0]
    if not project.get("uid"):
        raise XuanzangError("Resolved project has no uid")
    resolved = dict(project)
    resolved["_resolvedProjectGroup"] = group
    return resolved


def read_region_dictionary(client: Client) -> dict[str, Any]:
    result = unwrap(client.request("GET", "/unity/gis/resource-manager/getallregioninfo"))
    if not isinstance(result, dict):
        raise XuanzangError("Region dictionary result is not an object")
    return result


def resolve_config_region(client: Client, project: dict[str, Any], requested: str | None) -> dict[str, Any]:
    region_data = read_region_dictionary(client)
    name = requested or str(project.get("areaName") or "")
    region = resolve_region(region_data, name)
    region["leafName"] = region["areaName"].split("/")[-1]
    return region


def flatten_tree(nodes: Iterable[dict[str, Any]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for node in nodes:
        result.append(node)
        children = node.get("children") or []
        if isinstance(children, list):
            result.extend(flatten_tree(children))
    return result


def tree_leaf_count(nodes: Iterable[dict[str, Any]]) -> int:
    count = 0
    for node in nodes:
        children = node.get("children") or []
        is_group = bool((node.get("extraData") or {}).get("groupFlag"))
        if children:
            count += tree_leaf_count(children)
        elif not is_group:
            count += 1
    return count


def get_project_maps(client: Client, pack_uid: str) -> list[dict[str, Any]]:
    groups = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/gettilemapgroups", packUid=pack_uid, type=1)),
        "Map group",
    )
    result: list[dict[str, Any]] = []
    for group in groups:
        group_id = group.get("id")
        tags = as_list(client.request("GET", endpoint("/unity/gis/resource-manager/getmaptagbygroupid", groupId=group_id)), "Map tag")
        maps = as_list(client.request("GET", endpoint("/unity/gis/resource-manager/gettilemaps", mapGroupId=group_id)), "Tile map")
        map_summaries = []
        for tile_map in maps:
            layers = as_list(
                client.request("GET", endpoint("/unity/gis/resource-manager/gettilelayers", tileMapId=tile_map.get("id"))),
                "Tile layer",
            )
            map_summaries.append(
                {
                    "id": tile_map.get("id"),
                    "name": tile_map.get("name"),
                    "serviceTypeId": tile_map.get("serviceTypeId"),
                    "serviceTypeName": tile_map.get("tileServiceName"),
                    "wkid": tile_map.get("wkid"),
                    "regionCode": tile_map.get("regionCode"),
                    "startLevel": tile_map.get("startLevel"),
                    "endLevel": tile_map.get("endLevel"),
                    "originPoint": tile_map.get("originPoint"),
                    "tilePixelSize": tile_map.get("tilePixelSize"),
                    "coordExtent": tile_map.get("coordExtend") or tile_map.get("coordExtent"),
                    "tagId": tile_map.get("tagId"),
                    "tagTypeId": tile_map.get("tagTypeId"),
                    "layerCount": len(layers),
                    "tokenConfigured": bool(tile_map.get("serviceToken"))
                    or any(bool(layer.get("serviceToken")) for layer in layers),
                }
            )
        result.append(
            {
                "id": group_id,
                "name": group.get("name"),
                "tags": [{"id": item.get("id"), "name": item.get("name"), "displayName": item.get("displayName")} for item in tags],
                "maps": map_summaries,
            }
        )
    return result


def classify_standard_map_target(tile_map: dict[str, Any]) -> str | None:
    """Map a built-in online basemap to the coordinate system used by its rendered tiles."""
    try:
        service_id = int(tile_map.get("serviceTypeId"))
    except (TypeError, ValueError):
        service_id = -1
    wkid = str(tile_map.get("wkid") or "").strip()
    name = normalize_text(tile_map.get("serviceTypeName"))
    if service_id in {24, 28, 29, 30, 44, 45} or "百度" in name:
        return "baidu"
    if service_id in {26, 32, 43} or "高德" in name:
        return "gaode"
    if service_id == 27 or ("天地图" in name and ("平面" in name or "投影" in name)):
        return "tianditu_projected"
    if service_id in {25, 47} or ("天地图" in name and "经纬" in name):
        return "tianditu_lonlat"
    if service_id == 31 or "天地图" in name:
        if wkid in {"4326", "4490"}:
            return "tianditu_lonlat"
        if wkid == "3857":
            return "tianditu_projected"
    return None


def resolve_project_map_target(map_groups: list[dict[str, Any]], project_wkid: Any) -> dict[str, Any]:
    tile_maps = [tile_map for group in map_groups for tile_map in group.get("maps") or []]
    targets = {target for tile_map in tile_maps if (target := classify_standard_map_target(tile_map))}
    unknown_count = sum(1 for tile_map in tile_maps if classify_standard_map_target(tile_map) is None)
    if len(targets) == 1 and unknown_count == 0:
        target = next(iter(targets))
        return {
            "status": "recommended",
            "target": target,
            "targetLabel": STANDARD_MAP_TARGETS[target],
            "basis": "configured standard basemap",
        }
    if len(targets) > 1 or (targets and unknown_count):
        return {
            "status": "manual",
            "target": None,
            "targetLabel": None,
            "basis": "configured basemaps use conflicting or partially unknown coordinate systems",
        }
    if tile_maps:
        return {
            "status": "manual",
            "target": None,
            "targetLabel": None,
            "basis": "configured basemap is custom or its coordinate system cannot be identified safely",
        }
    wkid = str(project_wkid or "").strip()
    if wkid in {"4326", "4490"}:
        target = "tianditu_lonlat"
    elif wkid == "3857":
        target = "tianditu_projected"
    else:
        return {
            "status": "manual",
            "target": None,
            "targetLabel": None,
            "basis": f"no standard basemap is configured and project WKID {wkid or '(missing)'} is not a safe built-in target",
        }
    return {
        "status": "recommended",
        "target": target,
        "targetLabel": STANDARD_MAP_TARGETS[target],
        "basis": f"project WKID {wkid}; verify again after configuring the actual basemap",
    }


def recommend_poi_conversion(
    platform: str,
    reverse: bool,
    map_groups: list[dict[str, Any]],
    project_wkid: Any,
) -> dict[str, Any]:
    target = resolve_project_map_target(map_groups, project_wkid)
    result = {
        **target,
        "platform": platform,
        "mode": "reverse" if reverse else "forward",
        "serviceName": POI_SERVICE_NAMES[(platform, reverse)],
        "convertType": None,
        "convertParams": None,
    }
    if target["status"] != "recommended":
        result["guidance"] = (
            "Complex third-party/custom coordinate conversion requires confirmed provider and map coordinate systems; "
            "contact R&D support instead of guessing convertType or convertParams."
        )
        return result
    matrix = REVERSE_CONVERSIONS if reverse else FORWARD_CONVERSIONS
    result["convertType"] = matrix[platform][target["target"]]
    result["convertParams"] = ""
    result["guidance"] = (
        "Leave both fields empty because provider and map coordinates already match."
        if not result["convertType"]
        else "Use the recommended built-in conversion type; standard online-map conversion does not require convertParams."
    )
    return result


def summarize_poi_templates(templates: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result = []
    for template in templates:
        configs = []
        for config in template.get("configs") or []:
            configs.append(
                {
                    "id": config.get("id"),
                    "name": config.get("name"),
                    "selected": config.get("selected"),
                    "regionCode": (config.get("regionInfo") or {}).get("code"),
                    "regionName": config.get("regionName"),
                    "tokenCount": len(config.get("tokens") or []),
                    "tokenConfigured": any(
                        bool(item.get("value")) and str(item.get("invalid") or "0") == "0"
                        for item in config.get("tokens") or []
                    ),
                }
            )
        result.append(
            {
                "templateId": template.get("id"),
                "name": template.get("name"),
                "serviceType": service_type_value(template.get("serviceType")),
                "configs": configs,
            }
        )
    return result


def inspect_config(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    project = resolve_project(client, args)
    uid = str(project["uid"])
    maps = get_project_maps(client, uid)
    vector_types = as_list(client.request("GET", "/unity/gis/resource-manager/getvectorservicetypes"), "Vector service type")
    proxy_types = as_list(client.request("GET", "/unity/gis/resource-manager/getproxytypelist"), "Proxy type")
    vectors = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getvectorservicelist", packUid=uid, cimTypeEnable=0)),
        "Vector service",
    )
    vector_summaries = []
    for item in vectors:
        tree = unwrap(
            client.request("GET", endpoint("/unity/gis/resource-manager/getlayertree", serviceId=item.get("id"), cimTypeEnable=0))
        )
        nodes = tree if isinstance(tree, list) else ([tree] if isinstance(tree, dict) else [])
        vector_summaries.append(
            {
                "id": item.get("id"),
                "name": item.get("name"),
                "serviceTypeId": item.get("serviceTypeId"),
                "wkid": item.get("wkid"),
                "proxyType": item.get("proxyType"),
                "visibleStartLevel": item.get("visibleStartLevel"),
                "visibleEndLevel": item.get("visibleEndLevel"),
                "layerCount": tree_leaf_count(nodes),
            }
        )
    themes = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getthemelist", packUid=uid, cimTypeEnable=0)),
        "Theme",
    )
    theme_summaries = []
    for theme in themes:
        tree = as_list(
            client.request("GET", endpoint("/unity/gis/resource-manager/getthemelayertree", themeId=theme.get("id"))),
            "Theme layer tree",
        )
        theme_summaries.append(
            {
                "id": theme.get("id"),
                "name": theme.get("name"),
                "wkid": theme.get("wkid"),
                "layerCount": tree_leaf_count(tree),
            }
        )
    poi_forward = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/poi-config/getpoiconfiglist", packUid=uid, kind=1, reverse="false")),
        "POI template",
    )
    poi_reverse = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/poi-config/getpoiconfiglist", packUid=uid, kind=1, reverse="true")),
        "Reverse-geocoding template",
    )
    return {
        "project": {"id": project.get("id"), "uid": uid, "name": project.get("name"), "wkid2d": project.get("wkid2d")},
        "maps": maps,
        "vectorServiceTypes": [
            {"id": item.get("id"), "name": item.get("name") or item.get("displayName") or item.get("text")}
            for item in vector_types
        ],
        "proxyTypes": [
            {
                "id": item.get("id"),
                "code": item.get("code"),
                "value": item.get("value"),
                "name": item.get("name") or item.get("displayName") or item.get("text"),
            }
            for item in proxy_types
        ],
        "vectorServices": vector_summaries,
        "themes": theme_summaries,
        "poiSearch": summarize_poi_templates(poi_forward),
        "locationDescription": summarize_poi_templates(poi_reverse),
        "poiConversionRecommendations": [
            recommend_poi_conversion(platform, reverse, maps, project.get("wkid2d"))
            for reverse in (False, True)
            for platform in ("tianditu", "baidu", "gaode")
        ],
    }


def redact_url(value: Any) -> str:
    text = str(value or "")
    if not text:
        return ""
    try:
        parsed = urlsplit(text)
    except ValueError:
        return "(configured)"
    if parsed.query or parsed.fragment or parsed.username or parsed.password:
        host = parsed.hostname or ""
        if parsed.port:
            host = f"{host}:{parsed.port}"
        return urlunsplit((parsed.scheme, host, parsed.path, "<redacted>", ""))
    return text


def markdown_cell(value: Any) -> str:
    if value is None or value == "":
        return "-"
    return str(value).replace("|", "\\|").replace("\r", " ").replace("\n", "<br>")


def status_text(value: bool | None) -> str:
    if value is True:
        return "通过"
    if value is False:
        return "异常"
    return "未检测"


def selected_poi_configs(templates: list[dict[str, Any]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for template in templates:
        for config in template.get("configs") or []:
            if config.get("selected"):
                result.append({"serviceType": template.get("serviceType"), **config})
    return result


def read_project_resources(client: Client, project: dict[str, Any]) -> tuple[dict[str, Any], dict[str, str]]:
    uid = str(project["uid"])
    errors: dict[str, str] = {}

    def collect(label: str, reader: Any, default: Any) -> Any:
        try:
            return reader()
        except (XuanzangError, OSError, ValueError, TypeError):
            errors[label] = "读取失败，请检查接口可用性和当前账号权限"
            return default

    maps = collect("二维底图", lambda: get_project_maps(client, uid), [])

    def read_vectors() -> list[dict[str, Any]]:
        vectors = as_list(
            client.request("GET", endpoint("/unity/gis/resource-manager/getvectorservicelist", packUid=uid, cimTypeEnable=0)),
            "Vector service",
        )
        result = []
        for item in vectors:
            tree = unwrap(
                client.request("GET", endpoint("/unity/gis/resource-manager/getlayertree", serviceId=item.get("id"), cimTypeEnable=0))
            )
            nodes = tree if isinstance(tree, list) else ([tree] if isinstance(tree, dict) else [])
            result.append(
                {
                    "id": item.get("id"),
                    "name": item.get("name"),
                    "url": redact_url(item.get("url")),
                    "serviceTypeId": item.get("serviceTypeId"),
                    "wkid": item.get("wkid"),
                    "proxyType": item.get("proxyType"),
                    "visibleStartLevel": item.get("visibleStartLevel"),
                    "visibleEndLevel": item.get("visibleEndLevel"),
                    "layerCount": tree_leaf_count(nodes),
                }
            )
        return result

    vectors = collect("矢量服务", read_vectors, [])

    def read_themes() -> list[dict[str, Any]]:
        themes = as_list(
            client.request("GET", endpoint("/unity/gis/resource-manager/getthemelist", packUid=uid, cimTypeEnable=0)),
            "Theme",
        )
        result = []
        for theme in themes:
            tree = as_list(
                client.request("GET", endpoint("/unity/gis/resource-manager/getthemelayertree", themeId=theme.get("id"))),
                "Theme layer tree",
            )
            result.append(
                {
                    "id": theme.get("id"),
                    "name": theme.get("name"),
                    "wkid": theme.get("wkid"),
                    "extent": ",".join(str(theme.get(key) or "") for key in ("minX", "minY", "maxX", "maxY")),
                    "layerCount": tree_leaf_count(tree),
                }
            )
        return result

    themes = collect("图层专题", read_themes, [])
    poi_forward = collect(
        "二维兴趣点搜索",
        lambda: summarize_poi_templates(
            as_list(
                client.request(
                    "GET",
                    endpoint("/unity/gis/resource-manager/poi-config/getpoiconfiglist", packUid=uid, kind=1, reverse="false"),
                ),
                "POI template",
            )
        ),
        [],
    )
    poi_reverse = collect(
        "位置描述查询",
        lambda: summarize_poi_templates(
            as_list(
                client.request(
                    "GET",
                    endpoint("/unity/gis/resource-manager/poi-config/getpoiconfiglist", packUid=uid, kind=1, reverse="true"),
                ),
                "Reverse-geocoding template",
            )
        ),
        [],
    )
    return {
        "maps": maps,
        "vectorServices": vectors,
        "themes": themes,
        "poiSearch": poi_forward,
        "locationDescription": poi_reverse,
    }, errors


def run_system_checks(client: Client, pack_uid: str) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for name, path in SYSTEM_CHECK_ENDPOINTS.items():
        try:
            result[name] = {
                "available": True,
                "result": unwrap(client.request("GET", endpoint(path, packUid=pack_uid))),
            }
        except (XuanzangError, OSError, ValueError, TypeError):
            result[name] = {
                "available": False,
                "result": None,
                "message": "系统检测接口调用失败，请检查登录状态、接口可用性和服务器日志",
            }
    return result


def build_check_report(
    project: dict[str, Any],
    resources: dict[str, Any],
    resource_errors: dict[str, str],
    checks: dict[str, dict[str, Any]],
) -> str:
    lines: list[str] = []
    states: list[bool | None] = []
    suggestions: list[str] = []

    def add_state(value: bool | None) -> str:
        states.append(value)
        return status_text(value)

    lines.extend(
        [
            f"# 玄藏项目配置检查报告：{markdown_cell(project.get('name'))}",
            "",
            f"- 检查时间：{datetime.now().astimezone().isoformat(timespec='seconds')}",
            f"- 项目 UID：{markdown_cell(project.get('uid'))}",
            "- 项目分组：{name}（{code}）".format(
                name=markdown_cell((project.get("_resolvedProjectGroup") or {}).get("name")),
                code=markdown_cell((project.get("_resolvedProjectGroup") or {}).get("code")),
            ),
            "- 检查方式：项目配置只读检查 + 玄藏系统检测接口",
            "- 安全说明：报告不包含登录凭据、授权码或 POI token 明文",
            "",
            "## 项目基础配置",
            "",
            "| 检查项 | 配置值 | 状态 |",
            "| --- | --- | --- |",
        ]
    )
    base_rows = [
        ("项目名称", project.get("name"), bool(project.get("name"))),
        (
            "项目分组",
            "{name}（{code}）".format(
                name=(project.get("_resolvedProjectGroup") or {}).get("name") or "",
                code=(project.get("_resolvedProjectGroup") or {}).get("code") or "",
            ),
            bool(
                (project.get("_resolvedProjectGroup") or {}).get("name")
                and (project.get("_resolvedProjectGroup") or {}).get("code")
            ),
        ),
        ("行政区域", project.get("areaName") or project.get("areaCode"), bool(project.get("areaName") and project.get("areaCode"))),
        ("二维空间参考", project.get("wkid2d"), project.get("wkid2d") not in (None, "")),
        ("地图范围", project.get("coordExtent"), bool(project.get("coordExtent"))),
    ]
    for label, value, state in base_rows:
        lines.append(f"| {label} | {markdown_cell(value)} | {add_state(state)} |")

    lines.extend(["", "## 二维底图", ""])
    maps = [item for group in resources.get("maps") or [] for item in group.get("maps") or []]
    if "二维底图" in resource_errors:
        lines.append(f"- 未检测：{resource_errors['二维底图']}")
        add_state(None)
    elif not maps:
        lines.append("- 异常：项目未配置二维底图。")
        add_state(False)
    else:
        lines.extend(
            [
                "| 名称 | 类型 | WKID | 原点 | 切片尺寸 | 区域 | 地图范围 | 级别 | 图层 | 授权码 | 配置状态 |",
                "| --- | --- | --- | --- | --- | --- | --- | --- | ---: | --- | --- |",
            ]
        )
        for item in maps:
            service_type = item.get("serviceTypeName") or item.get("serviceTypeId")
            service_id = item.get("serviceTypeId")
            tianditu = service_id in TIANDITU_SERVICE_TYPE_IDS or "天地图" in str(service_type)
            token_ok = bool(item.get("tokenConfigured")) if tianditu else True
            configured = all(
                item.get(key) not in (None, "")
                for key in ("name", "serviceTypeId", "wkid", "originPoint", "tilePixelSize", "regionCode", "coordExtent", "startLevel", "endLevel")
            ) and int(item.get("layerCount") or 0) > 0 and token_ok
            lines.append(
                "| {name} | {service} | {wkid} | {origin} | {pixel} | {region} | {extent} | {levels} | {layers} | {token} | {state} |".format(
                    name=markdown_cell(item.get("name")),
                    service=markdown_cell(service_type),
                    wkid=markdown_cell(item.get("wkid")),
                    origin=markdown_cell(item.get("originPoint")),
                    pixel=markdown_cell(item.get("tilePixelSize")),
                    region=markdown_cell(item.get("regionCode")),
                    extent=markdown_cell(item.get("coordExtent")),
                    levels=f"{markdown_cell(item.get('startLevel'))}-{markdown_cell(item.get('endLevel'))}",
                    layers=markdown_cell(item.get("layerCount")),
                    token="已配置" if token_ok and tianditu else ("缺失" if tianditu else "不适用"),
                    state=add_state(configured),
                )
            )

    lines.extend(["", "## 矢量图层服务", ""])
    vectors = resources.get("vectorServices") or []
    if "矢量服务" in resource_errors:
        lines.append(f"- 未检测：{resource_errors['矢量服务']}")
        add_state(None)
    elif not vectors:
        lines.append("- 异常：项目未配置矢量图层服务。")
        add_state(False)
    else:
        lines.extend(
            [
                "| 名称 | 服务类型 | 服务地址 | WKID | 代理方式 | 显示级别 | 图层数 | 配置状态 |",
                "| --- | --- | --- | --- | --- | --- | ---: | --- |",
            ]
        )
        for item in vectors:
            configured = all(
                item.get(key) not in (None, "")
                for key in ("name", "url", "serviceTypeId", "wkid", "proxyType", "visibleStartLevel", "visibleEndLevel")
            ) and int(item.get("layerCount") or 0) > 0
            lines.append(
                f"| {markdown_cell(item.get('name'))} | {markdown_cell(item.get('serviceTypeId'))} | {markdown_cell(item.get('url'))} | "
                f"{markdown_cell(item.get('wkid'))} | {markdown_cell(item.get('proxyType'))} | "
                f"{markdown_cell(item.get('visibleStartLevel'))}-{markdown_cell(item.get('visibleEndLevel'))} | "
                f"{markdown_cell(item.get('layerCount'))} | {add_state(configured)} |"
            )

    lines.extend(["", "## 图层专题", ""])
    themes = resources.get("themes") or []
    if "图层专题" in resource_errors:
        lines.append(f"- 未检测：{resource_errors['图层专题']}")
        add_state(None)
    elif not themes:
        lines.append("- 异常：项目未配置图层专题。")
        add_state(False)
    else:
        lines.extend(["| 名称 | WKID | 范围 | 已选图层数 | 配置状态 |", "| --- | --- | --- | ---: | --- |"])
        for item in themes:
            configured = bool(item.get("name")) and item.get("wkid") not in (None, "") and int(item.get("layerCount") or 0) > 0
            lines.append(
                f"| {markdown_cell(item.get('name'))} | {markdown_cell(item.get('wkid'))} | {markdown_cell(item.get('extent'))} | "
                f"{markdown_cell(item.get('layerCount'))} | {add_state(configured)} |"
            )

    for title, key in (("二维兴趣点搜索", "poiSearch"), ("位置描述查询", "locationDescription")):
        lines.extend(["", f"## {title}", ""])
        configs = selected_poi_configs(resources.get(key) or [])
        error = resource_errors.get(title)
        if error:
            lines.append(f"- 未检测：{error}")
            add_state(None)
        elif not configs:
            lines.append(f"- 异常：{title}未开启或未选择配置。")
            add_state(False)
        else:
            lines.extend(["| 平台/类型 | 区域 | 授权码 | 状态 |", "| --- | --- | --- | --- |"])
            for item in configs:
                configured = bool(item.get("tokenConfigured")) and (title == "位置描述查询" or bool(item.get("regionCode")))
                lines.append(
                    f"| {markdown_cell(item.get('serviceType'))} | {markdown_cell(item.get('regionName') or item.get('regionCode'))} | "
                    f"{'已配置' if item.get('tokenConfigured') else '缺失'} | {add_state(configured)} |"
                )

    lines.extend(["", "## 系统检测", ""])
    labels = {
        "usage": "图层用途",
        "poi": "兴趣点服务",
        "region": "行政区划数据",
        "tile": "地图服务",
        "vector": "矢量服务",
        "theme": "矢量专题",
        "index": "索引文件",
    }
    for key, label in labels.items():
        entry = checks.get(key) or {}
        lines.extend(["", f"### {label}", ""])
        if not entry.get("available"):
            lines.append(f"- 未检测：{markdown_cell(entry.get('message'))}")
            add_state(None)
            continue
        data = entry.get("result")
        if key == "usage":
            rows = data if isinstance(data, list) else []
            if not rows:
                lines.append("- 未发现可检查的图层用途配置。")
                add_state(None)
            for item in rows:
                state = all(bool(item.get(field)) for field in ("usageTableStatus", "keyFieldStatus", "labelFieldStatus"))
                lines.append(
                    f"- {markdown_cell(item.get('usageName') or item.get('usageId'))}：{add_state(state)}；"
                    f"图层={markdown_cell(item.get('phyLayerName') or item.get('phyLayerId'))}"
                )
        elif key == "poi":
            rows = data if isinstance(data, list) else []
            if not rows:
                lines.append("- 未发现可检查的兴趣点配置。")
                add_state(None)
            for item in rows:
                state = bool(item.get("checkedStatus"))
                lines.append(
                    f"- {markdown_cell(item.get('configName'))}：{add_state(state)}；{markdown_cell(item.get('description'))}"
                )
                if not state:
                    suggestions.append("检查玄藏服务器能否访问对应兴趣点或位置描述平台，并核对授权码有效性和配额。")
        elif key == "region":
            rows = data if isinstance(data, dict) else {}
            if not rows:
                lines.append("- 未返回行政区划检测结果。")
                add_state(None)
            region_fields = ("baseInfo", "distRegionDupInfo", "streetRegionDupInfo", "commRegionDupInfo", "cellRegionDupInfo")
            for name in region_fields:
                item = rows.get(name)
                if not isinstance(item, dict):
                    continue
                state = bool(item.get("status"))
                lines.append(f"- {markdown_cell(name)}：{add_state(state)}；{markdown_cell(item.get('description'))}")
        elif key in ("tile", "vector", "theme"):
            rows = data if isinstance(data, list) else []
            if not rows:
                lines.append("- 未返回检测结果。")
                add_state(None)
            for item in rows:
                if key == "tile":
                    state = bool(item.get("status"))
                    name = item.get("tileMapName")
                elif key == "vector":
                    state = bool(item.get("status"))
                    name = item.get("vectorServiceName")
                else:
                    state = bool(item.get("themeExists")) and bool(item.get("themeLayerExists"))
                    name = item.get("themeName")
                lines.append(f"- {markdown_cell(name)}：{add_state(state)}；{markdown_cell(item.get('description'))}")
                if key == "tile" and not item.get("accessible", True):
                    suggestions.append("检查玄藏服务器能否访问对应地图服务，并核对地图授权码有效性和配额。")
                if key == "vector" and not item.get("accessible", True):
                    suggestions.append("检查玄藏服务器能否访问对应矢量服务地址。")
        else:
            item = data if isinstance(data, dict) else {}
            state = bool(item) and all(bool(item.get(field)) for field in ("dataBinExists", "blockIndexBinExists", "valid"))
            lines.append(f"- 索引完整性：{add_state(state)}")

    if any(state is False for state in states):
        overall = "存在异常"
    elif any(state is None for state in states):
        overall = "部分未检测"
    else:
        overall = "正常"
    lines[6:6] = ["", "## 检查结论", "", f"- 总体状态：**{overall}**", f"- 异常项：{sum(state is False for state in states)}", f"- 未检测项：{sum(state is None for state in states)}"]

    if any(not (checks.get(key) or {}).get("available") for key in SYSTEM_CHECK_ENDPOINTS):
        suggestions.append("检查玄藏系统检测接口、当前账号权限及服务端日志后重新执行检查。")
    if any(state is False for state in states):
        suggestions.append("按异常项补齐配置或修复服务连通性后重新检查。")
    lines.extend(["", "## 建议", ""])
    for suggestion in dict.fromkeys(suggestions or ["当前未发现需处理的配置异常。"]).keys():
        lines.append(f"- {suggestion}")
    return "\n".join(lines)


def check_project(client: Client, args: argparse.Namespace) -> str:
    project = resolve_project_for_check(client, args)
    resources, resource_errors = read_project_resources(client, project)
    checks = run_system_checks(client, str(project["uid"]))
    return build_check_report(project, resources, resource_errors, checks)


def choose_item(items: list[dict[str, Any]], selector: str, label: str, aliases: tuple[str, ...] = ()) -> dict[str, Any]:
    if selector.isdigit():
        matches = [
            item
            for item in items
            if any(str(item.get(field)) == selector for field in ("id", "code", "value"))
        ]
    else:
        wanted = {normalize_text(selector), *(normalize_text(alias) for alias in aliases)}
        matches = [
            item
            for item in items
            if any(normalize_text(item.get(field)) in wanted for field in ("name", "displayName", "text"))
        ]
    if len(matches) != 1:
        available = [{"id": item.get("id"), "name": item.get("name"), "displayName": item.get("displayName")} for item in items]
        raise XuanzangError(f"{label} must resolve exactly once: {selector!r}; available={compact_json(available)}")
    return matches[0]


def choose_map_tag(tags: list[dict[str, Any]], requested: str | None) -> dict[str, Any]:
    if requested:
        return choose_item(tags, requested, "Map tag")
    return choose_item(tags, "tile", "Default map tag", aliases=("地形图",))


def configure_map(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    require_confirmation(args.confirm_map_name, args.map_name, "--confirm-map-name")
    project = resolve_project(client, args)
    uid = str(project["uid"])
    existing = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/gettilemapgroups", packUid=uid, type=1)),
        "Map group",
    )
    if any(item.get("name") == args.map_name for item in existing):
        raise XuanzangError(f"Exact same-name 2D map group already exists: {args.map_name!r}")
    service_types = as_list(client.request("GET", "/unity/gis/resource-manager/gettileservicetypes"), "Tile service type")
    service_type = choose_item(service_types, args.service_type, "Tile service type")
    region = resolve_config_region(client, project, args.region)
    map_tags = as_list(client.request("GET", "/unity/gis/resource-manager/getmaptagdiclist"), "Map tag dictionary")
    desired_tag = choose_map_tag(map_tags, args.tag)
    token = os.environ.get("XUANZANG_MAP_TOKEN", "").strip()
    service_name = str(service_type.get("name") or service_type.get("displayName") or "")
    if "天地图" in service_name and not token:
        raise XuanzangError("Set XUANZANG_MAP_TOKEN before configuring a Tianditu standard map")
    tile_params = unwrap(
        client.request(
            "POST",
            "/unity/gis/resource-manager/querytileparam",
            {
                "tileTypeId": service_type.get("id"),
                "startLevel": args.start_level,
                "endLevel": args.end_level,
                "regionCode": region["areaCode"],
                "regionType": region["areaType"],
            },
        )
    )
    if not isinstance(tile_params, dict):
        raise XuanzangError("Tile-parameter query result is not an object")
    group_id = unwrap(
        client.request(
            "POST",
            "/unity/gis/resource-manager/posttilemapgroup",
            {"name": args.map_name, "packUid": uid, "type": 1},
        )
    )
    tags = as_list(client.request("GET", endpoint("/unity/gis/resource-manager/getmaptagbygroupid", groupId=group_id)), "Map tag")
    tag_selector = str(desired_tag.get("name") or desired_tag.get("displayName"))
    tag = choose_item(tags, tag_selector, "Created map tag")
    payload = {
        **tile_params,
        "name": args.map_name,
        "groupId": group_id,
        "tagId": tag.get("id"),
        "tagTypeId": str(tag.get("name") or "self_define").upper(),
        "serviceTypeId": service_type.get("id"),
        "regionCode": region["areaCode"],
        "regionType": region["areaType"],
        "coordExtend": tile_params.get("coordExtend") or region["coordExtent"],
        "startLevel": args.start_level,
        "endLevel": args.end_level,
        "serviceToken": token,
    }
    tile_map_id = unwrap(client.request("POST", "/unity/gis/resource-manager/posttilemap", payload))
    maps = as_list(client.request("GET", endpoint("/unity/gis/resource-manager/gettilemaps", mapGroupId=group_id)), "Tile map")
    matches = [item for item in maps if int(item.get("id", -1)) == int(tile_map_id)]
    if len(matches) != 1:
        raise XuanzangError(f"Map group {group_id} was created, but tile map {tile_map_id} could not be read back")
    layers = as_list(client.request("GET", endpoint("/unity/gis/resource-manager/gettilelayers", tileMapId=tile_map_id)), "Tile layer")
    if not layers:
        raise XuanzangError(f"Tile map {tile_map_id} was created but has no generated layers")
    verified = matches[0]
    expected = {
        "serviceTypeId": service_type.get("id"),
        "regionCode": region["areaCode"],
        "startLevel": args.start_level,
        "endLevel": args.end_level,
    }
    mismatches = {key: {"expected": value, "actual": verified.get(key)} for key, value in expected.items() if verified.get(key) != value}
    if mismatches:
        raise XuanzangError(f"Map read-back mismatched fields: {compact_json(mismatches)}")
    return {
        "configured": True,
        "verified": True,
        "projectUid": uid,
        "mapGroup": {"id": group_id, "name": args.map_name},
        "tileMap": {
            "id": tile_map_id,
            "serviceTypeId": service_type.get("id"),
            "serviceTypeName": service_name,
            "wkid": verified.get("wkid"),
            "regionCode": verified.get("regionCode"),
            "startLevel": verified.get("startLevel"),
            "endLevel": verified.get("endLevel"),
            "layerCount": len(layers),
            "tokenConfigured": bool(token),
        },
    }


def resolve_vector_type(items: list[dict[str, Any]], requested: str) -> dict[str, Any]:
    requested = requested.strip()
    if requested.isdigit():
        matches = [item for item in items if str(item.get("id")) == requested]
    else:
        selector = normalize_text(requested)
        matches = [
            item
            for item in items
            if any(normalize_text(item.get(field)) == selector for field in ("name", "displayName", "text"))
        ]
        if not matches and selector in VECTOR_TYPE_ALIASES:
            keywords = VECTOR_TYPE_ALIASES[selector]
            matches = [
                item
                for item in items
                if any(keyword in normalize_text(item.get("name") or item.get("displayName") or item.get("text")) for keyword in keywords)
            ]
    if len(matches) != 1:
        available = [
            {"id": item.get("id"), "name": item.get("name") or item.get("displayName") or item.get("text")}
            for item in items
        ]
        raise XuanzangError(
            f"Vector service type must resolve exactly once in the live dictionary: {requested!r}; "
            f"available={compact_json(available)}"
        )
    return matches[0]


def configure_vector(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    require_confirmation(args.confirm_service_name, args.name, "--confirm-service-name")
    project = resolve_project(client, args)
    uid = str(project["uid"])
    existing = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getvectorservicelist", packUid=uid, cimTypeEnable=0)),
        "Vector service",
    )
    if any(item.get("name") == args.name for item in existing):
        raise XuanzangError(f"Exact same-name vector service already exists: {args.name!r}")
    types = as_list(client.request("GET", "/unity/gis/resource-manager/getvectorservicetypes"), "Vector service type")
    service_type = resolve_vector_type(types, args.service_type)
    proxies = as_list(client.request("GET", "/unity/gis/resource-manager/getproxytypelist"), "Proxy type")
    proxy = choose_item(proxies, args.proxy, "Proxy type", aliases=("normal", "普通", "普通代理"))
    wkid = args.wkid if args.wkid is not None else int(project.get("wkid2d"))
    payload = {
        "name": args.name,
        "url": args.url,
        "serviceTypeId": service_type.get("id"),
        "proxyType": proxy.get("code", proxy.get("value", proxy.get("id"))),
        "wkid": wkid,
        "visibleStartLevel": args.start_level,
        "visibleEndLevel": args.end_level,
        "packUid": uid,
        "workspace": args.workspace or "",
        "cimTypeEnable": 0,
    }
    service_id = unwrap(client.request("POST", "/unity/gis/resource-manager/postvectorservice", payload))
    imported = unwrap(
        client.request(
            "POST",
            endpoint("/unity/gis/layerresource/savevectorcontent", serviceId=service_id, cimTypeEnable=0),
        )
    )
    if imported is False:
        raise XuanzangError(f"Vector service {service_id} was created, but layer import returned false; check server access to {args.url}")
    services = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getvectorservicelist", packUid=uid, cimTypeEnable=0)),
        "Vector service",
    )
    matches = [item for item in services if int(item.get("id", -1)) == int(service_id)]
    if len(matches) != 1:
        raise XuanzangError(f"Vector service {service_id} could not be read back")
    verified = matches[0]
    if str(verified.get("serviceTypeId")) != str(service_type.get("id")):
        raise XuanzangError(
            f"Vector service {service_id} type mismatch after read-back: "
            f"expected={service_type.get('id')!r}, actual={verified.get('serviceTypeId')!r}"
        )
    tree = unwrap(client.request("GET", endpoint("/unity/gis/resource-manager/getlayertree", serviceId=service_id, cimTypeEnable=0)))
    nodes = tree if isinstance(tree, list) else ([tree] if isinstance(tree, dict) else [])
    layer_count = tree_leaf_count(nodes)
    if layer_count == 0:
        raise XuanzangError(f"Vector service {service_id} was created but no layers were imported; check server access to {args.url}")
    return {
        "configured": True,
        "verified": True,
        "projectUid": uid,
        "vectorService": {
            "id": service_id,
            "name": args.name,
            "serviceTypeId": service_type.get("id"),
            "serviceTypeName": service_type.get("name") or service_type.get("displayName") or service_type.get("text"),
            "wkid": wkid,
            "proxyType": payload["proxyType"],
            "visibleStartLevel": args.start_level,
            "visibleEndLevel": args.end_level,
            "layerCount": layer_count,
        },
    }


def filter_theme_tree(nodes: list[dict[str, Any]], selectors: set[str], matched: set[str]) -> list[dict[str, Any]]:
    result = []
    for node in nodes:
        node_id = str(node.get("id"))
        node_text = str(node.get("text") or "")
        direct = node_id in selectors or node_text in selectors
        if direct:
            matched.update(selector for selector in selectors if selector in {node_id, node_text})
            result.append(copy.deepcopy(node))
            continue
        children = node.get("children") or []
        selected_children = filter_theme_tree(children, selectors, matched) if isinstance(children, list) else []
        if selected_children:
            selected = copy.deepcopy(node)
            selected["children"] = selected_children
            result.append(selected)
    return result


def parse_extent(project: dict[str, Any], explicit: str | None) -> tuple[float, float, float, float]:
    value = explicit or str(project.get("coordExtent") or "")
    try:
        parts = [float(item.strip()) for item in value.split(",")]
    except ValueError as exc:
        raise XuanzangError(f"Theme extent must contain four numeric comma-separated values: {value!r}") from exc
    if len(parts) != 4:
        raise XuanzangError(f"Theme extent must contain four values: {value!r}")
    return parts[0], parts[1], parts[2], parts[3]


def configure_theme(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    require_confirmation(args.confirm_theme_name, args.name, "--confirm-theme-name")
    project = resolve_project(client, args)
    uid = str(project["uid"])
    themes = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getthemelist", packUid=uid, cimTypeEnable=0)),
        "Theme",
    )
    if any(item.get("name") == args.name for item in themes):
        raise XuanzangError(f"Exact same-name theme already exists: {args.name!r}")
    full_tree = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getfulllayertree", packUid=uid, cimTypeEnable=0)),
        "Full layer tree",
    )
    if not full_tree or tree_leaf_count(full_tree) == 0:
        raise XuanzangError("No imported vector layers are available for a theme")
    if args.all_layers:
        selected_tree = full_tree
    else:
        selectors = set(args.layer or [])
        flattened = flatten_tree(full_tree)
        ambiguous = {
            selector: len([node for node in flattened if selector in {str(node.get("id")), str(node.get("text") or "")}])
            for selector in selectors
        }
        ambiguous = {selector: count for selector, count in ambiguous.items() if count > 1}
        if ambiguous:
            raise XuanzangError(f"Theme layer text is ambiguous; use exact node IDs instead: {compact_json(ambiguous)}")
        matched: set[str] = set()
        selected_tree = filter_theme_tree(full_tree, selectors, matched)
        missing = sorted(selectors - matched)
        if missing:
            available = [{"id": item.get("id"), "text": item.get("text")} for item in flatten_tree(full_tree)]
            raise XuanzangError(f"Theme layer selectors did not match exactly: {missing}; available={compact_json(available)}")
    selected_count = tree_leaf_count(selected_tree)
    if selected_count == 0:
        raise XuanzangError("A theme must contain at least one selected layer")
    min_x, min_y, max_x, max_y = parse_extent(project, args.extent)
    payload = {
        "name": args.name,
        "wkid": args.wkid if args.wkid is not None else int(project.get("wkid2d")),
        "minX": min_x,
        "minY": min_y,
        "maxX": max_x,
        "maxY": max_y,
        "themeDesc": args.description,
        "packUid": uid,
        "cimTypeEnable": 0,
    }
    theme_id = unwrap(client.request("POST", "/unity/gis/resource-manager/postlayertheme", payload))
    saved_count = unwrap(
        client.request("POST", endpoint("/unity/gis/resource-manager/postthemelayertree", themeId=theme_id), selected_tree)
    )
    saved_tree = as_list(
        client.request("GET", endpoint("/unity/gis/resource-manager/getthemelayertree", themeId=theme_id)),
        "Theme layer tree",
    )
    actual_count = tree_leaf_count(saved_tree)
    if actual_count != selected_count:
        raise XuanzangError(f"Theme {theme_id} saved {actual_count} readable layers; expected {selected_count}")
    return {
        "configured": True,
        "verified": True,
        "projectUid": uid,
        "theme": {"id": theme_id, "name": args.name, "wkid": payload["wkid"], "layerCount": actual_count, "savedNodeCount": saved_count},
    }


def service_type_value(value: Any) -> str:
    if isinstance(value, dict):
        value = value.get("name") or value.get("code") or value.get("text") or value.get("value")
    return str(value or "").upper()


def find_poi_template(templates: list[dict[str, Any]], expected: str) -> dict[str, Any]:
    matches = [item for item in templates if service_type_value(item.get("serviceType")) == expected]
    if len(matches) != 1:
        available = [{"id": item.get("id"), "name": item.get("name"), "serviceType": service_type_value(item.get("serviceType"))} for item in templates]
        raise XuanzangError(f"POI template {expected!r} must resolve exactly once; available={compact_json(available)}")
    return matches[0]


def sm2_encrypt_values(client: Client, values: list[str]) -> list[str]:
    public_key = unwrap(client.request("GET", "/unity/encryption/getencryptkey"))
    if not isinstance(public_key, str) or not public_key.strip():
        raise XuanzangError("Xuanzang SM2 public key is unavailable")
    helper = Path(__file__).with_name("sm2_encrypt.mjs")
    vendored_sm2 = helper.parent.parent / "vendor/sm-crypto/sm2.js"
    if not helper.is_file() or not vendored_sm2.is_file():
        raise XuanzangError("Bundled SM2 encryption dependency is missing from the skill package")
    node = os.environ.get("XUANZANG_NODE", "node")
    try:
        process = subprocess.run(
            [node, str(helper)],
            input=json.dumps({"publicKey": public_key, "values": values}, ensure_ascii=False),
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=False,
        )
    except OSError as exc:
        raise XuanzangError("Node.js is required to run the bundled SM2 encryption helper") from exc
    if process.returncode != 0:
        detail = process.stderr.strip()[:300]
        raise XuanzangError(f"SM2 encryption helper failed: {detail}")
    try:
        result = json.loads(process.stdout)
    except json.JSONDecodeError as exc:
        raise XuanzangError("SM2 encryption helper returned invalid JSON") from exc
    if not isinstance(result, list) or len(result) != len(values):
        raise XuanzangError("SM2 encryption helper returned an unexpected result")
    return [str(item) for item in result]


def configure_poi(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    mode = "reverse" if args.reverse else "forward"
    require_confirmation(args.confirm_config, f"{args.platform}:{mode}", "--confirm-config")
    project = resolve_project(client, args)
    uid = str(project["uid"])
    conversion = recommend_poi_conversion(args.platform, args.reverse, get_project_maps(client, uid), project.get("wkid2d"))
    if args.convert_type is None and conversion["status"] != "recommended":
        raise XuanzangError(
            f"Cannot safely recommend POI coordinate conversion: {conversion['basis']}. "
            "For a custom provider, custom/private basemap, projected/local CRS, or provider-specific conversion, "
            "contact R&D support and supply reviewed --convert-type and --convert-params values."
        )
    templates = as_list(
        client.request(
            "GET",
            endpoint(
                "/unity/gis/resource-manager/poi-config/getpoiconfiglist",
                packUid=uid,
                kind=1,
                reverse=str(args.reverse).lower(),
            ),
        ),
        "POI template",
    )
    expected_type = POI_SERVICE_TYPES[(args.platform, args.reverse)]
    template = find_poi_template(templates, expected_type)
    existing = template.get("configs") or []
    if existing and not args.update_existing:
        raise XuanzangError(
            f"A selected {args.platform} {mode} configuration already exists; rerun only after explicit approval with --update-existing"
        )
    token = os.environ.get("XUANZANG_POI_TOKEN", "").strip()
    if not token:
        raise XuanzangError("Set XUANZANG_POI_TOKEN before configuring an online POI service")
    region = resolve_config_region(client, project, args.region) if args.region else None
    created = unwrap(
        client.request(
            "GET",
            endpoint(
                "/unity/gis/resource-manager/poi-config/createfromtemplate",
                templateId=template.get("id"),
                packUid=uid,
            ),
        )
    )
    if not isinstance(created, dict) or not created.get("id"):
        raise XuanzangError("POI template creation did not return a configuration")
    current_tokens = created.get("tokens") or []
    token_payload = {"value": token}
    if current_tokens and current_tokens[0].get("id") is not None:
        token_payload["id"] = current_tokens[0]["id"]
    encrypted_url, encrypted_before, encrypted_after = sm2_encrypt_values(
        client,
        [str(created.get("url") or ""), str(created.get("beforeScript") or ""), str(created.get("afterScript") or "")],
    )
    payload: dict[str, Any] = {
        "id": created.get("id"),
        "name": created.get("name") or template.get("name"),
        "templateId": template.get("id"),
        "tokens": [token_payload],
        "packUid": uid,
        "url": encrypted_url,
        "beforeScript": encrypted_before,
        "headers": created.get("headers") or {},
        "afterScript": encrypted_after,
        "selected": 1,
        "convertType": args.convert_type if args.convert_type is not None else conversion["convertType"],
        "convertParams": args.convert_params if args.convert_params is not None else conversion["convertParams"],
    }
    if region:
        payload.update(
            {
                "regionInfo": {"code": region["areaCode"], "name": region["leafName"]},
                "regionBounds": region["coordExtent"],
                "regionName": region["areaName"].replace("/", ""),
                "queryRegionName": region["leafName"],
            }
        )
    unwrap(client.request("POST", "/unity/gis/resource-manager/poi-config/postpoiconfig", payload))
    verified_templates = as_list(
        client.request(
            "GET",
            endpoint(
                "/unity/gis/resource-manager/poi-config/getpoiconfiglist",
                packUid=uid,
                kind=1,
                reverse=str(args.reverse).lower(),
            ),
        ),
        "POI template",
    )
    verified_template = find_poi_template(verified_templates, expected_type)
    configs = [item for item in verified_template.get("configs") or [] if int(item.get("id", -1)) == int(created["id"])]
    if len(configs) != 1 or int(configs[0].get("selected", 0)) != 1:
        raise XuanzangError(f"POI configuration {created['id']} was not selected on read-back")
    verified_tokens = configs[0].get("tokens") or []
    token_matches = any(item.get("value") == token and int(item.get("invalid", 0)) == 0 for item in verified_tokens)
    if not token_matches:
        raise XuanzangError(f"POI configuration {created['id']} token was not verified on read-back")
    return {
        "configured": True,
        "verified": True,
        "projectUid": uid,
        "poiConfig": {
            "id": created.get("id"),
            "platform": args.platform,
            "mode": mode,
            "templateId": template.get("id"),
            "serviceType": expected_type,
            "regionCode": region.get("areaCode") if region else None,
            "tokenConfigured": True,
            "coordinateConversion": {
                "source": "explicit" if args.convert_type is not None else "automatic recommendation",
                "target": conversion.get("target"),
                "targetLabel": conversion.get("targetLabel"),
                "convertType": payload.get("convertType"),
                "convertParamsConfigured": bool(payload.get("convertParams")),
            },
        },
    }


def add_common(parser: argparse.ArgumentParser) -> None:
    parser.add_argument("--base-url", required=True, help="Xuanzang service address; URL path must contain -api")
    project = parser.add_mutually_exclusive_group(required=True)
    project.add_argument("--project-name", help="Exact project name")
    project.add_argument("--project-uid", help="Exact project UID")
    parser.add_argument("--category-code", default=SYSTEM_CATEGORY_CODE, help=argparse.SUPPRESS)
    parser.add_argument(
        "--auth-stdin",
        action="store_true",
        help="Read one raw token from a JSON object on stdin; never put credentials in command arguments",
    )
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)

    inspect_parser = commands.add_parser("inspect", help="Read all supported project configuration without modifying it")
    add_common(inspect_parser)

    check_parser = commands.add_parser("check", help="Check project configuration and print a Markdown report")
    add_common(check_parser)

    map_parser = commands.add_parser("configure-map", help="Create and verify one standard 2D map")
    add_common(map_parser)
    map_parser.add_argument("--map-name", required=True)
    map_parser.add_argument("--service-type", required=True, help="Exact live service type name or numeric ID")
    map_parser.add_argument("--start-level", type=int, default=10, help="Defaults to 10")
    map_parser.add_argument("--end-level", type=int, default=17, help="Defaults to 17")
    map_parser.add_argument("--region", help="Province/city[/district]; defaults to the project region")
    map_parser.add_argument("--tag", help="Exact map-tag name/display name; defaults to tile (地形图)")
    map_parser.add_argument("--confirm-map-name", required=True)

    vector_parser = commands.add_parser("configure-vector", help="Create, import, and verify a vector service")
    add_common(vector_parser)
    vector_parser.add_argument("--name", required=True)
    vector_parser.add_argument("--service-type", required=True, help="Exact ID or name from the live vector-service type dictionary")
    vector_parser.add_argument("--url", required=True)
    vector_parser.add_argument("--wkid", type=int)
    vector_parser.add_argument("--proxy", default="normal", help="Exact live proxy name/code; defaults to normal")
    vector_parser.add_argument("--start-level", type=int, default=0)
    vector_parser.add_argument("--end-level", type=int, default=24)
    vector_parser.add_argument("--workspace", default="")
    vector_parser.add_argument("--confirm-service-name", required=True)

    theme_parser = commands.add_parser("configure-theme", help="Create and verify a layer theme")
    add_common(theme_parser)
    theme_parser.add_argument("--name", required=True)
    theme_parser.add_argument("--description", default="")
    theme_parser.add_argument("--wkid", type=int)
    theme_parser.add_argument("--extent", help="minX,minY,maxX,maxY; defaults to the project extent")
    selection = theme_parser.add_mutually_exclusive_group(required=True)
    selection.add_argument("--all-layers", action="store_true")
    selection.add_argument("--layer", action="append", help="Exact layer/group ID or display text; repeat as needed")
    theme_parser.add_argument("--confirm-theme-name", required=True)

    poi_parser = commands.add_parser("configure-poi", help="Configure POI search or reverse geocoding from a live template")
    add_common(poi_parser)
    poi_parser.add_argument("--platform", choices=("tianditu", "baidu", "gaode"), required=True)
    poi_parser.add_argument("--reverse", action="store_true", help="Configure location description/reverse geocoding")
    poi_parser.add_argument("--region", help="Required for forward POI search; optional for reverse geocoding")
    poi_parser.add_argument("--convert-type")
    poi_parser.add_argument("--convert-params")
    poi_parser.add_argument("--update-existing", action="store_true")
    poi_parser.add_argument("--confirm-config", required=True, help="Must be platform:forward or platform:reverse")
    return parser


def create_client(args: argparse.Namespace) -> Client:
    api_base = normalize_root(args.base_url)
    auth = read_auth_stdin(args.auth_stdin)
    return Client(api_base, args.timeout, **auth)


def validate_args(args: argparse.Namespace) -> None:
    if args.command == "configure-map" and not (0 <= args.start_level <= args.end_level):
        raise XuanzangError("Map levels must satisfy 0 <= start <= end")
    if args.command == "configure-vector" and not (0 <= args.start_level <= args.end_level):
        raise XuanzangError("Vector display levels must satisfy 0 <= start <= end")
    if args.command == "configure-poi" and not args.reverse and not args.region:
        raise XuanzangError("--region is required for forward POI search")


def main() -> int:
    args = build_parser().parse_args()
    try:
        validate_args(args)
        client = create_client(args)
        actions = {
            "inspect": inspect_config,
            "check": check_project,
            "configure-map": configure_map,
            "configure-vector": configure_vector,
            "configure-theme": configure_theme,
            "configure-poi": configure_poi,
        }
        result = actions[args.command](client, args)
        if isinstance(result, str):
            print(result)
        else:
            print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (XuanzangError, OSError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
