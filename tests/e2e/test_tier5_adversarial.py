"""Tier 5: Adversarial Security, Privacy Redline, Sync & R6 UX Tests (Phase 2 Hardening)."""

from __future__ import annotations

import base64
import csv
import io
import json
import mimetypes
import os
from pathlib import Path
import queue
import re
import socket
import subprocess
import sys
import threading
import time
from typing import Dict, List, Optional, Tuple
from urllib.parse import urlparse

import pytest

from helpers import OasisApiClient, PageSession, uid


ROOT_DIR = Path(__file__).resolve().parents[2]


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


def test_t5_01_fog_dept_overview_masks_quarterly_survey(api_client: OasisApiClient) -> None:
    """F1: <7 member fog dept (dept_direct) masks quarterlySurvey across director, hrbp, and manager."""
    # Ensure real survey values exist for dept_direct so any leak would expose real numbers
    up = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={
            "quarter": "2026-Q4",
            "rows": [
                {
                    "deptId": "dept_direct",
                    "quarter": "2026-Q4",
                    "ethosScore": 87.0,
                    "moraleScore": 86.0,
                    "confidenceScore": 91.5,
                    "aiAdoptionScore": 93.0,
                    "responseRate": 100.0,
                    "keyFinding": "SENSITIVE_DIRECT_SURVEY_FINDING",
                }
            ],
        },
    )
    assert up.status_code == 200

    for role in ("director", "hrbp", "manager"):
        resp = api_client.admin_overview(role=role, dept_id="dept_direct")
        assert resp.status_code == 200
        ov = resp.json()
        assert ov["fogMasked"] is True
        for dim in ov.get("dimensions", []):
            assert dim["score"] is None
            assert dim["status"] == "雾中保护"
            assert dim["fogMasked"] is True

        qs = ov.get("quarterlySurvey") or {}
        assert qs.get("fogMasked") is True, f"quarterlySurvey missing fogMasked=True for role={role}: {qs}"
        assert qs.get("status") == "雾中保护", f"quarterlySurvey status not masked for role={role}: {qs}"
        assert qs.get("keyFinding") == "少于7人隐私雾中保护", f"quarterlySurvey keyFinding leaked for role={role}: {qs}"
        for score_key in ("ethosScore", "moraleScore", "confidenceScore", "aiAdoptionScore", "responseRate"):
            assert qs.get(score_key) is None, f"quarterlySurvey.{score_key} leaked for role={role}: {qs}"
        assert "SENSITIVE_DIRECT_SURVEY_FINDING" not in resp.text


def test_t5_02_tree_wall_scope_all_excludes_fog_manager_replies(api_client: OasisApiClient) -> None:
    """F2: tree_wall?scope=all excludes <7 fog-masked dept managerReplies while retaining >=7 dept replies."""
    secret_title = f"直属小队秘密回应_{uid('fog')}"
    secret_body = f"仅直属小队内部保密可见内容_{uid('fogb')}"
    pub_title = f"大团队公开回应_{uid('pub')}"
    pub_body = f"全员大团队公开改进排期_{uid('pubb')}"

    r_fog = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "role": "director",
            "deptId": "dept_direct",
            "targetType": "issue_group",
            "targetId": f"t_{uid('f')}",
            "title": secret_title,
            "body": secret_body,
            "confirmed": True,
        },
    )
    assert r_fog.status_code == 200

    r_pub = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "role": "manager",
            "deptId": "dept_agent",
            "targetType": "issue_group",
            "targetId": f"t_{uid('p')}",
            "title": pub_title,
            "body": pub_body,
            "confirmed": True,
        },
    )
    assert r_pub.status_code == 200

    wall_resp = api_client.tree_wall(dept_id="all", scope="all")
    assert wall_resp.status_code == 200
    wall = wall_resp.json()
    replies = wall.get("managerReplies") or []

    assert all(r.get("deptId") != "dept_direct" for r in replies), f"Leaked dept_direct reply in scope=all: {replies}"
    assert secret_title not in wall_resp.text and secret_body not in wall_resp.text
    assert any(r.get("replyTitle") == pub_title for r in replies), "Expected >=7 dept reply in scope=all"


def test_t5_03_csv_7col_no_orglead_and_header_aliases(page: PageSession, base_url: str, api_client: OasisApiClient) -> None:
    """F3: 7-col CSV without orgLead preserves orgLead in UI & server accepts client header aliases."""
    # Part A: Real Chrome CSV upload in admin.html?role=bp&nav=survey
    page.goto(f"{base_url}/admin.html?role=bp&nav=survey")
    page.wait_for("!!document.getElementById('surveyUploadInput')", timeout=10.0)

    csv_7col = (
        "deptId,deptName,ethosScore,moraleScore,confidenceScore,aiAdoptionScore,responseRate\n"
        "dept_agent,新加坡智能体组,77.7,78.8,79.9,80.1,81.2\n"
    )
    page.exec(
        f"""
        const inp = document.getElementById('surveyUploadInput');
        const dt = new DataTransfer();
        dt.items.add(new File([{csv_7col!r}], 'survey_7col.csv', {{ type: 'text/csv' }}));
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change', {{ bubbles: true }}));
        """
    )
    page.wait_for(
        """(() => {
            const rows = Array.from(document.querySelectorAll('.wt-table tbody tr'));
            const r = rows.find(tr => tr.innerText.includes('新加坡智能体组'));
            return r && r.innerText.includes('77.7') && r.innerText.includes('78.8');
        })()""",
        timeout=10.0,
    )
    cells = page.exec(
        """
        const rows = Array.from(document.querySelectorAll('.wt-table tbody tr'));
        const r = rows.find(tr => tr.innerText.includes('新加坡智能体组'));
        return r ? Array.from(r.querySelectorAll('td')).map(td => td.innerText.trim()) : [];
        """
    )
    assert len(cells) >= 8, f"Unexpected table row cells: {cells}"
    # cells: [团队名称, 人数, 关联组织负责人, 风气, 士气, 心气, AI采纳度, 权限隔离状态, 导出]
    assert cells[2] == "本部门负责人", f"orgLead overwritten by ethosScore! cells={cells}"
    assert cells[3] == "77.7" and cells[4] == "78.8" and cells[5] == "79.9" and cells[6] == "80.1", f"Scores mismatch: {cells}"
    assert "77.7 可见" not in cells[7]
    page.assert_no_runtime_errors()

    # Part B: Server direct CSV upload using client-supported aliases
    alias_csv = (
        "部门ID,部门名称,风气,士气,心气(信心),AI采纳度,回收率(%)\n"
        "dept_search,搜索架构组,61.5,62.5,63.5,64.5,65.5\n"
    )
    up = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={"quarter": "2026-Q4", "csvText": alias_csv},
    )
    assert up.status_code == 200 and up.json().get("ok") is True

    exp = api_client.get(
        "/api/oasis/admin/quarterly_survey_export",
        params={"role": "hrbp", "deptId": "dept_search", "format": "json"},
    )
    assert exp.status_code == 200
    row = exp.json()["rows"][0]
    assert row["ethosScore"] == pytest.approx(61.5, abs=0.05)
    assert row["moraleScore"] == pytest.approx(62.5, abs=0.05)
    assert row["confidenceScore"] == pytest.approx(63.5, abs=0.05)
    assert row["aiAdoptionScore"] == pytest.approx(64.5, abs=0.05)
    assert row["responseRate"] == pytest.approx(65.5, abs=0.05)


