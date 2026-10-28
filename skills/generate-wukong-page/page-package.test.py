"""可移植页面封装器的隔离测试。"""
import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "workspace/scripts/package-page.py"


class PagePackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.packages = self.root / "packages"
        self.packages.mkdir()
        self.output = self.root / "page_测试页面.zip"
        self.manifest = self.root / "manifest.json"
        self.code = "ExampleCard"
        self.version = "v1.2.3"
        self.settings = {"base": {"moduleName": self.code, "version": self.version,
                                   "developer": "test"}, "configuration": []}
        self.data = {"data": [{"name": "指标", "value": 12}], "dataMapping": []}
        self.interaction = {"events": []}
        self.write_manifest()
        self.write_component()

    def write_manifest(self, **changes):
        manifest = {"title": "测试页面", "canvas": [1920, 1080],
                    "components": [{"code": self.code, "name": "指标卡", "bounds": [10, 20, 300, 200]}]}
        manifest.update(changes)
        self.manifest.write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")

    def write_component(self, extra=None):
        path = self.packages / f"welcon#{self.code}#{self.version}.zip"
        with zipfile.ZipFile(path, "w") as archive:
            for filename, data in (("settings", self.settings), ("data", self.data),
                                   ("interaction", self.interaction)):
                archive.writestr(f"{self.code}/config/{filename}.json", json.dumps(data))
            archive.writestr(f"{self.code}/{self.code}.umd.js", b"umd")
            archive.writestr(f"{self.code}/{self.code}.umd.min.js", b"min")
            for filename in ("settings", "data", "interaction"):
                for fmt in ("umd", "umd.min"):
                    archive.writestr(f"{self.code}/{self.code}.{fmt}.{filename}.js", b"chunk")
            if extra:
                archive.writestr(*extra)

    def run_package(self):
        return subprocess.run([sys.executable, "-I", str(SCRIPT), str(self.manifest),
                               str(self.packages), str(self.output)], cwd=ROOT,
                              capture_output=True, text=True, encoding="utf-8", errors="replace")

    def test_requires_outer_page_zip_prefix_without_changing_inner_title(self):
        self.output = self.root / "测试页面.zip"
        result = self.run_package()
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse(self.output.exists())
        self.output = self.root / "page_测试页面.zip"
        result = self.run_package()
        self.assertEqual(result.returncode, 0, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            page_file = next(name for name in archive.namelist() if name.startswith("pageJson/"))
            self.assertTrue(page_file.startswith("pageJson/测试页面_"))
            self.assertEqual(json.loads(archive.read(page_file))["page"]["name"], "测试页面")

    def test_generates_page_from_packages_without_local_sample_or_source(self):
        result = self.run_package()
        self.assertEqual(result.returncode, 0, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            self.assertIsNone(archive.testzip())
            page_names = [name for name in archive.namelist() if name.startswith("pageJson/")]
            self.assertEqual(len(page_names), 1)
            model = json.loads(archive.read(page_names[0]))
            page, card = model["page"], model["cardList"][0]
            self.assertEqual([page["width"], page["height"]], [1920, 1080])
            self.assertEqual([page["type"], page["kind"]], ["PAGE", "PAGE"])
            self.assertEqual(model["cardList"], json.loads(archive.read("cardListJson/cardList.json")))
            self.assertEqual(model["pageCardList"][0]["cardId"], card["id"])
            self.assertEqual(model["pageCardList"][0]["dataId"], model["cardDataList"][0]["id"])
            self.assertEqual(card["style"], self.settings)
            self.assertEqual(model["cardDataList"][0]["cardData"], self.data["data"])
            self.assertIn(f"card/{self.code}/{self.version}/{self.code}.umd.min.js", archive.namelist())
            self.assertEqual(card["packageUrl"], f"/files/card/{self.code}/{self.version}")
            style = {group["name"]: group for group in page["style"] if group["name"] != "line"}
            self.assertIn("cache", style)
            self.assertIn("globalFilter", style)
            screen = {item["name"]: item["value"] for item in style["screen"]["value"]}
            self.assertEqual([screen["select"], screen["width"], screen["height"]], ["4", 1920, 1080])
            self.assertEqual(style["code"]["value"][0]["value"], page["id"])
            self.assertEqual(next(item["value"] for item in style["background"]["value"]
                                  if item["name"] == "backgroundStatus"), "bgNone")

    def test_expands_static_resources_from_component_zip(self):
        package = self.packages / f"welcon#{self.code}#{self.version}.zip"
        package.unlink()
        self.write_component((f"{self.code}/static/resource/icon.png", b"image"))
        result = self.run_package()
        self.assertEqual(result.returncode, 0, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            self.assertEqual(archive.read(f"card/{self.code}/{self.version}/static/resource/icon.png"), b"image")

    def test_rejects_missing_component_package(self):
        (self.packages / f"welcon#{self.code}#{self.version}.zip").unlink()
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertFalse(self.output.exists())

    def test_reuses_one_component_for_multiple_page_instances(self):
        self.write_manifest(components=[
            {"code": self.code, "name": "指标一", "bounds": [0, 0, 50, 50]},
            {"code": self.code, "name": "指标二", "bounds": [100, 0, 60, 50]}])
        result = self.run_package()
        self.assertEqual(result.returncode, 0, result.stderr)
        with zipfile.ZipFile(self.output) as archive:
            self.assertIsNone(archive.testzip())
            model = json.loads(archive.read(next(name for name in archive.namelist() if name.startswith("pageJson/"))))
            self.assertEqual(len(model["cardList"]), 1)
            self.assertEqual(len(model["pageCardList"]), 2)
            self.assertEqual(len(model["cardDataList"]), 2)
            self.assertEqual({entry["cardId"] for entry in model["pageCardList"]}, {model["cardList"][0]["id"]})
            self.assertEqual(len({entry["dataId"] for entry in model["pageCardList"]}), 2)
            self.assertEqual([entry["x"] for entry in model["pageCardList"]], [0, 100])
            self.assertEqual(archive.namelist().count(f"card/{self.code}/{self.version}/{self.code}.umd.min.js"), 1)

    def test_rejects_invalid_bounds_and_title_path(self):
        for title, bounds in (("../escape", [1, 2, 3, 4]), ("测试", [0, 0, 0, 2])):
            with self.subTest(title=title):
                self.write_manifest(title=title, components=[{"code": self.code, "name": "卡片", "bounds": bounds}])
                self.assertNotEqual(self.run_package().returncode, 0)
                self.assertFalse(self.output.exists())

    def test_rejects_unsafe_package_entry(self):
        self.write_component((f"{self.code}/../escape.js", b"unsafe"))
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertFalse(self.output.exists())

    def test_rejects_missing_required_chunk(self):
        package = self.packages / f"welcon#{self.code}#{self.version}.zip"
        package.unlink()
        with zipfile.ZipFile(package, "w") as archive:
            archive.writestr(f"{self.code}/config/settings.json", json.dumps(self.settings))
            archive.writestr(f"{self.code}/config/data.json", json.dumps(self.data))
            archive.writestr(f"{self.code}/config/interaction.json", json.dumps(self.interaction))
            archive.writestr(f"{self.code}/{self.code}.umd.min.js", b"min")
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertFalse(self.output.exists())

    def test_rejects_windows_invalid_entry(self):
        self.write_component((f"{self.code}/static/resource/x:bad.png", b"unsafe"))
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertFalse(self.output.exists())

    def test_rejects_component_archive_without_matching_data(self):
        package = self.packages / f"welcon#{self.code}#{self.version}.zip"
        package.unlink()
        self.data.pop("data")
        self.write_component()
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertFalse(self.output.exists())

    def test_does_not_overwrite_existing_output(self):
        self.output.write_bytes(b"existing")
        self.assertNotEqual(self.run_package().returncode, 0)
        self.assertEqual(self.output.read_bytes(), b"existing")


if __name__ == "__main__":
    unittest.main()
