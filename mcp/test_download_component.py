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
        self.base = {"code": "BasicInfo26", "version": "v0.4.6",
                     "packageUrl": "/files/card/BasicInfo26/v0.4.6"}
        self.reply = {"hasError": False, "result": {"base": self.base}}
        self.download_status = 200
        self.download_type = "application/javascript"
        self.download_location = None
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

    def download(self):
        return asyncio.run(wukong.download_component_js("test-user"))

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
                        await client.call_tool("download_component_js", {})
                async with Client(StreamableHttpTransport(
                        url, headers={"Authorization": "Bearer test-user"})) as client:
                    result = await client.call_tool("download_component_js", {})
                    self.assertFalse(result.is_error)
                    self.assertEqual(result.data["sha256"], hashlib.sha256(self.script).hexdigest())
                    self.assertEqual(Path(result.data["file_path"]).read_bytes(), self.script)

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
        self.assertEqual(path, self.root / "BasicInfo26-v0.4.6.umd.min.js")
        self.assertEqual(path.read_bytes(), self.script)
        self.assertEqual(result["size"], len(self.script))
        self.assertEqual(result["sha256"], hashlib.sha256(self.script).hexdigest())
        self.assertEqual([item[:3] for item in self.requests], [
            ("POST", "/wukong-backend/unity/page-card", "Bearer test-user"),
            ("GET", "/wukong-backend/files/card/BasicInfo26/v0.4.6/BasicInfo26.umd.min.js", "Bearer test-user")])
        self.assertEqual(json.loads(self.requests[0][3]), {
            "beGroup": False, "beTemplate": True,
            "templateId": "715f72d9-de2c-4ea9-9dd7-4b0eca6f825d",
            "pageId": "e2265940-076a-4159-a7ea-036229f2a9ea",
            "cardId": "1b703d8e-da7a-436f-bbd1-22565ad3692b",
        })
        with self.assertRaisesRegex(FileExistsError, "已存在"):
            self.download()
        self.assertEqual(path.read_bytes(), self.script)
        self.assertEqual(len(self.requests), 3)  # 已存在时不会重复下载 JS。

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
            asyncio.run(wukong.download_component_js(""))
        self.assertEqual(self.requests, [])

    def test_existing_file_is_not_deleted_by_failed_download(self):
        existing = self.root / "BasicInfo26-v0.4.6.umd.min.js"
        existing.write_bytes(b"original")
        with self.assertRaises(FileExistsError):
            self.download()
        self.assertEqual(existing.read_bytes(), b"original")


if __name__ == "__main__":
    unittest.main()
