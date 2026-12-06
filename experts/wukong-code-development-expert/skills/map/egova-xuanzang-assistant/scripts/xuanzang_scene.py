#!/usr/bin/env python3
"""Inspect Xuanzang scene components and print a Markdown health report."""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any, Iterable

from xuanzang_project import DEFAULT_TIMEOUT, Client, XuanzangError, normalize_root, read_auth_stdin, unwrap


PASS = "通过"
FAIL = "异常"
UNKNOWN = "未检测"

COMPONENT_SCHEMA_PATH = Path(__file__).resolve().parent.parent / "references" / "component-schema.json"

MODULE_KINDS = {
    "aibot": "AI 智能体组件",
    "drawgeometry": "几何绘制组件",
    "editgeometry": "图层要素编辑组件",
    "geometryquery": "几何查询组件",
    "glowingpoint": "荧光点图层组件",
    "heatmap": "热力图层组件",
    "layertree": "图层目录树组件",
    "line": "线图层组件",
    "map": "地图组件",
    "markmap": "标识定位组件",
    "mask": "遮罩图层组件",
    "model": "模型图层组件",
    "overviewmap": "鹰眼地图组件",
    "pathplanning": "路径规划组件",
    "plane": "面图层组件",
    "poisearch": "兴趣点搜索组件",
    "point": "点图层组件",
    "quicklayer": "快捷图层组件",
    "scalebar": "缩放控件组件",
    "servicepublish": "服务发布组件",
    "switchbar": "地图切换组件",
    "toolbar": "工具栏组件",
    "trace": "轨迹组件",
    "viewswitch": "二三维视角切换组件",
}

BUSINESS_COMPONENT_LABELS = {
    "ai_bot": "AI 智能体",
    "plane": "面",
    "city": "市",
    "cell_grid": "单元网格",
    "community": "社区",
    "street": "街道",
    "district": "区县",
    "mask": "遮罩",
    "line": "线",
    "point": "点",
    "mark_map": "标识定位",
    "geometry_query": "几何查询",
    "draw_geometry": "几何绘制",
    "edit_geometry": "图层要素编辑",
    "glowing_point": "荧光点",
    "heat_map": "热力图",
    "service_publish": "服务发布",
    "poi_search": "兴趣点搜索",
    "tool_bar": "工具栏",
    "quick_layer": "快捷图层",
    "layer_tree": "图层树",
    "model": "模型",
    "overview_map": "鹰眼地图",
    "path_planning": "路径规划",
    "scale_bar": "缩放控件",
    "map_switch": "地图切换",
    "trace": "轨迹",
    "view_switch": "二三维视角切换",
}

BUSINESS_SCENE_RULES = {
    "full_industry_collection": {
        "label": "全行业采集业务场景",
        "aliases": ("全行业采集", "全行业采集业务场景", "fullindustrycollection"),
        "required": (
            "plane",
            "city",
            "cell_grid",
            "community",
            "street",
            "district",
            "mask",
            "line",
            "point",
            "mark_map",
            "geometry_query",
            "draw_geometry",
            "service_publish",
            "poi_search",
        ),
    },
    "law_enforcement": {
        "label": "执法业务场景",
        "aliases": ("执法", "执法业务场景", "lawenforcement"),
        "required": ("mark_map", "tool_bar", "poi_search"),
    },
    "one_network_governance": {
        "label": "一网统管业务场景",
        "aliases": ("一网统管", "一网统管业务场景", "onenetworkgovernance"),
        "required": ("point", "plane", "mark_map", "quick_layer", "tool_bar", "poi_search", "layer_tree"),
    },
}

MODULE_BUSINESS_ROLES = {
    "aibot": "ai_bot",
    "drawgeometry": "draw_geometry",
    "editgeometry": "edit_geometry",
    "geometryquery": "geometry_query",
    "glowingpoint": "glowing_point",
    "heatmap": "heat_map",
    "layertree": "layer_tree",
    "line": "line",
    "markmap": "mark_map",
    "mask": "mask",
    "model": "model",
    "overviewmap": "overview_map",
    "pathplanning": "path_planning",
    "poisearch": "poi_search",
    "point": "point",
    "quicklayer": "quick_layer",
    "scalebar": "scale_bar",
    "servicepublish": "service_publish",
    "switchbar": "map_switch",
    "toolbar": "tool_bar",
    "trace": "trace",
    "viewswitch": "view_switch",
}

BUSINESS_SCENE_INFRASTRUCTURE_MODULES = {"map"}

USAGE_MODULES = {
    "drawgeometry",
    "editgeometry",
    "geometryquery",
    "glowingpoint",
    "heatmap",
    "layertree",
    "line",
    "markmap",
    "mask",
    "overviewmap",
    "plane",
    "poisearch",
    "point",
    "quicklayer",
    "scalebar",
    "servicepublish",
    "toolbar",
    "trace",
    "viewswitch",
}

DATA_MODULES = {
    "editgeometry",
    "geometryquery",
    "glowingpoint",
    "heatmap",
    "layertree",
    "line",
    "mask",
    "model",
    "plane",
    "point",
    "trace",
}


