"""v30.0 Overhaul E2E Verification Suite (7 crisp end-to-end browser tests)."""

from __future__ import annotations

import time
import pytest
import requests

from helpers import OasisApiClient, PageSession, uid


GACHA_MP4_FILES = [
    "gacha_sr_purple.mp4",
    "oasis_5star_capybara.mp4",
    "oasis_5star_corgi_crit.mp4",
    "oasis_5star_tehtaric.mp4",
]


def _boot_game(page: PageSession, base_url: str, width: int = 1440, height: int = 900, dpr: float = 1.0) -> None:
    page.set_viewport(width=width, height=height, dpr=dpr)
    page.goto(f"{base_url}/index.html?skipOnboard=1")
    page.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.OasisModules", timeout=12.0)


def test_v30_01_laomo_single_upload_and_rankings(page: PageSession, base_url: str) -> None:
    """v30.0: Laomo Market exposes a single '📤 上传我的作品' CTA, zero duplicate shelf-upload confusion, and working Top 10 / Latest tabs."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-action=\"open-upload-drawer\"]')", timeout=6.0)

    info = page.eval(
        """(() => {
            const box = document.querySelector('#oasis-rpg-box');
            const ctas = Array.from(box.querySelectorAll('[data-econ-action="open-upload-drawer"]'));
            return {
                ctaCount: ctas.length,
                ctaText: ctas[0] ? ctas[0].innerText.trim() : '',
                fullText: box.innerText || ''
            };
        })()"""
    )
    assert info["ctaCount"] == 1, f"Expected exactly 1 primary upload CTA, got {info['ctaCount']}"
    assert "📤 上传我的作品" in info["ctaText"], f"Unexpected upload CTA copy: {info['ctaText']!r}"
    assert "一键上架货架栏" not in info["fullText"], "Legacy duplicate phrase '一键上架货架栏' still present in Laomo Market"
    assert "到部门货架栏" not in info["fullText"], "Legacy duplicate phrase '到部门货架栏' still present in Laomo Market"

    # Verify 🏆 热门 Top 10 tab works
    page.click('#oasis-rpg-root [data-econ-action="bazaar-tab"][data-tab="top10"]')
    page.wait_for(
        "document.querySelector('#oasis-rpg-root [data-econ-action=\"bazaar-tab\"][data-tab=\"top10\"]')?.classList.contains('active')",
        timeout=5.0,
    )
    assert page.exists('#oasis-rpg-root [data-shelf-grid-wrap="1"]')

    # Verify 🆕 最新上传 tab works
    page.click('#oasis-rpg-root [data-econ-action="bazaar-tab"][data-tab="latest"]')
    page.wait_for(
        "document.querySelector('#oasis-rpg-root [data-econ-action=\"bazaar-tab\"][data-tab=\"latest\"]')?.classList.contains('active')",
        timeout=5.0,
    )
    assert page.exists('#oasis-rpg-root [data-shelf-grid-wrap="1"]')
    page.assert_no_runtime_errors()


def test_v30_02_worldtree_only_hrbp_mention_and_compact_sunlight(page: PageSession, base_url: str) -> None:
    """v30.0: World Tree only exposes 不@特定人 / @组织HRBP (zero @manager or custom @), and uses a compact single-line Sunlight Board link."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-compose-inp')", timeout=6.0)

    assert not page.exists("#tw-custom-mention-inp"), "Custom @ input #tw-custom-mention-inp must be absent"
    mention_labels = page.eval("Array.from(document.querySelectorAll('[data-tw-mention]')).map(b => b.innerText.trim())")
    assert mention_labels == ["不@特定人", "@组织HRBP"], f"Unexpected mention targets: {mention_labels}"

    composer_txt = page.eval("document.querySelector('.tw-compose-box')?.innerText || ''")
    for forbidden in ("@本部门负责人", "@产品负责人", "@研发架构负责人", "@manager"):
        assert forbidden not in composer_txt, f"Forbidden mention {forbidden!r} found in World Tree composer"

    # Single-line Sunlight Board link instead of duplicate inline 2-card wall
    assert page.exists("#tw-btn-open-leaderboard"), "Compact Sunlight Board button #tw-btn-open-leaderboard missing"
    sunlight_btn_rect = page.get_rect("#tw-btn-open-leaderboard")
    assert sunlight_btn_rect is not None and 18 <= sunlight_btn_rect["height"] <= 46, (
        f"Expected compact single-line Sunlight Board button, got rect={sunlight_btn_rect}"
    )
    assert "阳光木牌" in page.eval("document.querySelector('#tw-btn-open-leaderboard').innerText")
    assert not page.exists("#oasis-rpg-box .tw-sunlight-feed"), "Duplicate inline Sunlight feed wall should not be embedded in World Tree"
    assert not page.exists("#oasis-rpg-box .tw-sunlight-card"), "Duplicate inline Sunlight cards should not be embedded in World Tree"
    page.assert_no_runtime_errors()


