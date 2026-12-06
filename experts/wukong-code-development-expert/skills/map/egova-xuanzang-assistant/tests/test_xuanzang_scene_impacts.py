import contextlib
import importlib.util
import io
import json
import pathlib
import sys
import unittest


SKILL_ROOT = pathlib.Path(__file__).parents[1]
SCRIPTS = SKILL_ROOT / "scripts"
sys.path.insert(0, str(SCRIPTS))
SPEC = importlib.util.spec_from_file_location("xuanzang_scene", SCRIPTS / "xuanzang_scene.py")
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
sys.modules[SPEC.name] = MODULE
SPEC.loader.exec_module(MODULE)


class ImpactSchemaTests(unittest.TestCase):
    def test_every_source_switch_has_complete_impact_metadata(self):
        payload = json.loads((SKILL_ROOT / "references" / "component-schema.json").read_text(encoding="utf-8"))
        switches = []
        for component in payload["components"].values():
            for fields in component["groups"].values():
                switches.extend(field for field in fields.values() if field["type"] in {"z-switch", "z-checkbox"})
        self.assertEqual(payload["schemaVersion"], 2)
        self.assertEqual(payload["switchImpactCount"], len(switches))
        self.assertGreater(len(switches), 0)
        for field in switches:
            self.assertTrue(field["label"])
            self.assertTrue(field["disabledImpact"])
            self.assertTrue(field["impactSources"])

    def test_source_checks_emit_one_row_per_switch(self):
        style = {
            "configuration": [
                {
                    "name": "config",
                    "value": [
                        {"name": "showZoomButton", "type": "z-checkbox", "value": True},
                        {"name": "showZoomSlider", "type": "z-checkbox", "value": False},
                        {"name": "showScaleText", "type": "z-checkbox", "value": False},
                        {"name": "showZoomLevel", "type": "z-checkbox", "value": False},
                    ],
                }
            ]
        }
        checks = MODULE.source_schema_checks(style, "ScaleBar")
        switch_checks = [item for item in checks if item.item.startswith("配置开关：")]
        self.assertEqual(len(switch_checks), 4)
        scale_text = next(item for item in switch_checks if "showScaleText" in item.item)
        self.assertEqual(scale_text.status, MODULE.PASS)
        self.assertEqual(scale_text.actual, "已关闭")
        self.assertIn("比例尺", scale_text.impact)

    def test_source_checks_omit_source_coverage_row(self):
        checks = MODULE.source_schema_checks({}, "ScaleBar")
        self.assertNotIn("源码配置项覆盖", [item.item for item in checks])

    def test_map_component_checks_2d_basemap_detail(self):
        style = {
            "configuration": [
                {
                    "name": "mapConfig",
                    "value": [
                        {"name": "mapType", "value": "2d"},
                        {"name": "packId", "value": "pack-1"},
                        {"name": "baseMap", "type": "z-style-template-select", "value": "invalid"},
                        {"name": "mapEngine", "value": "openlayers"},
                    ],
                }
            ]
        }
        component = {
            "id": "map-1",
            "componentCode": "Map",
            "style": json.dumps(style, ensure_ascii=False),
            "data": "{}",
        }
        report = MODULE.inspect_component(component)
        self.assertIn("二维底图", [item.item for item in report.checks])
        report_text = "\n".join(f"{item.item} {item.actual} {item.suggestion}" for item in report.checks)
        self.assertIn("baseMap", report_text)

    def test_style_group_field_name_wins_over_later_display_alias(self):
        style = {
            "configuration": [
                {
                    "name": "mapConfig",
                    "value": [
                        {"name": "mapType", "value": "2d"},
                        {"name": "packId", "value": "666"},
                        {"name": "baseMap", "displayName": "baseMap", "value": "123"},
                        {"name": "baseMap3d", "displayName": "baseMap", "value": ""},
                        {"name": "mapEngine", "value": "mapv25"},
                    ],
                }
            ]
        }
        groups = MODULE.style_groups(style)
        found, base_map = MODULE.find_style_value(groups, ("mapConfig",), ("baseMap",))
        self.assertTrue(found)
        self.assertEqual(base_map, "123")

        component = {
            "id": "map-1",
            "componentCode": "Map",
            "style": json.dumps(style, ensure_ascii=False),
            "data": "{}",
        }
        report = MODULE.inspect_component(component)
        base_map_check = next(item for item in report.checks if item.item == "二维底图")
        self.assertEqual(base_map_check.status, MODULE.PASS)
        self.assertEqual(base_map_check.actual, "已配置")

    def test_map_2d_opt_ignores_optional_multi_map_fields(self):
        style = {
            "configuration": [
                {
                    "name": "mapConfig",
                    "value": [{"name": "mapType", "type": "z-select", "value": "2d"}],
                },
                {
                    "name": "developer",
                    "value": [{"name": "opt", "type": "z-editor", "value": {"context": {}}}],
                },
            ]
        }
        checks = MODULE.source_schema_checks(style, "Map")
        validity = next(item for item in checks if item.item == "配置值类型与范围")
        self.assertEqual(validity.status, MODULE.PASS)
        self.assertNotIn("multiMapEnable", validity.actual)
        self.assertNotIn("standardWmsAppendWorkspace", validity.actual)

    def test_data_switches_explain_disabled_effects(self):
        checks = MODULE.data_switch_impact_checks(
            {"controlledEnable": False, "queryParamEnable": False, "fieldMapperEnable": True},
            "trace",
            "轨迹组件",
        )
        self.assertEqual(len(checks), 3)
        controlled = next(item for item in checks if item.item.endswith("controlledEnable"))
        self.assertEqual(controlled.status, MODULE.PASS)
        self.assertEqual(controlled.actual, "已关闭")
        self.assertIn("业务侧", controlled.impact)

    def test_invalid_data_switch_is_reported_as_disabled(self):
        checks = MODULE.data_switch_impact_checks(
            {"controlledEnable": "unexpected", "queryParamEnable": {}},
            "trace",
            "轨迹组件",
        )
        self.assertEqual(len(checks), 2)
        self.assertTrue(all(item.status == MODULE.PASS for item in checks))
        self.assertTrue(all(item.actual == "已关闭（原值无法识别，按关闭处理）" for item in checks))

    def test_invalid_data_switch_uses_disabled_state_in_semantic_rules(self):
        data = {"controlledEnable": "unexpected"}
        required_on = MODULE.data_boolean_check(data, "受控模式", "controlledEnable", True, "开启受控模式")
        required_off = MODULE.data_boolean_check(data, "受控模式", "controlledEnable", False, "关闭受控模式")
        self.assertEqual(required_on.status, MODULE.FAIL)
        self.assertEqual(required_off.status, MODULE.PASS)
        self.assertIn("按关闭处理", required_on.actual)

    def test_invalid_data_switch_does_not_fail_common_data_contract(self):
        checks = MODULE.data_config_checks(
            {"type": "STATIC", "staticData": [], "controlledEnable": "unexpected"},
            "trace",
            "轨迹组件",
        )
        contract = next(item for item in checks if item.item == "数据接入配置")
        self.assertEqual(contract.status, MODULE.PASS)

    def test_invalid_style_switch_remains_an_error(self):
        style = {
            "configuration": [
                {
                    "name": "config",
                    "value": [
                        {"name": "showZoomButton", "type": "z-checkbox", "value": True},
                        {"name": "showZoomSlider", "type": "z-checkbox", "value": False},
                        {"name": "showScaleText", "type": "z-checkbox", "value": "unexpected"},
                        {"name": "showZoomLevel", "type": "z-checkbox", "value": False},
                    ],
                }
            ]
        }
        checks = MODULE.source_schema_checks(style, "ScaleBar")
        validity = next(item for item in checks if item.item == "配置值类型与范围")
        scale_text = next(item for item in checks if "showScaleText" in item.item)
        self.assertEqual(validity.status, MODULE.FAIL)
        self.assertEqual(scale_text.status, MODULE.FAIL)

    def test_markdown_report_contains_impact_column(self):
        report = MODULE.ComponentReport(
            component_id="1",
            name="test",
            module="Trace",
            kind="轨迹组件",
            checks=[MODULE.Check("配置开关", MODULE.PASS, "已关闭", "", "轨迹箭头不显示")],
            notes=[],
        )
        markdown = MODULE.render_report({"id": 1}, {"info": {"id": 1}}, [report])
        self.assertIn("关闭/未配置时的功能影响", markdown)
        self.assertIn("轨迹箭头不显示", markdown)