def load_component_schemas() -> dict[str, Any]:
    try:
        payload = json.loads(COMPONENT_SCHEMA_PATH.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    components = payload.get("components") if isinstance(payload, dict) else None
    return components if isinstance(components, dict) else {}


COMPONENT_SCHEMAS = load_component_schemas()

IGNORED_SOURCE_OBJECT_PATHS = {
    ("map", "developer", "opt"): {"multiMapEnable", "standardWmsAppendWorkspace"},
}


@dataclass
class Check:
    item: str
    status: str
    actual: str
    suggestion: str = ""
    impact: str = ""


@dataclass
class ComponentReport:
    component_id: str
    name: str
    module: str
    kind: str
    checks: list[Check]
    notes: list[str]

    @property
    def status(self) -> str:
        if any(item.status == FAIL for item in self.checks):
            return FAIL
        if any(item.status == UNKNOWN for item in self.checks):
            return UNKNOWN
        return PASS


@dataclass
class BusinessSceneAudit:
    key: str
    label: str
    checks: list[Check]
    required_roles: tuple[str, ...]


def endpoint(path: str, **params: Any) -> str:
    from urllib.parse import quote

    query = "&".join(f"{quote(str(key))}={quote(str(value), safe='')}" for key, value in params.items())
    return f"{path}?{query}" if query else path


def parse_json_object(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, str) and value.strip():
        try:
            parsed = json.loads(value)
        except json.JSONDecodeError:
            return {}
        return parsed if isinstance(parsed, dict) else {}
    return {}


def normalize(value: Any) -> str:
    return re.sub(r"[\s_()（）/\\\-]+", "", str(value or "")).lower()


def resolve_business_scene(value: str) -> tuple[str, dict[str, Any]]:
    requested = normalize(value)
    choices = "、".join(rule["label"] for rule in BUSINESS_SCENE_RULES.values())
    if not requested:
        raise XuanzangError(f"业务场景类型不能为空；可选类型：{choices}")

    normalized_candidates: dict[str, set[str]] = {}
    for key, rule in BUSINESS_SCENE_RULES.items():
        candidates = (key, rule["label"], *rule["aliases"])
        normalized_candidates[key] = {normalize(item) for item in candidates}

    exact_keys = [key for key, candidates in normalized_candidates.items() if requested in candidates]
    if len(exact_keys) == 1:
        key = exact_keys[0]
        return key, BUSINESS_SCENE_RULES[key]

    def fuzzy_term(text: str) -> str:
        for noise in ("业务场景", "场景类型", "业务类型", "业务", "场景", "类型", "检查", "请", "帮我", "进行", "一下"):
            text = text.replace(noise, "")
        return text

    requested_term = fuzzy_term(requested)
    fuzzy_keys: list[str] = []
    if len(requested) >= 2:
        for key, candidates in normalized_candidates.items():
            raw_match = any(requested in candidate or candidate in requested for candidate in candidates)
            semantic_match = len(requested_term) >= 2 and any(
                requested_term in fuzzy_term(candidate) or fuzzy_term(candidate) in requested_term
                for candidate in candidates
                if fuzzy_term(candidate)
            )
            if raw_match or semantic_match:
                fuzzy_keys.append(key)
    if len(fuzzy_keys) == 1:
        key = fuzzy_keys[0]
        return key, BUSINESS_SCENE_RULES[key]
    if len(fuzzy_keys) > 1:
        matched = "、".join(BUSINESS_SCENE_RULES[key]["label"] for key in fuzzy_keys)
        raise XuanzangError(f"业务场景类型模糊匹配到多个结果：{matched}；请补充更具体的类型")
    raise XuanzangError(f"业务场景类型无法匹配；可选类型：{choices}")


def plane_business_role(name: str) -> str:
    text = normalize(name)
    if text.endswith("图层"):
        text = text[: -len("图层")]
    if "单元网格" in text:
        return "cell_grid"
    if "社区" in text:
        return "community"
    if "街道" in text:
        return "street"
    if text in {"区", "区县", "县", "行政区", "行政区县"} or text.endswith(("区县", "区", "县")):
        return "district"
    if text in {"市", "市级", "城市"} or text.endswith("市"):
        return "city"
    return "plane"


def component_business_role(report: ComponentReport) -> str | None:
    module_key = normalize(report.module)
    if module_key == "plane" or report.kind in {"面图层组件", "行政网格图层"}:
        return plane_business_role(report.name)
    direct = MODULE_BUSINESS_ROLES.get(module_key)
    if direct:
        return direct
    for known_module, kind in MODULE_KINDS.items():
        if report.kind == kind:
            return MODULE_BUSINESS_ROLES.get(known_module)
    return None


def inspect_business_scene(reports: list[ComponentReport], requested_scene: str) -> BusinessSceneAudit:
    key, rule = resolve_business_scene(requested_scene)
    required_roles = tuple(rule["required"])
    by_role: dict[str, list[ComponentReport]] = {}
    unclassified: list[ComponentReport] = []
    infrastructure: list[ComponentReport] = []
    for report in reports:
        module_key = normalize(report.module)
        if module_key in BUSINESS_SCENE_INFRASTRUCTURE_MODULES or report.kind == MODULE_KINDS["map"]:
            infrastructure.append(report)
            continue
        role = component_business_role(report)
        if role is None:
            unclassified.append(report)
            continue
        by_role.setdefault(role, []).append(report)

    checks: list[Check] = []
    surplus: list[str] = []
    for role in required_roles:
        matches = by_role.get(role, [])
        label = BUSINESS_COMPONENT_LABELS[role]
        if not matches:
            checks.append(Check(f"必配组件：{label}", FAIL, "缺失", f"添加并正确配置{label}组件"))
        elif len(matches) == 1:
            checks.append(Check(f"必配组件：{label}", PASS, f"已配置：{matches[0].name}"))
        else:
            names = "、".join(item.name for item in matches)
            checks.append(
                Check(
                    f"必配组件：{label}",
                    FAIL,
                    f"配置 {len(matches)} 个：{names}",
                    f"保留一个满足业务用途的{label}组件，移除或确认其余重复组件",
                )
            )
            surplus.extend(f"{item.name}（重复{label}）" for item in matches[1:])

    required_set = set(required_roles)
    for role, role_reports in by_role.items():
        if role not in required_set:
            surplus.extend(f"{item.name}（{BUSINESS_COMPONENT_LABELS.get(role, item.kind)}）" for item in role_reports)
    if surplus:
        checks.append(
            Check(
                "多余组件",
                FAIL,
                "、".join(surplus),
                "确认这些组件是否属于当前业务场景；无业务用途时移除，有明确扩展需求时记录例外依据",
            )
        )
    else:
        checks.append(Check("多余组件", PASS, "未发现"))

    if unclassified:
        checks.append(
            Check(
                "无法归类组件",
                UNKNOWN,
                "、".join(item.name for item in unclassified),
                "核对组件版本、模块标识和业务用途后人工确认是否多余",
            )
        )
    if infrastructure:
        checks.append(
            Check(
                "基础设施组件",
                PASS,
                "、".join(item.name for item in infrastructure),
                impact="地图组件是场景运行基础，不纳入业务场景多余组件判定",
            )
        )
    return BusinessSceneAudit(key=key, label=rule["label"], checks=checks, required_roles=required_roles)


def bool_value(value: Any) -> bool | None:
    if isinstance(value, bool):
        return value
    if isinstance(value, int) and value in {0, 1}:
        return bool(value)
    if isinstance(value, str):
        lowered = value.strip().lower()
        if lowered in {"true", "1", "yes", "on", "enabled", "enable"}:
            return True
        if lowered in {"false", "0", "no", "off", "disabled", "disable"}:
            return False
    return None


def data_switch_value(value: Any) -> tuple[bool, bool]:
    parsed = bool_value(value)
    if parsed is None:
        return False, True
    return parsed, False


def data_switch_actual(value: bool, coerced: bool) -> str:
    state = "已开启" if value else "已关闭"
    return f"{state}（原值无法识别，按关闭处理）" if coerced else state


def configured(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict, tuple, set)):
        return bool(value)
    return True


def markdown(value: Any) -> str:
    text = str(value if value is not None else "-")
    return text.replace("|", "\\|").replace("\r", " ").replace("\n", " ")


def unwrap_list_response(payload: Any, label: str) -> tuple[list[dict[str, Any]], int | None]:
    total = payload.get("totalCount") if isinstance(payload, dict) else None
    result = unwrap(payload)
    if not isinstance(result, list):
        raise XuanzangError(f"{label} result is not a list")
    rows = [item for item in result if isinstance(item, dict)]
    return rows, int(total) if isinstance(total, int) else None


def resolve_scene(client: Client, scene_id: str) -> tuple[dict[str, Any], dict[str, Any]]:
    scene_ref = str(scene_id).strip()
    if not scene_ref:
        raise XuanzangError("Scene ID/UID cannot be empty")
    numeric_id = scene_ref.isdigit()
    uid_like = bool(re.fullmatch(r"[0-9a-fA-F]{32}|[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}", scene_ref))
    if not numeric_id and not uid_like:
        raise XuanzangError("Scene reference must be an exact numeric ID or UUID")
    page_size = 500
    matches: list[dict[str, Any]] = []
    page_index = 1
    while page_index <= 100:
        payload = client.request(
            "POST",
            "/unity/gis/scene/pagescene",
            {
                "condition": {},
                "paging": {"pageIndex": page_index, "pageSize": page_size},
                "sorts": [{"mode": "Descending", "fields": ["updateTime"]}],
            },
        )
        rows, total = unwrap_list_response(payload, "Scene page")
        matches.extend(
            item
            for item in rows
            if (numeric_id and str(item.get("id")) == scene_ref)
            or (uid_like and normalize(item.get("uid")) == normalize(scene_ref))
        )
        if len(rows) < page_size or (total is not None and page_index * page_size >= total):
            break
        page_index += 1
    if len(matches) != 1:
        raise XuanzangError(f"Scene ID/UID must resolve exactly once: {scene_ref} (matches={len(matches)})")
    scene = matches[0]
    uid = str(scene.get("uid") or "").strip()
    if not uid:
        raise XuanzangError(f"Scene {scene_ref} has no UID")
    detail = unwrap(client.request("GET", endpoint("/unity/gis/scene/getscenedetail", uid=uid)))
    detail = parse_json_object(detail)
    if not detail:
        raise XuanzangError(f"Scene {scene_ref} detail is not an object")
    info = parse_json_object(detail.get("info"))
    if info and numeric_id and str(info.get("id")) != scene_ref:
        raise XuanzangError(f"Scene detail ID {info.get('id')!r} does not match requested ID {scene_ref}")
    if info and uid_like and normalize(info.get("uid")) != normalize(scene_ref):
        raise XuanzangError(f"Scene detail UID {info.get('uid')!r} does not match requested UID {scene_ref}")
    return scene, detail


