/**
 * Layer 7: Real Headless Chrome CDP E2E & Visual Verification (v33.0) at 1360x860 Windowed Safari Size:
 *   Screenshot 1: Moments modal typing & posting a real Chinese sentence (`今天江南庭院的风景真美呀！🌸`) with IME composition +
 *                 top-liked Polaroid photo (`拍立得白边 + 📌图钉 + ❤️点赞数`) skewed in perspective right on the courtyard wooden bulletin board!
 *   Screenshot 2: `studio` desk area showing seated posture on chairs + hidden neighbor labels while seated +
 *                 Right-Side Gacha Hall Portal (`x≈0.935, y≈0.50`) + Legendary SSR Outfit wings/swords aura!
 *   Screenshot 3: Inside walkable `gacha_hall` + AAA Gacha Summon Cinema (`bgm_gacha_jjk.mp3`) +
 *                 Legendary Pet DIY Ticket Source-Code Forge generating `"宇智波佐助"` `SR/SSR` pixel pet!
 *   Screenshot 4: Neighbor Skill Base showing Guardian Pet `💤` stealth state & RPG Pet Battle Modal (`⚔️ 灵宠护园遭遇战`)!
 *   Screenshot 5: Golden-Light Guide Mode spotlight/beam + strict lock + `⏭️ 跳过并关闭金光指引` button!
 *   Screenshot 6: Wise Hooded Elder BP sprite (kind bearded face, ZERO black silhouette face!), Iron Man Mark 85 Multi-Drone Unibeam Ultimate,
 *                 16-character JP courtyard roster (incl. Romance Anime Kaguya/Marin/Mitsuha), and Multiplayer QQ Music Jukebox modal!
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const MVP_ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');
const SHOTS_DIR = '/tmp/oasis_e2e_v33_0';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SRV_PORT = 8887;
const CDP_PORT = 9287;
const BASE = `http://127.0.0.1:${SRV_PORT}`;
const PROF = '/tmp/oasis_courtyard_e2e_v33_0_prof';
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

  tmpDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oasis_ct_e2e_v33_0_'));
  const dbPath = path.join(tmpDbDir, 'courtyard_e2e_v33_0.db');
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
      if (
        st >= 400 &&
        !u.endsWith('/favicon.ico') &&
        !u.includes('/api/oasis/') &&
        !u.includes('map_pizza_kitchen') &&
        !u.includes('map_gacha.webp') &&
        !u.includes('itunes.apple.com') &&
        !u.includes('ai-gateway')
      ) {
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

test('CT-E2E-V33.0: Full 1360x860 Visual & Behavioral E2E Across All 6 Required v33.0 Feature Groups', async () => {
  exceptions.length = 0;
  httpErrors.length = 0;
  loadedAudioUrls.length = 0;

  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `
      window.__OASIS_E2E_SKIP_GOLDEN_GUIDE__ = true;
      document.addEventListener('DOMContentLoaded', () => {
        window.__DOM_READY_POINTS__ = window.DioramaState?.state?.points;
      }, { capture: true });
    `,
  });

  await send('Page.navigate', { url: `${BASE}/` });
  await sleep(2600);

  // Dismiss startup popups cleanly
  const bootCheck = await evalJs(`(async () => {
    const initialPoints = window.__DOM_READY_POINTS__ ?? window.DioramaState?.state?.points;
    window.DioramaUI?.confirmRoleOnboarding?.('prod_builder');
    window.OasisVisualGuide?.close?.();
    await new Promise(r => setTimeout(r, 600));
    window.OasisDailyCheckin?.closeModal?.();
    document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await new Promise(r => setTimeout(r, 350));
    window.OasisDailyCheckin?.closeModal?.();
    return { initialPoints };
  })()`);
  assert.equal(bootCheck.initialPoints, 30, 'Initial Starlight at boot must be 30');

  // =========================================================================
  // SCREENSHOT 1: Moments Chinese IME Posting (`今天江南庭院的风景真美呀！🌸`) +
  //               Top-Liked Polaroid Photo Skewed on Courtyard Wooden Board!
  // =========================================================================
  const s1MomentsPost = await evalJs(`(async () => {
    window.DioramaScene.setCountryWing('cn');
    window.DioramaScene.switchScene('courtyard', { x: 0.755, y: 0.445 }, { instant: true });
    await new Promise(r => setTimeout(r, 750));

    window.OasisCourtyardMoments.open('cn');
    await new Promise(r => setTimeout(r, 500));

    // Open composer if not already open
    let ta = document.getElementById('ocm-composer-text');
    if (!ta) {
      const toggleBtn = document.querySelector('[data-ocm-act="toggle-composer"]');
      if (toggleBtn) toggleBtn.click();
      await new Promise(r => setTimeout(r, 250));
      ta = document.getElementById('ocm-composer-text');
    }
    if (!ta) throw new Error('Missing #ocm-composer-text');

    const taRefBefore = ta;
    ta.focus();
    const playerBefore = Object.assign({}, window.DioramaScene.getPlayer());

    // Simulate real Chinese IME composition ('w', 'a', 's', 'd', 'e' keys during IME must NOT move player or close modal!)
    ta.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
    for (const k of ['w', 'a', 's', 'd', 'e']) {
      ta.dispatchEvent(new KeyboardEvent('keydown', { key: k, keyCode: 229, isComposing: true, bubbles: true }));
    }
    ta.value = '今天江南庭院的风景真美呀！🌸';
    ta.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: '今天江南庭院的风景真美呀！🌸' }));
    ta.dispatchEvent(new Event('input', { bubbles: true }));

    // Trigger background refresh while composer is open -> verify <textarea> DOM node is NEVER destroyed!
    await window.OasisCourtyardMoments.refresh(true);
    const taSameNode = (document.getElementById('ocm-composer-text') === taRefBefore);
    const playerAfter = window.DioramaScene.getPlayer();
    const playerMoved = Math.hypot(playerAfter.x - playerBefore.x, playerAfter.y - playerBefore.y) > 0.001;

    // Submit the Chinese sentence via real UI button!
    const submitBtn = document.getElementById('ocm-submit-btn') || document.querySelector('[data-ocm-act="submit-moment"]');
    if (submitBtn) submitBtn.click();
    await new Promise(r => setTimeout(r, 700));

    const feedText = document.getElementById('oasis-courtyard-moments-modal')?.innerText || '';
    return {
      taSameNode,
      playerMoved,
      postedVisible: feedText.includes('今天江南庭院的风景真美呀！🌸'),
    };
  })()`);
  assert.equal(s1MomentsPost.taSameNode, true, 'Async refresh must NEVER destroy #ocm-composer-text while composing');
  assert.equal(s1MomentsPost.playerMoved, false, 'Typing w/a/s/d/e in Moments textarea must NEVER move player');
  assert.equal(s1MomentsPost.postedVisible, true, 'Chinese Moment sentence must post and render in feed');
  await snap('01a_moments_chinese_post_modal.png');

  // Now post a photo moment in CN courtyard & boost likes to 38 so its Polaroid overtakes seed on the CN wooden board!
  const s1BoardPolaroid = await evalJs(`(async () => {
    const tok = window.OasisCourtyardMoments.getAuthorToken();
    const res = await fetch('/api/oasis/courtyard_moments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wing: 'cn',
        category: 'scenery',
        authorAvatar: '🐼',
        authorAlias: '水墨画师熊猫 #520',
        authorToken: tok,
        content: '今天江南庭院的风景真美呀！🌸 拍一张千里江山拍立得钉在木板上～',
        images: ['maps/poster_avengers5.jpg'],
      }),
    });
    const d = await res.json();
    const mid = d.moment.momentId;
    for (let i = 0; i < 38; i++) {
      await fetch('/api/oasis/courtyard_moments/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ momentId: mid, peerId: 'e2e_liker_' + i }),
      });
    }
    await window.OasisCourtyardMoments.refresh(true);
    window.OasisCourtyardMoments.close();
    // Collapse right ctrl so upper-right wooden board is 100% unobstructed!
    window.DioramaScene.setCourtyardCtrlCollapsed(true);
    // Stand near CN wooden bulletin board (board at x:0.844, y:0.282)
    window.DioramaScene.switchScene('courtyard', { x: 0.74, y: 0.40 }, { instant: true });
    await new Promise(r => setTimeout(r, 900));
    const top = window.OasisCourtyardMoments.getTopLikedPhotoMoment('cn');
    return { top };
  })()`);
  assert.ok(s1BoardPolaroid.top && s1BoardPolaroid.top.likesCount >= 38, 'Top-liked CN photo moment must reflect 38+ likes');
  await snap('01b_courtyard_wooden_board_polaroid.png');

  // =========================================================================
  // SCREENSHOT 2: `studio` Seated Posture + Hidden Neighbor Labels +
  //               Right-Side Gacha Hall Portal (`x≈0.935, y≈0.50`) + Legendary SSR Outfit Aura!
  // =========================================================================
  // Inject a seated remote peer in `studio` as well
  await fetch(`${BASE}/api/oasis/heartbeat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      peerId: 'peer_studio_seated_01',
      anonName: '工位邻座柴犬 #301',
      role: 'Engineer',
      deptId: 'dept_agent',
      mapId: 'studio',
      countryWing: 'cn',
      x: 0.48,
      y: 0.56,
      seatedAtDesk: true,
      walking: false,
      avatarSpecies: 'shiba',
    }),
  });

  const s2StudioSeated = await evalJs(`(async () => {
    // Equip 5-star SSR Legendary 6-Wing Seraph Outfit (outfit_091)!
    window.DioramaWardrobe?.equipOutfit?.('outfit_091', { force: true, silent: true });
    window.DioramaScene.switchScene('studio', null, { instant: true });
    window.DioramaState.state.seatedAtDesk = true;
    await window.OasisModules?.LiveCoop?.forceHeartbeatNow?.();
    await new Promise(r => setTimeout(r, 900));
    const portals = window.DioramaScene.getPortals ? window.DioramaScene.getPortals('studio') : [];
    const ents = window.DioramaScene.getEntities('studio') || [];
    return {
      map: window.DioramaScene.getCurrentScene(),
      seated: Boolean(window.DioramaState.state.seatedAtDesk),
      equipped: window.DioramaWardrobe?.getEquippedOutfit?.()?.id,
      entityCount: ents.length,
      portalCount: portals.length,
    };
  })()`);
  assert.equal(s2StudioSeated.map, 'studio');
  assert.equal(s2StudioSeated.seated, true, 'Player must be seated at desk in studio');
  assert.equal(s2StudioSeated.equipped, 'outfit_091', 'Player must wear SSR outfit_091');
  await snap('02a_studio_seated_hidden_labels_ssr_wings.png');

  // Walk to East side of `studio` (`x: 0.84, y: 0.51`) wearing `outfit_101` (Spirit Swords) right next to Gacha Hall Portal (`x: 0.935, y: 0.500`)!
  const s2StudioPortal = await evalJs(`(async () => {
    window.DioramaWardrobe?.equipOutfit?.('outfit_101', { force: true, silent: true });
    window.DioramaState.state.seatedAtDesk = false;
    window.DioramaScene.switchScene('studio', { x: 0.835, y: 0.510 }, { instant: true });
    await new Promise(r => setTimeout(r, 850));
    const p = window.DioramaScene.getPlayer();
    return { x: p.x, y: p.y, equipped: window.DioramaWardrobe?.getEquippedOutfit?.()?.id };
  })()`);
  assert.equal(s2StudioPortal.equipped, 'outfit_101');
  await snap('02b_studio_east_gacha_portal_and_ssr_swords.png');

  // =========================================================================
  // SCREENSHOT 3: Walkable `gacha_hall` + AAA Gacha Summon Cinema +
  //               Legendary Pet DIY Ticket Source-Code Forge (`"宇智波佐助"` SR/SSR)!
  // =========================================================================
  const s3GachaHall = await evalJs(`(async () => {
    window.DioramaWardrobe?.equipOutfit?.('outfit_091', { force: true, silent: true });
    window.DioramaScene.switchScene('gacha_hall', { x: 0.500, y: 0.720 }, { instant: true });
    window.OasisBgmEngine?.playGachaHallBgm?.();
    await new Promise(r => setTimeout(r, 1200));
    const ents = window.DioramaScene.getEntities('gacha_hall') || [];
    return {
      map: window.DioramaScene.getCurrentScene(),
      landmarks: ents.map(e => e.id),
    };
  })()`);
  assert.equal(s3GachaHall.map, 'gacha_hall');
  assert.ok(s3GachaHall.landmarks.includes('gacha_summon_altar'), 'gacha_hall must include gacha_summon_altar');
  assert.ok(s3GachaHall.landmarks.includes('gacha_pet_code_altar'), 'gacha_hall must include gacha_pet_code_altar');
  await snap('03a_walkable_gacha_hall_overview.png');

  // Trigger AAA Gacha 10-Pull Summon Cinema (grant enough Starlight for E2E 10-pull showcase)
  await evalJs(`(async () => {
    window.DioramaState.state.points = 1200;
    window.DioramaState.state.starlight = 1200;
    window.OasisModules.GachaCinema.openModal();
    await new Promise(r => setTimeout(r, 450));
    const tenBtn = document.getElementById('ogc-hall-pull-ten');
    if (tenBtn) tenBtn.click();
    else window.OasisModules.GachaCinema.playDemoVariant?.('SSR');
    await new Promise(r => setTimeout(r, 1150));
  })()`);
  await snap('03b1_gacha_aaa_meteor_astral_cinema.png');

  const s3SummonCinema = await evalJs(`(async () => {
    await new Promise(r => setTimeout(r, 2400));
    const flipAll = document.getElementById('ogc-btn-flip-all');
    if (flipAll) {
      flipAll.click();
      await new Promise(r => setTimeout(r, 650));
    }
    return { isOpen: window.OasisModules.GachaCinema.isOpen() };
  })()`);
  assert.equal(s3SummonCinema.isOpen, true, 'AAA Gacha Summon Cinema must be open');
  await snap('03b_gacha_aaa_summon_cinema.png');

  await evalJs(`(() => {
    window.OasisModules.GachaCinema.closeCinema?.();
    window.OasisModules.GachaCinema.closeModal?.();
  })()`);
  await sleep(350);

  // Open Legendary Pet DIY Ticket Source-Code Forge & generate `"宇智波佐助"` SR/SSR pixel pet!
  const s3SasukeForge = await evalJs(`(async () => {
    if (window.DioramaState?.addLegendaryPetTicket) {
      window.DioramaState.addLegendaryPetTicket(1);
    }
    window.OasisModules.GachaCinema.openLegendaryPetForgeModal();
    await new Promise(r => setTimeout(r, 400));
    const codeTa = document.getElementById('ogc-forge-code-text');
    const promptInp = document.getElementById('ogc-forge-prompt-input');
    if (codeTa) {
      codeTa.value = 'export async function unleashSusanooChidori(chakra) {\\n  const sharingan = lockTarget(chakra);\\n  return await executeLightningBlade(sharingan, { zeroLatency: true });\\n}';
      codeTa.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (promptInp) {
      promptInp.value = '宇智波佐助 · 轮回眼须佐能乎雷切';
      promptInp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const submitBtn = document.getElementById('ogc-forge-submit-btn');
    if (submitBtn) submitBtn.click();
    for (let i = 0; i < 45; i++) {
      await new Promise(r => setTimeout(r, 160));
      if (submitBtn && !submitBtn.disabled) break;
    }
    await new Promise(r => setTimeout(r, 200));
    const rarityTxt = document.getElementById('ogc-forge-preview-rarity')?.innerText || '';
    const nameTxt = document.getElementById('ogc-forge-preview-name')?.innerText || '';
    const savedPet = window.DioramaState?.state?.customAiPet;
    return {
      rarityTxt,
      nameTxt,
      savedRarity: savedPet?.rarity,
      gridRows: savedPet?.visualSpec?.pixelGrid16x16?.length || 0,
    };
  })()`);
  assert.ok(['SR', 'SSR'].includes(s3SasukeForge.savedRarity), `Legendary Ticket Sasuke pet must be SR or SSR, got ${s3SasukeForge.savedRarity}`);
  assert.equal(s3SasukeForge.gridRows, 16, 'Sasuke custom pet must include 16x16 pixelGrid16x16');
  await snap('03c_legendary_pet_forge_sasuke_sr_ssr.png');

  await evalJs(`(() => { window.OasisModules.GachaCinema.closeLegendaryPetForgeModal?.(); })()`);
  await sleep(300);

  // =========================================================================
  // SCREENSHOT 4: Neighbor Skill Base Guardian Pet `💤` Stealth State &
  //               Mandatory RPG Pet Battle Modal (`⚔️ 灵宠护园遭遇战`)!
  // =========================================================================
  const s4Stealth = await evalJs(`(async () => {
    window.DioramaScene.switchScene('neighbor', { x: 0.66, y: 0.42 }, { instant: true });
    await new Promise(r => setTimeout(r, 600));
    const curNeighborDept = window.DioramaState?.state?.visitingNeighborDeptId || 'dept_search';
    window.OasisModules.PetGardenAI.setNeighborGuardStateOverride('dept_search', 'sleeping');
    window.OasisModules.PetGardenAI.setNeighborGuardStateOverride(curNeighborDept, 'sleeping');
    const ents = window.DioramaScene.getEntities('neighbor') || [];
    for (const e of ents) {
      if (e.deptId) window.OasisModules.PetGardenAI.setNeighborGuardStateOverride(e.deptId, 'sleeping');
    }
    await new Promise(r => setTimeout(r, 700));
    const gs = window.OasisModules.PetGardenAI.getNeighborGuardState(curNeighborDept);
    return { state: gs.state, bubble: gs.bubble, label: gs.label, dept: curNeighborDept };
  })()`);
  assert.equal(s4Stealth.state, 'sleeping', 'Neighbor guardian pet must enter sleeping 💤 stealth state');
  await snap('04a_neighbor_guardian_pet_sleeping_stealth.png');

  // Switch Guardian Pet to `alert` and trigger Neighbor Skill Raid -> opens RPG Pet Battle Modal!
  const s4BattleModal = await evalJs(`(async () => {
    const curNeighborDept = window.DioramaState?.state?.visitingNeighborDeptId || 'dept_search';
    window.OasisModules.PetGardenAI.setNeighborGuardStateOverride(curNeighborDept, 'alert');
    window.OasisModules.PetGardenAI.setNeighborGuardStateOverride('dept_search', 'alert');
    window.OasisModules.PetGardenAI.attemptNeighborSkillRaid({
      deptId: curNeighborDept,
      plotIdx: 0,
      skillWork: { id: 'wk_raid_demo_1', title: '跨部门自动化巡检神技 Skill', category: '技术', author: '隔壁架构师 #108' },
    });
    await new Promise(r => setTimeout(r, 950));
    const leftCvs = document.getElementById('oasis-clash-left-cvs');
    const rightCvs = document.getElementById('oasis-clash-right-cvs');
    const instantBtn = document.getElementById('oasis-clash-instant-btn');
    return {
      duelModalVisible: Boolean(leftCvs && rightCvs),
      hasInstantBtn: Boolean(instantBtn),
      bodyHasBattleTitle: document.body.innerText.includes('灵宠') && (document.body.innerText.includes('战') || document.body.innerText.includes('HP')),
    };
  })()`);
  assert.equal(s4BattleModal.duelModalVisible, true, 'Alert neighbor raid must open RPG Pet Duel Modal with both pet canvases');
  await snap('04b_neighbor_rpg_pet_battle_modal.png');

  // Settle & close the battle modal cleanly
  await evalJs(`(async () => {
    const instantBtn = document.getElementById('oasis-clash-instant-btn');
    if (instantBtn) instantBtn.click();
    await new Promise(r => setTimeout(r, 450));
    const closeBtns = [...document.querySelectorAll('button')].filter(b => /收下|返回|关闭|完成/.test(b.textContent || ''));
    for (const b of closeBtns) {
      if (b.offsetParent !== null) b.click();
    }
    window.OasisModules.PetGardenAI.setNeighborGuardStateOverride('dept_search', null);
  })()`);
  await sleep(350);

  // =========================================================================
  // SCREENSHOT 5: Golden-Light Guide Mode Spotlight/Beam + Strict Lock +
  //               `⏭️ 跳过并关闭金光指引` Button!
  // =========================================================================
  const s5GoldenGuide = await evalJs(`(async () => {
    window.__OASIS_E2E_SKIP_GOLDEN_GUIDE__ = false;
    window.DioramaScene.switchScene('studio', { x: 0.68, y: 0.51 }, { instant: true, force: true });
    window.DioramaState.state.seatedAtDesk = false;
    await new Promise(r => setTimeout(r, 400));
    window.OasisGoldenGuide.reset();
    window.OasisGoldenGuide.start();
    await new Promise(r => setTimeout(r, 900));
    // Advance to step_gacha_portal and place player at (0.68, 0.51) so player + golden floor arrow trail + East Gacha Portal heavenly beam are all framed together!
    window.OasisGoldenGuide.advanceStep?.();
    window.DioramaState.state.seatedAtDesk = false;
    window.DioramaScene.switchScene('studio', { x: 0.68, y: 0.51 }, { instant: true, force: true });
    await new Promise(r => setTimeout(r, 650));
    const skipBtn = document.getElementById('oasis-golden-guide-skip-btn');
    const skipRect = skipBtn ? skipBtn.getBoundingClientRect() : null;
    const blockedUnrelated = !window.OasisGoldenGuide.isActionAllowed({ type: 'portal', toMap: 'plaza' });
    const allowedTarget = window.OasisGoldenGuide.isActionAllowed({ type: 'portal', toMap: 'gacha_hall', entityId: 'portal_studio_to_gacha_hall' });
    return {
      isActive: window.OasisGoldenGuide.isActive(),
      stepId: window.OasisGoldenGuide.getCurrentStepId(),
      skipVisible: Boolean(skipBtn && skipRect && skipRect.width > 80),
      skipText: skipBtn ? skipBtn.innerText : '',
      blockedUnrelated,
      allowedTarget,
    };
  })()`);
  assert.equal(s5GoldenGuide.isActive, true, 'OasisGoldenGuide must be active');
  assert.equal(s5GoldenGuide.skipVisible, true, '#oasis-golden-guide-skip-btn must be prominently visible');
  assert.equal(s5GoldenGuide.blockedUnrelated, true, 'Unrelated actions must be blocked during Golden Guide');
  await snap('05_golden_light_guide_beam_and_skip_btn.png');

  // Click skip button & verify it unlocks immediately!
  const afterSkipGuide = await evalJs(`(() => {
    document.getElementById('oasis-golden-guide-skip-btn')?.click();
    return {
      isActive: window.OasisGoldenGuide.isActive(),
      isDone: window.OasisGoldenGuide.isDone(),
    };
  })()`);
  assert.equal(afterSkipGuide.isActive, false, 'Clicking skip must immediately deactivate Golden Guide');
  assert.equal(afterSkipGuide.isDone, true, 'Skipping Golden Guide must persist completion');
  await sleep(350);

  // =========================================================================
  // SCREENSHOT 6: Wise Hooded Elder BP Sprite + Iron Man Mark 85 Multi-Drone Unibeam +
  //               16-Character JP Roster + Multiplayer QQ Music Jukebox Modal!
  // =========================================================================
  // 6a) Wise Hooded Elder BP on `sanctuary` (`bp_healing` mode) + World Tree / BP Dialogue Portrait (kind bearded face, ZERO black silhouette!)
  const s6aElder = await evalJs(`(async () => {
    window.DioramaScene.switchScene('sanctuary', { x: 0.45, y: 0.62 }, { instant: true, force: true, sanctuaryMode: 'bp_healing', skipPicker: true });
    window.DioramaScene.setSanctuaryMode?.('bp_healing', { silent: true, closePicker: true });
    await new Promise(r => setTimeout(r, 950));
    return { map: window.DioramaScene.getCurrentScene() };
  })()`);
  assert.equal(s6aElder.map, 'sanctuary');
  await snap('06a_sanctuary_wise_hooded_elder_bp_world.png');

  const s6aElderModal = await evalJs(`(async () => {
    window.DioramaDialogue?.openWorldTreeDialogue?.();
    await new Promise(r => setTimeout(r, 650));
    const html = document.body.innerHTML;
    return {
      hasElderSprite: html.includes('npc_bp_hooded_elder.png'),
      hasAnonBanner: document.body.innerText.includes('匿名') && document.body.innerText.includes('BP'),
    };
  })()`);
  assert.equal(s6aElderModal.hasElderSprite, true, 'BP dialogue must render npc_bp_hooded_elder.png portrait');
  assert.equal(s6aElderModal.hasAnonBanner, true, 'BP dialogue must prominently display anonymity guarantee');
  await snap('06b_bp_dialogue_hooded_elder_portrait.png');

  await evalJs(`(() => {
    window.OasisDialogue?.close?.();
    window.DioramaDialogue?.closeDialogue?.();
    const escBtns = [...document.querySelectorAll('button')].filter(b => /Esc 关闭|关闭 ×/.test(b.textContent || ''));
    for (const b of escBtns) {
      if (b.offsetParent !== null) b.click();
    }
  })()`);
  await sleep(350);

  // 6b) Iron Man Mark 85 Multi-Drone Unibeam Ultimate in US Courtyard (Phase 2 at ~2.5s!)
  const s6bIronManUlt = await evalJs(`(async () => {
    window.DioramaScene.setCourtyardCtrlCollapsed(true);
    window.DioramaScene.setCountryWing('us');
    window.DioramaScene.switchScene('courtyard', { x: 0.46, y: 0.56 }, { instant: true });
    await new Promise(r => setTimeout(r, 600));
    window.OasisCourtyardCameos.setPreviewCameo('us', 'us_ironman');
    window.OasisCourtyardCameos.triggerUltimate('us_ironman');
    await new Promise(r => setTimeout(r, 2550)); // Phase 2: 6 Orbiting Iron Legion Drones + Converging Beams + Massive Unibeam!
    return {
      ultActive: window.OasisCourtyardCameos.isUltimateActiveForWing('us'),
      cameoId: window.OasisCourtyardCameos.getActiveCameoForWing('us')?.id,
    };
  })()`);
  assert.equal(s6bIronManUlt.ultActive, true, 'Iron Man Mark 85 Ultimate must be active in US courtyard');
  assert.equal(s6bIronManUlt.cameoId, 'us_ironman');
  await snap('06c_us_ironman_mark85_multi_drone_unibeam.png');

  // 6c) 16-Character JP Courtyard Roster (showing `全部 (16)` & Romance Anime Kaguya/Marin/Mitsuha + AI Chat)
  const s6cJpRoster = await evalJs(`(async () => {
    window.DioramaScene.setCountryWing('jp');
    window.DioramaScene.switchScene('courtyard', { x: 0.40, y: 0.55 }, { instant: true });
    await new Promise(r => setTimeout(r, 650));
    window.OasisCourtyardCameos.setPreviewCameo('jp', 'jp_kaguya');
    window.OasisCourtyardCameos.openDialogue('jp');
    await new Promise(r => setTimeout(r, 500));
    await window.OasisCourtyardCameos.handleUserSay('辉夜大小姐，今天樱花庭院的下午茶推荐什么？');
    await new Promise(r => setTimeout(r, 600));
    const modal = document.getElementById('oasis-cameo-dialogue-modal');
    return {
      jpCount: window.OasisCourtyardCameos.CAMEO_ROSTER.jp.length,
      cnCount: window.OasisCourtyardCameos.CAMEO_ROSTER.cn.length,
      usCount: window.OasisCourtyardCameos.CAMEO_ROSTER.us.length,
      modalText: modal ? modal.innerText : '',
    };
  })()`);
  assert.equal(s6cJpRoster.jpCount, 16);
  assert.equal(s6cJpRoster.cnCount, 16);
  assert.equal(s6cJpRoster.usCount, 16);
  assert.ok(s6cJpRoster.modalText.includes('16') && s6cJpRoster.modalText.includes('四宫辉夜'), 'JP Cameo modal must show 16-character roster and Kaguya');
  await snap('06d_jp_16_cameos_romance_kaguya_ai_chat.png');

  await evalJs(`(() => { window.OasisCourtyardCameos.closeDialogue(); })()`);
  await sleep(300);

  // 6d) Multiplayer QQ Music Courtyard DJ Jukebox Modal + Broadcast Sync + Opt-Out Toggle!
  const s6dJukebox = await evalJs(`(async () => {
    window.OasisBgmEngine.setListenToSharedJukebox(true);
    await window.OasisBgmEngine.broadcastCourtyardJukebox({
      wing: 'jp',
      trackId: 'qq_yoasobi_idol',
      title: '晴天 · 庭院木吉他版',
      artist: '周杰伦 (QQ音乐点播)',
      audioUrl: 'media/bgm/bgm_courtyard_jp.mp3?v=33.0',
      djAlias: '樱花水獭DJ #253',
    });
    await window.OasisBgmEngine.pollCourtyardJukeboxOnce('jp');
    window.OasisBgmEngine.openVinylJukeboxModal('jp');
    await new Promise(r => setTimeout(r, 450));
    const qqInp = document.getElementById('ovj-qq-search-input');
    if (qqInp) {
      qqInp.value = '周杰伦《晴天》 https://c6.y.qq.com/base/fcgi-bin/u?__=demo';
      qqInp.dispatchEvent(new Event('input', { bubbles: true }));
    }
    const modal = document.getElementById('oasis-vinyl-jukebox-modal');
    const optBtn = document.getElementById('ovj-optout-toggle-btn');
    const pillText = document.getElementById('oasis-bgm-pill')?.innerText || '';
    return {
      modalOpen: Boolean(modal),
      hasOptOutBtn: Boolean(optBtn),
      modalText: modal ? modal.innerText : '',
      pillText,
    };
  })()`);
  assert.equal(s6dJukebox.modalOpen, true, 'Multiplayer QQ Music Jukebox modal must open');
  assert.equal(s6dJukebox.hasOptOutBtn, true, 'Jukebox modal must render 1-click Opt-Out toggle button');
  await snap('06e_multiplayer_qq_music_jukebox_modal.png');

  // Final Audio & Zero-Error Gate
  assert.ok(loadedAudioUrls.some(u => u.includes('bgm_gacha_jjk.mp3')), `Expected JJK Gacha BGM load, got: ${loadedAudioUrls.join(', ')}`);
  assert.ok(loadedAudioUrls.some(u => u.includes('ult_us_ironman.mp3')), `Expected Iron Man Ultimate SFX load, got: ${loadedAudioUrls.join(', ')}`);
  assert.equal(exceptions.length, 0, `Browser JS exceptions: ${exceptions.join('; ')}`);
  assert.equal(httpErrors.length, 0, `HTTP 4xx/5xx asset errors: ${httpErrors.join(', ')}`);
});