class BusinessSceneTests(unittest.TestCase):
    @staticmethod
    def report(name, module):
        return MODULE.ComponentReport(
            component_id=f"{module}-{name}",
            name=name,
            module=module,
            kind=MODULE.MODULE_KINDS.get(MODULE.normalize(module), "其他组件"),
            checks=[MODULE.Check("基础检查", MODULE.PASS, "正常")],
            notes=[],
        )

    def test_business_scene_aliases_resolve(self):
        self.assertEqual(MODULE.resolve_business_scene("全行业采集")[0], "full_industry_collection")
        self.assertEqual(MODULE.resolve_business_scene("执法业务场景")[0], "law_enforcement")
        self.assertEqual(MODULE.resolve_business_scene("one-network-governance")[0], "one_network_governance")

    def test_business_scene_fuzzy_names_resolve(self):
        self.assertEqual(MODULE.resolve_business_scene("行业采集场景检查")[0], "full_industry_collection")
        self.assertEqual(MODULE.resolve_business_scene("请检查执法场景")[0], "law_enforcement")
        self.assertEqual(MODULE.resolve_business_scene("统管场景")[0], "one_network_governance")

    def test_ambiguous_business_scene_fuzzy_name_is_rejected(self):
        with self.assertRaisesRegex(MODULE.XuanzangError, "模糊匹配到多个结果"):
            MODULE.resolve_business_scene("业务场景")

    def test_unknown_business_scene_is_rejected(self):
        with self.assertRaisesRegex(MODULE.XuanzangError, "业务场景类型"):
            MODULE.resolve_business_scene("未知场景")

    def test_plane_names_resolve_administrative_roles(self):
        self.assertEqual(MODULE.plane_business_role("武汉市"), "city")
        self.assertEqual(MODULE.plane_business_role("武昌区图层"), "district")
        self.assertEqual(MODULE.plane_business_role("街道"), "street")
        self.assertEqual(MODULE.plane_business_role("社区图层"), "community")
        self.assertEqual(MODULE.plane_business_role("单元网格"), "cell_grid")
        self.assertEqual(MODULE.plane_business_role("业务面"), "plane")

    def test_named_city_and_district_planes_use_administrative_configuration_rules(self):
        for name in ("武汉市", "武昌区", "江夏区县"):
            kind, module = MODULE.component_kind({"name": name, "componentCode": "Plane"}, {})
            self.assertEqual(module, "Plane")
            self.assertEqual(kind, "行政网格图层")

    def test_law_enforcement_detects_missing_extra_and_duplicate_components(self):
        reports = [
            self.report("地图", "Map"),
            self.report("定位一", "MarkMap"),
            self.report("定位二", "MarkMap"),
            self.report("工具栏", "ToolBar"),
            self.report("点位", "Point"),
        ]
        audit = MODULE.inspect_business_scene(reports, "执法")
        poi = next(item for item in audit.checks if item.item == "必配组件：兴趣点搜索")
        mark = next(item for item in audit.checks if item.item == "必配组件：标识定位")
        surplus = next(item for item in audit.checks if item.item == "多余组件")
        infrastructure = next(item for item in audit.checks if item.item == "基础设施组件")
        self.assertEqual(poi.status, MODULE.FAIL)
        self.assertEqual(mark.status, MODULE.FAIL)
        self.assertIn("定位二", surplus.actual)
        self.assertIn("点位", surplus.actual)
        self.assertNotIn("地图", surplus.actual)
        self.assertEqual(infrastructure.status, MODULE.PASS)

    def test_full_industry_required_component_set_passes(self):
        reports = [
            self.report("业务面", "Plane"),
            self.report("市", "Plane"),
            self.report("单元网格", "Plane"),
            self.report("社区", "Plane"),
            self.report("街道", "Plane"),
            self.report("区县", "Plane"),
            self.report("遮罩", "Mask"),
            self.report("线", "Line"),
            self.report("点", "Point"),
            self.report("标识定位", "MarkMap"),
            self.report("几何查询", "GeometryQuery"),
            self.report("几何绘制", "DrawGeometry"),
            self.report("服务发布", "ServicePublish"),
            self.report("兴趣点搜索", "PoiSearch"),
            self.report("地图", "Map"),
        ]
        audit = MODULE.inspect_business_scene(reports, "全行业采集")
        self.assertTrue(all(item.status == MODULE.PASS for item in audit.checks))
        surplus = next(item for item in audit.checks if item.item == "多余组件")
        self.assertEqual(surplus.actual, "未发现")

    def test_one_network_governance_required_roles_match_contract(self):
        _, rule = MODULE.resolve_business_scene("一网统管")
        self.assertEqual(
            rule["required"],
            ("point", "plane", "mark_map", "quick_layer", "tool_bar", "poi_search", "layer_tree"),
        )

    def test_report_contains_business_scene_checklist(self):
        reports = [self.report("标识定位", "MarkMap"), self.report("工具栏", "ToolBar"), self.report("兴趣点搜索", "PoiSearch")]
        markdown = MODULE.render_report({"id": 1}, {"info": {"id": 1}}, reports, "执法")
        self.assertIn("业务场景类型：执法业务场景", markdown)
        self.assertIn("## 业务场景组件清单检查", markdown)
        self.assertIn("必配组件：标识定位", markdown)

    def test_cli_requires_business_scene(self):
        with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            MODULE.build_parser().parse_args(["check", "--base-url", "http://example.test/xuanzang-api/", "--scene-id", "123"])


if __name__ == "__main__":
    unittest.main()