def flatten_components(detail: dict[str, Any]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    groups = detail.get("detail")
    if not isinstance(groups, list):
        raise XuanzangError("Scene detail has no component groups")
    for group in groups:
        if not isinstance(group, dict):
            continue
        components = group.get("components")
        if isinstance(components, list):
            result.extend(item for item in components if isinstance(item, dict))
    return result


def component_style(component: dict[str, Any]) -> dict[str, Any]:
    style = parse_json_object(component.get("style"))
    if style:
        return style
    style_config = parse_json_object(component.get("styleConfig"))
    return parse_json_object(style_config.get("data"))


def component_data(component: dict[str, Any]) -> dict[str, Any]:
    return parse_json_object(component.get("data"))


def style_groups(style: dict[str, Any]) -> dict[str, dict[str, Any]]:
    groups: dict[str, dict[str, Any]] = {}
    configuration = style.get("configuration")
    if not isinstance(configuration, list):
        return groups
    for group in configuration:
        if not isinstance(group, dict):
            continue
        group_name = normalize(group.get("name") or group.get("displayName"))
        children: dict[str, Any] = {}
        value = group.get("value")
        if isinstance(value, list):
            for item in value:
                if not isinstance(item, dict):
                    continue
                field_name = normalize(item.get("name"))
                display_name = normalize(item.get("displayName"))
                if field_name:
                    children[field_name] = item.get("value")
                if display_name and display_name not in children:
                    children[display_name] = item.get("value")
        groups[group_name] = children
    return groups


def style_item_groups(style: dict[str, Any]) -> dict[str, dict[str, dict[str, Any]]]:
    groups: dict[str, dict[str, dict[str, Any]]] = {}
    configuration = style.get("configuration")
    if not isinstance(configuration, list):
        return groups
    for group in configuration:
        if not isinstance(group, dict):
            continue
        group_name = normalize(group.get("name") or group.get("displayName"))
        items: dict[str, dict[str, Any]] = {}
        value = group.get("value")
        if isinstance(value, list):
            for item in value:
                if not isinstance(item, dict):
                    continue
                field_name = normalize(item.get("name"))
                if field_name:
                    items[field_name] = item
        if group_name:
            groups[group_name] = items
    return groups


def schema_for_module(module: str) -> tuple[str, dict[str, Any]] | None:
    module_name = normalize(module)
    for source_name, schema in COMPONENT_SCHEMAS.items():
        if normalize(source_name) == module_name and isinstance(schema, dict):
            return source_name, schema
    return None


def numeric_value(value: Any) -> float | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str) and value.strip():
        try:
            return float(value)
        except ValueError:
            return None
    return None


def parse_json_value(value: Any) -> Any:
    if not isinstance(value, str) or not value.strip():
        return value
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return value


def has_nested_path(value: Any, path: str) -> bool:
    current = parse_json_value(value)
    for raw_part in path.split("."):
        is_array = raw_part.endswith("[]")
        part = raw_part[:-2] if is_array else raw_part
        if not isinstance(current, dict) or part not in current:
            return False
        current = current[part]
        if is_array:
            if not isinstance(current, list) or not current:
                return False
            current = current[0]
    return True


def validate_style_item(item: dict[str, Any], schema: dict[str, Any]) -> list[str]:
    issues: list[str] = []
    value = item.get("value")
    control_type = str(item.get("type") or schema.get("type") or "")
    if control_type in {"z-switch", "z-checkbox"} and bool_value(value) is None:
        issues.append("不是有效开关")
    elif control_type in {"z-input-number", "z-slider"}:
        if not configured(value):
            return issues
        number = numeric_value(value)
        if number is None:
            issues.append("不是有效数值")
        else:
            limits = item.get("props") if isinstance(item.get("props"), dict) else schema.get("limits")
            limits = limits if isinstance(limits, dict) else {}
            if isinstance(limits.get("min"), (int, float)) and number < float(limits["min"]):
                issues.append(f"小于最小值 {limits['min']}")
            if isinstance(limits.get("max"), (int, float)) and number > float(limits["max"]):
                issues.append(f"大于最大值 {limits['max']}")
    elif "table" in control_type or control_type in {"z-config-item-list", "z-layer-icon-config"}:
        if not isinstance(value, list):
            issues.append("不是有效列表")
        else:
            for index, row in enumerate(value):
                if not isinstance(row, dict):
                    issues.append(f"第 {index + 1} 行不是对象")
    elif control_type == "z-style-template-select" and not isinstance(value, dict):
        issues.append("不是有效对象")

    options = item.get("options")
    if not isinstance(options, list):
        options = [{"value": option} for option in schema.get("options", [])]
    allowed = [option.get("value") for option in options if isinstance(option, dict) and "value" in option]
    if configured(value) and allowed and value not in allowed:
        issues.append("不在源码允许选项中")
    return issues


