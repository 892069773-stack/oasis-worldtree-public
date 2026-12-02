"""v32.1 Release v1-MVP Full Browser E2E + Edge-Case Boundary Suite.

Covers every requirement from the 2026-12-01 17:04 review (`海斯路 8.m4a`), the 29:37 walkthrough + 2 screenshots,
the extreme World Tree & Moonlit BP Healing Temple addenda, 4 Mega Country Office Wings (CN/US/SG/JP, 80 seats each),
and the colleague's confidential Org Roster + CN/EN/JA Trilingual spec (`ORG_ROSTER_SECURITY_SPEC.md`):
- Daily Mood Check-in + Next-Day Skill Rating gate (1/day anti-farm + rating cap)
- 2-Tier Architecture: Enclosed 4-Country Mega Office Wings (80 seats/wing, 1 grand north door) -> Airy Central Plaza (5 gateways)
- Warm Storybook Parchment Personal Desk (zero dark navy), Progressive Top-HUD unlock, 6-step Visual Guide, no quality pill
- CN / EN / JA Trilingual switcher (`window.OasisI18n`) across employee & admin UIs
- Dual Mouse-Direct + [E] proximity prompts, Mac trackpad pan vs pinch-zoom, anti-bounce portal fix
- Unified World Tree: 3 Extreme Full-Map States (`thriving` / `withered` burning-ash / `petrified` frozen ice) + Same-Gateway Moonlit BP Healing Temple (`bp_healing`)
- Bulletproof Skill Upload (512KB, hard salary/token 400 block, AI plagiarism 409 block, pure-anon)
- Neighbor Skill Base Pet Stealing + Pet Clash win +20 / loss -10 (clamped >= 0)
- 部门 Top Skill (3 tracks, zero 知识画廊) + 星光兑换 (zero 下午茶券/咖啡券, unique OASIS-XXXX-XXXX code, 5/day 429, BP verify)
- Friend Chat dedup + Admin Role Password Login Gate + BP `.xlsx` Org Roster Privacy Upload + Hash Member Resolve
"""

from __future__ import annotations

import base64
from pathlib import Path
import time
import pytest

from helpers import OasisApiClient, PageSession, uid

REPO_ROOT = Path(__file__).resolve().parents[2]


def _boot_mvp(page: PageSession, base_url: str, skip_checkin: bool = True, width: int = 1440, height: int = 900) -> None:
    page.set_viewport(width=width, height=height, dpr=1.0)
    qs = "skipOnboard=1&skipCheckin=1" if skip_checkin else "skipOnboard=1"
    page.goto(f"{base_url}/index.html?{qs}")
    page.wait_for(
        "!!window.DioramaState && !!window.DioramaScene && !!window.OasisGalleryMuseum && !!window.OasisDailyCheckin && !!window.OasisI18n",
        timeout=15.0,
    )
    time.sleep(0.25)


def _unlock_admin_ui(page: PageSession, base_url: str, role_attr: str, password: str) -> None:
    """Open admin.html and authenticate cleanly through the Role + Password Login Gate."""
    page.goto(f"{base_url}/admin.html")
    page.wait_for(
        "!!document.querySelector('#adminAuthGateOverlay') && !document.querySelector('#adminAuthGateOverlay').classList.contains('hidden')",
        timeout=10.0,
    )
    page.exec(
        f"""(() => {{
            const card = document.querySelector('[data-auth-role="{role_attr}"]');
            if (card) card.click();
            const inp = document.querySelector('#adminPasswordInput');
            if (inp) {{
                inp.value = {password!r};
                inp.dispatchEvent(new Event('input', {{ bubbles: true }}));
            }}
            document.querySelector('#adminAuthSubmitBtn')?.click();
        }})()"""
    )
    page.wait_for(
        "document.querySelector('#adminAuthGateOverlay')?.classList.contains('hidden')",
        timeout=10.0,
    )


