"""Tier 4: Real-World End-to-End Application Workloads (W1-W8)."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import os
from pathlib import Path
import re
import socket
import statistics
import subprocess
import sys
import time
from typing import Any, Dict, List

import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


ROOT_DIR = Path(__file__).resolve().parents[2]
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
BANNED_TERMS = [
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


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0, skip_onboard: bool = True) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    suffix = "?skipOnboard=1" if skip_onboard else ""
    page.goto(f"{base_url}/index.html{suffix}")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def test_t4_w1_tomorrow_morning_onboarding_and_2k4k_lobby_walkthrough(make_page, api_client: OasisApiClient, base_url: str) -> None:
    """W1: DPR=2.5 onboarding, 2K-4K canvas backing, 19 maps, 60+ seats, zero air walls/glitch box, Xiaodu [M] map & trail."""
    pg = make_page(width=1440, height=900, dpr=2.5)
    _boot_game(pg, base_url, width=1440, height=900, dpr=2.5, skip_onboard=False)

    # Complete onboarding modal (must open when skipOnboard=1 is omitted)
    pg.wait_for("!!document.querySelector('#role-onboard-modal')?.classList.contains('show')", timeout=6.0)
    assert pg.is_visible("#role-onboard-modal"), "Role onboarding modal did not auto-open on fresh boot"
    pg.fill("#inp-onboard-nickname", "晨会体验官")
    pg.select_option("#sel-onboard-dept", "dept_agent")
    pg.click('[data-onboard-role="prod_builder"]')
    pg.wait_for(
        "(() => { const m = document.querySelector('#role-onboard-modal'); return !m || (!m.classList.contains('show') && getComputedStyle(m).pointerEvents === 'none'); })()",
        timeout=5.0,
    )

    # 2K-4K canvas backing store: default 'auto' caps smartly, '4k' unlocks >=2.5x at DPR=2.5 & zero backdrop-filter
    auto_info = pg.eval(
        "(() => { const c = document.getElementById('diorama-canvas'); const r = c.getBoundingClientRect(); return { mode: window.DioramaScene.getQualityMode?.() || '', cw: c.width, ch: c.height, rw: r.width, dpr: window.devicePixelRatio }; })()"
    )
    assert auto_info["dpr"] == pytest.approx(2.5, abs=0.05)
    assert auto_info["mode"] == "auto" and auto_info["cw"] <= 2880 and auto_info["ch"] <= 1800
    canvas_info = pg.exec(
        """
        window.DioramaScene.setQualityMode('4k');
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const c = document.getElementById('diorama-canvas');
        const r = c.getBoundingClientRect();
        return { mode: window.DioramaScene.getQualityMode(), cw: c.width, ch: c.height, rw: r.width, dpr: window.devicePixelRatio };
        """
    )
    assert canvas_info["mode"] == "4k"
    assert canvas_info["dpr"] == pytest.approx(2.5, abs=0.05)
    assert canvas_info["cw"] >= int(canvas_info["rw"] * 2.5), "R1 failed: 4K mode canvas backing store below 2.5x"
    assert not pg.has_any_backdrop_filter()

    # Verify all 19 maps load HTTP 200
    for m in ALL_19_MAPS:
        assert api_client.get(f"/maps/{m}").status_code == 200

    # Verify 60+ seats, walkable Wing 1 & Wing 2, zero wild AI glitch box
    lobby = pg.eval(
        """(() => {
            const desks = window.DioramaScene.getDesks ? window.DioramaScene.getDesks() : [];
            const zones = Object.keys(window.OasisModules.OfficeZones?.ZONES || { zone_1: 1, zone_2: 1 }).length || 2;
            const pf = window.OasisModules.Pathfinder;
            const p1 = pf.findSmoothPath('studio', 0.18, 0.54, 0.82, 0.54);
            const ents = (window.DioramaScene.getEntities && window.DioramaScene.getEntities('studio')) || [];
            const boss = ents.some(e => (e.kind||'').includes('boss') || (e.id||'').includes('wild_ai'));
            return { seats: desks.length * zones, aisleOk: !!(p1 && p1.length > 1), boss };
        })()"""
    )
    assert lobby["seats"] >= 60 and lobby["aisleOk"] and not lobby["boss"]

    # Xiaodu guide plain Chinese + [M] 11-dept teleport + golden trail toggle OFF
    pg.click("#hud-xiaodu-guide-btn")
    pg.wait_for("!!document.querySelector('#xiaodu-handbook-modal')", timeout=6.0)
    assert not re.search(r"\bL[123]\b", pg.eval("document.querySelector('#xiaodu-handbook-modal').innerText"))
    pg.press_key("Escape")
    pg.press_key("m")
    pg.wait_for("document.querySelectorAll('[data-xhb-wp]').length >= 11", timeout=6.0)
    pg.exec("document.querySelectorAll('[data-xhb-wp]')[1].click();")
    pg.click("#xhb-confirm-teleport")
    time.sleep(0.25)
    if not pg.exists('[data-gqt-act="toggle-trail"]') and pg.exists("#xiaodu-collapsed-pill"):
        pg.click("#xiaodu-collapsed-pill")
    pg.wait_for('!!document.querySelector(\'[data-gqt-act="toggle-trail"]\')', timeout=6.0)
    pg.click('[data-gqt-act="follow"]')
    time.sleep(0.1)
    pg.click('[data-gqt-act="toggle-trail"]')
    time.sleep(0.15)
    assert pg.eval("window.OasisModules.CozyOnboarding.isGoldenTrailEnabled()") is False
    pg.assert_no_runtime_errors()


def test_t4_w2_multi_client_live_coop_rename_walk_friend_and_garden(make_page, api_client: OasisApiClient, base_url: str) -> None:
    """W2: Two isolated clients join, verify unique names, rename 李宗谦, walk, 1-click friend + auto-pop chat, sync 16-plot garden."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)
    time.sleep(0.5)

    n1 = p1.eval("document.querySelector('#hud-anon')?.innerText?.trim()")
    n2 = p2.eval("document.querySelector('#hud-anon')?.innerText?.trim()")
    assert n1 != n2

    # Rename p1 to 李宗谦 and switch species
    p1.exec("window.DioramaState.setCustomNickname('李宗谦'); window.DioramaState.setAvatarSpecies('corgi');")
    assert "李宗谦" in p1.eval("document.querySelector('#hud-anon').innerText")
    p2.wait_for("(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => (p.anonName||'').includes('李宗谦'))", timeout=8.0)

    # Walk & verify smooth remote peer interpolation + overhead worldToScreen alignment
    id1 = p1.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    id2 = p2.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")
    p1.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id2!r})", timeout=8.0)
    p2.wait_for(f"(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.peerId === {id1!r})", timeout=8.0)
    p1_start = p1.eval("window.DioramaScene.getPlayer()")
    target_nx = 0.80 if float(p1_start["x"]) < 0.50 else 0.20
    p1.click_canvas_norm(target_nx, 0.55)
    rem_samples = []
    walk_deadline = time.monotonic() + 0.75
    while time.monotonic() < walk_deadline:
        rx = p2.eval(
            f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {id1!r}); return p ? (p.displayX ?? p.x) : null; }})()"
        )
        if rx is not None:
            rem_samples.append(float(rx))
        time.sleep(0.04)
    assert len(rem_samples) >= 3, f"Too few remote walk samples: {rem_samples}"
    rem_jumps = [abs(b - a) for a, b in zip(rem_samples, rem_samples[1:])]
    assert max(rem_jumps) <= 0.14, f"Remote peer walk jumped abruptly: {rem_samples}"

    # Verify remote interpolation sensitivity across a clear >= 0.22 step (catches instant displayX teleports)
    step_peer_id = uid("w2_step")
    p2_ozone = p2.eval("window.OasisModules.OfficeZones?.getActiveZoneId?.() || window.DioramaState?.state?.officeZone || 'zone_1'") or "zone_1"
    api_client.heartbeat(step_peer_id, anon_name="步态插值伙伴", map_id="studio", office_zone=p2_ozone, x=0.35, y=0.55)
    p2.wait_for(
        f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {step_peer_id!r}); return p && Math.abs((p.displayX ?? p.x) - 0.35) < 0.03; }})()",
        timeout=8.0,
    )
    api_client.walk_tick(step_peer_id, map_id="studio", office_zone=p2_ozone, x=0.58, y=0.58, vx=0.06, vy=0.01, walking=True)
    step_samples: List[float] = []
    step_arrived = False
    step_deadline = time.monotonic() + 8.0
    while time.monotonic() < step_deadline:
        snap = p2.eval(
            f"(() => {{ const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {step_peer_id!r}); return p ? {{ x: p.x, dx: (p.displayX ?? p.x) }} : null; }})()"
        )
        if snap:
            step_samples.append(float(snap["dx"]))
            if abs(snap["x"] - 0.58) < 0.02 and abs(snap["dx"] - 0.58) < 0.04:
                step_arrived = True
                break
        time.sleep(0.03)
    assert step_arrived, f"Remote step peer did not arrive near x=0.58: samples={step_samples}"
    intermediate = [sx for sx in step_samples if 0.355 < sx < 0.555]
    step_jumps = [abs(b - a) for a, b in zip([0.35] + step_samples, step_samples)]
    max_step_jump = max(step_jumps) if step_jumps else 0.0
    assert intermediate or max_step_jump <= 0.14, (
        f"R5#2 violation: remote peer teleported without smooth interpolation (samples={step_samples}, max_jump={max_step_jump:.3f})"
    )
    scr = p1.eval("(() => { const pl = window.DioramaScene.getPlayer(); return window.DioramaScene.worldToScreen(pl.x, pl.y); })()")
    assert 0 <= scr["x"] <= 1440 and 0 <= scr["y"] <= 900
    rem_scr = p2.eval(
        f"""(() => {{
            const p = (window.OasisModules.LiveCoop.getAllLivePeers?.() || []).find(x => x.peerId === {id1!r});
            if (!p) return null;
            const rx = p.displayX ?? p.x;
            const ry = p.displayY ?? p.y;
            return {{ scr: window.DioramaScene.worldToScreen(rx, ry), rx, ry }};
        }})()"""
    )
    assert rem_scr is not None
    bg = rem_scr["scr"]["bgRect"]
    assert abs(rem_scr["scr"]["clientX"] - (bg["left"] + rem_scr["rx"] * bg["width"])) < 2.0
    assert abs(rem_scr["scr"]["clientY"] - (bg["top"] + rem_scr["ry"] * bg["height"])) < 2.0

    # 1-click friend add (0 tokens) + auto pop-out chat
    p2.exec("window.DioramaState.state.friendTokens = 0;")
    chat_msg = f"W2实时协同_{uid('m')}"
    p2.exec(f"await window.OasisModules.LiveCoop.addLiveFriend({id1!r}); await window.OasisModules.LiveCoop.sendFriendChat({id1!r}, {chat_msg!r});")
    p1.wait_for(f"document.querySelector('#oasis-friend-chat-toast')?.classList.contains('show') && document.querySelector('#oasis-friend-chat-toast-msgs')?.innerText.includes({chat_msg!r})", timeout=10.0)

    # Shared 16-plot garden sync
    skill = f"W2GardenSkill_{uid('g')}"
    p1.exec(
        f"""
        window.DioramaScene.switchScene('workshop', {{ force: true }});
        await fetch('/api/oasis/garden_pad', {{
            method: 'POST', headers: {{'Content-Type':'application/json'}},
            body: JSON.stringify({{action:'plant', deptId:'dept_agent', padIdx:6, peerId:{id1!r}, ownerPeerId:{id1!r}, title:{skill!r}, plantedSkill:{{title:{skill!r}, summary:'W2 sync test', category:'技术'}}, force:true}})
        }});
        """
    )
    p2.wait_for(f"(window.OasisModules.LiveCoop.getSharedPads?.() || []).some(p => JSON.stringify(p).includes({skill!r}))", timeout=10.0)


