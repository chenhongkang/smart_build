"""本地组件包与页面包的结构回归测试。"""
import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "package.py"
MANIFEST = ROOT.parent / "city-lifeline-review-02" / "manifest.json"


class PackageTests(unittest.TestCase):
    def run_package(self, *args):
        return subprocess.run([sys.executable, "-I", str(SCRIPT), *map(str, args)],
                              cwd=ROOT, capture_output=True, text=True)

    def test_component_zip_contains_config_chunks_and_resource(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "dist") as temp:
            output = Path(temp) / "welcon#LifelineHeader#v0.0.1.zip"
            result = self.run_package("component", "LifelineHeader", output)
            self.assertEqual(result.returncode, 0, result.stderr)
            with zipfile.ZipFile(output) as archive:
                files = set(archive.namelist())
                prefix = "LifelineHeader/"
                self.assertIn(prefix + "LifelineHeader.umd.min.js", files)
                self.assertIn(prefix + "config/settings.json", files)
                self.assertIn(prefix + "config/data.json", files)
                self.assertIn(prefix + "config/interaction.json", files)
                self.assertTrue(any(name.startswith(prefix + "LifelineHeader.umd.min.")
                                    and name.endswith(".js") for name in files))
                settings = json.loads(archive.read(prefix + "config/settings.json"))
                self.assertEqual(settings["base"]["moduleName"], "LifelineHeader")
                self.assertEqual(archive.testzip(), None)
                again = self.run_package("component", "LifelineHeader", output)
                self.assertNotEqual(again.returncode, 0)

    def test_page_zip_assembles_all_components_and_references(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "dist") as temp:
            output = Path(temp) / "lifeline-page.zip"
            packages = Path(temp) / "packages"
            packaged = self.run_package("all", packages)
            self.assertEqual(packaged.returncode, 0, packaged.stderr)
            result = self.run_package("page", MANIFEST, output, packages)
            self.assertEqual(result.returncode, 0, result.stderr)
            manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
            with zipfile.ZipFile(output) as archive:
                files = archive.namelist()
                pages = [name for name in files if name.startswith("pageJson/") and name.endswith(".json")]
                self.assertEqual(len(pages), 1)
                page = json.loads(archive.read(pages[0]))
                self.assertEqual([page["page"]["width"], page["page"]["height"]], manifest["canvas"])
                self.assertEqual(len(page["pageCardList"]), 18)
                self.assertEqual(page["cardList"], json.loads(archive.read("cardListJson/cardList.json")))
                by_card_id = {card["id"]: card for card in page["cardList"]}
                data_ids = {data["id"] for data in page["cardDataList"]}
                for item, instance in zip(manifest["components"], page["pageCardList"]):
                    self.assertEqual([instance[key] for key in ("x", "y", "width", "height")], item["bounds"])
                    self.assertEqual(instance["pageId"], page["page"]["id"])
                    self.assertIn(instance["cardId"], by_card_id)
                    self.assertIn(instance["dataId"], data_ids)
                    card = by_card_id[instance["cardId"]]
                    self.assertEqual(card["code"], item["code"])
                    self.assertEqual(card["style"]["base"]["moduleName"], item["code"])
                    self.assertIn(f'card/{item["code"]}/{card["version"]}/{item["code"]}.umd.min.js', files)
                self.assertIn("card/LifelineBackground/v0.0.1/static/resource/background.png", files)
                self.assertIsNone(archive.testzip())

    def test_rejects_output_outside_isolated_dist(self):
        with tempfile.TemporaryDirectory(dir=ROOT.parent) as temp:
            output = Path(temp) / "welcon#LifelineHeader#v0.0.1.zip"
            result = self.run_package("component", "LifelineHeader", output)
            self.assertNotEqual(result.returncode, 0)
            self.assertFalse(output.exists())

    def test_missing_component_rejects_page_without_creating_output(self):
        with tempfile.TemporaryDirectory(dir=ROOT / "dist") as temp:
            manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
            manifest["components"][0]["code"] = "LifelineMissing"
            source = Path(temp) / "manifest.json"
            source.write_text(json.dumps(manifest), encoding="utf-8")
            output = Path(temp) / "page.zip"
            result = self.run_package("page", source, output)
            self.assertNotEqual(result.returncode, 0)
            self.assertFalse(output.exists())


if __name__ == "__main__":
    unittest.main()
