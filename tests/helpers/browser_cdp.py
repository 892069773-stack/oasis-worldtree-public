"""Pure-Python Chrome DevTools Protocol (CDP) driver for headless Chrome E2E tests."""

from __future__ import annotations

import base64
from dataclasses import dataclass, field
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import subprocess
import tempfile
import threading
import time
from typing import Any, Dict, List, Optional

import requests
from websockets.sync.client import connect as ws_connect


CHROME_BIN = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def _find_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


@dataclass
class _SessionBuffers:
    console_errors: List[str] = field(default_factory=list)
    page_errors: List[str] = field(default_factory=list)
    failed_requests: List[Dict[str, Any]] = field(default_factory=list)
    event_hook: Optional[Any] = None


class BrowserCDP:
    """Manages a single headless Chrome process and multiplexed CDP WebSocket."""

    def __init__(self, user_data_dir: Optional[Path] = None, headless: bool = True) -> None:
        self._owns_user_data_dir = user_data_dir is None
        self.user_data_dir = Path(user_data_dir) if user_data_dir else Path(tempfile.mkdtemp(prefix="oasis_cdp_"))
        self.port = _find_free_port()
        self.proc: Optional[subprocess.Popen] = None
        self._ws = None
        self._cmd_id = 0
        self._lock = threading.RLock()
        self._responses: Dict[int, Dict[str, Any]] = {}
        self._noreply_ids: set[int] = set()
        self._sessions: Dict[str, _SessionBuffers] = {}
        self._closed = False

        if not Path(CHROME_BIN).exists():
            raise FileNotFoundError(f"Chrome binary not found at {CHROME_BIN}")

        args = [
            CHROME_BIN,
            "--headless=new" if headless else "",
            f"--remote-debugging-port={self.port}",
            f"--user-data-dir={self.user_data_dir}",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            "--disable-features=Translate,OptimizationHints",
            "--autoplay-policy=no-user-gesture-required",
            "--disable-gpu",
            "--window-size=1440,900",
            "about:blank",
        ]
        args = [a for a in args if a]
        self.proc = subprocess.Popen(
            args,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            start_new_session=True,
        )
        ws_url = self._wait_for_debugger_ws(timeout=12.0)
        self._ws = ws_connect(ws_url, max_size=32 * 1024 * 1024, open_timeout=5.0, close_timeout=2.0)

    def _wait_for_debugger_ws(self, timeout: float = 12.0) -> str:
        deadline = time.monotonic() + timeout
        last_err: Optional[BaseException] = None
        while time.monotonic() < deadline:
            if self.proc and self.proc.poll() is not None:
                raise RuntimeError(f"Chrome exited early with code {self.proc.returncode}")
            try:
                resp = requests.get(f"http://127.0.0.1:{self.port}/json/version", timeout=1.0)
                if resp.status_code == 200:
                    data = resp.json()
                    ws_url = data.get("webSocketDebuggerUrl")
                    if ws_url:
                        return str(ws_url)
            except BaseException as exc:
                last_err = exc
            time.sleep(0.1)
        raise TimeoutError(f"Timed out waiting for Chrome CDP on port {self.port}: {last_err}")

    def _handle_event(self, msg: Dict[str, Any]) -> None:
        sid = msg.get("sessionId")
        if not sid or sid not in self._sessions:
            return
        buf = self._sessions[sid]
        method = msg.get("method", "")
        params = msg.get("params") or {}
        if method == "Runtime.consoleAPICalled":
            if params.get("type") == "error":
                args_txt = " ".join(
                    str(a.get("value") or a.get("description") or a.get("type") or "")
                    for a in params.get("args", [])
                )
                buf.console_errors.append(args_txt.strip() or "console.error")
        elif method == "Log.entryAdded":
            entry = params.get("entry") or {}
            if entry.get("level") == "error":
                entry_url = str(entry.get("url") or "")
                entry_text = str(entry.get("text") or "log.error")
                is_favicon_404 = (
                    entry.get("source") == "network"
                    and entry_url.split("?", 1)[0].endswith("/favicon.ico")
                    and "404" in entry_text
                )
                if not is_favicon_404:
                    buf.console_errors.append(entry_text)
        elif method == "Runtime.exceptionThrown":
            det = params.get("exceptionDetails") or {}
            exc = det.get("exception") or {}
            desc = exc.get("description") or det.get("text") or "uncaught exception"
            buf.page_errors.append(str(desc))
        elif method == "Network.responseReceived":
            resp = params.get("response") or {}
            status = int(resp.get("status") or 0)
            url = str(resp.get("url") or "")
            if status >= 400 and "favicon.ico" not in url:
                buf.failed_requests.append({"url": url, "status": status})
        elif method == "Network.loadingFailed":
            url = str(params.get("blockedReason") or params.get("errorText") or "loadingFailed")
            # Ignore intentional cancellations on navigation/teardown
            if not params.get("canceled"):
                buf.failed_requests.append({"url": url, "status": 0, "error": params.get("errorText")})
        if buf.event_hook is not None:
            buf.event_hook(method, params)

    def send_noreply(
        self,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        session_id: Optional[str] = None,
    ) -> None:
        with self._lock:
            if self._closed or self._ws is None:
                return
            self._cmd_id += 1
            cid = self._cmd_id
            self._noreply_ids.add(cid)
            payload: Dict[str, Any] = {"id": cid, "method": method}
            if params is not None:
                payload["params"] = params
            if session_id is not None:
                payload["sessionId"] = session_id
            self._ws.send(json.dumps(payload))

    def call(
        self,
        method: str,
        params: Optional[Dict[str, Any]] = None,
        session_id: Optional[str] = None,
        timeout: float = 12.0,
    ) -> Dict[str, Any]:
        with self._lock:
            if self._closed or self._ws is None:
                raise RuntimeError("BrowserCDP is closed")
            self._cmd_id += 1
            cid = self._cmd_id
            payload: Dict[str, Any] = {"id": cid, "method": method}
            if params is not None:
                payload["params"] = params
            if session_id is not None:
                payload["sessionId"] = session_id
            self._ws.send(json.dumps(payload))

            deadline = time.monotonic() + timeout
            while cid not in self._responses:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise TimeoutError(f"CDP command {method} timed out after {timeout}s")
                try:
                    raw = self._ws.recv(timeout=min(remaining, 1.0))
                except TimeoutError:
                    continue
                msg = json.loads(raw)
                if "id" in msg:
                    rid = int(msg["id"])
                    if rid in self._noreply_ids:
                        self._noreply_ids.discard(rid)
                    else:
                        self._responses[rid] = msg
                else:
                    self._handle_event(msg)

            resp = self._responses.pop(cid)
            if "error" in resp:
                raise RuntimeError(f"CDP {method} failed: {resp['error']}")
            return resp.get("result") or {}

    def pump_events(self, session_id: Optional[str] = None, duration: float = 0.05) -> None:
        with self._lock:
            if self._closed or self._ws is None:
                return
            deadline = time.monotonic() + duration
            while time.monotonic() < deadline:
                try:
                    raw = self._ws.recv(timeout=0.02)
                except TimeoutError:
                    break
                except Exception:
                    break
                msg = json.loads(raw)
                if "id" in msg:
                    rid = int(msg["id"])
                    if rid in self._noreply_ids:
                        self._noreply_ids.discard(rid)
                    else:
                        self._responses[rid] = msg
                else:
                    self._handle_event(msg)

    def create_page(self, width: int = 1440, height: int = 900, dpr: float = 1.0) -> "PageSession":
        ctx = self.call("Target.createBrowserContext")
        ctx_id = ctx["browserContextId"]
        target = self.call(
            "Target.createTarget",
            {"url": "about:blank", "browserContextId": ctx_id, "width": width, "height": height},
        )
        target_id = target["targetId"]
        attached = self.call("Target.attachToTarget", {"targetId": target_id, "flatten": True})
        session_id = attached["sessionId"]
        self._sessions[session_id] = _SessionBuffers()
        page = PageSession(self, ctx_id, target_id, session_id, self._sessions[session_id])
        page.enable_domains()
        page.set_viewport(width=width, height=height, dpr=dpr)
        return page

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        if self._ws is not None:
            try:
                self.call("Browser.close", timeout=1.5)
            except Exception:
                pass
            try:
                self._ws.close()
            except Exception:
                pass
            self._ws = None
        if self.proc is not None:
            try:
                pgid = os.getpgid(self.proc.pid)
                os.killpg(pgid, signal.SIGTERM)
                self.proc.wait(timeout=3.0)
            except Exception:
                try:
                    pgid = os.getpgid(self.proc.pid)
                    os.killpg(pgid, signal.SIGKILL)
                    self.proc.wait(timeout=2.0)
                except Exception:
                    pass
            self.proc = None
        if self._owns_user_data_dir:
            shutil.rmtree(self.user_data_dir, ignore_errors=True)