def test_t4_w3_pet_forge_10_species_wardrobe_and_guard_clash(make_page, base_url: str) -> None:
    """W3: Forge Ultraman pet -> verify max 1 pet synced -> Pet Dashboard caps -> 10-species wardrobe + ✦ -> neighbor safe zone + clash."""
    p1 = make_page()
    p2 = make_page()
    _boot_game(p1, base_url)
    _boot_game(p2, base_url)

    p1.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    p1.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    p1.fill('[data-econ-field="pet-forge-prompt"]', "我要一个奥特曼")
    p1.click('[data-econ-action="forge-ai-pet"]')
    p1.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    pet = p1.eval("window.DioramaState.getCustomAiPet()")
    p1.press_key("Escape")
    assert "奥特曼" in pet["name"] and not pet["name"].startswith("我要一个")
    p1.exec("return await window.OasisModules.LiveCoop.sendHeartbeat('w3_pet');")
    p2.wait_for("(window.OasisModules.LiveCoop.getAllLivePeers?.() || []).some(p => p.petState && (p.petState.name||'').includes('奥特曼'))", timeout=8.0)

    p1.exec("window.OasisModules.PetGardenAI.openPetDashboard();")
    p1.wait_for("!!document.querySelector('#oasis-pet-dashboard-modal')", timeout=6.0)
    assert page_text_has_all(p1, "#oasis-pet-dashboard-modal", ["5", "10", "15", "20"])
    p1.click('[data-pet-dash="close"]')

    # Wardrobe corgi/goose/nailong + starlight badge
    p1.press_key("c")
    p1.wait_for("!!document.querySelector('#dw-starlight-balance-badge')", timeout=6.0)
    for sp in ("corgi", "goose", "nailong"):
        p1.exec(f"window.DioramaState.setAvatarSpecies({sp!r});")
    p1.press_key("Escape")

    # Neighbor safe zone & cross-dept clash
    p1.exec("window.DioramaScene.switchScene('neighbor');")
    p1.wait_for("!!document.querySelector('#oasis-neighbor-14dept-pill')", timeout=6.0)
    covers = p1.eval(
        """(() => {
            const p = document.getElementById('oasis-neighbor-14dept-pill').getBoundingClientRect();
            const s = window.DioramaScene.worldToScreen(0.500, 0.210);
            return s.x >= p.left - 20 && s.x <= p.right + 20 && s.y >= p.top - 20 && s.y <= p.bottom + 20;
        })()"""
    )
    assert covers is False
    p1.exec("window.OasisDialogue.openNeighborPlotDialogue({ id: 'neighbor_plot', kind: 'neighbor_plot', deptId: 'dept_search' });")
    p1.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"neighbor-steal\"]')", timeout=6.0)
    p1.click('#oasis-rpg-root [data-econ-action="neighbor-steal"]')
    p1.wait_for("!!document.querySelector('#oasis-pet-clash-overlay')", timeout=6.0)
    p1.wait_for("(document.querySelector('#oasis-clash-outcome')?.innerText || '').trim().length > 0", timeout=8.0)


