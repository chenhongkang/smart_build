#!/usr/bin/env python3
"""Preflight and create Xuanzang projects through bearer-authenticated HTTP APIs."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen


SYSTEM_CATEGORY_CODE = "0006"
RESOURCE_PACK_CATEGORY_TYPE = "RESOURCE_PACK"
DEFAULT_TIMEOUT = 30
FIXED_APP_ID = "gis"


class XuanzangError(RuntimeError):
    pass


def compact_json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def unwrap(payload: Any) -> Any:
    if isinstance(payload, dict):
        if payload.get("hasError"):
            raise XuanzangError(str(payload.get("message") or "Xuanzang API returned an error"))
        if "result" in payload:
            return payload["result"]
    return payload


def normalize_root(url: str) -> str:
    parsed = urlsplit(url.strip())
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise XuanzangError("The Xuanzang service address must be an absolute HTTP(S) URL")
    if "-api" not in parsed.path.lower():
        raise XuanzangError("The Xuanzang service address path must contain '-api'")
    if parsed.query or parsed.fragment:
        raise XuanzangError("The Xuanzang service address must not contain a query string or fragment")
    return urlunsplit((parsed.scheme, parsed.netloc, parsed.path.rstrip("/") + "/", "", ""))


def read_auth_stdin(enabled: bool) -> dict[str, str]:
    if not enabled:
        return {}
    try:
        payload = json.load(sys.stdin)
    except (json.JSONDecodeError, OSError) as exc:
        raise XuanzangError("Authentication stdin must be one valid JSON object") from exc
    if not isinstance(payload, dict):
        raise XuanzangError("Authentication stdin must be a JSON object")
    token = str(payload.get("token") or "").strip()
    if not token:
        raise XuanzangError("Authentication stdin must contain a nonempty token")
    return {"token": token}


class Client:
    def __init__(self, api_base: str, timeout: int, token: str = ""):
        self.api_base = normalize_root(api_base)
        self.timeout = timeout
        token = token.strip() or os.environ.get("XUANZANG_TOKEN", "").strip()
        if token.lower().startswith("bearer "):
            token = token.split(None, 1)[1].strip()
        if not token:
            raise XuanzangError("Provide a token with --auth-stdin or XUANZANG_TOKEN")
        self.authorization = f"bearer {token}"

    def request(self, method: str, endpoint: str, body: Any | None = None) -> Any:
        url = urljoin(self.api_base, endpoint.lstrip("/"))
        headers = {
            "accept": "application/json",
            "app-id": FIXED_APP_ID,
            "x-authorization": self.authorization,
            "user-agent": "egova-xuanzang-assistant/1.0",
        }
        data = None
        if body is not None:
            data = compact_json(body).encode("utf-8")
            headers["Content-Type"] = "application/json"
        request = Request(url, data=data, headers=headers, method=method.upper())
        try:
            with urlopen(request, timeout=self.timeout) as response:
                raw = response.read().decode("utf-8")
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:500]
            raise XuanzangError(f"Xuanzang API HTTP {exc.code} at {urlsplit(url).path}: {detail}") from exc
        except (URLError, TimeoutError) as exc:
            raise XuanzangError(f"Cannot reach Xuanzang API {urlsplit(url).scheme}://{urlsplit(url).netloc}: {exc}") from exc
        try:
            return json.loads(raw)
        except json.JSONDecodeError as exc:
            raise XuanzangError(f"Xuanzang API returned non-JSON at {urlsplit(url).path}") from exc


def normalize_region_name(value: str) -> str:
    return re.sub(r"[\s/]", "", value)


def resolve_region(region_data: dict[str, Any], requested: str) -> dict[str, Any]:
    provinces = region_data.get("province") or []
    cities = region_data.get("city") or []
    districts = region_data.get("district") or []
    province_by_code = {(item.get("code") or item.get("provinceCode")): item for item in provinces}
    city_by_code = {(item.get("code") or item.get("cityCode")): item for item in cities}
    candidates: list[dict[str, Any]] = []
    for city in cities:
        province = province_by_code.get(city.get("provinceCode"))
        if province:
            candidates.append({"province": province, "city": city, "district": None})
    for district in districts:
        city = city_by_code.get(district.get("cityCode"))
        province = province_by_code.get(city.get("provinceCode")) if city else None
        if province and city:
            candidates.append({"province": province, "city": city, "district": district})
    target = normalize_region_name(requested)
    matches = []
    for candidate in candidates:
        parts = [candidate["province"]["name"], candidate["city"]["name"]]
        if candidate["district"]:
            parts.append(candidate["district"]["name"])
        if normalize_region_name("/".join(parts)) == target:
            leaf = candidate["district"] or candidate["city"]
            matches.append(
                {
                    "areaName": "/".join(parts),
                    "areaCode": str(leaf.get("code") or leaf.get("cityCode")),
                    "areaType": 2 if candidate["district"] else 1,
                    "coordExtent": candidate["province"].get("coordExtent") or leaf.get("coordExtent") or "",
                }
            )
    unique = {compact_json(item): item for item in matches}
    if len(unique) != 1:
        raise XuanzangError(f"Region must resolve uniquely at province/city level or deeper: {requested!r} (matches={len(unique)})")
    result = next(iter(unique.values()))
    if not result["areaCode"] or not result["coordExtent"]:
        raise XuanzangError(f"Resolved region lacks code or extent: {requested!r}")
    return result


def query_projects(client: Client, condition: dict[str, Any]) -> list[dict[str, Any]]:
    body = {
        "condition": condition,
        "paging": {"pageIndex": 1, "pageSize": 1000},
        "sorts": [{"mode": "Descending", "fields": ["display_order"]}],
    }
    result = unwrap(client.request("POST", "/unity/gis/pack/queryresourcepacklist", body))
    if not isinstance(result, list):
        raise XuanzangError("Project query result is not a list")
    return result


def flatten_groups(payload: Any) -> list[dict[str, str]]:
    if not isinstance(payload, (list, dict)):
        raise XuanzangError("Project group result is not a list or object")
    pending = list(payload) if isinstance(payload, list) else [payload]
    groups: list[dict[str, str]] = []
    while pending:
        item = pending.pop(0)
        if not isinstance(item, dict):
            continue
        code = str(item.get("code") or item.get("value") or "").strip()
        name = str(item.get("name") or item.get("text") or "").strip()
        if code and name:
            groups.append({"code": code, "name": name})
        children = item.get("children")
        if isinstance(children, list):
            pending.extend(children)
    return groups


def query_groups(client: Client) -> list[dict[str, str]]:
    body = {
        "condition": {"type": RESOURCE_PACK_CATEGORY_TYPE, "treeType": "1"},
        "sorts": [{"mode": "Descending", "fields": ["create_time"]}],
    }
    groups = flatten_groups(unwrap(client.request("POST", "/unity/gis/category/tree", body)))
    if not groups:
        raise XuanzangError("The live Xuanzang service returned no project groups")
    return groups


def group_choices(groups: list[dict[str, str]]) -> list[dict[str, str]]:
    return sorted(groups, key=lambda item: (item["name"], item["code"]))


def list_group_choices(client: Client) -> dict[str, Any]:
    groups = [
        {**item, "isDefault": item["code"] == SYSTEM_CATEGORY_CODE}
        for item in group_choices(query_groups(client))
    ]
    default_group = next((item for item in groups if item["isDefault"]), None)
    return {
        "apiBase": client.api_base,
        "defaultGroupCode": SYSTEM_CATEGORY_CODE,
        "defaultAvailable": default_group is not None,
        "defaultGroup": default_group,
        "groups": groups,
    }


def resolve_group(groups: list[dict[str, str]], requested: str) -> dict[str, str]:
    selector = requested.strip()
    if not selector:
        raise XuanzangError("Project group cannot be empty")
    code_matches = [item for item in groups if item["code"] == selector]
    if len(code_matches) == 1:
        return code_matches[0]
    if len(code_matches) > 1:
        raise XuanzangError(f"Project group code is ambiguous: {selector!r}")
    name_matches = [item for item in groups if item["name"] == selector]
    if len(name_matches) == 1:
        return name_matches[0]
    choices = compact_json(group_choices(groups))
    if len(name_matches) > 1:
        raise XuanzangError(f"Project group name is ambiguous: {selector!r}; use an exact code from {choices}")
    raise XuanzangError(f"Project group was not found: {selector!r}; live choices={choices}")


def preflight(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    groups = query_groups(client)
    if args.group is not None:
        group_selector = args.group
    elif args.category_code is not None:
        group_selector = args.category_code
    else:
        group_selector = SYSTEM_CATEGORY_CODE
    group = resolve_group(groups, group_selector)
    region_payload = unwrap(client.request("GET", "/unity/gis/resource-manager/getallregioninfo"))
    if not isinstance(region_payload, dict):
        raise XuanzangError("Region dictionary result is not an object")
    region = resolve_region(region_payload, args.region)
    srs_payload = unwrap(client.request("GET", "/unity/gis/resource-manager/getsrsdiclist"))
    if not isinstance(srs_payload, list):
        raise XuanzangError("SRS dictionary result is not a list")
    srs = next((item for item in srs_payload if int(item.get("wkid", -1)) == args.wkid), None)
    if not srs:
        raise XuanzangError(f"WKID {args.wkid} is not present in the live SRS dictionary")
    projects = query_projects(client, {"name": args.name, "categoryCode": group["code"]})
    duplicates = [
        {"id": item.get("id"), "uid": item.get("uid"), "name": item.get("name")}
        for item in projects
        if item.get("name") == args.name
    ]
    return {
        "apiBase": client.api_base,
        "categoryCode": group["code"],
        "group": group,
        "name": args.name,
        "description": args.description,
        "region": region,
        "wkid2d": args.wkid,
        "srsName": srs.get("name"),
        "webglEnable": 1 if args.webgl else 0,
        "exactDuplicates": duplicates,
    }


def create_project(client: Client, args: argparse.Namespace) -> dict[str, Any]:
    if args.confirm_project_name != args.name:
        raise XuanzangError("--confirm-project-name must exactly match --name")
    state = preflight(client, args)
    if state["exactDuplicates"]:
        raise XuanzangError(f"Exact same-name project already exists: {compact_json(state['exactDuplicates'])}")
    region = state["region"]
    payload = {
        "name": args.name,
        "projectDesc": args.description,
        "categoryCode": state["group"]["code"],
        "areaCode": region["areaCode"],
        "areaName": region["areaName"],
        "areaType": region["areaType"],
        "coordExtent": region["coordExtent"],
        "webglEnable": state["webglEnable"],
        "wkid2d": args.wkid,
    }
    created = unwrap(client.request("POST", "/unity/gis/pack/postresourcepack", payload))
    try:
        project_id = int(created)
    except (TypeError, ValueError) as exc:
        raise XuanzangError(f"Create response did not contain a numeric project ID: {created!r}") from exc
    matches = query_projects(client, {"id": project_id, "categoryCode": state["group"]["code"]})
    if len(matches) != 1:
        raise XuanzangError(f"Post-create verification expected one project for ID {project_id}, got {len(matches)}")
    project = matches[0]
    expected = {
        "id": project_id,
        "name": args.name,
        "categoryCode": state["group"]["code"],
        "areaCode": region["areaCode"],
        "areaName": region["areaName"],
        "areaType": region["areaType"],
        "wkid2d": args.wkid,
        "webglEnable": state["webglEnable"],
    }
    mismatches = {key: {"expected": value, "actual": project.get(key)} for key, value in expected.items() if project.get(key) != value}
    if mismatches:
        raise XuanzangError(f"Post-create verification mismatched fields: {compact_json(mismatches)}")
    return {
        "created": True,
        "verified": True,
        "group": state["group"],
        "project": {**expected, "uid": project.get("uid"), "projectDesc": project.get("projectDesc")},
    }


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("list-groups", "inspect", "create"))
    parser.add_argument("--base-url", required=True, help="Xuanzang service address; URL path must contain -api")
    parser.add_argument("--name", help="Exact project name; required for inspect/create")
    parser.add_argument("--region", help="Province/city[/district]; required for inspect/create")
    parser.add_argument("--wkid", type=int, help="2D EPSG/WKID; required for inspect/create")
    parser.add_argument("--description", default="", help="Optional project description")
    parser.add_argument("--webgl", action="store_true", help="Enable WebGL maps; disabled by default")
    parser.add_argument(
        "--group",
        help=f"Exact live project-group code or name; defaults to system group code {SYSTEM_CATEGORY_CODE}",
    )
    parser.add_argument("--category-code", help=argparse.SUPPRESS)
    parser.add_argument("--confirm-project-name", help="Required for create and must exactly match --name")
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
        if args.command != "list-groups":
            missing = [option for option in ("name", "region", "wkid") if getattr(args, option) is None]
            if missing:
                raise XuanzangError(f"{args.command} requires: " + ", ".join(f"--{item}" for item in missing))
            args.name = args.name.strip()
            args.region = args.region.strip()
            if not args.name:
                raise XuanzangError("Project name cannot be empty")
            if not args.region:
                raise XuanzangError("Project region cannot be empty")
        if args.group is not None:
            args.group = args.group.strip()
        if args.category_code is not None:
            args.category_code = args.category_code.strip()
        if args.group is not None and args.category_code is not None:
            raise XuanzangError("Use --group only; it cannot be combined with legacy --category-code")
        api_base = normalize_root(args.base_url)
        auth = read_auth_stdin(args.auth_stdin)
        client = Client(api_base, args.timeout, **auth)
        if args.command == "list-groups":
            result = list_group_choices(client)
        elif args.command == "inspect":
            result = preflight(client, args)
        else:
            result = create_project(client, args)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except XuanzangError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
