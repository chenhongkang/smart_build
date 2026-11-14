#!/usr/bin/env python3
"""页面本地渲染核验器（零第三方依赖）。

用途：静态 HTML Demo / 页面骨架交付前自检，避免"文件生成成功"被当成"页面可用"。
检查四类问题，任何一类不过即退出码 1：

1. 自包含性：相对路径资源是否真实存在、是否残留外部 http(s) 依赖；
2. 资源可用性：图片 naturalWidth 为 0、video readyState 为 0（流不可达）；
3. 几何布局：元素越出画布、零尺寸、关键块重叠、绝对定位覆盖层挂错父容器；
4. 视觉留证：输出整屏截图，供人工对照设计稿。

仅用标准库：通过 Chrome DevTools Protocol（自实现最小 WebSocket 客户端）驱动
本机 Edge/Chrome 无头模式。不写文件到用户目录，只输出报告与指定截图。

用法：
    python verify_page.py <page.html> [--shot shot.png] [--json report.json]
                          [--width 1920] [--height 1080] [--browser auto|edge|chrome]
                          [--allow-external] [--quiet]

退出码：0 全部通过；1 存在 error 级问题；2 环境不可用（找不到浏览器/连不上 CDP）。
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import socket
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

BROWSERS = {
    "edge": [
        r"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        r"C:/Program Files/Microsoft/Edge/Application/msedge.exe",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "microsoft-edge",
    ],
    "chrome": [
        r"C:/Program Files/Google/Chrome/Application/chrome.exe",
        r"C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "google-chrome",
    ],
}


# --------------------------------------------------------------------------- #
# 最小 WebSocket 客户端（RFC 6455，仅文本帧）
# --------------------------------------------------------------------------- #
class WS:
    def __init__(self, url: str, timeout: float = 30.0):
        u = urllib.parse.urlparse(url)
        self.sock = socket.create_connection((u.hostname, u.port or 80), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        path = u.path + (f"?{u.query}" if u.query else "")
        req = (
            f"GET {path} HTTP/1.1\r\nHost: {u.hostname}:{u.port}\r\n"
            "Upgrade: websocket\r\nConnection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n"
        )
        self.sock.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise ConnectionError("websocket 握手失败：连接被关闭")
            buf += chunk
        head, self.buf = buf.split(b"\r\n\r\n", 1)
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise ConnectionError(f"websocket 握手失败：{head[:120]!r}")

    def _read(self, n: int) -> bytes:
        while len(self.buf) < n:
            chunk = self.sock.recv(65536)
            if not chunk:
                raise ConnectionError("websocket 已关闭")
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _frame(self, opcode: int, payload: bytes) -> None:
        mask = os.urandom(4)
        n = len(payload)
        header = bytearray([0x80 | opcode])
        if n < 126:
            header.append(0x80 | n)
        elif n < 65536:
            header.append(0x80 | 126)
            header += n.to_bytes(2, "big")
        else:
            header.append(0x80 | 127)
            header += n.to_bytes(8, "big")
        header += mask
        self.sock.sendall(bytes(header) + bytes(b ^ mask[i % 4] for i, b in enumerate(payload)))

    def send(self, text: str) -> None:
        self._frame(0x1, text.encode())

    def recv(self) -> str:
        b1, b2 = self._read(2)
        opcode, length = b1 & 0x0F, b2 & 0x7F
        if length == 126:
            length = int.from_bytes(self._read(2), "big")
        elif length == 127:
            length = int.from_bytes(self._read(8), "big")
        payload = self._read(length)
        if opcode == 0x8:
            raise ConnectionError("websocket 被服务端关闭")
        if opcode == 0x9:
            self._frame(0xA, payload)
            return self.recv()
        return payload.decode("utf-8", "replace")

    def close(self) -> None:
        try:
            self._frame(0x8, b"")
            self.sock.close()
        except Exception:
            pass


class CDP:
    def __init__(self, port: int, timeout: float = 40.0):
        deadline = time.time() + timeout
        last = None
        while time.time() < deadline:
            try:
                data = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json/list", timeout=1))
                pages = [t for t in data if t.get("type") == "page"]
                if pages:
                    self.ws = WS(pages[0]["webSocketDebuggerUrl"])
                    self._id = 0
                    self.events: list[dict] = []
                    return
            except Exception as exc:  # 浏览器还在启动
                last = exc
            time.sleep(0.4)
        raise ConnectionError(f"CDP 未就绪（端口 {port}）：{last}")

    def cmd(self, method: str, **params):
        self._id += 1
        mid = self._id
        self.ws.send(json.dumps({"id": mid, "method": method, "params": params}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(f"{method} 失败：{msg['error']}")
                return msg.get("result", {})
            if "method" in msg:
                self.events.append(msg)

    def eval(self, expr: str):
        r = self.cmd("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
        return r.get("result", {}).get("value")


# --------------------------------------------------------------------------- #
# 静态扫描
# --------------------------------------------------------------------------- #
ATTR_RE = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.I)
CSSURL_RE = re.compile(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", re.I)


def scan_static(html_path: Path, html: str) -> dict:
    refs: list[dict] = []
    for m in ATTR_RE.finditer(html):
        refs.append({"ref": m.group(1), "kind": "attr"})
    for m in CSSURL_RE.finditer(html):
        refs.append({"ref": m.group(1), "kind": "css"})

    seen, items = set(), []
    for r in refs:
        ref = r["ref"].strip()
        if not ref or ref.startswith(("#", "javascript:", "mailto:", "tel:")) or ref in seen:
            continue
        seen.add(ref)
        if ref.startswith("data:"):
            continue
        if ref.startswith(("http://", "https://", "//")):
            items.append({"ref": ref[:160], "type": "external", "exists": None})
            continue
        target = (html_path.parent / urllib.parse.unquote(ref.split("?")[0].split("#")[0])).resolve()
        items.append({
            "ref": ref[:160], "type": "relative",
            "exists": target.exists(), "resolved": str(target),
        })
    return {
        "external": [i for i in items if i["type"] == "external"],
        "relative": [i for i in items if i["type"] == "relative"],
        "missing": [i for i in items if i["type"] == "relative" and not i["exists"]],
    }


# --------------------------------------------------------------------------- #
# 渲染探针
# --------------------------------------------------------------------------- #
PROBE_JS = r"""
(() => {
  const vw = innerWidth, vh = innerHeight;
  const r = (el) => { const b = el.getBoundingClientRect();
    return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height),
            right: Math.round(b.right), bottom: Math.round(b.bottom)}; };
  const name = (el) => (el.tagName.toLowerCase()
    + (el.id ? '#' + el.id : '')
    + (typeof el.className === 'string' && el.className.trim()
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));

  // 关键块：业务组件、卡片、以及带定位的覆盖层
  const blocks = [...document.querySelectorAll('[data-component], .data-card, .card-column, [class*="-kpi"], [class*="-head"], [class*="mapnote"]')]
    .filter(el => el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0);

  const outOfBounds = [], zeroSize = [];
  blocks.forEach(el => {
    const b = r(el);
    if (b.right > vw + 2 || b.bottom > vh + 2 || b.x < -2 || b.y < -2)
      outOfBounds.push({el: name(el), ...b});
    if (b.w < 2 || b.h < 2) zeroSize.push({el: name(el), ...b});
  });

  // 重叠：跳过祖先/后代关系，按交叠面积占比判断
  const overlaps = [];
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], c = blocks[j];
      if (a.contains(c) || c.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();
      const ow = Math.min(ra.right, rc.right) - Math.max(ra.left, rc.left);
      const oh = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top);
      if (ow <= 2 || oh <= 2) continue;
      const area = ow * oh;
      const ratio = area / Math.min(ra.width * ra.height, rc.width * rc.height);
      if (ratio > 0.30) overlaps.push({
        a: name(a), b: name(c), ratio: Math.round(ratio * 100) / 100,
        area: Math.round(area)
      });
    }
  }

  // 覆盖层挂错父容器：绝对定位的大块元素，定位父容器明显窄于视口，
  // 且（溢出父容器 → 强信号）或（父容器是列/卡片 → 弱信号）
  // 注意：Chrome 会把 left:50% 的计算值解析成 px，不能靠计算值判断百分比
  const misParented = [];
  const positioned = [...document.querySelectorAll('body *')]
    .filter(el => getComputedStyle(el).position === 'absolute').slice(0, 400);
  positioned.forEach(el => {
    const b = el.getBoundingClientRect();
    const oversized = b.width >= 120 || b.height >= 60;
    if (!oversized) return;
    // 组件内部元素按其自身容器查询布局，不属于"覆盖层挂错父容器"
    if (el.closest('[data-component]')) return;
    // 卡片自带家具（标题、内容层）按设计系统定位在卡内，不是错挂
    if (el.matches('h1,h2,h3,.card-content,[class*="card-content"]')) return;
    let p = el.parentElement, parent = null;
    while (p && p !== document.body) {
      if (getComputedStyle(p).position !== 'static') { parent = p; break; }
      p = p.parentElement;
    }
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    if (!pr.width || pr.width >= vw * 0.6) return;
    const overflowX = b.right > pr.right + 2 || b.left < pr.left - 2;
    const cls = typeof parent.className === 'string' ? parent.className : '';
    const layoutParent = /card-column|data-card|(^|\s)card(\s|$)/.test(cls);
    const bigInParent = b.width >= pr.width * 0.6;  // 小徽标/图标不算覆盖层
    if (!overflowX && !(layoutParent && bigInParent)) return;
    misParented.push({
      el: name(el), parent: name(parent), parentWidth: Math.round(pr.width),
      viewportWidth: vw, overflowX,
      severity: overflowX ? 'error' : 'warn',
      hint: '绝对定位的覆盖层落在窄容器内，坐标按该容器而非整页计算'
    });
  });

  // 兄弟覆盖层重叠：同一父容器下、均绝对定位、均含可见文本的元素互相压叠
  // （典型场景：组件内一排并列卡片，宽度被覆盖失效后比步距宽，相邻压叠）
  const siblingOverlap = [];
  const holders = new Set();
  document.querySelectorAll('body *').forEach(el => {
    if (getComputedStyle(el).position === 'absolute') {
      const p = el.parentElement;
      if (p && p !== document.body) holders.add(p);   // body 级绝对层允许互相覆盖
    }
  });
  holders.forEach(parent => {
    if (!parent) return;
    const kids = [...parent.children].filter(el => {
      const cs = getComputedStyle(el);
      if (cs.position !== 'absolute') return false;
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (cs.pointerEvents === 'none') return false;
      if (!(el.textContent || '').trim()) return false;   // 纯装饰层不算
      const b = el.getBoundingClientRect();
      return b.width > 8 && b.height > 8;
    });
    for (let i = 0; i < kids.length; i++) {
      for (let j = i + 1; j < kids.length; j++) {
        const ra = kids[i].getBoundingClientRect(), rb = kids[j].getBoundingClientRect();
        const ow = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const oh = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ow <= 2 || oh <= 2) continue;
        const ratio = (ow * oh) / Math.min(ra.width * ra.height, rb.width * rb.height);
        if (ratio > 0.08 && ow >= 4) siblingOverlap.push({
          a: name(kids[i]), b: name(kids[j]), ratio: Math.round(ratio * 100) / 100,
          textA: kids[i].textContent.trim().slice(0, 16),
          textB: kids[j].textContent.trim().slice(0, 16)
        });
      }
    }
  });

  const brokenImg = [...document.images]
    .filter(i => i.currentSrc && i.complete && i.naturalWidth === 0)
    .map(i => ({src: i.currentSrc.slice(0, 120), cls: String(i.className).slice(0, 40)}));
  const deadVideo = [...document.querySelectorAll('video')]
    .map((v, idx) => ({idx, readyState: v.readyState, hasPoster: !!v.getAttribute('poster'),
                       src: (v.currentSrc || v.src || '').slice(0, 120)}))
    .filter(v => v.readyState === 0);

  // 可见滚动条：overflow 为 auto/scroll、实际发生溢出，而 scrollbar-width 未设为 none
  // （默认规则：滚动条隐藏、滚动能力保留；用户明确要求显示的页面用 --allow-scrollbar 降级）
  const visibleScrollbar = [...document.querySelectorAll('body *')]
    .filter(el => {
      const cs = getComputedStyle(el);
      const scrollable = cs.overflowY === 'auto' || cs.overflowY === 'scroll'
        || cs.overflowX === 'auto' || cs.overflowX === 'scroll';
      if (!scrollable) return false;
      if ((cs.scrollbarWidth || 'auto') === 'none') return false;
      return el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2;
    })
    .slice(0, 40)
    .map(el => ({el: name(el),
                 dy: Math.round(el.scrollHeight - el.clientHeight),
                 dx: Math.round(el.scrollWidth - el.clientWidth)}));

  // 页面承载披露/交接文案：「演示/待确认/示意底图/硬缺口/预览稿」等属于交接文档的信息，
  // 不应出现在可视文本中（屏幕阅读器专用 aria-label 不算）
  const DISCLOSE = /(演示|待确认|示意底图|非真实|硬缺口|占位图|预览稿)/;
  const disclosureText = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let tn;
  while ((tn = walker.nextNode()) && disclosureText.length < 40) {
    const t = tn.nodeValue.trim();
    if (!t || !DISCLOSE.test(t)) continue;
    const el = tn.parentElement;
    if (!el) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;               // 不可见节点
    if (cs.position === 'absolute' && b.width <= 2) continue; // clip 隐藏（无障碍层）
    disclosureText.push({el: name(el), text: t.slice(0, 60)});
  }

  return {viewport: {w: vw, h: vh},
          doc: {title: document.title, scrollHeight: document.documentElement.scrollHeight},
          counts: {blocks: blocks.length, components: document.querySelectorAll('[data-component]').length,
                   cards: document.querySelectorAll('.data-card').length},
          outOfBounds, zeroSize, overlaps, misParented, brokenImg, deadVideo,
          visibleScrollbar, disclosureText, siblingOverlap};
})()
"""


# --------------------------------------------------------------------------- #
def find_browser(kind: str) -> str | None:
    for key in ([kind] if kind != "auto" else ["edge", "chrome"]):
        for c in BROWSERS[key]:
            if Path(c).exists():
                return c
            from shutil import which
            if which(c):
                return c
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description="页面本地渲染核验（零依赖）")
    ap.add_argument("page")
    ap.add_argument("--shot")
    ap.add_argument("--json", dest="json_out")
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--height", type=int, default=1080)
    ap.add_argument("--browser", default="auto", choices=["auto", "edge", "chrome"])
    ap.add_argument("--allow-external", action="store_true",
                    help="允许外部 http(s) 依赖（默认视为风险项但不判失败）")
    ap.add_argument("--allow-scrollbar", action="store_true",
                    help="允许显示可见滚动条（默认规则：隐藏滚动条、保留滚动，除非用户明确要求）")
    ap.add_argument("--allow-disclosure", action="store_true",
                    help="允许页面出现披露/交接文案（默认规则：此类文案只进交接文档，不进页面）")
    ap.add_argument("--port", type=int, default=0)
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    page = Path(args.page).resolve()
    if not page.exists():
        print(f"页面不存在：{page}", file=sys.stderr)
        return 2

    html = page.read_text(encoding="utf-8", errors="replace")
    static = scan_static(page, html)

    exe = find_browser(args.browser)
    if not exe:
        print("未找到本机 Edge/Chrome，无法做渲染核验", file=sys.stderr)
        return 2

    port = args.port or int(os.environ.get("VERIFY_PAGE_PORT", "0")) or 9333
    proc = subprocess.Popen(
        [exe, "--headless", "--disable-gpu", "--hide-scrollbars",
         f"--remote-debugging-port={port}", f"--window-size={args.width},{args.height}",
         "--autoplay-policy=no-user-gesture-required", page.as_uri()],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    probe = {}
    shot_ok = None
    try:
        cdp = CDP(port)
        cdp.cmd("Page.enable")
        cdp.cmd("Runtime.enable")
        cdp.cmd("Log.enable")
        time.sleep(2.5)
        probe = cdp.eval(PROBE_JS) or {}
        if args.shot:
            data = cdp.cmd("Page.captureScreenshot", format="png")["data"]
            Path(args.shot).write_bytes(base64.b64decode(data))
            shot_ok = str(Path(args.shot).resolve())
        cdp.ws.close()
    except Exception as exc:
        print(f"渲染核验失败（环境问题）：{exc}", file=sys.stderr)
        return 2
    finally:
        proc.terminate()

    problems: list[dict] = []
    for m in static["missing"]:
        problems.append({"level": "error", "code": "missing-relative-asset",
                         "detail": m["ref"], "resolved": m["resolved"]})
    for e in static["external"]:
        problems.append({"level": "error" if not args.allow_external else "warn",
                         "code": "external-dependency", "detail": e["ref"]})
    for o in probe.get("outOfBounds", []):
        problems.append({"level": "error", "code": "out-of-bounds", "detail": o["el"],
                         "box": {k: o[k] for k in ("x", "y", "w", "h")}})
    for o in probe.get("overlaps", []):
        problems.append({"level": "error", "code": "overlap", "detail": f"{o['a']} × {o['b']}",
                         "ratio": o["ratio"]})
    for o in probe.get("misParented", []):
        problems.append({"level": o.get("severity", "error"), "code": "overlay-parent",
                         "detail": f"{o['el']} 落在 {o['parent']}（宽 {o['parentWidth']} / 视口 {o['viewportWidth']}）",
                         "hint": o["hint"]})
    for o in probe.get("brokenImg", []):
        problems.append({"level": "error", "code": "broken-image", "detail": o["src"]})
    for v in probe.get("deadVideo", []):
        problems.append({"level": "warn" if v["hasPoster"] else "error", "code": "video-not-playing",
                         "detail": f"video#{v['idx']} readyState=0 src={v['src']}",
                         "hint": "流不可达；无 poster 会在该位置显示黑块"})
    for o in probe.get("visibleScrollbar", []):
        problems.append({"level": "warn" if args.allow_scrollbar else "error", "code": "visible-scrollbar",
                         "detail": f"{o['el']} 溢出 dy={o['dy']} dx={o['dx']}",
                         "hint": "滚动条应隐藏（scrollbar-width:none + ::-webkit-scrollbar{display:none}），"
                                 "保留滚动能力；用户明确要求显示时用 --allow-scrollbar 降级"})
    for o in probe.get("siblingOverlap", []):
        problems.append({"level": "error", "code": "sibling-overlap",
                         "detail": f"{o['textA'] or o['a']} × {o['textB'] or o['b']}（交叠 {int(o['ratio'] * 100)}%）",
                         "hint": "同父级绝对定位的文本块互相压叠；组件内并列卡片的宽度覆盖可能未生效（特异性打平）"})
    for o in probe.get("disclosureText", []):
        problems.append({"level": "warn" if args.allow_disclosure else "error", "code": "disclosure-text",
                         "detail": f"{o['el']}：「{o['text']}」",
                         "hint": "披露/交接文案（演示、待确认、示意底图、硬缺口、预览稿等）只进交接文档，"
                                 "不进页面；确需保留时用 --allow-disclosure 降级并在 render-checks.md 记录理由"})

    errors = [p for p in problems if p["level"] == "error"]
    report = {
        "page": str(page),
        "browser": exe,
        "viewport": probe.get("viewport"),
        "doc": probe.get("doc"),
        "counts": probe.get("counts"),
        "static": {"external": len(static["external"]), "relative": len(static["relative"]),
                   "missing": len(static["missing"])},
        "screenshot": shot_ok,
        "problems": problems,
        "result": "fail" if errors else "pass",
    }

    if args.json_out:
        Path(args.json_out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    if not args.quiet:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    for p in errors:
        print(f"[ERROR] {p['code']}: {p['detail']}", file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
