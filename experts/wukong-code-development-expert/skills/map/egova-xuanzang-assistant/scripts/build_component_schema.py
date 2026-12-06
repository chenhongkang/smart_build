#!/usr/bin/env python3
"""Build the portable Xuanzang component schema from frontend settings.json files."""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any


LABEL_NAME = re.compile(r"(?:label|lable)$|^midlabel\d*$|^splitline$|^textlabel\d*$|title$", re.IGNORECASE)
BOOLEAN_CONTROL_TYPES = {"z-switch", "z-checkbox"}

# These effects are derived from each component's settings, get-configs adapter,
# and runtime branches. Keep the registry exhaustive so a newly added switch
# cannot silently enter the portable audit schema without an impact statement.
SWITCH_DISABLED_IMPACTS = {
    "DrawGeometry.commonConfig.clear": "新一轮绘制开始时不会自动清除既有绘制元素，旧图形会继续保留。",
    "DrawGeometry.commonConfig.showMeasure": "绘制过程中不实时显示线长或面积。",
    "DrawGeometry.commonConfig.completeClearMeasureText": "绘制完成后测量文字不会自动清除，会继续保留在地图上。",
    "DrawGeometry.commonConfig.returnMeasureResult": "绘制完成回调不返回长度或面积测量结果。",
    "DrawGeometry.commonConfig.appendEnable": "使用非追加模式；开始新绘制时会清理或替换上一批绘制结果。",
    "DrawGeometry.commonConfig.showOptionButton": "绘制后的操作按钮不显示，用户无法从组件界面执行对应编辑、确认或删除操作。",
    "DrawGeometry.commonConfig.showTooltip": "绘制过程中不显示鼠标跟随操作提示。",
    "DrawGeometry.commonConfig.showArrow": "线绘制结果不显示方向箭头。",
    "EditGeometry.base.mode": "使用普通配置模式，专业版配置能力不启用。",
    "EditGeometry.config.drawButtonEnable": "新增绘制按钮不显示，用户无法从组件界面发起新增要素绘制。",
    "EditGeometry.addDrawPlaneStyle.isFill": "新增面要素不绘制内部填充，仅能看到其他已开启的边线效果。",
    "EditGeometry.planeStyle.isFill": "面要素不绘制内部填充，仅能看到其他已开启的边线效果。",
    "EditGeometry.planeStyle.showOutline": "面要素边框不显示，边框颜色和宽度配置不生效。",
    "EditGeometry.lineStyle.showArrow": "线要素不显示方向箭头。",
    "EditGeometry.lineStyle.showStartEndPoint": "线要素不显示起点和终点图标。",
    "EditGeometry.other.zoom": "加载或编辑要素时地图不会自动缩放到目标图层范围。",
    "HeatMap.base.mode": "使用普通配置模式，专业版配置能力不启用。",
    "HeatMap.style.adaptiveOpacityEnabled": "热力图不根据运行状态自适应透明度，使用固定透明度参数。",
    "HeatMap.style.autoStretchEnabled": "热力高度不自动拉伸，依赖手动配置的拉伸高度。",
    "HeatMap.style.zoom": "热力数据加载后地图不会自动缩放到热力图范围。",
    "HeatMap.legendStyle.legendEnabled": "热力图图例不显示，用户无法从图例识别颜色与数值关系。",
    "LayerTree.config.linkTool": "目录树以独立按钮运行，不接入工具栏联动入口。",
    "LayerTree.config.draggable": "目录树面板不能由用户拖动调整位置。",
    "LayerTree.layerPanelDefaultShowWrap.layerPanelDefaultShow": "场景打开时目录树面板默认收起，需用户手动展开。",
    "LayerTree.showNumberWrap.showNumber": "矢量图层节点不显示要素数量。",
    "Line.base.mode": "使用普通配置模式，专业版配置能力不启用。",
    "Line.style.enableClassify": "不按分类字段和分类方案渲染，所有线要素使用基础样式。",
    "Line.style.borderEnable": "线要素不显示外描边，描边颜色和宽度配置不生效。",
    "Line.style.showArrow": "线要素不显示方向箭头。",
    "Line.text.enable": "线要素标注不显示，文字字段和文字样式配置不生效。",
    "Line.text.textLevelShowEnabled": "标注不按地图层级控制显示范围。",
    "Line.selectedStyle.selectedEnable": "线要素被选中时不应用独立高亮样式。",
    "Line.commonStyle.zoom": "线数据加载或定位时地图不会自动缩放到图层范围。",
    "Map.mapConfig.getCenter": "不从当前地图姿态获取中心点，初始视角依赖已配置的中心点和层级。",
    "MarkMap.commonConfig.zoom": "完成标注后地图不会自动聚焦到标注位置。",
    "MarkMap.commonConfig.cellCode": "标注结果不查询和返回单元网格编码。",
    "MarkMap.commonConfig.nextClick": "完成一次标注后不继续监听下一次点击，需要重新触发标注。",
    "MarkMap.commonConfig.callbackWithAddressAndCell": "地址和网格信息按普通异步流程处理，回调不保证等待地址与网格信息同时完成。",
    "Mask.base.defaultShow": "场景初始化时遮罩默认隐藏，需通过后续交互或业务调用显示。",
    "Mask.style.isFill": "遮罩区域不绘制填充，填充颜色和透明度配置不生效。",
    "Mask.style.showOutline": "遮罩边框不显示，边框颜色和宽度配置不生效。",
    "Mask.commonConfig.zoom": "遮罩加载后地图不会自动缩放到遮罩范围。",
    "Model.textLabel.enableText": "模型标签不显示，匹配字段和文字样式配置不生效。",
    "Model.other.zoom": "模型数据加载后地图不会自动缩放到模型范围。",
    "Plane.base.mode": "使用普通配置模式，专业版配置能力不启用。",
    "Plane.style.isFill": "面要素内部不填充，填充颜色、纹理和透明度配置不生效。",
    "Plane.style.showOutline": "面要素边框不显示，边框颜色、线型和宽度配置不生效。",
    "Plane.text.enable": "网格或面名称不显示，文字字段和文字样式配置不生效。",
    "Plane.text.textBackgroundEnable": "面名称不显示文字背景板。",
    "Plane.text.showTextHalo": "面名称不显示文字描边或光晕。",
    "Plane.text.textLevelShowEnabled": "面名称不按地图层级控制显示范围。",
    "Plane.selected.isFill": "选中面要素时不显示选中填充效果。",
    "Plane.selected.showText": "选中面要素时不显示选中名称。",
    "Plane.selected.textBackgroundEnable": "选中名称不显示文字背景板。",
    "Plane.selected.heightDynamicEffect": "选中面要素时不执行上浮动态效果。",
    "Plane.special.enable": "特殊区域高亮逻辑不启用，特殊区域规则及样式不生效。",
    "Plane.special.isFill": "特殊区域不显示独立填充效果。",
    "Plane.special.textEnable": "特殊区域名称不显示。",
    "Plane.other.zoom": "面数据加载后地图不会自动缩放到图层范围。",
    "Plane.other.disabledClick": "不会禁用点击，面图层仍响应点击与选中交互。",
    "PoiSearch.config.showPanel": "场景初始化时兴趣点搜索面板默认隐藏。",
    "PoiSearch.config.regionEnable": "搜索结果不补充区划、街道、社区和单元网格等区域信息。",
    "PoiSearch.poiResultConfig.resultTagEnable": "搜索结果列表不显示结果标签。",
    "PoiSearch.poiTypeConfig.poiTypeEnable": "不显示兴趣点分类选择入口，查询使用当前默认数据源。",
    "PoiSearch.poiTypeConfig.regionSearchEnable": "查询请求不携带多边形范围，搜索结果不受绘制区域约束。",
    "PoiSearch.poiTypeConfig.mapExtentFilter": "查询不按当前地图可视范围过滤，可能返回视野外结果。",
    "PoiSearch.poiTypeConfig.clickResultsClosePanelEnable": "点击搜索结果后结果面板保持打开。",
    "PoiSearch.poiTypeConfig.autoFoldEnable": "搜索栏不会在空闲时自动折叠。",
    "Point.base.mode": "使用普通配置模式，专业版配置能力不启用。",
    "Point.style.enableClassify": "不按分类字段和分类方案渲染，所有点位使用基础样式。",
    "Point.cluster.clusterEnabled": "点位不聚合，密集区域会逐个绘制全部点位。",
    "Point.textLabel.enableText": "点位标注不显示，文字字段和文字样式配置不生效。",
    "Point.other.zoom": "点数据加载或定位时地图不会自动聚焦到点图层。",
    "Point.other.textBackground": "普通点位文字不显示背景板。",
    "Point.other.borderShow": "普通点位符号不显示边框。",
    "Point.other.clusterTextBackground": "聚合点文字不显示背景板。",
    "Point.other.clusterBorderShow": "聚合点符号不显示边框。",
    "QuickLayer.config.linkTool": "快捷图层以独立入口运行，不与工具栏联动。",
    "ScaleBar.config.showZoomButton": "不显示地图放大和缩小按钮。",
    "ScaleBar.config.showZoomSlider": "不显示地图缩放滑动条。",
    "ScaleBar.config.showScaleText": "不显示比例尺文本和比例尺面板。",
    "ScaleBar.config.showZoomLevel": "不显示当前地图层级。",
    "SwitchBar.config.map3DEnable": "地图切换组件不提供三维地图入口。",
    "SwitchBar.config.mapUnityEnable": "地图切换组件不提供晶石（Unity）地图入口。",
    "ToolBar.baseConfig.open": "工具栏初始化时保持收起，用户需手动展开。",
    "Trace.keyPointconfig.enable": "轨迹关键点列表不显示，无法从列表查看或定位关键点。",
    "Trace.developer.arrow": "轨迹线不显示行进方向箭头。",
}


