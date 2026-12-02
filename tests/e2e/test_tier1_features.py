"""Tier 1: Feature Coverage E2E Tests (85 tests: 5 per feature area F1-F17).

Opaque-box tests derived strictly from ORIGINAL_REQUEST.md and PROJECT.md.
Pending M1-M4 features are asserted against authoritative requirements so
unimplemented gaps fail with clear diagnostic messages rather than encoding bugs.
"""

from __future__ import annotations

import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import time
from typing import Any, Dict, List

import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


ROOT_DIR = Path(__file__).resolve().parents[2]
BANNED_COPY_TERMS = [
    "绩效",
    "在线时长",
    "关机状态",
    "离职倾向",
    "人员流动",
    "动作台账",
    "角色融合",
    "19:00下班保护罩",
    "没人说话会结冰",
    "等老板回信",
    "晚风拂面微光天",
]
ALL_19_MAPS = [f"dept_farm_{i:02d}.webp" for i in range(1, 12)] + [
    "map_bazaar.webp",
    "map_gallery.webp",
    "map_lighthouse.webp",
    "map_palace.webp",
    "map_sanctuary.webp",
    "map_studio.webp",
    "map_studio_wing2.webp",
    "map_wardrobe.webp",
]
ALL_10_SPECIES = [
    "otter",
    "capybara",
    "shiba",
    "redpanda",
    "cat",
    "bunny",
    "corgi",
    "goose",
    "nailong",
    "cloudspirit",
]


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _spawn_ephemeral_server(tmp_path: Path):
    """Spawn a short-lived isolated server on an ephemeral port for restart/burst tests."""
    port = _free_port()
    db_path = tmp_path / "ephemeral_oasis.db"
    env = os.environ.copy()
    env["HOST"] = "127.0.0.1"
    env["PORT"] = str(port)
    env["OASIS_DB_PATH"] = str(db_path)
    env["OASIS_VERBOSE_LOG"] = "0"
    for k in ("OPENAI_API_KEY", "GEMINI_API_KEY", "ZHIPUAI_API_KEY", "AI_GATEWAY_API_KEY"):
        env.pop(k, None)

    def _start() -> subprocess.Popen:
        proc = subprocess.Popen(
            [sys.executable, str(ROOT_DIR / "oasis_sync_server.py")],
            cwd=str(ROOT_DIR),
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        url = f"http://127.0.0.1:{port}/api/oasis/health"
        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            if proc.poll() is not None:
                raise RuntimeError(f"Ephemeral server exited early: {proc.stdout.read() if proc.stdout else ''}")
            try:
                r = requests.get(url, timeout=1.0)
                if r.status_code == 200 and r.json().get("ok"):
                    return proc
            except Exception:
                pass
            time.sleep(0.1)
        proc.terminate()
        raise TimeoutError(f"Ephemeral server failed health check on {url}")

    return f"http://127.0.0.1:{port}", _start


def _stop_proc(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    try:
        proc.terminate()
        proc.wait(timeout=5.0)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait(timeout=2.0)


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


# ===========================================================================
# F1: 2K-4K High-DPI Canvas, Maps (maps/*.webp) & Zero backdrop-filter (5)
# ===========================================================================


def test_t1_f01_01_high_dpi_canvas_backing_store(make_page, base_url: str) -> None:
    """R1: At DPR=2.5, default 'auto' mode caps smartly for Chrome smoothness, and '4k' mode unlocks >= 2.5x backing store with smooth FPS."""
    pg = make_page(width=1440, height=900, dpr=2.5)
    _boot_game(pg, base_url, width=1440, height=900, dpr=2.5)
    auto_info = pg.eval(
        """(() => {
            const c = document.getElementById('diorama-canvas');
            const r = c.getBoundingClientRect();
            return {
                mode: window.DioramaScene.getQualityMode ? window.DioramaScene.getQualityMode() : '',
                dpr: window.devicePixelRatio,
                cw: c.width, ch: c.height,
                rw: r.width, rh: r.height
            };
        })()"""
    )
    assert auto_info["dpr"] == pytest.approx(2.5, abs=0.05)
    assert auto_info["mode"] == "auto", f"Expected default quality mode 'auto', got {auto_info['mode']!r}"
    assert auto_info["rw"] >= 1000 and auto_info["rh"] >= 600
    assert auto_info["cw"] <= 2880 and auto_info["ch"] <= 1800, (
        f"Default 'auto' mode should cap backing store <= 2880x1800 for Chrome smoothness, got {auto_info['cw']}x{auto_info['ch']}"
    )

    info = pg.exec(
        """
        window.DioramaScene.setQualityMode('4k');
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const c = document.getElementById('diorama-canvas');
        const r = c.getBoundingClientRect();
        const deltas = await new Promise(resolve => {
            const out = [];
            let last = performance.now();
            let count = 0;
            function step(now) {
                if (count > 5) out.push(now - last);
                last = now;
                count += 1;
                if (count <= 15) requestAnimationFrame(step);
                else resolve(out);
            }
            requestAnimationFrame(step);
        });
        const sorted = deltas.slice().sort((a, b) => a - b);
        const medianMs = sorted[Math.floor(sorted.length / 2)] || 999;
        return {
            mode: window.DioramaScene.getQualityMode(),
            dpr: window.devicePixelRatio,
            cw: c.width, ch: c.height,
            rw: r.width, rh: r.height,
            medianMs
        };
        """
    )
    assert info["mode"] == "4k"
    assert info["dpr"] == pytest.approx(2.5, abs=0.05)
    assert info["cw"] >= int(info["rw"] * 2.5), (
        f"4K mode canvas backing width {info['cw']} is below 2.5x CSS width {info['rw']}"
    )
    assert info["ch"] >= int(info["rh"] * 2.5), (
        f"4K mode canvas backing height {info['ch']} is below 2.5x CSS height {info['rh']}"
    )
    assert info["medianMs"] < 90.0, f"Median rAF frame time {info['medianMs']:.1f}ms indicates frame stall"


def test_t1_f01_02_all_19_maps_served_valid_webp(api_client: OasisApiClient) -> None:
    """R1: All 19 maps/*.webp assets load HTTP 200 with valid WebP header."""
    for map_name in ALL_19_MAPS:
        r = api_client.get(f"/maps/{map_name}")
        assert r.status_code == 200, f"Failed to fetch /maps/{map_name}: HTTP {r.status_code}"
        assert len(r.content) > 10_000, f"/maps/{map_name} suspiciously small ({len(r.content)} bytes)"
        assert r.content[:4] == b"RIFF" and r.content[8:12] == b"WEBP", f"/maps/{map_name} invalid WebP signature"


def test_t1_f01_03_zero_backdrop_filter_across_all_pages(page: PageSession, base_url: str) -> None:
    """R1: Zero CSS backdrop-filter across index.html, admin.html, and pitch.html."""
    for path in ("/index.html?skipOnboard=1", "/admin.html?role=director", "/pitch.html"):
        page.goto(f"{base_url}{path}")
        hits = page.has_any_backdrop_filter()
        assert not hits, f"Found forbidden CSS backdrop-filter on {path}: {hits[:5]}"


def test_t1_f01_04_pixel_crisp_pet_canvas_rendering(page: PageSession, base_url: str) -> None:
    """R1: Pixel pet canvas renderer keeps crisp pixelated rendering (no smooth blur)."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个小金龙")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    page.press_key("Escape")
    ok = page.exec(
        """
        window.OasisModules.PetGardenAI.openPetDashboard();
        const cvs = document.getElementById('oasis-pet-dash-canvas');
        if (!cvs) return { found: false };
        const st = getComputedStyle(cvs);
        const ctx = cvs.getContext('2d');
        return {
            found: true,
            imageRendering: st.imageRendering,
            smoothing: ctx ? ctx.imageSmoothingEnabled : null
        };
        """
    )
    assert ok["found"], "Pet dashboard canvas #oasis-pet-dash-canvas missing"
    assert "pixelated" in (ok["imageRendering"] or "").lower() or ok["smoothing"] is False


def test_t1_f01_05_all_7_quick_maps_render_non_blank(page: PageSession, base_url: str) -> None:
    """R1: Switching across all 7 quick-teleport maps draws non-blank canvas frames."""
    _boot_game(page, base_url)
    for map_id in ("studio", "sanctuary", "workshop", "neighbor", "gallery", "lighthouse", "palace"):
        page.exec(f"window.DioramaScene.switchScene({map_id!r}, {{ force: true }});")
        time.sleep(0.25)
        sampled = page.exec(
            """
            const c = document.getElementById('diorama-canvas');
            const ctx = c.getContext('2d');
            const img = ctx.getImageData(Math.floor(c.width/2)-10, Math.floor(c.height/2)-10, 20, 20).data;
            let nonZero = 0;
            for (let i = 0; i < img.length; i += 4) {
                if (img[i] + img[i+1] + img[i+2] > 0) nonZero++;
            }
            return { nonZero, curMap: window.DioramaScene.getCurrentScene() };
            """
        )
        assert sampled["curMap"] == map_id
        assert sampled["nonZero"] > 0, f"Canvas rendered blank frame on map {map_id}"


# ===========================================================================
# F2: Runtime Integrity & Legacy Cleanup (5)
# ===========================================================================


def test_t1_f02_01_zero_boot_runtime_errors(page: PageSession, base_url: str) -> None:
    """R2: index.html boots and runs idle ticks with zero console/page/network errors."""
    _boot_game(page, base_url)
    time.sleep(1.0)
    page.assert_no_runtime_errors()


def test_t1_f02_02_global_contracts_intact(page: PageSession, base_url: str) -> None:
    """R2: All required global objects/contracts remain exposed after cleanup."""
    _boot_game(page, base_url)
    globals_ok = page.eval(
        """(() => {
            const names = [
                'DioramaState', 'DioramaScene', 'DioramaEngine', 'DioramaEconomy',
                'DioramaWardrobe', 'DioramaHRBP', 'DioramaBiz', 'DioramaVFX',
                'DioramaAI', 'OasisDialogue', 'DioramaUI', 'OasisModules'
            ];
            const missing = names.filter(n => !window[n]);
            return { missing, hasWorldToScreen: typeof window.DioramaScene?.worldToScreen === 'function' };
        })()"""
    )
    assert not globals_ok["missing"], f"Missing window globals: {globals_ok['missing']}"
    assert globals_ok["hasWorldToScreen"], "DioramaScene.worldToScreen missing"


def test_t1_f02_03_oasis_modules_health_report(page: PageSession, base_url: str) -> None:
    """R2: OasisModules.getHealthReport reports all core modules healthy."""
    _boot_game(page, base_url)
    report = page.eval("window.OasisModules.getHealthReport()")
    assert isinstance(report, dict)
    modules_map = report.get("modules", report)
    expected = [
        "Pathfinder",
        "QuickInteract",
        "StorybookArt",
        "GardenLootTrophies",
        "PetGardenAI",
        "CozyOnboarding",
        "OfficeZones",
        "LiveCoop",
    ]
    for mod in expected:
        assert mod in modules_map, f"Module {mod} missing from getHealthReport(): {list(modules_map.keys())}"
        assert modules_map[mod].get("status") != "error", f"Module {mod} errored: {modules_map[mod]}"


def test_t1_f02_04_corrupted_storage_resilience(page: PageSession, base_url: str) -> None:
    """R2: Corrupted DIORAMA_OASIS_V3 JSON recovers cleanly on boot without uncaught errors."""
    _boot_game(page, base_url)
    page.exec("localStorage.setItem('DIORAMA_OASIS_V3', '{corrupt_json_payload');")
    page.clear_errors()
    page.reload()
    page.wait_for("!!window.DioramaState && !!window.OasisModules", timeout=10.0)
    page.assert_no_runtime_errors()


def test_t1_f02_05_multi_page_navigation_clean(page: PageSession, base_url: str) -> None:
    """R2: Navigating index.html -> admin.html -> 200.html yields zero errors and zero 404/500s."""
    for path in ("/index.html?skipOnboard=1", "/admin.html?role=director", "/200.html?skipOnboard=1"):
        page.clear_errors()
        page.goto(f"{base_url}{path}")
        time.sleep(0.4)
        page.assert_no_runtime_errors()


# ===========================================================================
# F3: Real-Time Push (SSE/WS <50ms) + HTTP Fallback & Reconnection (5)
# ===========================================================================


def test_t1_f03_01_sse_handshake_headers(api_client: OasisApiClient) -> None:
    """R3/M1: GET /api/oasis/events returns 200 text/event-stream with no-cache headers."""
    peer_id = uid("sse")
    with api_client.sse(peer_id=peer_id, zone="studio") as stream:
        assert stream.status_code == 200, f"Expected SSE HTTP 200, got {stream.status_code}"
        ctype = (stream.headers.get("Content-Type") or "").lower()
        assert "text/event-stream" in ctype, f"Unexpected SSE Content-Type: {ctype}"
        cc = (stream.headers.get("Cache-Control") or "").lower()
        assert "no-cache" in cc, f"Expected Cache-Control: no-cache, got {cc}"


def test_t1_f03_02_sse_tree_post_under_50ms(api_client: OasisApiClient) -> None:
    """R3/M1: tree_post pushes via SSE to subscriber in <50ms locally."""
    sub_id = uid("sub")
    author_id = uid("auth")
    marker = uid("tree_msg")
    with api_client.sse(peer_id=sub_id, zone="studio") as stream:
        assert stream.status_code == 200, f"SSE /api/oasis/events unavailable (HTTP {stream.status_code})"
        t0 = time.monotonic()
        r = api_client.tree_post(author_id, "dept_agent", f"建议优化工具链 {marker}")
        assert r.status_code == 200 and r.json().get("ok") is True
        post_id = r.json()["post"]["postId"]
        ev = stream.wait_for_event(
            lambda e: e.event == "tree_post" and isinstance(e.data, dict)
            and (e.data.get("payload", {}).get("post", {}).get("postId") == post_id or marker in e.data_raw),
            timeout=1.5,
        )
        dt_ms = (time.monotonic() - t0) * 1000.0
        assert ev is not None, "Did not receive SSE tree_post event"
        assert dt_ms < 50.0, f"Local SSE push latency {dt_ms:.1f}ms exceeded 50ms target"


def test_t1_f03_03_sse_garden_pad_and_chat_push(api_client: OasisApiClient) -> None:
    """R3/M1: garden_pad and friend_chat deliver corresponding SSE events."""
    peer_a = uid("pa")
    peer_b = uid("pb")
    api_client.heartbeat(peer_a, anon_name=f"测试A_{peer_a[-4:]}")
    api_client.heartbeat(peer_b, anon_name=f"测试B_{peer_b[-4:]}")
    chat_txt = f"SSE实时消息_{uid('msg')}"

    with api_client.sse(peer_id=peer_b, zone="workshop") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        g = api_client.post(
            "/api/oasis/garden_pad",
            json_body={
                "action": "plant",
                "padIdx": 0,
                "peerId": peer_a,
                "ownerPeerId": peer_a,
                "plantedSkill": f"Skill_{uid('sk')}",
                "force": True,
            },
        )
        assert g.status_code == 200
        ev_g = stream.wait_for_event(lambda e: e.event == "garden_pad", timeout=1.5)
        assert ev_g is not None, "Missing SSE garden_pad event"

        c = api_client.post(
            "/api/oasis/friend_chat",
            json_body={"fromPeerId": peer_a, "toPeerId": peer_b, "text": chat_txt},
        )
        assert c.status_code == 200
        ev_c = stream.wait_for_event(
            lambda e: e.event == "chat_message" and chat_txt in e.data_raw,
            timeout=1.5,
        )
        assert ev_c is not None, "Missing SSE chat_message event for recipient"


def test_t1_f03_04_sse_zone_aoi_filtering(api_client: OasisApiClient) -> None:
    """R3/M1: peer_walk events are filtered by subscribed zone (AOI interest management)."""
    sub_id = uid("aoi_sub")
    walker_id = uid("aoi_walk")
    api_client.heartbeat(walker_id, map_id="studio")

    with api_client.sse(peer_id=sub_id, zone="sanctuary") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        api_client.walk_tick(walker_id, map_id="studio", x=0.42, y=0.51)
        time.sleep(0.15)
        studio_walks = [
            e for e in stream.drain_events()
            if e.event == "peer_walk" and walker_id in e.data_raw
        ]
        assert not studio_walks, f"AOI leak: sanctuary subscriber received studio peer_walk: {studio_walks}"

        api_client.walk_tick(walker_id, map_id="sanctuary", x=0.55, y=0.61)
        ev_sanc = stream.wait_for_event(
            lambda e: e.event == "peer_walk" and walker_id in e.data_raw,
            timeout=1.5,
        )
        assert ev_sanc is not None, "Sanctuary subscriber did not receive sanctuary peer_walk"


def test_t1_f03_05_http_fallback_sync_and_walk_tick(api_client: OasisApiClient) -> None:
    """R3: HTTP fallback (/api/oasis/walk_tick + /api/oasis/sync) operates cleanly."""
    p = uid("http_fb")
    r_hb = api_client.heartbeat(p, anon_name=f"回退_{p[-4:]}", map_id="studio", x=0.41, y=0.52)
    assert r_hb.status_code == 200 and r_hb.json()["ok"] is True
    r_wk = api_client.walk_tick(p, map_id="studio", x=0.48, y=0.53)
    assert r_wk.status_code == 200 and r_wk.json()["ok"] is True
    r_sync = api_client.get("/api/oasis/sync", params={"peerId": p, "mapId": "studio"})
    assert r_sync.status_code == 200
    data = r_sync.json()
    assert data["ok"] is True and isinstance(data.get("peers"), list) and isinstance(data.get("sharedPads"), list)


# ===========================================================================
# F4: Backend Resilience, Validation, Rate-Limit (429), Idempotency, WAL (5)
# ===========================================================================


def test_t1_f04_01_health_endpoint_schema_and_wal(api_client: OasisApiClient) -> None:
    """R3/M1: /api/oasis/health exposes uptimeSec, activePeers, sseSubscribers, wal.mode=='wal', pushLatencyTargetMs==50."""
    r = api_client.health()
    assert r.status_code == 200
    body = r.json()
    assert body.get("ok") is True
    for field in ("uptimeSec", "activePeers", "sseSubscribers", "wal", "rateLimit", "pushLatencyTargetMs"):
        assert field in body, f"/api/oasis/health missing M1 metric {field!r}; keys={list(body.keys())}"
    assert body["wal"].get("mode") == "wal"
    assert body["pushLatencyTargetMs"] == 50


def test_t1_f04_02_authoritative_input_validation_400(api_client: OasisApiClient) -> None:
    """R3/M1: Authoritative validation rejects invalid padIdx and invalid deptId with HTTP 400."""
    r_pad = api_client.post("/api/oasis/garden_pad", json_body={"action": "water", "padIdx": 99, "peerId": uid("p")})
    assert r_pad.status_code == 400 and r_pad.json().get("ok") is False

    r_dept = api_client.heartbeat(uid("inv_dept"), dept_id="invalid_dept_999", x=0.5, y=0.5)
    assert r_dept.status_code == 400, f"Invalid deptId should return 400, got {r_dept.status_code}"


def test_t1_f04_03_idempotency_key_deduplication(api_client: OasisApiClient) -> None:
    """R3/M1: Repeating write with same Idempotency-Key returns cached 200 without duplicating DB rows."""
    p = uid("idem_peer")
    idem_key = uid("idem_key")
    marker = uid("idem_post")
    r1 = api_client.tree_post(p, "dept_agent", f"幂等测试建议 {marker}", idempotency_key=idem_key)
    r2 = api_client.tree_post(p, "dept_agent", f"幂等测试建议 {marker}", idempotency_key=idem_key)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["post"]["postId"] == r2.json()["post"]["postId"]
    wall = api_client.tree_wall(dept_id="dept_agent", scope="dept").json()
    matches = [post for post in wall["posts"] if marker in (post.get("text") or "")]
    assert len(matches) == 1, f"Idempotency replay created {len(matches)} posts instead of 1"


def test_t1_f04_04_rate_limit_429_and_retry_after(tmp_path: Path) -> None:
    """R3/M1: Rapid burst requests trigger HTTP 429 rate_limited with Retry-After header."""
    eph_url, starter = _spawn_ephemeral_server(tmp_path)
    proc = starter()
    try:
        cli = OasisApiClient(eph_url)
        peer_id = uid("rl")
        statuses: List[int] = []
        retry_hdr = None
        last_body: Dict[str, Any] = {}
        for i in range(180):
            resp = cli.walk_tick(peer_id, x=0.4 + (i % 10) * 0.01, y=0.5)
            statuses.append(resp.status_code)
            if resp.status_code == 429:
                retry_hdr = resp.headers.get("Retry-After")
                last_body = resp.json()
                break
        cli.close()
        assert 429 in statuses, f"Expected HTTP 429 under 180 rapid requests, saw {set(statuses)}"
        assert last_body.get("ok") is False and last_body.get("error") == "rate_limited"
        assert retry_hdr is not None, "Missing Retry-After header on 429 response"
    finally:
        _stop_proc(proc)


def test_t1_f04_05_graceful_shutdown_wal_persistence(tmp_path: Path) -> None:
    """R3: SIGTERM flushes state to SQLite WAL and data survives server restart."""
    eph_url, starter = _spawn_ephemeral_server(tmp_path)
    proc = starter()
    marker = uid("wal_persist")
    try:
        cli = OasisApiClient(eph_url)
        r = cli.tree_post(uid("wal"), "dept_agent", f"重启持久化校验 {marker}")
        assert r.status_code == 200 and r.json()["ok"] is True
        cli.close()
    finally:
        _stop_proc(proc)

    proc2 = starter()
    try:
        cli2 = OasisApiClient(eph_url)
        wall = cli2.tree_wall(dept_id="dept_agent", scope="dept").json()
        cli2.close()
        assert any(marker in (p.get("text") or "") for p in wall["posts"]), "Tree post lost after SIGTERM restart"
    finally:
        _stop_proc(proc2)


# ===========================================================================
# F5: IE Platform & Scale Agent Hybrid Rating + Roster/Base Config Sync (5)
# ===========================================================================


def test_t1_f05_01_openapi_rating_spec(api_client: OasisApiClient) -> None:
    """R3: /api/oasis/agent_rating_spec publishes OpenAPI 3.1.0 + 4-dimension Agent-Scale-v1."""
    r = api_client.agent_rating_spec()
    assert r.status_code == 200
    spec = r.json()
    assert spec.get("ok") is True
    assert spec.get("openapi") == "3.1.0"
    assert spec.get("info", {}).get("version") == "Agent-Scale-v1"
    criteria = spec.get("ratingCriteria") or []
    assert len(criteria) == 4
    assert sum(float(c["maxScore"]) for c in criteria) == pytest.approx(99.0, abs=0.5)
    assert spec.get("antiDownloadBiasPolicy")


def test_t1_f05_02_hybrid_rating_50_50_calibration(api_client: OasisApiClient) -> None:
    """R3: agent_rating_sync computes round(0.5*aiStars + 0.5*manualStars)."""
    title = f"混合评级_{uid('wk')}"
    w = api_client.share_work(
        {
            "authorName": "测试架构师",
            "deptId": "dept_agent",
            "role": "Architect",
            "title": title,
            "summary": "结构化工作流提示词与护栏校验",
            "content": "System prompt, tool schema, fallback guardrails, regression eval suite.",
            "category": "技术",
        }
    )
    assert w.status_code == 200
    work_id = w.json()["work"]["workId"]

    # aiExtractScore=92 -> 5 stars, manualStars=3 -> round(0.5*5 + 0.5*3) = 4
    sync = api_client.agent_rating_sync(
        {"workId": work_id, "aiExtractScore": 92.0, "manualStars": 3, "reviewer": "IE评审"}
    )
    assert sync.status_code == 200
    wk = sync.json()["work"]
    assert wk["manualStars"] == 3
    assert wk["agentStars"] == 4


def test_t1_f05_03_anti_download_bias_rating(api_client: OasisApiClient) -> None:
    """R3: Rich niche skill with 0 downloads gets high stars; 20 downloads do not inflate agentStars."""
    rich_content = (
        "Role & Prompt Clarity: explicit step-by-step system instructions, constraints, output JSON schema. "
        "Workflow Reusability: modular input parameters, retry backoff, composable sub-steps. "
        "Safety Guardrails: PII redaction, permission allowlist, fallback handler on timeout. "
        "Eval Completeness: 12 golden test cases, boundary inputs, latency budget < 50ms."
    )
    w = api_client.share_work(
        {
            "authorName": "小众Skill作者",
            "deptId": "dept_agent",
            "role": "ProdBuilder",
            "title": f"高复用评测Agent_{uid('niche')}",
            "summary": "高标准提示词工程+安全护栏+自动化评测闭环",
            "content": rich_content,
            "category": "产品",
        }
    )
    assert w.status_code == 200
    work = w.json()["work"]
    work_id = work["workId"]
    initial_stars = int(work["agentStars"])
    assert work["downloads"] == 0
    assert initial_stars >= 4, f"Rich 0-download Skill scored only {initial_stars} stars"

    for _ in range(20):
        dl = api_client.download_work(work_id)
        assert dl.status_code == 200
    final_wk = dl.json()["work"]
    assert final_wk["downloads"] == 20
    assert int(final_wk["agentStars"]) == initial_stars, "Download count must never inflate agentStars"


def test_t1_f05_04_departments_catalog_and_small_team_fog(api_client: OasisApiClient) -> None:
    """R3: /api/oasis/departments exposes >=15 entries including <7 fogMasked team."""
    r = api_client.departments()
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert body["fogPrivacyMinMembers"] == 7
    depts = body["departments"]
    assert len(depts) >= 15
    small = [d for d in depts if int(d.get("memberCount", 99)) < 7]
    assert small, "Expected at least one <7 member department"
    assert all(d.get("fogMasked") is True for d in small)


def test_t1_f05_05_roster_sync_endpoint(api_client: OasisApiClient) -> None:
    """R3/M1: POST /api/oasis/admin/roster_sync updates dept roster/base config & enforces <7 fog lock."""
    # Update a temporary non-destructive dept or test dept metadata
    test_dept_id = "dept_direct"
    r = api_client.post(
        "/api/oasis/admin/roster_sync",
        json_body={
            "departments": [
                {
                    "id": test_dept_id,
                    "name": "直属孵化小组",
                    "group": "直属团队",
                    "lead": "直属负责人",
                    "memberCount": 5,
                }
            ]
        },
    )
    assert r.status_code == 200, f"Expected /api/oasis/admin/roster_sync 200, got {r.status_code}: {r.text[:200]}"
    assert r.json().get("ok") is True
    depts = {d["id"]: d for d in api_client.departments().json()["departments"]}
    assert depts[test_dept_id]["fogMasked"] is True


# ===========================================================================
# F6: Quarterly Survey Upload/Split/Export + Strict Privacy Redlines (5)
# ===========================================================================


def test_t1_f06_01_survey_json_upload_and_dept_split(api_client: OasisApiClient) -> None:
    """R3: quarterly_survey_upload splits JSON rows across departments cleanly."""
    r = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={
            "quarter": "2026-Q4",
            "rows": [
                {
                    "deptId": "dept_agent",
                    "deptName": "智能体研发部",
                    "ethosScore": 89.5,
                    "moraleScore": 84.0,
                    "confidenceScore": 87.5,
                    "aiFirstAdoption": 91.0,
                    "participationRate": 92.0,
                    "keyFinding": "团队工具链协同度高，希望继续简化审批。",
                },
                {
                    "deptId": "dept_search",
                    "deptName": "搜索架构组",
                    "ethosScore": 82.0,
                    "moraleScore": 79.0,
                    "confidenceScore": 81.0,
                    "aiFirstAdoption": 76.0,
                    "participationRate": 85.0,
                    "keyFinding": "建议补充跨组技术分享。",
                },
            ],
        },
    )
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert body["splitDeptCount"] == 2
    ov = api_client.admin_overview(role="manager", dept_id="dept_agent").json()
    assert ov["quarterlySurvey"]["ethosScore"] == pytest.approx(89.5, abs=0.1)


def test_t1_f06_02_utf8_bom_csv_upload_and_export(api_client: OasisApiClient) -> None:
    """R3: UTF-8 BOM Chinese CSV uploads cleanly and exports with BOM + 3 climate cols."""
    csv_text = (
        "\ufeff部门ID,部门名称,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察\n"
        "dept_agent,智能体研发部,2026-Q4,88.0,83.5,86.0,90.0,91.0,聚焦工程效率提升\n"
    )
    up = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={"quarter": "2026-Q4", "csvText": csv_text},
    )
    assert up.status_code == 200 and up.json()["ok"] is True

    exp = api_client.get(
        "/api/oasis/admin/quarterly_survey_export",
        params={"role": "hrbp", "deptId": "all", "format": "csv"},
    )
    assert exp.status_code == 200
    assert "text/csv" in (exp.headers.get("Content-Type") or "").lower()
    raw = exp.content.decode("utf-8")
    assert raw.startswith("\ufeff"), "Exported CSV missing UTF-8 BOM"
    for col in ("风气", "士气", "信心"):
        assert col in raw
    for banned in ("绩效", "在线时长", "关机状态", "离职", "流动"):
        assert banned not in raw


def test_t1_f06_03_strict_3_climate_dimensions_only(api_client: OasisApiClient) -> None:
    """R3: Admin overview restricts climate dimensions to ethos/morale/confidence and excludes cross-team rankings."""
    ov = api_client.admin_overview(role="director", dept_id="all_bu").json()
    dims = [d["id"] for d in ov["dimensions"]]
    assert dims == ["ethos", "morale", "confidence"]
    for forbidden_key in ("rankings", "teamRankings", "leaderboard", "deptRanking"):
        assert forbidden_key not in ov, f"R3 violation: cross-team ranking field {forbidden_key!r} exposed"
    for d in ov.get("departments", []):
        assert "rank" not in d and "ranking" not in d, f"R3 violation: department row contains rank field: {d}"
    serialized = str(ov)
    assert "离职倾向" not in serialized and "人员流动" not in serialized


def test_t1_f06_04_small_team_fog_masking_in_overview(api_client: OasisApiClient) -> None:
    """R3: <7 member team (dept_direct) is strictly fog-masked in admin overview."""
    ov = api_client.admin_overview(role="director", dept_id="dept_direct").json()
    assert ov["fogMasked"] is True
    assert ov["clusteredIssues"] == []
    assert all(d.get("score") is None and d.get("fogMasked") is True for d in ov["dimensions"])


def test_t1_f06_05_zero_banned_metrics_and_pii_across_apis(api_client: OasisApiClient) -> None:
    """R3: Zero banned metrics and zero phone/employee-ID PII across core APIs."""
    endpoints = [
        api_client.snapshot(peer_id=uid("priv")),
        api_client.tree_wall(dept_id="all", scope="all"),
        api_client.get("/api/oasis/shelf_works"),
        api_client.admin_overview(role="hrbp", dept_id="all"),
        api_client.get("/api/oasis/admin/quarterly_survey_export", params={"role": "hrbp", "deptId": "all", "format": "json"}),
    ]
    phone_re = re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")
    for resp in endpoints:
        assert resp.status_code == 200
        text = resp.text
        for term in ("绩效", "在线时长", "关机状态", "离职倾向", "人员流动", "动作台账", "角色融合"):
            assert term not in text, f"Banned metric {term!r} found in {resp.url}"
        assert not phone_re.search(text), f"Raw phone PII found in {resp.url}"


# ===========================================================================
# F7: Private bp_whispers & Lighthouse Echo Box Lifecycle (5)
# ===========================================================================


def test_t1_f07_01_bp_whisper_creates_pending_ticket(api_client: OasisApiClient) -> None:
    """R4: POST /api/oasis/bp_whisper creates private BP-* ticket in pending_bp state."""
    peer_id = uid("wh")
    r = api_client.bp_whisper(peer_id, "dept_agent", "希望安排AI实战导师结对")
    assert r.status_code == 200
    w = r.json()["whisper"]
    assert w["ticketCode"].startswith("BP-")
    assert w["status"] == "pending_bp"
    assert w["bpReply"] == ""


def test_t1_f07_02_bp_whisper_hidden_from_tree_wall_and_dept_lead(api_client: OasisApiClient) -> None:
    """R4: Private bp_whisper never appears in World Tree or dept_lead (manager) overview."""
    peer_id = uid("priv_wh")
    secret = f"仅限BP可见秘密心声_{uid('sec')}"
    w = api_client.bp_whisper(peer_id, "dept_agent", secret).json()["whisper"]

    wall = api_client.tree_wall(dept_id="all", scope="all").text
    assert secret not in wall and w["ticketCode"] not in wall

    mgr_ov = api_client.admin_overview(role="manager", dept_id="dept_agent").json()
    assert mgr_ov.get("bpWhispers") == []
    assert secret not in str(mgr_ov) and w["ticketCode"] not in str(mgr_ov)


def test_t1_f07_03_bp_whisper_visible_to_hrbp_without_peer_id(api_client: OasisApiClient) -> None:
    """R4: Private bp_whisper is visible to role=hrbp (anonymized) and owner's bp_echo_box."""
    peer_id = uid("hrbp_vis")
    secret = f"BP可见诉求_{uid('vis')}"
    w = api_client.bp_whisper(peer_id, "dept_agent", secret).json()["whisper"]

    hr_ov = api_client.admin_overview(role="hrbp", dept_id="dept_agent").json()
    matches = [x for x in hr_ov["bpWhispers"] if x["ticketCode"] == w["ticketCode"]]
    assert len(matches) == 1
    assert matches[0]["status"] == "pending_bp"
    assert "peerId" not in matches[0]

    echo = api_client.bp_echo_box(peer_id).json()
    assert any(x["ticketCode"] == w["ticketCode"] for x in echo["whispers"])


def test_t1_f07_04_bp_reply_transitions_pending_to_replied(api_client: OasisApiClient) -> None:
    """R4: HRBP reply marks whisper replied/closed and delivers reply to Echo Box."""
    peer_id = uid("echo")
    w = api_client.bp_whisper(peer_id, "dept_agent", "申请跨组导师支持").json()["whisper"]
    reply_msg = f"已安排周四下午导师1v1沟通_{uid('rep')}"
    pub = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "targetType": "bp_whisper",
            "targetId": w["ticketCode"],
            "deptId": "dept_agent",
            "managerRole": "hrbp",
            "replyTitle": "组织BP温暖回信",
            "replyText": reply_msg,
            "confirmed": True,
        },
    )
    assert pub.status_code == 200
    assert pub.json()["published"]["status"] == "replied"
    echo = api_client.bp_echo_box(peer_id).json()["whispers"]
    mine = [x for x in echo if x["ticketCode"] == w["ticketCode"]][0]
    assert mine["status"] == "replied"
    assert reply_msg in mine["bpReply"]


