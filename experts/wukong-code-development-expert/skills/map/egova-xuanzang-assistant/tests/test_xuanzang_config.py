import importlib.util
import pathlib
import sys
import unittest


SCRIPT_DIR = pathlib.Path(__file__).parents[1] / "scripts"
sys.path.insert(0, str(SCRIPT_DIR))
SCRIPT = SCRIPT_DIR / "xuanzang_config.py"
SPEC = importlib.util.spec_from_file_location("xuanzang_config", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


def map_groups(service_type_id, wkid=4490, service_name=""):
    return [
        {
            "name": "base",
            "maps": [
                {
                    "serviceTypeId": service_type_id,
                    "serviceTypeName": service_name,
                    "wkid": wkid,
                }
            ],
        }
    ]


class PoiConversionRecommendationTests(unittest.TestCase):
    def test_all_recommendations_have_complete_service_names(self):
        expected = {
            ("tianditu", False): "天地图兴趣点",
            ("baidu", False): "百度兴趣点",
            ("gaode", False): "高德兴趣点",
            ("tianditu", True): "天地图逆向兴趣点",
            ("baidu", True): "百度逆向兴趣点",
            ("gaode", True): "高德逆向兴趣点",
        }
        for key, service_name in expected.items():
            with self.subTest(platform=key[0], reverse=key[1]):
                result = MODULE.recommend_poi_conversion(key[0], key[1], map_groups(25), 4490)
                self.assertEqual(result["serviceName"], service_name)
                self.assertNotIn("同左", result["serviceName"])

    def test_tianditu_lonlat_search_needs_no_conversion(self):
        result = MODULE.recommend_poi_conversion("tianditu", False, map_groups(25), 4490)
        self.assertEqual(result["status"], "recommended")
        self.assertEqual(result["target"], "tianditu_lonlat")
        self.assertEqual(result["convertType"], "")
        self.assertEqual(result["convertParams"], "")

    def test_gaode_search_to_tianditu_lonlat(self):
        result = MODULE.recommend_poi_conversion("gaode", False, map_groups(25), 4490)
        self.assertEqual(result["convertType"], "gcj02ll2wgs84ll")

    def test_tianditu_reverse_from_baidu_map(self):
        result = MODULE.recommend_poi_conversion("tianditu", True, map_groups(24, 3857), 3857)
        self.assertEqual(result["target"], "baidu")
        self.assertEqual(result["convertType"], "bdmc2wgs84ll")

    def test_tianditu_imagery_uses_wkid_to_choose_target(self):
        geographic = MODULE.resolve_project_map_target(map_groups(31, 4490), 4490)
        projected = MODULE.resolve_project_map_target(map_groups(31, 3857), 3857)
        self.assertEqual(geographic["target"], "tianditu_lonlat")
        self.assertEqual(projected["target"], "tianditu_projected")

    def test_project_wkid_is_fallback_when_no_map_exists(self):
        result = MODULE.recommend_poi_conversion("baidu", False, [], 4490)
        self.assertEqual(result["target"], "tianditu_lonlat")
        self.assertEqual(result["convertType"], "bdll2wgs84ll")
        self.assertIn("verify again", result["basis"])

    def test_custom_map_requires_manual_review(self):
        result = MODULE.recommend_poi_conversion("tianditu", False, map_groups(999, 4547, "Custom WMS"), 4547)
        self.assertEqual(result["status"], "manual")
        self.assertIsNone(result["convertType"])
        self.assertIn("contact R&D support", result["guidance"])

    def test_mixed_map_coordinate_families_are_not_guessed(self):
        groups = map_groups(25)
        groups[0]["maps"].append({"serviceTypeId": 24, "serviceTypeName": "", "wkid": 3857})
        result = MODULE.recommend_poi_conversion("gaode", True, groups, 4490)
        self.assertEqual(result["status"], "manual")
        self.assertIn("conflicting", result["basis"])


class ProjectCheckResolutionTests(unittest.TestCase):
    class FakeClient:
        def __init__(self, projects_by_group):
            self.projects_by_group = projects_by_group
            self.queried_groups = []

        def request(self, method, path, body=None):
            if path == "/unity/gis/category/tree":
                return [
                    {"code": "0006", "name": "系统资源包"},
                    {"code": "1001", "name": "业务项目"},
                ]
            if path == "/unity/gis/pack/queryresourcepacklist":
                group_code = body["condition"]["categoryCode"]
                self.queried_groups.append(group_code)
                return self.projects_by_group.get(group_code, [])
            raise AssertionError(f"Unexpected request: {method} {path}")

    @staticmethod
    def args(name=None, uid=None):
        return type("Args", (), {"project_name": name, "project_uid": uid})()

    def test_check_searches_every_live_group(self):
        client = self.FakeClient(
            {
                "0006": [],
                "1001": [{"name": "跨组项目", "uid": "project-uid"}],
            }
        )

        project = MODULE.resolve_project_for_check(client, self.args(name="跨组项目"))

        self.assertEqual(client.queried_groups, ["0006", "1001"])
        self.assertEqual(project["uid"], "project-uid")
        self.assertEqual(project["_resolvedProjectGroup"], {"code": "1001", "name": "业务项目"})

    def test_duplicate_name_across_groups_requires_uid(self):
        client = self.FakeClient(
            {
                "0006": [{"name": "同名项目", "uid": "uid-a"}],
                "1001": [{"name": "同名项目", "uid": "uid-b"}],
            }
        )

        with self.assertRaisesRegex(MODULE.XuanzangError, "Use the exact project UID"):
            MODULE.resolve_project_for_check(client, self.args(name="同名项目"))


if __name__ == "__main__":
    unittest.main()