def configured(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, dict)):
        return bool(value)
    return True


def value_kind(value: Any) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "boolean"
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return "number"
    if isinstance(value, str):
        return "string"
    if isinstance(value, list):
        return "array"
    if isinstance(value, dict):
        return "object"
    return type(value).__name__


def nested_paths(value: Any, prefix: str = "") -> list[str]:
    paths: list[str] = []
    if isinstance(value, dict):
        for key, child in value.items():
            path = f"{prefix}.{key}" if prefix else str(key)
            if isinstance(child, dict):
                paths.extend(nested_paths(child, path))
            elif isinstance(child, list) and child and isinstance(child[0], dict):
                paths.extend(nested_paths(child[0], f"{path}[]"))
            else:
                paths.append(path)
    return paths


def field_label(group: dict[str, Any], item: dict[str, Any], index: int) -> str:
    direct = str(item.get("displayName") or "").strip()
    if direct:
        return direct
    values = group.get("value") if isinstance(group.get("value"), list) else []
    field_name = str(item.get("name") or "")
    label_name = f"{field_name}label".lower()
    for candidate in values:
        if not isinstance(candidate, dict):
            continue
        if str(candidate.get("name") or "").lower() == label_name:
            label = str(candidate.get("displayName") or "").strip()
            if label:
                return label
    if index > 0 and isinstance(values[index - 1], dict) and values[index - 1].get("type") == "z-label":
        label = str(values[index - 1].get("displayName") or "").strip()
        if label:
            return label
    group_label = str(group.get("displayName") or "").strip()
    return group_label or field_name


