"""便携组件包的本地结构测试。"""
import json
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "workspace"
SCRIPT = ROOT / "scripts" / "package-component.py"


class PackageComponentTests(unittest.TestCase):
    def test_packaged_component_has_config_chunks_and_resources(self):
        (ROOT / "components").mkdir(parents=True, exist_ok=True)
        (ROOT / "dist").mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=ROOT / "components") as folder, tempfile.TemporaryDirectory(dir=ROOT / "dist") as build:
            source = Path(folder) / "DemoCard"
            (source / "config").mkdir(parents=True)
            (source / "assets/resource").mkdir(parents=True)
            (source / "config/settings.json").write_text(json.dumps({"base": {"moduleName": "DemoCard", "version": "v0.0.1"}}), encoding="utf-8")
            for name in ("data", "interaction"):
                (source / f"config/{name}.json").write_text("{}", encoding="utf-8")
            (source / "assets/resource/icon.png").write_bytes(b"image")
            built = Path(build) / "DemoCard"
            built.mkdir()
            for name in ("DemoCard.umd.min.js", "DemoCard.umd.js", *(f"DemoCard.umd.{part}.js" for part in ("settings", "data", "interaction")), *(f"DemoCard.umd.min.{part}.js" for part in ("settings", "data", "interaction"))):
                (built / name).write_text("fixture", encoding="utf-8")
            output = Path(build) / "welcon#DemoCard#v0.0.1.zip"
            result = subprocess.run([sys.executable, "-I", str(SCRIPT), "DemoCard", str(output), str(source), str(built)], capture_output=True, text=True, encoding="utf-8", errors="replace")
            self.assertEqual(result.returncode, 0, result.stderr)
            with zipfile.ZipFile(output) as archive:
                self.assertIsNone(archive.testzip())
                self.assertIn("DemoCard/static/resource/icon.png", archive.namelist())
                self.assertIn("DemoCard/config/settings.json", archive.namelist())
            repeated = subprocess.run([sys.executable, "-I", str(SCRIPT), "DemoCard", str(output), str(source), str(built)], capture_output=True)
            self.assertNotEqual(repeated.returncode, 0)


if __name__ == "__main__":
    unittest.main()
