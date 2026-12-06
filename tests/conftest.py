"""Shared pytest fixtures: fake Ark upstream + Oasis Edge server subprocess."""
import json
import os
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(Path(__file__).resolve().parent))


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class _FakeArk(BaseHTTPRequestHandler):
    calls = []

    def log_message(self, *a):
        pass

    def do_POST(self):
        n = int(self.headers.get("Content-Length") or 0)
        body = json.loads(self.rfile.read(n) or b"{}")
        _FakeArk.calls.append({"auth": self.headers.get("Authorization"), "body": body})
        last = body.get("messages", [{}])[-1].get("content", "")
        if "FORCE_UPSTREAM_500" in last:
            self.send_response(500)
            self.end_headers()
            return
        out = json.dumps({
            "id": "fake-1", "object": "chat.completion", "model": body.get("model"),
            "choices": [{"index": 0, "message": {"role": "assistant", "content": "（假豆包）你好呀，我是测试 NPC～"}, "finish_reason": "stop"}],
            "usage": {"total_tokens": 12},
        }, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)


@pytest.fixture(scope="session")
def fake_ark():
    port = free_port()
    srv = ThreadingHTTPServer(("127.0.0.1", port), _FakeArk)
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    yield {"base": f"http://127.0.0.1:{port}", "calls": _FakeArk.calls}
    srv.shutdown()


def _wait(url, timeout=15):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            urllib.request.urlopen(url, timeout=2)
            return
        except Exception:
            time.sleep(0.2)
    raise RuntimeError("not ready: " + url)


def _spawn_edge(env_extra):
    port = free_port()
    env = dict(os.environ)
    for k in ("VOLC_ARK_API_KEY", "VOLC_ARK_BASE_URL", "VOLC_ARK_MODEL"):
        env.pop(k, None)
    env.update(env_extra)
    env["PORT"] = str(port)
    proc = subprocess.Popen([sys.executable, str(REPO / "server" / "oasis_edge_server.py")], cwd=str(REPO), env=env,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    base = f"http://127.0.0.1:{port}"
    _wait(base + "/api/oasis/health")
    return proc, base


@pytest.fixture(scope="session")
def edge(fake_ark):
    proc, base = _spawn_edge({
        "VOLC_ARK_API_KEY": "test-key-not-real-123456",
        "VOLC_ARK_BASE_URL": fake_ark["base"],
        "VOLC_ARK_MODEL": "doubao-test-model",
        "OASIS_AI_RPM_PER_IP": "8",
        "OASIS_ALLOWED_ORIGINS": "https://allowed.example.com",
    })
    yield base
    proc.terminate()


@pytest.fixture(scope="session")
def edge_e2e(fake_ark):
    """Separate instance for browser tests so backend rate-limit tests can't starve them."""
    proc, base = _spawn_edge({
        "VOLC_ARK_API_KEY": "test-key-not-real-123456",
        "VOLC_ARK_BASE_URL": fake_ark["base"],
        "VOLC_ARK_MODEL": "doubao-test-model",
        "OASIS_AI_RPM_PER_IP": "200",
    })
    yield base
    proc.terminate()


@pytest.fixture(scope="session")
def edge_no_ai():
    proc, base = _spawn_edge({"OASIS_DOTENV_DISABLE": "1", "VOLC_ARK_API_KEY": ""})
    yield base
    proc.terminate()