def runtime_sources(source_root: Path, settings_path: Path, field_name: str) -> list[str]:
    component_root = settings_path.parent.parent
    pattern = re.compile(rf"\b{re.escape(field_name)}\b")
    matches: list[str] = [settings_path.relative_to(source_root).as_posix()]
    for source_path in sorted(component_root.rglob("*")):
        if not source_path.is_file() or source_path == settings_path:
            continue
        if source_path.suffix.lower() not in {".js", ".jsx", ".ts", ".tsx", ".vue"}:
            continue
        try:
            source = source_path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError):
            continue
        if pattern.search(source):
            matches.append(source_path.relative_to(source_root).as_posix())
    return matches


def compact_field(
    item: dict[str, Any], label: str, disabled_impact: str | None = None, impact_sources: list[str] | None = None
) -> dict[str, Any]:
    value = item.get("value")
    field: dict[str, Any] = {
        "type": item.get("type") or "unknown",
        "label": label,
        "defaultKind": value_kind(value),
        "defaultConfigured": configured(value),
    }
    if disabled_impact is not None:
        field["disabledImpact"] = disabled_impact
        field["impactSources"] = impact_sources or []
    options = item.get("options")
    if isinstance(options, list):
        allowed = [option.get("value") for option in options if isinstance(option, dict) and "value" in option]
        if allowed:
            field["options"] = allowed
    props = item.get("props")
    if isinstance(props, dict):
        limits = {key: props[key] for key in ("min", "max", "step") if key in props}
        if limits:
            field["limits"] = limits
    relation = item.get("relation")
    if isinstance(relation, dict):
        field["conditional"] = True
    map_types = item.get("mapType")
    if isinstance(map_types, str) and map_types.strip():
        field["mapTypes"] = [part.strip() for part in map_types.split(",") if part.strip()]
    object_paths = nested_paths(value)
    if object_paths:
        field["objectPaths"] = object_paths
    if isinstance(value, list) and value and all(isinstance(row, dict) for row in value):
        common_keys = set(value[0])
        for row in value[1:]:
            common_keys.intersection_update(row)
        field["itemKeys"] = sorted(str(key) for key in common_keys)
    return field


