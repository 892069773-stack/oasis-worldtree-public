"""v34 frontend E2E (headless Chrome via CDP) served by the Oasis Edge backend with a fake Ark upstream."""
from pathlib import Path
import time

import pytest

from helpers.browser_cdp import BrowserCDP

REPO = Path(__file__).resolve().parents[1]
ROLES = ["synclub", "gravity", "mediago", "inapp", "facemoji", "simeji", "voiskey"]


@pytest.fixture(scope="module")
def page(edge_e2e):
    edge = edge_e2e
    cdp = BrowserCDP(headless=True)
    p = cdp.create_page(width=1440, height=900, dpr=1.0)
    p.goto(f"{edge}/index.html?skipOnboard=1&skipCheckin=1", timeout=40)
    p.wait_for("!!window.DioramaState && !!window.DioramaScene && !!window.DioramaAI", timeout=40)
    p._cdp = cdp
    yield p
    cdp.close()


def _asset_404s(p):
    p.browser.pump_events(p.session_id, 0.2)
    return [r for r in p._buffers.failed_requests
            if "/api/" not in str(r.get("url", "")) and "local_env" not in str(r.get("url", "")) and "favicon" not in str(r.get("url", ""))]


def test_boot_lazy_maps_and_edge_ai(page, edge_e2e):
    stats = page.eval("""(() => { const es = performance.getEntriesByType('resource');
        return { maps: es.filter(e => e.name.includes('/maps/')).length,
                 audio: es.filter(e => e.name.includes('/media/')).length }; })()""")
    assert stats["maps"] <= 3, f"first paint should lazy-load maps, got {stats}"
    assert stats["audio"] == 0
    page.wait_for("!!window.__OASIS_EDGE__", timeout=15)
    assert page.eval("document.querySelector('meta[name=\"oasis-edge-api\"]').getAttribute('content')") == "https://oasis-edge-production.up.railway.app"
    assert page.eval("window.__OASIS_EDGE__.base") == edge_e2e
    assert page.eval("window.__OASIS_EDGE__.base === window.location.origin") is True
    assert page.eval("window.__OASIS_EDGE__.model") == "doubao-test-model"
    assert page._buffers.page_errors == []


def test_edge_url_selection_across_environments(page, edge, edge_e2e):
    # Strict invariants: 200.html === index.html, zero backdrop-filter in index.html / 200.html
    idx_bytes = (REPO / "index.html").read_bytes()
    assert idx_bytes == (REPO / "200.html").read_bytes(), "200.html must match index.html"
    assert b"backdrop-filter" not in idx_bytes

    # 1) Local 127.0.0.1 binds __OASIS_EDGE__.base to loc.origin even when <meta name="oasis-edge-api"> is non-empty
    p_meta = page._cdp.create_page(width=1280, height=800, dpr=1.0)
    try:
        p_meta.call("Page.addScriptToEvaluateOnNewDocument", {"source": """
            const _origGetAttr = Element.prototype.getAttribute;
            Element.prototype.getAttribute = function(name) {
              if (this.tagName === 'META' && _origGetAttr.call(this, 'name') === 'oasis-edge-api') {
                return 'https://railway-meta.up.railway.app///';
              }
              return _origGetAttr.call(this, name);
            };
        """})
        p_meta.goto(f"{edge_e2e}/index.html?skipOnboard=1&skipCheckin=1", timeout=30)
        p_meta.wait_for("!!window.__OASIS_EDGE__", timeout=15)
        assert p_meta.eval("window.__OASIS_EDGE__.base") == edge_e2e
        assert p_meta._buffers.page_errors == []
    finally:
        p_meta.close()

    # 2) Explicit window.OASIS_EDGE_API override wins on all hosts and strips trailing slashes
    p_ovr = page._cdp.create_page(width=1280, height=800, dpr=1.0)
    try:
        assert edge != edge_e2e
        p_ovr.call("Page.addScriptToEvaluateOnNewDocument", {"source": f"""
            window.OASIS_EDGE_API = {f"{edge}///"!r};
        """})
        p_ovr.goto(f"{edge_e2e}/index.html?skipOnboard=1&skipCheckin=1", timeout=30)
        p_ovr.wait_for("!!window.__OASIS_EDGE__", timeout=15)
        assert p_ovr.eval("window.__OASIS_EDGE__.base") == edge
        assert p_ovr._buffers.page_errors == []
    finally:
        p_ovr.close()

    # 3) Static-host (Surge/Vercel/Netlify/GitHub Pages/Cloudflare Pages/file:) vs Railway/local origin matrix
    matrix = page.eval("""(() => {
      const fn = window.__resolveOasisEdgeBase;
      const meta = 'https://oasis-worldtree-edge.up.railway.app///';
      return {
        surge: fn({ protocol: 'https:', hostname: 'pixel-oasis-worldtree.surge.sh', origin: 'https://pixel-oasis-worldtree.surge.sh' }, '', meta),
        surgeEmptyMeta: fn({ protocol: 'https:', hostname: 'pixel-oasis-worldtree.surge.sh', origin: 'https://pixel-oasis-worldtree.surge.sh' }, '', ''),
        vercel: fn({ protocol: 'https:', hostname: 'oasis.vercel.app', origin: 'https://oasis.vercel.app' }, '', meta),
        netlify: fn({ protocol: 'https:', hostname: 'oasis.netlify.app', origin: 'https://oasis.netlify.app' }, '', meta),
        ghPages: fn({ protocol: 'https:', hostname: 'team.github.io', origin: 'https://team.github.io' }, '', meta),
        cfPages: fn({ protocol: 'https:', hostname: 'oasis.pages.dev', origin: 'https://oasis.pages.dev' }, '', meta),
        fileProto: fn({ protocol: 'file:', hostname: '', origin: 'null' }, '', meta),
        local127: fn({ protocol: 'http:', hostname: '127.0.0.1', origin: 'http://127.0.0.1:9999' }, '', meta),
        railwayDirect: fn({ protocol: 'https:', hostname: 'self-host.up.railway.app', origin: 'https://self-host.up.railway.app' }, '', 'https://other.example.com'),
        surgeOverride: fn({ protocol: 'https:', hostname: 'pixel-oasis-worldtree.surge.sh', origin: 'https://pixel-oasis-worldtree.surge.sh' }, 'https://custom-edge.example.com//', meta),
      };
    })()""")
    expected_meta = "https://oasis-worldtree-edge.up.railway.app"
    assert matrix["surge"] == expected_meta
    assert matrix["surgeEmptyMeta"] == ""
    assert matrix["vercel"] == expected_meta
    assert matrix["netlify"] == expected_meta
    assert matrix["ghPages"] == expected_meta
    assert matrix["cfPages"] == expected_meta
    assert matrix["fileProto"] == expected_meta
    assert matrix["local127"] == "http://127.0.0.1:9999"
    assert matrix["railwayDirect"] == "https://self-host.up.railway.app"
    assert matrix["surgeOverride"] == "https://custom-edge.example.com"