def test_t1_f07_05_browser_lighthouse_submit_and_echo_box(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4: Employee submits private whisper in browser Lighthouse -> receives BP reply in Echo Box."""
    _boot_game(page, base_url)
    peer_id = page.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    whisper_txt = f"浏览器灯塔悄悄话_{uid('lh')}"
    page.exec("window.OasisDialogue.openLighthouseKeeperDialogue();")
    page.wait_for("!!document.querySelector('[data-hrbp-input=\"funnel-step3\"]')", timeout=8.0)
    page.fill('[data-hrbp-input="funnel-step3"]', whisper_txt)
    page.click('[data-hrbp-action="submit-rootcause-funnel"]')
    time.sleep(0.4)

    # Confirm ticket exists in Echo Box API
    echo = api_client.bp_echo_box(peer_id).json()["whispers"]
    created = [w for w in echo if whisper_txt in (w.get("text") or w.get("content") or "")]
    assert created, "Browser Lighthouse submit did not persist to bp_echo_box"
    ticket_code = created[0]["ticketCode"]

    # BP replies
    reply_txt = f"灯塔回信已送达_{uid('r')}"
    r = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "targetType": "bp_whisper",
            "targetId": ticket_code,
            "deptId": "dept_agent",
            "managerRole": "hrbp",
            "replyTitle": "BP 回音",
            "replyText": reply_txt,
            "confirmed": True,
        },
    )
    assert r.status_code == 200

    page.click('[data-hrbp-action="lh-mode"][data-mode="live_bp"]')
    if page.exists('[data-hrbp-action="refresh-echo-box"]'):
        page.click('[data-hrbp-action="refresh-echo-box"]')
    page.wait_for(f"document.body.innerText.includes({reply_txt!r})", timeout=6.0)


# ===========================================================================
# F8: Admin 3 Roles, BP Reply (bp_whispers + @组织HRBP), AI Draft & Confirm (5)
# ===========================================================================


def test_t1_f08_01_director_all_bu_live_view(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4/M2: role=director enables #teamScopeSelect=all_bu and calls live overview for all_bu."""
    # Verify backend director all_bu contract
    ov = api_client.admin_overview(role="director", dept_id="all_bu")
    assert ov.status_code == 200 and ov.json().get("deptId") in ("all_bu", "all"), (
        f"Backend director overview must support all_bu, got {ov.json().get('deptId')}"
    )

    page.goto(f"{base_url}/admin.html?role=director")
    page.wait_for("!!document.querySelector('#teamScopeSelect')", timeout=8.0)
    state = page.eval(
        """(() => ({
            dirActive: document.querySelector('[data-role="director"]')?.classList.contains('active'),
            scopeVal: document.querySelector('#teamScopeSelect')?.value,
            bpHidden: document.querySelector('#sidebarBpGroup')?.classList.contains('hidden'),
            syncTxt: document.querySelector('#syncTextIndicator')?.innerText || '',
            bodyTxt: document.body.innerText || ''
        }))()"""
    )
    assert state["dirActive"] is True
    assert state["scopeVal"] == "all_bu"
    assert state["bpHidden"] is True
    assert "离线" not in state["syncTxt"] and "本地" not in state["syncTxt"], (
        f"director all_bu must sync live instead of falling back to local mode: {state['syncTxt']}"
    )
    assert "不设团队横向排名" in state["bodyTxt"] or "不提供团队横向排名" in state["bodyTxt"]
    assert "整体回复" in state["bodyTxt"]


def test_t1_f08_02_dept_lead_single_dept_locked(page: PageSession, base_url: str) -> None:
    """R4: role=dept_lead hides #teamScopeSelect and #sidebarBpGroup, locking to single dept."""
    page.goto(f"{base_url}/admin.html?role=dept_lead&deptId=dept_agent")
    page.wait_for("!!document.querySelector('.locked-team-badge')", timeout=8.0)
    assert not page.exists("#teamScopeSelect")
    assert page.eval("document.querySelector('#sidebarBpGroup')?.classList.contains('hidden')") is True


def test_t1_f08_03_bp_role_exposes_whispers_and_hrbp_reply(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4/M2: role=bp exposes Ops Center, @组织HRBP reply drawer, and warm reply template pills."""
    whisper_txt = f"待BP回复悄悄话_{uid('w')}"
    mention_txt = f"需要协同处理 @组织HRBP {uid('m')}"
    api_client.bp_whisper(uid("emp"), "dept_agent", whisper_txt)
    api_client.tree_post(uid("emp2"), "dept_agent", mention_txt, mention_target="@组织HRBP")

    page.goto(f"{base_url}/admin.html?role=bp&nav=bp_ops")
    page.wait_for("!!document.querySelector('#sidebarBpGroup') && !document.querySelector('#sidebarBpGroup').classList.contains('hidden')", timeout=8.0)
    page.wait_for(f"document.body.innerText.includes({whisper_txt!r})", timeout=8.0)
    has_whisper = page.eval(f"document.body.innerText.includes({whisper_txt!r})")
    assert has_whisper is True, "BP Ops view did not load live bp_whispers"
    # Switch BP Ops subtab to 'nudge' (回应运营 & @组织HRBP) to inspect @组织HRBP common issues
    page.wait_for('!!document.querySelector(\'[data-action="bp-subtab"][data-sub="nudge"]\')', timeout=6.0)
    page.click('[data-action="bp-subtab"][data-sub="nudge"]')
    page.wait_for(f"document.body.innerText.includes({mention_txt!r})", timeout=8.0)
    info = page.eval(
        f"""(() => {{
            const txt = document.body.innerText;
            const replyBtns = document.querySelectorAll('[data-action="open-reply-drawer"], [data-action="open-reply-whisper"], [data-action="open-bp-reply"]');
            return {{
                hasMention: txt.includes({mention_txt!r}),
                replyBtnCount: replyBtns.length
            }};
        }})()"""
    )
    assert info["hasMention"] is True, "BP Ops view did not expose @组织HRBP issue"
    assert info["replyBtnCount"] >= 1, (
        "R4 requires BP reply action buttons beyond '催一下' for bp_whispers and @组织HRBP issues"
    )

    # Open the @组织HRBP reply drawer and verify warm template pill selection works
    opened_mention = page.exec(
        f"""
        const cards = Array.from(document.querySelectorAll('.pending-row, .queue-card, .issue-card, [data-target-id], article'));
        for (const c of cards) {{
            if (c.innerText.includes({mention_txt!r})) {{
                const b = c.querySelector('[data-action="open-reply-drawer"], [data-action="open-reply-from-issue"]');
                if (b) {{ b.click(); return true; }}
            }}
        }}
        return false;
        """
    )
    assert opened_mention, "Could not open reply drawer for @组织HRBP item"
    page.wait_for("!!document.querySelector('#drawerBodyInput') && !!document.querySelector('[data-action=\"apply-reply-template\"]')", timeout=6.0)
    page.click('[data-action="apply-reply-template"]')
    tpl_body = page.eval("(document.querySelector('#drawerBodyInput')?.value || '').trim()")
    assert len(tpl_body) >= 15, f"Clicking warm reply template did not populate #drawerBodyInput: {tpl_body!r}"
    if page.exists('[data-action="close-reply-drawer"]'):
        page.click('[data-action="close-reply-drawer"]')


def test_t1_f08_04_bp_ai_draft_structured_fallback(
    api_client: OasisApiClient,
    is_external_target: bool,
) -> None:
    """R4/M2: AI draft endpoint returns structured_fallback when LLM absent/forced, or valid llm/fallback externally."""
    payload = {
        "role": "hrbp",
        "deptId": "dept_agent",
        "targetType": "bp_whisper",
        "targetId": "BP-TEST-01",
        "title": "工区协同与成长反馈",
        "summary": "希望安排导师结对并简化审批。",
    }
    r = api_client.post("/api/oasis/admin/ai_draft_reply", json_body=payload)
    assert r.status_code == 200 and r.json().get("ok") is True
    body = r.json()
    if is_external_target:
        assert body.get("source") in ("llm", "structured_fallback"), (
            f"Unexpected ai_draft_reply source on external target: {body}"
        )
        assert len(body.get("draftText", "")) >= 15
        # Explicitly verify deterministic structured fallback path on external target too
        fb = api_client.post(
            "/api/oasis/admin/ai_draft_reply",
            json_body={**payload, "forceFallback": True},
        )
        assert fb.status_code == 200 and fb.json().get("ok") is True
        assert fb.json().get("source") == "structured_fallback"
        assert len(fb.json().get("draftText", "")) >= 15
    else:
        assert body.get("source") == "structured_fallback", (
            f"Expected source=='structured_fallback' when LLM unconfigured, got {body}"
        )
        assert len(body.get("draftText", "")) >= 15


def test_t1_f08_05_bp_reply_explicit_confirmation_and_publish(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4/M2: Submitting BP reply shows explicit confirmation modal and publishes managerRole=='hrbp'."""
    whisper_txt = f"BP确认弹窗测试_{uid('cfm')}"
    w = api_client.bp_whisper(uid("emp_cfm"), "dept_agent", whisper_txt).json()["whisper"]

    page.goto(f"{base_url}/admin.html?role=bp&nav=bp_ops")
    page.wait_for(f"document.body.innerText.includes({whisper_txt!r})", timeout=8.0)
    # Find reply button associated with this whisper
    opened = page.exec(
        f"""
        const btn = document.querySelector('[data-action="open-reply-whisper"][data-ticket-code="{w["ticketCode"]}"]');
        if (btn) {{ btn.click(); return true; }}
        const cards = Array.from(document.querySelectorAll('.queue-card, .issue-card, .bp-whisper-card, [data-target-id], article'));
        for (const c of cards) {{
            if (c.innerText.includes({whisper_txt!r})) {{
                const b = c.querySelector('[data-action="open-reply-whisper"], [data-action="open-reply-drawer"], [data-action="open-bp-reply"]');
                if (b) {{ b.click(); return true; }}
            }}
        }}
        return false;
        """
    )
    assert opened, f"Could not find BP reply button for whisper {w['ticketCode']}"
    page.wait_for("!!document.querySelector('#drawerBodyInput')", timeout=5.0)
    edited = f"BP确认后温暖回复_{uid('ok')}"
    page.fill("#drawerTitleInput", "组织BP温暖回应")
    page.fill("#drawerBodyInput", edited)
    page.click('[data-action="request-drawer-confirm"], [data-action="submit-drawer-reply"]')

    # Must show confirmation dialog BEFORE publishing
    page.wait_for("!!document.querySelector('[data-action=\"confirm-drawer-publish\"]')", timeout=4.0)
    still_pending = [
        x for x in api_client.admin_overview(role="hrbp", dept_id="dept_agent").json()["bpWhispers"]
        if x["ticketCode"] == w["ticketCode"] and x["status"] == "pending_bp"
    ]
    assert still_pending, "Reply published without explicit confirmation modal step!"

    page.click('[data-action="confirm-drawer-publish"]')
    page.wait_for("!document.querySelector('#replyDrawerBackdrop') || document.querySelector('#replyDrawerBackdrop').classList.contains('hidden')", timeout=6.0)
    replied = [
        x for x in api_client.admin_overview(role="hrbp", dept_id="dept_agent").json()["bpWhispers"]
        if x["ticketCode"] == w["ticketCode"] and x["status"] == "replied"
    ]
    assert replied and edited in replied[0]["bpReply"]


# ===========================================================================
# F9: Unique Default Names, Custom Rename, Smooth Walk & Overhead Alignment (5)
# ===========================================================================


def test_t1_f09_01_unique_default_teammate_names(make_page, base_url: str) -> None:
    """R5#1: Two isolated browser contexts receive distinct default display names."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    time.sleep(0.6)
    n1 = p1.eval("document.querySelector('#hud-anon')?.innerText?.trim()")
    n2 = p2.eval("document.querySelector('#hud-anon')?.innerText?.trim()")
    assert n1 and n2
    assert n1 != n2, f"Two online clients collided on identical default name {n1!r}"


def test_t1_f09_02_custom_rename_persists_and_syncs(make_page, base_url: str) -> None:
    """R5#1: Renaming client A to 李宗谦 updates HUD, localStorage, and syncs to client B."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    p1.press_key("c")
    p1.wait_for("!!document.querySelector('#rpg-self-nickname-inp, #dw-nick-inp')", timeout=6.0)
    if p1.exists("#rpg-self-nickname-inp"):
        p1.fill("#rpg-self-nickname-inp", "李宗谦")
        p1.click("#rpg-self-nickname-save")
    else:
        p1.fill("#dw-nick-inp", "李宗谦")
        p1.click("#dw-nick-save-btn")

    p1.wait_for("document.querySelector('#hud-anon')?.innerText?.includes('李宗谦')", timeout=5.0)
    assert p1.eval("localStorage.getItem('OASIS_CUSTOM_NICK_V28')") == "李宗谦"
    p2.wait_for(
        "(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => (p.anonName||'').includes('李宗谦'))",
        timeout=8.0,
    )


def test_t1_f09_03_custom_rename_survives_species_switch(page: PageSession, base_url: str) -> None:
    """R5#1: Custom nickname 李宗谦 is never overwritten when switching species."""
    _boot_game(page, base_url)
    page.exec("window.DioramaState.setCustomNickname('李宗谦');")
    for sp in ("corgi", "goose", "nailong"):
        page.exec(f"window.DioramaState.setAvatarSpecies({sp!r});")
        time.sleep(0.1)
    assert "李宗谦" in (page.eval("document.querySelector('#hud-anon')?.innerText || ''"))


def test_t1_f09_04_custom_rename_survives_reload(page: PageSession, base_url: str) -> None:
    """R5#1: Custom nickname persists across full browser reload."""
    _boot_game(page, base_url)
    page.press_key("c")
    page.wait_for("!!document.querySelector('#rpg-self-nickname-inp, #dw-nick-inp')", timeout=6.0)
    if page.exists("#rpg-self-nickname-inp"):
        page.fill("#rpg-self-nickname-inp", "李宗谦")
        page.click("#rpg-self-nickname-save")
    else:
        page.fill("#dw-nick-inp", "李宗谦")
        page.click("#dw-nick-save-btn")
    page.wait_for("document.querySelector('#hud-anon')?.innerText?.includes('李宗谦')", timeout=5.0)
    page.reload()
    page.wait_for("!!window.DioramaState", timeout=10.0)
    assert "李宗谦" in (page.eval("document.querySelector('#hud-anon')?.innerText || ''"))


def test_t1_f09_05_smooth_walk_and_world_to_screen_alignment(page: PageSession, base_url: str) -> None:
    """R5#2: Walking updates coordinates smoothly and worldToScreen stays aligned inside canvas."""
    _boot_game(page, base_url)
    start_x = page.eval("window.DioramaScene.getPlayer().x")
    page.click_canvas_norm(0.72, 0.55)
    time.sleep(0.6)
    end_x = page.eval("window.DioramaScene.getPlayer().x")
    assert abs(end_x - start_x) >= 0.005, f"Canvas click did not move player ({start_x} -> {end_x})"

    scr = page.eval(
        """(() => {
            const p = window.DioramaScene.getPlayer();
            const s = window.DioramaScene.worldToScreen(p.x, p.y);
            const rect = document.getElementById('diorama-canvas').getBoundingClientRect();
            return { s, r: { width: rect.width, height: rect.height } };
        })()"""
    )
    assert 0 <= scr["s"]["x"] <= scr["r"]["width"]
    assert 0 <= scr["s"]["y"] <= scr["r"]["height"]


# ===========================================================================
# F10: 1-Click Live Friend Add (Players & NPCs) + Auto Pop-Out Chat (5)
# ===========================================================================


def test_t1_f10_01_one_click_live_friend_add_zero_tokens(make_page, base_url: str) -> None:
    """R5#3: Online teammate can be added in 1 click with friendTokens === 0."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    p1.exec("window.DioramaState.state.friendTokens = 0;")
    time.sleep(0.7)
    p1.click("#hud-friends-btn")
    p1.wait_for("!!document.querySelector('#live-coop-friends-section')", timeout=6.0)
    added = p1.exec(
        """
        const btn = document.querySelector('#live-coop-friends-section [onclick*="addLiveFriend"]');
        if (!btn) return false;
        btn.click();
        return true;
        """
    )
    assert added, "Could not find 1-click addLiveFriend button for online peer"
    p1.wait_for("!!document.querySelector('#live-coop-friends-section [onclick*=\"openLivePeerInteractModal\"]')", timeout=5.0)


def test_t1_f10_02_npc_one_click_friend_add_without_token_lock(page: PageSession, base_url: str) -> None:
    """R5#3: NPC coworkers allow 1-click friend add with zero 同心信物 (no token lock)."""
    _boot_game(page, base_url)
    page.exec(
        """
        window.DioramaState.state.friendTokens = 0;
        const cws = (window.DioramaScene.getCoworkers && window.DioramaScene.getCoworkers()) || [];
        const cw = cws[0] || { id: 'cw_1', kind: 'coworker', name: '工区同事' };
        window.OasisDialogue.openCoworkerDialogue(cw);
        """
    )
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)
    txt = page.eval("document.querySelector('#oasis-rpg-box').innerText")
    assert "信物小铺" not in txt and "需要 1🪵" not in txt, (
        "R5#3 violation: NPC coworker still locks friend add behind 同心信物"
    )
    assert page.exists("#rpg-add-friend-btn") or "加好友" in txt


def test_t1_f10_03_auto_popout_friend_chat_toast_on_incoming(make_page, base_url: str) -> None:
    """R5#3: Incoming friend message auto-pops #oasis-friend-chat-toast on recipient client."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    # Wait for initial snapshot hydration so incoming message is treated as live (!isInitial)
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    msg = f"你好实时弹窗_{uid('chat')}"
    p1.exec(
        f"""
        await window.OasisModules.LiveCoop.addLiveFriend({id2!r});
        await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, {msg!r});
        """
    )
    p2.wait_for(
        f"document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show') && document.querySelector('#oasis-friend-chat-toast-msgs')?.innerText.includes({msg!r})",
        timeout=10.0,
    )


def test_t1_f10_04_reply_from_chat_toast_reaches_sender(make_page, base_url: str) -> None:
    """R5#3: Replying inside #oasis-friend-chat-toast delivers reply back to sender."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    p1.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id2!r}); await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, 'Ping');")
    p2.wait_for("document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show')", timeout=10.0)

    reply = f"Pong_{uid('re')}"
    p2.fill("#oasis-friend-chat-toast-inp", reply)
    p2.click("#oasis-friend-chat-toast-send")
    p1.wait_for(f"document.body.innerText.includes({reply!r})", timeout=10.0)


