"""Pytest fixtures for Oasis Worldtree opaque-box E2E tests."""

from __future__ import annotations

import atexit
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import time
from typing import Callable, Iterator, List, Optional

import pytest
import requests

E2E_DIR = Path(__file__).resolve().parent
if str(E2E_DIR) not in sys.path:
    sys.path.insert(0, str(E2E_DIR))

from helpers.api_client import OasisApiClient
from helpers.browser_cdp import BrowserCDP, PageSession


ROOT_DIR = Path(__file__).resolve().parents[2]
ISOLATED_HOST = "127.0.0.1"
ISOLATED_PORT = 18804


def _port_open(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.3)
        return s.connect_ex((host, port)) == 0


def _terminate_server(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    try:
        proc.terminate()
        proc.wait(timeout=5.0)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=2.0)


@pytest.fixture(scope="session")
def oasis_server_controller(tmp_path_factory: pytest.TempPathFactory):
    """Manage either external OASIS_TEST_URL or isolated :18804 server."""
    external = (os.environ.get("OASIS_TEST_URL") or os.environ.get("BASE_URL") or "").strip()
    if external:
        yield {"base_url": external.rstrip("/"), "isolated": False, "db_path": None}
        return

    if _port_open(ISOLATED_HOST, ISOLATED_PORT):
        raise RuntimeError(
            f"Port {ISOLATED_HOST}:{ISOLATED_PORT} is already in use by another process. "
            "Free port 18804 or pass OASIS_TEST_URL=http://127.0.0.1:8800 explicitly."
        )

    db_dir = tmp_path_factory.mktemp("oasis_e2e_db")
    db_path = db_dir / "oasis_e2e.db"
    env = os.environ.copy()
    env["HOST"] = ISOLATED_HOST
    env["PORT"] = str(ISOLATED_PORT)
    env["OASIS_DB_PATH"] = str(db_path)
    env["OASIS_VERBOSE_LOG"] = "0"
    # Ensure deterministic fallback testing unless explicitly testing external keys
    for key in ("OPENAI_API_KEY", "GEMINI_API_KEY", "ZHIPUAI_API_KEY", "AI_GATEWAY_API_KEY"):
        env.pop(key, None)

    def _spawn() -> subprocess.Popen:
        proc = subprocess.Popen(
            [sys.executable, str(ROOT_DIR / "oasis_sync_server.py")],
            cwd=str(ROOT_DIR),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        deadline = time.monotonic() + 12.0
        url = f"http://{ISOLATED_HOST}:{ISOLATED_PORT}/api/oasis/health"
        while time.monotonic() < deadline:
            if proc.poll() is not None:
                out = proc.stdout.read() if proc.stdout else ""
                raise RuntimeError(f"Isolated server exited early ({proc.returncode}):\n{out}")
            try:
                r = requests.get(url, timeout=1.0)
                if r.status_code == 200 and (r.json() or {}).get("ok") is True:
                    return proc
            except Exception:
                pass
            time.sleep(0.1)
        _terminate_server(proc)
        out = proc.stdout.read() if proc.stdout else ""
        raise TimeoutError(f"Isolated server failed health check on {url}:\n{out}")

    state = {
        "base_url": f"http://{ISOLATED_HOST}:{ISOLATED_PORT}",
        "isolated": True,
        "db_path": db_path,
        "proc": _spawn(),
        "spawn": _spawn,
    }

    def _restart() -> None:
        if state.get("proc"):
            _terminate_server(state["proc"])
        state["proc"] = _spawn()

    state["restart"] = _restart

    def _cleanup() -> None:
        proc = state.get("proc")
        if proc is not None:
            _terminate_server(proc)
            state["proc"] = None

    atexit.register(_cleanup)
    try:
        yield state
    finally:
        _cleanup()
        shutil.rmtree(db_dir, ignore_errors=True)


@pytest.fixture(scope="session")
def base_url(oasis_server_controller) -> str:
    return oasis_server_controller["base_url"]


@pytest.fixture(scope="session")
def is_isolated_server(oasis_server_controller) -> bool:
    return bool(oasis_server_controller["isolated"])


@pytest.fixture(scope="session")
def is_external_target(oasis_server_controller) -> bool:
    return not bool(oasis_server_controller["isolated"])


@pytest.fixture
def api_client(base_url: str) -> Iterator[OasisApiClient]:
    client = OasisApiClient(base_url)
    try:
        yield client
    finally:
        client.close()


@pytest.fixture(scope="session")
def browser_cdp(tmp_path_factory: pytest.TempPathFactory) -> Iterator[BrowserCDP]:
    user_dir = tmp_path_factory.mktemp("oasis_cdp_profile")
    cdp = BrowserCDP(user_data_dir=user_dir, headless=True)
    atexit.register(cdp.close)
    try:
        yield cdp
    finally:
        cdp.close()
        shutil.rmtree(user_dir, ignore_errors=True)


@pytest.fixture
def make_page(browser_cdp: BrowserCDP) -> Iterator[Callable[..., PageSession]]:
    created: List[PageSession] = []

    def _factory(width: int = 1440, height: int = 900, dpr: float = 1.0) -> PageSession:
        pg = browser_cdp.create_page(width=width, height=height, dpr=dpr)
        created.append(pg)
        return pg

    try:
        yield _factory
    finally:
        for pg in reversed(created):
            pg.close()


@pytest.fixture
def page(make_page: Callable[..., PageSession]) -> PageSession:
    return make_page(width=1440, height=900, dpr=1.0)
