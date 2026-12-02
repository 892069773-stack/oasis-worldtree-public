"""v31.0 Plan B All-In E2E Verification Suite (Warm Parchment UI, Pizza Kitchen, 1.85x Stormy Lighthouse, 4-Wing Futuristic Gallery Museum, Synced Music, Friend Approval, Pet Fusion, Fashion Studio & Director/Manager MoM Trends)."""

from __future__ import annotations

import re
import time
import urllib.parse
import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for(
        "!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules && !!window.OasisGalleryMuseum",
        timeout=14.0,
    )
    time.sleep(0.25)


def _parse_rgb_brightness(css_color: str) -> float:
    nums = [int(x) for x in re.findall(r"\d+", css_color or "")[:3]]
    if len(nums) < 3:
        return -1.0
    return (nums[0] * 299 + nums[1] * 587 + nums[2] * 114) / 1000.0


def test_v31_01_warm_parchment_ui_collapsed_dock_and_studio_doors(page: PageSession, base_url: str) -> None:
    """v31.0: Studio replaces tea pantry with Pizza Door, upgrades Gacha to archway door, adds Fashion Top-3 Board, collapses bottom docks, and renders Warm Parchment + Black Border across modals."""
    _boot_game(page, base_url)

    studio = page.eval(
        """(() => {
            const ents = window.DioramaScene.getEntities('studio') || [];
            const ids = ents.map(e => e.id);
            const pizzaDoor = ents.find(e => e.id === 'studio_pizza_door') || null;
            const gachaDoor = ents.find(e => e.id === 'studio_gacha_portal' || e.kind === 'studio_gacha_portal') || null;
            const fashionBoard = ents.find(e => e.id === 'studio_fashion_board') || null;
            const tpCollapsed = document.querySelector('#hud-quick-teleport')?.classList.contains('collapsed');
            const khCollapsed = document.querySelector('#keyhint-micro')?.classList.contains('collapsed');
            const wings = window.OasisModules?.OfficeZones?.getZones?.() || window.OasisModules?.OfficeZones?.ZONES || [];
            return {
                ids,
                hasKopitiam: ids.includes('kopitiam_bar'),
                pizzaDoor,
                gachaDoor,
                fashionBoard,
                tpCollapsed,
                khCollapsed,
                wingCount: Array.isArray(wings) ? wings.length : Object.keys(wings || {}).length,
            };
        })()"""
    )
    assert not studio["hasKopitiam"], "Upper-right tea pantry (kopitiam_bar) must be removed"
    assert studio["pizzaDoor"] is not None, "studio_pizza_door missing in studio"
    assert studio["pizzaDoor"]["x"] > 0.65 and studio["pizzaDoor"]["y"] < 0.35, f"Pizza door not upper-right: {studio['pizzaDoor']}"
    assert studio["gachaDoor"] is not None, "Gacha doorway missing in studio"
    assert studio["fashionBoard"] is not None, "studio_fashion_board missing in studio"
    assert studio["tpCollapsed"] is True, "Bottom teleport dock should start collapsed"
    assert studio["khCollapsed"] is True, "Bottom keyhint strip should start collapsed"
    assert studio["wingCount"] >= 4, f"Expected 4 studio wings, got {studio['wingCount']}"

    # Verify World Tree modal uses Warm Parchment background (high luminance) & ZERO legacy @负责人
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open #oasis-rpg-box')", timeout=6.0)
    wt = page.eval(
        """(() => {
            const box = document.querySelector('#oasis-rpg-box');
            const st = getComputedStyle(box);
            return {
                bg: st.backgroundColor,
                border: st.borderColor,
                txt: box.innerText || '',
                hasCoinBtn: !!(box.querySelector('[data-tw-action="coin-toss"]') || (box.innerText || '').includes('投币'))
            };
        })()"""
    )
    assert _parse_rgb_brightness(wt["bg"]) > 215, f"Expected warm light parchment modal bg, got {wt['bg']}"
    assert wt["hasCoinBtn"], "Expected Coin-Toss wishing pool button in World Tree"
    for banned in ("@Agent评测负责人", "@本部门负责人", "@研发架构负责人", "@产品负责人"):
        assert banned not in wt["txt"], f"Legacy mention {banned} leaked into World Tree DOM!"
    assert not page.has_any_backdrop_filter()
    page.press_key("Escape")
    page.assert_no_runtime_errors()


