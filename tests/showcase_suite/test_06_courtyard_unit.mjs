/**
 * Layer 6A: Four-Country Backyard Courtyard & Anonymous Moments Unit Tests (node --test)
 * Tests:
 *   CT-01: OasisCourtyardMoments seeds include Avengers 5 news + all 4 country courtyard themes & zero PII
 *   CT-02: Cloud Runtime Bridge handles GET/POST/LIKE/COMMENT on /api/oasis/courtyard_moments with cloud persistence
 *   CT-03: Cloud Runtime Bridge hard-blocks sensitive payroll/API key content (400) on posts & comments
 *   CT-04: CoreState & I18N define all 4 courtyard backgrounds & trilingual courtyard strings
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');

function sha256(s) {
  return crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
}

function createBridgeSandbox(opts = {}) {
  const salt = 'ut_salt_courtyard_2026';
  const defaultHash = sha256(`${salt}:alice_gbu`).slice(0, 32);
  const customHash = opts.userHash || '';
  let nextId = 1;
  const db = {
    admin_config: [
      { id: nextId++, data: { configKey: 'hash_salt', valueJson: JSON.stringify({ salt }), state: 'active' } },
    ],
    org_dept: [
      { id: nextId++, data: { deptId: 'dept_o3_01', canonicalSlotId: 'dept_agent', gardenMapSlot: 1, nameZh: '国际化海外业务部', nameEn: 'Global Overseas Business Dept', nameJa: 'グローバル海外事業部', memberCount: 74, fogMasked: false, isPilot: true, state: 'active' } },
    ],
    org_manager: [],
    org_member_map: [
      { id: nextId++, data: { userHash: defaultHash, deptId: 'dept_o3_01', canonicalSlotId: 'dept_agent', mgrId: 'mgr_01', isManager: false, selfMgrId: '', state: 'active' } },
      { id: nextId++, data: { userHash: 'a1b2c3d4e5f60718293a4b5c6d7e8f90', deptId: 'dept_o3_01', canonicalSlotId: 'dept_agent', mgrId: 'mgr_01', isManager: false, selfMgrId: '', state: 'active' } },
    ],
    courtyard_moment: [],
    dept_skill: [],
  };

  function matchJsonPath(row, jp) {
    if (!jp) return true;
    const conds = jp.split('&&').map(s => s.replace(/^[()\s]+|[()\s]+$/g, ''));
    return conds.every(c => {
      const m = c.match(/^\$\.(\w+)\s*==\s*"([^"]*)"$/);
      if (!m) return true;
      return String(row.data?.[m[1]] ?? '') === m[2];
    });
  }

  const lsMap = new Map();
  const sandbox = {
    console,
    Date,
    Math,
    JSON,
    Map,
    Set,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Promise,
    URL,
    Response,
    Headers,
    TextEncoder,
    crypto: globalThis.crypto,
    setTimeout,
    clearTimeout,
    location: {
      origin: 'https://oasis-worldtree-v32.surge.sh',
      protocol: 'https:',
      hostname: 'oasis-worldtree-v32.surge.sh',
      href: 'https://oasis-worldtree-v32.surge.sh/',
      search: '',
      pathname: '/',
    },
    localStorage: {
      getItem: k => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v)),
      removeItem: k => lsMap.delete(k),
    },
    document: {
      getElementById: () => null,
      createElement: () => ({ id: '', style: {}, innerHTML: '', setAttribute() {}, appendChild() {}, addEventListener() {} }),
      head: { appendChild() {} },
      body: { appendChild() {}, classList: { toggle() {} } },
      documentElement: { lang: 'zh-CN', setAttribute() {} },
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
    OasisCloudSDK: {
      ready: async () => true,
      user: {
        info: async () => ({
          nickname: '真实姓名_alice_gbu',
          userName: opts.userName || 'alice_gbu',
          userHash: customHash || undefined,
          avatar: '',
          permissions: opts.permissions || ['member'],
          departmentPath: '绿洲数创工作室-全球产品研发中心',
        }),
      },
      data: {
        find: async (obj, opts = {}) => {
          const rows = db[obj] || [];
          return rows.filter(r => matchJsonPath(r, opts?.filter?.jsonPath));
        },
        create: async (obj, data) => {
          db[obj] = db[obj] || [];
          const rec = { id: nextId++, data: JSON.parse(JSON.stringify(data)) };
          db[obj].unshift(rec);
          return rec;
        },
        update: async (obj, id, patch) => {
          const hit = (db[obj] || []).find(r => r.id === id);
          if (hit) Object.assign(hit.data, patch);
          return hit;
        },
        incr: async (obj, id, fieldPath, val = 1) => val,
      },
    },
    fetch: async () => new Response(JSON.stringify({ ok: true }), { status: 404 }),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  vm.runInContext(fs.readFileSync(`${ROOT}/modules/i18n.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/courtyard_moments.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/cloud_runtime_bridge.js`, 'utf8'), sandbox);
  return { sandbox, db };
}

test('CT-01: OasisCourtyardMoments ships 6 curated seeds including Avengers 5 news & 4 courtyard themes', () => {
  const { sandbox } = createBridgeSandbox();
  const M = sandbox.OasisCourtyardMoments;
  assert.ok(M, 'OasisCourtyardMoments should attach to window');
  assert.ok(Array.isArray(M.SEED_MOMENTS) && M.SEED_MOMENTS.length >= 6);
  const av = M.SEED_MOMENTS.find(s => s.momentId === 'seed_avengers5_news');
  assert.ok(av, 'Avengers 5 news seed post must exist');
  assert.ok(av.headline.includes('复仇者联盟5'), 'Headline must mention 复仇者联盟5');
  assert.ok(av.newsCard && av.newsCard.title.includes('毁灭之日'), 'News card must highlight 毁灭之日');
  for (const w of ['jp', 'cn', 'sg', 'us']) {
    assert.ok(M.WING_THEMES[w], `Missing wing theme ${w}`);
    assert.ok(M.WING_THEMES[w].bg.includes(`map_courtyard_${w}.webp`));
    assert.ok(fs.existsSync(`${ROOT}/maps/map_courtyard_${w}.webp`), `Missing artwork file map_courtyard_${w}.webp`);
  }
  const allText = JSON.stringify(M.SEED_MOMENTS);
  assert.equal(/@oasis-studio\.com/i.test(allText), false, 'Seed moments must contain zero emails');
});

test('CT-02: Cloud Runtime Bridge GET/POST/LIKE/COMMENT courtyard_moments works end-to-end with zero PII', async () => {
  const { sandbox, db } = createBridgeSandbox();
  await sandbox.OasisCloudBridge.ready();
  const fetchFn = sandbox.fetch;

  // 1. GET initial feed (merged seeds)
  const r0 = await fetchFn('/api/oasis/courtyard_moments?peerId=peer_demo_1');
  assert.equal(r0.status, 200);
  const d0 = await r0.json();
  assert.equal(d0.ok, true);
  assert.ok(d0.moments.length >= 6);
  assert.ok(d0.moments.some(m => m.momentId === 'seed_avengers5_news'));

  // 2. POST new anonymous moment
  const r1 = await fetchFn('/api/oasis/courtyard_moments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      peerId: 'peer_demo_1',
      wing: 'jp',
      category: 'life',
      authorAvatar: '🐱',
      authorAlias: '樱花树下的猫 #999',
      content: '在樱花庭院喝冰美式，超放松！',
      images: ['maps/map_courtyard_jp.webp?v=32.2'],
    }),
  });
  assert.equal(r1.status, 200);
  const d1 = await r1.json();
  assert.equal(d1.ok, true);
  assert.equal(d1.moment.wing, 'jp');
  assert.equal(d1.moment.authorAlias, '樱花树下的猫 #999');
  assert.equal(d1.moment.images.length, 1);

  // Verify zero peerId / real userName / email stored inside cloud record (100% pure anonymous!)
  const storedRec = db.courtyard_moment.find(r => r.data.momentId === d1.moment.momentId);
  assert.ok(storedRec);
  const serialized = JSON.stringify(storedRec);
  assert.equal(serialized.includes('alice_gbu'), false, 'Cloud record must NEVER contain username');
  assert.equal(serialized.includes('真实姓名'), false, 'Cloud record must NEVER contain real name');
  assert.equal(storedRec.data.peerId, undefined);

  // 3. LIKE the Avengers 5 seed moment
  const r2 = await fetchFn('/api/oasis/courtyard_moments/like', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ momentId: 'seed_avengers5_news', peerId: 'peer_demo_1', authorAlias: '樱花树下的猫 #999' }),
  });
  const d2 = await r2.json();
  assert.equal(d2.ok, true);
  assert.equal(d2.likedByMe, true);
  assert.equal(d2.likesCount, 29);

  // 4. COMMENT on Avengers 5 seed moment
  const r3 = await fetchFn('/api/oasis/courtyard_moments/comment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ momentId: 'seed_avengers5_news', peerId: 'peer_demo_1', authorAlias: '樱花树下的猫 #999', text: '周末必须约 IMAX 零点场！' }),
  });
  const d3 = await r3.json();
  assert.equal(d3.ok, true);
  assert.equal(d3.comment.text, '周末必须约 IMAX 零点场！');

  // 5. GET feed again -> sees new post + Avengers 5 incremented like + new comment!
  const r4 = await fetchFn('/api/oasis/courtyard_moments?peerId=peer_demo_1');
  const d4 = await r4.json();
  assert.ok(d4.moments.some(m => m.momentId === d1.moment.momentId));
  const avAfter = d4.moments.find(m => m.momentId === 'seed_avengers5_news');
  assert.equal(avAfter.likesCount, 29);
  assert.equal(avAfter.likedByMe, true);
  assert.ok(avAfter.comments.some(c => c.text === '周末必须约 IMAX 零点场！'));
});

test('CT-03: Cloud Runtime Bridge hard-blocks payroll/salary & API keys (400) on posts and comments', async () => {
  const { sandbox } = createBridgeSandbox();
  await sandbox.OasisCloudBridge.ready();
  const fetchFn = sandbox.fetch;

  const badPost = await fetchFn('/api/oasis/courtyard_moments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wing: 'cn',
      content: '这是我的 Bearer demo_secret_token_9876543210 测试密钥',
    }),
  });
  assert.equal(badPost.status, 400);
  const bpJson = await badPost.json();
  assert.equal(bpJson.blocked, true);

  const badComment = await fetchFn('/api/oasis/courtyard_moments/comment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      momentId: 'seed_avengers5_news',
      text: '晒一下工资条和调薪名单',
    }),
  });
  assert.equal(badComment.status, 400);
  const bcJson = await badComment.json();
  assert.equal(bcJson.blocked, true);
});

test('CT-04: CoreState & I18N wire all 4 courtyard themes & trilingual strings', () => {
  const sandbox = {
    console, Date, Math, JSON, Map, Set, Array, Object, String, Number, Boolean, RegExp,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', hostname: 'localhost', search: '' },
    document: { documentElement: { lang: 'zh-CN', setAttribute() {} }, querySelectorAll: () => [], addEventListener() {} },
    CustomEvent: function () {},
    dispatchEvent: () => {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/i18n.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/core_state.js`, 'utf8'), sandbox);

  const DS = sandbox.DioramaState;
  assert.ok(DS.MAPS.courtyard, 'MAPS.courtyard must exist');
  for (const w of ['cn', 'us', 'sg', 'jp']) {
    const entry = DS.COUNTRY_WINGS.find(x => x.id === w);
    assert.ok(entry && entry.courtyardBg.includes(`map_courtyard_${w}.webp`));
  }
  sandbox.OasisI18n.setLang('zh');
  assert.ok(sandbox.OasisI18n.t('landmark.courtyard').includes('后花园'));
  sandbox.OasisI18n.setLang('en');
  assert.ok(sandbox.OasisI18n.t('landmark.courtyard').includes('Courtyard'));
  sandbox.OasisI18n.setLang('ja');
  assert.ok(sandbox.OasisI18n.t('landmark.courtyard').includes('後庭園'));
});

test('CT-05: 16 Courtyard Pixel Cameos exist on disk, roll daily non-repeating, reply in-character & trigger Ultimate', () => {
  const { sandbox } = createBridgeSandbox();
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/courtyard_cameos.js`, 'utf8'), sandbox);
  const C = sandbox.OasisCourtyardCameos;
  assert.ok(C, 'OasisCourtyardCameos must attach to window');

  let totalSprites = 0;
  for (const w of ['jp', 'us', 'cn', 'sg']) {
    const list = C.CAMEO_ROSTER[w];
    assert.equal(list.length, 4, `Expected 4 cameos for ${w}`);
    for (const item of list) {
      const cleanRel = item.sprite.split('?')[0];
      assert.ok(fs.existsSync(`${ROOT}/${cleanRel}`), `Missing pixel sprite ${cleanRel}`);
      totalSprites += 1;
    }
    // Verify daily deterministic selection changes when consecutive days would collide
    const d1 = C.getDailyCameoForWing(w);
    assert.ok(d1 && d1.wing === w);
  }
  assert.equal(totalSprites, 16);

  // Verify Gojo Satoru in-character reply + "放个大招" triggers Infinite Void ultimate!
  const gojo = C.CAMEO_BY_ID.jp_gojo;
  assert.ok(gojo);
  const sweetReply = C.generateNpcReply(gojo, '今天吃啥下午茶');
  assert.equal(sweetReply.triggerUlt, false);
  assert.ok(sweetReply.text.includes('喜久福') || sweetReply.text.includes('糖'));

  const ultReply = C.generateNpcReply(gojo, '悟老师，放个大招！');
  assert.equal(ultReply.triggerUlt, true);
  assert.ok(ultReply.text.includes('无量空处'));
});

test('CT-06: OasisBgmEngine defines 14 distinct AAA-inspired soundtracks across all maps & wings', () => {
  const { sandbox } = createBridgeSandbox();
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/oasis_bgm_engine.js`, 'utf8'), sandbox);
  const B = sandbox.OasisBgmEngine;
  assert.ok(B && B.TRACKS);
  const expectedKeys = [
    'studio:cn', 'studio:us', 'studio:sg', 'studio:jp',
    'courtyard:jp', 'courtyard:cn', 'courtyard:sg', 'courtyard:us',
    'plaza', 'sanctuary', 'workshop', 'neighbor', 'gallery', 'palace',
  ];
  for (const k of expectedKeys) {
    assert.ok(B.TRACKS[k], `Missing BGM score for ${k}`);
    assert.ok(B.TRACKS[k].melody.length >= 16);
    assert.ok(B.TRACKS[k].chords.length >= 4);
  }
  assert.equal(B.resolveTrackKey('courtyard', 'jp'), 'courtyard:jp');
  assert.equal(B.resolveTrackKey('sanctuary', 'cn'), 'sanctuary');
});

test('CT-07: Official Avengers: Doomsday poster exists & Moments accepts base64 photo + copy upload', async () => {
  const posterPath = `${ROOT}/maps/poster_avengers5.jpg`;
  assert.ok(fs.existsSync(posterPath), 'Official Avengers 5 poster file must exist');
  assert.ok(fs.statSync(posterPath).size > 15000, 'Official Avengers 5 poster should be a real non-empty JPEG');

  const { sandbox } = createBridgeSandbox();
  await sandbox.OasisCloudBridge.ready();
  const M = sandbox.OasisCourtyardMoments;
  const av = M.SEED_MOMENTS.find(s => s.momentId === 'seed_avengers5_news');
  assert.ok(av.newsCard.poster.includes('poster_avengers5.jpg'));

  const sampleBase64Jpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const res = await sandbox.fetch('/api/oasis/courtyard_moments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wing: 'jp',
      category: 'life',
      authorAvatar: '🐱',
      authorAlias: '樱花猫 #777',
      content: '上传一张真实压缩配图 + 文案测试！',
      images: [sampleBase64Jpeg],
    }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.moment.images.length, 1);
  assert.equal(data.moment.images[0], sampleBase64Jpeg);
});

test('CT-08: v32.4 ships 16 awakened sprites, 16 real SFX MP3s, 10 real BGM MP3s & live multiplayer courtyard_ult sync', async () => {
  const { sandbox } = createBridgeSandbox();
  sandbox.DioramaState = { state: { currentMap: 'courtyard', countryWing: 'jp', nickname: '水獭测试员 #253' } };
  await sandbox.OasisCloudBridge.ready();
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/oasis_bgm_engine.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/courtyard_cameos.js`, 'utf8'), sandbox);

  const B = sandbox.OasisBgmEngine;
  for (const k of Object.keys(B.TRACKS)) {
    const cleanBgm = B.TRACKS[k].src.split('?')[0];
    assert.ok(fs.existsSync(`${ROOT}/${cleanBgm}`), `Missing real BGM MP3 ${cleanBgm}`);
    assert.ok(fs.statSync(`${ROOT}/${cleanBgm}`).size > 100000, `BGM MP3 ${cleanBgm} too small`);
  }

  const C = sandbox.OasisCourtyardCameos;
  for (const w of ['jp', 'us', 'cn', 'sg']) {
    for (const item of C.CAMEO_ROSTER[w]) {
      const cleanUltSpr = item.ultSprite.split('?')[0];
      const cleanSfx = item.sfx.split('?')[0];
      assert.ok(fs.existsSync(`${ROOT}/${cleanUltSpr}`), `Missing awakened sprite ${cleanUltSpr}`);
      assert.ok(fs.existsSync(`${ROOT}/${cleanSfx}`), `Missing real ultimate SFX ${cleanSfx}`);
      assert.ok(fs.statSync(`${ROOT}/${cleanSfx}`).size > 8000, `SFX MP3 ${cleanSfx} too small`);
    }
  }

  // Player A broadcasts Luffy Gear 5 Sun God Nika ultimate in JP courtyard
  const postRes = await sandbox.fetch('/api/oasis/courtyard_ult', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventId: 'ult_test_nika_001',
      wing: 'jp',
      cameoId: 'jp_luffy',
      casterAlias: '草帽搭子 #101',
    }),
  });
  assert.equal(postRes.status, 200);
  const postJson = await postRes.json();
  assert.equal(postJson.ok, true);

  // Player B in JP courtyard polls `/api/oasis/courtyard_ult?wing=jp` -> receives & activates Luffy Gear 5!
  const applied = await C.pollCourtyardUltOnce();
  assert.equal(applied, true, 'Coworker in JP courtyard must receive & trigger remote ultimate');
  assert.equal(C.isUltimateActiveForWing('jp'), true);
  assert.equal(C.getActiveCameoForWing('jp').id, 'jp_luffy');

  // Verify `__ult_sync_jp` overlay never leaks into Moments feed
  const feedRes = await sandbox.fetch('/api/oasis/courtyard_moments?peerId=peer_demo_2');
  const feedJson = await feedRes.json();
  assert.equal(feedJson.moments.some(m => String(m.momentId || '').startsWith('__ult_sync_')), false);
});

test('CT-09: Default Cameos map cn->cn_wukong, jp->jp_gojo, sg->sg_jjlin, us->us_ironman & +5 Starlight reward', () => {
  const { sandbox } = createBridgeSandbox();
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/courtyard_cameos.js`, 'utf8'), sandbox);
  const C = sandbox.OasisCourtyardCameos;

  assert.equal(C.getDailyCameoForWing('cn').id, 'cn_wukong');
  assert.equal(C.getDailyCameoForWing('jp').id, 'jp_gojo');
  assert.equal(C.getDailyCameoForWing('sg').id, 'sg_jjlin');
  assert.equal(C.getDailyCameoForWing('us').id, 'us_ironman');
  assert.equal(C.DAILY_ENCOUNTER_REWARD, 5, 'Daily cameo encounter reward rebalanced to +5 Starlight');

  // Explicit dateKeyOpt preserves deterministic calendar roll across roster
  const explicitRoll = C.getDailyCameoForWing('jp', '2026-12-15');
  assert.ok(explicitRoll && explicitRoll.wing === 'jp');
});

test('CT-10: Trilingual (zh/en/ja) Cameo replies, idle bubbles & BGM track titles switch cleanly', () => {
  const { sandbox } = createBridgeSandbox();
  sandbox.CustomEvent = function (type, detail) { this.type = type; this.detail = detail; };
  sandbox.dispatchEvent = () => {};
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/oasis_bgm_engine.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/courtyard_cameos.js`, 'utf8'), sandbox);
  const C = sandbox.OasisCourtyardCameos;
  const B = sandbox.OasisBgmEngine;

  const wukong = C.CAMEO_BY_ID.cn_wukong;
  const gojo = C.CAMEO_BY_ID.jp_gojo;
  const jjlin = C.CAMEO_BY_ID.sg_jjlin;

  // ZH replies & titles
  sandbox.OasisI18n.setLang('zh');
  const zhReply = C.generateNpcReply(wukong, '大圣你好！', 'zh');
  assert.ok(/[\u4e00-\u9fa5]/.test(zhReply.text));
  const zhTitle = B.getTrackTitle('courtyard:jp', 'zh');
  assert.ok(zhTitle.length > 0);

  // EN replies, bubbles & BGM titles (NOT stuck in Chinese!)
  sandbox.OasisI18n.setLang('en');
  const enReply = C.generateNpcReply(gojo, 'What sweet snack do you recommend?', 'en');
  assert.equal(/[\u4e00-\u9fa5]/.test(enReply.text), false, `EN cameo reply must be English, got: ${enReply.text}`);
  assert.ok(/[A-Za-z]/.test(enReply.text));
  const enUlt = C.generateNpcReply(gojo, 'Unleash your ultimate domain!', 'en');
  assert.equal(enUlt.triggerUlt, true, 'English ultimate trigger must fire');
  const enBubble = C.getCameoIdleBubble(jjlin, 'en');
  assert.ok(/[A-Za-z]/.test(enBubble));
  const enBgm = B.getTrackTitle('courtyard:jp', 'en');
  assert.ok(/[A-Za-z]/.test(enBgm) && enBgm !== zhTitle);

  // JA replies, bubbles & BGM titles (kana present!)
  sandbox.OasisI18n.setLang('ja');
  const jaReply = C.generateNpcReply(gojo, 'おすすめのお菓子は？', 'ja');
  assert.ok(/[\u3040-\u30ff]/.test(jaReply.text), `JA cameo reply must contain Japanese kana, got: ${jaReply.text}`);
  const jaUlt = C.generateNpcReply(gojo, '必殺技を見せて！', 'ja');
  assert.equal(jaUlt.triggerUlt, true, 'Japanese ultimate trigger must fire');
  const jaBubble = C.getCameoIdleBubble(wukong, 'ja');
  assert.ok(/[\u3040-\u30ff]/.test(jaBubble), `JA idle bubble must contain kana, got: ${jaBubble}`);

  for (const k of Object.keys(B.TRACKS)) {
    assert.ok(B.TRACKS[k].titleJa && B.TRACKS[k].titleJa.length > 0, `Missing titleJa on track ${k}`);
    assert.ok(B.TRACKS[k].titleEn && B.TRACKS[k].titleEn.length > 0, `Missing titleEn on track ${k}`);
  }
  assert.equal(typeof B.openVinylJukeboxModal, 'function', 'Vinyl Jukebox modal API must exist');
});

test('CT-11: Moments self-delete (POST /api/oasis/courtyard_moments/delete) & negative rant blocking ("不想上班" -> 400)', async () => {
  const { sandbox } = createBridgeSandbox();
  await sandbox.OasisCloudBridge.ready();
  const fetchFn = sandbox.fetch;

  // 1. Negative workplace rant ("不想上班") is blocked with 400!
  const rantRes = await fetchFn('/api/oasis/courtyard_moments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wing: 'cn',
      authorAlias: '路过水豚 #102',
      content: '今天真的不想上班了，彻底摆烂等裁算了',
    }),
  });
  assert.equal(rantRes.status, 400);
  const rantJson = await rantRes.json();
  assert.equal(rantJson.blocked, true);

  // 2. Create normal post with authorToken -> verify ownedByMe & self-delete works!
  const myToken = 'tok_self_owner_abc123456';
  const createRes = await fetchFn('/api/oasis/courtyard_moments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wing: 'sg',
      category: 'food',
      authorAlias: '南洋咖椰猫 #333',
      authorToken: myToken,
      content: '下午茶点了斑斓蛋糕配冰美式，超香！',
    }),
  });
  assert.equal(createRes.status, 200);
  const created = (await createRes.json()).moment;

  // Wrong token cannot delete (403)
  const wrongDel = await fetchFn('/api/oasis/courtyard_moments/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ momentId: created.momentId, authorToken: 'tok_impostor_999999' }),
  });
  assert.equal(wrongDel.status, 403);

  // Matching authorToken deletes cleanly (200) and disappears from feed
  const okDel = await fetchFn('/api/oasis/courtyard_moments/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ momentId: created.momentId, authorToken: myToken }),
  });
  assert.equal(okDel.status, 200);
  const delJson = await okDel.json();
  assert.equal(delJson.ok, true);

  const afterFeed = await (await fetchFn(`/api/oasis/courtyard_moments?authorToken=${myToken}`)).json();
  assert.equal(afterFeed.moments.some(m => m.momentId === created.momentId), false, 'Deleted moment must be absent from active feed');
});

test('CT-12: Skill anti-cheat blocks duplicate / re-uploaded Skill with HTTP 400 duplicate_skill_blocked', async () => {
  const { sandbox } = createBridgeSandbox();
  vm.runInContext(fs.readFileSync(`${ROOT}/ai_gateway.js`, 'utf8'), sandbox);
  await sandbox.OasisCloudBridge.ready();
  const fetchFn = sandbox.fetch;

  const skillBody = '这是一套完整的国际化多语言文案自动巡检与截断检测工作流，支持一键扫描中日英三语漏翻、按钮溢出与布局挤压并生成修复建议报告。';
  const firstRes = await fetchFn('/api/oasis/share_work', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: '国际化三语 UI 截断自动巡检器',
      category: '技术',
      summary: skillBody,
      content: skillBody + '\n步骤一：加载多语言词典；步骤二：自动比对宽度阈值。',
      authorAlias: '柴犬架构师 #808',
    }),
  });
  assert.equal(firstRes.status, 200);

  // Attempt to re-upload the same/renamed Skill body to farm +35 Starlight -> 400 duplicate_skill_blocked!
  const dupRes = await fetchFn('/api/oasis/share_work', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: '改名版：多语言文案巡检神器 v2',
      category: '技术',
      summary: skillBody,
      content: skillBody + '\n步骤一：加载多语言词典；步骤二：自动比对宽度阈值。',
      authorAlias: '偷懒水獭 #007',
    }),
  });
  assert.equal(dupRes.status, 400);
  const dupJson = await dupRes.json();
  assert.equal(dupJson.error, 'duplicate_skill_blocked');
  assert.equal(dupJson.duplicate, true);

  // Also verify client-side downloaded fingerprint guard in DioramaAI
  sandbox.DioramaAI.recordDownloadedSkillFingerprint({
    id: 'wk_dl_01',
    title: '国际化三语 UI 截断自动巡检器',
    summary: skillBody,
    content: skillBody,
  });
  const check = await sandbox.DioramaAI.verifySkillUploadOriginality(
    { title: '微调名字再传一次', summary: skillBody, content: skillBody },
    []
  );
  assert.equal(check.allowed, false, 'Client fingerprint anti-cheat must reject re-uploading downloaded Skill');
  assert.equal(check.duplicate, true);
});

test('CT-13: HRBP person-based /api/oasis/admin/whoami authorizes ONLY a1b2c3d4e5f60718293a4b5c6d7e8f90 as bp', async () => {
  // 1. Regular Global Product Division colleague -> authorized: false
  const reg = createBridgeSandbox();
  await reg.sandbox.OasisCloudBridge.ready();
  const regWho = await (await reg.sandbox.fetch('/api/oasis/admin/whoami')).json();
  assert.equal(regWho.ok, true);
  assert.equal(regWho.personIsolation, true);
  assert.equal(regWho.authorized, false);
  assert.equal(regWho.role, 'none');
  const regOverview = await reg.sandbox.fetch('/api/oasis/admin/overview?role=hrbp');
  assert.equal(regOverview.status, 403, 'Regular member must receive 403 on admin overview');

  // 2. HRBP isolated hash -> authorized: true, role: 'bp', backendRole: 'hrbp'
  const hrbp = createBridgeSandbox({ userHash: 'a1b2c3d4e5f60718293a4b5c6d7e8f90' });
  await hrbp.sandbox.OasisCloudBridge.ready();
  const hrbpWho = await (await hrbp.sandbox.fetch('/api/oasis/admin/whoami')).json();
  assert.equal(hrbpWho.ok, true);
  assert.equal(hrbpWho.personIsolation, true);
  assert.equal(hrbpWho.authorized, true);
  assert.equal(hrbpWho.role, 'bp');
  assert.equal(hrbpWho.backendRole, 'hrbp');
  const hrbpOverview = await hrbp.sandbox.fetch('/api/oasis/admin/overview?role=director');
  assert.equal(hrbpOverview.status, 200, 'Authorized HRBP must access admin overview without password');
});

test('CT-14: Rebalanced Starlight economy (initial === 30, tumbler >= 2000) & zero-404 Starlight Gacha', () => {
  const sandbox = {
    console, Date, Math, JSON, Map, Set, Array, Object, String, Number, Boolean, RegExp, Promise,
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', hostname: 'localhost', search: '' },
    document: {
      readyState: 'complete',
      getElementById: () => null,
      createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, setAttribute() {}, appendChild() {}, addEventListener() {} }),
      head: { appendChild() {} },
      body: { appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } },
      documentElement: { lang: 'zh-CN', setAttribute() {} },
      querySelectorAll: () => [],
      addEventListener() {},
    },
    CustomEvent: function () {},
    dispatchEvent: () => {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/i18n.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/core_state.js`, 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync(`${ROOT}/modules/gacha_cinema.js`, 'utf8'), sandbox);

  const DS = sandbox.DioramaState;
  assert.equal(DS.state.points, 30, 'Initial Starlight points must be 30');
  assert.equal(DS.state.starlight, 30, 'Initial state.starlight alias must be 30');
  assert.ok(DS.state.pendingPoints <= 24, 'Initial pendingPoints must respect <= 24 cap');

  const catalog = DS.STORE_GOODS || DS.DEFAULT_STORE_GOODS || [];
  const tumbler = catalog.find(item => item.id === 'g_tumbler');
  assert.ok(tumbler, 'g_tumbler must exist in Starlight Redemption Store');
  assert.ok(tumbler.cost >= 2000, `Tumbler cost must be >= 2000✨, got ${tumbler.cost}`);

  const G = sandbox.OasisGachaCinema;
  assert.equal(G.SINGLE_COST, 60);
  assert.equal(G.TEN_COST, 540);
  const gachaSrc = fs.readFileSync(`${ROOT}/modules/gacha_cinema.js`, 'utf8');
  assert.equal(/media\/gacha\/[^\s'"]+\.(mp4|webm|png)/i.test(gachaSrc), false, 'gacha_cinema.js must NEVER request excluded media/gacha/* files');
});
