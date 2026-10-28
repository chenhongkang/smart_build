"""Eval 单屏页面封包入口的隔离回归测试。"""
import importlib.util
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("package_script", ROOT / "scripts" / "package.py")
package_script = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(package_script)


class EvalPageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.dist = self.root / "dist"
        self.components = self.root / "components"
        self.packages = self.root / "packages"
        self.components.mkdir()
        self.dist.mkdir()
        self.packages.mkdir()
        self.code = "EvalExample"
        self.version = "v1.2.3"
        self._make_component()
        self.sample = self.root / "sample.zip"
        self._make_sample()

    def tearDown(self):
        self.temp.cleanup()

    def _make_component(self):
        source = self.components / self.code
        built = self.dist / self.code
        (source / "config").mkdir(parents=True)
        (source / "assets" / "resource").mkdir(parents=True)
        built.mkdir(parents=True)
        settings = {
            "base": {"moduleName": self.code, "version": self.version, "developer": "test",
                     "systemVersion": "1", "updateContent": "test"},
            "configuration": []
        }
        (source / "config" / "settings.json").write_text(json.dumps(settings), encoding="utf-8")
        data = {"data": [{"name": "row"}], "dataMapping": []}
        (source / "config" / "data.json").write_text(json.dumps(data), encoding="utf-8")
        (source / "config" / "interaction.json").write_text("{}", encoding="utf-8")
        for path in (built / f"{self.code}.umd.js", built / f"{self.code}.umd.min.js",
                     *(built / f"{self.code}.{fmt}.{name}.js" for fmt in ("umd", "umd.min") for name in ("settings", "data", "interaction"))):
            path.write_text("fixture", encoding="utf-8")
        entries = [(f"{self.code}/{path.relative_to(built).as_posix()}", path)
                   for path in built.iterdir()]
        entries.extend((f"{self.code}/config/{name}", source / "config" / name)
                       for name in ("settings.json", "data.json", "interaction.json"))
        with zipfile.ZipFile(self.packages / f"welcon#{self.code}#{self.version}.zip", "w") as archive:
            for name, path in entries:
                archive.write(path, name)

    def _make_sample(self):
        page = {"id": "sample", "name": "导出样本", "product": "must-not-copy",
                "width": 1920, "height": 1080, "style": [{"name": "code", "value": [{"name": "name", "value": "sample"}]},
                          {"name": "screen", "value": [{"name": "select", "value": "0"},
                                                           {"name": "width", "value": 1920},
                                                           {"name": "height", "value": 1080}]},
                          {"name": "background", "value": [{"name": "backgroundStatus", "value": "bgColor"}]}]}
        with zipfile.ZipFile(self.sample, "w") as archive:
            archive.writestr("pageJson/sample.json", json.dumps({"page": page}, ensure_ascii=False))

    def test_eval_page_assembles_single_screen_tables_and_expanded_resources(self):
        manifest = self.root / "manifest.json"
        manifest.write_text(json.dumps({"title": "Eval 页面", "canvas": [1920, 1080],
                                        "components": [{"code": self.code, "name": "卡片",
                                                        "bounds": [11, 22, 640, 360]}]}, ensure_ascii=False),
                            encoding="utf-8")
        output = self.dist / "eval-page.zip"
        with patch.multiple(package_script, ROOT=self.root, DIST=self.dist, SAMPLE=self.sample):
            package_script.eval_page_archive(manifest, output, self.packages)
        self.assertTrue(output.is_file())
        with zipfile.ZipFile(output) as archive:
            page_files = [name for name in archive.namelist() if name.startswith("pageJson/")]
            self.assertEqual(len(page_files), 1)
            model = json.loads(archive.read(page_files[0]))
            self.assertEqual(model["page"]["name"], "Eval 页面")
            self.assertNotIn("product", model["page"])
            self.assertEqual([model["page"]["width"], model["page"]["height"]], [1920, 1080])
            self.assertEqual(len(model["pageCardList"]), 1)
            self.assertEqual(model["cardList"], json.loads(archive.read("cardListJson/cardList.json")))
            self.assertEqual(len(model["cardDataList"]), 1)
            instance = model["pageCardList"][0]
            self.assertEqual([instance[k] for k in ("x", "y", "width", "height")], [11, 22, 640, 360])
            self.assertIn(f"card/{self.code}/{self.version}/{self.code}.umd.min.js", archive.namelist())
            self.assertIsNone(archive.testzip())

    def test_eval_all_packages_codes_from_manifest_without_lifeline_count_constraint(self):
        manifest = self.root / "manifest.json"
        manifest.write_text(json.dumps({"components": [{"code": self.code}]}), encoding="utf-8")
        output = self.dist / "packages-new"
        with patch.multiple(package_script, ROOT=self.root, DIST=self.dist):
            package_script.eval_all_archive(manifest, output)
        self.assertEqual([path.name for path in output.iterdir()],
                         [f"welcon#{self.code}#{self.version}.zip"])

    def test_package_cli_uses_isolated_build_directory(self):
        import os
        import subprocess
        source = ROOT / "dist" / "eval-font-20261028"
        env = {**os.environ, "MATERIALS_DIST": str(source)}
        result = subprocess.run(["python", "-I", "-c", "import runpy,sys; print(runpy.run_path(sys.argv[1])['DIST'])",
                                 str(ROOT / "scripts" / "package.py")], cwd=ROOT,
                                capture_output=True, text=True, encoding="utf-8", env=env)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(Path(result.stdout.strip()).resolve(), source.resolve())

    def test_eval_commands_are_exposed_by_cli(self):
        commands = package_script.build_parser()._subparsers._group_actions[0].choices
        self.assertIn("eval-page", commands)
        self.assertIn("eval-all", commands)

    def test_eval_package_accepts_named_async_chunks_from_current_cli(self):
        built = self.dist / self.code
        for index, name in enumerate(('settings', 'data', 'interaction'), start=1):
            for fmt in ('umd', 'umd.min'):
                (built / f'{self.code}.{fmt}.{index}.js').write_text('fixture', encoding='utf-8')
        with patch.multiple(package_script, ROOT=self.root, DIST=self.dist):
            settings, files = package_script.component(self.code, 'Eval')
        self.assertEqual(settings['base']['moduleName'], self.code)
        self.assertIn(f'{self.code}.umd.settings.js', {name for name, _ in files})

    def test_build_entry_accepts_eval_codes_without_building_missing_source(self):
        import subprocess
        result = subprocess.run(["node", str(ROOT / "scripts" / "build.cjs"), "EvalExample"],
                                cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
        self.assertNotIn("组件编码无效", result.stderr + result.stdout)
        self.assertIn("组件源码不存在", result.stderr + result.stdout)


if __name__ == "__main__":
    unittest.main()