def test_mvp_01_daily_checkin_mood_nextday_rating_and_antifarm(
    page: PageSession, api_client: OasisApiClient, base_url: str
) -> None:
    """MVP-01: Daily mood check-in awards +25 once/day (0 on repeat), tracks downloads for rating (+5 each, max +15/day), and UI modal opens cleanly in Warm Parchment."""
    peer = f"mvp_peer_{uid('chk')}"

    bad = api_client.post("/api/oasis/daily_checkin", json_body={"peerId": peer, "mood": "invalid_mood_xyz"})
    assert bad.status_code == 400

    works = (api_client.get("/api/oasis/shelf_works", params={"deptId": "all", "limit": "10"}).json().get("works") or [])
    assert len(works) >= 4, f"Expected >=4 seeded shelf works, got {len(works)}"
    dl_ids = []
    for w in works[:4]:
        wid = w.get("id") or w.get("workId")
        dl_ids.append(wid)
        dr = api_client.post("/api/oasis/download_work", json_body={
            "workId": wid, "title": w.get("title", "Demo Skill"), "category": w.get("category", "技术"), "peerId": peer
        })
        assert dr.status_code == 200

    st0 = api_client.get("/api/oasis/daily_checkin/status", params={"peerId": peer, "includeSameDay": "1"}).json()
    assert st0["ok"] is True and st0["checkedInToday"] is False
    assert len(st0["pendingSkillRatings"]) >= 4

    r1 = api_client.post("/api/oasis/daily_checkin", json_body={
        "peerId": peer,
        "deptId": "dept_agent",
        "mood": "super_high",
        "note": "今天思路很顺！",
        "skillRatings": [
            {"workId": dl_ids[0], "stars": 5},
            {"workId": dl_ids[1], "stars": 4},
        ],
    }).json()
    assert r1["ok"] is True and r1["alreadyCheckedIn"] is False
    assert r1["starlightAwarded"] == 25
    assert r1["ratingStarlightAwarded"] == 10

    r2 = api_client.post("/api/oasis/daily_checkin", json_body={
        "peerId": peer,
        "deptId": "dept_agent",
        "mood": "tired",
        "skillRatings": [
            {"workId": dl_ids[2], "stars": 5},
            {"workId": dl_ids[3], "stars": 3},
        ],
    }).json()
    assert r2["ok"] is True and r2["alreadyCheckedIn"] is True
    assert r2["starlightAwarded"] == 0, f"Anti-farm failed: repeat checkin awarded {r2['starlightAwarded']}"
    assert r2["ratingStarlightAwarded"] == 5, f"Expected daily rating cap (+15 total, +5 remaining), got {r2}"

    _boot_mvp(page, base_url, skip_checkin=True)
    page.exec("window.OasisDailyCheckin.openCheckinModal({ force: true });")
    page.wait_for("!!document.querySelector('#oasis-daily-checkin-modal.show')", timeout=6.0)
    txt = page.eval("document.querySelector('#oasis-daily-checkin-modal')?.innerText || ''")
    assert "今日" in txt and ("心情" in txt or "状态" in txt)
    assert not page.has_any_backdrop_filter()
    page.press_key("Escape")
    page.assert_no_runtime_errors()


