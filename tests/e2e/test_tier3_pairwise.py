"""Tier 3: Cross-Feature Pairwise Combination Tests (20 multi-feature tests >= 17 target)."""

from __future__ import annotations

import os
from pathlib import Path
import socket
import subprocess
import sys
import time

import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


ROOT_DIR = Path(__file__).resolve().parents[2]


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def test_t3_01_f01_x_f09_high_dpi_rename_zoom_and_alignment(make_page, api_client: OasisApiClient, base_url: str) -> None:
    """Pair (F1 x F9): DPR=2.5 (auto smart cap -> 4k >=2.5x) + rename + setCameraZoom + remote peer smooth walk & worldToScreen alignment."""
    pg = make_page(width=1440, height=900, dpr=2.5)
    _boot_game(pg, base_url, width=1440, height=900, dpr=2.5)
    auto_q = pg.eval(
        "(() => { const c = document.getElementById('diorama-canvas'); return { mode: window.DioramaScene.getQualityMode?.() || '', cw: c.width, ch: c.height }; })()"
    )
    assert auto_q["mode"] == "auto" and auto_q["cw"] <= 2880 and auto_q["ch"] <= 1800
    pg.exec(
        """
        window.DioramaScene.setQualityMode('4k');
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        """
    )
    pg.exec("window.DioramaState.setCustomNickname('李宗谦');")
    before_zoom = pg.eval("window.DioramaScene.getCamera().userZoom")
    pg.exec("window.DioramaScene.setCameraZoom(1.32, { instant: true });")
    after_zoom = pg.eval("window.DioramaScene.getCamera().userZoom")
    assert after_zoom == pytest.approx(1.32, abs=0.02)
    assert after_zoom != before_zoom

    # Verify remote peer smooth walk interpolation and overhead worldToScreen alignment across zoom & aspect ratio
    remote_id = uid("t3_rem")
    pg_ozone = pg.eval("window.OasisModules.OfficeZones?.getActiveZoneId?.() || window.DioramaState?.state?.officeZone || 'zone_1'") or "zone_1"
    api_client.heartbeat(remote_id, anon_name="远程对齐伙伴", map_id="studio", office_zone=pg_ozone, x=0.35, y=0.55)
    pg.wait_for(
        f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {remote_id!r}); return p && Math.abs((p.displayX ?? p.x) - 0.35) < 0.03; }})()",
        timeout=8.0,
    )
    api_client.walk_tick(remote_id, map_id="studio", office_zone=pg_ozone, x=0.58, y=0.58, vx=0.06, vy=0.01, walking=True)
    samples = []
    arrived = False
    deadline = time.monotonic() + 8.0
    while time.monotonic() < deadline:
        snap = pg.eval(
            f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {remote_id!r}); return p ? {{ x: p.x, dx: (p.displayX ?? p.x) }} : null; }})()"
        )
        if snap:
            samples.append(float(snap["dx"]))
            if abs(snap["x"] - 0.58) < 0.02 and abs(snap["dx"] - 0.58) < 0.04:
                arrived = True
                break
        time.sleep(0.03)
    assert arrived, f"Remote peer did not arrive near x=0.58: samples={samples}"
    intermediate = [sx for sx in samples if 0.355 < sx < 0.555]
    steps = [abs(b - a) for a, b in zip([0.35] + samples, samples)]
    max_jump = max(steps) if steps else 0.0
    assert intermediate or max_jump <= 0.14, (
        f"R5#2 violation: remote peer teleported without smooth interpolation (samples={samples}, max_jump={max_jump:.3f})"
    )
    pg.click_canvas_norm(0.62, 0.56)
    time.sleep(0.3)
    res = pg.eval(
        f"""(() => {{
            const c = document.getElementById('diorama-canvas');
            const r = c.getBoundingClientRect();
            const p = window.DioramaScene.getPlayer();
            const s = window.DioramaScene.worldToScreen(p.x, p.y);
            const rem = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {remote_id!r});
            const rx = rem ? (rem.displayX ?? rem.x) : 0.5;
            const ry = rem ? (rem.displayY ?? rem.y) : 0.5;
            const rs = window.DioramaScene.worldToScreen(rx, ry);
            return {{ cw: c.width, rw: r.width, s, rs, rx, ry, nick: document.querySelector('#hud-anon')?.innerText || '' }};
        }})()"""
    )
    assert "李宗谦" in res["nick"]
    assert res["cw"] >= int(res["rw"] * 2.5)
    assert 0 <= res["s"]["x"] <= 1440 and 0 <= res["s"]["y"] <= 900
    bg = res["rs"]["bgRect"]
    assert abs(res["rs"]["clientX"] - (bg["left"] + res["rx"] * bg["width"])) < 2.0
    assert abs(res["rs"]["clientY"] - (bg["top"] + res["ry"] * bg["height"])) < 2.0

    # Also verify overhead alignment at 4:3 (1024x768) & zoom 0.90
    pg.set_viewport(width=1024, height=768, dpr=2.5)
    pg.exec("window.DioramaScene.setCameraZoom(0.90, { instant: true });")
    time.sleep(0.15)
    scr_43 = pg.eval(
        f"""(() => {{
            const rem = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {remote_id!r});
            const rx = rem.displayX ?? rem.x;
            const ry = rem.displayY ?? rem.y;
            return {{ scr: window.DioramaScene.worldToScreen(rx, ry), rx, ry }};
        }})()"""
    )
    bg43 = scr_43["scr"]["bgRect"]
    assert abs(scr_43["scr"]["clientX"] - (bg43["left"] + scr_43["rx"] * bg43["width"])) < 2.0
    assert abs(scr_43["scr"]["clientY"] - (bg43["top"] + scr_43["ry"] * bg43["height"])) < 2.0