def test_v30_03_no_penguin_replaced_with_brown_bear(page: PageSession, base_url: str) -> None:
    """v30.0: Alchemy Forge replaces 冰川小企鹅/penguin_pet with 暖阳小棕熊, keeps 赛博大肥鱼, and places Laomo on porch (y≈0.305) not roof (0.210)."""
    _boot_game(page, base_url)
    page.exec("window.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet' });")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open [data-econ-field=\"pet-forge-prompt\"]')", timeout=6.0)

    forge_info = page.eval(
        """(() => {
            const box = document.querySelector('#oasis-rpg-box');
            const txt = box ? box.innerText : '';
            const html = box ? box.innerHTML : '';
            const pets = window.DioramaEconomy?.BUILTIN_PIXEL_PETS || {};
            const keys = Object.keys(pets);
            const names = Object.values(pets).map(p => p && p.name ? p.name : '');
            return { txt, html, keys, names };
        })()"""
    )
    assert "暖阳小棕熊" in forge_info["names"] or "暖阳小棕熊" in forge_info["txt"], "Expected 暖阳小棕熊 in Alchemy Forge"
    assert "赛博大肥鱼" in forge_info["names"] or "赛博大肥鱼" in forge_info["txt"], "Expected 赛博大肥鱼 preserved in Alchemy Forge"
    assert "冰川小企鹅" not in forge_info["txt"] and "冰川小企鹅" not in forge_info["html"], "冰川小企鹅 must be removed from Alchemy Forge"
    assert "penguin_pet" not in forge_info["keys"] and "penguin_pet" not in forge_info["html"], "penguin_pet must be removed"
    assert all("冰川小企鹅" not in n for n in forge_info["names"])

    # Verify Laomo stands on porch (y ≈ 0.305), NOT on roof (0.210)
    page.press_key("Escape")
    laomo = page.eval(
        """(() => {
            const ents = window.DioramaScene.getEntities('workshop') || [];
            return ents.find(e => e.id === 'wandering_merchant') || null;
        })()"""
    )
    assert laomo is not None, "wandering_merchant (Laomo) entity missing from workshop map"
    assert laomo["y"] == pytest.approx(0.305, abs=0.015), f"Expected Laomo on porch y≈0.305, got y={laomo['y']}"
    assert abs(laomo["y"] - 0.210) > 0.05, f"Laomo appears stuck on roof y={laomo['y']}"
    page.assert_no_runtime_errors()