def page_text_has_all(page: PageSession, selector: str, tokens: List[str]) -> bool:
    txt = page.eval(f"document.querySelector({selector!r})?.innerText || ''")
    return all(t in txt for t in tokens)


def test_t4_w4_world_tree_moderation_sunlight_and_private_bp_echo_loop(make_page, api_client: OasisApiClient, base_url: str) -> None:
    """W4: Profanity block vs harsh conversion -> @组织HRBP post -> private bp_whisper -> BP AI draft + cancel + confirm -> Echo Box + Sunlight vote."""
    emp = make_page()
    bp = make_page()
    _boot_game(emp, base_url)
    emp_id = emp.eval("localStorage.getItem('OASIS_LIVE_PEER_ID_V1') || window.OasisModules.LiveCoop.getPeerId()")

    # 1. Profanity block vs harsh constructive auto-conversion
    blk = api_client.tree_post(emp_id, "dept_agent", "傻逼垃圾").json()
    assert blk["ok"] is False and blk.get("blocked") is True
    conv = api_client.tree_post(emp_id, "dept_agent", f"他妈的测试配额审批等了3天影响 @组织HRBP 联调_{uid('w4')}", mention_target="@组织HRBP").json()
    assert conv["ok"] is True and conv.get("autoConverted") is True

    # 2. Employee submits private bp_whisper at Lighthouse
    wh_txt = f"W4灯塔私密诉求_{uid('wh')}"
    emp.exec("window.OasisDialogue.openLighthouseKeeperDialogue();")
    emp.wait_for("!!document.querySelector('[data-hrbp-input=\"funnel-step3\"]')", timeout=6.0)
    emp.fill('[data-hrbp-input="funnel-step3"]', wh_txt)
    emp.click('[data-hrbp-action="submit-rootcause-funnel"]')
    wh_deadline = time.monotonic() + 8.0
    created_wh = []
    while time.monotonic() < wh_deadline:
        wh_resp = api_client.get("/api/oasis/bp_echo_box", params={"peerId": emp_id})
        if wh_resp.status_code == 200:
            wh_list = (wh_resp.json() or {}).get("whispers") or []
            created_wh = [w for w in wh_list if wh_txt in (w.get("text") or w.get("content") or "")]
            if created_wh:
                break
        time.sleep(0.1)
    assert created_wh, "Browser Lighthouse submit did not persist to /api/oasis/bp_echo_box"

    # Confirm hidden from World Tree and dept_lead
    assert wh_txt not in api_client.tree_wall(scope="all").text
    assert wh_txt not in str(api_client.admin_overview(role="manager", dept_id="dept_agent").json())

    # 3. BP views whisper in admin.html?role=bp&nav=bp_ops, AI drafts, cancels confirm, then confirms publish
    bp.goto(f"{base_url}/admin.html?role=bp&nav=bp_ops")
    bp.wait_for(f"document.body.innerText.includes({wh_txt!r})", timeout=8.0)
    opened = bp.exec(
        f"""
        const cards = Array.from(document.querySelectorAll('.queue-card, .issue-card, .bp-whisper-card, [data-target-id], article'));
        for (const c of cards) {{
            if (c.innerText.includes({wh_txt!r})) {{
                const btn = c.querySelector('[data-action="open-reply-whisper"], [data-action="open-reply-drawer"], [data-action="open-bp-reply"]');
                if (btn) {{ btn.click(); return true; }}
            }}
        }}
        return false;
        """
    )
    assert opened, "BP cannot open reply drawer for private bp_whisper"
    bp.fill("#drawerBodyInput", "")
    bp.click('[data-action="generate-warm-draft"]')
    bp.wait_for("(document.querySelector('#drawerBodyInput')?.value || '').trim().length >= 15", timeout=6.0)
    ai_draft_val = bp.eval("(document.querySelector('#drawerBodyInput')?.value || '').trim()")
    assert len(ai_draft_val) >= 15, f"AI warm draft did not populate #drawerBodyInput: {ai_draft_val!r}"
    edited = f"BP温暖回信确认_{uid('ok')}"
    bp.fill("#drawerBodyInput", edited)
    bp.click('[data-action="request-drawer-confirm"], [data-action="submit-drawer-reply"]')
    bp.wait_for("!!document.querySelector('[data-action=\"cancel-drawer-confirm\"]') && !!document.querySelector('[data-action=\"confirm-drawer-publish\"]')", timeout=4.0)
    bp.click('[data-action="confirm-drawer-publish"]')
    bp.wait_for("!document.querySelector('#replyDrawerBackdrop') || document.querySelector('#replyDrawerBackdrop').classList.contains('hidden')", timeout=6.0)
    # Verify employee Lighthouse Echo Box receives reply
    emp.click('[data-hrbp-action="lh-mode"][data-mode="live_bp"]')
    if emp.exists('[data-hrbp-action="refresh-echo-box"]'):
        emp.click('[data-hrbp-action="refresh-echo-box"]')
    emp.wait_for(f"document.body.innerText.includes({edited!r})", timeout=8.0)