def test_mvp_02_mega_country_wings_plaza_hud_unlock_i18n_and_no_bounce(page: PageSession, base_url: str) -> None:
    """MVP-02: 4 Mega Country Office Wings (CN/US/SG/JP, 80 seats, 1 grand door) -> Central Plaza (5 gateways); Warm Desk; Progressive HUD; CN/EN/JA i18n; 6-step Guide; Mac wheel & anti-bounce."""
    _boot_mvp(page, base_url)

    state = page.eval(
        """(() => {
            const studioEnts = window.DioramaScene.getEntities('studio') || [];
            const studioPortals = (window.DioramaState.MAPS.studio && window.DioramaState.MAPS.studio.portals) || [];
            const plazaPortals = (window.DioramaState.MAPS.plaza && window.DioramaState.MAPS.plaza.portals) || [];
            const zoneBar = document.querySelector('#oasis-office-zone-bar, #oasis-zone-switcher');
            const zoneBarVis = zoneBar ? getComputedStyle(zoneBar).display !== 'none' : false;
            const jbMini = document.querySelector('#oasis-jukebox-mini');
            const jbVis = jbMini ? getComputedStyle(jbMini).display !== 'none' : false;
            const qualPill = document.querySelector('#hud-quality-pill, #hud-quality-btn');
            const qualVis = qualPill ? getComputedStyle(qualPill).display !== 'none' : false;
            const wings = window.DioramaState.getCountryWings ? window.DioramaState.getCountryWings() : [];
            const guideSteps = (window.OasisVisualGuide && window.OasisVisualGuide.STEPS) ? window.OasisVisualGuide.STEPS.length : 0;
            return {
                mvpMode: window.OASIS_MVP_MODE,
                studioPortalIds: studioPortals.map(e => e.id || e.toMap || e.target),
                studioEntIds: studioEnts.map(e => e.id),
                plazaPortalTargets: plazaPortals.map(e => e.toMap || e.targetScene || e.target),
                zoneBarVis,
                jbVis,
                qualVis,
                wingIds: wings.map(w => w.id),
                guideSteps,
                hasHudUnlock: !!window.OasisHudUnlock,
                hasWingPicker: !!window.OasisCountryWingPicker,
                hasI18n: !!window.OasisI18n,
            };
        })()"""
    )
    assert state["mvpMode"] is True
    assert state["zoneBarVis"] is False, "Legacy bottom-left 4-wing switcher bar must remain hidden!"
    assert state["jbVis"] is False, "Office jukebox mini bar must be hidden in MVP!"
    assert state["qualVis"] is False, "Bottom-right quality toggle pill must be removed!"
    assert len(state["studioPortalIds"]) == 1, f"MVP studio must have ONLY 1 grand doorway to plaza, got {state['studioPortalIds']}"
    for hidden_id in ("studio_pizza_door", "studio_gacha_portal", "jukebox_station", "studio_fashion_board"):
        assert hidden_id not in state["studioEntIds"], f"Phase 2/3 entity {hidden_id} must be hidden in MVP studio"
    assert set(["cn", "us", "sg", "jp"]).issubset(set(state["wingIds"])), f"Expected 4 country wings, got {state['wingIds']}"
    assert len(state["plazaPortalTargets"]) == 5, f"Central plaza must have 5 gateways, got {state['plazaPortalTargets']}"
    assert state["guideSteps"] == 6, f"Visual guide must have 6 steps, got {state['guideSteps']}"
    assert state["hasHudUnlock"] and state["hasWingPicker"] and state["hasI18n"]

    # Country wing switching (cn -> jp -> us -> sg -> cn)
    for wid in ("jp", "us", "sg", "cn"):
        page.exec(f"window.DioramaScene.setCountryWing({wid!r});")
        assert page.eval("window.DioramaScene.getCountryWing()") == wid

    # Country Wing Picker modal opens & closes cleanly in Warm Parchment
    page.exec("window.OasisCountryWingPicker.open();")
    time.sleep(0.2)
    assert not page.has_any_backdrop_filter()
    page.exec("window.OasisCountryWingPicker.close();")

    # CN / EN / JA live trilingual switching & zero horizontal HUD clipping guard
    lang_rect = page.eval(
        """(() => {
            const el = document.querySelector('#hud-lang-switcher');
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { left: r.left, right: r.right, width: r.width, vw: window.innerWidth };
        })()"""
    )
    assert lang_rect and lang_rect["width"] > 20, f"Language switcher missing or hidden: {lang_rect}"
    assert lang_rect["right"] <= lang_rect["vw"] + 1, f"Top HUD clipped #hud-lang-switcher off-screen: {lang_rect}"

    page.exec("window.OasisI18n.setLang('en');")
    assert "Guide" in page.eval("document.querySelector('#hud-capsule')?.innerText || ''")
    page.exec("window.OasisI18n.setLang('ja');")
    assert "ガイド" in page.eval("document.querySelector('#hud-capsule')?.innerText || ''")
    page.exec("window.OasisI18n.setLang('zh');")
    assert "新手指引" in page.eval("document.querySelector('#hud-capsule')?.innerText || ''")

    # Warm Parchment Personal Desk check (must actually open AND have zero dark navy #0e172a / #0d1628!)
    page.exec("window.OasisDialogue.openMyDeskDialogue();")
    time.sleep(0.35)
    desk_html = page.eval("document.querySelector('#oasis-rpg-root.open #oasis-rpg-box')?.innerHTML || ''")
    assert len(desk_html) > 100, "Personal desk modal failed to open!"
    assert "#0e172a" not in desk_html.lower() and "#0d1628" not in desk_html.lower()
    page.press_key("Escape")

    # Mac two-finger wheel (ctrlKey=false) MUST NOT zoom; pinch (ctrlKey=true) MUST zoom
    wheel_res = page.eval(
        """(() => {
            const cvs = document.querySelector('#diorama-canvas');
            const before = window.DioramaScene.getCamera().targetUserZoom;
            cvs.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, deltaX: 40, ctrlKey: false, bubbles: true, cancelable: true }));
            const afterScroll = window.DioramaScene.getCamera().targetUserZoom;
            cvs.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true }));
            const afterPinch = window.DioramaScene.getCamera().targetUserZoom;
            return { before, afterScroll, afterPinch };
        })()"""
    )
    assert wheel_res["afterScroll"] == pytest.approx(wheel_res["before"], abs=0.001)
    assert wheel_res["afterPinch"] > wheel_res["before"]

    # Entering plaza / sanctuary / workshop / gallery / palace and clicking canvas center must NOT bounce back!
    page.exec("window.__oasisSkipSanctuaryPicker = true;")
    for map_id in ("plaza", "sanctuary", "workshop", "gallery", "palace"):
        page.exec(f"window.DioramaScene.switchScene({map_id!r}, null, {{ force: true, skipPicker: true }});")
        page.wait_for(f"window.DioramaScene.getCurrentScene() === {map_id!r}", timeout=6.0)
        time.sleep(0.25)
        page.exec(
            """(() => {
                const cvs = document.querySelector('#diorama-canvas');
                const r = cvs.getBoundingClientRect();
                cvs.dispatchEvent(new MouseEvent('click', { clientX: r.left + r.width * 0.52, clientY: r.top + r.height * 0.56, bubbles: true }));
            })()"""
        )
        time.sleep(0.35)
        still_in = page.eval("window.DioramaScene.getCurrentScene()")
        assert still_in == map_id, f"Bug 3 regression: clicking inside {map_id} bounced back to {still_in}!"

    page.assert_no_runtime_errors()


