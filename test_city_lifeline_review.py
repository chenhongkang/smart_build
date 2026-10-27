"""城市生命线设计图拆分材料的离线检查。"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "render_city_lifeline_review.py"
SOURCE = ROOT / "input-design-20261027-02" / "design.png"
BACKGROUND = ROOT / "input-background-lifeline-20261027" / "background.png"


class CityLifelineReviewTests(unittest.TestCase):
    def test_review_uses_supplied_background_and_excludes_map(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(SOURCE), str(BACKGROUND), str(out)], check=True)
            data = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(data["canvas"], [1921, 538])
            self.assertEqual(data["background_source"], "input-background-lifeline-20261027/background.png")
            self.assertEqual(data["excluded"], ["中央地图及其缩放操作", "数字人（如后续页面出现）"])
            self.assertEqual(len(data["components"]), 18)
            self.assertEqual(len({item["code"] for item in data["components"]}), 18)
            for item in data["components"]:
                self.assertIn(item["interface_count"], (0, 1))
                with Image.open(out / item["reference_image"]) as image:
                    self.assertEqual(image.size, tuple(item["bounds"][2:]))
            with Image.open(BACKGROUND) as image:
                background = image.convert("RGB").resize((1921, 538), Image.Resampling.LANCZOS)
            with Image.open(out / "overview.png") as image:
                self.assertEqual(image.size, (2401, 538))
                self.assertEqual(image.getpixel((950, 330)), background.getpixel((950, 330)))
            with Image.open(out / "01-LifelineBackground.png") as image:
                self.assertEqual(image.getpixel((950, 330)), background.getpixel((950, 330)))

    def test_background_is_required(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            result = subprocess.run([sys.executable, "-I", str(SCRIPT), str(SOURCE), str(out)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(list(out.iterdir()), [])

    def test_existing_files_are_never_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            (out / "manifest.json").write_text("keep", encoding="utf-8")
            result = subprocess.run([sys.executable, "-I", str(SCRIPT), str(SOURCE), str(BACKGROUND), str(out)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual((out / "manifest.json").read_text(encoding="utf-8"), "keep")
            self.assertFalse((out / "overview.png").exists())


if __name__ == "__main__":
    unittest.main()