def test_each_archway_has_unique_garden(page):
    seen = {}
    for i, role in enumerate(ROLES):
        country = ["cn", "us", "sg", "jp"][i % 4]
        page.exec(f"window.DioramaScene.enterSkillGarden({role!r}, {country!r}, {{ forceSwitch: true, silent: true }});")
        page.wait_for("['workshop','neighbor'].includes(window.DioramaScene.getCurrentScene())", timeout=8)
        page.wait_for(f"performance.getEntriesByType('resource').some(e => e.name.includes('map_skill_garden_role_{role}'))", timeout=10)
        bg = page.eval("window.DioramaState.MAPS.workshop.bg")
        assert f"map_skill_garden_role_{role}" in bg, (role, bg)
        seen[role] = bg
        time.sleep(0.25)
    assert len(set(seen.values())) == 7, seen
    assert page._buffers.page_errors == []


def test_country_atmosphere_keeps_role_garden(page):
    page.exec("window.DioramaScene.enterSkillGarden('gravity', 'cn', { forceSwitch: true, silent: true });")
    time.sleep(0.4)
    for c in ["us", "sg", "jp", "cn"]:
        page.exec(f"window.DioramaScene.enterSkillGarden('gravity', {c!r}, {{ silent: true }});")
        time.sleep(0.35)
        assert "map_skill_garden_role_gravity" in page.eval("window.DioramaState.MAPS.workshop.bg")
    assert page._buffers.page_errors == []


def test_palace_mall_redeem_button_readable(page):
    page.exec("window.DioramaScene.switchScene('palace', null, { force: true });")
    page.wait_for("window.DioramaScene.getCurrentScene() === 'palace'", timeout=8)
    time.sleep(0.8)
    page.exec("window.OasisDialogue.openPalaceMallDialogue({ id: 'palace_concierge', kind: 'palace_mall', storeTab: 'physical' }, { tab: 'physical' });")
    page.wait_for("document.querySelectorAll('.royal-good-card').length > 0", timeout=8)
    res = page.eval("""(() => {
      const b = document.querySelector('.royal-redeem-btn');
      const lum = s => { const m = s.match(/\\d+/g).map(Number); return (0.2126*m[0] + 0.7152*m[1] + 0.0722*m[2]) / 255; };
      return { cards: document.querySelectorAll('.royal-good-card').length, color: getComputedStyle(b).color, lum: lum(getComputedStyle(b).color) };
    })()""")
    assert res["cards"] >= 3
    assert res["lum"] < 0.35, f"redeem CTA text must be dark/readable on gold, got {res}"
    page.press_key("Escape")


def test_npc_ai_through_edge_backend(page):
    page.exec("""window.__npc = null; window.DioramaAI.chatWithPersona({ npcId: 't', npcName: '水豚园丁', personaPrompt: '温柔园丁', userText: '你好' }).then(r => window.__npc = r);""")
    page.wait_for("!!window.__npc", timeout=25)
    r = page.eval("window.__npc")
    assert r["ok"] and "假豆包" in r["reply"], r
    assert str(r.get("source", "")).startswith("gateway:")


def test_builtin_storage_resilience_audit(page):
    res = page.eval("(() => { const r = window.DioramaState.auditCorruptedStorageResilience(); return { ok: r.allPassed ?? r.ok ?? r.passed, failed: (r.scenarios || []).filter(s => !s.ok).map(s => s.id) }; })()")
    assert res["failed"] == [], res


def test_full_scene_tour_no_errors(page):
    page.exec("window.__oasisSkipSanctuaryPicker = true;")
    scenes = ["studio", "plaza", "skill_plaza", "courtyard", "sanctuary", "gacha_hall", "gallery", "palace", "workshop", "neighbor", "studio"]
    for s in scenes:
        page.exec(f"window.DioramaScene.switchScene({s!r}, null, {{ force: true, skipPicker: true }});")
        page.wait_for(f"window.DioramaScene.getCurrentScene() === {s!r}", timeout=10)
        time.sleep(0.5)
    for wing in ["us", "sg", "jp", "cn"]:
        page.exec(f"window.DioramaScene.setCountryWing && window.DioramaScene.setCountryWing({wing!r});")
        time.sleep(0.2)
    for vis in ["withered", "petrified", "thriving"]:
        page.exec(f"window.setOasisTreeVisualState && window.setOasisTreeVisualState({vis!r});")
        time.sleep(0.2)
    assert page._buffers.page_errors == [], page._buffers.page_errors
    assert _asset_404s(page) == []