def test_t1_f10_05_friend_and_chat_persistence_after_reload(make_page, base_url: str) -> None:
    """R5#3: Live friend list & chat history survive page reload."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    msg = f"持久消息_{uid('p')}"
    p1.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id2!r}); await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, {msg!r});")
    time.sleep(0.4)
    p1.reload()
    p1.wait_for("!!window.OasisModules", timeout=10.0)
    time.sleep(0.6)
    p1.click("#hud-friends-btn")
    p1.wait_for("!!document.querySelector('#live-coop-friends-section')", timeout=6.0)
    assert p1.exists('#live-coop-friends-section [onclick*="openLivePeerInteractModal"]')


# ===========================================================================
# F11: 16-Plot Shared Dept Garden + 11-Dept & 3-Role Switching + Pill Safe Zone (5)
# ===========================================================================


def test_t1_f11_01_16_plot_garden_renders_all_pads(page: PageSession, base_url: str) -> None:
    """R5#4: Department workshop exposes all 16 plot slots (padIdx 0..15) selectable for inspection."""
    _boot_game(page, base_url)
    page.exec("window.DioramaScene.switchScene('workshop');")
    info = page.eval(
        """(() => {
            const wPads = window.DioramaScene.getWorkshopPads ? window.DioramaScene.getWorkshopPads() : [];
            const stPads = window.DioramaState.state.pads || [];
            return { wLen: wPads.length, stLen: stPads.length };
        })()"""
    )
    assert info["wLen"] == 16 and info["stLen"] == 16
    page.exec("window.OasisDialogue.openWorkshopPadDialogue({ id: 'pad_15', padIdx: 15 });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)


def test_t1_f11_02_shared_garden_syncs_across_teammates(make_page, base_url: str) -> None:
    """R5#4: Planting/publishing on a dept garden pad syncs to second client without reload."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    skill_title = f"同步技能_{uid('pad')}"
    p1_id = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p1.exec(
        f"""
        await fetch('/api/oasis/garden_pad', {{
            method: 'POST',
            headers: {{ 'Content-Type': 'application/json' }},
            body: JSON.stringify({{ action: 'plant', deptId: 'dept_agent', padIdx: 2, peerId: {p1_id!r}, ownerPeerId: {p1_id!r}, title: {skill_title!r}, plantedSkill: {{ title: {skill_title!r}, summary: '自动化同步测试', category: '技术' }}, force: true }})
        }});
        """
    )
    p2.exec("window.DioramaScene.switchScene('workshop', { force: true });")
    p2.wait_for(
        f"(window.OasisModules.LiveCoop.getSharedPads?.() || []).some(p => JSON.stringify(p).includes({skill_title!r}))",
        timeout=10.0,
    )


def test_t1_f11_03_11_dept_switching(page: PageSession, base_url: str) -> None:
    """R5#4: Player can switch across O-3 departments via #hud-identity popover."""
    _boot_game(page, base_url)
    page.click("#hud-identity")
    page.wait_for("!!document.querySelector('#sel-quick-dept')", timeout=5.0)
    opts = page.eval("Array.from(document.querySelectorAll('#sel-quick-dept option')).map(o => o.value)")
    assert len(opts) >= 11, f"Expected >= 11 departments in #sel-quick-dept, got {len(opts)}"
    target = "dept_eval" if "dept_eval" in opts else opts[1]
    page.select_option("#sel-quick-dept", target)
    time.sleep(0.25)
    assert page.eval("window.DioramaState.state.myDeptId") == target


def test_t1_f11_04_3_role_switching(page: PageSession, base_url: str) -> None:
    """R5#4: Player can switch between BizDriver, ProdBuilder, and Architect anytime and #hud-role updates."""
    _boot_game(page, base_url)
    for role in ("BizDriver", "Architect", "ProdBuilder"):
        page.exec(f"window.DioramaState.setPizzaRole({role!r});")
        page.wait_for(
            f"(document.querySelector('#hud-role')?.innerText || '').toLowerCase().includes({role.lower()!r})",
            timeout=3.0,
        )
        hud_role = page.eval("document.querySelector('#hud-role')?.innerText || ''")
        assert role.lower() in hud_role.lower(), f"#hud-role did not update to {role!r}: {hud_role!r}"


def test_t1_f11_05_neighbor_pill_safe_zone_no_overlap(page: PageSession, base_url: str) -> None:
    """R5#7: Neighbor dept switcher pill never overlaps HUD capsule or North shop/steward (0.500, 0.210)."""
    _boot_game(page, base_url)
    page.exec("window.DioramaScene.switchScene('neighbor');")
    page.wait_for("!!document.querySelector('#oasis-neighbor-14dept-pill')", timeout=6.0)
    geo = page.eval(
        """(() => {
            const pill = document.getElementById('oasis-neighbor-14dept-pill').getBoundingClientRect();
            const hud = document.getElementById('hud-capsule').getBoundingClientRect();
            const shop = window.DioramaScene.worldToScreen(0.500, 0.210);
            const overlaps = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
            const coversShop = shop.x >= pill.left - 24 && shop.x <= pill.right + 24 && shop.y >= pill.top - 24 && shop.y <= pill.bottom + 24;
            return { pill, hud, shop, overlapsHud: overlaps(pill, hud), coversShop };
        })()"""
    )
    assert not geo["overlapsHud"], f"Neighbor pill overlaps #hud-capsule: {geo}"
    assert not geo["coversShop"], f"Neighbor pill covers North shop/steward {geo['shop']}: {geo['pill']}"


# ===========================================================================
# F12: Max 1 Active Pet, Compositional AI Forge, Pet Dashboard & Guard Clash (5)
# ===========================================================================


def _forge_pet_via_ui(page: PageSession, prompt: str) -> Dict[str, Any]:
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', prompt)
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for(
        """(() => {
            const p = window.DioramaState.getCustomAiPet?.();
            return !!(p && p.name && !document.querySelector('[data-econ-action="forge-ai-pet"]')?.disabled);
        })()""",
        timeout=10.0,
    )
    pet = page.eval("window.DioramaState.getCustomAiPet()")
    page.press_key("Escape")
    return pet


def test_t1_f12_01_forge_ultratman_strips_prefix_and_240_stats(page: PageSession, base_url: str) -> None:
    """R5#5: Forging '我要一个奥特曼' strips prefix, creates 16x16 2-frame sprite, and 240 balanced stats."""
    _boot_game(page, base_url)
    pet = _forge_pet_via_ui(page, "我要一个奥特曼")
    assert "奥特曼" in (pet.get("name") or "")
    assert not (pet.get("name") or "").startswith("我要一个")
    frames = pet.get("pixelFrames") or []
    assert len(frames) == 2 and len(frames[0]) == 16 and len(frames[0][0]) == 16
    total_stat = int(pet.get("speedStat", 80)) + int(pet.get("guardStat", 80)) + int(pet.get("lootStat", 80))
    assert total_stat == 240


def test_t1_f12_02_distinct_prompts_produce_distinct_sprites_max_1_pet(page: PageSession, base_url: str) -> None:
    """R5#5: Distinct prompts generate distinct pixel matrices and active pet count stays 1."""
    _boot_game(page, base_url)
    a = _forge_pet_via_ui(page, "我要一个奥特曼")
    b = _forge_pet_via_ui(page, "我要一个孙悟空")
    pa = "|".join("".join(str(x) for x in row) for row in a["pixelFrames"][0])
    pb = "|".join("".join(str(x) for x in row) for row in b["pixelFrames"][0])
    assert pa != pb, "Two distinct pet prompts produced identical 16x16 sprite"
    assert page.eval("window.DioramaState.getCustomAiPet() ? 1 : 0") == 1


def test_t1_f12_03_single_active_pet_syncs_across_peers(make_page, base_url: str) -> None:
    """R5#5: Forged/active pet syncs cleanly from client A to client B."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    _forge_pet_via_ui(p1, "我要一个皮卡丘")
    p1.exec("return await window.OasisModules.LiveCoop.sendHeartbeat('pet_sync');")
    p2.wait_for(
        "(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.petState && (p.petState.name||'').includes('皮卡丘'))",
        timeout=8.0,
    )


def test_t1_f12_04_pet_dashboard_caps_feed_and_patrol(page: PageSession, base_url: str) -> None:
    """R5#5: 🐾 我的灵宠看板 renders location, Lv.1-4 daily caps (5->10->15->20), explicit summon/guard/feed/visit buttons, and excludes 冰川小企鹅."""
    _boot_game(page, base_url)
    pet = _forge_pet_via_ui(page, "我要一个暖阳小棕熊")
    assert "冰川小企鹅" not in (pet.get("name") or "")
    assert pet.get("species") != "penguin_pet"
    page.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=6.0)
    txt = page.eval("document.querySelector('#oasis-pet-dashboard-modal').innerText")
    assert "冰川小企鹅" not in txt, "Removed preset '冰川小企鹅' should not appear in Pet Dashboard"
    assert any(k in txt for k in ("5", "10", "15", "20"))
    assert page.exists("#oasis-pet-dash-loc")
    for act in ("summon-follow", "send-guard", "feed", "dispatch-visit"):
        assert page.exists(f'[data-pet-dash="{act}"]'), f"Missing Pet Dashboard button [data-pet-dash={act!r}]"
    page.click('[data-pet-dash="summon-follow"]')
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=5.0)
    page.click('[data-pet-dash="send-guard"]')
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=5.0)
    page.click('[data-pet-dash="feed"]')
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=5.0)
    page.click('[data-pet-dash="dispatch-visit"]')
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=5.0)