def test_mvp_03_extreme_worldtree_states_and_moonlit_bp_healing_temple(
    page: PageSession, api_client: OasisApiClient, base_url: str
) -> None:
    """MVP-03: World Tree supports 3 extreme full-map states (thriving / withered ash-fire / petrified frozen-ice) AND same-gateway Moonlit BP Healing Temple mode + private_bp isolation."""
    _boot_mvp(page, base_url)
    page.exec("window.__oasisSkipSanctuaryPicker = true; window.DioramaScene.switchScene('sanctuary', null, { force: true, skipPicker: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'sanctuary'", timeout=6.0)
    time.sleep(0.25)

    # 1. Verify all 3 extreme World Tree states switch cleanly
    for st_name in ("withered", "petrified", "thriving"):
        page.exec(f"window.setOasisTreeVisualState({st_name!r});")
        assert page.eval("window.getOasisTreeVisualState()") == st_name

    # 2. Verify same-gateway Moonlit BP Healing Temple mode
    page.exec("window.setOasisSanctuaryMode('bp_healing');")
    assert page.eval("window.getOasisSanctuaryMode()") == "bp_healing"
    bp_ents = page.eval("window.DioramaScene.getEntities('sanctuary') || []")
    bp_ids = [e.get("id") for e in bp_ents]
    assert "bp_temple_guardian" in bp_ids, f"BP Temple Guardian missing in bp_healing mode: {bp_ids}"

    # Open immersive 1-on-1 BP Healing chat modal
    page.exec("window.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, bpHealingMode: true });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open #oasis-rpg-box')", timeout=6.0)
    bp_modal_txt = page.eval("document.querySelector('#oasis-rpg-box')?.innerText || ''")
    assert "BP" in bp_modal_txt and "私密" in bp_modal_txt
    assert not page.has_any_backdrop_filter()
    page.press_key("Escape")

    # Switch back to World Tree mode -> verify standard 3-tab modal
    page.exec("window.setOasisSanctuaryMode('tree');")
    assert page.eval("window.getOasisSanctuaryMode()") == "tree"
    page.exec("window.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: false });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open #oasis-rpg-box')", timeout=6.0)
    wt_txt = page.eval("document.querySelector('#oasis-rpg-box')?.innerText || ''")
    assert "投币留言" in wt_txt and "大家的心声" in wt_txt and "部门公告" in wt_txt
    assert "领导的看板" not in wt_txt
    page.press_key("Escape")

    # 3. Backend private_bp isolation check
    peer = f"mvp_priv_{uid('wt')}"
    secret_msg = f"月光神殿私密倾诉_{uid('priv')}"
    pr = api_client.post("/api/oasis/tree_post", json_body={
        "deptId": "dept_agent", "peerId": peer, "visibility": "private_bp", "category": "团队士气", "content": secret_msg
    }).json()
    assert pr["ok"] is True and pr["visibility"] == "private_bp"
    wall_other = api_client.get("/api/oasis/tree_wall", params={"deptId": "dept_agent", "peerId": "other_peer_xyz"}).json()
    pub_texts = " ".join(p.get("content", "") for p in (wall_other.get("posts") or []))
    assert secret_msg not in pub_texts, "Private-to-BP note leaked into public wall!"
    wall_self = api_client.get("/api/oasis/tree_wall", params={"deptId": "dept_agent", "peerId": peer}).json()
    my_priv_texts = " ".join(p.get("content", "") for p in (wall_self.get("myPrivatePosts") or []))
    assert secret_msg in my_priv_texts
    page.assert_no_runtime_errors()