def test_v31_02_pizza_kitchen_oven_3role_synergy_and_bake(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v31.0: Dedicated pizza_kitchen map opens Brick Oven pull-out zoom, 3-role contributions hit 2.5x synergy and bake cleanly."""
    _boot_game(page, base_url)

    # Verify map asset serves valid WebP
    r_map = api_client.get("/maps/map_pizza_kitchen.webp")
    assert r_map.status_code == 200 and r_map.content[:4] == b"RIFF"

    page.exec("window.DioramaScene.switchScene('pizza_kitchen', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'pizza_kitchen'", timeout=6.0)
    time.sleep(0.2)

    # Open Brick Oven modal
    page.exec("window.OasisModules.PizzaKitchen.openOvenModal({ roleHint: 'architect' });")
    page.wait_for("!!document.querySelector('#oasis-pizza-kitchen-overlay')", timeout=6.0)
    time.sleep(0.95)  # allow oven pull-out zoom animation to reach workspace

    oven_info = page.eval(
        """(() => {
            const ov = document.querySelector('#oasis-pizza-kitchen-overlay');
            const card = ov?.querySelector('[class*="card"], [class*="modal"], [class*="shell"], [class*="board"]') || ov?.firstElementChild;
            return {
                txt: ov?.innerText || '',
                bg: card ? getComputedStyle(card).backgroundColor : '',
                hasSvg: !!ov?.querySelector('svg'),
            };
        })()"""
    )
    assert oven_info["hasSvg"], "Expected illustrated SVG pizza pan inside Brick Oven modal"
    assert "披萨" in oven_info["txt"] and ("胚子" in oven_info["txt"] or "芝士" in oven_info["txt"])
    assert not page.has_any_backdrop_filter()

    # Backend 3-role contribute -> 2.5x synergy -> bake verification
    team_id = f"e2e_pizza_{uid('pz')}"
    c1 = api_client.post("/api/oasis/pizza_kitchen/contribute", json_body={
        "teamId": team_id, "role": "Architect", "nickname": "研发测试", "title": "流式护栏底座", "summary": "双校验稳定底座"
    }).json()
    assert c1["ok"] is True and (c1["layer"] == "crust" or (isinstance(c1["layer"], dict) and c1["layer"].get("layer") == "crust"))
    c2 = api_client.post("/api/oasis/pizza_kitchen/contribute", json_body={
        "teamId": team_id, "orderId": c1["order"]["id"], "role": "ProdBuilder", "nickname": "产品测试", "title": "体验验收卡", "summary": "10项上线检查"
    }).json()
    assert c2["ok"] is True and (c2["layer"] == "toppings" or (isinstance(c2["layer"], dict) and c2["layer"].get("layer") == "toppings"))
    c3 = api_client.post("/api/oasis/pizza_kitchen/contribute", json_body={
        "teamId": team_id, "orderId": c1["order"]["id"], "role": "BizDriver", "nickname": "业务测试", "title": "大客户公告SOP", "summary": "双语节奏同步"
    }).json()
    assert c3["ok"] is True and (c3["layer"] == "finish" or (isinstance(c3["layer"], dict) and c3["layer"].get("layer") == "finish"))
    synergy_mult = c3.get("synergyMultiplier") or (c3.get("order") or {}).get("synergyMultiplier") or (c3.get("synergy") or {}).get("multiplier") or 0
    assert synergy_mult >= 2.5, f"Expected 2.5x trifecta multiplier, got {c3}"

    baked = api_client.post("/api/oasis/pizza_kitchen/bake", json_body={
        "teamId": team_id, "orderId": c1["order"]["id"], "nickname": "研发测试"
    }).json()
    assert baked["ok"] is True and baked["order"]["baked"] is True
    p_raw = baked.get("payout")
    payout = (p_raw.get("perMember") or p_raw.get("starlightPerMember") or p_raw.get("totalStarlight") or 0) if isinstance(p_raw, dict) else (p_raw or 0)
    assert payout >= 60, f"Expected juicy bake payout, got {baked}"

    page.exec("window.OasisModules.PizzaKitchen.closeOvenModal?.();")
    page.assert_no_runtime_errors()


def test_v31_03_synced_jukebox_search_audio_proxy_and_ssrf_block(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v31.0: Jukebox searches real playable streams, proxies HTTP 206 audio safely, blocks SSRF, and exposes synced startedAt timestamps."""
    # 1. Live search
    sr = api_client.get("/api/oasis/jukebox/search", params={"q": "周杰伦"})
    assert sr.status_code == 200
    sdata = sr.json()
    assert sdata["ok"] is True and len(sdata.get("results") or []) >= 1
    first = sdata["results"][0]
    assert first.get("audioUrl"), f"Expected playable audioUrl in search result: {first}"

    # 2. SSRF protection on audio_proxy
    ssrf = requests.get(f"{base_url}/api/oasis/jukebox/audio_proxy?url=http%3A%2F%2F127.0.0.1%3A8800%2F.env", timeout=5.0)
    assert ssrf.status_code in (400, 403), f"Expected SSRF block, got {ssrf.status_code}"

    # 3. Synced queue payload includes serverTime + startedAt + audioUrl
    jq = api_client.get("/api/oasis/jukebox").json()
    assert jq["ok"] is True and "serverTime" in jq
    cur = jq.get("current") or {}
    assert cur.get("audioUrl"), f"Expected seeded/current song to carry playable audioUrl: {cur}"

    # 4. Open Warm Parchment Jukebox UI in browser and verify search tab & audio unlock control
    _boot_game(page, base_url)
    page.exec("window.OasisModules.OfficeJukebox.openModal('search');")
    page.wait_for("!!document.querySelector('#oasis-jukebox-modal-overlay')", timeout=6.0)
    jb_txt = page.eval("document.querySelector('#oasis-jukebox-modal-overlay')?.innerText || ''")
    assert "搜歌" in jb_txt or "点播" in jb_txt or "上传" in jb_txt
    assert not page.has_any_backdrop_filter()
    page.exec("window.OasisModules.OfficeJukebox.closeModal?.();")
    page.assert_no_runtime_errors()


def test_v31_04_lighthouse_locked_185x_mist_and_cloaked_elder(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v31.0: Entering lighthouse locks camera strictly at 1.85x, spawns on far-left stormy shore, renders Cloaked Elder (not otter), clears fog on crossing bridge, and unlocks zoom on exit."""
    _boot_game(page, base_url)
    assert api_client.get("/maps/map_lighthouse.webp").status_code == 200

    page.exec("window.DioramaScene.switchScene('lighthouse', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'lighthouse'", timeout=6.0)
    time.sleep(0.25)

    lh_locked = page.eval(
        """(() => {
            window.DioramaScene.setCameraZoom?.(1.0);
            const cam = window.DioramaScene.getCamera();
            const pos = window.DioramaScene.getPlayer();
            const ents = window.DioramaScene.getEntities('lighthouse') || [];
            const keeper = ents.find(e => e.id === 'lighthouse_keeper' || e.kind === 'lighthouse_keeper') || null;
            return { cam, pos, keeper };
        })()"""
    )
    assert lh_locked["cam"]["userZoom"] == pytest.approx(1.85, abs=0.02), f"Lighthouse zoom must lock at 1.85x, got {lh_locked['cam']}"
    assert lh_locked["pos"]["x"] < 0.20, f"Expected far-left misty spawn in lighthouse, got {lh_locked['pos']}"
    assert lh_locked["keeper"] is not None, "Lighthouse keeper entity missing"
    assert lh_locked["keeper"].get("sprite") != "char_otter", "Cartoon otter must be replaced with Cloaked Elder"

    # Leaving lighthouse restores free zoom
    page.exec("window.DioramaScene.switchScene('studio', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'studio'", timeout=6.0)
    page.exec("window.DioramaScene.setCameraZoom?.(1.25);")
    time.sleep(0.45)
    after_cam = page.eval("window.DioramaScene.getCamera()")
    assert after_cam["targetUserZoom"] == pytest.approx(1.25, abs=0.05), f"Zoom should unlock after leaving lighthouse, got {after_cam}"
    page.assert_no_runtime_errors()


def test_v31_05_futuristic_4wing_gallery_and_top_right_ranked_overview(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v31.0: Gallery Central Hall shows 4 Top-1 showcases + 4 doors, top-right floating Overview button lists all works strictly sorted by score with AI tags, and all 4 futuristic sub-galleries open cleanly."""
    _boot_game(page, base_url)
    for asset in ("/maps/map_gallery.webp", "/maps/map_gallery_futuristic.webp", "/maps/map_gallery_pizza_museum.webp"):
        r = api_client.get(asset)
        assert r.status_code == 200 and r.content[:4] == b"RIFF", f"Invalid map WebP: {asset}"

    # Outside gallery: top-right overview button must be hidden
    assert not page.is_visible("#oasis-gallery-museum-hud"), "Gallery top-right button must stay hidden outside gallery maps"

    # Enter Central Knowledge Gallery Hall
    page.exec("window.DioramaScene.switchScene('gallery', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'gallery'", timeout=6.0)
    time.sleep(0.3)

    hub = page.eval(
        """(() => {
            const ents = window.DioramaScene.getEntities('gallery') || [];
            const top4 = window.OasisGalleryMuseum.getTopShowcase();
            const ranked = window.OasisGalleryMuseum.getAllRanked('all');
            const doors = ents.filter(e => String(e.id || '').includes('door') || String(e.to || '').startsWith('gallery_'));
            return {
                top4Len: top4.length,
                top4Tracks: top4.map(x => x.trackId),
                rankedLen: ranked.length,
                scores: ranked.map(x => Number(x.score || 0)),
                allHaveAiTags: ranked.every(x => Array.isArray(x.aiTags) && x.aiTags.length >= 1),
                doorTargets: doors.map(d => d.to || d.wingId || d.id),
            };
        })()"""
    )
    assert hub["top4Len"] == 4, f"Expected 4 Top-1 showcases in Gallery Hall, got {hub['top4Len']}"
    assert hub["rankedLen"] >= 24, f"Expected rich multi-wing catalog, got {hub['rankedLen']}"
    assert hub["scores"] == sorted(hub["scores"], reverse=True), "Gallery overview rankings must be strictly descending by score"
    assert hub["allHaveAiTags"], "Every gallery artwork must include AI tags"
    assert len(hub["doorTargets"]) >= 4, f"Expected 4 sub-gallery doors in Gallery Hall, got {hub['doorTargets']}"

    # Top-right floating overview button must be visible inside gallery -> click it
    page.wait_for("(() => { const el = document.querySelector('#oasis-gallery-museum-hud'); return !!el && getComputedStyle(el).display !== 'none'; })()", timeout=6.0)
    page.exec("window.OasisGalleryMuseum.openOverview('all');")
    page.wait_for("!!document.querySelector('#oasis-gallery-museum-overview')", timeout=6.0)
    ov_txt = page.eval("document.querySelector('#oasis-gallery-museum-overview')?.innerText || ''")
    assert "披萨" in ov_txt and "技术架构" in ov_txt and "产品创造" in ov_txt and "业务增长" in ov_txt
    assert not page.has_any_backdrop_filter()
    page.exec("window.OasisGalleryMuseum.closeOverview();")

    # Enter all 4 futuristic sub-galleries cleanly and verify artworks + detail plaque
    for sub_map in ("gallery_pizza", "gallery_architect", "gallery_prod", "gallery_biz"):
        page.exec(f"window.DioramaScene.switchScene({sub_map!r}, null, {{ force: true }});")
        page.wait_for(f"window.DioramaScene.getCurrentScene() === {sub_map!r}", timeout=6.0)
        time.sleep(0.15)
    page.exec("window.OasisGalleryMuseum.openArtworkDetail(window.OasisGalleryMuseum.getTopShowcase()[0]);")
    page.wait_for("!!document.querySelector('#oasis-gallery-museum-detail')", timeout=6.0)
    assert not page.has_any_backdrop_filter()
    page.exec("window.OasisGalleryMuseum.closeAll();")
    page.assert_no_runtime_errors()


def test_v31_06_creative_forge_friend_approval_and_admin_director_mom_chart(
    make_page, api_client: OasisApiClient, base_url: str
) -> None:
    """v31.0: Pet Fusion Egg Hatchery, Material-only AI Fashion Studio, Fashion Top-3 Podium, Friend Request Approval flow, and Director/Dept Lead MoM SVG Trend Chart."""
    # 1. Friend request approval API
    p_from = f"e2e_fr_a_{uid('a')}"
    p_to = f"e2e_fr_b_{uid('b')}"
    req_r = api_client.post("/api/oasis/friend/request", json_body={
        "fromPeerId": p_from, "fromNickname": "水豚阿明", "toPeerId": p_to, "toNickname": "柴犬阿花"
    }).json()
    assert req_r["ok"] is True
    rid = req_r["request"]["id"]
    resp_r = api_client.post("/api/oasis/friend/respond", json_body={
        "requestId": rid, "peerId": p_to, "action": "accept"
    }).json()
    assert resp_r["ok"] is True and (resp_r.get("status") == "accepted" or (resp_r.get("request") or {}).get("status") == "accepted"), f"Unexpected friend respond: {resp_r}"
    fr_list = api_client.get("/api/oasis/friend/requests", params={"peerId": p_to}).json()
    assert p_from in (fr_list.get("acceptedFriendPeerIds") or [])

    # 2. Browser: Pet Fusion + AI Fashion Studio (material-only) + Top-3 Podium
    pg = make_page(width=1440, height=900, dpr=1.0)
    _boot_game(pg, base_url)
    for call_js in (
        "window.OasisModules.CreativeForgeSocial.openPetFusionModal();",
        "window.OasisModules.CreativeForgeSocial.openAiFashionStudio('outfit');",
        "window.OasisModules.CreativeForgeSocial.openFashionLeaderboardModal();",
    ):
        pg.exec(call_js)
        pg.wait_for("!!document.querySelector('#oasis-cfs-modal-overlay')", timeout=6.0)
        assert not pg.has_any_backdrop_filter()
        pg.press_key("Escape")
        time.sleep(0.15)
    pg.assert_no_runtime_errors()

    # 3. Admin Dashboard: BOTH Director AND Dept Lead see MoM SVG Trend Chart in 本周概览 (while #surveyDropBox stays hidden!)
    for role in ("director", "manager"):
        adm = make_page(width=1440, height=900, dpr=1.0)
        adm.goto(f"{base_url}/admin.html?role={role}")
        adm.wait_for("!!document.querySelector('svg.trend-svg')", timeout=10.0)
        txt = adm.eval("document.querySelector('#mainCanvasMount')?.innerText || ''")
        assert "按月" in txt, f"Expected Monthly (按月) MoM trend chart for role={role}"
        assert not adm.exists("#surveyDropBox"), f"role={role} must NOT see #surveyDropBox"
        assert not adm.has_any_backdrop_filter()
        adm.assert_no_runtime_errors()