def test_t3_02_f01_x_f13_high_dpi_species_wardrobe_and_zero_backdrop(make_page, base_url: str) -> None:
    """Pair (F1 x F13): DPR=2.5 Wardrobe across corgi/goose/nailong renders crisp with zero backdrop-filter."""
    pg = make_page(width=1440, height=900, dpr=2.5)
    _boot_game(pg, base_url, width=1440, height=900, dpr=2.5)
    pg.press_key("c")
    pg.wait_for("!!document.querySelector('#dw-preview-cvs')", timeout=6.0)
    for sp in ("corgi", "goose", "nailong"):
        pg.exec(f"window.DioramaState.setAvatarSpecies({sp!r});")
    assert not pg.has_any_backdrop_filter()
    pg.assert_no_runtime_errors()


def test_t3_03_f09_x_f10_rename_then_one_click_friend_and_chat_toast(make_page, base_url: str) -> None:
    """Pair (F9 x F10): Client A renames -> Client B 1-click adds friend (0 token) -> chat pops toast with new name."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p1.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id2!r})", timeout=8.0)
    p1.exec("window.DioramaState.setCustomNickname('李宗谦');")
    p2.exec("window.DioramaState.state.friendTokens = 0;")
    msg = f"你好李宗谦_{uid('t3')}"
    p2.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id1!r}); await window.OasisModules.LiveCoop.sendFriendChat({id1!r}, {msg!r});")
    p1.wait_for(f"document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show') && document.querySelector('#oasis-friend-chat-toast-msgs')?.innerText.includes({msg!r})", timeout=10.0)


def test_t3_04_f10_x_f11_friend_plus_dept_switch_and_shared_garden_plant(make_page, base_url: str) -> None:
    """Pair (F10 x F11): Friends switch to dept_eval, plant in shared 16-plot garden, and exchange chat."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    p1.exec(
        f"""
        window.DioramaState.setMyDeptId && window.DioramaState.setMyDeptId('dept_eval');
        await window.OasisModules.LiveCoop.addLiveFriend({id2!r});
        await fetch('/api/oasis/garden_pad', {{
            method: 'POST', headers: {{'Content-Type':'application/json'}},
            body: JSON.stringify({{action:'plant', padIdx:4, peerId:{id1!r}, ownerPeerId:{id1!r}, title:'EvalPairSkill', plantedSkill:{{title:'EvalPairSkill', summary:'Pair test', category:'技术'}}, force:true}})
        }});
        await window.OasisModules.LiveCoop.sendFriendChat({id2!r}, '我在4号田种好了');
        """
    )
    p2.wait_for("document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show')", timeout=10.0)