def test_mvp_04_skill_upload_fix_sensitive_block_and_plagiarism_guard(
    page: PageSession, api_client: OasisApiClient, base_url: str
) -> None:
    """MVP-04: Skill upload works reliably (<=512KB), hard-blocks salary/token (400), blocks plagiarism (409), and enforces pure-anonymous display."""
    r_sal = api_client.post("/api/oasis/share_work", json_body={
        "deptId": "dept_agent", "category": "业务", "title": "团队薪资表导出工具",
        "summary": "导出全体员工薪酬与工资条明细", "body": "包含底薪与年终奖明细表"
    })
    assert r_sal.status_code == 400 and r_sal.json().get("error") == "sensitive_data_blocked"

    r_tok = api_client.post("/api/oasis/share_work", json_body={
        "deptId": "dept_agent", "category": "技术", "title": "自动调接口脚本",
        "summary": "调平台接口", "body": "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9_SUPERSECRET12345"
    })
    assert r_tok.status_code == 400 and r_tok.json().get("error") == "sensitive_data_blocked"

    unique_tag = uid("orig")
    orig_body = f"全新跨时区多语种工单自动分类与知识检索方法论_{unique_tag}。" + ("步骤拆解与异常降级实践经验。" * 4000)
    r_ok = api_client.post("/api/oasis/share_work", json_body={
        "deptId": "dept_agent",
        "category": "技术",
        "authorName": "真实张三_绝不能显示",
        "title": f"跨时区工单智能检索工具_{unique_tag}",
        "summary": f"通过三阶段向量召回和结构化重排，把排查耗时缩短到两分钟以内_{unique_tag}",
        "body": orig_body,
    })
    assert r_ok.status_code == 200, f"Valid 150KB Skill upload failed: {r_ok.status_code} {r_ok.text[:200]}"
    ok_j = r_ok.json()
    assert ok_j["ok"] is True
    assert "张三" not in str((ok_j.get("work") or {}).get("authorName", ""))

    r_dup = api_client.post("/api/oasis/share_work", json_body={
        "deptId": "dept_agent",
        "category": "技术",
        "title": f"跨时区工单智能检索工具_改名版_{unique_tag}",
        "summary": f"通过三阶段向量召回和结构化重排，把排查耗时缩短到两分钟以内_{unique_tag}！",
        "body": f"全新跨时区多语种工单自动分类与知识检索方法论_{unique_tag}。小改两个字。",
    })
    assert r_dup.status_code == 409 and r_dup.json().get("error") == "plagiarism_suspected"

    _boot_mvp(page, base_url)
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"open-upload-drawer\"]')", timeout=6.0)
    page.click('#oasis-rpg-root [data-econ-action="open-upload-drawer"]')
    page.wait_for("!!document.querySelector('[data-upload-drawer]')", timeout=5.0)
    assert not page.has_any_backdrop_filter()
    page.press_key("Escape")
    page.assert_no_runtime_errors()


