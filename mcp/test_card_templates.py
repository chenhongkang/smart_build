"""本地假悟空服务：组件样式模板分页查询。"""
import asyncio
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import threading
import time
import unittest
from unittest.mock import patch

from fastmcp import Client
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.exceptions import ToolError
import wukong


class CardTemplateTests(unittest.TestCase):
    def setUp(self):
        self.requests = []
        self.response = {
            "hasError": False,
            "result": [
                {"name": "示例样式", "cardId": "card-a", "styleConfigId": "style-a",
                 "beGroup": None, "access_token": "not-returned"},
                {"name": "编组样式", "cardId": None, "styleConfigId": None,
                 "beGroup": True},
            ],
            "totalCount": 25,
        }
        owner = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
                owner.requests.append((self.path, self.headers.get("Authorization"), json.loads(body)))
                content = json.dumps(owner.response).encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(content)))
                self.end_headers()
                self.wfile.write(content)

            def log_message(self, *args):
                pass

        self.http = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.addCleanup(self.http.server_close)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.http.shutdown)
        self.config = patch.dict(os.environ, {
            "WUKONG_BASE_URL": f"http://127.0.0.1:{self.http.server_port}/wukong-backend/",
        })
        self.config.start()
        self.addCleanup(self.config.stop)

    def query(self, page_size=20000, page_index=1, token="test-user"):
        return asyncio.run(wukong.list_component_style_templates(token, page_size, page_index))

    def test_mcp_http_exposes_paging_and_requires_bearer(self):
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
                    self.assertIn("list_component_style_templates",
                                  {tool.name for tool in await client.list_tools()})
                    with self.assertRaises(ToolError):
                        await client.call_tool("list_component_style_templates",
                                               {"page_size": 10, "page_index": 3})
                async with Client(StreamableHttpTransport(
                        url, headers={"Authorization": "Bearer test-user"})) as client:
                    response = await client.call_tool("list_component_style_templates",
                                                      {"page_size": 10, "page_index": 3})
                    self.assertEqual(response.data["pageSize"], 10)
                    self.assertEqual(response.data["pageIndex"], 3)
                    self.assertEqual(response.data["templates"][1]["beGroup"], True)
            asyncio.run(exercise())
            self.assertEqual(len(self.requests), 1)
            self.assertEqual(self.requests[0][2]["paging"], {"pageSize": 10, "pageIndex": 3})
            self.assertEqual(self.requests[0][1], "Bearer test-user")
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)

    def test_sends_fixed_conditions_and_requested_paging(self):
        for size, index in ((20000, 1), (10, 3)):
            with self.subTest(size=size, index=index):
                result = self.query(size, index)
                self.assertEqual(result, {
                    "templates": [
                        {"name": "示例样式", "cardId": "card-a",
                         "styleConfigId": "style-a", "beGroup": None},
                        {"name": "编组样式", "cardId": None,
                         "styleConfigId": None, "beGroup": True},
                    ],
                    "totalCount": 25, "pageSize": size, "pageIndex": index,
                })
                self.assertEqual(self.requests[-1], (
                    "/wukong-backend/unity/card-template/page", "Bearer test-user",
                    {"condition": {"keyword": "", "mainModelType": "",
                                   "subModelType": "", "templateStyle": "",
                                   "noParentId": True},
                     "paging": {"pageSize": size, "pageIndex": index}},
                ))

    def test_rejects_invalid_paging_without_request(self):
        for size, index in ((0, 1), (20001, 1), (True, 1), ("10", 1),
                            (10, 0), (10, -1), (10, False), (10, "2")):
            with self.subTest(size=size, index=index):
                with self.assertRaises(ValueError):
                    self.query(size, index)
        self.assertEqual(self.requests, [])

    def test_rejects_business_error_and_malformed_response(self):
        bad_responses = [
            {"hasError": True, "result": [], "totalCount": 0},
            {"hasError": "false", "result": [], "totalCount": 0},
            {"hasError": False, "result": {}, "totalCount": 0},
            {"hasError": False, "result": [], "totalCount": True},
            {"hasError": False, "result": [], "totalCount": -1},
            {"hasError": False, "result": [{"name": "x", "cardId": 1,
                                           "styleConfigId": None, "beGroup": None}], "totalCount": 1},
            {"hasError": False, "result": [{"name": "x", "cardId": None,
                                           "styleConfigId": None, "beGroup": "false"}], "totalCount": 1},
            {"hasError": False, "result": [{"name": "x", "cardId": None,
                                           "styleConfigId": None}], "totalCount": 1},
        ]
        for response in bad_responses:
            with self.subTest(response=response):
                self.response = response
                with self.assertRaises(ValueError):
                    self.query()

    def test_rejects_token_leak_in_projected_name(self):
        self.response = {"hasError": False, "result": [
            {"name": "test-user", "cardId": None, "styleConfigId": None, "beGroup": None}
        ], "totalCount": 1}
        with self.assertRaisesRegex(ValueError, "敏感凭据"):
            self.query()


if __name__ == "__main__":
    unittest.main()
