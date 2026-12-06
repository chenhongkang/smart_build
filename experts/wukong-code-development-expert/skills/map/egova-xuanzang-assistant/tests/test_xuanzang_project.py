import argparse
import importlib.util
import pathlib
import unittest


SCRIPT = pathlib.Path(__file__).parents[1] / "scripts" / "xuanzang_project.py"
SPEC = importlib.util.spec_from_file_location("xuanzang_project", SCRIPT)
MODULE = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(MODULE)


class FakeClient:
    api_base = "http://example.test/xuanzang-api/"

    def __init__(self, project=None):
        self.calls = []
        self.project = project

    def request(self, method, endpoint, body=None):
        self.calls.append((method, endpoint, body))
        if endpoint == "/unity/gis/category/tree":
            return {"result": [{"code": "0006", "name": "System"}, {"code": "1001", "name": "Custom"}]}
        if endpoint.endswith("getallregioninfo"):
            return {
                "result": {
                    "province": [{"code": "42", "name": "Hubei", "coordExtent": "1,2,3,4"}],
                    "city": [{"code": "4201", "name": "Wuhan", "provinceCode": "42"}],
                    "district": [],
                }
            }
        if endpoint.endswith("getsrsdiclist"):
            return {"result": [{"wkid": 4490, "name": "CGCS2000"}]}
        if endpoint.endswith("queryresourcepacklist"):
            return {"result": [self.project] if self.project else []}
        if endpoint.endswith("postresourcepack"):
            self.project = {
                "id": 7,
                "uid": "uid-7",
                "name": body["name"],
                "projectDesc": body["projectDesc"],
                "categoryCode": body["categoryCode"],
                "areaCode": body["areaCode"],
                "areaName": body["areaName"],
                "areaType": body["areaType"],
                "wkid2d": body["wkid2d"],
                "webglEnable": body["webglEnable"],
            }
            return {"result": 7}
        raise AssertionError(endpoint)


def args(group=None, category_code=None):
    return argparse.Namespace(
        name="Project",
        region="Hubei/Wuhan",
        wkid=4490,
        description="",
        webgl=False,
        group=group,
        category_code=category_code,
        confirm_project_name="Project",
    )


class GroupResolutionTests(unittest.TestCase):
    def test_flattens_nested_tree(self):
        tree = [{"code": "1", "name": "A", "children": [{"code": "2", "name": "B"}]}]
        self.assertEqual(MODULE.flatten_groups(tree), [{"code": "1", "name": "A"}, {"code": "2", "name": "B"}])

    def test_resolves_exact_code_before_name(self):
        groups = [{"code": "1001", "name": "A"}, {"code": "2002", "name": "1001"}]
        self.assertEqual(MODULE.resolve_group(groups, "1001")["name"], "A")

    def test_resolves_exact_name(self):
        groups = [{"code": "1001", "name": "Custom"}]
        self.assertEqual(MODULE.resolve_group(groups, "Custom")["code"], "1001")

    def test_rejects_ambiguous_name(self):
        groups = [{"code": "1", "name": "Same"}, {"code": "2", "name": "Same"}]
        with self.assertRaisesRegex(MODULE.XuanzangError, "ambiguous"):
            MODULE.resolve_group(groups, "Same")

    def test_rejects_missing_group(self):
        with self.assertRaisesRegex(MODULE.XuanzangError, "not found"):
            MODULE.resolve_group([{"code": "1", "name": "A"}], "Missing")

    def test_rejects_explicit_empty_group(self):
        with self.assertRaisesRegex(MODULE.XuanzangError, "cannot be empty"):
            MODULE.preflight(FakeClient(), args(group=""))


class ProjectFlowTests(unittest.TestCase):
    def test_group_list_requires_no_project_fields_and_marks_default(self):
        client = FakeClient()
        result = MODULE.list_group_choices(client)
        self.assertEqual(result["defaultGroupCode"], "0006")
        self.assertTrue(result["defaultAvailable"])
        self.assertEqual(result["defaultGroup"], {"code": "0006", "name": "System", "isDefault": True})
        self.assertEqual(
            result["groups"],
            [
                {"code": "1001", "name": "Custom", "isDefault": False},
                {"code": "0006", "name": "System", "isDefault": True},
            ],
        )
        self.assertEqual(len(client.calls), 1)
        self.assertEqual(client.calls[0][1], "/unity/gis/category/tree")

    def test_group_list_reports_when_default_is_unavailable(self):
        client = FakeClient()
        client.request = lambda method, endpoint, body=None: {"result": [{"code": "1001", "name": "Custom"}]}
        result = MODULE.list_group_choices(client)
        self.assertFalse(result["defaultAvailable"])
        self.assertIsNone(result["defaultGroup"])

    def test_list_groups_parser_does_not_require_project_fields(self):
        parsed = MODULE.build_parser().parse_args(
            ["list-groups", "--base-url", "http://example.test/xuanzang-api/"]
        )
        self.assertIsNone(parsed.name)
        self.assertIsNone(parsed.region)
        self.assertIsNone(parsed.wkid)

    def test_default_group_scopes_duplicate_query(self):
        client = FakeClient()
        state = MODULE.preflight(client, args())
        self.assertEqual(state["group"], {"code": "0006", "name": "System"})
        query = next(call for call in client.calls if call[1].endswith("queryresourcepacklist"))
        self.assertEqual(query[2]["condition"]["categoryCode"], "0006")

    def test_group_name_is_used_and_verified_on_create(self):
        client = FakeClient()
        result = MODULE.create_project(client, args(group="Custom"))
        self.assertTrue(result["verified"])
        self.assertEqual(result["group"], {"code": "1001", "name": "Custom"})
        create_call = next(call for call in client.calls if call[1].endswith("postresourcepack"))
        self.assertEqual(create_call[2]["categoryCode"], "1001")
        queries = [call for call in client.calls if call[1].endswith("queryresourcepacklist")]
        self.assertTrue(all(call[2]["condition"]["categoryCode"] == "1001" for call in queries))


if __name__ == "__main__":
    unittest.main()