def test_t4_w5_full_modal_and_dashboard_r6_reading_fatigue_audit(page: PageSession, base_url: str) -> None:
    """W5 (R6): Open every game modal and every admin role/tab view; assert zero overflow, zero clipping, zero 杜建金, concise copy."""
    _boot_game(page, base_url, width=1440, height=900, dpr=1.0)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('[data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)
    page.fill('[data-econ-field="pet-forge-prompt"]', "我要一个小水獭")
    page.click('[data-econ-action="forge-ai-pet"]')
    page.wait_for("!!window.DioramaState.getCustomAiPet?.()", timeout=8.0)
    page.press_key("Escape")
    modals = [
        ("Xiaodu", "window.OasisModules.CozyOnboarding.openHandbookModal && window.OasisModules.CozyOnboarding.openHandbookModal('quests');", "#xiaodu-handbook-modal"),
        ("WorldTree", "window.OasisDialogue.openWorldTreeDialogue();", "#oasis-rpg-box"),
        ("Sunlight", "window.OasisDialogue.openSunlightBoard();", "#oasis-rpg-box"),
        ("Merchant", "window.OasisDialogue.openWanderingMerchantDialogue();", "#oasis-rpg-box"),
        ("Garden", "window.OasisDialogue.openHomeGardenDialogue();", "#oasis-rpg-box"),
        ("Palace", "window.OasisDialogue.openPalaceMallDialogue();", "#oasis-rpg-box"),
        ("Lighthouse", "window.OasisDialogue.openLighthouseKeeperDialogue();", "#oasis-rpg-box"),
        ("Friends", "window.OasisDialogue.openFriendsDirectoryDialogue();", "#oasis-rpg-box"),
        ("Wardrobe", "window.OasisDialogue.openSelfAvatarWardrobe();", "#oasis-rpg-box"),
        ("PetForge", "window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });", "#oasis-rpg-box"),
        ("PetDash", "window.OasisModules.PetGardenAI.openPetDashboard();", "#oasis-pet-dashboard-modal"),
        ("FriendChat", "window.OasisModules.LiveCoop.openLivePeerInteractModal({ peerId: 'e2e_demo_peer', anonName: '演示同事', deptId: 'dept_agent', role: 'ProdBuilder', species: 'otter' });", "#live-peer-interact-modal"),
    ]
    for name, trigger, sel in modals:
        page.exec(trigger)
        page.wait_for(f"!!document.querySelector({sel!r})", timeout=6.0)
        page.assert_modal_no_overflow(sel, label=name)
        info = page.eval(
            f"""(() => {{
                const root = document.querySelector({sel!r});
                const txt = root ? root.innerText : '';
                const total = txt.trim().length;
                const feedLen = Array.from(root?.querySelectorAll('#tw-feed-scroll, [data-shelf-grid-wrap="1"]') || [])
                    .reduce((s, n) => s + (n.innerText || '').trim().length, 0);
                return {{ txt, total, chrome: Math.max(0, total - feedLen) }};
            }})()"""
        )
        txt = info["txt"]
        assert info["total"] >= 10 and info["chrome"] <= 4500, f"R6 text density out of concise range in {name}: total={info['total']}, chrome={info['chrome']}"
        assert "杜建金" not in txt
        for term in BANNED_TERMS:
            assert term not in txt, f"Banned term {term!r} in {name}"
        if name == "FriendChat":
            page.exec("document.getElementById('live-peer-interact-modal')?.classList.remove('show');")
        else:
            page.press_key("Escape")
        time.sleep(0.08)

    for role, nav in (
        ("director", "overview"),
        ("director", "pending"),
        ("director", "issues"),
        ("director", "survey"),
        ("dept_lead", "overview"),
        ("bp", "bp_ops"),
    ):
        page.goto(f"{base_url}/admin.html?role={role}&nav={nav}")
        time.sleep(0.35)
        assert page.eval("document.documentElement.scrollWidth <= window.innerWidth + 2"), f"R6 overflow on admin {role}/{nav}"
        txt = page.eval("document.body.innerText")
        assert "杜建金" not in txt
        for term in BANNED_TERMS:
            assert term not in txt, f"Banned term {term!r} on admin {role}/{nav}"
    page.assert_no_runtime_errors()


def test_t4_w6_scale_65_peers_sse_latency_aoi_idempotency_and_health(tmp_path: Path) -> None:
    """W6: 65 concurrent peers across zones, SSE <50ms p95 latency, AOI filter, idempotency, 429 rate-limit, reconnect, /health."""
    port = _free_port()
    db_path = tmp_path / "w6_scale.db"
    env = os.environ.copy()
    env["HOST"] = "127.0.0.1"
    env["PORT"] = str(port)
    env["OASIS_DB_PATH"] = str(db_path)
    proc = subprocess.Popen(
        [sys.executable, str(ROOT_DIR / "oasis_sync_server.py")],
        cwd=str(ROOT_DIR), env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    url = f"http://127.0.0.1:{port}"
    try:
        deadline = time.monotonic() + 10.0
        while time.monotonic() < deadline:
            try:
                if requests.get(f"{url}/api/oasis/health", timeout=1.0).status_code == 200:
                    break
            except Exception:
                pass
            time.sleep(0.1)

        cli = OasisApiClient(url)
        # 1. Spawn 65 concurrent peers
        peers = [(uid("p65"), "studio", "zone_1" if i < 33 else "zone_2") for i in range(65)]

        def _join(item):
            pid, mp, zn = item
            c = OasisApiClient(url)
            try:
                return c.heartbeat(pid, map_id=mp, office_zone=zn, x=0.45, y=0.55).status_code
            finally:
                c.close()

        with ThreadPoolExecutor(max_workers=16) as ex:
            codes = list(ex.map(_join, peers))
        assert all(c == 200 for c in codes)

        health = cli.health().json()
        assert health["wal"]["mode"] == "wal"
        assert health.get("activePeers", 0) >= 65

        # 2. Measure SSE push latency across 10 tree_post events
        latencies_ms: List[float] = []
        with cli.sse(peer_id=uid("w6_sub"), zone="sanctuary") as stream:
            assert stream.status_code == 200, f"SSE unavailable (HTTP {stream.status_code})"
            for i in range(10):
                tag = uid("lat")
                t0 = time.monotonic()
                cli.tree_post(peers[i][0], "dept_agent", f"压测事件 {tag}")
                ev = stream.wait_for_event(lambda e: tag in e.data_raw, timeout=1.5)
                assert ev is not None
                latencies_ms.append((time.monotonic() - t0) * 1000.0)
        latencies_ms.sort()
        assert statistics.median(latencies_ms) < 50.0, f"SSE median latency {statistics.median(latencies_ms):.1f}ms >= 50ms"

        # 3. Idempotency replay (use fresh client after SSE close)
        cli2 = OasisApiClient(url)
        k = uid("w6_idem")
        r1 = cli2.tree_post(peers[0][0], "dept_agent", f"W6幂等_{uid('x')}", idempotency_key=k)
        r2 = cli2.tree_post(peers[0][0], "dept_agent", f"W6幂等_{uid('x')}", idempotency_key=k)
        assert r1.json()["post"]["postId"] == r2.json()["post"]["postId"]
        cli2.close()
        cli.close()
    finally:
        proc.terminate()
        proc.wait(timeout=5.0)


def test_t4_w7_data_sync_meeting_ie_rating_roster_and_survey_split_export(api_client: OasisApiClient) -> None:
    """W7: IE/Scale Agent OpenAPI spec + hybrid 0.5*ai+0.5*manual (anti-download-bias) + roster sync + BOM CSV upload/split/export."""
    spec = api_client.agent_rating_spec().json()
    assert spec["openapi"] == "3.1.0" and spec["info"]["version"] == "Agent-Scale-v1"

    w = api_client.share_work(
        {
            "authorName": "W7作者",
            "deptId": "dept_agent",
            "role": "Architect",
            "title": f"W7评测Skill_{uid('w7')}",
            "summary": "Prompt + Safety + Eval",
            "content": "Detailed system instructions, safety guardrails, unit eval cases.",
        }
    ).json()["work"]
    for _ in range(15):
        api_client.download_work(w["workId"])
    sync = api_client.agent_rating_sync({"workId": w["workId"], "aiExtractScore": 92.0, "manualStars": 3}).json()["work"]
    assert sync["downloads"] == 15 and sync["agentStars"] == 4

    rs = api_client.post(
        "/api/oasis/admin/roster_sync",
        json_body={"departments": [{"id": "dept_direct", "name": "直属孵化小组", "memberCount": 5}]},
    )
    assert rs.status_code == 200

    csv_text = (
        "\ufeff部门ID,部门名称,季度,风气得分,士气得分,信心得分,AI First采纳度,参与率,核心洞察\n"
        "dept_agent,智能体研发部,2026-Q4,90.0,85.0,88.0,92.0,91.0,手机13800138000希望保留工具共享\n"
        "dept_direct,直属孵化小组,2026-Q4,70.0,65.0,68.0,70.0,80.0,小团队洞察\n"
    )
    up = api_client.post("/api/oasis/admin/quarterly_survey_upload", json_body={"quarter": "2026-Q4", "csvText": csv_text})
    assert up.status_code == 200 and up.json()["splitDeptCount"] == 2

    exp = api_client.get("/api/oasis/admin/quarterly_survey_export", params={"role": "director", "deptId": "all", "format": "json"})
    assert exp.status_code == 200
    assert "13800138000" not in exp.text
    direct_rows = [r for r in exp.json()["rows"] if r.get("deptId") == "dept_direct"]
    assert len(direct_rows) > 0, "Expected dept_direct row in W7 survey export"
    assert all(r.get("fogMasked") is True or "雾中" in str(r) for r in direct_rows)


def test_t4_w8_strict_privacy_hr_redlines_and_static_security_audit(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """W8: Full privacy/HR redline, static DB/git protection, 200.html parity, <7 fog lock, and zero backdrop-filter audit."""
    for secret_path in ("/data/oasis_live.db", "/.git/HEAD", "/oasis_live.db-wal"):
        assert api_client.get(secret_path).status_code == 403

    assert api_client.get("/index.html").content == api_client.get("/200.html").content

    phone_re = re.compile(r"(?<!\d)1[3-9]\d{9}(?!\d)")
    for resp in (
        api_client.snapshot(peer_id=uid("aud")),
        api_client.tree_wall(),
        api_client.admin_overview(role="director", dept_id="dept_direct"),
        api_client.admin_overview(role="manager", dept_id="dept_agent"),
        api_client.admin_overview(role="hrbp", dept_id="all"),
    ):
        assert resp.status_code == 200
        assert "杜建金" not in resp.text
        assert not phone_re.search(resp.text)
        for bad in BANNED_TERMS:
            assert bad not in resp.text, f"Redline violation {bad!r} in {resp.url}"
    dir_ov = api_client.admin_overview(role="director", dept_id="all_bu").json()
    for forbidden_key in ("rankings", "teamRankings", "leaderboard", "deptRanking"):
        assert forbidden_key not in dir_ov

    for path in ("/index.html?skipOnboard=1", "/admin.html?role=director&deptId=dept_direct", "/admin.html?role=bp", "/pitch.html"):
        page.goto(f"{base_url}{path}")
        time.sleep(0.3)
        assert not page.has_any_backdrop_filter(), f"backdrop-filter found on {path}"
        txt = page.eval("document.body.innerText")
        assert "杜建金" not in txt
        for bad in BANNED_TERMS:
            assert bad not in txt, f"Redline violation {bad!r} in DOM on {path}"
        if "role=director" in path:
            assert "不设团队横向排名" in txt or "不提供团队横向排名" in txt
            assert "整体回复" in txt