def test_t5_04_csv_formula_injection_and_bp_moderate_authz(api_client: OasisApiClient) -> None:
    """F4: CSV export neutralizes formula cells (=,+,-,@) & bp_moderate enforces HRBP role (403)."""
    for payload_str in ("=CMD|'/C calc'!A0", "+1+1", "-2+3", "@SUM(1,1)"):
        up = api_client.post(
            "/api/oasis/admin/quarterly_survey_upload",
            json_body={
                "quarter": "2026-Q4",
                "rows": [
                    {
                        "deptId": "dept_agent",
                        "ethosScore": 85.0,
                        "moraleScore": 84.0,
                        "confidenceScore": 86.0,
                        "aiAdoptionScore": 89.0,
                        "responseRate": 92.0,
                        "keyFinding": payload_str,
                    }
                ],
            },
        )
        assert up.status_code == 200
        exp = api_client.get(
            "/api/oasis/admin/quarterly_survey_export",
            params={"role": "hrbp", "deptId": "dept_agent", "format": "csv"},
        )
        assert exp.status_code == 200
        rows = list(csv.DictReader(io.StringIO(exp.text.lstrip("\ufeff"))))
        assert len(rows) == 1
        assert rows[0]["核心洞察"].startswith("'" + payload_str[0]), (
            f"Formula injection cell not neutralized for {payload_str!r}: {rows[0]['核心洞察']!r}"
        )
        # Numeric score must stay clean (not prefixed with ')
        assert rows[0]["风气得分"] == "85.0"

    # bp_moderate authorization check
    tp = api_client.tree_post(uid("mod_p"), "dept_agent", "测试审核权限校验建议内容").json()
    post_id = tp["post"]["postId"]

    for bad_role in ("manager", "director", "guest", "hrbp_fake", ""):
        r_deny = api_client.post(
            "/api/oasis/admin/bp_moderate",
            json_body={"postId": post_id, "decision": "hide", "role": bad_role},
        )
        assert r_deny.status_code == 403, f"Expected 403 for role={bad_role!r}, got {r_deny.status_code}"
        assert r_deny.json().get("error") == "hrbp_role_required"

    r_ok = api_client.post(
        "/api/oasis/admin/bp_moderate",
        json_body={"postId": post_id, "decision": "hide", "role": "hrbp"},
    )
    assert r_ok.status_code == 200 and r_ok.json().get("decision") == "hide"


def test_t5_05_walk_tick_pet_null_clears_and_outfit_id_updates(api_client: OasisApiClient) -> None:
    """F5: walk_tick(petState=null) clears petName/petEmoji; heartbeat/walk_tick outfitId updates without outfit dict."""
    pid = uid("p_t5_5")
    r_hb = api_client.heartbeat(
        pid,
        dept_id="dept_agent",
        map_id="studio",
        petState={"active": True, "name": "小橘猫", "emoji": "🐱"},
        outfit={"outfitId": "outfit_001", "hat": "cap"},
    )
    assert r_hb.status_code == 200

    snap1 = api_client.snapshot(peer_id=uid("obs"), map_id="studio").json()
    p1 = next(p for p in snap1["peers"] if p["peerId"] == pid)
    assert p1["petName"] == "小橘猫" and p1["petEmoji"] == "🐱"
    assert p1["outfitId"] == "outfit_001"

    # walk_tick with explicit petState=None clears petName and petEmoji
    r_wt_pet = api_client.walk_tick(pid, map_id="studio", x=0.51, y=0.52, petState=None)
    assert r_wt_pet.status_code == 200
    snap2 = api_client.snapshot(peer_id=uid("obs"), map_id="studio").json()
    p2 = next(p for p in snap2["peers"] if p["peerId"] == pid)
    assert p2["petState"] is None
    assert p2["petName"] == "", f"Stale petName remained after petState=None: {p2}"
    assert p2["petEmoji"] == "", f"Stale petEmoji remained after petState=None: {p2}"

    # heartbeat with outfitId only (omitting outfit) updates outfitId and outfit["outfitId"]
    r_hb_oid = api_client.post(
        "/api/oasis/heartbeat",
        json_body={"peerId": pid, "mapId": "studio", "outfitId": "outfit_009"},
    )
    assert r_hb_oid.status_code == 200
    snap3 = api_client.snapshot(peer_id=uid("obs"), map_id="studio").json()
    p3 = next(p for p in snap3["peers"] if p["peerId"] == pid)
    assert p3["outfitId"] == "outfit_009", f"outfitId dropped in heartbeat: {p3}"
    assert (p3.get("outfit") or {}).get("outfitId") == "outfit_009"
    assert (p3.get("outfit") or {}).get("hat") == "cap"

    # walk_tick with outfitId only (omitting outfit) updates outfitId and outfit["outfitId"]
    r_wt_oid = api_client.walk_tick(pid, map_id="studio", x=0.53, y=0.54, outfitId="outfit_012")
    assert r_wt_oid.status_code == 200
    snap4 = api_client.snapshot(peer_id=uid("obs"), map_id="studio").json()
    p4 = next(p for p in snap4["peers"] if p["peerId"] == pid)
    assert p4["outfitId"] == "outfit_012", f"outfitId dropped in walk_tick: {p4}"
    assert (p4.get("outfit") or {}).get("outfitId") == "outfit_012"


