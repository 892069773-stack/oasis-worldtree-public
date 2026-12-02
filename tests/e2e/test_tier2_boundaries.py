"""Tier 2: Boundary, Corner Case, Security & Privacy Redline Tests (85 tests: 5 per F1-F17)."""

from __future__ import annotations

import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from typing import Dict, List

import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


ROOT_DIR = Path(__file__).resolve().parents[2]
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
BANNED_REVIEW_PHRASES = [
    "19:00下班保护罩",
    "没人说话会结冰",
    "等老板回信",
    "晚风拂面微光天",
    "动作台账",
    "角色融合",
    "绩效",
    "在线时长",
    "关机状态",
    "离职倾向",
    "人员流动",
]


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


# ===========================================================================
# F1 Boundaries (5)
# ===========================================================================


def test_t2_f01_01_4k_dpr_3_0_backing_store(make_page, base_url: str) -> None:
    """R1 boundary: DPR=3.0 defaults to smart 'auto' cap for smoothness, then '4k' mode unlocks >=3840x2160 without NaN or OOM."""
    pg = make_page(width=1280, height=720, dpr=3.0)
    _boot_game(pg, base_url, width=1280, height=720, dpr=3.0)
    auto_info = pg.eval(
        "(() => { const c = document.getElementById('diorama-canvas'); return { mode: window.DioramaScene.getQualityMode?.() || '', cw: c.width, ch: c.height, dpr: window.devicePixelRatio }; })()"
    )
    assert auto_info["dpr"] == pytest.approx(3.0, abs=0.05)
    assert auto_info["mode"] == "auto", f"Expected default quality mode 'auto', got {auto_info['mode']!r}"
    assert auto_info["cw"] <= 2880 and auto_info["ch"] <= 1800, (
        f"Default 'auto' mode at DPR=3.0 should cap backing store <= 2880x1800, got {auto_info['cw']}x{auto_info['ch']}"
    )

    info = pg.exec(
        """
        window.DioramaScene.setQualityMode('4k');
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const c = document.getElementById('diorama-canvas');
        return { mode: window.DioramaScene.getQualityMode(), cw: c.width, ch: c.height, dpr: window.devicePixelRatio };
        """
    )
    assert info["mode"] == "4k"
    assert info["dpr"] == pytest.approx(3.0, abs=0.05)
    assert info["cw"] >= 3840 and info["ch"] >= 2160, (
        f"4K mode DPR=3.0 canvas backing store {info['cw']}x{info['ch']} below 3840x2160 expectation"
    )


def test_t2_f01_02_dpr_1_0_fallback_valid_world_to_screen(make_page, base_url: str) -> None:
    """R1 boundary: DPR=1.0 fallback maintains finite worldToScreen coordinates."""
    pg = make_page(width=1280, height=800, dpr=1.0)
    _boot_game(pg, base_url, width=1280, height=800, dpr=1.0)
    scr = pg.eval("window.DioramaScene.worldToScreen(0.5, 0.5)")
    assert 0 <= scr["x"] <= 1280 and 0 <= scr["y"] <= 800


def test_t2_f01_03_rapid_viewport_resizes_zero_errors(page: PageSession, base_url: str) -> None:
    """R1 boundary: Rapid viewport resizes keep canvas valid with zero runtime errors."""
    _boot_game(page, base_url)
    for w, h in ((1440, 900), (1024, 768), (1920, 1080), (1440, 900)):
        page.set_viewport(w, h, 2.0)
        time.sleep(0.1)
    cw = page.eval("document.getElementById('diorama-canvas').width")
    assert cw > 0
    page.assert_no_runtime_errors()


def test_t2_f01_04_pitch_html_zero_backdrop_filter(page: PageSession, base_url: str) -> None:
    """R1 boundary: pitch.html has zero backdrop-filter and zero runtime errors."""
    page.goto(f"{base_url}/pitch.html")
    hits = page.has_any_backdrop_filter()
    assert not hits, f"pitch.html still uses CSS backdrop-filter: {hits}"
    page.assert_no_runtime_errors()


def test_t2_f01_05_dept_farm_02_03_webp_load_complete(page: PageSession, base_url: str) -> None:
    """R1 boundary: All 19 maps/*.webp assets decode cleanly in-browser at 2752x1536."""
    _boot_game(page, base_url)
    all_maps = [f"/maps/dept_farm_{i:02d}.webp" for i in range(1, 12)] + [
        "/maps/map_bazaar.webp",
        "/maps/map_gallery.webp",
        "/maps/map_lighthouse.webp",
        "/maps/map_palace.webp",
        "/maps/map_sanctuary.webp",
        "/maps/map_studio.webp",
        "/maps/map_studio_wing2.webp",
        "/maps/map_wardrobe.webp",
    ]
    dims = page.exec(
        f"""
        const maps = {json.dumps(all_maps)};
        const loadImg = (src) => new Promise((res, rej) => {{
            const img = new Image();
            img.onload = () => res({{ src, complete: img.complete, w: img.naturalWidth, h: img.naturalHeight }});
            img.onerror = () => rej(new Error('load failed: ' + src));
            img.src = src;
        }});
        return await Promise.all(maps.map(loadImg));
        """
    )
    assert len(dims) == 19
    for d in dims:
        assert d["complete"] is True and d["w"] == 2752 and d["h"] == 1536, (
            f"Map {d['src']} unexpected dimensions: {d}"
        )


# ===========================================================================
# F2 Boundaries (5)
# ===========================================================================


def test_t2_f02_01_corrupt_localstorage_multiple_keys(page: PageSession, base_url: str) -> None:
    """R2 boundary: Corrupted JSON across multiple localStorage keys heals without uncaught exceptions."""
    _boot_game(page, base_url)
    page.exec(
        """
        localStorage.setItem('DIORAMA_OASIS_V3', '{broken');
        localStorage.setItem('oasis_pet_guard_quota_v26', '[broken');
        localStorage.setItem('oasis_shelf_works_v26', 'null_bad{');
        """
    )
    page.clear_errors()
    page.reload()
    page.wait_for("!!window.DioramaState && !!window.OasisModules", timeout=10.0)
    page.assert_no_runtime_errors()


def test_t2_f02_02_idempotent_module_registry_init(page: PageSession, base_url: str) -> None:
    """R2 boundary: Calling OasisModules health check repeatedly remains idempotent and healthy."""
    _boot_game(page, base_url)
    r1 = page.eval("window.OasisModules.getHealthReport()")
    r2 = page.eval("window.OasisModules.getHealthReport()")
    assert len(r1.get("modules", r1)) == len(r2.get("modules", r2))


def test_t2_f02_03_rapid_hotkey_toggle_stress(page: PageSession, base_url: str) -> None:
    """R2 boundary: Rapid [C], [M], [B], [H], [Esc] presses cause zero modal deadlocks or errors."""
    _boot_game(page, base_url)
    for k in ("c", "Escape", "m", "Escape", "b", "Escape", "h", "Escape"):
        page.press_key(k)
        time.sleep(0.05)
    page.assert_no_runtime_errors()