def source_schema_checks(style: dict[str, Any], module: str) -> list[Check]:
    schema_match = schema_for_module(module)
    if schema_match is None:
        return []
    source_name, schema = schema_match
    expected_groups = schema.get("groups")
    if not isinstance(expected_groups, dict):
        return []
    actual_groups = style_item_groups(style)
    value_groups = style_groups(style)
    module_key = normalize(module)
    _, selected_map_type = find_style_value(value_groups, ("mapConfig",), ("mapType",))
    selected_map_type = normalize(selected_map_type)
    present = 0
    invalid: list[str] = []
    switch_checks: list[Check] = []
    for group_name, expected_fields in expected_groups.items():
        if not isinstance(expected_fields, dict):
            continue
        actual_fields = actual_groups.get(normalize(group_name), {})
        for field_name, field_schema in expected_fields.items():
            if not isinstance(field_schema, dict):
                continue
            map_types = {normalize(value) for value in field_schema.get("mapTypes", [])}
            if map_types and selected_map_type and selected_map_type not in map_types:
                continue
            item = actual_fields.get(normalize(field_name))
            path = f"{group_name}.{field_name}"
            control_type = str(field_schema.get("type") or "")
            is_switch = control_type in {"z-switch", "z-checkbox"}
            label = str(field_schema.get("label") or field_name)
            impact = str(field_schema.get("disabledImpact") or "")
            if item is None and field_schema.get("conditional"):
                if is_switch:
                    switch_checks.append(
                        Check(
                            f"配置开关：{label}（{path}）",
                            UNKNOWN,
                            "条件配置中未找到该字段",
                            "检查组件版本和关联条件",
                            impact or "规则快照未记录关闭影响，请更新组件规则",
                        )
                    )
                continue
            if item is None:
                if is_switch:
                    switch_checks.append(
                        Check(
                            f"配置开关：{label}（{path}）",
                            UNKNOWN,
                            "未找到对应配置字段",
                            "检查组件版本或补齐配置项",
                            impact or "规则快照未记录关闭影响，请更新组件规则",
                        )
                    )
                continue
            present += 1
            if is_switch:
                actual_switch = bool_value(item.get("value"))
                if actual_switch is None:
                    switch_checks.append(
                        Check(
                            f"配置开关：{label}（{path}）",
                            FAIL,
                            f"值不是有效开关：{markdown(item.get('value'))}",
                            "配置有效的开启或关闭值",
                            impact or "规则快照未记录关闭影响，请更新组件规则",
                        )
                    )
                elif impact:
                    switch_checks.append(
                        Check(
                            f"配置开关：{label}（{path}）",
                            PASS,
                            "已开启" if actual_switch else "已关闭",
                            "",
                            impact,
                        )
                    )
                else:
                    switch_checks.append(
                        Check(
                            f"配置开关：{label}（{path}）",
                            UNKNOWN,
                            "已开启" if actual_switch else "已关闭",
                            "更新组件规则并补充关闭影响",
                            "规则快照未记录关闭影响",
                        )
                    )
            for issue in validate_style_item(item, field_schema):
                invalid.append(f"{path}（{issue}）")
            ignored_object_paths = IGNORED_SOURCE_OBJECT_PATHS.get(
                (module_key, normalize(group_name), normalize(field_name)), set()
            )
            for nested in field_schema.get("objectPaths", []):
                if (
                    isinstance(nested, str)
                    and nested not in ignored_object_paths
                    and not has_nested_path(item.get("value"), nested)
                ):
                    invalid.append(f"{path}.{nested}：缺少嵌套配置项")
            item_keys = {str(key) for key in field_schema.get("itemKeys", [])}
            rows = item.get("value")
            if item_keys and isinstance(rows, list):
                for index, row in enumerate(rows):
                    if not isinstance(row, dict):
                        continue
                    for key in sorted(item_keys - {str(key) for key in row}):
                        invalid.append(f"{path}[{index + 1}].{key}：缺少列表项配置")
    if invalid:
        validity = Check("配置值类型与范围", FAIL, "；".join(invalid), "按源码控件类型、选项和数值范围修正配置")
    else:
        validity = Check("配置值类型与范围", PASS, f"已校验 {present} 个可读取配置项")
    return [validity, *switch_checks]


DATA_SWITCH_DISABLED_IMPACTS = {
    "queryParamEnable": "关闭后，请求不会应用已配置的查询参数，服务端筛选条件或业务查询条件不会随请求发送。",
    "dataFilterEnable": "关闭后，返回数据不会执行已配置的数据过滤逻辑，原始结果将直接进入后续处理。",
    "paramConverterEnable": "关闭后，请求参数不会执行已配置的参数转换，服务接收原始参数结构。",
    "fieldMapperEnable": "关闭后，返回字段不会执行已配置的字段映射，组件按原始字段名读取数据。",
    "refreshEnabled": "关闭后，不执行周期性自动刷新；数据只在初始化、显式查询或业务调用时更新。",
}


def controlled_disabled_impact(module_key: str, kind: str) -> str:
    if module_key == "editgeometry":
        return "关闭后，组件使用数据面板配置自行取数，并可向 GIS 后台提交编辑；业务侧受控传数模式不生效。"
    if module_key == "plane" and kind == "行政网格图层":
        return "关闭后，行政网格按数据接入方式和查询参数自行取数；这是市、区、街道、社区、单元网格图层的约定模式。"
    if module_key in {"glowingpoint", "heatmap", "line", "mask", "model", "plane", "point", "trace"}:
        return "关闭后，组件按自身数据接入配置取数，业务侧不能通过受控模式接口传入或更新组件数据。"
    return "关闭后，组件不接收业务侧受控传数，改用自身数据接入配置。"


def data_switch_impact_checks(data: dict[str, Any], module_key: str, kind: str) -> list[Check]:
    checks: list[Check] = []
    impacts = {"controlledEnable": controlled_disabled_impact(module_key, kind), **DATA_SWITCH_DISABLED_IMPACTS}
    for field, impact in impacts.items():
        if field not in data:
            continue
        actual, coerced = data_switch_value(data.get(field))
        checks.append(Check(f"数据开关：{field}", PASS, data_switch_actual(actual, coerced), "", impact))
    return checks


def data_config_checks(data: dict[str, Any], module_key: str, kind: str) -> list[Check]:
    if module_key not in DATA_MODULES:
        return []
    if not data:
        return [Check("数据接入配置", UNKNOWN, "数据配置不可读取", "检查组件数据配置")]
    access_type = str(data.get("type") or "").strip().upper()
    issues: list[str] = []
    if access_type not in {"STATIC", "DYNAMIC", "GIS"}:
        issues.append("接入方式未配置或不受支持")
    if access_type == "STATIC" and "staticData" in data and not isinstance(data.get("staticData"), list):
        issues.append("staticData 不是列表")
    if access_type == "DYNAMIC" and not configured(data.get("request")):
        issues.append("DYNAMIC 模式缺少 request")
    if access_type == "GIS":
        if not configured(data.get("serviceId")):
            issues.append("GIS 模式缺少 serviceId")
        if not configured(data.get("layerId")):
            issues.append("GIS 模式缺少 layerId")
    dependencies = (
        ("queryParamEnable", "queryParam"),
        ("dataFilterEnable", "dataFilter"),
        ("paramConverterEnable", "paramConverter"),
        ("fieldMapperEnable", "fieldMapper"),
    )
    for enabled_field, value_field in dependencies:
        enabled, _ = data_switch_value(data.get(enabled_field))
        if enabled and not configured(data.get(value_field)):
            issues.append(f"{enabled_field}=true 但 {value_field} 未配置")
    if issues:
        result = [Check("数据接入配置", FAIL, "；".join(issues), "按数据接入方式补齐关联配置")]
    else:
        result = [Check("数据接入配置", PASS, f"{access_type} 模式字段有效")]
    return [*result, *data_switch_impact_checks(data, module_key, kind)]


def find_style_value(
    groups: dict[str, dict[str, Any]], group_names: Iterable[str], field_names: Iterable[str]
) -> tuple[bool, Any]:
    normalized_groups = [normalize(item) for item in group_names]
    normalized_fields = [normalize(item) for item in field_names]
    for group_name in normalized_groups:
        fields = groups.get(group_name)
        if not fields:
            continue
        for field_name in normalized_fields:
            if field_name in fields:
                return True, fields[field_name]
    candidates: list[Any] = []
    for fields in groups.values():
        for field_name in normalized_fields:
            if field_name in fields:
                candidates.append(fields[field_name])
    if len(candidates) == 1:
        return True, candidates[0]
    return False, None


def module_identity(component: dict[str, Any], style: dict[str, Any]) -> tuple[str, str]:
    base = parse_json_object(component.get("base"))
    style_base = parse_json_object(style.get("base"))
    values = [
        style_base.get("moduleName"),
        component.get("componentCode"),
        base.get("code"),
        base.get("name"),
        style_base.get("moduleText"),
    ]
    display = next((str(item).strip() for item in values if str(item or "").strip()), "未识别")
    return display, " ".join(normalize(item) for item in values if item)