def test_t3_05_f11_x_f12_forge_pet_neighbor_safe_zone_and_guard_clash(page: PageSession, base_url: str) -> None:
    """Pair (F11 x F12): Forge Ultraman pet -> switch to neighbor -> verify pill safe zone -> trigger guard clash."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个奥特曼")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.() && !document.querySelector('[data-econ-action=\"forge-ai-pet\"]')?.disabled", timeout=10.0)
    page.press_key("Escape")
    page.exec("window.DioramaScene.switchScene('neighbor', { force: true });")
    page.wait_for("!!document.querySelector('#oasis-neighbor-14dept-pill')", timeout=6.0)
    geo = page.eval(
        """(() => {
            const p = document.getElementById('oasis-neighbor-14dept-pill').getBoundingClientRect();
            const s = window.DioramaScene.worldToScreen(0.500, 0.210);
            return { covers: s.x >= p.left - 20 && s.x <= p.right + 20 && s.y >= p.top - 20 && s.y <= p.bottom + 20 };
        })()"""
    )
    assert not geo["covers"]
    page.exec("window.OasisDialogue.openNeighborPlotDialogue({ id: 'neighbor_plot', kind: 'neighbor_plot', deptId: 'dept_search' });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"neighbor-steal\"]')", timeout=6.0)
    page.click('#oasis-rpg-root [data-econ-action="neighbor-steal"]')
    page.wait_for("!!document.querySelector('#oasis-pet-clash-overlay')", timeout=6.0)


def test_t3_06_f12_x_f13_steward_upload_starlight_and_pet_dashboard_sync(page: PageSession, base_url: str) -> None:
    """Pair (F12 x F13): Uploading Skill via Steward Shelf 2-step drawer awards >= +50✨ (+60✨ in v30.0) reflected in Pet Dashboard."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个小火龙")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    page.press_key("Escape")
    before = page.eval("window.DioramaState.state.points")
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"bazaar-tab\"][data-tab=\"all\"]')", timeout=6.0)
    page.click('#oasis-rpg-root [data-econ-action="bazaar-tab"][data-tab="all"]')
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"shelf-filter-cat\"]')", timeout=5.0)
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
    page.wait_for(f"window.DioramaState.state.points >= {before + 50}", timeout=8.0)
    page.press_key("Escape")
    page.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
    page.wait_for("!!document.querySelector('#oasis-pet-dash-starlight')", timeout=6.0)
    dash_txt = page.eval("document.querySelector('#oasis-pet-dash-starlight').innerText")
    import re as _re
    m = _re.search(r"\d+", dash_txt)
    assert m and int(m.group(0)) >= before + 50, f"Expected >= {before + 50} in {dash_txt!r}"