def build(source_root: Path) -> dict[str, Any]:
    pc_root = source_root / "packages" / "libs" / "src" / "pc"
    if not pc_root.is_dir():
        raise SystemExit(f"PC component source directory does not exist: {pc_root}")
    components: dict[str, Any] = {}
    for settings_path in sorted(pc_root.glob("*/config/settings.json")):
        payload = json.loads(settings_path.read_text(encoding="utf-8"))
        base = payload.get("base") or {}
        module_name = str(base.get("moduleName") or "").strip()
        if not module_name:
            raise SystemExit(f"Missing base.moduleName: {settings_path}")
        groups: dict[str, Any] = {}
        for group in payload.get("configuration") or []:
            if not isinstance(group, dict):
                continue
            group_name = str(group.get("name") or "").strip()
            if not group_name:
                continue
            fields: dict[str, Any] = {}
            for index, item in enumerate(group.get("value") or []):
                if not isinstance(item, dict):
                    continue
                name = str(item.get("name") or "").strip()
                if not name or item.get("type") == "z-label" or LABEL_NAME.search(name):
                    continue
                key = f"{module_name}.{group_name}.{name}"
                impact = SWITCH_DISABLED_IMPACTS.get(key)
                if item.get("type") in BOOLEAN_CONTROL_TYPES and not impact:
                    raise SystemExit(f"Missing disabled-impact rule for source switch: {key}")
                sources = runtime_sources(source_root, settings_path, name) if impact else None
                fields[name] = compact_field(item, field_label(group, item, index), impact, sources)
            if fields:
                groups[group_name] = fields
        components[module_name] = {
            "moduleText": base.get("moduleText") or module_name,
            "version": base.get("version"),
            "category": base.get("category"),
            "mapType": base.get("type"),
            "source": settings_path.relative_to(source_root).as_posix(),
            "groups": groups,
        }
    return {
        "schemaVersion": 2,
        "sourceRoot": "packages/libs/src/pc",
        "componentCount": len(components),
        "switchImpactCount": len(SWITCH_DISABLED_IMPACTS),
        "components": components,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-root", type=Path, required=True, help="Frontend repository root")
    parser.add_argument("--output", type=Path, required=True, help="Destination component-schema.json")
    args = parser.parse_args()
    payload = build(args.source_root.resolve())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {payload['componentCount']} component schemas to {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