def component_kind(component: dict[str, Any], style: dict[str, Any]) -> tuple[str, str]:
    module, identity = module_identity(component, style)
    module_key = normalize(module)
    if "plane" in identity and plane_business_role(str(component.get("name") or "")) != "plane":
        return "行政网格图层", module
    if module_key in MODULE_KINDS:
        return MODULE_KINDS[module_key], module
    rules = [
        ("轨迹组件", ("trace", "trajectory", "轨迹")),
        ("标识定位组件", ("markmap", "标识定位")),
        ("几何查询图层组件", ("geometryquery", "几何查询")),
        ("遮罩图层组件", ("mask", "遮罩")),
        ("热力图层组件", ("heatmap", "热力")),
        ("点图层组件", ("point", "点图层")),
        ("线图层组件", ("line", "线图层")),
        ("面图层组件", ("plane", "polygon", "面图层")),
    ]
    for kind, aliases in rules:
        if any(alias in identity for alias in aliases):
            return kind, module
    return "其他组件", module


def boolean_check(
    groups: dict[str, dict[str, Any]],
    item: str,
    group_names: Iterable[str],
    field_names: Iterable[str],
    expected: bool,
    suggestion: str,
) -> Check:
    found, raw = find_style_value(groups, group_names, field_names)
    if not found:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    actual = bool_value(raw)
    if actual is None:
        return Check(item, FAIL, f"值不是有效开关：{markdown(raw)}", suggestion)
    if actual == expected:
        return Check(item, PASS, "已开启" if actual else "已关闭")
    return Check(item, FAIL, "已开启" if actual else "已关闭", suggestion)


def data_boolean_check(data: dict[str, Any], item: str, field: str, expected: bool, suggestion: str) -> Check:
    if field not in data:
        return Check(item, UNKNOWN, "数据配置中无此字段", "检查组件版本与数据配置结构")
    actual, coerced = data_switch_value(data.get(field))
    actual_text = data_switch_actual(actual, coerced)
    if actual == expected:
        return Check(item, PASS, actual_text)
    return Check(item, FAIL, actual_text, suggestion)


def configured_style_check(
    groups: dict[str, dict[str, Any]],
    item: str,
    group_names: Iterable[str],
    field_names: Iterable[str],
    suggestion: str,
) -> Check:
    found, raw = find_style_value(groups, group_names, field_names)
    if not found:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    return Check(item, PASS if configured(raw) else FAIL, "已配置" if configured(raw) else "未配置", suggestion)


def configured_nested_style_check(
    groups: dict[str, dict[str, Any]], item: str, group_name: str, field_name: str, nested_path: str, suggestion: str
) -> Check:
    found, raw = find_style_value(groups, (group_name,), (field_name,))
    if not found:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    present = has_nested_path(raw, nested_path)
    if present:
        current = parse_json_value(raw)
        for part in nested_path.split("."):
            if not isinstance(current, dict):
                current = None
                break
            current = current.get(part)
        present = configured(current)
    return Check(item, PASS if present else FAIL, "已配置" if present else "未配置", suggestion)


def style_array_check(
    groups: dict[str, dict[str, Any]], item: str, group_names: Iterable[str], field_names: Iterable[str], suggestion: str
) -> Check:
    found, raw = find_style_value(groups, group_names, field_names)
    if not found:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    valid = isinstance(raw, list) and bool(raw)
    return Check(item, PASS if valid else FAIL, f"已配置 {len(raw)} 项" if valid else "未配置", suggestion)


def positive_number_style_check(
    groups: dict[str, dict[str, Any]], item: str, group_names: Iterable[str], field_names: Iterable[str], suggestion: str
) -> Check:
    found, raw = find_style_value(groups, group_names, field_names)
    if not found:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    number = numeric_value(raw)
    valid = number is not None and number > 0
    return Check(item, PASS if valid else FAIL, "有效正数" if valid else "未配置有效正数", suggestion)


def any_boolean_enabled_check(
    groups: dict[str, dict[str, Any]], item: str, group_names: Iterable[str], field_names: Iterable[str], suggestion: str
) -> Check:
    found_values: list[bool] = []
    for field_name in field_names:
        found, raw = find_style_value(groups, group_names, (field_name,))
        if found:
            value = bool_value(raw)
            if value is None:
                return Check(item, FAIL, f"{field_name} 不是有效开关", suggestion)
            found_values.append(value)
    if not found_values:
        return Check(item, UNKNOWN, "未找到对应配置字段", "检查组件版本与配置模板字段是否发生变化")
    enabled = any(found_values)
    return Check(item, PASS if enabled else FAIL, "至少一项已开启" if enabled else "全部关闭", suggestion)


def data_configured_check(data: dict[str, Any], item: str, field: str, suggestion: str) -> Check:
    if field not in data:
        return Check(item, UNKNOWN, "数据配置中无此字段", "检查组件版本与数据配置结构")
    present = configured(data.get(field))
    return Check(item, PASS if present else FAIL, "已配置" if present else "未配置", suggestion)


def controlled_mode_check(data: dict[str, Any], expected: bool, suggestion: str) -> Check:
    return data_boolean_check(data, "受控模式", "controlledEnable", expected, suggestion)


def usage_check(component: dict[str, Any], groups: dict[str, dict[str, Any]]) -> Check:
    usage_id = component.get("compUsageId")
    usage_dic = parse_json_object(component.get("compUsageDic"))
    found, style_usage = find_style_value(groups, ("base",), ("usageId",))
    present = configured(usage_id) and str(usage_id) != "0"
    present = present or configured(usage_dic.get("name")) or (found and configured(style_usage))
    return Check("组件用途", PASS if present else FAIL, "已配置" if present else "未配置", "为组件选择明确的组件用途")


def base_checks(component: dict[str, Any], style: dict[str, Any], data: dict[str, Any], module: str) -> list[Check]:
    identity_ok = configured(component.get("id")) or configured(component.get("uid"))
    checks = [
        Check("组件标识", PASS if identity_ok else FAIL, "已配置" if identity_ok else "缺失", "补齐组件 ID/UID"),
        Check("组件类型", PASS if module != "未识别" else UNKNOWN, module, "检查组件基础信息"),
        Check("组件启用状态", FAIL if component.get("disabled") is True else PASS, "已禁用" if component.get("disabled") is True else "未禁用", "启用组件后再供场景使用"),
        Check("样式配置", PASS if style else UNKNOWN, "可读取" if style else "不可读取", "检查组件样式配置是否完整"),
        Check("数据配置", PASS if data else UNKNOWN, "可读取" if data else "不可读取", "检查组件数据配置是否完整"),
    ]
    return checks