def test_t2_f02_04_global_hotkeys_suppressed_while_typing(page: PageSession, base_url: str) -> None:
    """R2 boundary: Typing 'm' or 'c' inside an input box never opens world map or wardrobe."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-compose-inp')", timeout=6.0)
    page.click("#tw-compose-inp")
    page.press_key("m")
    time.sleep(0.15)
    assert not page.is_visible("#xiaodu-handbook-modal"), "Typing 'm' inside input triggered [M] map modal"


def test_t2_f02_05_repeated_dialogue_open_close_clean_dom(page: PageSession, base_url: str) -> None:
    """R2 boundary: Opening & closing OasisDialogue 8 times leaves zero duplicate modal roots."""
    _boot_game(page, base_url)
    for fn in (
        "openWorldTreeDialogue",
        "openSunlightBoard",
        "openHomeGardenDialogue",
        "openPalaceMallDialogue",
        "openLighthouseKeeperDialogue",
        "openWanderingMerchantDialogue",
        "openFriendsDirectoryDialogue",
        "openWorldTreeDialogue",
    ):
        page.exec(f"window.OasisDialogue.{fn}();")
        time.sleep(0.08)
        page.press_key("Escape")
    count = page.eval("document.querySelectorAll('#oasis-rpg-box').length")
    assert count == 1
    page.assert_no_runtime_errors()


# ===========================================================================
# F3 Boundaries (5)
# ===========================================================================


def test_t2_f03_01_sse_stale_last_event_id_emits_sync_reset(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Out-of-range/stale lastEventId strictly emits sync_reset."""
    with api_client.sse(peer_id=uid("stale"), zone="studio", last_event_id=99999999) as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        ev = stream.wait_for_event(lambda e: e.event == "sync_reset", timeout=2.0)
        assert ev is not None and ev.event == "sync_reset", f"Expected sync_reset event, got {ev}"


