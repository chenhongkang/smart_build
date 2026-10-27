import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "render_component_review.py"
IMAGE = ROOT / "input-image-20261027" / "design.jpg"


class ReviewArtifactTests(unittest.TestCase):
    def test_produces_seven_named_reference_crops_and_annotated_page(self):
        # Catches missing components, incorrect crop dimensions, missing review legend.
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(out)], check=True)
            manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(len(manifest["components"]), 7)
            self.assertEqual(len({item["code"] for item in manifest["components"]}), 7)
            self.assertEqual({item["code"] for item in manifest["components"]}, {
                "EpidemicHeader", "EpidemicLeftStats", "EpidemicRightStats", "EpidemicTimeline",
                "EpidemicBottomMetrics", "EpidemicCaseChart", "EpidemicTestingChart",
            })
            with Image.open(out / "overview.png") as image:
                self.assertEqual(image.size, (1920, 1080))
            for item in manifest["components"]:
                with Image.open(out / item["reference_image"]) as image:
                    self.assertEqual(image.size, tuple(item["bounds"][2:]))
                self.assertIn(item["status"], ("候选源码，未运行验证",))

    def test_timeline_redacts_personal_health_narrative(self):
        # Catches saving screenshot text in a review crop instead of masking it.
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(out)], check=True)
            manifest = json.loads((out / "manifest.json").read_text(encoding="utf-8"))
            entry = next(item for item in manifest["components"] if item["code"] == "EpidemicTimeline")
            with Image.open(out / entry["reference_image"]) as image:
                self.assertEqual(image.getpixel((110, 110))[:3], (3, 23, 43))
                self.assertEqual(image.getpixel((600, 173))[:3], (3, 23, 43))
            self.assertTrue(entry["redacted"])

    def test_refuses_to_replace_existing_artifacts(self):
        # Catches accidental overwriting of a previously approved review set.
        with tempfile.TemporaryDirectory() as directory:
            out = Path(directory)
            out.joinpath("manifest.json").write_text("keep", encoding="utf-8")
            result = subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(out)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual(out.joinpath("manifest.json").read_text(encoding="utf-8"), "keep")
            self.assertFalse((out / "overview.png").exists())


if __name__ == "__main__":
    unittest.main()