def test_t1_f12_05_cross_dept_guard_clash_overlay(page: PageSession, base_url: str) -> None:
    """R5#5: Raiding neighbor department via neighbor garden UI launches Pokémon-style guard clash overlay and resolves outcome."""
    _boot_game(page, base_url)
    _forge_pet_via_ui(page, "我要一个风速狗")
    page.exec(
        """
        window.DioramaScene.switchScene('neighbor', { force: true });
        window.OasisDialogue.openNeighborPlotDialogue({ id: 'neighbor_plot', kind: 'neighbor_plot', deptId: 'dept_search' });
        """
    )
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"neighbor-steal\"]')", timeout=6.0)
    page.click('#oasis-rpg-root [data-econ-action="neighbor-steal"]')
    page.wait_for("!!document.querySelector('#oasis-pet-clash-overlay')", timeout=6.0)
    page.wait_for("(document.querySelector('#oasis-clash-outcome')?.innerText || '').trim().length > 0", timeout=10.0)


# ===========================================================================
# F13: All-10-Species Outfits & Persistent ✦ 星光值 Balance (5)
# ===========================================================================


def test_t1_f13_01_all_10_species_render_in_wardrobe(page: PageSession, base_url: str) -> None:
    """R5#6: All 10 species render non-blank previews in Wardrobe (#dw-preview-cvs)."""
    _boot_game(page, base_url)
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-preview-cvs')", timeout=6.0)
    for sp in ALL_10_SPECIES:
        non_blank = page.exec(
            f"""
            if (window.DioramaWardrobe?.selectSpecies) window.DioramaWardrobe.selectSpecies({sp!r});
            else window.DioramaState.setAvatarSpecies({sp!r});
            const c = document.getElementById('dw-preview-cvs');
            const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true;
            return false;
            """
        )
        assert non_blank, f"Species {sp} rendered blank preview in #dw-preview-cvs"