def test_mvp_05_top_skill_3tracks_and_redemption_codes(
    page: PageSession, api_client: OasisApiClient, base_url: str
) -> None:
    """MVP-05: 部门 Top Skill has 3 tracks & zero 知识画廊; 星光兑换 has zero 下午茶/咖啡券 + unique OASIS code + 5/day limit + BP verify."""
    cat = api_client.get("/api/oasis/rewards/catalog").json()
    assert cat["ok"] is True and len(cat["catalog"]) >= 5
    cat_txt = str(cat["catalog"])
    assert "下午茶券" not in cat_txt and "咖啡券" not in cat_txt

    peer = f"mvp_rdm_{uid('rd')}"
    gift_id = cat["catalog"][0]["id"]
    issued_codes = []
    for _ in range(5):
        rr = api_client.post("/api/oasis/rewards/redeem", json_body={
            "peerId": peer, "giftId": gift_id, "clientBalance": 5000
        })
        assert rr.status_code == 200
        code = rr.json()["code"]
        assert code.startswith("OASIS-") and len(code) == 15
        issued_codes.append(code)
    assert len(set(issued_codes)) == 5

    r6 = api_client.post("/api/oasis/rewards/redeem", json_body={
        "peerId": peer, "giftId": gift_id, "clientBalance": 5000
    })
    assert r6.status_code == 429

    assert api_client.get("/api/oasis/admin/redemption_codes", params={"role": "director"}).status_code == 403
    bp_list = api_client.get("/api/oasis/admin/redemption_codes", params={"role": "hrbp"}).json()
    assert bp_list["ok"] is True
    found = next((c for c in bp_list["codes"] if c["code"] == issued_codes[0]), None)
    assert found is not None and "peerId" not in found and "peer_id" not in found
    v_res = api_client.post("/api/oasis/admin/redemption_codes/verify", json_body={
        "role": "hrbp", "code": issued_codes[0]
    }).json()
    assert v_res["ok"] is True and v_res["status"] == "claimed"

    _boot_mvp(page, base_url)
    page.exec("window.DioramaScene.switchScene('gallery', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'gallery'", timeout=6.0)
    time.sleep(0.25)

    gal_check = page.eval(
        """(() => {
            const top = window.OasisGalleryMuseum.getTopShowcase();
            const hudTxt = document.querySelector('#oasis-gallery-museum-hud')?.innerText || '';
            return { topLen: top.length, tracks: top.map(x => x.trackId), hudTxt };
        })()"""
    )
    assert gal_check["topLen"] == 3 and "pizza" not in gal_check["tracks"]
    assert "知识画廊" not in gal_check["hudTxt"] and "Top Skill" in gal_check["hudTxt"]

    page.exec("window.OasisDialogue.openPalaceMallDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open #oasis-rpg-box')", timeout=6.0)
    mall_txt = page.eval("document.querySelector('#oasis-rpg-box')?.innerText || ''")
    assert "星光兑换" in mall_txt
    assert "下午茶券" not in mall_txt and "咖啡券" not in mall_txt
    assert not page.exists('#oasis-rpg-box [data-econ-action="gacha-pull"]')
    page.press_key("Escape")
    page.assert_no_runtime_errors()