def inspect_component(component: dict[str, Any]) -> ComponentReport:
    style = component_style(component)
    data = component_data(component)
    groups = style_groups(style)
    kind, module = component_kind(component, style)
    module_key = normalize(module)
    checks = base_checks(component, style, data, module)
    checks.extend(source_schema_checks(style, module))
    checks.extend(data_config_checks(data, module_key, kind))
    notes: list[str] = []

    if module_key in USAGE_MODULES:
        checks.append(usage_check(component, groups))

    if module_key == "aibot":
        checks.extend(
            [
                configured_nested_style_check(groups, "AI 服务地址", "developer", "code", "aiUrl", "配置可访问的 AI 服务地址"),
                configured_nested_style_check(groups, "AI API Key", "developer", "code", "apiKey", "配置 AI 服务 API Key"),
            ]
        )
        found, poi_configs = find_style_value(groups, ("otherConfig",), ("customScheme",))
        if not found:
            checks.append(Check("AI 兴趣点配置", UNKNOWN, "未找到配置字段", "检查组件版本与配置模板"))
        elif isinstance(poi_configs, list) and poi_configs:
            checks.append(Check("AI 兴趣点配置", PASS, f"已配置 {len(poi_configs)} 项"))
        else:
            checks.append(Check("AI 兴趣点配置", UNKNOWN, "未配置，仅 AI 兴趣点能力不可用", "需要 AI 兴趣点能力时选择至少一个配置"))

    elif module_key == "drawgeometry":
        checks.append(configured_style_check(groups, "默认绘制类型", ("commonConfig",), ("drawType",), "选择有效的默认绘制类型"))

    elif module_key == "editgeometry":
        checks.append(configured_style_check(groups, "默认编辑类型", ("config",), ("drawType",), "选择有效的默认编辑类型"))
        if "controlledEnable" not in data:
            checks.append(Check("受控模式", UNKNOWN, "数据配置中无此字段", "检查组件数据配置结构"))
        else:
            controlled, coerced = data_switch_value(data.get("controlledEnable"))
            actual = "业务侧受控调用" if controlled else "组件自行取数并可提交 GIS 编辑"
            if coerced:
                actual += "（原值无法识别，按关闭处理）"
            checks.append(Check("受控模式", PASS, actual))
            notes.append("图层要素编辑开启受控模式时由业务侧传入数据，且不会向后台提交编辑；关闭后使用数据面板配置并可提交 GIS 编辑。")

    elif module_key == "geometryquery":
        checks.append(data_configured_check(data, "矢量服务", "serviceId", "在数据配置中选择矢量服务"))

    elif module_key == "glowingpoint":
        checks.extend(
            [
                style_array_check(groups, "颜色方案", ("style",), ("colorScheme",), "配置至少一个荧光颜色方案"),
                positive_number_style_check(groups, "点位缩放", ("style",), ("scale",), "配置大于 0 的点位缩放值"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用荧光点图层"),
            ]
        )

    elif module_key == "heatmap":
        checks.extend(
            [
                configured_style_check(groups, "热力图类型", ("style",), ("type",), "选择热力图类型"),
                style_array_check(groups, "热力颜色方案", ("style",), ("color", "customScheme"), "配置至少一个热力颜色方案"),
                configured_style_check(groups, "X 字段", ("matchField",), ("xField",), "配置 X 坐标字段"),
                configured_style_check(groups, "Y 字段", ("matchField",), ("yField",), "配置 Y 坐标字段"),
                configured_style_check(groups, "权重字段", ("matchField",), ("vField", "valueField"), "配置热力权重字段"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用热力图层"),
            ]
        )

    elif module_key == "layertree":
        checks.extend(
            [
                configured_style_check(groups, "展开方向", ("config",), ("expandMethod",), "配置目录树展开方向"),
                positive_number_style_check(groups, "面板宽度", ("config",), ("panelWidth",), "配置大于 0 的面板宽度"),
                positive_number_style_check(groups, "面板高度", ("config",), ("panelHeight",), "配置大于 0 的面板高度"),
            ]
        )

    elif module_key == "trace":
        checks.extend(
            [
                controlled_mode_check(data, True, "在数据配置中开启受控模式，否则业务侧无法调用轨迹组件"),
                positive_number_style_check(groups, "播放时长", ("config",), ("playTime",), "配置大于 0 的轨迹播放时长"),
                configured_nested_style_check(groups, "轨迹对象类型", "developer", "code", "objectType", "配置轨迹对象类型"),
            ]
        )
        notes.append("轨迹组件只有开启受控模式后，业务侧才能调用。")

    elif module_key == "plane":
        checks.extend(
            [
                boolean_check(groups, "网格填充", ("style",), ("isFill", "fillEnable"), True, "开启网格填充"),
                boolean_check(groups, "显示边框", ("style",), ("showOutline", "borderEnable"), True, "开启边框显示"),
                boolean_check(groups, "选中效果填充", ("selected", "selectedStyle"), ("isFill", "selectedFillEnable"), True, "开启选中效果填充"),
                boolean_check(groups, "缩放到图层", ("other", "commonStyle", "commonConfig"), ("zoom", "zoomToLayer"), True, "开启缩放到图层"),
            ]
        )
        if kind == "行政网格图层":
            checks.extend(
                [
                    data_boolean_check(data, "受控模式", "controlledEnable", False, "行政网格图层应在数据配置中关闭受控模式"),
                    Check("接入方式", PASS if configured(data.get("type")) else FAIL, markdown(data.get("type")) if configured(data.get("type")) else "未配置", "配置 STATIC、DYNAMIC 或 GIS 接入方式"),
                    data_boolean_check(data, "查询参数", "queryParamEnable", True, "开启查询参数"),
                ]
            )
            notes.append("市、区、街道、社区、单元网格等行政网格图层应关闭受控模式，并配置接入方式及开启查询参数。")
        else:
            checks.append(controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用面图层"))
            notes.append("普通面图层需开启受控模式，业务侧才能调用。")

    elif module_key == "point":
        checks.extend(
            [
                boolean_check(groups, "视角聚焦", ("other", "commonStyle", "commonConfig"), ("zoom", "focusEnable"), True, "开启视角聚焦"),
                configured_style_check(groups, "点位图标", ("style",), ("symbolUrl", "iconUrl"), "配置点位图标"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用点图层"),
            ]
        )
        notes.append("点图层需开启受控模式，业务侧才能调用。")

    elif module_key == "line":
        checks.extend(
            [
                boolean_check(groups, "显示箭头", ("style",), ("showArrow", "arrowEnable"), True, "开启显示箭头"),
                boolean_check(groups, "标注样式", ("text", "labelStyle"), ("enable", "textEnable", "labelEnable"), True, "开启并配置标注样式"),
                boolean_check(groups, "选中样式", ("selectedStyle", "selected"), ("selectedEnable", "enable"), True, "开启选中样式"),
                boolean_check(groups, "缩放到图层", ("commonStyle", "other", "commonConfig"), ("zoom", "zoomToLayer"), True, "开启缩放到图层"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用线图层"),
            ]
        )
        notes.append("线图层需开启受控模式，业务侧才能调用。")

    elif module_key == "mask":
        checks.extend(
            [
                boolean_check(groups, "填充", ("style",), ("isFill", "fillEnable"), True, "开启填充"),
                boolean_check(groups, "显示边框", ("style",), ("showOutline", "borderEnable"), True, "开启边框显示"),
                boolean_check(groups, "缩放到图层", ("commonConfig", "commonStyle", "other"), ("zoom", "zoomToLayer"), True, "开启缩放到图层"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用遮罩图层"),
            ]
        )
        notes.append("遮罩图层需开启受控模式，业务侧才能调用。")

    elif module_key == "markmap":
        checks.extend(
            [
                configured_style_check(groups, "配置选择", ("commonConfig",), ("poiConfigId", "configId"), "选择可用的位置描述配置"),
                boolean_check(groups, "视角聚焦", ("commonConfig",), ("zoom", "focusEnable"), True, "开启视角聚焦"),
                boolean_check(groups, "返回单元网格编码", ("commonConfig",), ("cellCode", "returnCellCode"), True, "开启返回单元网格编码"),
                boolean_check(groups, "连续标注", ("commonConfig",), ("nextClick", "continuousMark"), True, "开启连续标注"),
                configured_style_check(groups, "图标", ("markStyle", "style"), ("symbolUrl", "iconUrl"), "配置标识定位图标"),
            ]
        )
        found, code = find_style_value(groups, ("developer",), ("code",))
        source = parse_json_object(code).get("dataSourceType") if found else None
        if source is None:
            checks.append(Check("PG 数据源", UNKNOWN, "未找到 dataSourceType", "在高级配置中确认使用 PG 数据源"))
        else:
            checks.append(Check("PG 数据源", PASS if str(source) == "1" else FAIL, "已使用 PG" if str(source) == "1" else f"dataSourceType={markdown(source)}", "将 dataSourceType 配置为 1（PG）"))

    elif module_key == "map":
        checks.append(configured_style_check(groups, "地图类型", ("mapConfig",), ("mapType",), "选择 2D、3D、Unity 或高德地图类型"))
        _, map_type = find_style_value(groups, ("mapConfig",), ("mapType",))
        map_type_value = normalize(map_type)
        if map_type_value == "2d":
            checks.extend(
                [
                    configured_style_check(groups, "资源包", ("mapConfig",), ("packId",), "选择二维地图资源包"),
                    configured_style_check(groups, "二维底图", ("mapConfig",), ("baseMap",), "选择二维底图"),
                    configured_style_check(groups, "二维地图引擎", ("mapConfig",), ("mapEngine",), "选择二维地图引擎"),
                ]
            )
            _, engine = find_style_value(groups, ("mapConfig",), ("mapEngine",))
            if normalize(engine) == "mapv26":
                checks.append(configured_style_check(groups, "MapV26 引擎地址", ("mapConfig",), ("mapv26EngineUrl",), "配置 MapV26 引擎地址"))
        elif map_type_value == "3d":
            checks.extend(
                [
                    configured_style_check(groups, "资源包", ("mapConfig",), ("packId",), "选择三维地图资源包"),
                    configured_style_check(groups, "三维底图", ("mapConfig",), ("baseMap3d",), "选择三维底图对象"),
                    configured_style_check(groups, "三维引擎配置", ("developer",), ("opt3d",), "配置三维引擎参数"),
                ]
            )
        elif map_type_value == "unity":
            checks.extend(
                [
                    configured_style_check(groups, "资源包", ("mapConfig",), ("packId",), "选择 Unity 地图资源包"),
                    configured_style_check(groups, "晶石服务地址", ("mapConfig",), ("unityServer",), "配置晶石服务地址"),
                    configured_style_check(groups, "Unity 引擎配置", ("developer",), ("optUnity",), "配置 Unity 引擎参数"),
                ]
            )
        elif map_type_value == "amap":
            checks.append(Check("高德地图模式", PASS, "使用组件源码内置加载配置"))
        else:
            checks.append(Check("地图类型专项配置", UNKNOWN, "无法识别地图类型", "检查 mapConfig.mapType"))
        found_center, get_center = find_style_value(groups, ("mapConfig",), ("getCenter",))
        if found_center and bool_value(get_center) is True:
            checks.extend(
                [
                    configured_style_check(groups, "初始中心 X", ("mapConfig",), ("X",), "配置初始中心 X"),
                    configured_style_check(groups, "初始中心 Y", ("mapConfig",), ("Y",), "配置初始中心 Y"),
                ]
            )

    elif module_key == "model":
        checks.extend(
            [
                configured_style_check(groups, "模型资源", ("style",), ("symbolUrl",), "配置模型资源"),
                positive_number_style_check(groups, "模型缩放", ("style",), ("scale",), "配置大于 0 的模型缩放值"),
                controlled_mode_check(data, True, "开启受控模式，否则业务侧无法调用模型图层"),
            ]
        )
        notes.append("模型图层开启受控模式后，业务侧才能传入模型数据。")

    elif module_key == "overviewmap":
        checks.extend(
            [
                positive_number_style_check(groups, "鹰眼宽度", ("config",), ("width",), "配置大于 0 的鹰眼宽度"),
                positive_number_style_check(groups, "鹰眼高度", ("config",), ("height",), "配置大于 0 的鹰眼高度"),
            ]
        )

    elif module_key == "pathplanning":
        checks.extend(
            [
                configured_style_check(groups, "路径平台", ("common",), ("apiType",), "选择高德或百度路径服务"),
                configured_style_check(groups, "路径服务密钥", ("common",), ("key",), "配置路径服务密钥"),
                configured_style_check(groups, "路径类型", ("common",), ("pathType",), "配置路径规划类型"),
                configured_style_check(groups, "底图坐标类型", ("common",), ("basemapType",), "配置底图坐标类型"),
            ]
        )

    elif module_key == "poisearch":
        found_poi, poi_configs = find_style_value(groups, ("poiTypeConfig",), ("customScheme",))
        found_layers, search_layers = find_style_value(groups, ("layerSearchConfig",), ("searchLayers",))
        source_count = (len(poi_configs) if isinstance(poi_configs, list) else 0) + (len(search_layers) if isinstance(search_layers, list) else 0)
        if not found_poi and not found_layers:
            checks.append(Check("搜索数据源", UNKNOWN, "未找到兴趣点或图层搜索配置字段", "检查组件版本与配置模板"))
        else:
            checks.append(Check("搜索数据源", PASS if source_count else FAIL, f"已配置 {source_count} 项" if source_count else "未配置", "至少配置一个兴趣点平台或图层搜索项"))
        checks.append(positive_number_style_check(groups, "查询条数", ("config",), ("limitCount",), "配置大于 0 的单次查询条数"))

    elif module_key == "quicklayer":
        checks.append(style_array_check(groups, "快捷图层项", ("quickLayerConfig",), ("customScheme",), "配置至少一个快捷图层"))

    elif module_key == "scalebar":
        checks.extend(
            [
                positive_number_style_check(groups, "控件宽度", ("config",), ("width",), "配置大于 0 的控件宽度"),
                positive_number_style_check(groups, "控件高度", ("config",), ("height",), "配置大于 0 的控件高度"),
                any_boolean_enabled_check(
                    groups,
                    "缩放信息显示项",
                    ("config",),
                    ("showZoomButton", "showZoomSlider", "showScaleText", "showZoomLevel"),
                    "至少开启一种缩放按钮、滑杆、比例尺文本或层级显示",
                ),
            ]
        )

    elif module_key == "servicepublish":
        found, code = find_style_value(groups, ("developer",), ("code",))
        code_obj = parse_json_object(code) if found else {}
        targets = ("serviceId", "gisServiceId", "gisServiceUrl")
        target_ok = any(configured(code_obj.get(field)) for field in targets)
        checks.append(Check("发布目标服务", PASS if target_ok else FAIL, "已配置" if target_ok else "未配置", "配置玄藏服务或 GIS 服务发布目标"))
        if bool_value(code_obj.get("registerEnable")) is True:
            register_ok = configured(code_obj.get("workSpaceName")) and configured(code_obj.get("dataStoreName"))
            checks.append(Check("发布后注册配置", PASS if register_ok else FAIL, "已配置" if register_ok else "未配置", "配置工作空间和数据存储名称"))

    elif module_key == "switchbar":
        checks.append(
            any_boolean_enabled_check(
                groups,
                "可切换地图类型",
                ("config",),
                ("map3DEnable", "mapUnityEnable"),
                "至少开启三维或 Unity 地图切换目标",
            )
        )

    elif module_key == "toolbar":
        found, tools = find_style_value(groups, ("baseConfig",), ("toolsEnabled",))
        if not found:
            checks.append(Check("工具项", UNKNOWN, "未找到工具项配置", "检查组件版本与配置模板"))
        elif not isinstance(tools, list) or not tools:
            checks.append(Check("工具项", FAIL, "未配置", "配置至少一个工具项"))
        else:
            enabled_count = sum(bool_value(item.get("value")) is True for item in tools if isinstance(item, dict))
            checks.append(Check("工具项", PASS if enabled_count else FAIL, f"已启用 {enabled_count}/{len(tools)} 项", "至少启用一个工具项"))

    elif module_key == "viewswitch":
        checks.extend(
            [
                positive_number_style_check(groups, "控件宽度", ("config",), ("width",), "配置大于 0 的控件宽度"),
                positive_number_style_check(groups, "控件高度", ("config",), ("height",), "配置大于 0 的控件高度"),
            ]
        )

    else:
        checks.append(Check("专项规则", UNKNOWN, "暂无该组件类型的专项规则", "结合组件用途和业务调用契约人工复核"))
        notes.append("已执行基础可用性检查；未知组件不会被直接判定为正常。")

    hidden = component.get("hidden") is True
    if hidden:
        notes.append("组件当前处于隐藏状态；这不一定是配置错误，但会影响场景中的直接显示。")
    return ComponentReport(
        component_id=str(component.get("id") or component.get("uid") or "-"),
        name=str(component.get("name") or "未命名组件"),
        module=module,
        kind=kind,
        checks=checks,
        notes=notes,
    )


def render_report(
    scene: dict[str, Any],
    detail: dict[str, Any],
    reports: list[ComponentReport],
    business_scene: str | None = None,
) -> str:
    info = parse_json_object(detail.get("info")) or scene
    business_audit = inspect_business_scene(reports, business_scene) if business_scene else None
    business_checks = business_audit.checks if business_audit else []
    component_checks = [check for report in reports for check in report.checks]
    all_checks = [*business_checks, *component_checks]
    failures = sum(check.status == FAIL for check in all_checks)
    unknowns = sum(check.status == UNKNOWN for check in all_checks)
    passes = sum(check.status == PASS for check in all_checks)
    if failures:
        overall = "存在异常"
    elif not reports:
        overall = "部分未检测"
    elif unknowns:
        overall = "部分未检测"
    else:
        overall = "正常"

    lines = [
        "# 玄藏场景组件配置检查报告",
        "",
        f"- 检查时间：{datetime.now().astimezone().isoformat(timespec='seconds')}",
        f"- 场景 ID：{markdown(info.get('id') or scene.get('id'))}",
        f"- 场景名称：{markdown(info.get('name') or scene.get('name'))}",
        f"- 场景 UID：{markdown(info.get('uid') or scene.get('uid'))}",
        f"- 场景类型：{markdown(info.get('kind') or scene.get('kind'))}",
        f"- 业务场景类型：{markdown(business_audit.label if business_audit else '未指定')}",
        f"- 地图类型：{markdown(info.get('mapType'))}",
        "- 检查方式：只读读取场景详情；未创建、更新或删除任何组件",
        f"- 规则基线：当前前端源码提取的 {len(COMPONENT_SCHEMAS)} 个 PC 组件配置模板及运行时关键约束",
        "",
        "## 总体结论",
        "",
        f"**{overall}**。共检查 {len(reports)} 个组件、{len(all_checks)} 个检查项；通过 {passes} 项，异常 {failures} 项，未检测 {unknowns} 项。",
        "",
        "| 组件 ID | 组件名称 | 识别类型 | 模块 | 结论 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for report in reports:
        lines.append(
            f"| {markdown(report.component_id)} | {markdown(report.name)} | {markdown(report.kind)} | {markdown(report.module)} | {report.status} |"
        )
    if not reports:
        lines.append("| - | - | - | - | 未检测：场景中没有可读取的组件 |")

    if business_audit:
        required_labels = "、".join(BUSINESS_COMPONENT_LABELS[role] for role in business_audit.required_roles)
        lines.extend(
            [
                "",
                "## 业务场景组件清单检查",
                "",
                f"- 业务场景：{business_audit.label}",
                f"- 必配组件：{required_labels}",
                "- 多余判定：已识别的业务组件不在必配清单中，或同一必配角色配置多个实例；地图组件作为运行基础设施不计为多余。",
                "",
                "| 检查项 | 结果 | 当前配置 | 说明/修复建议 |",
                "| --- | --- | --- | --- |",
            ]
        )
        for check in business_audit.checks:
            explanation = check.suggestion or check.impact or "-"
            lines.append(
                f"| {markdown(check.item)} | {check.status} | {markdown(check.actual)} | {markdown(explanation)} |"
            )

    lines.extend(["", "## 组件明细", ""])
    for report in reports:
        lines.extend(
            [
                f"### {markdown(report.name)}（{markdown(report.component_id)}）",
                "",
                f"识别为：{markdown(report.kind)}；模块：{markdown(report.module)}；结论：**{report.status}**。",
                "",
                "| 检查项 | 结果 | 当前配置 | 关闭/未配置时的功能影响 | 修复建议 |",
                "| --- | --- | --- | --- | --- |",
            ]
        )
        for check in report.checks:
            lines.append(
                f"| {markdown(check.item)} | {check.status} | {markdown(check.actual)} | {markdown(check.impact or '-')} | {markdown(check.suggestion or '-')} |"
            )
        if report.notes:
            lines.extend(["", *[f"- 说明：{note}" for note in report.notes]])
        lines.append("")

    lines.extend(
        [
            "## 判定说明",
            "",
            "- `通过`：接口返回的配置明确满足规则。",
            "- `异常`：接口返回的配置明确不满足规则，需要按建议修复。",
            "- `未检测`：配置字段缺失、组件版本结构未知或暂无专项规则，不能据此判定为正常。",
            "- 源码配置项审计覆盖每个已识别组件的全部功能字段；纯标签、标题和分隔线等 UI 元数据不计入检查项。",
            "- 每个源码布尔配置项及可读取的数据开关均单独列出关闭影响；开关关闭本身不一定异常，只有违反组件专项规则时才判为异常。",
            "- 业务场景清单检查与组件配置检查分别执行：组件存在不代表配置正常，组件配置正常也不能弥补必配组件缺失。",
            "- 轨迹、荧光点、热力、模型、普通面、点、线和遮罩图层只有开启受控模式后，业务侧才能传入数据调用；行政网格图层按约定应关闭受控模式。",
            "- 本报告检查配置完整性，不执行组件交互、地图渲染、数据库连通性或业务接口调用，因此这些运行时能力仍需在目标环境联调验证。",
        ]
    )
    return "\n".join(lines)


def check_scene(client: Client, scene_id: str, business_scene: str) -> str:
    scene, detail = resolve_scene(client, scene_id)
    reports = [inspect_component(component) for component in flatten_components(detail)]
    return render_report(scene, detail, reports, business_scene)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("check",), help="Read a scene and print a Markdown report")
    parser.add_argument("--base-url", required=True, help="Xuanzang service address; URL path must contain -api")
    parser.add_argument("--scene-id", required=True, help="Exact numeric scene ID or scene UID")
    parser.add_argument(
        "--business-scene",
        required=True,
        help="Business scene type, supporting unique fuzzy matching: 全行业采集, 执法, or 一网统管",
    )
    parser.add_argument(
        "--auth-stdin",
        action="store_true",
        help="Read one raw token from a JSON object on stdin; never put credentials in command arguments",
    )
    parser.add_argument("--timeout", type=int, default=DEFAULT_TIMEOUT)
    return parser


def main() -> int:
    args = build_parser().parse_args()
    try:
        auth = read_auth_stdin(args.auth_stdin)
        client = Client(normalize_root(args.base_url), args.timeout, **auth)
        print(check_scene(client, args.scene_id, args.business_scene))
        return 0
    except (XuanzangError, OSError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
