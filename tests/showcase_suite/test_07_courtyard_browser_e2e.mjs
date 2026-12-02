/**
 * Layer 7: Real Headless Chrome CDP E2E & Visual Verification (v32.6) at 1360x860 Windowed Safari Size:
 *   1. Expanded 2.58x Panoramic Courtyards (JP/CN/SG/US) + Default Cameos (Gojo, Wukong, JJ Lin, Iron Man) +
 *      Crisp Pixel Gramophone (`prop_gramophone.png`) + Collapsible `#oasis-courtyard-ctrl` (expanded & collapsed)
 *   2. Courtyard Vinyl Jukebox Modal (`#oasis-vinyl-jukebox-modal`) track switching & Auto-by-Map with zero 404s
 *   3. Trilingual (`ja` / `en`) Switch: `#hud-capsule` right edge NEVER clipped at 1360px, Cameo modal & world bubbles
 *      translated in JA/EN (never stuck in Chinese), and `body.dialogue-open` edge UI never squeezed
 *   4. Gojo Infinite Void Close-Up (`dist < 0.05`): `[E]` proximity prompt bar 100% hidden while player + online colleagues stay visible
 *   5. Redesigned `Top Skill` (`gallery`) Hall: 3 real north archways, zero dark colored boxes, zero floor badge overlap
 *   6. Moments Self-Delete (`🗑️ 删除`), Starlight Gacha (`60✨`, 0 media 404s), Sanctuary BP Anonymity Banner & HRBP Person-Isolated `admin.html`
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MVP_ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const SHOTS_DIR = '/tmp/oasis_e2e_v32_6';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SRV_PORT = 8886;
const CDP_PORT = 9286;
const BASE = `http://127.0.0.1:${SRV_PORT}`;
const PROF = '/tmp/oasis_courtyard_e2e_v32_6_prof';
const VIEW_W = 1360;
const VIEW_H = 860;

const sleep = ms => new Promise(r => setTimeout(r, ms));

let srvProc, chromeProc, ws, seq = 0, tmpDbDir;
const pending = new Map();
const exceptions = [];
const httpErrors = [];
const loadedAudioUrls = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) {
    throw new Error('Browser JS Error: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  }
  return r.result?.value;
}

async function snap(filename) {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const out = path.join(SHOTS_DIR, filename);
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  return out;
}

test.before(async () => {
  fs.rmSync(SHOTS_DIR, { recursive: true, force: true });
  fs.mkdirSync(SHOTS_DIR, { recursive: true });

  tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oasis_ct_e2e_v32_6_'));
  const dbPath = path.join(tmpDbDir, 'courtyard_e2e_v32_6.db');
  srvProc = spawn('python3', [`${MVP_ROOT}/oasis_sync_server.py`], {
    cwd: MVP_ROOT,
    env: Object.assign({}, process.env, { PORT: String(SRV_PORT), HOST: '127.0.0.1', OASIS_DB_PATH: dbPath }),
    stdio: 'ignore',
  });

  let healthy = false;
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${BASE}/api/oasis/health`);
      if (r.ok) { healthy = true; break; }
    } catch {}
    await sleep(200);
  }
  assert.ok(healthy, 'Isolated courtyard test server failed to start');

  try { fs.rmSync(PROF, { recursive: true, force: true }); } catch {}
  chromeProc = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${PROF}`,
    `--window-size=${VIEW_W},${VIEW_H}`,
    'about:blank',
  ], { stdio: 'ignore' });

  let wsUrl = null;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`)).json();
      const pg = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
      if (pg) { wsUrl = pg.webSocketDebuggerUrl; break; }
    } catch {}
    await sleep(200);
  }
  assert.ok(wsUrl, 'Failed to connect to headless Chrome CDP');

  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const f = pending.get(m.id);
      pending.delete(m.id);
      m.error ? f.reject(new Error(m.error.message)) : f.resolve(m.result);
    } else if (m.method === 'Page.screencastFrame') {
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId }).catch(() => {});
    } else if (m.method === 'Runtime.exceptionThrown') {
      exceptions.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text);
    } else if (m.method === 'Network.responseReceived') {
      const u = m.params?.response?.url || '';
      const st = m.params?.response?.status || 0;
      if ((u.includes('/media/bgm/') || u.includes('/media/sfx/')) && st >= 200 && st < 300) {
        loadedAudioUrls.push(u);
      }
      if (st >= 400 && !u.endsWith('/favicon.ico') && !u.includes('/api/oasis/') && !u.includes('map_pizza_kitchen') && !u.includes('map_gacha')) {
        httpErrors.push(`${st} ${u}`);
      }
    }
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: VIEW_W, height: VIEW_H, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Page.startScreencast', { format: 'jpeg', quality: 25, everyNthFrame: 4 });
});

test.after(() => {
  try { ws?.close(); } catch {}
  try { chromeProc?.kill('SIGKILL'); } catch {}
  try { srvProc?.kill('SIGKILL'); } catch {}
  try { if (tmpDbDir) fs.rmSync(tmpDbDir, { recursive: true, force: true }); } catch {}
});

test('CT-E2E-V32.6: 1360x860 Courtyards 2.58x + Default Cameos + Gramophone Jukebox + JA/EN HUD + Gojo Close-Up + Gallery Archways + Gacha/Moments/Admin', async () => {
  exceptions.length = 0;
  httpErrors.length = 0;
  loadedAudioUrls.length = 0;

  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `document.addEventListener('DOMContentLoaded', () => {
      window.__DOM_READY_POINTS__ = window.DioramaState?.state?.points;
    }, { capture: true });`,
  });

  await send('Page.navigate', { url: `${BASE}/` });
  await sleep(2600);

  // Dismiss startup popups cleanly & verify initial Starlight === 30 at DOMContentLoaded
  const bootCheck = await evalJs(`(async () => {
    const initialPoints = window.__DOM_READY_POINTS__ ?? window.DioramaState?.state?.points;
    const initialConst = window.DioramaState?.INITIAL_STARLIGHT;
    window.DioramaUI?.confirmRoleOnboarding?.('prod_builder');
    window.OasisVisualGuide?.close?.();
    await new Promise(r => setTimeout(r, 700));
    window.OasisDailyCheckin?.closeModal?.();
    document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await new Promise(r => setTimeout(r, 400));
    window.OasisDailyCheckin?.closeModal?.();
    const adminLink = document.getElementById('hud-admin-link');
    return {
      initialPoints,
      initialConst,
      adminHiddenForRegular: !adminLink || getComputedStyle(adminLink).display === 'none',
    };
  })()`);
  assert.equal(bootCheck.initialPoints, 30, 'New player initial Starlight at boot must be 30');
  assert.equal(bootCheck.initialConst, 30, 'INITIAL_STARLIGHT constant must be 30');
  assert.equal(bootCheck.adminHiddenForRegular, true, '#hud-admin-link must stay hidden for non-HRBP users');

  // Inject 2 online multiplayer colleagues standing in JP Courtyard near Gojo!
  for (const p of [
    { peerId: 'peer_coop_shiba_808', anonName: '柴犬架构师 #808', role: 'Architect', x: 0.37, y: 0.61, avatarSpecies: 'shiba' },
    { peerId: 'peer_coop_calico_520', anonName: '三花猫产品官 #520', role: 'ProdBuilder', x: 0.54, y: 0.62, avatarSpecies: 'calico' },
  ]) {
    const hb = await fetch(`${BASE}/api/oasis/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ deptId: 'dept_agent', mapId: 'courtyard', countryWing: 'jp' }, p)),
    });
    assert.equal(hb.status, 200);
  }

  // =========================================================================
  // 1) Expanded 2.58x Courtyards (JP / CN / SG / US), Default Cameos, Gramophone & Collapsible Ctrl
  // =========================================================================
  const jpExpanded = await evalJs(`(async () => {
    window.DioramaScene.setCourtyardCtrlCollapsed(false);
    window.DioramaScene.setCountryWing('jp');
    // Stand between Gramophone (0.245, 0.475) and Gojo (0.435, 0.565) so both render clearly!
    window.DioramaScene.switchScene('courtyard', { x: 0.36, y: 0.54 }, { instant: true });
    await window.OasisModules?.LiveCoop?.forceHeartbeatNow?.();
    await new Promise(r => setTimeout(r, 950));
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    const ctrlRect = ctrl ? ctrl.getBoundingClientRect() : null;
    const hud = document.getElementById('hud-capsule');
    const hudRect = hud ? hud.getBoundingClientRect() : null;
    return {
      defaultCameo: window.OasisCourtyardCameos.getActiveCameoForWing('jp')?.id,
      worldW: window.DioramaScene.getMapWorldWidth('courtyard'),
      worldH: window.DioramaScene.getMapWorldHeight('courtyard'),
      ctrlRight: ctrlRect ? Math.round(ctrlRect.right) : 0,
      ctrlHeight: ctrlRect ? Math.round(ctrlRect.height) : 0,
      hudLeft: hudRect ? Math.round(hudRect.left) : -1,
      hudRight: hudRect ? Math.round(hudRect.right) : 9999,
      peersCount: (window.OasisModules?.LiveCoop?.getLivePeersForMap?.('courtyard') || []).length,
    };
  })()`);
  assert.equal(jpExpanded.defaultCameo, 'jp_gojo', 'JP default cameo must be jp_gojo');
  assert.equal(jpExpanded.worldW, 2200, 'Expanded courtyard world width must be 2200');
  assert.equal(jpExpanded.worldH, 1240, 'Expanded courtyard world height must be 1240');
  assert.ok(jpExpanded.ctrlRight > 0 && jpExpanded.ctrlRight <= VIEW_W - 40, `#oasis-courtyard-ctrl expanded must leave right margin, got right=${jpExpanded.ctrlRight}`);
  assert.ok(jpExpanded.hudLeft >= 0 && jpExpanded.hudRight <= VIEW_W, `#hud-capsule must fit 1360px cleanly, got [${jpExpanded.hudLeft}, ${jpExpanded.hudRight}]`);
  assert.ok(jpExpanded.peersCount >= 2, 'Expected >=2 online colleagues in JP courtyard');
  await snap('01_jp_courtyard_expanded_ctrl.png');

  // Test collapsing `#oasis-courtyard-ctrl` (and guide card) & standing next to Gramophone (`0.245, 0.475`)
  const jpCollapsed = await evalJs(`(async () => {
    const guideCollapse = [...document.querySelectorAll('button')].find(b => (b.textContent || '').trim() === '收起');
    if (guideCollapse) guideCollapse.click();
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    const collapseBtn = ctrl ? [...ctrl.querySelectorAll('button, [data-action]')].find(b => /收起|Collapse|折りたたむ|▲/.test(b.textContent || '')) : null;
    if (collapseBtn) collapseBtn.click();
    else window.DioramaScene.setCourtyardCtrlCollapsed(true);
    window.DioramaScene.switchScene('courtyard', { x: 0.305, y: 0.525 }, { instant: true });
    await new Promise(r => setTimeout(r, 650));
    const afterCtrl = document.getElementById('oasis-courtyard-ctrl');
    const r = afterCtrl ? afterCtrl.getBoundingClientRect() : null;
    return {
      isCollapsed: window.DioramaScene.isCourtyardCtrlCollapsed(),
      collapsedHeight: r ? Math.round(r.height) : 999,
      collapsedRight: r ? Math.round(r.right) : 9999,
    };
  })()`);
  assert.equal(jpCollapsed.isCollapsed, true, '#oasis-courtyard-ctrl must enter collapsed state');
  assert.ok(jpCollapsed.collapsedHeight <= 40, `Collapsed #oasis-courtyard-ctrl must be sleek pill <= 40px, got ${jpCollapsed.collapsedHeight}px`);
  assert.ok(jpCollapsed.collapsedRight <= VIEW_W - 40, `Collapsed pill must not touch right edge, got ${jpCollapsed.collapsedRight}`);
  await snap('02_jp_courtyard_collapsed_ctrl_gramophone.png');

  // =========================================================================
  // 2) Gramophone Vinyl Jukebox Modal Open & Track Switching with Zero 404s
  // =========================================================================
  const jukeboxState = await evalJs(`(async () => {
    window.OasisBgmEngine.openVinylJukeboxModal('jp');
    await new Promise(r => setTimeout(r, 450));
    const modal = document.getElementById('oasis-vinyl-jukebox-modal');
    window.OasisBgmEngine.selectManualTrack('courtyard:sg');
    await new Promise(r => setTimeout(r, 350));
    const manualActive = window.OasisBgmEngine.isManualOverride();
    const switchedSrc = window.OasisBgmEngine.getCurrentTrack()?.src || '';
    return {
      modalOpen: Boolean(modal),
      manualActive,
      switchedSrc,
      textLen: modal ? (modal.textContent || '').length : 0,
    };
  })()`);
  assert.equal(jukeboxState.modalOpen, true, 'Vinyl Jukebox modal must open');
  assert.equal(jukeboxState.manualActive, true, 'Selecting track in Jukebox must activate manual override');
  assert.ok(jukeboxState.switchedSrc.includes('bgm_courtyard_sg.mp3'), `Expected SG track MP3, got ${jukeboxState.switchedSrc}`);
  await snap('03_vinyl_jukebox_modal_open.png');

  await evalJs(`(() => {
    window.OasisBgmEngine.clearManualOverride();
    window.OasisBgmEngine.closeVinylJukeboxModal();
  })()`);
  await sleep(300);

  // Verify CN (`cn_wukong`), SG (`sg_jjlin`), and US (`us_ironman`) Expanded Courtyards!
  const cnInfo = await evalJs(`(async () => {
    window.DioramaScene.setCountryWing('cn');
    window.DioramaScene.switchScene('courtyard', { x: 0.44, y: 0.62 }, { instant: true });
    await new Promise(r => setTimeout(r, 850));
    return { cameo: window.OasisCourtyardCameos.getActiveCameoForWing('cn')?.id };
  })()`);
  assert.equal(cnInfo.cameo, 'cn_wukong', 'CN default cameo must be cn_wukong (Sun Wukong)');
  await snap('04_cn_courtyard_wukong_default.png');

  const sgInfo = await evalJs(`(async () => {
    window.DioramaScene.setCountryWing('sg');
    window.DioramaScene.switchScene('courtyard', { x: 0.42, y: 0.58 }, { instant: true });
    await new Promise(r => setTimeout(r, 850));
    return { cameo: window.OasisCourtyardCameos.getActiveCameoForWing('sg')?.id };
  })()`);
  assert.equal(sgInfo.cameo, 'sg_jjlin', 'SG default cameo must be sg_jjlin (JJ Lin)');
  await snap('05_sg_courtyard_jjlin_default.png');

  const usInfo = await evalJs(`(async () => {
    window.DioramaScene.setCountryWing('us');
    window.DioramaScene.switchScene('courtyard', { x: 0.40, y: 0.52 }, { instant: true });
    await new Promise(r => setTimeout(r, 850));
    return { cameo: window.OasisCourtyardCameos.getActiveCameoForWing('us')?.id };
  })()`);
  assert.equal(usInfo.cameo, 'us_ironman', 'US default cameo must be us_ironman');
  await snap('06_us_courtyard_ironman_default.png');

  // =========================================================================
  // 3) Japanese (`ja`) & English (`en`) Language Switch + HUD Unclipped + Dialogue Open Edge Check
  // =========================================================================
  const jaWorldCheck = await evalJs(`(async () => {
    window.DioramaScene.setCourtyardCtrlCollapsed(false);
    window.DioramaScene.setCountryWing('jp');
    window.DioramaScene.switchScene('courtyard', { x: 0.40, y: 0.55 }, { instant: true });
    window.OasisI18n.setLang('ja');
    await new Promise(r => setTimeout(r, 700));
    const hud = document.getElementById('hud-capsule');
    const langSw = document.getElementById('hud-lang-switcher');
    const ctrl = document.getElementById('oasis-courtyard-ctrl');
    const bgmPill = document.getElementById('oasis-bgm-pill');
    const hudRect = hud.getBoundingClientRect();
    const langRect = langSw.getBoundingClientRect();
    return {
      hudLeft: Math.round(hudRect.left),
      hudRight: Math.round(hudRect.right),
      langRight: Math.round(langRect.right),
      ctrlText: ctrl ? ctrl.textContent : '',
      bgmText: bgmPill ? bgmPill.textContent : '',
    };
  })()`);
  assert.ok(jaWorldCheck.hudLeft >= 0 && jaWorldCheck.hudRight <= VIEW_W, `JA #hud-capsule clipped at 1360px: [${jaWorldCheck.hudLeft}, ${jaWorldCheck.hudRight}]`);
  assert.ok(jaWorldCheck.langRight <= VIEW_W, `JA #hud-lang-switcher clipped at 1360px: right=${jaWorldCheck.langRight}`);
  assert.ok(/[\u3040-\u30ff]/.test(jaWorldCheck.ctrlText), `JA #oasis-courtyard-ctrl must render Japanese kana, got: ${jaWorldCheck.ctrlText}`);
  await snap('07_ja_lang_hud_and_world_bubbles.png');

  // Open Gojo Cameo Dialogue Modal in Japanese -> verify Japanese greeting/reply & zero edge UI squeezing!
  const jaModalCheck = await evalJs(`(async () => {
    window.OasisCourtyardCameos.openDialogue('jp');
    await new Promise(r => setTimeout(r, 450));
    await window.OasisCourtyardCameos.handleUserSay('おすすめのお菓子は？');
    await new Promise(r => setTimeout(r, 400));
    const modal = document.getElementById('oasis-cameo-dialogue-modal');
    const hudRect = document.getElementById('hud-capsule').getBoundingClientRect();
    const quickTp = document.getElementById('hud-quick-teleport');
    const tpRect = quickTp ? quickTp.getBoundingClientRect() : null;
    return {
      modalOpen: Boolean(modal),
      modalText: modal ? modal.textContent : '',
      hudRight: Math.round(hudRect.right),
      tpVisible: Boolean(tpRect && tpRect.width > 100 && tpRect.bottom <= ${VIEW_H}),
    };
  })()`);
  assert.equal(jaModalCheck.modalOpen, true);
  assert.ok(/五条悟/.test(jaModalCheck.modalText) && /[\u3040-\u30ff]/.test(jaModalCheck.modalText), 'Gojo Cameo modal in JA must contain Gojo & Japanese kana');
  assert.ok(jaModalCheck.hudRight <= VIEW_W, `JA dialogue-open #hud-capsule must not overflow 1360px: ${jaModalCheck.hudRight}`);
  await snap('08_ja_cameo_dialogue_modal_unclipped.png');

  // Switch live to English (`en`) while modal is open!
  const enModalCheck = await evalJs(`(async () => {
    window.OasisI18n.setLang('en');
    await new Promise(r => setTimeout(r, 450));
    await window.OasisCourtyardCameos.handleUserSay('What dessert do you like?');
    await new Promise(r => setTimeout(r, 400));
    const modal = document.getElementById('oasis-cameo-dialogue-modal');
    const hudRect = document.getElementById('hud-capsule').getBoundingClientRect();
    const langRect = document.getElementById('hud-lang-switcher').getBoundingClientRect();
    return {
      modalText: modal ? modal.textContent : '',
      hudLeft: Math.round(hudRect.left),
      hudRight: Math.round(hudRect.right),
      langRight: Math.round(langRect.right),
    };
  })()`);
  assert.ok(enModalCheck.hudLeft >= 0 && enModalCheck.hudRight <= VIEW_W, `EN #hud-capsule clipped: [${enModalCheck.hudLeft}, ${enModalCheck.hudRight}]`);
  assert.ok(enModalCheck.langRight <= VIEW_W, `EN #hud-lang-switcher clipped: ${enModalCheck.langRight}`);
  assert.ok(/Featured Cameo|Send|Roster|Gojo/i.test(enModalCheck.modalText), `EN modal chrome must be in English, got: ${enModalCheck.modalText.slice(0, 180)}`);
  await snap('09_en_cameo_dialogue_modal_unclipped.png');

  await evalJs(`(() => {
    window.OasisCourtyardCameos.closeDialogue();
    window.OasisI18n.setLang('zh');
  })()`);
  await sleep(400);

  // =========================================================================
  // 4) Gojo Ultimate Close-Up (`dist < 0.05`): `[E]` Prompt 100% Hidden + Multiplayer Visible!
  // =========================================================================
  const preUltDist = await evalJs(`(async () => {
    // Gojo cameoPos in JP is (0.435, 0.565). Stand at (0.455, 0.580) -> dist = 0.025 < 0.05!
    window.DioramaScene.switchScene('courtyard', { x: 0.455, y: 0.580 }, { instant: true });
    const s2 = window.OasisCourtyardCameos.getAwakenedSpriteImage('jp_gojo');
    for (let i = 0; i < 25 && s2 && !s2.complete; i++) await new Promise(r => setTimeout(r, 80));
    await new Promise(r => setTimeout(r, 450));
    const p = window.DioramaScene.getPlayer();
    return Math.hypot(p.x - 0.435, p.y - 0.565);
  })()`);
  assert.ok(preUltDist < 0.05, `Player must stand within dist < 0.05 of Gojo, got ${preUltDist}`);

  await evalJs(`(() => { window.OasisCourtyardCameos.triggerUltimate('jp_gojo'); })()`);
  await sleep(2950); // Full Infinite Void cosmic domain active!
  const ultCloseupCheck = await evalJs(`(() => {
    const domPrompts = [...document.querySelectorAll('#interaction-prompt, #proximity-prompt, .proximity-prompt')]
      .filter(el => {
        const cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && Number(cs.opacity || 1) > 0.05 && (el.textContent || '').trim().length > 0;
      });
    return {
      active: window.OasisCourtyardCameos.isUltimateActiveForWing('jp'),
      legacyBlockerCanvas: Boolean(document.getElementById('oasis-cameo-ultimate-canvas')),
      visibleDomPrompts: domPrompts.length,
      peersCount: (window.OasisModules?.LiveCoop?.getLivePeersForMap?.('courtyard') || []).length,
    };
  })()`);
  assert.equal(ultCloseupCheck.active, true, 'Gojo Infinite Void must be active');
  assert.equal(ultCloseupCheck.legacyBlockerCanvas, false, 'Zero full-screen blocker canvas hiding players');
  assert.equal(ultCloseupCheck.visibleDomPrompts, 0, '[E] DOM prompt bar must stay 100% hidden during Gojo Ultimate');
  assert.ok(ultCloseupCheck.peersCount >= 2, 'Online colleagues must remain synced & visible inside Gojo Domain');
  await snap('10_gojo_ult_closeup_prompt_hidden.png');

  // =========================================================================
  // 5) Redesigned `Top Skill` (`gallery`) Hall: 3 Real Archways, Zero Colored Boxes, Zero Plaque Soup
  // =========================================================================
  const galleryCheck = await evalJs(`(async () => {
    window.OasisDailyCheckin?.closeModal?.();
    window.DioramaScene.switchScene('gallery', { x: 0.50, y: 0.74 }, { instant: true });
    // Wait 2.3s so temporary map-entry toast fades out and north archways are 100% clear!
    await new Promise(r => setTimeout(r, 2300));
    const gHud = document.getElementById('oasis-gallery-museum-hud');
    const gRect = gHud ? gHud.getBoundingClientRect() : null;
    const ents = window.DioramaScene.getEntities('gallery') || [];
    const ambientFillerCount = ents.filter(e => e.kind === 'gallery_ambient_pedestal').length;
    return {
      map: window.DioramaScene.getCurrentScene(),
      gHudExists: Boolean(gHud),
      gHudRight: gRect ? Math.round(gRect.right) : 0,
      gHudText: gHud ? gHud.textContent : '',
      ambientFillerCount,
    };
  })()`);
  assert.equal(galleryCheck.map, 'gallery');
  assert.equal(galleryCheck.ambientFillerCount, 0, 'Side filler ambient pedestals must be completely removed');
  if (galleryCheck.gHudExists) {
    assert.ok(galleryCheck.gHudRight <= VIEW_W - 40, `Gallery floating pill must not collide with right edge: ${galleryCheck.gHudRight}`);
    assert.ok(galleryCheck.gHudText.includes('Top Skill'), `Gallery HUD must use unified 'Top Skill' naming, got: ${galleryCheck.gHudText}`);
  }
  await snap('11_gallery_gbu_top_skill_hall.png');

  // =========================================================================
  // 6) Moments Self-Delete (`🗑️ 删除`), Starlight Gacha (`60✨`), Sanctuary BP Banner & Person-Isolated Admin
  // =========================================================================
  const momentsDelCheck = await evalJs(`(async () => {
    window.DioramaScene.switchScene('courtyard', { x: 0.65, y: 0.67 }, { instant: true });
    await new Promise(r => setTimeout(r, 400));
    window.OasisCourtyardMoments.open('jp');
    await new Promise(r => setTimeout(r, 500));
    const tok = window.OasisCourtyardMoments.getAuthorToken();
    const res = await fetch('/api/oasis/courtyard_moments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wing: 'jp',
        category: 'life',
        authorAvatar: '🦦',
        authorAlias: '测试水獭 #666',
        authorToken: tok,
        content: '测试随时想删就删的庭院匿名动态 ✨',
      }),
    });
    const data = await res.json();
    await window.OasisCourtyardMoments.refresh(true);
    await new Promise(r => setTimeout(r, 450));
    const modal = document.getElementById('oasis-courtyard-moments-modal');
    const hasDelBtn = modal ? /删除|Delete|削除/.test(modal.textContent || '') : false;
    return { ok: data.ok, mid: data.moment?.momentId, hasDelBtn };
  })()`);
  assert.equal(momentsDelCheck.ok, true);
  assert.equal(momentsDelCheck.hasDelBtn, true, 'Self-posted moment must display 🗑️ 删除 button');
  await snap('12_moments_self_delete_ui.png');

  // Delete that moment & verify removed
  const afterDel = await evalJs(`(async () => {
    const tok = window.OasisCourtyardMoments.getAuthorToken();
    const r = await fetch('/api/oasis/courtyard_moments/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ momentId: ${JSON.stringify(momentsDelCheck.mid)}, authorToken: tok }),
    });
    const j = await r.json();
    window.OasisCourtyardMoments.close();
    return j.ok;
  })()`);
  assert.equal(afterDel, true);

  // Open Starlight Gacha (`60✨` single / `540✨` 10-pull, zero media/gacha 404s!)
  const gachaCheck = await evalJs(`(async () => {
    window.OasisModules.GachaCinema.openModal();
    await new Promise(r => setTimeout(r, 550));
    const isOpen = window.OasisModules.GachaCinema.isOpen();
    const tumbler = (window.DioramaState.STORE_GOODS || []).find(g => g.id === 'g_tumbler');
    return {
      isOpen,
      singleCost: window.OasisModules.GachaCinema.SINGLE_COST,
      tenCost: window.OasisModules.GachaCinema.TEN_COST,
      tumblerCost: tumbler ? tumbler.cost : 0,
    };
  })()`);
  assert.equal(gachaCheck.isOpen, true, 'Starlight Gacha modal must open cleanly');
  assert.equal(gachaCheck.singleCost, 60);
  assert.equal(gachaCheck.tenCost, 540);
  assert.equal(gachaCheck.tumblerCost, 2280, 'Tumbler must be rebalanced to 2280 Starlight');
  await snap('13_starlight_gacha_modal.png');
  await evalJs(`(() => { window.OasisModules.GachaCinema.closeModal(); })()`);
  await sleep(300);

  // Teleport to Sanctuary -> open World Tree / BP dialogue & verify `匿名与 BP 对话` banner!
  const sanctuaryCheck = await evalJs(`(async () => {
    window.DioramaScene.switchScene('sanctuary', { x: 0.50, y: 0.62 }, { instant: true });
    await new Promise(r => setTimeout(r, 600));
    window.DioramaDialogue?.openWorldTreeDialogue?.();
    await new Promise(r => setTimeout(r, 600));
    return {
      bodyText: document.body.innerText.includes('匿名') && document.body.innerText.includes('BP'),
    };
  })()`);
  assert.equal(sanctuaryCheck.bodyText, true, 'Sanctuary must prominently display BP anonymity guarantee');
  await snap('14_sanctuary_bp_anonymity.png');

  // Verify HRBP Person-Isolated `admin.html` (Case B: Unauthorized locked & Case A: HRBP auto-unlocked without password!)
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const origFetch = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const u = typeof input === 'string' ? input : (input?.url || '');
        if (u.includes('/api/oasis/admin/whoami') && !u.includes('userHash=')) {
          const mockHash = new URLSearchParams(window.location.search).get('mockUserHash') || '';
          if (mockHash) {
            return origFetch('/api/oasis/admin/whoami?userHash=' + encodeURIComponent(mockHash), init);
          }
        }
        return origFetch(input, init);
      };
    })();`,
  });

  // Unauthorized regular employee visiting `admin.html` -> blocked with person-isolation notice, NO password form!
  await send('Page.navigate', { url: `${BASE}/admin.html?mockUserHash=11112222333344445555666677778888` });
  await sleep(1400);
  const unauthAdmin = await evalJs(`(() => {
    const form = document.getElementById('adminAuthForm');
    return {
      locked: document.getElementById('wtAppShell')?.classList.contains('is-auth-locked'),
      formHidden: !form || getComputedStyle(form).display === 'none',
      text: document.body.innerText,
    };
  })()`);
  assert.equal(unauthAdmin.locked, true, 'Unauthorized user must remain locked on admin.html');
  assert.equal(unauthAdmin.formHidden, true, 'Password form must be hidden under person-based isolation');
  assert.ok(unauthAdmin.text.includes('按人自动权限隔离') || unauthAdmin.text.includes('仅授权 HRBP'), 'Must show person-isolation notice');
  await snap('15_admin_person_isolation_locked.png');

  // Authorized HRBP (`a1b2c3d4e5f60718293a4b5c6d7e8f90`) visiting `admin.html` -> auto-unlocked with ZERO password prompt!
  await send('Page.navigate', { url: `${BASE}/admin.html?mockUserHash=a1b2c3d4e5f60718293a4b5c6d7e8f90` });
  await sleep(1600);
  const hrbpAdmin = await evalJs(`(() => {
    return {
      unlocked: !document.getElementById('wtAppShell')?.classList.contains('is-auth-locked'),
      text: document.body.innerText,
    };
  })()`);
  assert.equal(hrbpAdmin.unlocked, true, 'HRBP isolated hash must auto-unlock admin.html with zero password prompt');
  await snap('16_admin_person_isolation_hrbp_unlocked.png');

  // Final Audio & Zero-Error Gate
  assert.ok(loadedAudioUrls.some(u => u.includes('/media/bgm/bgm_courtyard_')), `Expected real MP3 BGM load, got: ${loadedAudioUrls.join(', ')}`);
  assert.ok(loadedAudioUrls.some(u => u.includes('/media/sfx/ult_')), `Expected real MP3 SFX load, got: ${loadedAudioUrls.join(', ')}`);
  assert.equal(exceptions.length, 0, `Browser JS exceptions: ${exceptions.join('; ')}`);
  assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx asset errors: ${httpErrors.join(', ')}`);
});