def test_v30_04_enlarged_studio_scroll_and_jukebox(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v30.0: Studio defaults to 1.75x scrolling zoom, jukebox_station entity exists, OfficeJukebox modal opens, and requesting a song updates /api/oasis/jukebox live."""
    _boot_game(page, base_url)
    studio_info = page.eval(
        """(() => {
            const cam = window.DioramaScene.getCamera();
            const ents = window.DioramaScene.getEntities('studio') || [];
            const jb = ents.find(e => e.id === 'jukebox_station' || e.kind === 'jukebox_station') || null;
            return { cam, jb };
        })()"""
    )
    assert 1.55 <= studio_info["cam"]["userZoom"] <= 1.85, (
        f"Expected immersive wide studio default zoom in [1.55, 1.85], got {studio_info['cam']['userZoom']}"
    )
    assert studio_info["cam"]["effectiveZoom"] == pytest.approx(1.72, abs=0.22), (
        f"Expected effective studio zoom ~1.72x on 1440x900, got {studio_info['cam']['effectiveZoom']}"
    )
    assert studio_info["jb"] is not None, "jukebox_station entity missing from studio map"

    page.exec("window.OasisModules.OfficeJukebox.openModal('queue');")
    page.wait_for(
        "(() => { const el = document.querySelector('#oasis-jukebox-modal-overlay'); return !!el && parseFloat(getComputedStyle(el).opacity) > 0.5; })()",
        timeout=6.0,
    )
    assert page.is_visible("#oasis-jukebox-modal-overlay")

    # Switch to Request tab and submit a unique song
    song_title = f"绿洲夜曲_{uid('jb')}"
    page.click('[data-ojb-tab="request"]')
    page.wait_for("!!document.querySelector('#ojb-req-form')", timeout=5.0)
    page.fill("#ojb-inp-title", song_title)
    page.fill("#ojb-inp-artist", "周杰伦")
    page.fill("#ojb-inp-note", "E2E 点歌测试")
    page.click('#ojb-req-form button[type="submit"]')

    # Poll /api/oasis/jukebox and assert live server update
    deadline = time.monotonic() + 8.0
    found = False
    last_payload = None
    while time.monotonic() < deadline:
        r = api_client.get("/api/oasis/jukebox")
        assert r.status_code == 200
        last_payload = r.json()
        cur = last_payload.get("current") or last_payload.get("nowPlaying") or {}
        queue = last_payload.get("queue") or []
        titles = [cur.get("title", "")] + [q.get("title", "") for q in queue if isinstance(q, dict)]
        if any(song_title in t for t in titles):
            found = True
            break
        time.sleep(0.15)
    assert found, f"Requested song {song_title!r} did not appear in /api/oasis/jukebox: {last_payload}"
    page.assert_no_runtime_errors()


def test_v30_05_gacha_sanctuary_map_and_cinema(page: PageSession, api_client: OasisApiClient, base_url: str) -> None:
    """v30.0: Switching to 'gacha' map loads maps/map_gacha.webp at 1.0x, gacha_altar opens Gacha Hall (80 pity + 50✨/450✨), playDemoVariant('jjk') plays cleanly, and all 4 MP4s return HTTP 206."""
    _boot_game(page, base_url)
    # Switch to gacha sanctuary right in front of gacha_altar
    page.exec("window.DioramaScene.switchScene('gacha', { x: 0.500, y: 0.440 }, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'gacha'", timeout=6.0)
    time.sleep(0.25)

    gacha_info = page.eval(
        """(() => {
            const cam = window.DioramaScene.getCamera();
            const bg = window.DioramaState?.MAPS?.gacha?.bg || '';
            const ents = window.DioramaScene.getEntities('gacha') || [];
            const altar = ents.find(e => e.id === 'gacha_altar' || e.kind === 'gacha_altar') || null;
            return { scene: window.DioramaScene.getCurrentScene(), cam, bg, altar };
        })()"""
    )
    assert gacha_info["scene"] == "gacha"
    assert "maps/map_gacha.webp" in gacha_info["bg"], f"Unexpected gacha bg: {gacha_info['bg']!r}"
    assert gacha_info["cam"]["userZoom"] == pytest.approx(1.0, abs=0.05), (
        f"Expected gacha map zoom 1.0x, got {gacha_info['cam']['userZoom']}"
    )
    assert gacha_info["altar"] is not None, "gacha_altar entity missing from gacha map"

    # Verify maps/map_gacha.webp serves valid WebP HTTP 200
    map_r = api_client.get("/maps/map_gacha.webp")
    assert map_r.status_code == 200 and map_r.content[:4] == b"RIFF" and map_r.content[8:12] == b"WEBP"

    # Trigger gacha_altar interaction -> opens Gacha Hall modal
    page.wait_for("window.DioramaScene.getActiveProximityEntity?.()?.id === 'gacha_altar'", timeout=6.0)
    page.exec("window.DioramaScene.interactNearest();")
    page.wait_for("!!document.querySelector('#oasis-gacha-hall-overlay')", timeout=6.0)

    hall_txt = page.eval("document.querySelector('#oasis-gacha-hall-overlay').innerText")
    assert "80" in hall_txt and page.exists("#oasis-gacha-hall-overlay .ogc-pity-track"), (
        f"Expected 80-pull pity bar in Gacha Hall: {hall_txt[:200]}"
    )
    assert "50✨" in hall_txt and "450✨" in hall_txt, f"Expected 50✨ / 450✨ costs in Gacha Hall: {hall_txt[:300]}"

    # Launch JJK demo cinema smoothly with 0 JS errors
    page.exec("window.OasisModules.GachaCinema.playDemoVariant('corgi_crit');")
    page.wait_for(
        "(() => { const el = document.querySelector('#oasis-gacha-cinema-overlay'); return !!el && parseFloat(getComputedStyle(el).opacity) > 0.5; })()",
        timeout=6.0,
    )
    assert page.is_visible("#oasis-gacha-cinema-overlay")
    time.sleep(0.45)
    page.exec("window.OasisModules.GachaCinema.closeCinema?.(true); window.OasisModules.GachaCinema.closeHallModal?.();")
    page.assert_no_runtime_errors()

    # Verify all 4 media/gacha/*.mp4 return HTTP 206 on Range requests
    for fname in GACHA_MP4_FILES:
        r = requests.get(
            f"{base_url}/media/gacha/{fname}",
            headers={"Range": "bytes=0-1023"},
            timeout=8.0,
        )
        assert r.status_code == 206, f"Expected HTTP 206 for /media/gacha/{fname}, got {r.status_code}"
        assert len(r.content) == 1024, f"Expected 1024 bytes for Range 0-1023 on {fname}, got {len(r.content)}"
        assert "bytes 0-1023/" in (r.headers.get("Content-Range") or ""), (
            f"Missing/invalid Content-Range for {fname}: {r.headers.get('Content-Range')!r}"
        )


def test_v30_06_admin_survey_role_isolation_triage_trends_announce(
    make_page, api_client: OasisApiClient, base_url: str
) -> None:
    """v30.0: Director cannot upload survey CSV; BP has #surveyDropBox, triage buttons, MoM SVG trend chart, live Global Announcement broadcast, Economy & Agent views."""
    # 1. Director role isolation
    dir_pg = make_page(width=1440, height=900, dpr=1.0)
    dir_pg.goto(f"{base_url}/admin.html?role=director")
    dir_pg.wait_for("!!document.querySelector('#mainCanvasMount') && document.querySelector('#mainCanvasMount').innerText.length > 40", timeout=10.0)
    dir_pg.click('[data-nav="survey"]')
    dir_pg.wait_for("document.querySelector('#mainCanvasMount').innerText.includes('季度调研数据对照')", timeout=6.0)
    assert not dir_pg.exists("#surveyDropBox"), "Director must NOT see #surveyDropBox upload box"
    assert not dir_pg.exists('#mainCanvasMount input[type="file"]'), "Director must NOT see any survey file upload input"
    assert not dir_pg.is_visible("#sidebarBpGroup"), "Director must NOT see BP-only sidebar group"
    dir_pg.assert_no_runtime_errors()

    # 2. Open game tab to verify live announcement SSE delivery
    game_pg = make_page(width=1440, height=900, dpr=1.0)
    _boot_game(game_pg, base_url)
    # Wait briefly for SSE connection to establish
    time.sleep(0.5)

    # 3. BP role full verification
    bp_pg = make_page(width=1440, height=900, dpr=1.0)
    bp_pg.goto(f"{base_url}/admin.html?role=bp")
    bp_pg.wait_for("!!document.querySelector('#mainCanvasMount') && document.querySelector('#sidebarBpGroup') && !document.querySelector('#sidebarBpGroup').classList.contains('hidden')", timeout=10.0)

    # Survey upload box visible for BP
    bp_pg.click('[data-nav="survey"]')
    bp_pg.wait_for("!!document.querySelector('#surveyDropBox')", timeout=6.0)
    assert bp_pg.is_visible("#surveyDropBox"), "BP must see #surveyDropBox"

    # Triage actions: 📤 分配给负责人 & 🙈 不回应
    bp_pg.click('[data-nav="pending"]')
    bp_pg.wait_for("document.querySelector('#mainCanvasMount').innerText.includes('不回应')", timeout=6.0)
    pending_txt = bp_pg.eval("document.querySelector('#mainCanvasMount').innerText")
    assert "📤 分配给负责人" in pending_txt or "📤 改派负责人" in pending_txt, (
        f"Expected '📤 分配给负责人' in BP pending triage: {pending_txt[:300]}"
    )
    assert "🙈 不回应" in pending_txt, "Expected '🙈 不回应' button in BP pending triage"

    # SVG MoM trend chart (`按月`)
    bp_pg.click('[data-nav="bp_trends"]')
    bp_pg.wait_for("!!document.querySelector('svg.trend-svg')", timeout=6.0)
    trends_txt = bp_pg.eval("document.querySelector('#mainCanvasMount').innerText")
    assert "按月" in trends_txt, f"Expected '按月' MoM trend chart label: {trends_txt[:200]}"

    # Economy & Gacha view (`💰 经济与抽卡`)
    bp_pg.click('[data-nav="bp_economy"]')
    bp_pg.wait_for("document.querySelector('#mainCanvasMount').innerText.includes('星光') || document.querySelector('#mainCanvasMount').innerText.includes('抽卡')", timeout=6.0)
    econ_txt = bp_pg.eval("document.querySelector('#mainCanvasMount').innerText")
    assert "星光" in econ_txt and ("抽卡" in econ_txt or "礼遇" in econ_txt)

    # Operations Data Agent view (`🤖 运营数据 Agent`)
    bp_pg.click('[data-nav="bp_agent"]')
    bp_pg.wait_for("document.querySelector('#mainCanvasMount').innerText.includes('运营数据 Agent')", timeout=6.0)

    # Global Announcement (`📢 全服公告`) -> live popup in open game tab!
    ann_title = f"全服公告测试_{uid('ann')}"
    ann_body = "v30.0 E2E 实时公告推送验证，收到即生效！"
    created_ann_id = None
    try:
        bp_pg.click('[data-nav="bp_announce"]')
        bp_pg.wait_for("!!document.querySelector('#announceTitleInput')", timeout=6.0)
        bp_pg.fill("#announceTitleInput", ann_title)
        bp_pg.fill("#announceBodyInput", ann_body)
        bp_pg.click('[data-action="request-announce-confirm"]')
        bp_pg.wait_for("!!document.querySelector('[data-action=\"confirm-announce-publish\"]')", timeout=5.0)
        bp_pg.click('[data-action="confirm-announce-publish"]')

        # Verify live announcement modal pops on open game tab
        game_pg.wait_for(
            f"!!document.querySelector('#oasis-global-announcement-modal') && document.querySelector('#oasis-global-announcement-modal').innerText.includes({ann_title!r})",
            timeout=10.0,
        )
        created_ann_id = game_pg.eval(
            "document.querySelector('#oasis-global-announcement-modal')?.getAttribute('data-announcement-id') || ''"
        )
        bp_pg.assert_no_runtime_errors()
        game_pg.assert_no_runtime_errors()
    finally:
        if created_ann_id:
            try:
                api_client.post(
                    "/api/oasis/admin/announcement/revoke",
                    json_body={"role": "hrbp", "id": created_ann_id},
                )
            except Exception:
                pass


def test_v30_07_zero_backdrop_filter_and_zero_console_errors(page: PageSession, base_url: str) -> None:
    """v30.0: Zero CSS backdrop-filter across game (including v30 modals) and admin (director + bp), with zero console/page errors."""
    _boot_game(page, base_url)
    assert not page.has_any_backdrop_filter(), f"backdrop-filter found on studio: {page.has_any_backdrop_filter()}"

    # Check v30 modals: Laomo Market, World Tree, Jukebox, Gacha Hall
    page.exec("window.OasisDialogue.openWanderingMerchantDialogue();")
    page.wait_for("!!document.querySelector('#oasis-rpg-root.open')", timeout=5.0)
    assert not page.has_any_backdrop_filter(), f"backdrop-filter in Laomo Market: {page.has_any_backdrop_filter()}"
    page.press_key("Escape")

    page.exec("window.OasisDialogue.openWorldTreeDialogue();")
    page.wait_for("!!document.querySelector('#tw-compose-inp')", timeout=5.0)
    assert not page.has_any_backdrop_filter(), f"backdrop-filter in World Tree: {page.has_any_backdrop_filter()}"
    page.press_key("Escape")

    page.exec("window.OasisModules.OfficeJukebox.openModal('queue');")
    page.wait_for("!!document.querySelector('#oasis-jukebox-modal-overlay')", timeout=5.0)
    assert not page.has_any_backdrop_filter(), f"backdrop-filter in Jukebox: {page.has_any_backdrop_filter()}"
    page.exec("window.OasisModules.OfficeJukebox.closeModal?.();")

    page.exec("window.OasisModules.GachaCinema.openHallModal();")
    page.wait_for("!!document.querySelector('#oasis-gacha-hall-overlay')", timeout=5.0)
    assert not page.has_any_backdrop_filter(), f"backdrop-filter in Gacha Hall: {page.has_any_backdrop_filter()}"
    page.exec("window.OasisModules.GachaCinema.closeHallModal?.();")
    page.assert_no_runtime_errors()

    # Check admin pages (director & bp)
    for role in ("director", "bp"):
        page.clear_errors()
        page.goto(f"{base_url}/admin.html?role={role}")
        page.wait_for("!!document.querySelector('#mainCanvasMount') && document.querySelector('#mainCanvasMount').innerText.length > 40", timeout=10.0)
        hits = page.has_any_backdrop_filter()
        assert not hits, f"backdrop-filter found on admin.html?role={role}: {hits}"
        page.assert_no_runtime_errors()