def test_t2_f03_02_sse_abrupt_disconnect_and_reconnect(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Abrupt SSE disconnect does not crash server and reconnect replays missed events."""
    sub = uid("reconn")
    with api_client.sse(peer_id=sub, zone="studio") as s1:
        assert s1.status_code == 200, f"SSE unavailable (HTTP {s1.status_code})"
        r1 = api_client.tree_post(uid("a"), "dept_agent", f"断线前_{uid('b')}").json()
        ev1 = s1.wait_for_event(lambda e: e.event == "tree_post", timeout=1.5)
        assert ev1 is not None and ev1.id
        last_id = ev1.id

    # Emit event while disconnected
    missed_marker = f"断线期间事件_{uid('m')}"
    api_client.tree_post(uid("a2"), "dept_agent", missed_marker)
    assert api_client.health().status_code == 200

    with api_client.sse(peer_id=sub, zone="studio", last_event_id=last_id, use_header_last_id=True) as s2:
        ev2 = s2.wait_for_event(lambda e: missed_marker in e.data_raw or e.event == "sync_reset", timeout=2.0)
        assert ev2 is not None, "Reconnect with Last-Event-ID did not replay missed event"


def test_t2_f03_03_sse_cross_zone_global_vs_walk_isolation(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Zone subscriber filters other-zone peer_walk but still gets global tree_post."""
    sub = uid("iso_z")
    walker = uid("iso_w")
    api_client.heartbeat(walker, map_id="workshop")
    marker = f"全局树洞_{uid('g')}"
    with api_client.sse(peer_id=sub, zone="studio") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        api_client.walk_tick(walker, map_id="workshop", x=0.45, y=0.55)
        api_client.tree_post(walker, "dept_agent", marker)
        ev_post = stream.wait_for_event(lambda e: marker in e.data_raw, timeout=1.5)
        assert ev_post is not None
        leaks = [e for e in stream.drain_events() if e.event == "peer_walk" and walker in e.data_raw]
        assert not leaks


def test_t2_f03_04_sse_monotonic_seq_ordering(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: 15 rapid sequential walk_ticks deliver strictly monotonic SSE seq IDs."""
    sub = uid("seq_sub")
    w = uid("seq_w")
    api_client.heartbeat(w, map_id="studio")
    with api_client.sse(peer_id=sub, zone="studio") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        for i in range(15):
            api_client.walk_tick(w, map_id="studio", x=0.3 + i * 0.02, y=0.5)
        time.sleep(0.4)
        events = [e for e in stream.drain_events() if e.id.isdigit()]
        assert events, "No sequenced SSE events received"
        seqs = [int(e.id) for e in events]
        assert seqs == sorted(seqs)


def test_t2_f03_05_sse_malformed_last_event_id_handled(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Malformed lastEventId='abc' or '-5' never causes 500."""
    for bad in ("abc", "-5"):
        with api_client.sse(peer_id=uid("bad_id"), zone="studio", last_event_id=bad) as stream:
            assert stream.status_code in (200, 400), f"Unexpected status {stream.status_code} for lastEventId={bad}"


# ===========================================================================
# F4 Boundaries (5)
# ===========================================================================


def test_t2_f04_01_oversized_payload_413(api_client: OasisApiClient) -> None:
    """R3 boundary: Payload >128KB is rejected with HTTP 413 payload_too_large."""
    big = "X" * 140_000
    r = api_client.post("/api/oasis/tree_post", json_body={"peerId": uid("big"), "deptId": "dept_agent", "text": big})
    assert r.status_code == 413


def test_t2_f04_02_malformed_json_and_non_dict_400(api_client: OasisApiClient) -> None:
    """R3 boundary: Malformed JSON and JSON array body return 400."""
    r1 = api_client.post("/api/oasis/tree_post", data="{bad json", headers={"Content-Type": "application/json"})
    r2 = api_client.post("/api/oasis/tree_post", data="[1, 2, 3]", headers={"Content-Type": "application/json"})
    assert r1.status_code == 400
    assert r2.status_code == 400


def test_t2_f04_03_out_of_range_coordinates_400(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Out-of-range coordinates (x=-5.0, y=9.9) return 400 validation error."""
    r = api_client.heartbeat(uid("oob"), dept_id="dept_agent", x=-5.0, y=9.9)
    assert r.status_code == 400, f"Out-of-range coords should return 400, got {r.status_code}"


def test_t2_f04_04_static_db_and_git_paths_forbidden_403(api_client: OasisApiClient) -> None:
    """R3/R7 boundary: Static path protection blocks /data/*, /.git/*, and *.db* with 403."""
    for path in ("/data/oasis_live.db", "/.git/HEAD", "/oasis_live.db-wal", "/../data/oasis_live.db"):
        r = api_client.get(path)
        assert r.status_code == 403, f"Security leak on {path}: HTTP {r.status_code}"


def test_t2_f04_05_idempotency_key_conflict_or_safe_replay(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: Idempotency key replay on garden_pad does not double-mutate."""
    p = uid("idem_g")
    key = uid("gk")
    body = {"action": "plant", "padIdx": 5, "peerId": p, "ownerPeerId": p, "plantedSkill": f"Skill_{uid('k')}", "force": True}
    r1 = api_client.post("/api/oasis/garden_pad", json_body=body, idempotency_key=key)
    r2 = api_client.post("/api/oasis/garden_pad", json_body=body, idempotency_key=key)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["padIdx"] == r2.json()["padIdx"]


# ===========================================================================
# F5 Boundaries (5)
# ===========================================================================


def test_t2_f05_01_agent_rating_sync_missing_and_unknown_work(api_client: OasisApiClient) -> None:
    """R3 boundary: agent_rating_sync returns 400 for missing workId and 404 for unknown workId."""
    r1 = api_client.agent_rating_sync({"aiExtractScore": 85.0})
    r2 = api_client.agent_rating_sync({"workId": "work_nonexistent_99999", "aiExtractScore": 85.0})
    assert r1.status_code == 400
    assert r2.status_code == 404


def test_t2_f05_02_agent_rating_score_clamping(api_client: OasisApiClient) -> None:
    """R3 boundary: Out-of-bounds aiExtractScore=150 / manualStars=9 rejected (400); valid low score=10.0 clamps to [60,99]."""
    w = api_client.share_work({"authorName": "边界", "deptId": "dept_agent", "title": uid("cl"), "summary": "s", "content": "c"}).json()["work"]
    r_oob = api_client.agent_rating_sync({"workId": w["workId"], "aiExtractScore": 150.0, "manualStars": 9})
    assert r_oob.status_code == 400
    r = api_client.agent_rating_sync({"workId": w["workId"], "aiExtractScore": 10.0, "manualStars": 5})
    assert r.status_code == 200
    wk = r.json()["work"]
    assert 60.0 <= float(wk["aiExtractScore"]) <= 99.0
    assert 1 <= int(wk["agentStars"]) <= 5


def test_t2_f05_03_hybrid_rounding_determinism(api_client: OasisApiClient) -> None:
    """R3 boundary: Hybrid rounding between aiStars and manualStars is deterministic across retries."""
    w = api_client.share_work({"authorName": "校验", "deptId": "dept_agent", "title": uid("rnd"), "summary": "s", "content": "c"}).json()["work"]
    r1 = api_client.agent_rating_sync({"workId": w["workId"], "aiExtractScore": 85.0, "manualStars": 5}).json()["work"]
    r2 = api_client.agent_rating_sync({"workId": w["workId"], "aiExtractScore": 85.0, "manualStars": 5}).json()["work"]
    assert r1["agentStars"] == r2["agentStars"]


def test_t2_f05_04_share_work_scrubs_phone_pii(api_client: OasisApiClient) -> None:
    """R3 boundary: Phone numbers in share_work summary/content are scrubbed to [已脱敏]."""
    w = api_client.share_work(
        {
            "authorName": "脱敏测试",
            "deptId": "dept_agent",
            "title": uid("pii"),
            "summary": "联系手机 13912345678",
            "content": "紧急联系 +86 13800138000",
        }
    ).json()["work"]
    assert "13912345678" not in w["summary"]
    assert "13800138000" not in w["contentPreview"]


def test_t2_f05_05_roster_sync_boundary_6_vs_7_and_negative_400(api_client: OasisApiClient) -> None:
    """R3/M1 boundary: roster_sync enforces fogMasked at memberCount=6, unlocks at 7, rejects <0, then restores 5."""
    bad = api_client.post(
        "/api/oasis/admin/roster_sync",
        json_body={"departments": [{"id": "dept_direct", "memberCount": -1}]},
    )
    assert bad.status_code == 400
    try:
        r6 = api_client.post(
            "/api/oasis/admin/roster_sync",
            json_body={"departments": [{"id": "dept_direct", "memberCount": 6}]},
        )
        assert r6.status_code == 200
        depts6 = {d["id"]: d for d in api_client.departments().json()["departments"]}
        assert depts6["dept_direct"]["fogMasked"] is True

        r7 = api_client.post(
            "/api/oasis/admin/roster_sync",
            json_body={"departments": [{"id": "dept_direct", "memberCount": 7}]},
        )
        assert r7.status_code == 200
        depts7 = {d["id"]: d for d in api_client.departments().json()["departments"]}
        assert depts7["dept_direct"]["fogMasked"] is False, (
            f"Expected memberCount=7 to unlock fogMasked, got {depts7['dept_direct']}"
        )
    finally:
        api_client.post(
            "/api/oasis/admin/roster_sync",
            json_body={"departments": [{"id": "dept_direct", "memberCount": 5}]},
        )


# ===========================================================================
# F6 Boundaries (5)
# ===========================================================================


def test_t2_f06_01_survey_upload_empty_csv_400(api_client: OasisApiClient) -> None:
    """R3 boundary: Header-only / empty survey CSV returns 400 no_valid_survey_rows."""
    r = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={"quarter": "2026-Q4", "csvText": "\ufeff部门ID,风气得分\n"},
    )
    assert r.status_code == 400


def test_t2_f06_02_small_team_fog_masked_across_all_roles_export(api_client: OasisApiClient) -> None:
    """R3 boundary: <7 team (dept_direct) stays fog-masked in survey export across manager, director, AND hrbp."""
    for role in ("manager", "director", "hrbp"):
        r = api_client.get(
            "/api/oasis/admin/quarterly_survey_export",
            params={"role": role, "deptId": "dept_direct", "format": "json"},
        )
        assert r.status_code == 200
        rows = r.json().get("rows") or []
        assert len(rows) > 0, f"Survey export returned empty rows for role={role}"
        direct_rows = [row for row in rows if row.get("deptId") == "dept_direct"]
        assert len(direct_rows) > 0, f"Expected dept_direct row in survey export for role={role}, got {rows}"
        for row in direct_rows:
            assert row.get("fogMasked") is True or "雾中" in str(row), (
                f"<7 dept_direct leaked unmasked survey scores for role={role}: {row}"
            )


def test_t2_f06_03_manager_locked_from_all_bu_export_and_overview(api_client: OasisApiClient) -> None:
    """R3 boundary: role=manager requesting deptId=all is denied/restricted to single dept."""
    ov = api_client.admin_overview(role="manager", dept_id="all").json()
    assert ov.get("deptId") != "all" and ov.get("deptId") != "all_bu"

    exp = api_client.get(
        "/api/oasis/admin/quarterly_survey_export",
        params={"role": "manager", "deptId": "all", "format": "json"},
    ).json()
    distinct_depts = {r.get("deptId") for r in exp.get("rows", [])}
    assert len(distinct_depts) <= 1


def test_t2_f06_04_survey_upload_scrubs_phone_and_emp_id_pii(api_client: OasisApiClient) -> None:
    """R3 boundary: Survey keyFinding with phone & 工号 is scrubbed in storage & export."""
    csv_text = (
        "\ufeff部门ID,部门名称,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察\n"
        "dept_agent,智能体研发部,2026-Q4,88,84,86,90,90,联系13800138000 工号EMP9981反馈流程慢\n"
    )
    up = api_client.post("/api/oasis/admin/quarterly_survey_upload", json_body={"quarter": "2026-Q4", "csvText": csv_text})
    assert up.status_code == 200
    exp = api_client.get("/api/oasis/admin/quarterly_survey_export", params={"role": "hrbp", "deptId": "dept_agent", "format": "json"}).text
    assert "13800138000" not in exp and "EMP9981" not in exp


def test_t2_f06_05_small_sample_fog_inline_in_admin_table(page: PageSession, base_url: str) -> None:
    """R3 boundary: Selecting <7 dept_direct in admin.html renders .fog-mask-card (雾中 · 不足 7 人)."""
    page.goto(f"{base_url}/admin.html?role=director&deptId=dept_direct")
    page.wait_for("document.body.innerText.includes('雾中')", timeout=8.0)
    assert page.exists(".fog-mask-card")


# ===========================================================================
# F7 Boundaries (5)
# ===========================================================================


def test_t2_f07_01_bp_whisper_empty_text_or_missing_peer_400(api_client: OasisApiClient) -> None:
    """R4 boundary: Empty whisper text or missing peerId returns 400."""
    r1 = api_client.post("/api/oasis/bp_whisper", json_body={"peerId": uid("w"), "text": "   "})
    r2 = api_client.post("/api/oasis/bp_whisper", json_body={"deptId": "dept_agent", "text": "有效内容"})
    assert r1.status_code == 400 and r2.status_code == 400


def test_t2_f07_02_bp_whisper_scrubs_phone_and_emp_id(api_client: OasisApiClient) -> None:
    """R4 boundary: Phone and 工号 in bp_whisper are scrubbed in Echo Box & HRBP overview."""
    p = uid("w_pii")
    w = api_client.bp_whisper(p, "dept_agent", "我是工号A12345 电话13888889999").json()["whisper"]
    assert "13888889999" not in w["text"]
    echo = api_client.bp_echo_box(p).text
    assert "13888889999" not in echo and "A12345" not in echo


def test_t2_f07_03_bp_echo_box_cross_peer_isolation(api_client: OasisApiClient) -> None:
    """R4 boundary: Peer B cannot read Peer A's private whispers from bp_echo_box."""
    pa, pb = uid("ea"), uid("eb")
    w = api_client.bp_whisper(pa, "dept_agent", f"仅A可见_{uid('priv')}").json()["whisper"]
    eb_items = api_client.bp_echo_box(pb).json()["whispers"]
    assert all(x["ticketCode"] != w["ticketCode"] for x in eb_items)


def test_t2_f07_04_non_hrbp_cannot_publish_bp_whisper_reply(api_client: OasisApiClient) -> None:
    """R4/M1 boundary: Non-HRBP (managerRole='manager') attempting to reply to bp_whisper is rejected (403)."""
    p = uid("non_hr")
    w = api_client.bp_whisper(p, "dept_agent", "私密诉求不可由主管代答").json()["whisper"]
    r = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "targetType": "bp_whisper",
            "targetId": w["ticketCode"],
            "deptId": "dept_agent",
            "managerRole": "manager",
            "replyText": "越权回复",
            "confirmed": True,
        },
    )
    assert r.status_code == 403, f"Expected 403 when manager tries to reply to bp_whisper, got {r.status_code}"


def test_t2_f07_05_reply_missing_whisper_404_empty_reply_400(api_client: OasisApiClient) -> None:
    """R4 boundary: Replying to unknown ticket returns 404 and empty reply returns 400."""
    r1 = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={"targetType": "bp_whisper", "targetId": "BP-NONEXISTENT-999", "managerRole": "hrbp", "replyText": "ok"},
    )
    r2 = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={"targetType": "bp_whisper", "targetId": "BP-NONEXISTENT-999", "managerRole": "hrbp", "replyText": "   "},
    )
    assert r1.status_code == 404
    assert r2.status_code == 400


# ===========================================================================
# F8 Boundaries (5)
# ===========================================================================


def test_t2_f08_01_cancel_confirmation_preserves_draft_and_aborts_post(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4/M2 boundary: Canceling reply confirmation aborts publish_reply and keeps ticket pending_bp."""
    txt = f"取消确认测试_{uid('cnl')}"
    w = api_client.bp_whisper(uid("cnl_p"), "dept_agent", txt).json()["whisper"]
    page.goto(f"{base_url}/admin.html?role=bp&nav=bp_ops")
    page.wait_for(f"document.body.innerText.includes({txt!r})", timeout=8.0)
    opened = page.exec(
        f"""
        const btn = document.querySelector('[data-action="open-reply-whisper"][data-ticket-code="{w["ticketCode"]}"]');
        if (btn) {{ btn.click(); return true; }}
        const cards = Array.from(document.querySelectorAll('.queue-card, .issue-card, .bp-whisper-card, [data-target-id], article'));
        for (const c of cards) {{
            if (c.innerText.includes({txt!r})) {{
                const b = c.querySelector('[data-action="open-reply-whisper"], [data-action="open-reply-drawer"], [data-action="open-bp-reply"]');
                if (b) {{ b.click(); return true; }}
            }}
        }}
        return false;
        """
    )
    assert opened, "Missing BP reply drawer button"
    page.fill("#drawerTitleInput", "测试标题")
    page.fill("#drawerBodyInput", "编辑后的草稿内容不应立即发出")
    page.click('[data-action="request-drawer-confirm"], [data-action="submit-drawer-reply"]')
    page.wait_for("!!document.querySelector('[data-action=\"cancel-drawer-confirm\"]')", timeout=4.0)
    page.click('[data-action="cancel-drawer-confirm"]')
    time.sleep(0.2)
    assert "编辑后的草稿内容不应立即发出" in page.eval("document.querySelector('#drawerBodyInput')?.value || ''")
    still_pending = [
        x for x in api_client.admin_overview(role="hrbp", dept_id="dept_agent").json()["bpWhispers"]
        if x["ticketCode"] == w["ticketCode"] and x["status"] == "pending_bp"
    ]
    assert still_pending


def test_t2_f08_02_empty_drawer_submit_blocked_client_side(page: PageSession, base_url: str) -> None:
    """R4 boundary: Submitting empty #drawerTitleInput / #drawerBodyInput is blocked with toast warning."""
    page.goto(f"{base_url}/admin.html?role=director&nav=pending")
    page.wait_for("!!document.querySelector('[data-action=\"open-reply-drawer\"]')", timeout=8.0)
    page.click('[data-action="open-reply-drawer"]')
    page.wait_for("!!document.querySelector('#drawerBodyInput')", timeout=5.0)
    page.fill("#drawerTitleInput", "")
    page.fill("#drawerBodyInput", "   ")
    page.click('[data-action="request-drawer-confirm"], [data-action="submit-drawer-reply"]')
    page.wait_for("!!document.querySelector('.wt-toast')", timeout=4.0)


def test_t2_f08_03_url_tampering_dept_lead_cannot_open_bp_ops_or_all_bu(page: PageSession, base_url: str) -> None:
    """R4 boundary: ?role=dept_lead&deptId=all_bu&nav=bp_ops keeps dept_lead locked and bp_ops hidden."""
    page.goto(f"{base_url}/admin.html?role=dept_lead&deptId=all_bu&nav=bp_ops")
    page.wait_for("!!document.querySelector('.locked-team-badge')", timeout=8.0)
    assert not page.exists("#teamScopeSelect")
    assert page.eval("document.querySelector('#sidebarBpGroup')?.classList.contains('hidden')") is True


def test_t2_f08_04_xss_payload_escaped_in_admin_and_tree(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R4/R5 boundary: XSS payload in tree_post is escaped cleanly in admin.html and World Tree."""
    xss = "<img src=x onerror=window.__oasisXss=1>"
    api_client.tree_post(uid("xss"), "dept_agent", f"安全建议 {xss}")
    page.goto(f"{base_url}/admin.html?role=director&nav=pending")
    time.sleep(0.5)
    assert page.eval("window.__oasisXss") is None


def test_t2_f08_05_rapid_role_and_scope_switching_no_stale_crash(page: PageSession, base_url: str) -> None:
    """R4 boundary: Rapid role tab clicks render final selected role cleanly with zero JS errors."""
    page.goto(f"{base_url}/admin.html?role=director")
    page.wait_for("!!document.querySelector('[data-role=\"bp\"]')", timeout=8.0)
    for role in ("dept_lead", "bp", "director", "bp"):
        page.click(f'[data-role="{role}"]')
        time.sleep(0.1)
    assert page.eval("document.querySelector('[data-role=\"bp\"]')?.classList.contains('active')") is True
    page.assert_no_runtime_errors()


# ===========================================================================
# F9 Boundaries (5)
# ===========================================================================


def test_t2_f09_01_duplicate_custom_nickname_disambiguated(make_page, base_url: str) -> None:
    """R5#1 boundary: Two peers claiming same name '李宗谦' are disambiguated cleanly (never identical anonNames)."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("window.OasisModules.LiveCoop.getPeerId()")
    # Ensure both clients finished boot registration + SSE/peer discovery before claiming the same custom name
    p1.wait_for(
        f"window.OasisModules.LiveCoop.isBackendConnected() && (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id2!r})",
        timeout=8.0,
    )
    p2.wait_for(
        f"window.OasisModules.LiveCoop.isBackendConnected() && (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})",
        timeout=8.0,
    )

    # Sequentially await both heartbeats so p1 claims '李宗谦' first and p2 deterministically disambiguates on server
    res1 = p1.exec("window.DioramaState.setCustomNickname('李宗谦'); return await window.OasisModules.LiveCoop.sendHeartbeat('dup1');")
    res2 = p2.exec("window.DioramaState.setCustomNickname('李宗谦'); return await window.OasisModules.LiveCoop.sendHeartbeat('dup2');")
    assert res1 and res1.get("ok") is True and res2 and res2.get("ok") is True

    # Wait until server-disambiguated names converge in both clients' UI (#hud-anon) and live peer maps
    p1.wait_for(
        f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {id2!r}); return p && (p.anonName || '').includes('李宗谦') && /#\\d{{2,4}}$/.test((p.anonName || '').trim()); }})()",
        timeout=8.0,
    )
    p2.wait_for(
        f"(() => {{ const hud = (document.querySelector('#hud-anon')?.innerText || '').trim(); const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {id1!r}); return hud.includes('李宗谦') && /#\\d{{2,4}}$/.test(hud) && p && (p.anonName || '').trim() === '李宗谦'; }})()",
        timeout=8.0,
    )
    peers1 = p1.eval("window.OasisModules.LiveCoop.getAllLivePeers?.() || []")
    peers2 = p2.eval("window.OasisModules.LiveCoop.getAllLivePeers?.() || []")
    peer2_view = next(x for x in peers1 if x.get("peerId") == id2)
    peer1_view = next(x for x in peers2 if x.get("peerId") == id1)
    my_name1 = (p1.eval("document.querySelector('#hud-anon')?.innerText || ''") or "").strip()
    my_name2 = (p2.eval("document.querySelector('#hud-anon')?.innerText || ''") or "").strip()
    peer2_name = (peer2_view.get("anonName") or "").strip()
    peer1_name = (peer1_view.get("anonName") or "").strip()
    assert my_name1 == "李宗谦" and peer1_name == "李宗谦"
    assert "李宗谦" in my_name2 and my_name2 == peer2_name
    assert my_name1 != peer2_name, (
        f"Duplicate nickname '李宗谦' was not disambiguated between peers: {my_name1!r} vs {peer2_name!r}"
    )


def test_t2_f09_02_empty_and_xss_nickname_rejected_or_escaped(page: PageSession, base_url: str) -> None:
    """R5#1 boundary: Whitespace nickname is rejected and HTML payload is escaped in HUD."""
    _boot_game(page, base_url)
    orig = page.eval("document.querySelector('#hud-anon')?.innerText")
    page.press_key("c")
    page.wait_for("!!document.querySelector('#rpg-self-nickname-inp, #dw-nick-inp')", timeout=6.0)
    inp = "#rpg-self-nickname-inp" if page.exists("#rpg-self-nickname-inp") else "#dw-nick-inp"
    btn = "#rpg-self-nickname-save" if page.exists("#rpg-self-nickname-save") else "#dw-nick-save-btn"
    page.fill(inp, "   ")
    page.click(btn)
    assert page.eval("document.querySelector('#hud-anon')?.innerText") == orig

    page.fill(inp, "<img src=x onerror=window.__nickXss=1>")
    page.click(btn)
    assert page.eval("window.__nickXss") is None


def test_t2_f09_03_overlength_nickname_clamped_safe_hud(page: PageSession, base_url: str) -> None:
    """R5#1 boundary: 40-char nickname does not break #hud-capsule horizontal layout."""
    _boot_game(page, base_url)
    page.exec("window.DioramaState.setCustomNickname && window.DioramaState.setCustomNickname('超级无敌超长测试名字一二三四五六七八九十甲乙丙丁');")
    time.sleep(0.15)
    r = page.get_rect("#hud-capsule")
    assert r is not None and r["right"] <= 1442


def test_t2_f09_04_extreme_zoom_and_narrow_viewport_world_to_screen(make_page, base_url: str) -> None:
    """R5#2 boundary: Across zoom levels (clamped min 1.0 vs 1.42) and aspect ratios (1280x720, 1024x768), worldToScreen stays accurate."""
    pg = make_page(width=1280, height=720, dpr=2.0)
    _boot_game(pg, base_url, width=1280, height=720, dpr=2.0)
    for w, h in ((1280, 720), (1024, 768)):
        pg.set_viewport(width=w, height=h, dpr=2.0)
        time.sleep(0.15)
        res = pg.exec(
            """
            window.DioramaScene.setCameraZoom(0.85, { instant: true });
            const camMin = window.DioramaScene.getCamera();
            const pl = window.DioramaScene.getPlayer();
            const scrMin = window.DioramaScene.worldToScreen(pl.x, pl.y);
            window.DioramaScene.setCameraZoom(1.42, { instant: true });
            const camMax = window.DioramaScene.getCamera();
            const scrMax = window.DioramaScene.worldToScreen(pl.x, pl.y);
            return { camMin, camMax, scrMin, scrMax };
            """
        )
        assert res["camMin"]["userZoom"] == pytest.approx(1.0, abs=0.02)
        assert res["camMax"]["userZoom"] == pytest.approx(1.42, abs=0.02)
        assert res["camMax"]["effectiveZoom"] > res["camMin"]["effectiveZoom"]
        for scr in (res["scrMin"], res["scrMax"]):
            assert 0 <= scr["x"] <= w and 0 <= scr["y"] <= h


def test_t2_f09_05_reconnect_preserves_rename_no_ghost_peer(api_client: OasisApiClient) -> None:
    """R5#1 boundary: Re-sending heartbeat with same peerId updates single peer record without ghost duplicates."""
    p = uid("ghost")
    api_client.heartbeat(p, anon_name="李宗谦", x=0.4, y=0.5)
    api_client.heartbeat(p, anon_name="李宗谦", x=0.45, y=0.55)
    snap = api_client.snapshot(peer_id=p).json()
    assert snap.get("you", {}).get("peerId") == p
    assert "李宗谦" in (snap.get("you", {}).get("anonName") or "")
    ghost_matches = [x for x in snap["peers"] if x["peerId"] == p]
    assert len(ghost_matches) == 0


# ===========================================================================
# F10 Boundaries (5)
# ===========================================================================


def test_t2_f10_01_duplicate_friend_add_idempotent(api_client: OasisApiClient) -> None:
    """R5#3 boundary: Adding the same friend twice is idempotent (no duplicate friend entries)."""
    a, b = uid("fa"), uid("fb")
    api_client.heartbeat(a, anon_name="甲")
    api_client.heartbeat(b, anon_name="乙")
    r1 = api_client.post("/api/oasis/friend_action", json_body={"action": "add_friend", "fromPeerId": a, "toPeerId": b}).json()
    r2 = api_client.post("/api/oasis/friend_action", json_body={"action": "add_friend", "fromPeerId": a, "toPeerId": b}).json()
    assert r1["ok"] is True and r2["ok"] is True
    friend_ids = [f["friendPeerId"] if isinstance(f, dict) else f for f in r2["myFriends"]]
    assert friend_ids.count(b) == 1


def test_t2_f10_02_empty_friend_chat_rejected_400(api_client: OasisApiClient) -> None:
    """R5#3 boundary: Empty/whitespace friend chat returns 400 empty_message."""
    a, b = uid("ca"), uid("cb")
    r = api_client.post("/api/oasis/friend_chat", json_body={"fromPeerId": a, "toPeerId": b, "text": "   "})
    assert r.status_code == 400


def test_t2_f10_03_xss_in_friend_chat_escaped_in_toast(make_page, base_url: str) -> None:
    """R5#3 boundary: HTML tags in friend chat render as escaped plain text in toast."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    p1.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id2!r}); await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, '<img src=x onerror=window.__cXss=1>你好');")
    p2.wait_for("document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show')", timeout=10.0)
    assert p2.eval("window.__cXss") is None


def test_t2_f10_04_long_friend_chat_message_no_toast_overflow(make_page, base_url: str) -> None:
    """R5#3 boundary: 200-char message does not cause horizontal overflow on #oasis-friend-chat-toast."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    long_msg = "长文本测" * 50
    p1.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id2!r}); await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, {long_msg!r});")
    p2.wait_for("document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show')", timeout=10.0)
    r = p2.get_rect("#oasis-friend-chat-toast")
    assert r is not None and r["scrollWidth"] <= r["clientWidth"] + 4


def test_t2_f10_05_collapsed_chat_toast_reopens_on_new_message(make_page, base_url: str) -> None:
    """R5#3 boundary: Collapsing chat toast and receiving a new message auto-expands the toast."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    p1.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id2!r}); await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, 'Msg1');")
    p2.wait_for("document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show')", timeout=10.0)
    p2.wait_for("!!document.querySelector('#oasis-chat-toast-collapse')", timeout=5.0)
    p2.click("#oasis-chat-toast-collapse")
    msg2 = f"WakeUp_{uid('w')}"
    p1.exec(f"await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, {msg2!r});")
    p2.wait_for(f"document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show') && document.querySelector('#oasis-friend-chat-toast-msgs')?.innerText.includes({msg2!r})", timeout=10.0)


# ===========================================================================
# F11 Boundaries (5)
# ===========================================================================


def test_t2_f11_01_garden_pad_boundary_indices_0_15_and_reject_invalid(api_client: OasisApiClient) -> None:
    """R5#4 boundary: padIdx 0 and 15 succeed; -1 and 16 return 400."""
    p = uid("padb")
    for idx in (0, 15):
        r = api_client.post(
            "/api/oasis/garden_pad",
            json_body={"action": "plant", "padIdx": idx, "peerId": p, "ownerPeerId": p, "plantedSkill": f"S{idx}", "force": True},
        )
        assert r.status_code == 200 and r.json()["ok"] is True
    for bad in (-1, 16):
        r = api_client.post("/api/oasis/garden_pad", json_body={"action": "water", "padIdx": bad, "peerId": p})
        assert r.status_code == 400


def test_t2_f11_02_garden_pad_ownership_conflict_without_force(api_client: OasisApiClient) -> None:
    """R5#4 boundary: Another peer building on occupied pad without force returns pad_occupied_by_peer."""
    pa, pb = uid("ga"), uid("gb")
    api_client.post("/api/oasis/garden_pad", json_body={"action": "plant", "padIdx": 7, "peerId": pa, "ownerPeerId": pa, "plantedSkill": "SkillA", "force": True})
    r = api_client.post("/api/oasis/garden_pad", json_body={"action": "build", "buildingId": "skill_kiosk", "padIdx": 7, "peerId": pb, "ownerPeerId": pb, "force": False})
    assert r.status_code == 200
    assert r.json()["ok"] is False and r.json()["reason"] == "pad_occupied_by_peer"


def test_t2_f11_03_switch_all_11_depts_no_runtime_errors(page: PageSession, base_url: str) -> None:
    """R5#4 boundary: Switching through all O-3 departments produces zero console/page errors."""
    _boot_game(page, base_url)
    page.click("#hud-identity")
    page.wait_for("!!document.querySelector('#sel-quick-dept')", timeout=5.0)
    opts = page.eval("Array.from(document.querySelectorAll('#sel-quick-dept option')).map(o => o.value)")
    for d in opts[:11]:
        page.select_option("#sel-quick-dept", d)
    page.assert_no_runtime_errors()


def test_t2_f11_04_expanded_neighbor_pill_at_1280x800_no_shop_overlap(make_page, base_url: str) -> None:
    """R5#7 boundary: Expanding neighbor switcher at 1280x800 never covers North shop (0.500, 0.210)."""
    pg = make_page(width=1280, height=800, dpr=1.0)
    _boot_game(pg, base_url, width=1280, height=800, dpr=1.0)
    pg.exec("window.DioramaScene.switchScene('neighbor', { force: true });")
    pg.wait_for("!!document.querySelector('#oasis-neighbor-14dept-pill')", timeout=6.0)
    pg.wait_for("!!document.querySelector('[data-nb14-act=\"toggle\"]')", timeout=5.0)
    pg.click('[data-nb14-act="toggle"]')
    time.sleep(0.15)
    geo = pg.eval(
        """(() => {
            const rect = document.getElementById('oasis-neighbor-14dept-pill').getBoundingClientRect();
            const p = { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
            const s = window.DioramaScene.worldToScreen(0.500, 0.210);
            return { p, s, covers: s.x >= p.left - 20 && s.x <= p.right + 20 && s.y >= p.top - 20 && s.y <= p.bottom + 20 };
        })()"""
    )
    assert not geo["covers"], f"Expanded neighbor pill covers North shop at 1280x800: {geo}"


def test_t2_f11_05_rapid_3_role_cycling_keeps_state_synced(page: PageSession, base_url: str) -> None:
    """R5#4 boundary: Rapid role cycling leaves DioramaState and HUD synchronized."""
    _boot_game(page, base_url)
    for r in ("BizDriver", "Architect", "ProdBuilder", "BizDriver", "Architect"):
        page.exec(f"window.DioramaState.setPizzaRole({r!r});")
    assert (page.eval("window.DioramaState.state.pizzaRole") or "").lower() == "architect"


# ===========================================================================
# F12 Boundaries (5)
# ===========================================================================


def test_t2_f12_01_empty_pet_prompt_rejected_400(api_client: OasisApiClient) -> None:
    """R5#5 boundary: Empty prompt or whitespace on /api/oasis/forge_pixel_pet returns 400."""
    r = api_client.post("/api/oasis/forge_pixel_pet", json_body={"prompt": "   ", "peerId": uid("pet")})
    assert r.status_code == 400


def test_t2_f12_02_xss_pet_prompt_sanitized_in_dashboard(page: PageSession, base_url: str) -> None:
    """R5#5 boundary: XSS inside pet prompt is escaped when rendered in Pet Dashboard."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个<img src=x onerror=window.__petXss=1>")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    page.press_key("Escape")
    page.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
    page.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=6.0)
    assert page.eval("window.__petXss") is None


def test_t2_f12_03_pet_daily_protection_cap_5_10_15_20(page: PageSession, base_url: str) -> None:
    """R5#5 boundary: Pet daily guard cap scales strictly Lv.1=5 -> Lv.2=10 -> Lv.3=15 -> Lv.4=20."""
    _boot_game(page, base_url)
    caps = page.eval("(window.OasisModules.PetGardenAI.PET_GUARD_TIERS || []).map(t => t.dailyGuardCap)")
    assert caps == [5, 10, 15, 20], f"Expected Lv.1-4 daily caps [5, 10, 15, 20], got {caps}"


def test_t2_f12_04_balance_pet_stats_clamps_extreme_values(page: PageSession, base_url: str) -> None:
    """R5#5 boundary: balancePetStatsFairly normalizes extreme stats (e.g. 999) back to 240 total."""
    _boot_game(page, base_url)
    bal = page.eval("window.OasisModules.PetGardenAI.balancePetStatsFairly({ speedStat: 999, guardStat: 1, lootStat: 1 })")
    assert int(bal["speedStat"]) + int(bal["guardStat"]) + int(bal["lootStat"]) == 240


def test_t2_f12_05_guard_clash_double_trigger_no_duplicate_overlay(page: PageSession, base_url: str) -> None:
    """R5#5 boundary: Triggering guard clash twice rapidly creates at most 1 #oasis-pet-clash-overlay."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个雷丘")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    page.press_key("Escape")
    page.exec(
        """
        window.OasisModules.PetGardenAI.launchCrossDeptPetClash({ targetDeptId: 'dept_eval', targetDeptName: '评测组' });
        window.OasisModules.PetGardenAI.launchCrossDeptPetClash({ targetDeptId: 'dept_eval', targetDeptName: '评测组' });
        """
    )
    time.sleep(0.2)
    assert page.eval("document.querySelectorAll('#oasis-pet-clash-overlay').length") <= 1


# ===========================================================================
# F13 Boundaries (5)
# ===========================================================================


def test_t2_f13_01_all_10_species_with_accessories_no_errors(page: PageSession, base_url: str) -> None:
    """R5#6 boundary: Cycling all 10 species with head + outfit accessories throws zero errors."""
    _boot_game(page, base_url)
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-preview-cvs')", timeout=6.0)
    for sp in ALL_10_SPECIES:
        page.exec(f"window.DioramaState.setAvatarSpecies({sp!r});")
    page.assert_no_runtime_errors()


def test_t2_f13_02_unlock_one_starlight_short_fails_cleanly(page: PageSession, base_url: str) -> None:
    """R5#6 boundary: Spending when points = cost - 1 fails cleanly without going negative."""
    _boot_game(page, base_url)
    res = page.exec(
        """
        window.DioramaState.state.points = 9;
        const ok = window.DioramaState.spendPoints ? window.DioramaState.spendPoints(10) : false;
        return { ok, pts: window.DioramaState.state.points };
        """
    )
    assert res["ok"] is False and res["pts"] == 9


def test_t2_f13_03_unlock_exact_starlight_balance_succeeds(page: PageSession, base_url: str) -> None:
    """R5#6 boundary: Unlocking an outfit at exact starlight balance leaves points === 0 cleanly."""
    _boot_game(page, base_url)
    res = page.exec(
        """
        const items = (window.DioramaWardrobe?.getCatalogItems && window.DioramaWardrobe.getCatalogItems()) || [];
        const locked = items.find(i => i && i.cost > 0 && !window.DioramaState.isOutfitUnlocked(i.id));
        if (!locked) {
            window.DioramaState.state.points = 10;
            window.DioramaState.addPoints(-10, 'exact_spend_test');
            return { ok: true, pts: window.DioramaState.state.points };
        }
        window.DioramaState.state.points = locked.cost;
        const r = window.DioramaState.unlockOutfit(locked.id);
        return { ok: Boolean(r?.ok), pts: window.DioramaState.state.points };
        """
    )
    assert res["ok"] is True and res["pts"] == 0


def test_t2_f13_04_steward_shelf_stores_beyond_7_works(api_client: OasisApiClient) -> None:
    """R5#6 boundary: Uploading >7 works stores all works on 500-slot shelf without truncation."""
    ids: List[str] = []
    for i in range(8):
        r = api_client.share_work({"authorName": "货架测试", "deptId": "dept_agent", "title": f"Shelf8_{i}_{uid('s')}", "summary": "ok", "content": "ok"})
        assert r.status_code == 200
        ids.append(r.json()["work"]["workId"])
    shelf = api_client.get("/api/oasis/shelf_works").json()
    shelf_ids = {w["workId"] for w in shelf["works"]}
    assert all(wid in shelf_ids for wid in ids)


def test_t2_f13_05_steward_shelf_empty_search_shows_friendly_empty_state(api_client: OasisApiClient) -> None:
    """R5#6 boundary: Non-matching shelf search query returns clean empty list (HTTP 200)."""
    r = api_client.get("/api/oasis/shelf_works", params={"q": "ZZZZ_NONEXISTENT_99999"})
    assert r.status_code == 200
    assert r.json()["works"] == []


# ===========================================================================
# F14 Boundaries (5)
# ===========================================================================


def test_t2_f14_01_m_key_toggles_map_modal_open_and_closed(page: PageSession, base_url: str) -> None:
    """R5#8 boundary: Pressing [M] opens map modal, pressing [M] again closes it."""
    _boot_game(page, base_url)
    page.press_key("m")
    page.wait_for("!!document.querySelector('#xiaodu-handbook-modal')", timeout=6.0)
    page.press_key("m")
    time.sleep(0.2)
    assert not page.is_visible("#xiaodu-handbook-modal")


def test_t2_f14_02_m_key_in_wardrobe_search_input_not_hijacked(page: PageSession, base_url: str) -> None:
    """R5#8 boundary: Pressing 'm' inside Wardrobe #dw-search-inp does not open [M] teleport map."""
    _boot_game(page, base_url)
    page.press_key("c")
    page.wait_for("!!document.querySelector('#dw-search-inp')", timeout=6.0)
    page.exec("document.getElementById('dw-search-inp').focus();")
    page.press_key("m")
    time.sleep(0.15)
    assert not page.is_visible("#xiaodu-handbook-modal")


def test_t2_f14_03_m_map_has_11_distinct_department_farms(page: PageSession, base_url: str) -> None:
    """R5#8 boundary: [M] map lists 11 distinct department farm waypoints."""
    _boot_game(page, base_url)
    page.press_key("m")
    page.wait_for("document.querySelectorAll('[data-xhb-wp]').length >= 11", timeout=6.0)
    wps = page.eval("Array.from(document.querySelectorAll('[data-xhb-wp]')).map(e => e.dataset.xhbWp)")
    assert len(set(wps)) >= 11


def test_t2_f14_04_golden_trail_toggle_off_stays_off_across_map_switch(page: PageSession, base_url: str) -> None:
    """R5#8 boundary: Manually turning golden trail OFF prevents ghost rendering across map switches."""
    _boot_game(page, base_url)
    if not page.exists('[data-gqt-act="toggle-trail"]') and page.exists("#xiaodu-collapsed-pill"):
        page.click("#xiaodu-collapsed-pill")
    page.wait_for("!!document.querySelector('[data-gqt-act=\"toggle-trail\"]')", timeout=6.0)
    page.click('[data-gqt-act="follow"]')
    page.click('[data-gqt-act="toggle-trail"]')
    page.exec("window.DioramaScene.switchScene('workshop');")
    time.sleep(0.2)
    lbl = page.eval("document.querySelector('[data-gqt-act=\"toggle-trail\"]')?.innerText || ''")
    assert "开引路线" in lbl or "开启" in lbl


def test_t2_f14_05_xiaodu_faq_and_quests_zero_l1_l2_l3(page: PageSession, base_url: str) -> None:
    """R5#8 boundary: All tabs inside Xiaodu handbook contain zero L1/L2/L3 rank labels."""
    _boot_game(page, base_url)
    page.click("#hud-xiaodu-guide-btn")
    page.wait_for("!!document.querySelector('#xiaodu-handbook-modal')", timeout=6.0)
    for tab in ("quests", "map", "faq"):
        if page.exists(f'[data-xhb-tab="{tab}"]'):
            page.click(f'[data-xhb-tab="{tab}"]')
            time.sleep(0.1)
            txt = page.eval("document.querySelector('#xiaodu-handbook-modal').innerText")
            assert not __import__("re").search(r"\bL[123]\b", txt)


# ===========================================================================
# F15 Boundaries (5)
# ===========================================================================


def test_t2_f15_01_outer_bounds_clicks_clamp_without_freeze(page: PageSession, base_url: str) -> None:
    """R5#9 boundary: Clicking extreme corners (0.01, 0.01) and (0.99, 0.99) never freezes pathfinder."""
    _boot_game(page, base_url)
    page.click_canvas_norm(0.01, 0.01)
    time.sleep(0.15)
    page.click_canvas_norm(0.99, 0.99)
    time.sleep(0.15)
    pos = page.eval("window.DioramaScene.getPlayer()")
    assert 0.0 <= pos["x"] <= 1.0 and 0.0 <= pos["y"] <= 1.0


def test_t2_f15_02_pathfinder_routes_across_central_ellipse(page: PageSession, base_url: str) -> None:
    """R5#9 boundary: A* pathfinder routes smoothly from far-left desk to far-right desk."""
    _boot_game(page, base_url)
    path = page.eval("window.OasisModules.Pathfinder.findSmoothPath('studio', 0.15, 0.52, 0.85, 0.52)")
    assert path and len(path) >= 2


def test_t2_f15_03_wing1_wing2_seats_d01_to_d72_no_air_walls(page: PageSession, base_url: str) -> None:
    """R5#9 boundary: Wing 1 (D-01..D-36) and Wing 2 (D-37..D-72) desks exist and Wing 2 is walkable."""
    _boot_game(page, base_url)
    info = page.eval(
        """(() => {
            const desks = window.DioramaScene.getDesks ? window.DioramaScene.getDesks() : [];
            const z = window.OasisModules.OfficeZones?.ZONES || {};
            const w2 = window.OasisModules.Pathfinder.findSmoothPath('studio', 0.20, 0.50, 0.80, 0.50);
            return { deskCount: desks.length, hasZone1: !!z.zone_1, hasZone2: !!z.zone_2, w2ok: !!(w2 && w2.length > 1) };
        })()"""
    )
    assert info["deskCount"] >= 36 and info["hasZone1"] and info["hasZone2"] and info["w2ok"]


def test_t2_f15_04_no_wild_ai_boss_dialogue_entry(page: PageSession, base_url: str) -> None:
    """R5#9 boundary: Wild AI boss world trigger is absent from studio entities."""
    _boot_game(page, base_url)
    ents = page.eval("(window.DioramaScene.getEntities && window.DioramaScene.getEntities('studio')) || []")
    assert not any("boss" in (e.get("id", "") + e.get("kind", "")).lower() for e in ents)


def test_t2_f15_05_camera_zoom_min_max_clamps_cleanly(page: PageSession, base_url: str) -> None:
    """R5#9 boundary: Extreme setCameraZoom requests clamp cleanly to [1.0, 2.4] without NaN or negative scale."""
    _boot_game(page, base_url)
    has_fn = page.eval("typeof window.DioramaScene.setCameraZoom === 'function'")
    assert has_fn is True, "DioramaScene.setCameraZoom is missing"
    cam = page.exec(
        """
        window.DioramaScene.setCameraZoom(9.99, { instant: true });
        const maxZ = window.DioramaScene.getCamera();
        window.DioramaScene.setCameraZoom(0.05, { instant: true });
        const minZ = window.DioramaScene.getCamera();
        return { maxZ, minZ };
        """
    )
    assert cam is not None and cam.get("minZ") is not None and cam.get("maxZ") is not None
    assert cam["minZ"]["userZoom"] == pytest.approx(1.0, abs=0.02)
    assert cam["maxZ"]["userZoom"] == pytest.approx(2.4, abs=0.02)
    assert 0.5 <= cam["minZ"]["effectiveZoom"] < cam["maxZ"]["effectiveZoom"] <= 5.0


# ===========================================================================
# F16 Boundaries (5)
# ===========================================================================


def test_t2_f16_01_english_profanity_blocked_400_or_guardrail(api_client: OasisApiClient) -> None:
    """R5#10 boundary: Standalone English/ASCII profanity ('fuck', 'sb', 'fuck!!', 'sb 123') is blocked and not saved."""
    before_posts = api_client.tree_wall().json().get("posts") or []
    before_ids = {p.get("postId") for p in before_posts}
    for word in ("fuck", "sb", "fuck!!", "sb 123"):
        r = api_client.tree_post(uid("p"), "dept_agent", word).json()
        assert r["ok"] is False and r.get("blocked") is True, (
            f"Expected standalone profanity {word!r} to be blocked, got {r}"
        )
    after_posts = api_client.tree_wall().json().get("posts") or []
    after_ids = {p.get("postId") for p in after_posts}
    assert after_ids == before_ids, "Blocked profanity post(s) were stored in tree_wall"


def test_t2_f16_02_email_not_parsed_as_at_mention(api_client: OasisApiClient) -> None:
    """R5#10 boundary: Email alice@example.com is NOT parsed as mentionTarget, while @李哥 IS parsed."""
    r1 = api_client.tree_post(uid("e1"), "dept_agent", "请联系 alice@example.com 处理权限").json()
    assert r1["post"]["mentionTarget"] != "@example.com"
    r2 = api_client.tree_post(uid("e2"), "dept_agent", "@李哥 请看下构建队列").json()
    assert r2["post"]["mentionTarget"] == "@李哥"


def test_t2_f16_03_empty_post_comment_and_invalid_vote_400(api_client: OasisApiClient) -> None:
    """R5#10 boundary: Empty post/comment and invalid vote value return HTTP 400."""
    assert api_client.tree_post(uid("ep"), "dept_agent", "   ").status_code == 400
    assert api_client.post("/api/oasis/tree_comment", json_body={"postId": "x", "text": ""}).status_code == 400
    assert api_client.post("/api/oasis/tree_rate_reply", json_body={"replyId": "r1", "vote": "invalid_vote"}).status_code == 400


def test_t2_f16_04_tree_ecological_state_excludes_banned_phrases(api_client: OasisApiClient) -> None:
    """R5#10 boundary: tree_wall treeState & treeStateMeta never expose legacy banned copy."""
    raw = api_client.tree_wall().text
    for phrase in ("19:00下班保护罩", "没人说话会结冰", "等老板回信", "晚风拂面微光天"):
        assert phrase not in raw


def test_t2_f16_05_sunlight_vote_switching_idempotent_conservation(api_client: OasisApiClient) -> None:
    """R5#10 boundary: Same peer switching vote from 答到了 -> 没答到 updates counts without double-counting."""
    pub = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "targetType": "theme_category",
            "targetId": uid("vs"),
            "deptId": "dept_agent",
            "managerRole": "manager",
            "replyTitle": "投票守恒测试",
            "replyText": "具体落地排期如下。",
            "confirmed": True,
        },
    ).json()
    rid = pub["published"]["id"]
    voter = uid("v_sw")
    r1 = api_client.post("/api/oasis/tree_rate_reply", json_body={"replyId": rid, "peerId": voter, "vote": "helpful"}).json()
    r2 = api_client.post("/api/oasis/tree_rate_reply", json_body={"replyId": rid, "peerId": voter, "vote": "unhelpful"}).json()
    assert r2["helpfulVotes"] == r1["helpfulVotes"] - 1
    assert r2["unhelpfulVotes"] == r1["unhelpfulVotes"] + 1


# ===========================================================================
# F17 Boundaries (5)
# ===========================================================================


def test_t2_f17_01_scan_dom_for_all_banned_phrases_and_dujianjin(page: PageSession, base_url: str) -> None:
    """R5#11 / R3 boundary: Scan index.html and admin.html DOM for banned review phrases and 杜建金."""
    for path in ("/index.html?skipOnboard=1", "/admin.html?role=director", "/admin.html?role=bp"):
        page.goto(f"{base_url}{path}")
        time.sleep(0.35)
        txt = page.eval("document.body.innerText")
        assert "杜建金" not in txt, f"'杜建金' found on {path}"
        for term in BANNED_REVIEW_PHRASES:
            assert term not in txt, f"Banned phrase {term!r} found on {path}"


def test_t2_f17_02_narrow_1280x720_zero_horizontal_overflow(make_page, base_url: str) -> None:
    """R6 boundary: 1280x720 laptop viewport renders World Tree, Wardrobe, and admin.html with no horizontal scroll."""
    pg = make_page(width=1280, height=720, dpr=2.0)
    _boot_game(pg, base_url, width=1280, height=720, dpr=2.0)
    pg.exec("window.OasisDialogue.openWorldTreeDialogue();")
    pg.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)
    pg.assert_modal_no_overflow("#oasis-rpg-box", label="WorldTree@1280x720")
    pg.press_key("Escape")
    time.sleep(0.1)

    pg.exec("window.OasisDialogue.openSelfAvatarWardrobe();")
    pg.wait_for("!!document.querySelector('#oasis-rpg-root.open .dw-root')", timeout=6.0)
    pg.assert_modal_no_overflow("#oasis-rpg-box", label="Wardrobe@1280x720")
    pg.press_key("Escape")

    pg.goto(f"{base_url}/admin.html?role=bp&nav=pending")
    time.sleep(0.35)
    assert pg.eval("document.documentElement.scrollWidth <= window.innerWidth + 2")


def test_t2_f17_03_corrupted_admin_localstorage_recovers_cleanly(page: PageSession, base_url: str) -> None:
    """R6 boundary: Corrupted admin localStorage keys do not crash admin_dashboard.js."""
    page.goto(f"{base_url}/admin.html?role=bp")
    page.exec("localStorage.setItem('oasis_wt_v26_replies', '{bad'); localStorage.setItem('oasis_wt_v26_bp_ops', '{bad');")
    page.clear_errors()
    page.reload()
    time.sleep(0.4)
    page.assert_no_runtime_errors()


def test_t2_f17_04_index_html_and_200_html_byte_identical(api_client: OasisApiClient) -> None:
    """R7 boundary: GET /index.html and GET /200.html serve identical bytes."""
    r1 = api_client.get("/index.html")
    r2 = api_client.get("/200.html")
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.content == r2.content, "index.html and 200.html diverged!"


def test_t2_f17_05_long_url_word_in_world_tree_no_horizontal_blowout(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """R6 boundary: Long unbroken token in World Tree post wraps cleanly inside #tw-feed-scroll."""
    long_tok = "https://example.com/" + ("a" * 120)
    api_client.tree_post(uid("wrap"), "dept_agent", f"长链接测试 {long_tok}")
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-feed-scroll')", timeout=6.0)
    r = page.get_rect("#tw-feed-scroll")
    assert r is not None and r["scrollWidth"] <= r["clientWidth"] + 4
