"""城市生命线候选组件的生成与配置契约检查。"""

import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GENERATOR = ROOT / "generate_lifeline_components.py"
MANIFEST = ROOT / "city-lifeline-review-02" / "manifest.json"
BACKGROUND = ROOT / "input-background-lifeline-20261027" / "background.png"


class LifelineComponentTests(unittest.TestCase):
    def test_generate_all_components_without_map_or_multi_interface(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            subprocess.run([sys.executable, "-I", str(GENERATOR), str(MANIFEST), str(BACKGROUND), str(output)], check=True)
            manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
            for item in manifest["components"]:
                code = item["code"]
                root = output / code
                settings = json.loads((root / "config" / "settings.json").read_text(encoding="utf-8"))
                defaults = json.loads((root / "config" / "data.json").read_text(encoding="utf-8"))
                interaction = json.loads((root / "config" / "interaction.json").read_text(encoding="utf-8"))
                self.assertEqual(settings["base"]["moduleName"], code)
                self.assertIn("data", defaults)
                self.assertIn("dataMapping", defaults)
                self.assertIn("value", interaction)
                for relative in ("index.ts", "index.html", "index.scss", "utils/get-config.ts"):
                    self.assertTrue((root / relative).is_file(), f"{code}/{relative}")
                content = "\n".join((root / name).read_text(encoding="utf-8") for name in ("index.ts", "index.html", "index.scss"))
                self.assertNotIn("http://", content)
                self.assertNotIn("https://", content)
                self.assertNotIn("window.globalPara", content)
                self.assertNotIn("fetch(", content)
                if code == "LifelineBackground":
                    self.assertTrue((root / "assets" / "background.png").is_file())
                else:
                    self.assertFalse((root / "assets" / "background.png").exists())
                if item["interface_count"] == 0:
                    self.assertNotIn("dataSource", settings)
            for code in ("LifelineNav", "LifelineAlertFilter"):
                source = (output / code / "index.ts").read_text(encoding="utf-8")
                self.assertIn("$bus.$emit", source)
                self.assertIn("getmappingPara", source)
            self.assertEqual(len([p for p in output.iterdir() if p.is_dir()]), 18)

    def test_background_asset_and_interaction_contract(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            subprocess.run([sys.executable, "-I", str(GENERATOR), str(MANIFEST), str(BACKGROUND), str(output)], check=True)
            root = output / "LifelineBackground"
            settings = json.loads((root / "config" / "settings.json").read_text(encoding="utf-8"))
            background_fields = next(group["value"] for group in settings["configuration"] if group["name"] == "bg")
            fields = {field["name"]: field for field in background_fields if field["name"]}
            self.assertTrue(fields["imageUrl"]["value"], "默认图片必须绑定生成的独立背景")
            self.assertEqual(fields["bgImageSource"]["value"], "upload")
            self.assertTrue((root / "assets" / "resource" / "background.png").is_file())
            self.assertEqual(hashlib.sha256(BACKGROUND.read_bytes()).digest(), hashlib.sha256((root / "assets" / "resource" / "background.png").read_bytes()).digest())
            config_source = (root / "utils" / "get-config.ts").read_text(encoding="utf-8")
            self.assertIn("getPicUrl", config_source)
            self.assertIn('bg.bgImageSource === "upload"', config_source)
            self.assertIn("backgroundImgStyle", config_source)
            for code in ("LifelineNav", "LifelineAlertFilter"):
                source = (output / code / "index.ts").read_text(encoding="utf-8")
                self.assertIn("getInteraction(true, action, item)", source)
                self.assertIn("this.$bus.$emit(action.id, params)", source)
                self.assertIn("this.activeName = item.name", source)
                interaction = json.loads((output / code / "config" / "interaction.json").read_text(encoding="utf-8"))
                self.assertTrue(interaction.get("template"), "交互事件必须能在宿主编辑器配置")
            clock_source = (output / "LifelineClock" / "index.ts").read_text(encoding="utf-8")
            self.assertIn("super.mounted()", clock_source)
            names = [item["name"] for item in json.loads((output / "LifelineAlertFilter" / "config" / "data.json").read_text(encoding="utf-8"))["data"]]
            self.assertEqual(names, ["day", "month", "year"])

    def test_refuses_wrong_background_and_invalid_manifest(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            wrong = output / "wrong.png"
            wrong.write_bytes(BACKGROUND.read_bytes()[:100])
            result = subprocess.run([sys.executable, "-I", str(GENERATOR), str(MANIFEST), str(wrong), str(output)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual([p.name for p in output.iterdir()], ["wrong.png"])
            wrong.write_bytes(BACKGROUND.read_bytes())
            manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
            manifest["components"][0]["bounds"] = [0, 0, 1, 1]
            modified = output / "modified.json"
            modified.write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
            result = subprocess.run([sys.executable, "-I", str(GENERATOR), str(modified), str(BACKGROUND), str(output)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertFalse((output / "LifelineBackground").exists())

    def test_refuses_missing_background_and_existing_output(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            missing = output / "missing.png"
            result = subprocess.run([sys.executable, "-I", str(GENERATOR), str(MANIFEST), str(missing), str(output)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(list(output.iterdir()), [])
            (output / "LifelineHeader").mkdir()
            result = subprocess.run([sys.executable, "-I", str(GENERATOR), str(MANIFEST), str(BACKGROUND), str(output)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(list((output / "LifelineHeader").iterdir()), [])


if __name__ == "__main__":
    unittest.main()