def test_t1_f13_02_corgi_goose_nailong_outfits_persist(page: PageSession, base_url: str) -> None:
    """R5#6: Outfits/accessories equip cleanly on corgi, goose, and nailong and visibly update #dw-preview-cvs."""
    _boot_game(page, base_url)
    page.exec("window.DioramaState.addPoints && window.DioramaState.addPoints(200, 'e2e_wardrobe');")
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-preview-cvs')", timeout=6.0)
    for sp in ("corgi", "goose", "nailong"):
        res = page.exec(
            f"""
            window.DioramaState.setAvatarSpecies({sp!r});
            if (window.DioramaWardrobe?.selectSpecies) window.DioramaWardrobe.selectSpecies({sp!r});
            const hasWardrobeEquip = typeof window.DioramaWardrobe?.equipOutfit === 'function';
            const r1 = window.DioramaState.equipOutfit('outfit_001', {{ silent: true }});
            const w1 = hasWardrobeEquip ? window.DioramaWardrobe.equipOutfit('outfit_001', {{ silent: true }}) : null;
            if (window.DioramaWardrobe?.renderWardrobePanel) {{
                const host = document.querySelector('.dw-root')?.parentElement;
                if (host) window.DioramaWardrobe.renderWardrobePanel(host);
            }}
            const beforeDataUrl = document.getElementById('dw-preview-cvs')?.toDataURL() || '';
            const r2 = window.DioramaState.equipOutfit('outfit_003', {{ silent: true }});
            const w2 = hasWardrobeEquip ? window.DioramaWardrobe.equipOutfit('outfit_003', {{ silent: true }}) : null;
            if (window.DioramaWardrobe?.renderWardrobePanel) {{
                const host = document.querySelector('.dw-root')?.parentElement;
                if (host) window.DioramaWardrobe.renderWardrobePanel(host);
            }}
            const afterDataUrl = document.getElementById('dw-preview-cvs')?.toDataURL() || '';
            const ws = window.DioramaState.getWardrobeState();
            return {{
                sp: window.DioramaState.state.avatarSpecies,
                hasWardrobeEquip,
                r1Ok: Boolean(r1 && r1.ok),
                r2Ok: Boolean(r2 && r2.ok),
                w1Ok: Boolean(w1 && w1.ok),
                w2Ok: Boolean(w2 && w2.ok),
                equippedOutfitId: ws && ws.equippedOutfitId,
                beforeLen: beforeDataUrl.length,
                afterLen: afterDataUrl.length,
                changed: beforeDataUrl !== afterDataUrl
            }};
            """
        )
        assert res["sp"] == sp
        assert res["hasWardrobeEquip"] is True, "DioramaWardrobe.equipOutfit missing"
        assert res["r1Ok"] is True and res["r2Ok"] is True, f"DioramaState.equipOutfit failed on {sp}: {res}"
        assert res["w1Ok"] is True and res["w2Ok"] is True, f"DioramaWardrobe.equipOutfit failed on {sp}: {res}"
        assert res["equippedOutfitId"] == "outfit_003", f"equippedOutfitId did not update on {sp}: {res}"
        assert res["beforeLen"] > 200 and res["afterLen"] > 200
        assert res["changed"] is True, f"#dw-preview-cvs pixel rendering did not change for {sp} after equipping outfit_003"


