/**
 * Layer 2: Frontend & Cloud Runtime Bridge Unit Tests (Node.js native `node:test`)
 * Covers:
 *   - Trilingual I18N (ZH / EN / JA) map labels, portals, HUD pills & whispers
 *   - Cloud Runtime Bridge Global Product Division-Only Access Gate (matched vs outsider vs admin)
 *   - Zero-PII Cloud Write Anonymity Proof (tree_voice, mood_checkin, bp_whisper)
 *   - Cross-O-3 Manager Perspective Aggregation & <7 Fog Privacy Masking
 *   - Cloud Admin Auth + Password Rotation + Reply Lifecycle
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = new URL('../..', import.meta.url).pathname.replace(/\/$/, '');

function sha256(s) {
  return crypto.createHash('sha256').update(String(s), 'utf8').digest('hex');
}

function createcloud_syncHarness({ userName, permissions = ['member'], initialDb = null }) {
  const salt = 'ut_salt_gbu_2026';
  let nextId = 1;
  const db = initialDb || {
    admin_config: [
      { id: nextId++, data: { configKey: 'hash_salt', valueJson: JSON.stringify({ salt }), state: 'active' } },
      {
        id: nextId++,
        data: {
          configKey: 'role_passwords',
          valueJson: JSON.stringify({
            director: sha256(`${salt}:pwd:director:oasis-director`),
            dept_lead: sha256(`${salt}:pwd:dept_lead:oasis-lead`),
            bp: sha256(`${salt}:pwd:bp:oasis-hrbp`),
          }),
          state: 'active',
        },
      },
    ],
    org_dept: [
      { id: nextId++, data: { deptId: 'dept_o3_01', canonicalSlotId: 'dept_agent', gardenMapSlot: 1, nameZh: '国际化海外业务部', nameEn: 'Global Overseas Business Dept', nameJa: 'グローバル海外事業部', memberCount: 74, fogMasked: false, isPilot: true, state: 'active' } },
      { id: nextId++, data: { deptId: 'dept_o3_02', canonicalSlotId: 'dept_search', gardenMapSlot: 2, nameZh: '国际化AI技术部', nameEn: 'Global AI Technology Dept', nameJa: 'グローバルAI技術部', memberCount: 64, fogMasked: false, isPilot: false, state: 'active' } },
      { id: nextId++, data: { deptId: 'dept_o3_10', canonicalSlotId: 'dept_cs', gardenMapSlot: 10, nameZh: '国际化品牌与市场传播部', nameEn: 'Global Brand & Marketing Comms Dept', nameJa: 'グローバルブランド・マーケティング部', memberCount: 6, fogMasked: true, isPilot: false, state: 'active' } },
    ],
    org_manager: [
      { id: nextId++, data: { mgrId: 'mgr_01', mgrCode: 'M-01', labelZh: '管理者 M-01（跨2个O-3）', labelEn: 'Manager M-01 (Across 2 O-3 Depts)', labelJa: 'マネージャー M-01（2部門横断）', o3DeptIds: ['dept_o3_01', 'dept_o3_02'], o3DeptNamesZh: ['国际化海外业务部', '国际化AI技术部'], o3Count: 2, memberCount: 123, fogMasked: false, state: 'active' } },
      { id: nextId++, data: { mgrId: 'mgr_10', mgrCode: 'M-10', labelZh: '管理者 M-10（小微团队）', labelEn: 'Manager M-10', labelJa: 'マネージャー M-10', o3DeptIds: ['dept_o3_10'], o3DeptNamesZh: ['国际化品牌与市场传播部'], o3Count: 1, memberCount: 5, fogMasked: true, state: 'active' } },
    ],
    org_manager_dir: [
      { id: nextId++, data: { mgrId: 'mgr_01', displayName: '测试总监甲（M-01）', state: 'active' } },
      { id: nextId++, data: { mgrId: 'mgr_10', displayName: '测试经理乙（M-10）', state: 'active' } },
    ],
    org_member_map: [
      { id: nextId++, data: { userHash: sha256(`${salt}:alice_gbu`).slice(0, 32), deptId: 'dept_o3_01', canonicalSlotId: 'dept_agent', mgrId: 'mgr_01', isManager: false, selfMgrId: '', state: 'active' } },
      { id: nextId++, data: { userHash: sha256(`${salt}:bob_gbu`).slice(0, 32), deptId: 'dept_o3_02', canonicalSlotId: 'dept_search', mgrId: 'mgr_01', isManager: false, selfMgrId: '', state: 'active' } },
    ],
    tree_voice: [],
    mood_checkin: [],
    admin_reply: [],
    bp_whisper: [],
    dept_skill: [],
    presence_peer: [],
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
    setTimeout,
    clearTimeout,
    URL,
    Response,
    TextEncoder,
    crypto: globalThis.crypto,
    location: { origin: 'https://oasis-worldtree-v32.surge.sh', protocol: 'https:', hostname: 'oasis-worldtree-v32.surge.sh', search: '' },
    localStorage: {
      getItem: k => (lsMap.has(k) ? lsMap.get(k) : null),
      setItem: (k, v) => lsMap.set(k, String(v)),
      removeItem: k => lsMap.delete(k),
    },
    fetch: async () => new Response('{}', { status: 404 }),
    document: {
      body: { appendChild: (el) => { sandbox._gateMounted = el; } },
      getElementById: () => null,
      createElement: () => ({ id: '', style: {}, innerHTML: '' }),
      addEventListener: () => {},
      documentElement: { lang: 'zh-CN', setAttribute: () => {} },
      querySelectorAll: () => [],
    },
    OasisCloudSDK: {
      ready: async () => true,
      user: {
        info: async () => ({
          nickname: `真实姓名_${userName}`,
          userName,
          avatar: '',
          permissions,
          departmentPath: '绿洲数创工作室-全球产品研发中心',
        }),
      },
      data: {
        find: async (obj, opts = {}) => {
          // Enforce server-side RBAC: non-admin cannot read org_manager_dir!
          if (obj === 'org_manager_dir' && !permissions.includes('admin')) {
            const err = new Error('FORBIDDEN');
            err.code = 403;
            throw err;
          }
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
        incr: async (obj, id, fieldPath, val = 1) => {
          const hit = (db[obj] || []).find(r => r.id === id);
          const key = fieldPath.replace(/^\$\./, '');
          if (hit) {
            hit.data[key] = Number(hit.data[key] || 0) + val;
            return hit.data[key];
          }
          return val;
        },
      },
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  const bridgeCode = fs.readFileSync(path.join(ROOT, 'modules/cloud_runtime_bridge.js'), 'utf8');
  vm.runInContext(bridgeCode, ctx, { filename: 'cloud_runtime_bridge.js' });
  return { sandbox, db, salt };
}

test('FE-01: Trilingual I18N (ZH/EN/JA) translates all Plaza/Studio/Sanctuary map labels & HUD strings', () => {
  const ls = new Map();
  const sb = {
    console,
    location: { search: '' },
    localStorage: { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)) },
    document: { readyState: 'complete', documentElement: { lang: 'zh-CN', setAttribute: () => {} }, querySelectorAll: () => [] },
    dispatchEvent: () => {},
  };
  sb.window = sb;
  sb.globalThis = sb;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'modules/i18n.js'), 'utf8'), vm.createContext(sb));

  const i18n = sb.OasisI18n;
  assert.ok(i18n && typeof i18n.translateRuntimeText === 'function');

  const cases = [
    ['🌳 世界树（心声 / 公告 / BP治愈）', 'ja', '世界樹'],
    ['🏆 部门 Top Skill', 'ja', '部門トップスキル'],
    ['🌱 部门 Skill 基地（上传 & 灵宠偷菜）', 'ja', '部門スキル基地'],
    ['🎁 星光兑换（唯一兑换码换实物）', 'ja', 'スターライト交換'],
    ['🏢 回我的部门工区 · 点击或按 [E] 进入', 'ja', 'クリック / [E] で入る'],
    ['🏛️ 前往绿洲中央广场', 'ja', 'オアシス中央プラザ'],
    ['🐶 3步已完成 · 点我开导览图', 'ja', '3ステップ完了'],
    ['🌟 2阶·巧匠', 'ja', 'Lv2・巧匠'],
    ['🟢 1人在线', 'ja', '1名オンライン'],
    ['🌳 世界树（心声 / 公告 / BP治愈）', 'en', 'World Tree'],
    ['🏢 回我的部门工区 · 点击或按 [E] 进入', 'en', 'Click or [E] to Enter'],
  ];
  for (const [src, lang, expectedSubstr] of cases) {
    const out = i18n.translateRuntimeText(src, lang);
    assert.ok(out.includes(expectedSubstr), `[${lang}] "${src}" -> "${out}" missing "${expectedSubstr}"`);
    assert.notEqual(out, src, `[${lang}] "${src}" stayed untranslated!`);
  }
});

test('FE-02: Global Product Division Access Gate allows matched employee, blocks non-Global Product Division outsider, isolates admin manager names', async () => {
  // 1. Authorized Global Product Division employee (member only)
  const global_division = createcloud_syncHarness({ userName: 'alice_gbu', permissions: ['member'] });
  const r1 = await global_division.sandbox.fetch('/api/oasis/departments');
  assert.equal(r1.status, 200);
  const d1 = await r1.json();
  assert.equal(d1.myResolvedOrg.matched, true);
  assert.equal(d1.myResolvedOrg.deptId, 'dept_o3_01');
  assert.equal(d1.myResolvedOrg.mgrId, 'mgr_01');
  // Regular member MUST NOT receive real manager displayName from org_manager_dir
  assert.equal(d1.managers[0].displayName, undefined);

  // 2. Non-Global Product Division outsider MUST be blocked 403 + gate overlay mounted
  const out = createcloud_syncHarness({ userName: 'random_outsider', permissions: ['member'] });
  const r2 = await out.sandbox.fetch('/api/oasis/departments');
  assert.equal(r2.status, 403);
  assert.ok(out.sandbox._gateMounted, 'Access gate overlay must mount for non-Global Product Division visitor');

  // 3. Admin account receives authorized manager displayName
  const adm = createcloud_syncHarness({ userName: 'demo_admin', permissions: ['member', 'admin'] });
  const r3 = await adm.sandbox.fetch('/api/oasis/departments');
  assert.equal(r3.status, 200);
  const d3 = await r3.json();
  assert.equal(d3.managers[0].displayName, '测试总监甲（M-01）');
});

test('FE-03: Zero-PII Cloud Anonymity & Cross-O-3 Manager Perspective Aggregation + <7 Fog Protection', async () => {
  // Shared cloud DB across Alice (dept_o3_01, mgr_01), Bob (dept_o3_02, mgr_01), and Director Admin
  const alice = createcloud_syncHarness({ userName: 'alice_gbu', permissions: ['member'] });
  const sharedDb = alice.db;
  const bob = createcloud_syncHarness({ userName: 'bob_gbu', permissions: ['member'], initialDb: sharedDb });
  const director = createcloud_syncHarness({ userName: 'demo_admin', permissions: ['member', 'admin'], initialDb: sharedDb });

  // Alice (O-3 #1) posts anonymous voice & mood & BP whisper
  await alice.sandbox.fetch('/api/oasis/tree_post', {
    method: 'POST',
    body: JSON.stringify({ alias: '水獭测试员', text: '海外业务需要统一的 AI 翻译校验工具' }),
  });
  await alice.sandbox.fetch('/api/oasis/daily_checkin', {
    method: 'POST',
    body: JSON.stringify({ mood: 'super_high' }),
  });
  await alice.sandbox.fetch('/api/oasis/bp_whisper', {
    method: 'POST',
    body: JSON.stringify({ peerId: 'anon_tok_1', tag: '私密支持', text: '仅 BP 可见的测试心声' }),
  });

  // Bob (O-3 #2, SAME cross-O-3 manager mgr_01!) posts anonymous voice & mood
  await bob.sandbox.fetch('/api/oasis/tree_post', {
    method: 'POST',
    body: JSON.stringify({ alias: '柴犬测试员', text: 'AI 技术部希望优化跨区联调时间窗' }),
  });
  await bob.sandbox.fetch('/api/oasis/daily_checkin', {
    method: 'POST',
    body: JSON.stringify({ mood: 'good' }),
  });

  // ZERO-PII CHECK on persisted cloud tables!
  const persistedStr = JSON.stringify({
    voices: sharedDb.tree_voice,
    moods: sharedDb.mood_checkin,
    whispers: sharedDb.bp_whisper,
  });
  for (const forbidden of ['alice_gbu', 'bob_gbu', '真实姓名_alice_gbu', '真实姓名_bob_gbu', sharedDb.org_member_map[0].data.userHash]) {
    assert.ok(!persistedStr.includes(forbidden), `PII leak detected in cloud records: ${forbidden}`);
  }

  // Manager Perspective (`mgr_01`) MUST aggregate BOTH Alice (dept_o3_01) AND Bob (dept_o3_02)!
  const ovRes = await director.sandbox.fetch('/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_01');
  const ov = await ovRes.json();
  assert.equal(ov.ok, true);
  assert.equal(ov.fogMasked, false);
  assert.equal(ov.pendingItems.length, 2, 'Cross-O-3 manager mgr_01 must aggregate posts from BOTH dept_o3_01 and dept_o3_02');
  assert.equal(ov.dailyMoodSummary.last7dTotal, 2);
  assert.equal(ov.bpWhispers.length, 0, 'Director MUST NOT see BP private whispers');

  // HRBP sees the BP whisper
  const bpRes = await director.sandbox.fetch('/api/oasis/admin/overview?role=hrbp&scopeType=org&deptId=all_bu');
  const bpOv = await bpRes.json();
  assert.equal(bpOv.bpWhispers.length, 1);

  // <7 Fog Protection on BOTH O-3 fog dept AND <7 fog manager
  const fogOrg = await (await director.sandbox.fetch('/api/oasis/admin/overview?role=director&scopeType=org&deptId=dept_o3_10')).json();
  assert.equal(fogOrg.fogMasked, true);
  assert.equal(fogOrg.dimensions[0].score, null);
  assert.equal(fogOrg.dailyMoodSummary.fogMasked, true);

  const fogMgr = await (await director.sandbox.fetch('/api/oasis/admin/overview?role=director&scopeType=manager&deptId=mgr_10')).json();
  assert.equal(fogMgr.fogMasked, true);
  assert.equal(fogMgr.dimensions[0].score, null);
});

test('FE-04: Cloud Admin Auth, Password Rotation & Reply Closure', async () => {
  const h = createcloud_syncHarness({ userName: 'demo_admin', permissions: ['member', 'admin'] });
  const bad = await h.sandbox.fetch('/api/oasis/admin/auth', {
    method: 'POST',
    body: JSON.stringify({ role: 'director', password: 'nope' }),
  });
  assert.equal(bad.status, 401);

  const ok = await h.sandbox.fetch('/api/oasis/admin/auth', {
    method: 'POST',
    body: JSON.stringify({ role: 'director', password: 'oasis-director' }),
  });
  assert.equal(ok.status, 200);

  // Rotate password
  const rot = await h.sandbox.fetch('/api/oasis/admin/auth/change_password', {
    method: 'POST',
    body: JSON.stringify({ role: 'director', oldPassword: 'oasis-director', newPassword: 'global_division-director-2026' }),
  });
  assert.equal(rot.status, 200);
  const oldReject = await h.sandbox.fetch('/api/oasis/admin/auth', {
    method: 'POST',
    body: JSON.stringify({ role: 'director', password: 'oasis-director' }),
  });
  assert.equal(oldReject.status, 401);
  const newAccept = await h.sandbox.fetch('/api/oasis/admin/auth', {
    method: 'POST',
    body: JSON.stringify({ role: 'director', password: 'global_division-director-2026' }),
  });
  assert.equal(newAccept.status, 200);
});

test('FE-05: Cloud Storage Runtime blocks leaked API keys (sk-proj-...) & salary keywords on Skill upload (400)', async () => {
  const h = createcloud_syncHarness({ userName: 'alice_gbu', permissions: ['member'] });
  const rKey = await h.sandbox.fetch('/api/oasis/share_work', {
    method: 'POST',
    body: JSON.stringify({
      deptId: 'dept_o3_01',
      title: '测试敏感密钥拦截',
      body: 'export OPENAI_API_KEY=Bearer demo_secret_token_9876543210',
    }),
  });
  assert.equal(rKey.status, 400);
  const dKey = await rKey.json();
  assert.equal(dKey.error, 'sensitive_data_blocked');

  const rHr = await h.sandbox.fetch('/api/oasis/share_work', {
    method: 'POST',
    body: JSON.stringify({
      deptId: 'dept_o3_01',
      title: '薪资表自动化汇总',
      summary: '包含员工工资条和底薪明细',
    }),
  });
  assert.equal(rHr.status, 400);
  assert.equal((h.db.dept_skill || []).length, 0, 'Blocked uploads must write 0 records to cloud dept_skill');

  // Clean Skill upload passes cleanly
  const rOk = await h.sandbox.fetch('/api/oasis/share_work', {
    method: 'POST',
    body: JSON.stringify({
      deptId: 'dept_o3_01',
      title: '多语种界面验收 Checklist Skill',
      summary: '自动化校验中/英/日三语文案覆盖率',
      body: '## SOP\n1. 切换语言\n2. 核对 HUD 与地图标签',
    }),
  });
  assert.equal(rOk.status, 200);
  assert.equal((h.db.dept_skill || []).length, 1);
});

test('FE-06: Self-Service Admin Whitelist Add/Remove allows newly added HR/colleagues & revokes cleanly', async () => {
  const admin = createcloud_syncHarness({ userName: 'duanzhaoyan', permissions: ['member', 'admin'] });
  const sharedDb = admin.db;

  const regular = createcloud_syncHarness({ userName: 'alice_gbu', permissions: ['member'], initialDb: sharedDb });
  const denyRes = await regular.sandbox.fetch('/api/oasis/admin/whitelist_manage', {
    method: 'POST',
    body: JSON.stringify({ action: 'add', users: 'newhire01' }),
  });
  assert.equal(denyRes.status, 403);

  const addRes = await admin.sandbox.fetch('/api/oasis/admin/whitelist_manage', {
    method: 'POST',
    body: JSON.stringify({ action: 'add', users: 'newhire01@oasis-studio.example', deptId: 'hr_collab' }),
  });
  assert.equal(addRes.status, 200);

  const nh1 = createcloud_syncHarness({ userName: 'newhire01', permissions: ['member'], initialDb: sharedDb });
  const okVisit = await nh1.sandbox.fetch('/api/oasis/departments');
  assert.equal(okVisit.status, 200);

  const rmRes = await admin.sandbox.fetch('/api/oasis/admin/whitelist_manage', {
    method: 'POST',
    body: JSON.stringify({ action: 'remove', users: 'newhire01' }),
  });
  assert.equal(rmRes.status, 200);

  const nh2 = createcloud_syncHarness({ userName: 'newhire01', permissions: ['member'], initialDb: sharedDb });
  const blkVisit = await nh2.sandbox.fetch('/api/oasis/departments');
  assert.equal(blkVisit.status, 403);
});

test('FE-07: Sub-second Multiplayer Walk Streaming (~450ms moving, 0 idle spam) & Active SSE peer_walk Push', async () => {
  const alice = createcloud_syncHarness({ userName: 'alice_gbu', permissions: ['member'] });
  const sharedDb = alice.db;
  const bob = createcloud_syncHarness({ userName: 'bob_gbu', permissions: ['member'], initialDb: sharedDb });

  await bob.sandbox.OasisCloudBridge.ready();
  const es = new bob.sandbox.EventSource('/api/oasis/events?peerId=peer_bob&zone=studio');
  const receivedWalks = [];
  es.addEventListener('peer_walk', ev => {
    receivedWalks.push(JSON.parse(ev.data).payload.peer);
  });

  // Alice sends initial position
  await alice.sandbox.fetch('/api/oasis/walk_tick', {
    method: 'POST',
    body: JSON.stringify({
      peerId: 'peer_alice',
      nickname: '水獭A',
      mapId: 'studio',
      countryWing: 'jp',
      avatarSpecies: 'shiba',
      x: 0.30,
      y: 0.50,
      walking: true,
    }),
  });
  assert.equal((sharedDb.presence_peer || []).length, 1);

  // Stationary tick 100ms later MUST NOT rewrite cloud record (idle quota protection!)
  const seenBefore = sharedDb.presence_peer[0].data.lastSeenMs;
  await alice.sandbox.fetch('/api/oasis/heartbeat', {
    method: 'POST',
    body: JSON.stringify({
      peerId: 'peer_alice',
      nickname: '水獭A',
      mapId: 'studio',
      countryWing: 'jp',
      avatarSpecies: 'shiba',
      x: 0.30,
      y: 0.50,
      walking: true,
    }),
  });
  assert.equal(sharedDb.presence_peer[0].data.lastSeenMs, seenBefore, 'Idle duplicate heartbeat must not spam cloud');

  // After 480ms, Alice walks to x=0.42 -> MUST stream immediately with computed velocity vx > 0!
  await new Promise(r => setTimeout(r, 490));
  await alice.sandbox.fetch('/api/oasis/walk_tick', {
    method: 'POST',
    body: JSON.stringify({
      peerId: 'peer_alice',
      nickname: '水獭A',
      mapId: 'studio',
      countryWing: 'jp',
      avatarSpecies: 'shiba',
      x: 0.42,
      y: 0.50,
      walking: true,
    }),
  });
  assert.equal(sharedDb.presence_peer[0].data.x, 0.42);
  assert.ok(sharedDb.presence_peer[0].data.vx > 0.05, 'Velocity vx must be computed for 60fps prediction');

  // Bob's SSE pump pushes Alice's sub-second walk tick within ~800ms!
  await new Promise(r => setTimeout(r, 820));
  es.close();
  assert.ok(receivedWalks.length >= 1, 'Bob EventSource must receive synthetic peer_walk push');
  const latest = receivedWalks[receivedWalks.length - 1];
  assert.equal(latest.peerId, 'peer_alice');
  assert.equal(latest.countryWing, 'jp');
  assert.equal(latest.avatarSpecies, 'shiba');
  assert.equal(latest.x, 0.42);
});
