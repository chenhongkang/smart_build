import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from probe import inspect_archive, create_renamed_archive, ProbeError


class ProbeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root / "source.zip"
        self.page_path = "pageJson/demo_original-id.json"
        self.page = {
            "page": {"id": "original-id", "name": "旧页面", "width": 1920, "height": 1080},
            "pageCardList": [{"id": "instance-1", "cardId": "card-1", "dataId": "data-1"}],
            "cardList": [{"id": "card-1", "code": "BasicBar21", "version": "v1"}],
            "cardDataList": [{"id": "data-1"}],
        }
        self.cards = [{"id": "card-1", "code": "BasicBar21", "version": "v1"}]
        self.write_archive()

    def write_archive(self, overrides=None):
        entries = {
            self.page_path: json.dumps(self.page, ensure_ascii=False).encode("utf-8"),
            "cardListJson/cardList.json": json.dumps(self.cards).encode("utf-8"),
            "card/BasicBar21/v1/main.js": b"original component bytes",
        }
        entries.update(overrides or {})
        with zipfile.ZipFile(self.source, "w", zipfile.ZIP_DEFLATED) as archive:
            for name, data in entries.items():
                archive.writestr(name, data)

    def test_reports_page_and_resolved_references(self):
        # Catches omitted page/data/card linkage checks.
        report = inspect_archive(self.source)
        self.assertEqual(report["status"], "ok")
        self.assertEqual(report["page_count"], 1)
        self.assertEqual(report["pages"][0]["size"], [1920, 1080])
        self.assertEqual(report["pages"][0]["instance_count"], 1)
        self.assertEqual(report["components"], [{"code": "BasicBar21", "version": "v1"}])
        self.assertIn("平台导入", report["warnings"][0])

    def test_renames_only_page_name_preserving_all_other_entries(self):
        # Catches accidentally rewriting component binaries, IDs or the import-facing filename.
        output = self.root / "renamed.zip"
        create_renamed_archive(self.source, output, "测试副本")
        with zipfile.ZipFile(self.source) as before, zipfile.ZipFile(output) as after:
            self.assertEqual(before.namelist(), after.namelist())
            self.assertEqual(after.testzip(), None)
            for filename in before.namelist():
                if filename == self.page_path:
                    expected = json.loads(before.read(filename))
                    actual = json.loads(after.read(filename))
                    expected["page"]["name"] = "测试副本"
                    self.assertEqual(actual, expected)
                else:
                    self.assertEqual(after.read(filename), before.read(filename))
        self.assertEqual(inspect_archive(output)["status"], "ok")

    def test_rejects_missing_component_reference_before_output(self):
        # Catches packaging an archive that cannot resolve a page component.
        self.page["pageCardList"][0]["cardId"] = "unknown"
        self.write_archive()
        output = self.root / "bad.zip"
        with self.assertRaisesRegex(ProbeError, "组件引用"):
            create_renamed_archive(self.source, output, "新页面")
        self.assertFalse(output.exists())

    def test_rejects_missing_page_json(self):
        # Catches accepting a ZIP without the directory required by the platform.
        self.page_path = "not-page/demo.json"
        self.write_archive()
        with self.assertRaisesRegex(ProbeError, "pageJson"):
            inspect_archive(self.source)

    def test_rejects_traversal_entry(self):
        # Catches accepting unsafe ZIP paths even though this tool never extracts them.
        self.write_archive({"../escape.txt": b"unsafe"})
        with self.assertRaisesRegex(ProbeError, "路径"):
            inspect_archive(self.source)

    def test_rejects_existing_output(self):
        # Catches silently overwriting a previously reviewed result.
        output = self.root / "existing.zip"
        output.write_bytes(b"keep")
        with self.assertRaisesRegex(ProbeError, "已存在"):
            create_renamed_archive(self.source, output, "新页面")
        self.assertEqual(output.read_bytes(), b"keep")

    def test_requires_one_page_for_rename(self):
        # Catches changing just one page of a multi-page archive by accident.
        second = json.loads(json.dumps(self.page))
        second["page"]["id"] = "other-id"
        self.write_archive({"pageJson/second_other-id.json": json.dumps(second).encode("utf-8")})
        with self.assertRaisesRegex(ProbeError, "单页"):
            create_renamed_archive(self.source, self.root / "out.zip", "新页面")

    def test_rejects_missing_card_data_reference(self):
        # Catches accepting dangling component data bindings.
        self.page["pageCardList"][0]["dataId"] = "missing"
        self.write_archive()
        with self.assertRaisesRegex(ProbeError, "数据引用"):
            inspect_archive(self.source)


if __name__ == "__main__":
    unittest.main()