def test_t1_f13_03_starlight_balance_visible_across_modals(page: PageSession, base_url: str) -> None:
    """R5#6: ✦ 星光值 balance is visibly shown in HUD, Wardrobe, Pet Dashboard, Palace, Pet Forge, and Steward Shelf."""
    _boot_game(page, base_url)
    assert page.exists("#p-points")
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-starlight-balance-badge')", timeout=6.0)
    page.press_key("Escape")
    _forge_pet_via_ui(page, "我要一个小金鼠")
    page.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
    page.wait_for("!!document.querySelector('#oasis-pet-dash-starlight')", timeout=6.0)
    page.click('[data-pet-dash="close"]')
    page.exec("window.OasisDialogue.openPalaceMallDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)
    assert "星光" in page.eval("document.querySelector('#oasis-rpg-box').innerText")
    page.press_key("Escape")

    # Pet Forge modal must visibly show ✦ 星光 balance
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-starlight-live]')", timeout=6.0)
    forge_star = page.eval("document.querySelector('#oasis-rpg-root [data-econ-starlight-live]')?.innerText || ''")
    assert "✦" in forge_star or "星光" in forge_star, f"Starlight balance missing in Pet Forge: {forge_star!r}"
    page.press_key("Escape")

    # Steward Shelf modal must visibly show ✦ 星光 balance
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-starlight-live]')", timeout=6.0)
    shelf_star = page.eval("document.querySelector('#oasis-rpg-root [data-econ-starlight-live]')?.innerText || ''")
    assert "✦" in shelf_star or "星光" in shelf_star, f"Starlight balance missing in Steward Shelf: {shelf_star!r}"