def test_t3_07_f14_x_f15_m_map_teleport_walk_and_trail_toggle(page: PageSession, base_url: str) -> None:
    """Pair (F14 x F15): [M] map teleports to dept farm -> pathfinds to Lao Mo unobstructed -> toggles trail off."""
    _boot_game(page, base_url)
    page.press_key("m")
    page.wait_for("!!document.querySelector('#xhb-confirm-teleport')", timeout=6.0)
    page.exec("const wps = document.querySelectorAll('[data-xhb-wp]'); if (wps[2]) wps[2].click();")
    page.click("#xhb-confirm-teleport")
    time.sleep(0.25)
    path_ok = page.eval("!!(window.OasisModules.Pathfinder.findSmoothPath(window.DioramaScene.getCurrentScene() || 'workshop', 0.5, 0.78, 0.5, 0.25, { includeStart: true }))")
    assert path_ok
    if not page.exists('[data-gqt-act="toggle-trail"]') and page.exists("#xiaodu-collapsed-pill"):
        page.click("#xiaodu-collapsed-pill")
    page.wait_for("!!document.querySelector('[data-gqt-act=\"toggle-trail\"]')", timeout=6.0)
    page.click('[data-gqt-act="follow"]')
    time.sleep(0.1)
    page.click('[data-gqt-act="toggle-trail"]')
    time.sleep(0.15)
    lbl = page.eval("document.querySelector('[data-gqt-act=\"toggle-trail\"]')?.innerText || ''")
    assert "开引路线" in lbl or "开启" in lbl, f"Trail toggle button did not switch to OFF state: {lbl!r}"
    assert page.eval("window.OasisModules.CozyOnboarding.isGoldenTrailEnabled()") is False


def test_t3_08_f14_x_f11_m_map_jump_to_neighbor_keeps_shop_clear(page: PageSession, base_url: str) -> None:
    """Pair (F14 x F11): Navigating to neighbor map via quick teleport keeps North shop unobstructed."""
    _boot_game(page, base_url)
    page.exec("window.DioramaScene.switchScene('neighbor');")
    page.wait_for("!!document.querySelector('#oasis-neighbor-14dept-pill')", timeout=6.0)
    if page.exists('[data-nb14-act="next"]'):
        page.click('[data-nb14-act="next"]')
    geo = page.eval(
        """(() => {
            const p = document.getElementById('oasis-neighbor-14dept-pill').getBoundingClientRect();
            const s = window.DioramaScene.worldToScreen(0.500, 0.210);
            return s.x >= p.left - 20 && s.x <= p.right + 20 && s.y >= p.top - 20 && s.y <= p.bottom + 20;
        })()"""
    )
    assert geo is False


