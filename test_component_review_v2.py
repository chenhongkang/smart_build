import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
SCRIPT = ROOT / "render_component_review_v2.py"
IMAGE = ROOT / "input-image-20261027" / "design.jpg"


class ReviewV2Tests(unittest.TestCase):
    def test_interface_boundaries_and_reference_images(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(output)], check=True)
            data = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
            components = data["components"]
            self.assertEqual(len(components), 14)
            self.assertEqual(len({item["code"] for item in components}), 14)
            self.assertEqual({item["code"] for item in components}, {
                "EpidemicPageBackground", "EpidemicHeader", "EpidemicTopMetrics",
                "EpidemicDateSelector", "EpidemicFlowTab", "EpidemicFlowRing",
                "EpidemicFlowMetrics", "EpidemicIsolationStats", "EpidemicRoadStats",
                "EpidemicCaseChart", "EpidemicTestingChart", "EpidemicBottomMetrics",
                "EpidemicCaseTimeline", "EpidemicCampusTimeline",
            })
            for item in components:
                self.assertIn(item["interface_count"], (0, 1))
                self.assertIn(item["parameter_sources"], ([], ["外部组件", "window.globalPara"]))
                with Image.open(output / item["reference_image"]) as crop:
                    self.assertEqual(crop.size, tuple(item["bounds"][2:]))
            with Image.open(output / "overview.png") as overview:
                self.assertEqual(overview.size, (2400, 1080))
            self.assertEqual(data["excluded"], ["地图", "数字人"])

    def test_timelines_hide_narratives(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(output)], check=True)
            data = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
            for code in ("EpidemicCaseTimeline", "EpidemicCampusTimeline"):
                item = next(item for item in data["components"] if item["code"] == code)
                x, y, _, height = item["bounds"]
                with Image.open(output / item["reference_image"]) as image:
                    self.assertEqual(image.getpixel((20, height - 20)), (3, 23, 43))
                self.assertTrue(item["redacted"])

    def test_refuses_overwriting_older_review(self):
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            (output / "manifest.json").write_text("keep", encoding="utf-8")
            result = subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(output)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertEqual((output / "manifest.json").read_text(encoding="utf-8"), "keep")

    def test_skill_records_data_and_background_rules(self):
        content = (ROOT / "skills" / "generate-wukong-page" / "SKILL.md").read_text(encoding="utf-8")
        for requirement in ("一个组件最多绑定一个接口", "window.globalPara", "外部组件", "时间选择", "Tab", "独立背景组件", "地图和数字人", "提前提供该页面专属的独立整页背景图片", "默认视为可选择、可切换", "未提供背景图片时先向用户索取", "暂停组件拆分和评审材料生成", "收到并核验该页面的独立背景图后才能继续"):
            with self.subTest(requirement=requirement):
                self.assertIn(requirement, content)

    def test_supplied_background_is_independent_image(self):
        image_path = ROOT / "input-background-20261027" / "background.png"
        with Image.open(image_path) as image:
            self.assertEqual(image.format, "PNG")
            self.assertEqual(image.size, (3840, 2160))
            expected = image.convert("RGB").resize((1920, 1080), Image.Resampling.LANCZOS)
        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            subprocess.run([sys.executable, "-I", str(SCRIPT), str(IMAGE), str(output), str(image_path)], check=True)
            manifest = json.loads((output / "manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(manifest["background_source"], "input-background-20261027/background.png")
            with Image.open(output / "01-EpidemicPageBackground.png") as result:
                self.assertEqual(result.getpixel((960, 540)), expected.getpixel((960, 540)))
            with Image.open(output / "overview.png") as overview:
                self.assertEqual(overview.getpixel((960, 540)), expected.getpixel((960, 540)))


if __name__ == "__main__":
    unittest.main()