class PageSession:
    """Isolated BrowserContext + CDP Page session."""

    def __init__(
        self,
        browser: BrowserCDP,
        context_id: str,
        target_id: str,
        session_id: str,
        buffers: _SessionBuffers,
    ) -> None:
        self.browser = browser
        self.context_id = context_id
        self.target_id = target_id
        self.session_id = session_id
        self._buffers = buffers
        self._closed = False
        self._width = 1440
        self._height = 900

    @property
    def console_errors(self) -> List[str]:
        self.browser.pump_events(self.session_id, 0.03)
        return list(self._buffers.console_errors)

    @property
    def page_errors(self) -> List[str]:
        self.browser.pump_events(self.session_id, 0.03)
        return list(self._buffers.page_errors)

    @property
    def failed_requests(self) -> List[Dict[str, Any]]:
        self.browser.pump_events(self.session_id, 0.03)
        return list(self._buffers.failed_requests)

    def clear_errors(self) -> None:
        self._buffers.console_errors.clear()
        self._buffers.page_errors.clear()
        self._buffers.failed_requests.clear()

    def call(self, method: str, params: Optional[Dict[str, Any]] = None, timeout: float = 12.0) -> Dict[str, Any]:
        return self.browser.call(method, params=params, session_id=self.session_id, timeout=timeout)

    def set_event_hook(self, hook: Optional[Any]) -> None:
        self._buffers.event_hook = hook

    def send_noreply(self, method: str, params: Optional[Dict[str, Any]] = None) -> None:
        self.browser.send_noreply(method, params=params, session_id=self.session_id)

    def enable_domains(self) -> None:
        for dom in ("Page", "Runtime", "Log", "Network", "DOM"):
            self.call(f"{dom}.enable")

    def set_viewport(self, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
        self._width = width
        self._height = height
        self.call(
            "Emulation.setDeviceMetricsOverride",
            {
                "width": width,
                "height": height,
                "deviceScaleFactor": float(dpr),
                "mobile": False,
            },
        )

    def goto(self, url: str, wait_ready: bool = True, timeout: float = 15.0) -> None:
        self.call("Page.navigate", {"url": url}, timeout=timeout)
        if wait_ready:
            self.wait_for("document.readyState === 'complete'", timeout=timeout)
            time.sleep(0.25)
            self.browser.pump_events(self.session_id, 0.05)

    def reload(self, wait_ready: bool = True, timeout: float = 15.0) -> None:
        self.call("Page.reload", {"ignoreCache": False}, timeout=timeout)
        if wait_ready:
            self.wait_for("document.readyState === 'complete'", timeout=timeout)
            time.sleep(0.25)
            self.browser.pump_events(self.session_id, 0.05)

    def eval(self, expression: str, timeout: float = 10.0) -> Any:
        res = self.call(
            "Runtime.evaluate",
            {
                "expression": f"(() => {{ return ({expression}); }})()",
                "returnByValue": True,
                "awaitPromise": True,
            },
            timeout=timeout,
        )
        if "exceptionDetails" in res:
            det = res["exceptionDetails"]
            exc = det.get("exception") or {}
            raise RuntimeError(f"JS eval exception: {exc.get('description') or det.get('text')}")
        return (res.get("result") or {}).get("value")

    def exec(self, statements: str, timeout: float = 10.0) -> Any:
        res = self.call(
            "Runtime.evaluate",
            {
                "expression": f"(async () => {{ {statements} }})()",
                "returnByValue": True,
                "awaitPromise": True,
            },
            timeout=timeout,
        )
        if "exceptionDetails" in res:
            det = res["exceptionDetails"]
            exc = det.get("exception") or {}
            raise RuntimeError(f"JS exec exception: {exc.get('description') or det.get('text')}")
        return (res.get("result") or {}).get("value")

    def wait_for(self, js_predicate: str, timeout: float = 10.0, poll: float = 0.08) -> Any:
        deadline = time.monotonic() + timeout
        last_val = None
        while time.monotonic() < deadline:
            try:
                last_val = self.eval(js_predicate, timeout=min(4.0, timeout))
                if last_val:
                    return last_val
            except Exception:
                pass
            self.browser.pump_events(self.session_id, poll)
            time.sleep(poll)
        raise TimeoutError(f"Timed out waiting for predicate: {js_predicate} (last={last_val!r})")

    def exists(self, selector: str) -> bool:
        return bool(self.eval(f"!!document.querySelector({json.dumps(selector)})"))

    def is_visible(self, selector: str) -> bool:
        return bool(
            self.exec(
                f"""
                const el = document.querySelector({json.dumps(selector)});
                if (!el) return false;
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
                """
            )
        )

    def click(self, selector: str, timeout: float = 8.0) -> None:
        sel_js = json.dumps(selector)
        self.wait_for(
            f"""(() => {{
                const el = document.querySelector({sel_js});
                if (!el) return false;
                const rpgRoot = el.closest && el.closest('#oasis-rpg-root');
                if (rpgRoot && !rpgRoot.classList.contains('open')) return false;
                let cur = el;
                while (cur && cur.nodeType === 1) {{
                    const st = getComputedStyle(cur);
                    if (
                        st.display === 'none' ||
                        st.visibility === 'hidden' ||
                        st.pointerEvents === 'none' ||
                        parseFloat(st.opacity) === 0
                    ) {{
                        return false;
                    }}
                    cur = cur.parentElement;
                }}
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
            }})()""",
            timeout=timeout,
        )
        self.exec(
            f"document.querySelector({sel_js})?.scrollIntoView({{ block: 'center', inline: 'center', behavior: 'instant' }});"
        )
        # Wait for scroll/transition bounding-box stability and unobstructed hit target before dispatching mouse coordinates
        prev_rect = self.get_rect(selector)
        stable_deadline = time.monotonic() + min(1.5, timeout)
        while time.monotonic() < stable_deadline:
            time.sleep(0.04)
            cur_rect = self.get_rect(selector)
            if (
                prev_rect
                and cur_rect
                and cur_rect["width"] > 0
                and cur_rect["height"] > 0
                and abs(cur_rect["left"] - prev_rect["left"]) < 0.5
                and abs(cur_rect["top"] - prev_rect["top"]) < 0.5
                and abs(cur_rect["width"] - prev_rect["width"]) < 0.5
                and abs(cur_rect["height"] - prev_rect["height"]) < 0.5
            ):
                cx_chk = cur_rect["left"] + cur_rect["width"] / 2.0
                cy_chk = cur_rect["top"] + cur_rect["height"] / 2.0
                hit_ok = self.eval(
                    f"""(() => {{
                        const el = document.querySelector({sel_js});
                        if (!el) return false;
                        const hit = document.elementFromPoint({cx_chk}, {cy_chk});
                        return !!(hit && (hit === el || el.contains(hit)));
                    }})()"""
                )
                prev_rect = cur_rect
                if hit_ok:
                    break
            else:
                prev_rect = cur_rect

        rect = prev_rect or self.get_rect(selector)
        if rect and rect["width"] > 0 and rect["height"] > 0:
            cx = rect["left"] + rect["width"] / 2.0
            cy = rect["top"] + rect["height"] / 2.0
            self.click_xy(cx, cy)
        else:
            self.exec(f"document.querySelector({sel_js}).click();")

    def click_xy(self, x: float, y: float) -> None:
        for ev_type in ("mouseMoved", "mousePressed", "mouseReleased"):
            params: Dict[str, Any] = {"type": ev_type, "x": float(x), "y": float(y), "button": "left"}
            if ev_type != "mouseMoved":
                params["clickCount"] = 1
            self.call("Input.dispatchMouseEvent", params)
        self.browser.pump_events(self.session_id, 0.05)

    def click_canvas_norm(self, nx: float, ny: float) -> None:
        rect = self.get_rect("#diorama-canvas")
        assert rect is not None, "#diorama-canvas not found"
        cx = rect["left"] + nx * rect["width"]
        cy = rect["top"] + ny * rect["height"]
        self.click_xy(cx, cy)

    def fill(self, selector: str, text: str, timeout: float = 8.0) -> None:
        self.wait_for(f"!!document.querySelector({json.dumps(selector)})", timeout=timeout)
        ok = self.exec(
            f"""
            const el = document.querySelector({json.dumps(selector)});
            if (!el) return false;
            el.focus();
            el.value = {json.dumps(text)};
            el.dispatchEvent(new Event('input', {{ bubbles: true }}));
            el.dispatchEvent(new Event('change', {{ bubbles: true }}));
            return true;
            """
        )
        assert ok, f"Failed to fill {selector}"
        self.browser.pump_events(self.session_id, 0.04)

    def select_option(self, selector: str, value: str, timeout: float = 8.0) -> None:
        self.wait_for(f"!!document.querySelector({json.dumps(selector)})", timeout=timeout)
        res = self.exec(
            f"""
            const el = document.querySelector({json.dumps(selector)});
            if (!el) return false;
            el.value = {json.dumps(value)};
            el.dispatchEvent(new Event('input', {{ bubbles: true }}));
            el.dispatchEvent(new Event('change', {{ bubbles: true }}));
            return el.value === {json.dumps(value)};
            """
        )
        assert res, f"Option {value!r} not selectable on {selector}"
        self.browser.pump_events(self.session_id, 0.05)

    def press_key(self, key: str, code: Optional[str] = None, key_code: Optional[int] = None) -> None:
        if code is None:
            if len(key) == 1 and key.isalpha():
                code = f"Key{key.upper()}"
            elif key == "Escape":
                code = "Escape"
            elif key == "Enter":
                code = "Enter"
            elif key == " ":
                code = "Space"
            else:
                code = key
        if key_code is None:
            if len(key) == 1:
                key_code = ord(key.upper())
            elif key == "Escape":
                key_code = 27
            elif key == "Enter":
                key_code = 13
            elif key == " ":
                key_code = 32
            else:
                key_code = 0
        for ev_type in ("keyDown", "keyUp"):
            self.call(
                "Input.dispatchKeyEvent",
                {
                    "type": ev_type,
                    "key": key,
                    "code": code,
                    "windowsVirtualKeyCode": key_code,
                    "nativeVirtualKeyCode": key_code,
                },
            )
        self.browser.pump_events(self.session_id, 0.05)

    def get_rect(self, selector: str) -> Optional[Dict[str, float]]:
        return self.exec(
            f"""
            const el = document.querySelector({json.dumps(selector)});
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return {{
                left: r.left, top: r.top, right: r.right, bottom: r.bottom,
                width: r.width, height: r.height,
                scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
                scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
                innerWidth: window.innerWidth, innerHeight: window.innerHeight
            }};
            """
        )

    def assert_modal_no_overflow(self, selector: str, label: str = "") -> Dict[str, Any]:
        tag = label or selector
        # Wait briefly for any modal entrance CSS transform transition to settle
        prev_r = self.get_rect(selector)
        settle_deadline = time.monotonic() + 0.6
        while time.monotonic() < settle_deadline:
            time.sleep(0.05)
            cur_r = self.get_rect(selector)
            if (
                prev_r
                and cur_r
                and abs(cur_r["left"] - prev_r["left"]) < 0.5
                and abs(cur_r["top"] - prev_r["top"]) < 0.5
                and abs(cur_r["right"] - prev_r["right"]) < 0.5
                and abs(cur_r["bottom"] - prev_r["bottom"]) < 0.5
            ):
                break
            prev_r = cur_r
        report = self.exec(
            f"""
            const box = document.querySelector({json.dumps(selector)});
            if (!box) return {{ exists: false }};
            const br = box.getBoundingClientRect();
            const body = box.querySelector('#oasis-rpg-body') || box.querySelector('#oasis-rpg-slot') || box.querySelector('.rpg-slot-host');
            const bodyRect = body ? body.getBoundingClientRect() : null;
            const bodyOverflow = body ? (body.scrollWidth > body.clientWidth + 4) : false;
            const subContainers = Array.from(box.querySelectorAll('#oasis-rpg-body, #oasis-rpg-slot, .rpg-slot-host')).map(s => ({{
                id: s.id || '',
                cls: (s.className || '').toString().slice(0, 40),
                scrollWidth: s.scrollWidth,
                clientWidth: s.clientWidth,
                overflow: s.scrollWidth > s.clientWidth + 4
            }}));
            const hits = [];
            for (const el of box.querySelectorAll('*')) {{
                const st = getComputedStyle(el);
                if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) continue;
                const r = el.getBoundingClientRect();
                if (r.width <= 0 || r.height <= 0) continue;
                let cur = el.parentElement;
                let inHScroll = false;
                while (cur && cur !== box) {{
                    const cst = getComputedStyle(cur);
                    if ((cst.overflowX === 'auto' || cst.overflowX === 'scroll') && cur.clientWidth > 0) {{
                        inHScroll = true;
                        break;
                    }}
                    cur = cur.parentElement;
                }}
                if (inHScroll) continue;
                const rectOverBox = (r.right > br.right + 4 || r.left < br.left - 4);
                const rectOverBody = bodyRect ? (r.right > bodyRect.right + 4 || r.left < bodyRect.left - 4) : false;
                const isHScrollSelf = (st.overflowX === 'auto' || st.overflowX === 'scroll');
                const isEllipsisText = (st.overflowX === 'hidden' && (st.textOverflow === 'ellipsis' || st.whiteSpace === 'nowrap'));
                const swOver = !isHScrollSelf && !isEllipsisText && el.clientWidth > 0 && (el.scrollWidth > el.clientWidth + 4);
                if (rectOverBox || rectOverBody || swOver) {{
                    hits.push({{
                        tag: el.tagName,
                        id: el.id || '',
                        cls: (el.className || '').toString().slice(0, 40),
                        rectOverBox,
                        rectOverBody,
                        swOver,
                        elRight: Math.round(r.right),
                        boxRight: Math.round(br.right),
                        elLeft: Math.round(r.left),
                        boxLeft: Math.round(br.left),
                        scrollWidth: el.scrollWidth,
                        clientWidth: el.clientWidth
                    }});
                }}
            }}
            return {{
                exists: true,
                left: br.left,
                top: br.top,
                right: br.right,
                bottom: br.bottom,
                width: br.width,
                height: br.height,
                scrollWidth: box.scrollWidth,
                clientWidth: box.clientWidth,
                innerWidth: window.innerWidth,
                innerHeight: window.innerHeight,
                bodyOverflow,
                subContainers,
                hits: hits.slice(0, 8)
            }};
            """
        )
        assert report and report.get("exists"), f"R6 modal missing ({tag}): {selector}"
        assert report["scrollWidth"] <= report["clientWidth"] + 4, f"R6 outer horizontal overflow in {tag}: {report}"
        assert (
            report["left"] >= 0
            and report["top"] >= 0
            and report["right"] <= report["innerWidth"]
            and report["bottom"] <= report["innerHeight"]
        ), f"R6 modal clipped outside viewport in {tag}: {report}"
        assert not report["bodyOverflow"] and not any(
            sc["overflow"] for sc in report.get("subContainers", [])
        ), f"R6 modal body/slot overflow in {tag}: {report['subContainers']}"
        assert not report["hits"], f"R6 modal descendant horizontal overflow/clipping in {tag}: {report['hits']}"
        return report

    def has_any_backdrop_filter(self) -> List[Dict[str, str]]:
        return self.exec(
            """
            const hits = [];
            for (const el of document.querySelectorAll('*')) {
                const st = getComputedStyle(el);
                const bf = st.backdropFilter || '';
                const wbf = st.webkitBackdropFilter || '';
                if ((bf && bf !== 'none') || (wbf && wbf !== 'none')) {
                    hits.push({
                        tag: el.tagName,
                        id: el.id || '',
                        cls: (el.className || '').toString().slice(0, 60),
                        backdropFilter: bf || wbf
                    });
                }
            }
            return hits;
            """
        )

    def screenshot(self, path: str | Path) -> Path:
        out = Path(path)
        out.parent.mkdir(parents=True, exist_ok=True)
        res = self.call("Page.captureScreenshot", {"format": "png"})
        out.write_bytes(base64.b64decode(res["data"]))
        return out

    def assert_no_runtime_errors(self, allow_network_4xx: bool = False) -> None:
        self.browser.pump_events(self.session_id, 0.05)
        errs = list(self._buffers.console_errors)
        perrs = list(self._buffers.page_errors)
        net = [
            r for r in self._buffers.failed_requests
            if not (allow_network_4xx and 400 <= int(r.get("status", 0)) < 500)
        ]
        assert not errs, f"Unexpected console.error: {errs}"
        assert not perrs, f"Unexpected pageerror: {perrs}"
        assert not net, f"Unexpected failed network requests: {net}"

    def close(self) -> None:
        if self._closed:
            return
        self._closed = True
        try:
            self.browser.call("Target.closeTarget", {"targetId": self.target_id}, timeout=2.0)
        except Exception:
            pass
        try:
            self.browser.call("Target.disposeBrowserContext", {"browserContextId": self.context_id}, timeout=2.0)
        except Exception:
            pass
        self.browser._sessions.pop(self.session_id, None)