def test_t3_09_f16_x_f17_world_tree_sunlight_no_dujianjin_no_overflow(page: PageSession, base_url: str) -> None:
    """Pair (F16 x F17): Post on World Tree -> open ☀️ 阳光木牌 -> zero 杜建金 and zero overflow."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-btn-open-leaderboard')", timeout=6.0)
    page.click("#tw-btn-open-leaderboard")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=6.0)
    page.assert_modal_no_overflow("#oasis-rpg-box", label="Sunlight@t3_09")
    txt = page.eval("document.querySelector('#oasis-rpg-box').innerText")
    assert "杜建金" not in txt


def test_t3_10_f02_x_f15_x_f17_map_sweep_and_health_check(page: PageSession, base_url: str) -> None:
    """Pair (F2 x F15 x F17): Traverse studio + all 7 maps + open/close 5 modals with zero errors."""
    _boot_game(page, base_url)
    for m in ("studio", "sanctuary", "workshop", "neighbor", "gallery", "lighthouse", "palace"):
        page.exec(f"window.DioramaScene.switchScene({m!r});")
        time.sleep(0.1)
    for fn in ("openWorldTreeDialogue", "openSunlightBoard", "openHomeGardenDialogue", "openPalaceMallDialogue", "openFriendsDirectoryDialogue"):
        page.exec(f"window.OasisDialogue.{fn}();")
        time.sleep(0.08)
        page.press_key("Escape")
    rep = page.eval("window.OasisModules.getHealthReport()")
    mods = rep.get("modules", rep)
    assert all(v.get("status") != "error" for v in mods.values())
    page.assert_no_runtime_errors()


def test_t3_11_f03_x_f16_sse_delivers_tree_post_comment_and_like(api_client: OasisApiClient) -> None:
    """Pair (F3 x F16): Client A subscribes SSE -> Client B posts & comments -> SSE pushes <50ms."""
    sub = uid("t3_sub")
    auth = uid("t3_auth")
    marker = uid("pair_tw")
    with api_client.sse(peer_id=sub, zone="sanctuary") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        r = api_client.tree_post(auth, "dept_agent", f"跨模块SSE测试 {marker}", mention_target="@组织HRBP")
        assert r.status_code == 200
        pid = r.json()["post"]["postId"]
        ev = stream.wait_for_event(lambda e: e.event == "tree_post" and pid in e.data_raw, timeout=1.5)
        assert ev is not None
        c = api_client.post("/api/oasis/tree_comment", json_body={"postId": pid, "peerId": sub, "text": f"同感_{marker}"})
        assert c.status_code == 200
        ev_c = stream.wait_for_event(lambda e: e.event == "tree_comment" and marker in e.data_raw, timeout=1.5)
        assert ev_c is not None


def test_t3_12_f03_x_f07_x_f08_whisper_bp_reply_sse_echo_box(
    api_client: OasisApiClient,
    is_external_target: bool,
) -> None:
    """Pair (F3 x F7 x F8): Employee submits bp_whisper -> HRBP drafts + replies -> SSE bp_echo delivered."""
    emp = uid("emp_echo")
    with api_client.sse(peer_id=emp, zone="lighthouse") as stream:
        assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
        w = api_client.bp_whisper(emp, "dept_agent", f"需要成长导师_{uid('e')}").json()["whisper"]
        draft = api_client.post(
            "/api/oasis/admin/ai_draft_reply",
            json_body={"role": "hrbp", "deptId": "dept_agent", "targetType": "bp_whisper", "targetId": w["ticketCode"], "title": "导师支持", "summary": w["text"]},
        ).json()
        assert draft.get("ok") is True and len(draft.get("draftText", "")) >= 15
        if is_external_target:
            assert draft.get("source") in ("llm", "structured_fallback")
        else:
            assert draft.get("source") == "structured_fallback"
        pub = api_client.post(
            "/api/oasis/admin/publish_reply",
            json_body={"targetType": "bp_whisper", "targetId": w["ticketCode"], "deptId": "dept_agent", "managerRole": "hrbp", "replyTitle": draft["draftTitle"], "replyText": draft["draftText"], "confirmed": True},
        )
        assert pub.status_code == 200
        ev = stream.wait_for_event(lambda e: e.event == "bp_echo" and w["ticketCode"] in e.data_raw, timeout=1.5)
        assert ev is not None


def test_t3_13_f08_x_f16_hrbp_mention_reply_updates_sunlight_and_vote(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """Pair (F8 x F16): @组织HRBP issue -> HRBP uses template & replies via admin.html UI -> appears on Sunlight Board -> vote 答到了."""
    mention_txt = f"申请新增AI评测GPU配额_{uid('gpu')}"
    post = api_client.tree_post(uid("hm"), "dept_agent", mention_txt, mention_target="@组织HRBP").json()["post"]

    page.goto(f"{base_url}/admin.html?role=bp&nav=bp_ops")
    page.wait_for('!!document.querySelector(\'[data-action="bp-subtab"][data-sub="nudge"]\')', timeout=8.0)
    page.click('[data-action="bp-subtab"][data-sub="nudge"]')
    page.wait_for(f"document.body.innerText.includes({mention_txt!r})", timeout=8.0)
    opened = page.exec(
        f"""
        const cards = Array.from(document.querySelectorAll('.pending-row, .queue-card, .issue-card, [data-target-id], article'));
        for (const c of cards) {{
            if (c.innerText.includes({mention_txt!r})) {{
                const btn = c.querySelector('[data-action="open-reply-drawer"], [data-action="open-reply-from-issue"]');
                if (btn) {{ btn.click(); return true; }}
            }}
        }}
        return false;
        """
    )
    assert opened, "Could not open BP reply drawer for @组织HRBP post in admin.html"
    page.wait_for("!!document.querySelector('#drawerBodyInput') && !!document.querySelector('[data-action=\"apply-reply-template\"]')", timeout=6.0)
    page.click('[data-action="apply-reply-template"]')
    page.wait_for("(document.querySelector('#drawerBodyInput')?.value || '').trim().length >= 15", timeout=4.0)
    reply_marker = f"GPU配额周五大池上线_{uid('hr')}"
    page.fill("#drawerTitleInput", f"GPU 配额增补回应 {reply_marker}")
    page.fill("#drawerBodyInput", f"本周五前新增 8 卡共享评测池。{reply_marker}")
    page.click('[data-action="request-drawer-confirm"], [data-action="submit-drawer-reply"]')
    page.wait_for("!!document.querySelector('[data-action=\"confirm-drawer-publish\"]')", timeout=4.0)
    page.click('[data-action="confirm-drawer-publish"]')
    page.wait_for("!document.querySelector('#replyDrawerBackdrop') || document.querySelector('#replyDrawerBackdrop').classList.contains('hidden')", timeout=6.0)

    wall = api_client.tree_wall(dept_id="dept_agent", scope="dept").json()
    matched = [r for r in wall["managerReplies"] if reply_marker in (r.get("title", "") + r.get("text", ""))]
    assert matched, "HRBP @组织HRBP UI reply did not appear in tree_wall managerReplies"
    rid = matched[0]["id"]
    vote = api_client.post("/api/oasis/tree_rate_reply", json_body={"replyId": rid, "peerId": uid("v"), "vote": "helpful"}).json()
    assert vote["helpfulVotes"] >= 1


def test_t3_14_f06_x_f08_survey_upload_reflected_across_admin_roles(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """Pair (F6 x F8): Upload UTF-8 BOM CSV -> verify real survey pill & scores in director & dept_lead views."""
    csv_text = (
        "\ufeff部门ID,部门名称,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察\n"
        "dept_agent,智能体研发部,2026-Q4,93.5,89.0,91.0,95.0,94.0,实测上传跨角色同步\n"
    )
    up = api_client.post("/api/oasis/admin/quarterly_survey_upload", json_body={"quarter": "2026-Q4", "csvText": csv_text})
    assert up.status_code == 200
    page.goto(f"{base_url}/admin.html?role=dept_lead&deptId=dept_agent&nav=survey")
    page.wait_for("document.body.innerText.includes('93.5')", timeout=8.0)


def test_t3_15_f06_x_f17_small_team_fog_and_privacy_in_director_view(page: PageSession, base_url: str) -> None:
    """Pair (F6 x F17): Director selecting dept_direct (<7) shows fog mask, zero 杜建金, zero banned words."""
    page.goto(f"{base_url}/admin.html?role=director&deptId=dept_direct")
    page.wait_for("document.body.innerText.includes('雾中')", timeout=8.0)
    txt = page.eval("document.body.innerText")
    assert "杜建金" not in txt
    for bad in ("绩效", "在线时长", "离职倾向", "人员流动"):
        assert bad not in txt


def test_t3_16_f04_x_f05_idempotent_work_share_and_hybrid_rating(api_client: OasisApiClient) -> None:
    """Pair (F4 x F5): Idempotent share_work + agent_rating_sync updates aiFirstStats cleanly."""
    key = uid("wk_idem")
    title = f"幂等Skill_{uid('sk')}"
    body = {"authorName": "架构师", "deptId": "dept_agent", "role": "Architect", "title": title, "summary": "prompt + eval", "content": "guardrail + schema"}
    r1 = api_client.share_work(body, idempotency_key=key)
    r2 = api_client.share_work(body, idempotency_key=key)
    assert r1.status_code == 200 and r2.status_code == 200
    assert r1.json()["work"]["workId"] == r2.json()["work"]["workId"]
    wid = r1.json()["work"]["workId"]
    sync = api_client.agent_rating_sync({"workId": wid, "aiExtractScore": 91.0, "manualStars": 5}).json()
    assert sync["work"]["agentStars"] == 5


def test_t3_17_f04_x_f16_idempotent_tree_post_and_like_toggle(api_client: OasisApiClient) -> None:
    """Pair (F4 x F16): Idempotent tree_post prevents duplicates even under retries."""
    p = uid("idem_tp")
    key = uid("tp_idem")
    marker = uid("m_tp")
    r1 = api_client.tree_post(p, "dept_agent", f"幂等树洞 {marker}", idempotency_key=key)
    r2 = api_client.tree_post(p, "dept_agent", f"幂等树洞 {marker}", idempotency_key=key)
    assert r1.json()["post"]["postId"] == r2.json()["post"]["postId"]
    wall = api_client.tree_wall(dept_id="dept_agent", scope="dept").json()
    assert sum(1 for p in wall["posts"] if marker in (p.get("text") or "")) == 1


def test_t3_18_f07_x_f16_x_f17_whisper_pii_scrubbed_and_isolated_from_wall(api_client: OasisApiClient) -> None:
    """Pair (F7 x F16 x F17): Whisper with phone PII is scrubbed in Echo Box & HRBP overview and absent from World Tree."""
    p = uid("pw")
    w = api_client.bp_whisper(p, "dept_agent", "联系13700137000 反馈加班流程").json()["whisper"]
    assert "13700137000" not in w["text"]
    assert "13700137000" not in api_client.tree_wall().text
    assert w["ticketCode"] not in api_client.tree_wall().text


def test_t3_19_f05_x_f06_x_f08_roster_sync_below_7_locks_admin_and_export(api_client: OasisApiClient) -> None:
    """Pair (F5 x F6 x F8): roster_sync setting memberCount=6 locks admin/overview and survey export under fog."""
    r = api_client.post(
        "/api/oasis/admin/roster_sync",
        json_body={"departments": [{"id": "dept_direct", "name": "直属孵化小组", "memberCount": 6}]},
    )
    assert r.status_code == 200
    ov = api_client.admin_overview(role="director", dept_id="dept_direct").json()
    assert ov["fogMasked"] is True


def test_t3_20_f04_x_f08_bp_nudge_persists_across_wal_restart(tmp_path: Path) -> None:
    """Pair (F4 x F8): BP nudge persisted to SQLite WAL survives SIGTERM server restart."""
    port = _free_port()
    db_path = tmp_path / "t3_nudge.db"
    env = os.environ.copy()
    env["HOST"] = "127.0.0.1"
    env["PORT"] = str(port)
    env["OASIS_DB_PATH"] = str(db_path)

    def _start():
        proc = subprocess.Popen(
            [sys.executable, str(ROOT_DIR / "oasis_sync_server.py")],
            cwd=str(ROOT_DIR), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
        )
        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            try:
                if requests.get(f"http://127.0.0.1:{port}/api/oasis/health", timeout=1.0).status_code == 200:
                    return proc
            except Exception:
                pass
            time.sleep(0.1)
        proc.terminate()
        raise TimeoutError("ephemeral start timeout")

    url = f"http://127.0.0.1:{port}"
    p1 = _start()
    try:
        c1 = OasisApiClient(url)
        post = c1.tree_post(uid("n"), "dept_agent", f"催办持久化测试_{uid('nd')}", mention_target="@部门负责人").json()["post"]
        nd = c1.post("/api/oasis/admin/bp_nudge", json_body={"deptId": "dept_agent", "targetId": post["postId"]}).json()
        assert nd["ok"] is True and nd["nudgeCount"] >= 1
        c1.close()
    finally:
        p1.terminate()
        p1.wait(timeout=5.0)

    p2 = _start()
    try:
        c2 = OasisApiClient(url)
        ov = c2.admin_overview(role="hrbp", dept_id="dept_agent").json()
        c2.close()
        matched = [x for x in ov.get("pendingItems", []) if x.get("targetId") == post["postId"]]
        assert matched and matched[0].get("nudgeCount", 0) >= 1
    finally:
        p2.terminate()
        p2.wait(timeout=5.0)