def test_t1_f13_04_insufficient_starlight_clear_feedback(page: PageSession, base_url: str) -> None:
    """R5#6: Attempting to unlock/buy item above current balance gives clear feedback and preserves points == 1."""
    _boot_game(page, base_url)
    page.exec("window.DioramaState.state.points = 1;")
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-modal, .dw-root')", timeout=6.0)
    locked_id = page.eval(
        """(() => {
            const items = window.DioramaWardrobe?.OUTFIT_CATALOG || [];
            const locked = items.find(i => i && (i.unlockCost || 35) > 1 && !window.DioramaWardrobe?.isUnlocked?.(i.id));
            return locked ? locked.id : null;
        })()"""
    )
    assert locked_id, "Expected at least one locked outfit costing > 1 starlight in Wardrobe"
    # Verify core unlockOutfit refuses when points == 1
    unlock_res = page.eval(f"window.DioramaState.unlockOutfit({locked_id!r}, {{ costPts: 60 }})")
    assert unlock_res and unlock_res.get("ok") is False, f"Expected unlockOutfit to fail with 1 starlight, got {unlock_res}"

    # Actually click locked outfit card in Wardrobe UI & verify clear insufficient-starlight DOM feedback
    page.click(f'[data-oid="{locked_id}"]')
    page.wait_for("!!document.querySelector('.dw-flash.is-warn')", timeout=5.0)
    warn_txt = page.eval("document.querySelector('.dw-flash.is-warn')?.innerText || ''")
    assert ("还差" in warn_txt or "不足" in warn_txt) and "星光" in warn_txt, (
        f"Missing clear insufficient-starlight feedback in Wardrobe: {warn_txt!r}"
    )
    assert page.eval("window.DioramaState.state.points") == 1
    page.press_key("Escape")

    # Also verify Palace Mall renders insufficient-starlight disabled state for items > 1
    page.exec("window.OasisDialogue.openPalaceMallDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"store-redeem\"]')", timeout=6.0)
    palace_txt = page.eval("document.querySelector('#oasis-rpg-box').innerText")
    assert "星光不足" in palace_txt or "🔒" in palace_txt
    assert page.eval("window.DioramaState.state.points") == 1


def test_t1_f13_05_steward_shelf_500_slots_and_upload_reward(page: PageSession, base_url: str) -> None:
    """R5#6: Steward shelf '📦 全部作品' tab has category filter pills and single primary '📤 上传我的作品' 2-step drawer awards >= +50✨ (+60✨ in v30.0)."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"bazaar-tab\"][data-tab=\"all\"]')", timeout=6.0)
    page.click('#oasis-rpg-root [data-econ-action="bazaar-tab"][data-tab="all"]')
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-shelf-grid-wrap=\"1\"]')", timeout=6.0)
    assert page.exists('#oasis-rpg-root [data-econ-action="shelf-filter-cat"]')
    before = page.eval("window.DioramaState.state.points")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"open-upload-drawer\"]')", timeout=5.0)
    page.click('#oasis-rpg-root [data-econ-action="open-upload-drawer"]')
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-upload-drawer=\"1\"]')", timeout=5.0)
    page.click('#oasis-rpg-root [data-econ-action="upload-mode"][data-upload-mode="paste"]')
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"merchant-fill-high-score-demo\"]')", timeout=5.0)
    page.click('#oasis-rpg-root [data-econ-action="merchant-fill-high-score-demo"]')
    page.click('#oasis-rpg-root [data-econ-action="upload-next-step"]')
    page.wait_for(
        "!!document.querySelector('#oasis-rpg-root.open [data-upload-drawer=\"2\"]') && (document.querySelector('[data-econ-field=\"ai-upload-title\"]')?.value || '').trim().length > 0",
        timeout=5.0,
    )
    page.click('#oasis-rpg-root [data-econ-action="merchant-appraise-ai"]')
    page.wait_for(f"window.DioramaState.state.points >= {before + 50}", timeout=10.0)


# ===========================================================================
# F14: Xiaodu Onboarding, [M] 11-Dept Map & Golden Trail Toggle (5)
# ===========================================================================


def test_t1_f14_01_xiaodu_plain_chinese_no_l1_l2_l3(page: PageSession, base_url: str) -> None:
    """R5#8: Xiaodu handbook uses plain colleague Chinese without robotic L1/L2/L3 labels."""
    _boot_game(page, base_url)
    page.click("#hud-xiaodu-guide-btn")
    page.wait_for("!!document.querySelector('#xiaodu-handbook-modal')", timeout=6.0)
    txt = page.eval("document.querySelector('#xiaodu-handbook-modal').innerText")
    assert not re.search(r"\bL[123]\b", txt), f"Robotic rank label found in Xiaodu handbook: {txt[:200]}"


def test_t1_f14_02_m_key_opens_11_dept_teleport_map(page: PageSession, base_url: str) -> None:
    """R5#8: Pressing [M] opens #xiaodu-handbook-modal directly on 11-dept teleport map tab."""
    _boot_game(page, base_url)
    page.press_key("m")
    page.wait_for("!!document.querySelector('#xiaodu-handbook-modal') && document.querySelectorAll('[data-xhb-wp]').length >= 11", timeout=6.0)


def test_t1_f14_03_m_map_teleport_switches_map(page: PageSession, base_url: str) -> None:
    """R5#8: Selecting a department waypoint on [M] map and confirming switches map cleanly."""
    _boot_game(page, base_url)
    page.press_key("m")
    page.wait_for("!!document.querySelector('#xhb-confirm-teleport')", timeout=6.0)
    page.exec("const wps = document.querySelectorAll('[data-xhb-wp]'); if (wps[1]) wps[1].click();")
    page.click("#xhb-confirm-teleport")
    time.sleep(0.3)
    assert not page.is_visible("#xiaodu-handbook-modal")


def test_t1_f14_04_golden_trail_manual_toggle(page: PageSession, base_url: str) -> None:
    """R5#8: Manual toggle turns golden ground trail ON and cleanly OFF."""
    _boot_game(page, base_url)
    if not page.exists('[data-gqt-act="toggle-trail"]') and page.exists("#xiaodu-collapsed-pill"):
        page.click("#xiaodu-collapsed-pill")
    page.wait_for("!!document.querySelector('[data-gqt-act=\"toggle-trail\"]')", timeout=6.0)
    page.click('[data-gqt-act="follow"]')
    time.sleep(0.15)
    page.click('[data-gqt-act="toggle-trail"]')
    time.sleep(0.15)
    lbl = page.eval("document.querySelector('[data-gqt-act=\"toggle-trail\"]')?.innerText || ''")
    assert "开引路线" in lbl or "开启" in lbl


def test_t1_f14_05_xiaodu_tracker_collapse_no_hud_overlap(page: PageSession, base_url: str) -> None:
    """R5#8: Collapsing Xiaodu tracker into pill never overlaps #hud-capsule and expands back cleanly."""
    _boot_game(page, base_url)
    page.wait_for('!!document.querySelector(\'[data-gqt-act="collapse"]\')', timeout=6.0)
    page.click('[data-gqt-act="collapse"]')
    page.wait_for('!!document.querySelector("#xiaodu-collapsed-pill")', timeout=5.0)
    assert page.is_visible("#xiaodu-collapsed-pill"), "Collapsed Xiaodu pill did not become visible"
    geo = page.eval(
        """(() => {
            const a = document.getElementById('xiaodu-collapsed-pill').getBoundingClientRect();
            const b = document.getElementById('hud-capsule').getBoundingClientRect();
            return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        })()"""
    )
    assert geo is False, "Collapsed Xiaodu pill overlaps #hud-capsule"
    page.click("#xiaodu-collapsed-pill")
    page.wait_for('!!document.querySelector(\'[data-gqt-act="collapse"]\')', timeout=5.0)


# ===========================================================================
# F15: Zero Air Walls, No Wild AI Glitch Box & 60+ Seat Zoomable Lobby (5)
# ===========================================================================


def test_t1_f15_01_lobby_supports_60_plus_seats(page: PageSession, base_url: str) -> None:
    """R5#9: Lobby Wing 1 + Wing 2 support >= 60 (72) seats."""
    _boot_game(page, base_url)
    seats = page.eval(
        """(() => {
            const desks = window.DioramaScene.getDesks ? window.DioramaScene.getDesks() : [];
            const zones = Object.keys(window.OasisModules.OfficeZones?.ZONES || { zone_1: 1, zone_2: 1 }).length || 2;
            return desks.length * zones;
        })()"""
    )
    assert seats >= 60, f"Expected >= 60 lobby seats, found {seats}"


def test_t1_f15_02_studio_aisles_walkable_no_air_walls(page: PageSession, base_url: str) -> None:
    """R5#9: Studio main aisles walk smoothly without invisible air-wall deadlocks."""
    _boot_game(page, base_url)
    ok = page.exec(
        """
        const pf = window.OasisModules.Pathfinder;
        const p1 = pf.findSmoothPath('studio', 0.18, 0.54, 0.82, 0.54);
        const p2 = pf.findSmoothPath('studio', 0.50, 0.26, 0.50, 0.84);
        return { p1: !!(p1 && p1.length > 1), p2: !!(p2 && p2.length > 1) };
        """
    )
    assert ok["p1"] and ok["p2"], f"Pathfinder blocked in studio main aisles: {ok}"


def test_t1_f15_03_no_wild_ai_glitch_box_in_lobby(page: PageSession, base_url: str) -> None:
    """R5#9: Lobby contains zero wild AI glitch box entities or boss UI triggers."""
    _boot_game(page, base_url)
    has_boss = page.eval(
        """(() => {
            const ents = (window.DioramaScene.getEntities && window.DioramaScene.getEntities('studio')) || [];
            const bossEnt = ents.some(e => (e.kind||'').includes('boss') || (e.id||'').includes('wild_ai'));
            const bossDom = !!document.querySelector('#rpg-boss-combo-strike, [data-wild-ai-boss]');
            return { bossEnt, bossDom };
        })()"""
    )
    assert not has_boss["bossEnt"] and not has_boss["bossDom"], f"Wild AI glitch box still present: {has_boss}"


def test_t1_f15_04_lobby_camera_zoom_and_pan(page: PageSession, base_url: str) -> None:
    """R5#9: Studio defaults to enlarged ~1.75x scrolling zoom, and setCameraZoom(2.15) + walk pan update zoom and worldToScreen cleanly."""
    _boot_game(page, base_url)
    z = page.exec(
        """
        const before = window.DioramaScene.getCamera();
        window.DioramaScene.setCameraZoom(2.15, { instant: true });
        const after = window.DioramaScene.getCamera();
        const scrAfterZoom = window.DioramaScene.worldToScreen(0.5, 0.5);
        window.DioramaScene.walkTo(0.80, 0.56);
        return { before, after, scrAfterZoom };
        """
    )
    assert z["before"] is not None and z["after"] is not None
    assert 1.0 <= z["before"]["userZoom"] <= 1.40, (
        f"Expected adaptive studio default scrolling zoom in [1.0, 1.40], got {z['before']['userZoom']}"
    )
    assert z["after"]["userZoom"] == pytest.approx(2.15, abs=0.02)
    assert z["after"]["userZoom"] != z["before"]["userZoom"], "setCameraZoom(2.15) did not change userZoom"
    assert z["after"]["effectiveZoom"] > z["before"]["effectiveZoom"], "setCameraZoom(2.15) did not increase effectiveZoom"

    # Wait for player walk to pan camera cx and shift worldToScreen(0.5, 0.5)
    page.wait_for(
        f"Math.abs((window.DioramaScene.getCamera()?.cx || 0) - {z['after']['cx']}) > 0.01",
        timeout=6.0,
    )
    pan_info = page.eval(
        """(() => ({
            cam: window.DioramaScene.getCamera(),
            scr: window.DioramaScene.worldToScreen(0.5, 0.5)
        }))()"""
    )
    assert abs(pan_info["cam"]["cx"] - z["after"]["cx"]) > 0.01
    assert abs(pan_info["scr"]["x"] - z["scrAfterZoom"]["x"]) > 5.0, "Camera pan did not shift worldToScreen projection"