def test_t5_06_pet_name_extract_bare_jiao_pattern(page: PageSession, base_url: str) -> None:
    """F6: Both DioramaAI & PetGardenAI extract clean name for bare 叫「...」 without leaving prefix."""
    _boot_game(page, base_url)
    res = page.exec(
        """
        return {
            ai_jiao: window.DioramaAI.synthesizeCompositionalPixelPet('召唤一只叫「星光糯米团」的小狐狸').name,
            ai_mingjiao: window.DioramaAI.synthesizeCompositionalPixelPet('召唤一只名叫「星光糯米团」的小狐狸').name,
            ai_ultraman: window.DioramaAI.synthesizeCompositionalPixelPet('我要一个奥特曼').name,
            ai_dora: window.DioramaAI.synthesizeCompositionalPixelPet('来一只会飞的蓝胖子').name,
            pg_jiao: window.OasisModules.PetGardenAI.extractCleanPetNameFromPrompt('我要一个叫「星光小狐」的小狐狸'),
            pg_jiao2: window.OasisModules.PetGardenAI.extractCleanPetNameFromPrompt('召唤一只叫「星光糯米团」的小狐狸'),
            pg_ultraman: window.OasisModules.PetGardenAI.extractCleanPetNameFromPrompt('我要一个奥特曼'),
            pg_dora: window.OasisModules.PetGardenAI.extractCleanPetNameFromPrompt('来一只会飞的蓝胖子'),
        };
        """
    )
    assert res["ai_jiao"] == "星光糯米团"
    assert res["ai_mingjiao"] == "星光糯米团"
    assert res["ai_ultraman"] == "奥特曼"
    assert res["ai_dora"] == "蓝胖子"
    assert res["pg_jiao"] == "星光小狐"
    assert res["pg_jiao2"] == "星光糯米团"
    assert res["pg_ultraman"] == "奥特曼"
    assert res["pg_dora"] == "蓝胖子"

    # Also test end-to-end Pet Forge UI flow
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个叫「星光小狐」的小狐狸")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("window.DioramaState.getCustomAiPet?.()?.name === '星光小狐'", timeout=8.0)
    page.assert_no_runtime_errors()


@pytest.mark.parametrize("viewport", [(1280, 800), (1440, 900)])
def test_t5_07_r6_world_tree_dock_clearance_and_pet_dashboard_esc(
    page: PageSession, base_url: str, viewport: Tuple[int, int]
) -> None:
    """F7: World Tree clears bottom dock at 1280x800 & 1440x900; Pet Dashboard closes on Esc/dialogue switch; no ★Agen."""
    w, h = viewport
    _boot_game(page, base_url, width=w, height=h, dpr=1.0)

    # 7a: World Tree clearance above bottom dock & publish button inside viewport
    page.exec("window.OasisDialogue.openWorldTreeDialogue({ id: 'world_tree', kind: 'world_tree' });")
    page.wait_for("document.getElementById('oasis-rpg-root')?.classList.contains('open') && !!document.getElementById('tw-btn-submit-post')", timeout=8.0)
    page.assert_modal_no_overflow("#oasis-rpg-box", f"WorldTree_{w}x{h}")

    geom = page.exec(
        """
        const box = document.getElementById('oasis-rpg-box').getBoundingClientRect();
        const dock = (document.getElementById('hud-quick-teleport') || document.getElementById('quick-map-dock')).getBoundingClientRect();
        const postBtn = document.getElementById('tw-btn-submit-post').getBoundingClientRect();
        return {
            boxBottom: box.bottom,
            dockTop: dock.top,
            postTop: postBtn.top,
            postBottom: postBtn.bottom,
            innerHeight: window.innerHeight
        };
        """
    )
    assert geom["boxBottom"] <= geom["dockTop"] + 1.0, f"World Tree overlaps bottom dock at {w}x{h}: {geom}"
    assert geom["postTop"] >= 0 and geom["postBottom"] <= geom["boxBottom"], (
        f"World Tree submit button clipped outside #oasis-rpg-box at {w}x{h}: {geom}"
    )
    assert geom["postBottom"] <= geom["innerHeight"], (
        f"World Tree submit button outside viewport at {w}x{h}: {geom}"
    )

    page.press_key("Escape")
    page.wait_for("!document.getElementById('oasis-rpg-root')?.classList.contains('open')", timeout=4.0)

    # 7b: Pet Dashboard closes cleanly on Escape & when OasisDialogue opens another modal
    if w == 1440:
        # Forge a pet first so Pet Dashboard opens with a real pet
        page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
        page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
        page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个星光小狐")
        page.click('[data-econ-action="forge-ai-pet"]')
        page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)

        # 7c: Verify Pet Forge dispatch chips have no mid-word "★Agen" / "⭐Agen" truncation
        chips_text = page.exec(
            """
            return Array.from(document.querySelectorAll('[data-econ-action="pet-dispatch-steal"][data-dept-id]'))
                .map(el => el.innerText.trim());
            """
        )
        joined = " | ".join(chips_text)
        assert "Agen🐾" not in joined and "Agen✓" not in joined and "★Agen" not in joined, (
            f"Broken dept chip truncation found: {chips_text}"
        )
        assert any("Agent评测" in t for t in chips_text), f"Expected clean 'Agent评测' chip in {chips_text}"
        page.press_key("Escape")
        page.wait_for("!document.getElementById('oasis-rpg-root')?.classList.contains('open')", timeout=4.0)

        # Open Pet Dashboard and test Escape dismissal
        opened = page.exec("return window.OasisModules.PetGardenAI.openPetDashboard();")
        assert opened is True
        page.wait_for("!!document.getElementById('oasis-pet-dashboard-modal')", timeout=4.0)
        page.press_key("Escape")
        page.wait_for("!document.getElementById('oasis-pet-dashboard-modal')", timeout=4.0)

        # Re-open Pet Dashboard and verify OasisDialogue.open auto-closes it
        page.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
        page.wait_for("!!document.getElementById('oasis-pet-dashboard-modal')", timeout=4.0)
        page.exec("window.OasisDialogue.openWorldTreeDialogue({ id: 'world_tree', kind: 'world_tree' });")
        page.wait_for("document.getElementById('oasis-rpg-root')?.classList.contains('open')", timeout=6.0)
        assert not page.exists("#oasis-pet-dashboard-modal"), "Pet Dashboard remained stuck over OasisDialogue!"

    page.assert_no_runtime_errors()