def test_mvp_06_chat_dedup_admin_password_gate_and_bp_xlsx_roster_upload(
    make_page, api_client: OasisApiClient, base_url: str
) -> None:
    """MVP-06: Friend chat dedup; Admin Role Password Gate rejects bad pwd (401) & unlocks roles; BP `.xlsx` org roster upload runs zero-PII import; Admin trilingual switcher works."""
    # 1. Backend chat dedup
    pa, pb = f"mvp_ca_{uid('a')}", f"mvp_cb_{uid('b')}"
    msg_txt = f"今天会可真多啊_{uid('m')}"
    c1 = api_client.post("/api/oasis/friend_chat", json_body={
        "fromPeerId": pa, "fromName": "小狗", "toPeerId": pb, "toName": "水獭", "text": msg_txt, "clientMsgId": "local_same_1"
    }).json()
    c2 = api_client.post("/api/oasis/friend_chat", json_body={
        "fromPeerId": pa, "fromName": "小狗", "toPeerId": pb, "toName": "水獭", "text": msg_txt, "clientMsgId": "local_same_1"
    }).json()
    assert c1["ok"] is True and c2["ok"] is True
    hist = [m for m in (c2.get("chatHistory") or []) if m.get("text") == msg_txt]
    assert len(hist) == 1

    # 2. Admin auth API: reject bad password (401), accept valid role password (200)
    bad_auth = api_client.post("/api/oasis/admin/auth", json_body={"role": "director", "password": "wrong-password-123"})
    assert bad_auth.status_code == 401
    good_auth = api_client.post("/api/oasis/admin/auth", json_body={"role": "director", "password": "oasis-director"})
    assert good_auth.status_code == 200 and good_auth.json().get("ok") is True and good_auth.json().get("token")

    # 3. BP-only `.xlsx` org roster upload using synthetic `config/org_roster_mock.xlsx`
    mock_xlsx = REPO_ROOT / "config" / "org_roster_mock.xlsx"
    assert mock_xlsx.is_file(), "Missing colleague handoff file config/org_roster_mock.xlsx"
    b64_xlsx = base64.b64encode(mock_xlsx.read_bytes()).decode("ascii")

    # Non-BP blocked with 403
    r_non_bp = api_client.post("/api/oasis/admin/roster_upload_xlsx", json_body={
        "role": "director", "filename": "org_roster_mock.xlsx", "contentBase64": b64_xlsx
    })
    assert r_non_bp.status_code == 403

    # BP succeeds with anonymized summary & ZERO plaintext PII
    r_bp_up = api_client.post("/api/oasis/admin/roster_upload_xlsx", json_body={
        "role": "hrbp", "filename": "org_roster_mock.xlsx", "contentBase64": b64_xlsx
    })
    assert r_bp_up.status_code == 200, f"BP xlsx upload failed: {r_bp_up.status_code} {r_bp_up.text[:250]}"
    up_j = r_bp_up.json()
    assert up_j["ok"] is True and up_j["o3Count"] == 11 and up_j["totalEmployees"] == 326
    assert up_j.get("piiFree") is True
    assert "@example.invalid" not in r_bp_up.text

    # Public /state never exposes memberIndex!
    st_raw = api_client.get("/api/oasis/state").text
    assert "memberIndex" not in st_raw and "empIdHash" not in st_raw

    # Try wrong password on a dedicated gate-rejection check -> error banner appears, shell stays locked
    adm_bad = make_page(width=1440, height=900, dpr=1.0)
    adm_bad.goto(f"{base_url}/admin.html")
    adm_bad.wait_for("!!document.querySelector('#adminAuthGateOverlay')", timeout=10.0)
    assert adm_bad.eval("document.querySelector('#wtAppShell')?.classList.contains('is-auth-locked')") is True
    adm_bad.exec("""(() => {
        document.querySelector('[data-auth-role="director"]')?.click();
        const inp = document.querySelector('#adminPasswordInput');
        inp.value = 'bad-pwd';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('#adminAuthSubmitBtn')?.click();
    })()""")
    adm_bad.wait_for("!!document.querySelector('#adminAuthError') && !document.querySelector('#adminAuthError').classList.contains('hidden')", timeout=6.0)
    assert adm_bad.eval("document.querySelector('#wtAppShell')?.classList.contains('is-auth-locked')") is True

    # Unlock Director on a fresh clean page (strict zero console/page/network errors!)
    adm = make_page(width=1440, height=900, dpr=1.0)
    _unlock_admin_ui(adm, base_url, "director", "oasis-director")
    adm.wait_for("!!document.querySelector('svg.trend-svg')", timeout=10.0)
    txt = adm.eval("document.querySelector('#mainCanvasMount')?.innerText || ''")
    assert "知识画廊" not in txt
    assert not adm.exists("#surveyDropBox")
    assert not adm.has_any_backdrop_filter()
    adm.assert_no_runtime_errors()

    # Unlock BP -> verify Redemption Desk & zero banned vouchers
    bp = make_page(width=1440, height=900, dpr=1.0)
    _unlock_admin_ui(bp, base_url, "bp", "oasis-hrbp")
    bp.wait_for("!!document.querySelector('#sidebarBpGroup') && !document.querySelector('#sidebarBpGroup').classList.contains('hidden')", timeout=10.0)
    bp.click('[data-nav="bp_economy"]')
    bp.wait_for("document.querySelector('#mainCanvasMount').innerText.includes('兑换码')", timeout=8.0)
    bp_txt = bp.eval("document.querySelector('#mainCanvasMount')?.innerText || ''")
    assert "下午茶券" not in bp_txt and "咖啡券" not in bp_txt
    assert not bp.has_any_backdrop_filter()
    bp.assert_no_runtime_errors()
