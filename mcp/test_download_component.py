"""使用本地假悟空服务验证组件 JS 下载，不连接真实平台。"""
import asyncio
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch

from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import ToolError
import wukong


class DownloadComponentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.requests = []
        self.script = b"/* built component */\n(function(){return 42;})();\n"
        self.template_id = "template-from-caller"
        self.card_id = "card-from-caller"
        self.base = {"code": "BasicInfo26", "version": "v0.4.6",
                     "packageUrl": "/files/card/BasicInfo26/v0.4.6"}
        self.configuration = [{"name": "title", "value": "演示标题"}, {"name": "count", "value": 0}]
        self.style = {"base": {"moduleName": "BasicInfo26"},
                      "configuration": self.configuration}
        self.card_data = [{"label": "示例数据", "value": 0}]
        self.reply = {"hasError": False, "result": {
            "base": self.base, "style": self.style,
            "data": {"cardData": self.card_data, "type": "StaticData"},
        }}
        self.download_status = 200
        self.download_type = "application/javascript"
        self.download_location = None
        self.images = {}
        owner = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                size = int(self.headers.get("Content-Length", "0"))
                body = self.rfile.read(size)
                owner.requests.append(("POST", self.path, self.headers.get("Authorization"), body))
                data = json.dumps(owner.reply).encode()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):
                owner.requests.append(("GET", self.path, self.headers.get("Authorization"), None))
                image_root = "/wukong-backend" + owner.base["packageUrl"] + "/static/img/"
                if self.path.startswith(image_root):
                    name = self.path[len(image_root):]
                    data, content_type = owner.images.get(name, (b"", "text/plain"))
                    self.send_response(200 if name in owner.images else 404)
                    self.send_header("Content-Type", content_type)
                else:
                    data = owner.script
                    self.send_response(owner.download_status)
                    self.send_header("Content-Type", owner.download_type)
                    if owner.download_location:
                        self.send_header("Location", owner.download_location)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def log_message(self, *args):
                pass

        self.http = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.addCleanup(self.http.server_close)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.http.shutdown)
        self.root = Path(self.temp.name)
        self.env = patch.dict(os.environ, {
            "WUKONG_BASE_URL": f"http://127.0.0.1:{self.http.server_port}/wukong-backend/",
            "WUKONG_COMPONENT_DOWNLOAD_DIR": str(self.root),
        })
        self.env.start()
        self.addCleanup(self.env.stop)

    def download(self, folder_name="组件包一号"):
        return asyncio.run(wukong.download_component_js(
            "test-user", self.template_id, self.card_id, folder_name,
        ))

    def test_mcp_tool_is_registered_and_requires_bearer(self):
        with socket.socket() as available:
            available.bind(("127.0.0.1", 0))
            port = available.getsockname()[1]
        env = dict(os.environ, MCP_PORT=str(port))
        process = subprocess.Popen([sys.executable, str(Path(__file__).with_name("server.py"))],
                                   env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for _ in range(100):
                if process.poll() is not None:
                    self.fail("MCP 服务在握手前退出")
                try:
                    with socket.create_connection(("127.0.0.1", port), timeout=0.1):
                        break
                except OSError:
                    time.sleep(0.1)
            else:
                self.fail("MCP 服务启动超时")

            async def exercise():
                url = f"http://127.0.0.1:{port}/mcp"
                async with Client(StreamableHttpTransport(url)) as client:
                    tools = {tool.name for tool in await client.list_tools()}
                    self.assertIn("download_component_js", tools)
                    with self.assertRaises(ToolError):
                        await client.call_tool("download_component_js", {
                            "template_id": self.template_id, "card_id": self.card_id,
                            "folder_name": "组件包一号",
                        })
                async with Client(StreamableHttpTransport(
                        url, headers={"Authorization": "Bearer test-user"})) as client:
                    with self.assertRaises(ToolError):
                        await client.call_tool("download_component_js", {
                            "template_id": self.template_id, "card_id": self.card_id,
                        })
                    result = await client.call_tool("download_component_js", {
                        "template_id": self.template_id, "card_id": self.card_id,
                        "folder_name": "组件包一号",
                    })
                    self.assertFalse(result.is_error)
                    self.assertEqual(result.data["sha256"], hashlib.sha256(self.script).hexdigest())
                    self.assertEqual(Path(result.data["file_path"]).read_bytes(), self.script)
                    self.assertEqual(Path(result.data["style_path"]).read_text(encoding="utf-8"),
                                     json.dumps(self.style, ensure_ascii=False, indent=2) + "\n")
                    self.assertEqual(json.loads(Path(result.data["data_path"]).read_text(encoding="utf-8")),
                                     self.card_data)
                    self.assertEqual(Path(result.data["folder_path"]).name, "组件包一号")

            asyncio.run(exercise())
            self.assertEqual([item[0] for item in self.requests], ["POST", "GET"])
            self.assertTrue(all(item[2] == "Bearer test-user" for item in self.requests))
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)

    def test_downloads_fixed_component_from_configured_backend(self):
        result = self.download()
        path = Path(result["file_path"])
        self.assertEqual(path, self.root / "组件包一号" / "BasicInfo26.umd.min.js")
        self.assertEqual(Path(result["folder_path"]), path.parent)
        self.assertEqual(Path(result["style_path"]), path.parent / "style.json")
        self.assertEqual(Path(result["data_path"]), path.parent / "data.json")
        self.assertEqual(json.loads(Path(result["data_path"]).read_text(encoding="utf-8")),
                         self.card_data)
        self.assertEqual(json.loads(Path(result["style_path"]).read_text(encoding="utf-8")),
                         self.style)
        self.assertEqual(path.read_bytes(), self.script)
        self.assertEqual(result["size"], len(self.script))
        self.assertEqual(result["sha256"], hashlib.sha256(self.script).hexdigest())
        self.assertEqual([item[:3] for item in self.requests], [
            ("POST", "/wukong-backend/unity/page-card", "Bearer test-user"),
            ("GET", "/wukong-backend/files/card/BasicInfo26/v0.4.6/BasicInfo26.umd.min.js", "Bearer test-user")])
        self.assertEqual(json.loads(self.requests[0][3]), {
            "beGroup": False, "beTemplate": True,
            "templateId": self.template_id,
            "pageId": "e2265940-076a-4159-a7ea-036229f2a9ea",
            "cardId": self.card_id,
        })
        with self.assertRaisesRegex(FileExistsError, "已存在"):
            self.download()
        self.assertEqual(path.read_bytes(), self.script)
        self.assertEqual(len(self.requests), 3)  # 已存在时不会重复下载 JS。

    def test_downloads_referenced_images_once_and_preserves_subdirectories(self):
        self.script = (b'x.p+"static/img/chart-bg.png";x.p+"static/img/chart-bg.png";'
                       b"let p='./static/img/icons/notData.PNG?rev=1';"
                       b"let external='https://example.invalid/static/img/not-local.png';")
        self.images = {"chart-bg.png": (b"background", "image/png"),
                       "icons/notData.PNG": (b"empty-state", "application/octet-stream")}
        result = self.download()
        folder = Path(result["folder_path"])
        for name, (content, _) in self.images.items():
            self.assertEqual((folder / "static" / "img" / name).read_bytes(), content)
        image_requests = self.requests[2:]
        self.assertEqual(len(image_requests), 2)
        self.assertEqual({req[1].split("/static/img/")[1] for req in image_requests}, set(self.images))
        self.assertTrue(all(req[2] == "Bearer test-user" for req in image_requests))

    def test_missing_referenced_image_cleans_up_package(self):
        self.script = b'let img="static/img/missing.png";'
        with self.assertRaisesRegex(ValueError, "404"):
            self.download()
        self.assertFalse(list(self.root.iterdir()))

    def test_unsafe_image_path_is_not_requested(self):
        for reference in (b"%2e%2e/outside.png", b"nested%2foutside.png", b"CON.png"):
            with self.subTest(reference=reference):
                self.requests.clear()
                self.script = b'let img="static/img/' + reference + b'";'
                with self.assertRaises(ValueError):
                    self.download()
                self.assertEqual(len(self.requests), 2)
                self.assertFalse(list(self.root.iterdir()))

    def test_html_instead_of_image_cleans_up_package(self):
        self.script = b'let img="static/img/example.png";'
        self.images = {"example.png": (b"<html>login</html>", "text/html; charset=UTF-8")}
        with self.assertRaisesRegex(ValueError, "非图片"):
            self.download()
        self.assertFalse(list(self.root.iterdir()))

    def test_requires_explicit_folder_name_before_request(self):
        with self.assertRaises(TypeError):
            asyncio.run(wukong.download_component_js(
                "test-user", self.template_id, self.card_id,
            ))
        self.assertEqual(self.requests, [])

    def test_uses_custom_folder_name(self):
        result = self.download("我的样式")
        self.assertEqual(Path(result["folder_path"]), self.root / "我的样式")
        self.assertEqual(Path(result["file_path"]).name, "BasicInfo26.umd.min.js")
        self.assertEqual(Path(result["style_path"]).name, "style.json")

    def test_rejects_unsafe_folder_names_without_request(self):
        for name in ("", " ", "../other", "a/b", "a\\b", ".", "..", "CON", "a:b", "name."):
            with self.subTest(name=name), self.assertRaises(ValueError):
                self.download(name)
        self.assertEqual(self.requests, [])
        self.assertFalse(list(self.root.iterdir()))

    def test_saves_complete_style_without_configuration(self):
        self.reply["result"]["style"] = {"base": {"moduleName": "BasicInfo26"}}
        result = self.download()
        self.assertEqual(json.loads(Path(result["style_path"]).read_text(encoding="utf-8")),
                         self.reply["result"]["style"])

    def test_preserves_explicit_null_card_data(self):
        self.reply["result"]["data"]["cardData"] = None
        result = self.download()
        self.assertIsNone(json.loads(Path(result["data_path"]).read_text(encoding="utf-8")))

    def test_rejects_missing_card_data_without_download(self):
        del self.reply["result"]["data"]["cardData"]
        with self.assertRaisesRegex(ValueError, "cardData"):
            self.download()
        self.assertEqual([item[0] for item in self.requests], ["POST"])
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_credentials_in_card_data_without_download(self):
        self.reply["result"]["data"]["cardData"] = [{"value": "test-user"}]
        with self.assertRaisesRegex(ValueError, "敏感凭据"):
            self.download()
        self.assertEqual([item[0] for item in self.requests], ["POST"])
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_missing_style_without_download(self):
        self.reply["result"].pop("style")
        with self.assertRaises(ValueError):
            self.download()
        self.assertEqual([item[0] for item in self.requests], ["POST"])
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_blank_template_or_card_id_before_request(self):
        for template_id, card_id in (("", "card-a"), (" ", "card-a"),
                                     ("template-a", ""), ("template-a", "  ")):
            with self.subTest(template_id=template_id, card_id=card_id):
                with self.assertRaises(ValueError):
                    asyncio.run(wukong.download_component_js(
                        "test-user", template_id, card_id, "组件包一号",
                    ))
        self.assertEqual(self.requests, [])

    def test_rejects_business_error_before_download(self):
        self.reply = {"hasError": True, "result": {"base": self.base}}
        with self.assertRaises(ValueError):
            self.download()
        self.assertEqual(len(self.requests), 1)
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_untrusted_paths_before_download(self):
        for malicious in ("https://evil.example/files/card/BasicInfo26/v0.4.6",
                          "/files/card/BasicInfo26/../v0.4.6",
                          "/files/card/Other/v0.4.6"):
            with self.subTest(malicious=malicious):
                self.base["packageUrl"] = malicious
                with self.assertRaises(ValueError):
                    self.download()
        self.assertTrue(all(item[0] == "POST" for item in self.requests))
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_invalid_code_and_wrong_payload(self):
        for code in ("../evil", "Bad?Name", ""):
            with self.subTest(code=code):
                self.base["code"] = code
                with self.assertRaises(ValueError):
                    self.download()
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_empty_or_oversized_js_without_file(self):
        for script in (b"", b"x" * (wukong.MAX_COMPONENT_JS_BYTES + 1)):
            with self.subTest(size=len(script)):
                self.script = script
                with self.assertRaises(ValueError):
                    self.download()
                self.assertFalse(list(self.root.iterdir()))

    def test_rejects_html_and_redirect(self):
        self.script = b"<!doctype html><title>login</title>"
        with self.assertRaises(ValueError):
            self.download()
        self.assertFalse(list(self.root.iterdir()))
        self.download_status = 302
        self.download_location = "https://evil.example/redirect"
        with self.assertRaises(ValueError):
            self.download()
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_json_error_or_missing_js(self):
        self.download_type = "application/json"
        self.script = b'{"hasError":true}'
        with self.assertRaises(ValueError):
            self.download()
        self.assertFalse(list(self.root.iterdir()))
        self.download_type = "application/javascript"
        self.download_status = 404
        with self.assertRaises(ValueError):
            self.download()
        self.assertFalse(list(self.root.iterdir()))

    def test_rejects_missing_token_without_network(self):
        with self.assertRaises(ValueError):
            asyncio.run(wukong.download_component_js("", self.template_id, self.card_id, "组件包一号"))
        self.assertEqual(self.requests, [])

    def test_existing_file_is_not_deleted_by_failed_download(self):
        existing = self.root / "组件包一号"
        existing.mkdir()
        (existing / "note.txt").write_bytes(b"original")
        with self.assertRaises(FileExistsError):
            self.download()
        self.assertEqual((existing / "note.txt").read_bytes(), b"original")


if __name__ == "__main__":
    unittest.main()