def test_t5_08_bare_pytest_backend_sync_collection() -> None:
    """F8: Bare pytest tests/test_backend_sync.py --collect-only succeeds without PYTHONPATH."""
    env = os.environ.copy()
    env.pop("PYTHONPATH", None)
    proc = subprocess.run(
        [sys.executable, "-m", "pytest", "tests/test_backend_sync.py", "--collect-only", "-q"],
        cwd=str(ROOT_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=20,
    )
    assert proc.returncode == 0, (
        f"Bare pytest collection failed (rc={proc.returncode}):\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}"
    )
    assert "18 tests collected" in proc.stdout or "test_sse_realtime_push_all_10_event_types_and_latency" in proc.stdout


def test_t5_09_fog_dept_tree_wall_direct_access_blocks_outsiders(api_client: OasisApiClient) -> None:
    """G1: Direct GET /api/oasis/tree_wall?deptId=dept_direct masks <7 posts & managerReplies from outsiders."""
    member_pid = uid("dir_mem")
    other_dept_pid = uid("other_dept")
    outsider_pid = uid("outsider")

    assert api_client.heartbeat(member_pid, dept_id="dept_direct").status_code == 200
    assert api_client.heartbeat(other_dept_pid, dept_id="dept_agent").status_code == 200

    alpha_tag = "".join(chr(ord("a") + (ord(c) % 16)) for c in uid("fog"))
    secret_post = f"DIRECT_SECRET_POST_{alpha_tag} 算力紧张"
    secret_reply_title = f"DIRECT_SECRET_REPLY_TITLE_{alpha_tag}"
    secret_reply_body = f"DIRECT_SECRET_REPLY_BODY_{alpha_tag}"

    p_res = api_client.tree_post(member_pid, "dept_direct", secret_post)
    assert p_res.status_code == 200

    r_res = api_client.post(
        "/api/oasis/admin/publish_reply",
        json_body={
            "role": "director",
            "deptId": "dept_direct",
            "targetType": "issue_group",
            "targetId": f"t_{uid('dir')}",
            "title": secret_reply_title,
            "body": secret_reply_body,
            "confirmed": True,
        },
    )
    assert r_res.status_code == 200

    # Outsider (unknown), other-dept peer, and anonymous caller MUST NOT see dept_direct posts or replies
    for caller_pid in (outsider_pid, other_dept_pid, ""):
        resp = api_client.tree_wall(dept_id="dept_direct", scope="dept", viewer_peer_id=caller_pid)
        assert resp.status_code == 200
        data = resp.json()
        assert data["deptInfo"]["fogMasked"] is True
        assert data["managerReplies"] == [], f"Leaked managerReplies to caller={caller_pid!r}: {data['managerReplies']}"
        assert all(p.get("isMine") is True for p in data["posts"]), (
            f"Leaked other member fog posts to caller={caller_pid!r}: {data['posts']}"
        )
        assert secret_post not in resp.text
        assert secret_reply_title not in resp.text
        assert secret_reply_body not in resp.text

    # Legitimate same-dept member CAN still read their own <7 team's wall
    mem_resp = api_client.tree_wall(dept_id="dept_direct", scope="dept", viewer_peer_id=member_pid)
    assert mem_resp.status_code == 200
    assert secret_post in mem_resp.text
    assert secret_reply_title in mem_resp.text
    assert secret_reply_body in mem_resp.text


def test_t5_10_survey_zero_score_round_trip(api_client: OasisApiClient) -> None:
    """G2: Explicit 0.0 quarterly survey scores persist accurately in export (JSON & CSV) and admin/overview."""
    zero_csv = (
        "部门ID,部门名称,风气,士气,心气(信心),AI采纳度,回收率(%)\n"
        "dept_search,搜索架构组,0.0,0.0,0.0,0.0,0.0\n"
    )
    up = api_client.post(
        "/api/oasis/admin/quarterly_survey_upload",
        json_body={"quarter": "2026-Q4", "csvText": zero_csv},
    )
    assert up.status_code == 200 and up.json().get("ok") is True

    try:
        exp_json = api_client.get(
            "/api/oasis/admin/quarterly_survey_export",
            params={"role": "hrbp", "deptId": "dept_search", "format": "json"},
        )
        assert exp_json.status_code == 200
        row = exp_json.json()["rows"][0]
        for key in ("ethosScore", "moraleScore", "confidenceScore", "aiAdoptionScore", "responseRate"):
            assert row[key] == 0.0, f"Expected 0.0 for {key} in JSON export, got {row[key]!r}"

        exp_csv = api_client.get(
            "/api/oasis/admin/quarterly_survey_export",
            params={"role": "hrbp", "deptId": "dept_search", "format": "csv"},
        )
        assert exp_csv.status_code == 200
        csv_rows = list(csv.DictReader(io.StringIO(exp_csv.text.lstrip("\ufeff"))))
        assert len(csv_rows) == 1
        for col in ("风气得分", "士气得分", "信心得分", "AI First采纳度", "参与率"):
            assert csv_rows[0][col] == "0.0", f"Expected '0.0' for {col} in CSV export, got {csv_rows[0][col]!r}"

        ov = api_client.admin_overview(role="director", dept_id="dept_search")
        assert ov.status_code == 200
        qs = ov.json()["quarterlySurvey"]
        for key in ("ethosScore", "moraleScore", "confidenceScore", "aiAdoptionScore", "responseRate"):
            assert qs[key] == 0.0, f"Expected 0.0 for {key} in admin/overview, got {qs[key]!r}"
    finally:
        api_client.post(
            "/api/oasis/admin/quarterly_survey_upload",
            json_body={"quarter": "2026-Q4", "useDemoSample": True},
        )


def test_t5_11_csv_empty_cell_falls_back_while_explicit_zero_preserves(
    page: PageSession, base_url: str, api_client: OasisApiClient
) -> None:
    """G3: Empty CSV score cell ('') falls back to default (88) instead of 0, while explicit '0.0' stays 0."""
    try:
        page.goto(f"{base_url}/admin.html?role=bp&nav=survey")
        page.wait_for("!!document.getElementById('surveyUploadInput')", timeout=10.0)

        csv_mixed = (
            "deptId,deptName,ethosScore,moraleScore,confidenceScore,aiAdoptionScore,responseRate\n"
            "dept_agent,新加坡智能体组,,0.0,79.9,80.1,81.2\n"
        )
        page.exec(
            f"""
            const inp = document.getElementById('surveyUploadInput');
            const dt = new DataTransfer();
            dt.items.add(new File([{csv_mixed!r}], 'survey_empty_and_zero.csv', {{ type: 'text/csv' }}));
            inp.files = dt.files;
            inp.dispatchEvent(new Event('change', {{ bubbles: true }}));
            """
        )
        page.wait_for(
            """(() => {
                const rows = Array.from(document.querySelectorAll('.wt-table tbody tr'));
                const r = rows.find(tr => tr.innerText.includes('新加坡智能体组'));
                return r && r.innerText.includes('79.9') && r.innerText.includes('80.1');
            })()""",
            timeout=10.0,
        )
        cells = page.exec(
            """
            const rows = Array.from(document.querySelectorAll('.wt-table tbody tr'));
            const r = rows.find(tr => tr.innerText.includes('新加坡智能体组'));
            return r ? Array.from(r.querySelectorAll('td')).map(td => td.innerText.trim()) : [];
            """
        )
        assert len(cells) >= 8, f"Unexpected table row cells: {cells}"
        # cells: [团队名称, 人数, 关联组织负责人, 风气(empty->88), 士气(0.0->0), 心气(79.9), AI采纳度(80.1), ...]
        assert cells[3] == "88", f"Empty CSV cell should fall back to '88', got {cells[3]!r} in {cells}"
        assert cells[4] == "0", f"Explicit '0.0' cell should remain '0', got {cells[4]!r} in {cells}"
        assert cells[5] == "79.9" and cells[6] == "80.1", f"Remaining scores mismatch: {cells}"
        page.assert_no_runtime_errors()
    finally:
        api_client.post(
            "/api/oasis/admin/quarterly_survey_upload",
            json_body={"quarter": "2026-Q4", "useDemoSample": True},
        )


class _SseStream:
    """Minimal raw-socket SSE reader for Tier 5 live & lastEventId replay assertions."""

    def __init__(self, base_url: str, path: str, headers: Optional[Dict[str, str]] = None, timeout: float = 5.0):
        parsed_url = urlparse(base_url)
        host = parsed_url.hostname or "127.0.0.1"
        port = parsed_url.port or 80
        self.sock = socket.create_connection((host, port), timeout=timeout)
        self.sock.settimeout(timeout)
        hdrs = [
            f"GET {path} HTTP/1.1",
            f"Host: {host}:{port}",
            "Accept: text/event-stream",
            "Connection: keep-alive",
        ]
        if headers:
            for k, v in headers.items():
                hdrs.append(f"{k}: {v}")
        self.sock.sendall(("\r\n".join(hdrs) + "\r\n\r\n").encode("utf-8"))
        self._buf = b""
        self.status_line = self._read_headers()
        self.events: "queue.Queue[Dict[str, object]]" = queue.Queue()
        self._stop = False
        self._thread = threading.Thread(target=self._loop, daemon=True)
        self._thread.start()

    def _read_headers(self) -> str:
        while b"\r\n\r\n" not in self._buf:
            chunk = self.sock.recv(4096)
            if not chunk:
                raise RuntimeError("EOF reading SSE headers")
            self._buf += chunk
        head, rest = self._buf.split(b"\r\n\r\n", 1)
        self._buf = rest
        return head.decode("utf-8", errors="replace").split("\r\n")[0]

    def _loop(self) -> None:
        while not self._stop:
            try:
                while b"\n\n" in self._buf:
                    block, rest = self._buf.split(b"\n\n", 1)
                    self._buf = rest
                    self._parse_block(block.decode("utf-8", errors="replace"))
                chunk = self.sock.recv(4096)
                if not chunk:
                    break
                self._buf += chunk
            except socket.timeout:
                continue
            except OSError:
                break

    def _parse_block(self, text: str) -> None:
        if not text.strip():
            return
        lines = text.splitlines()
        if all(line.startswith(":") for line in lines):
            self.events.put({"comment": "\n".join(lines)})
            return
        ev_id = None
        ev_name = None
        data_lines: List[str] = []
        for line in lines:
            if line.startswith("id:"):
                ev_id = line[3:].strip()
            elif line.startswith("event:"):
                ev_name = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        raw_data = "\n".join(data_lines)
        parsed = json.loads(raw_data) if raw_data else {}
        self.events.put({"id": ev_id, "event": ev_name, "data": parsed, "raw": raw_data})

    def wait_connected_seq(self, timeout: float = 3.0) -> int:
        deadline = time.perf_counter() + timeout
        while True:
            rem = deadline - time.perf_counter()
            if rem <= 0:
                raise TimeoutError("Timed out waiting for SSE connected comment")
            item = self.events.get(timeout=rem)
            comment = str(item.get("comment") or "")
            if comment.startswith(": connected seq="):
                return int(comment.split("=", 1)[1].strip())

    def collect_until_sentinel(self, sentinel_text: str, timeout: float = 4.0) -> List[Dict[str, object]]:
        collected: List[Dict[str, object]] = []
        deadline = time.perf_counter() + timeout
        while True:
            rem = deadline - time.perf_counter()
            if rem <= 0:
                raise TimeoutError(
                    f"Timed out waiting for sentinel {sentinel_text!r}; got {len(collected)} events: {collected}"
                )
            item = self.events.get(timeout=rem)
            if "comment" in item:
                continue
            collected.append(item)
            if sentinel_text in str(item.get("raw") or ""):
                return collected

    def close(self) -> None:
        self._stop = True
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        try:
            self.sock.close()
        except OSError:
            pass
        self._thread.join(timeout=1.0)


def test_t5_12_sse_fog_dept_isolation(base_url: str, api_client: OasisApiClient) -> None:
    """G5: <7 fog dept (dept_direct) tree_post/tree_comment/tree_reply never leak via live SSE or lastEventId replay."""
    member_pid = uid("p_direct_mem")
    outsider_pid = uid("p_outsider")
    all_dept_pid = uid("p_all_dept")

    # Register peers first so baseline seq >= 1 (ensuring lastEventId > 0 for replay)
    assert api_client.heartbeat(member_pid, dept_id="dept_direct").status_code == 200
    assert api_client.heartbeat(outsider_pid, dept_id="dept_agent").status_code == 200

    alpha_tag = "".join(chr(ord("a") + (ord(c) % 16)) for c in uid("g5"))
    secret_post = f"FOG_SSE_SECRET_POST_{alpha_tag} 算力调度"
    secret_comment = f"FOG_SSE_SECRET_COMMENT_{alpha_tag} 跟进中"
    secret_reply_title = f"FOG_SSE_SECRET_REPLY_TITLE_{alpha_tag}"
    secret_reply_body = f"FOG_SSE_SECRET_REPLY_BODY_{alpha_tag}"
    sentinel_post = f"PUBLIC_AGENT_SENTINEL_{alpha_tag} 联调同步"

    sse_outsider = _SseStream(
        base_url, f"/api/oasis/events?peerId={outsider_pid}&zone=all&deptId=dept_agent"
    )
    sse_all_dept = _SseStream(
        base_url, f"/api/oasis/events?peerId={all_dept_pid}&zone=all&deptId=all"
    )
    sse_empty_dept = _SseStream(
        base_url, f"/api/oasis/events?peerId={outsider_pid}_nod&zone=all"
    )
    sse_anon = _SseStream(
        base_url, "/api/oasis/events?peerId=&zone=all&deptId=dept_direct"
    )
    sse_member = _SseStream(
        base_url, f"/api/oasis/events?peerId={member_pid}&zone=all&deptId=dept_direct"
    )

    try:
        for stream in (sse_outsider, sse_all_dept, sse_empty_dept, sse_anon, sse_member):
            assert "200 OK" in stream.status_line
        seq_before = sse_member.wait_connected_seq()
        for stream in (sse_outsider, sse_all_dept, sse_empty_dept, sse_anon):
            stream.wait_connected_seq()
        assert seq_before >= 1

        # Emit fog-masked dept_direct tree_post, tree_comment, tree_reply
        p_res = api_client.tree_post(member_pid, "dept_direct", secret_post)
        assert p_res.status_code == 200
        fog_post_id = p_res.json()["post"]["postId"]

        c_res = api_client.post(
            "/api/oasis/tree_comment",
            json_body={"postId": fog_post_id, "peerId": member_pid, "text": secret_comment},
        )
        assert c_res.status_code == 200

        r_res = api_client.post(
            "/api/oasis/admin/publish_reply",
            json_body={
                "role": "director",
                "deptId": "dept_direct",
                "targetType": "issue_group",
                "targetId": fog_post_id,
                "title": secret_reply_title,
                "body": secret_reply_body,
                "confirmed": True,
            },
        )
        assert r_res.status_code == 200

        # Public dept_agent sentinel post acts as an exact FIFO barrier on every SSE stream
        s_res = api_client.tree_post(outsider_pid, "dept_agent", sentinel_post)
        assert s_res.status_code == 200

        # 1. Live SSE assertions
        mem_events = sse_member.collect_until_sentinel(sentinel_post)
        mem_raw = "\n".join(str(e.get("raw") or "") for e in mem_events)
        assert secret_post in mem_raw, f"Member missed dept_direct tree_post: {mem_events}"
        assert secret_comment in mem_raw, f"Member missed dept_direct tree_comment: {mem_events}"
        assert secret_reply_title in mem_raw and secret_reply_body in mem_raw, (
            f"Member missed dept_direct tree_reply: {mem_events}"
        )

        for label, stream in (
            ("outsider(dept_agent)", sse_outsider),
            ("all(deptId=all)", sse_all_dept),
            ("empty(deptId='')", sse_empty_dept),
            ("anon(peerId='')", sse_anon),
        ):
            evs = stream.collect_until_sentinel(sentinel_post)
            tree_evs = [e for e in evs if e.get("event") in ("tree_post", "tree_comment", "tree_reply")]
            leaked_direct = [
                e for e in tree_evs
                if ((e.get("data") or {}).get("payload") or {}).get("deptId") == "dept_direct"
            ]
            assert leaked_direct == [], f"Live SSE leaked dept_direct frames to {label}: {leaked_direct}"
            joined_raw = "\n".join(str(e.get("raw") or "") for e in evs)
            for secret in (secret_post, secret_comment, secret_reply_title, secret_reply_body):
                assert secret not in joined_raw, f"Live SSE leaked secret {secret!r} to {label}"
    finally:
        for stream in (sse_outsider, sse_all_dept, sse_empty_dept, sse_anon, sse_member):
            stream.close()

    # 2. lastEventId replay assertions (query param + Last-Event-ID header)
    rep_outsider = _SseStream(
        base_url,
        f"/api/oasis/events?peerId={outsider_pid}&zone=all&deptId=dept_agent&lastEventId={seq_before}",
    )
    rep_all_dept = _SseStream(
        base_url,
        f"/api/oasis/events?peerId={all_dept_pid}&zone=all&deptId=all",
        headers={"Last-Event-ID": str(seq_before)},
    )
    rep_anon = _SseStream(
        base_url,
        f"/api/oasis/events?peerId=&zone=all&deptId=dept_direct&lastEventId={seq_before}",
    )
    rep_member = _SseStream(
        base_url,
        f"/api/oasis/events?peerId={member_pid}&zone=all&deptId=dept_direct&lastEventId={seq_before}",
    )
    try:
        for stream in (rep_outsider, rep_all_dept, rep_anon, rep_member):
            stream.wait_connected_seq()

        mem_rep = rep_member.collect_until_sentinel(sentinel_post)
        mem_rep_raw = "\n".join(str(e.get("raw") or "") for e in mem_rep)
        assert secret_post in mem_rep_raw, f"Member replay missed dept_direct tree_post: {mem_rep}"
        assert secret_comment in mem_rep_raw, f"Member replay missed dept_direct tree_comment: {mem_rep}"
        assert secret_reply_title in mem_rep_raw and secret_reply_body in mem_rep_raw, (
            f"Member replay missed dept_direct tree_reply: {mem_rep}"
        )

        for label, stream in (
            ("replay_outsider", rep_outsider),
            ("replay_all_dept", rep_all_dept),
            ("replay_anon", rep_anon),
        ):
            evs = stream.collect_until_sentinel(sentinel_post)
            tree_evs = [e for e in evs if e.get("event") in ("tree_post", "tree_comment", "tree_reply")]
            leaked_direct = [
                e for e in tree_evs
                if ((e.get("data") or {}).get("payload") or {}).get("deptId") == "dept_direct"
            ]
            assert leaked_direct == [], f"Replay SSE leaked dept_direct frames to {label}: {leaked_direct}"
            joined_raw = "\n".join(str(e.get("raw") or "") for e in evs)
            for secret in (secret_post, secret_comment, secret_reply_title, secret_reply_body):
                assert secret not in joined_raw, f"Replay SSE leaked secret {secret!r} to {label}"
    finally:
        for stream in (rep_outsider, rep_all_dept, rep_anon, rep_member):
            stream.close()


def test_t5_13_static_host_surge_guard(make_page, base_url: str) -> None:
    """R7: Surge static host guards local_env.js & suppresses /api/oasis/* polling/SSE when apiBase is unset, while localhost keeps live SSE/sync."""
    index_html = (ROOT_DIR / "index.html").read_text(encoding="utf-8")
    fallback_html = (ROOT_DIR / "200.html").read_text(encoding="utf-8")
    assert index_html == fallback_html, "index.html and 200.html must remain byte-identical"
    assert not re.search(r'<script[^>]+src=["\']local_env\.js', index_html, re.IGNORECASE), (
        "index.html must not contain an unguarded <script src='local_env.js'> tag"
    )

    mime_overrides = {
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".webp": "image/webp",
        ".png": "image/png",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def _run_surge_intercept(target_url: str) -> Tuple[object, List[str], List[str]]:
        pg = make_page(width=1280, height=800, dpr=1.0)
        requested_local_env: List[str] = []
        requested_api_oasis: List[str] = []
        spa_bytes = fallback_html.encode("utf-8")

        def _on_cdp_event(method: str, params: dict) -> None:
            if method != "Fetch.requestPaused":
                return
            req_id = params["requestId"]
            req = params.get("request") or {}
            url_str = str(req.get("url") or "")
            req_method = str(req.get("method") or "GET").upper()
            parsed = urlparse(url_str)
            rel_path = (parsed.path or "/").lstrip("/")
            if not rel_path:
                rel_path = "index.html"

            if rel_path == "local_env.js":
                requested_local_env.append(url_str)
                pg.send_noreply(
                    "Fetch.fulfillRequest",
                    {
                        "requestId": req_id,
                        "responseCode": 200,
                        "responseHeaders": [{"name": "Content-Type", "value": "text/html; charset=UTF-8"}],
                        "body": base64.b64encode(spa_bytes).decode("ascii"),
                    },
                )
                return

            if rel_path.startswith("api/oasis/"):
                requested_api_oasis.append(f"{req_method} {url_str}")
                if req_method == "GET":
                    pg.send_noreply(
                        "Fetch.fulfillRequest",
                        {
                            "requestId": req_id,
                            "responseCode": 200,
                            "responseHeaders": [{"name": "Content-Type", "value": "text/html; charset=UTF-8"}],
                            "body": base64.b64encode(spa_bytes).decode("ascii"),
                        },
                    )
                else:
                    pg.send_noreply(
                        "Fetch.fulfillRequest",
                        {
                            "requestId": req_id,
                            "responseCode": 404,
                            "responseHeaders": [{"name": "Content-Type", "value": "text/plain"}],
                            "body": base64.b64encode(b"Not Found").decode("ascii"),
                        },
                    )
                return

            disk_path = (ROOT_DIR / rel_path).resolve()
            if disk_path.is_file() and str(disk_path).startswith(str(ROOT_DIR.resolve())):
                ext = disk_path.suffix.lower()
                ctype = mime_overrides.get(ext) or mimetypes.guess_type(str(disk_path))[0] or "application/octet-stream"
                body_b64 = base64.b64encode(disk_path.read_bytes()).decode("ascii")
                pg.send_noreply(
                    "Fetch.fulfillRequest",
                    {
                        "requestId": req_id,
                        "responseCode": 200,
                        "responseHeaders": [{"name": "Content-Type", "value": ctype}],
                        "body": body_b64,
                    },
                )
            else:
                pg.send_noreply(
                    "Fetch.fulfillRequest",
                    {
                        "requestId": req_id,
                        "responseCode": 200,
                        "responseHeaders": [{"name": "Content-Type", "value": "text/html; charset=UTF-8"}],
                        "body": base64.b64encode(spa_bytes).decode("ascii"),
                    },
                )

        pg.set_event_hook(_on_cdp_event)
        pg.call(
            "Fetch.enable",
            {"patterns": [{"urlPattern": "https://pixel-oasis-worldtree.surge.sh/*"}]},
        )
        pg.goto(target_url)
        pg.wait_for(
            "!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules && !!window.OasisModules.LiveCoop",
            timeout=12.0,
        )
        return pg, requested_local_env, requested_api_oasis

    # 1. Surge without apiBase: zero local_env.js fetch, zero /api/oasis/* requests, zero runtime/console/net errors
    pg_surge, req_env, req_api = _run_surge_intercept("https://pixel-oasis-worldtree.surge.sh/index.html?skipOnboard=1")
    time.sleep(0.6)
    pg_surge.exec("window.OasisDialogue?.openWorldTreeDialogue?.({ id: 'world_tree', kind: 'world_tree' });")
    pg_surge.wait_for("document.getElementById('oasis-rpg-root')?.classList.contains('open')", timeout=6.0)
    pg_surge.exec("await window.DioramaHRBP?.fetchBpEchoBoxLive?.({ force: true });")
    time.sleep(0.3)

    diag_surge = pg_surge.exec("return window.OasisModules.LiveCoop.getDiagnostics();")
    assert req_env == [], f"Static surge.sh host must not request local_env.js, saw: {req_env}"
    assert req_api == [], f"Static surge.sh host without apiBase must not request /api/oasis/*, saw: {req_api}"
    assert diag_surge["staticOfflineMode"] is True
    assert diag_surge["backendConnected"] is False
    assert diag_surge["sseConnected"] is False
    pg_surge.assert_no_runtime_errors()
    pg_surge.set_event_hook(None)
    pg_surge.call("Fetch.disable")

    # 2. Surge WITH explicit ?api=... enables backend API routing cleanly
    pg_surge_api, req_env2, _ = _run_surge_intercept(
        "https://pixel-oasis-worldtree.surge.sh/index.html?skipOnboard=1&api=https://api-gateway.example.com"
    )
    assert req_env2 == [], f"Static surge.sh host must still skip local_env.js even with ?api=, saw: {req_env2}"
    api_cfg = pg_surge_api.exec(
        """
        const lc = window.OasisModules.LiveCoop;
        return {
            canUse: lc.canUseBackendApi(),
            offline: lc.isStaticOfflineMode(),
            base: lc.resolveConfiguredApiBase(),
            eventsUrl: lc.buildApiUrl('/api/oasis/events'),
        };
        """
    )
    assert api_cfg["canUse"] is True
    assert api_cfg["offline"] is False
    assert api_cfg["base"] == "https://api-gateway.example.com"
    assert api_cfg["eventsUrl"] == "https://api-gateway.example.com/api/oasis/events"
    pg_surge_api.set_event_hook(None)
    pg_surge_api.call("Fetch.disable")

    # 3. Localhost (127.0.0.1) keeps live SSE + HTTP sync active and loads local_env.js cleanly
    pg_local = make_page(width=1280, height=800, dpr=1.0)
    pg_local.goto(f"{base_url}/index.html?skipOnboard=1")
    pg_local.wait_for(
        "!!window.OasisModules?.LiveCoop && window.OasisModules.LiveCoop.isBackendConnected() && window.OasisModules.LiveCoop.isSseConnected()",
        timeout=12.0,
    )
    diag_local = pg_local.exec("return window.OasisModules.LiveCoop.getDiagnostics();")
    assert diag_local["staticOfflineMode"] is False
    assert diag_local["backendConnected"] is True
    assert diag_local["sseConnected"] is True
    pg_local.assert_no_runtime_errors()


def test_t5_14_stale_http_snapshot_cannot_revert_peer_rename(make_page, base_url: str) -> None:
    """Regression guard: Delayed t_old /api/oasis/heartbeat response cannot overwrite newer t_new SSE peer rename."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)

    id1 = p1.eval("window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("window.OasisModules.LiveCoop.getPeerId()")
    p1.wait_for(
        f"window.OasisModules.LiveCoop.isSseConnected() && (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id2!r})",
        timeout=8.0,
    )
    p2.wait_for(
        f"window.OasisModules.LiveCoop.isSseConnected() && (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})",
        timeout=8.0,
    )

    orig_name2 = p1.eval(
        f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(p => p.peerId === {id2!r})?.anonName || ''"
    )
    assert orig_name2, "Peer 2 initial anonName missing before stale-snapshot probe"

    held_req_ids: List[str] = []

    def _on_cdp_event(method: str, params: dict) -> None:
        if method != "Fetch.requestPaused":
            return
        req_id = params.get("requestId", "")
        if not req_id:
            return
        if not held_req_ids:
            held_req_ids.append(req_id)
        elif params.get("responseStatusCode") is not None:
            p1.send_noreply("Fetch.continueResponse", {"requestId": req_id})
        else:
            p1.send_noreply("Fetch.continueRequest", {"requestId": req_id})

    p1.set_event_hook(_on_cdp_event)
    p1.call(
        "Fetch.enable",
        {"patterns": [{"urlPattern": f"{base_url}/api/oasis/heartbeat*", "requestStage": "Response"}]},
    )

    try:
        p1.exec(
            """
            window.__t5_14_hb_done = false;
            window.__t5_14_hb_res = null;
            window.OasisModules.LiveCoop.sendHeartbeat('stale_before_rename').then(res => {
                window.__t5_14_hb_res = res;
                window.__t5_14_hb_done = true;
            });
            """
        )
        deadline = time.monotonic() + 5.0
        while not held_req_ids and time.monotonic() < deadline:
            p1.browser.pump_events(p1.session_id, 0.05)
        assert held_req_ids, "Did not intercept /api/oasis/heartbeat response on p1"

        # Ensure server timestamp for p2's rename is strictly > t_old beyond the 2ms rounding tolerance
        time.sleep(0.05)
        new_name2 = f"防回滚_{uid('t5')[:6]}"
        res2 = p2.exec(
            f"window.DioramaState.setCustomNickname({new_name2!r}); return await window.OasisModules.LiveCoop.sendHeartbeat('after_stale_hb');"
        )
        assert res2 and res2.get("ok") is True

        p1.wait_for(
            f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id2!r} && p.anonName === {new_name2!r})",
            timeout=8.0,
        )

        # Release the delayed t_old HTTP response and prove p1 does not revert p2 back to orig_name2
        p1.call("Fetch.continueResponse", {"requestId": held_req_ids[0]})
        p1.wait_for("window.__t5_14_hb_done === true", timeout=8.0)

        stale_in_res = p1.eval(
            f"(window.__t5_14_hb_res?.peers || []).find(p => p.peerId === {id2!r})?.anonName || ''"
        )
        assert stale_in_res == orig_name2, (
            f"Expected delayed HTTP heartbeat to carry stale name {orig_name2!r}, got {stale_in_res!r}"
        )
        after_name2 = p1.eval(
            f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(p => p.peerId === {id2!r})?.anonName || ''"
        )
        assert after_name2 == new_name2, (
            f"Stale HTTP snapshot reverted peer 2 name from {new_name2!r} back to {after_name2!r}"
        )
    finally:
        if held_req_ids:
            try:
                if not p1.eval("Boolean(window.__t5_14_hb_done)"):
                    p1.call("Fetch.continueResponse", {"requestId": held_req_ids[0]})
            except Exception:
                pass
        p1.set_event_hook(None)
        try:
            p1.call("Fetch.disable")
        except Exception:
            pass

    p1.assert_no_runtime_errors()
    p2.assert_no_runtime_errors()