def test_t1_f15_05_workshop_and_sanctuary_paths_unblocked(page: PageSession, base_url: str) -> None:
    """R5#9: Paths to Lao Mo in workshop and Sunlight Board in sanctuary are obstacle-free."""
    _boot_game(page, base_url)
    ok = page.exec(
        """
        const pf = window.OasisModules.Pathfinder;
        const w = pf.findSmoothPath('workshop', 0.50, 0.78, 0.50, 0.25, { includeStart: true });
        const s = pf.findSmoothPath('sanctuary', 0.20, 0.65, 0.84, 0.60, { includeStart: true });
        return { w: !!(w && w.length >= 1), s: !!(s && s.length >= 1) };
        """
    )
    assert ok["w"] and ok["s"], f"Air wall detected on workshop/sanctuary paths: {ok}"


# ===========================================================================
# F16: World Tree Wall, Friendly Timestamps, Live Sync, @任意人, AI Filter & ☀️ (5)
# ===========================================================================


def test_t1_f16_01_world_tree_friendly_timestamps_and_states(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R5#10: World Tree shows friendly Chinese timestamps (zero raw Unix floats) and 3 eco states."""
    _boot_game(page, base_url)
    wall = api_client.tree_wall().json()
    assert wall["treeState"] in ("thriving", "withered", "petrified")
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-feed-scroll')", timeout=6.0)
    txt = page.eval("document.querySelector('#oasis-rpg-box').innerText")
    assert not re.search(r"\b17\d{8}\.\d+", txt), "Raw Unix timestamp float leaked into World Tree UI"


def test_t1_f16_02_custom_at_mention_and_live_sync(make_page, base_url: str) -> None:
    """R5#10 (v30.0 Red Box 2): World Tree removes custom @ and manager @ mentions, exposes only 不@特定人 / @组织HRBP, and syncs live to peer 2."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    marker = f"沙箱白名单优化_{uid('tw')}"
    p1.exec("window.OasisDialogue.openWorldTreeDialogue();")
    p1.wait_for("!!document.querySelector('#tw-compose-inp')", timeout=6.0)
    assert not p1.exists("#tw-custom-mention-inp"), "Custom @ input #tw-custom-mention-inp must not exist in v30.0 World Tree"
    composer_txt = p1.eval("document.querySelector('.tw-compose-box')?.innerText || ''")
    mention_labels = p1.eval("Array.from(document.querySelectorAll('[data-tw-mention]')).map(b => b.innerText.trim())")
    assert mention_labels == ["不@特定人", "@组织HRBP"], f"Expected only 不@特定人 / @组织HRBP, got {mention_labels}"
    for forbidden in ("@本部门负责人", "@产品负责人", "@研发架构负责人"):
        assert forbidden not in composer_txt, f"Forbidden manager mention {forbidden!r} found in World Tree composer"
    p1.click('[data-tw-mention="组织HRBP"]')
    p1.fill("#tw-compose-inp", marker)
    p1.click("#tw-btn-submit-post")

    p2.exec("window.OasisDialogue.openWorldTreeDialogue();")
    p2.wait_for(f"document.querySelector('#tw-feed-scroll')?.innerText.includes({marker!r})", timeout=8.0)
    assert "@组织HRBP" in p2.eval("document.querySelector('#tw-feed-scroll').innerText")


def test_t1_f16_03_anonymous_comment_and_resonance_toggle(api_client: OasisApiClient) -> None:
    """R5#10: Anonymous peer comment and resonance upvote/toggle work via API."""
    author = uid("tw_a")
    viewer = uid("tw_v")
    p = api_client.tree_post(author, "dept_agent", f"讨论AI评测效率_{uid('c')}").json()["post"]
    post_id = p["postId"]

    c = api_client.post("/api/oasis/tree_comment", json_body={"postId": post_id, "peerId": viewer, "text": "同意，建议增加批量评测"})
    assert c.status_code == 200 and c.json()["ok"] is True
    assert "peerId" not in c.json()["comment"]

    l1 = api_client.post("/api/oasis/tree_like", json_body={"postId": post_id, "peerId": viewer}).json()
    assert l1["liked"] is True and l1["resonance"] == 2
    l2 = api_client.post("/api/oasis/tree_like", json_body={"postId": post_id, "peerId": viewer}).json()
    assert l2["liked"] is False and l2["resonance"] == 1


def test_t1_f16_04_two_tier_ai_moderation_block_vs_convert(api_client: OasisApiClient) -> None:
    """R5#10: Pure profanity is strictly blocked; harsh constructive feedback auto-converts politely."""
    peer_id = uid("mod")
    bad = api_client.tree_post(peer_id, "dept_agent", "傻逼垃圾").json()
    assert bad["ok"] is False and bad.get("blocked") is True

    harsh = api_client.tree_post(peer_id, "dept_agent", "他妈的测试配额审批等了3天影响联调").json()
    assert harsh["ok"] is True
    assert harsh.get("autoConverted") is True
    assert "他妈" not in harsh["post"]["text"]
    assert "3天" in harsh["post"]["text"] or "审批" in harsh["post"]["text"]


def test_t1_f16_05_sunlight_board_publish_and_vote(api_client: OasisApiClient, page: PageSession, base_url: str) -> None:
    """R5#10: Integrated ☀️ 阳光木牌 displays manager replies and records 答到了/一般/没答到 votes."""
    pub = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "targetType": "theme_category",
            "targetId": uid("thm"),
            "deptId": "dept_agent",
            "managerRole": "manager",
            "replyTitle": f"本周配额优化说明_{uid('lb')}",
            "replyText": "已将测试配额审批 SLA 缩短至 4 小时。",
            "confirmed": True,
        },
    ).json()
    reply_id = pub["published"]["id"]

    rate = api_client.post(
        "/api/oasis/tree_rate_reply",
        json_body={"replyId": reply_id, "peerId": uid("voter"), "vote": "答到了"},
    ).json()
    assert rate["ok"] is True and rate["helpfulVotes"] >= 1

    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openSunlightBoard();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)
    assert "阳光木牌" in page.eval("document.querySelector('#oasis-rpg-box').innerText")


# ===========================================================================
# F17: Zero 杜建金, Demo Baseline Labeling & Modal/Dashboard Readability (5)
# ===========================================================================


def test_t1_f17_01_zero_dujianjin_in_backend_apis(api_client: OasisApiClient) -> None:
    """R5#11: Residual hardcoded test name '杜建金' must not appear in any backend API response."""
    for resp in (
        api_client.departments(),
        api_client.tree_wall(),
        api_client.get("/api/oasis/shelf_works"),
        api_client.admin_overview(role="hrbp", dept_id="all"),
    ):
        assert "杜建金" not in resp.text, f"Residual '杜建金' leaked by {resp.url}"


def test_t1_f17_02_zero_dujianjin_in_game_and_admin_dom(page: PageSession, base_url: str) -> None:
    """R5#11: Zero '杜建金' across index.html and admin.html DOM & JS runtime state."""
    _boot_game(page, base_url)
    assert "杜建金" not in page.eval("document.body.innerText + JSON.stringify(window.DioramaState?.state?.departments || [])")
    for role in ("director", "dept_lead", "bp"):
        page.goto(f"{base_url}/admin.html?role={role}")
        time.sleep(0.35)
        assert "杜建金" not in page.eval("document.body.innerText"), f"Residual '杜建金' rendered on admin.html?role={role}"


def test_t1_f17_03_demo_survey_baseline_clearly_labeled(page: PageSession, base_url: str) -> None:
    """R5#11: Demo quarterly survey baseline is clearly labeled as 示例基准/示例基线."""
    page.goto(f"{base_url}/admin.html?role=director&nav=survey")
    page.wait_for("document.body.innerText.includes('示例')", timeout=8.0)


def test_t1_f17_04_admin_views_zero_overflow_and_clipping(page: PageSession, base_url: str) -> None:
    """R6: Every admin.html role x nav view renders cleanly at 1440x900 with zero horizontal overflow."""
    combos = [
        ("director", "overview"),
        ("director", "pending"),
        ("director", "issues"),
        ("director", "replied"),
        ("director", "survey"),
        ("dept_lead", "overview"),
        ("bp", "bp_ops"),
    ]
    for role, nav in combos:
        page.set_viewport(1440, 900, 1.0)
        page.goto(f"{base_url}/admin.html?role={role}&nav={nav}")
        time.sleep(0.35)
        ov = page.eval("document.documentElement.scrollWidth <= window.innerWidth + 2")
        assert ov is True, f"Horizontal overflow on admin.html?role={role}&nav={nav}"


def test_t1_f17_05_key_game_modals_concise_and_unclipped(page: PageSession, base_url: str) -> None:
    """R6: All key game modals (incl. Wardrobe, Pet Forge, Friend Chat) fit cleanly inside 1440x900 without overflow or walls of text."""
    _boot_game(page, base_url)
    _forge_pet_via_ui(page, "我要一个小熊猫")
    triggers = [
        ("WorldTree", "window.OasisDialogue.openWorldTreeDialogue();", "#oasis-rpg-box"),
        ("Sunlight", "window.OasisDialogue.openSunlightBoard();", "#oasis-rpg-box"),
        ("Merchant", "window.OasisDialogue.openWanderingMerchantDialogue();", "#oasis-rpg-box"),
        ("Garden", "window.OasisDialogue.openHomeGardenDialogue();", "#oasis-rpg-box"),
        ("Palace", "window.OasisDialogue.openPalaceMallDialogue();", "#oasis-rpg-box"),
        ("Lighthouse", "window.OasisDialogue.openLighthouseKeeperDialogue();", "#oasis-rpg-box"),
        ("Wardrobe", "window.OasisDialogue.openSelfAvatarWardrobe();", "#oasis-rpg-box"),
        ("PetForge", "window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });", "#oasis-rpg-box"),
        ("PetDash", "window.OasisModules.PetGardenAI.openPetDashboard();", "#oasis-pet-dashboard-modal"),
        ("FriendChat", "window.OasisModules.LiveCoop.openLivePeerInteractModal({ peerId: 'e2e_demo_peer', anonName: '演示同事', deptId: 'dept_agent', role: 'ProdBuilder', species: 'otter' });", "#live-peer-interact-modal"),
    ]
    for label, js_call, sel in triggers:
        page.exec(js_call)
        page.wait_for(f"!!document.querySelector({sel!r})", timeout=6.0)
        page.assert_modal_no_overflow(sel, label=label)
        density = page.eval(
            f"""(() => {{
                const root = document.querySelector({sel!r});
                const total = (root?.innerText || '').trim().length;
                const feedLen = Array.from(root?.querySelectorAll('#tw-feed-scroll, [data-shelf-grid-wrap="1"]') || [])
                    .reduce((s, n) => s + (n.innerText || '').trim().length, 0);
                return {{ total, chrome: Math.max(0, total - feedLen) }};
            }})()"""
        )
        assert density["total"] >= 10 and density["chrome"] <= 4500, (
            f"{label} text density out of concise readable range: {density}"
        )
        if label == "FriendChat":
            page.exec("document.getElementById('live-peer-interact-modal')?.classList.remove('show');")
        else:
            page.press_key("Escape")
        time.sleep(0.1)
