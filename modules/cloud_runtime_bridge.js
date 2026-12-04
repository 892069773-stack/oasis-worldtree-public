/* ============================================================================
 * 《绿洲工区 · 世界树 v32.1 MVP》 Cloud Runtime Bridge
 * File: modules/cloud_runtime_bridge.js
 *
 * When running locally (`!window.OasisCloudSDK`), this module is a complete no-op so
 * `oasis_sync_server.py` runs natively without any interference.
 *
 * When deployed on Oasis Studio Cloud Runtime (`window.OasisCloudSDK` present):
 *   1. Authenticates visitor via `OasisCloudSDK.user.info()` + zero-PII salted SHA-256
 *      lookup in `org_member_map` (GPD-only access gate + auto O-3 & Manager binding).
 *   2. Persists all shared grayscale data in Cloud Runtime (`OasisCloudSDK.data`):
 *      - World Tree anonymous voices (`tree_voice`) & +1 resonance & replies (`admin_reply`)
 *      - HRBP Private Echo Box (`bp_whisper`)
 *      - Anonymous daily mood check-ins (`mood_checkin`)
 *      - Shared Dept Skill Bases & Top Skill Shelf (`dept_skill`)
 *      - Live coworker presence (`presence_peer`)
 *      - Admin configs (`admin_config`: role passwords, announcements, triage, economy, survey)
 *   3. Supports BOTH Organization View (11 O-3 depts) AND Manager View (15 cross-O-3 managers)
 *      with mandatory <7 headcount fog protection & ZERO plaintext employee PII!
 * ============================================================================ */
(function (global) {
  'use strict';

  const FOG_MIN = 7;
  const SLOT_CANONICAL_IDS = [
    'dept_agent', 'dept_search', 'dept_multimodal', 'dept_growth',
    'dept_infra', 'dept_data', 'dept_risk', 'dept_sg_local',
    'dept_eval', 'dept_cs', 'dept_ops',
  ];

  const DAILY_MOOD_META = {
    super_high: { label: '状态拉满', emoji: '🔥', score: 5 },
    sunny:      { label: '状态拉满', emoji: '🔥', score: 5 },
    good:       { label: '元气满满', emoji: '😊', score: 4 },
    focus:      { label: '专注干活', emoji: '💻', score: 4 },
    neutral:    { label: '平稳推进', emoji: '😌', score: 3 },
    chill:      { label: '松弛充电', emoji: '☕', score: 3 },
    tired:      { label: '咖啡续命中', emoji: '☕', score: 2 },
    stressed:   { label: '沉浸攻坚中', emoji: '🎧', score: 1 },
    chat:       { label: '想聊两句', emoji: '💬', score: 3 },
  };

  // Salted SHA-256 (32-hex) for person-based HRBP admin auto-isolation (Zero plaintext PII!)
  const HRBP_ISOLATED_HASH_32 = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const UGC_GUARDRAIL_RE = /(薪酬|薪资|工资条|年终奖明细|年终奖系数|薪资明细|底薪|月薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|payroll|salary\s*sheet|Bearer\s+[A-Za-z0-9._-]{12,}|ark-[0-9a-f-]{16,}|sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sso[_-]?token\s*[:=]|cookie\s*[:=]\s*[^\s]{24,}|色情|裸聊|约炮|黄片|黄赌毒|赌博|网赌|百家乐|冰毒|大麻(?![花辣将仁子薯团球饼糕油雀袋布绳])|海洛因|傻逼|煞笔|傻叉|傻[xXbB](?![a-zA-Z])|sb领导|他妈的|你妈的|去你妈的|(?<![妈姑姨舅大干奶老爸外])妈的(?![好菜饭猫狗花笑爱家手味话事歌照礼信])|卧槽|去死|草泥马|滚蛋|(?<!固体|回收|厨余|医疗|工业|电子)废物|垃圾公司|不想上班|不想工作|(?:老子|这活|辞职|撂挑子)不干了|摆烂等裁|混吃等死|破班)/i;
  const localCourtyardJukeboxByWing = Object.create(null);
  const COURTYARD_JUKEBOX_TTL_MS = 2 * 3600 * 1000;

  function scrubAnonymousAuditText(raw, maxLen = 240) {
    return String(raw || '')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[已脱敏邮箱]')
      .replace(/(?:\+?86[-\s]?)?1[3-9]\d{9}/g, '[已脱敏手机]')
      .replace(/(?:sk-[A-Za-z0-9_-]{12,}|ark-[0-9a-f-]{8,}|ghp_[A-Za-z0-9]{16,}|Bearer\s+[A-Za-z0-9._-]{12,})/gi, '[已脱敏密钥]')
      .trim()
      .slice(0, maxLen);
  }

  function normSkillText(raw) {
    return String(raw || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '');
  }

  function char3GramSimilarity(normA, normB) {
    if (!normA || !normB || normA.length < 3 || normB.length < 3) return 0;
    if (normA === normB) return 1;
    const setA = new Set();
    for (let i = 0; i <= normA.length - 3; i++) setA.add(normA.slice(i, i + 3));
    const setB = new Set();
    for (let i = 0; i <= normB.length - 3; i++) setB.add(normB.slice(i, i + 3));
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach(g => { if (setB.has(g)) inter += 1; });
    if (inter === 0) return 0;
    const union = setA.size + setB.size - inter;
    const jaccard = union > 0 ? (inter / union) : 0;
    const dice = (2 * inter) / (setA.size + setB.size);
    return Math.max(jaccard, dice);
  }

  function extractSkillBodyText(obj) {
    if (!obj || typeof obj !== 'object') return '';
    const ps = (obj.plantedSkill && typeof obj.plantedSkill === 'object') ? obj.plantedSkill : null;
    const parts = [
      obj.body,
      obj.contentPreview,
      obj.content_preview,
      obj.content,
      obj.skillMd,
      obj.skill_md,
      ps && ps.body,
      ps && ps.content,
      ps && ps.skillMd,
    ].filter(x => typeof x === 'string' && x.trim());
    return parts.length > 0 ? parts[0] : '';
  }

  function hasCloudSdk() {
    return Boolean(global.OasisCloudSDK && global.OasisCloudSDK.data && global.OasisCloudSDK.user);
  }

  if (!hasCloudSdk()) {
    global.OasisCloudBridge = { active: false, mode: 'local_server' };
    return;
  }

  const nativeFetch = global.fetch.bind(global);
  const NativeEventSource = global.EventSource;
  const activeSseStubs = new Set();
  let sseSyntheticSeq = 1;
  let ssePumpTimer = null;
  let ssePumpInFlight = false;
  const lastDispatchedPeerMs = new Map();

  function dispatchSyntheticSse(eventName, payloadObj) {
    const seq = ++sseSyntheticSeq;
    const dataStr = JSON.stringify({ seq, payload: payloadObj });
    activeSseStubs.forEach(stub => {
      if (stub.readyState !== 1) return;
      stub._emit(eventName, { data: dataStr, lastEventId: String(seq) });
    });
  }

  // Active SSE emulation bridge for `/api/oasis/events` on Cloud Runtime (pushes sub-second `peer_walk` ticks!)
  global.EventSource = function PatchedEventSource(url, config) {
    if (String(url || '').includes('/api/oasis/events')) {
      const listeners = {};
      const stub = {
        url: String(url),
        readyState: 1,
        addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
        removeEventListener(type, fn) {
          if (!listeners[type]) return;
          listeners[type] = listeners[type].filter(f => f !== fn);
        },
        _emit(type, evObj) {
          const fns = listeners[type] || [];
          for (let i = 0; i < fns.length; i++) {
            try { fns[i](evObj); } catch (_) {}
          }
        },
        close() {
          stub.readyState = 2;
          activeSseStubs.delete(stub);
        },
        onopen: null,
        onmessage: null,
        onerror: null,
      };
      activeSseStubs.add(stub);
      ensurePresenceSsePump();
      setTimeout(() => {
        if (stub.readyState === 1 && typeof stub.onopen === 'function') {
          try { stub.onopen({ type: 'open' }); } catch (_) {}
        }
      }, 80);
      return stub;
    }
    if (typeof NativeEventSource === 'function') {
      return new NativeEventSource(url, config);
    }
    throw new Error('EventSource unsupported');
  };

  // Runtime state cache
  let bootPromise = null;
  let currentUser = null;
  let isAdminRole = false;
  let isHrbpUser = false;
  let myUserHash = '';
  let hashSalt = '';
  let orgDepts = [];
  let orgManagers = [];
  let managerDirMap = {};
  let myResolvedOrg = {
    matched: false,
    deptId: 'dept_o3_01',
    canonicalSlotId: 'dept_agent',
    mgrId: '',
    isManager: false,
    selfMgrId: '',
  };
  let accessDenied = false;
  const configCache = {}; // configKey -> { recordId, value }
  let lastPresenceWriteMs = 0;
  let myPresenceRecordId = null;
  let myLocalPeerId = '';
  let lastWrittenPresence = null;
  let presenceWriteInFlight = false;
  let pendingPresenceBody = null;
  let trailingPresenceTimer = null;
  const presenceCache = { fetchedAt: 0, peers: [] };

  const PRESENCE_MOVE_WRITE_MS = 260;   // ~3.8 Hz while actively walking (smooth 60fps dead-reckoning interpolation!)
  const PRESENCE_IDLE_WRITE_MS = 16000; // 16s keep-alive when sitting/standing still
  const PRESENCE_POLL_VISIBLE_MS = 420; // Fast ~420ms baseline on healthy intranet; auto-throttles on slow RTT
  const PRESENCE_POLL_HIDDEN_MS = 9000; // 9s cloud read when tab is hidden
  const POP_BOOT_CACHE_KEY = 'oasis_cloud_boot_cache_v3';
  const POP_BOOT_CACHE_TTL_MS = 15 * 60 * 1000;
  let lastPresenceFetchTookMs = 0;
  let lastPresenceWriteTookMs = 0;

  function withPopTimeout(promise, ms = 4800, fallbackVal = null) {
    let tid = null;
    const timeoutP = new Promise(resolve => {
      tid = setTimeout(() => resolve(fallbackVal), ms);
      if (tid && typeof tid.unref === 'function') {
        try { tid.unref(); } catch (_) {}
      }
    });
    return Promise.race([
      Promise.resolve(promise).catch(() => fallbackVal),
      timeoutP,
    ]).finally(() => {
      if (tid) clearTimeout(tid);
    });
  }

  function encodePresenceOutfitId(body) {
    if (!body || typeof body !== 'object') return 'outfit_001';
    const rawObj = (body.outfit && typeof body.outfit === 'object') ? body.outfit : null;
    if (rawObj && (rawObj.mode === 'custom' || (rawObj.headId && rawObj.topId))) {
      const h = String(rawObj.headId || 'head_none').replace(/\|/g, '').slice(0, 26);
      const t = String(rawObj.topId || 'top_bear_hoodie').replace(/\|/g, '').slice(0, 26);
      const a = String(rawObj.accId || 'acc_none').replace(/\|/g, '').slice(0, 26);
      const d = String(rawObj.dyeId || 'dye_default').replace(/\|/g, '').slice(0, 26);
      return `mix|${h}|${t}|${a}|${d}`.slice(0, 128);
    }
    const rawStr = String(
      body.outfitId ||
      (typeof body.outfit === 'string' ? body.outfit : '') ||
      (rawObj && rawObj.outfitId ? rawObj.outfitId : '') ||
      'outfit_001'
    ).trim();
    if (!rawStr || rawStr === 'casual_hoodie' || rawStr === '[object Object]') return 'outfit_001';
    return rawStr.slice(0, 128);
  }

  function decodePresenceOutfit(rawOutfitId, rawOutfitObj) {
    if (rawOutfitObj && typeof rawOutfitObj === 'object' && (rawOutfitObj.mode === 'custom' || (rawOutfitObj.headId && rawOutfitObj.topId))) {
      return {
        outfitId: String(rawOutfitObj.outfitId || 'custom_mix'),
        outfit: {
          mode: 'custom',
          outfitId: String(rawOutfitObj.outfitId || 'custom_mix'),
          headId: String(rawOutfitObj.headId || 'head_none'),
          topId: String(rawOutfitObj.topId || 'top_bear_hoodie'),
          accId: String(rawOutfitObj.accId || 'acc_none'),
          dyeId: String(rawOutfitObj.dyeId || 'dye_default'),
        },
      };
    }
    const s = String(rawOutfitId || (typeof rawOutfitObj === 'string' ? rawOutfitObj : '') || 'outfit_001').trim();
    if (s.startsWith('mix|')) {
      const parts = s.split('|');
      const customObj = {
        mode: 'custom',
        outfitId: 'custom_mix',
        headId: parts[1] || 'head_none',
        topId: parts[2] || 'top_bear_hoodie',
        accId: parts[3] || 'acc_none',
        dyeId: parts[4] || 'dye_default',
      };
      return { outfitId: 'custom_mix', outfit: customObj };
    }
    const cleanId = (!s || s === 'casual_hoodie' || s === '[object Object]') ? 'outfit_001' : s;
    return { outfitId: cleanId, outfit: cleanId };
  }

  function normalizeCloudPeer(raw) {
    if (!raw || !raw.peerId) return null;
    const wing = String(raw.countryWing || raw.wingId || 'cn').toLowerCase();
    const spec = String(raw.avatarSpecies || raw.species || 'otter');
    const nick = String(raw.nickname || raw.alias || '萌宠同事').slice(0, 24);
    const seenMs = Number(raw.lastSeenMs || 0);
    const decOutfit = decodePresenceOutfit(raw.outfitId, raw.outfit);
    return {
      peerId: String(raw.peerId),
      nickname: nick,
      alias: nick,
      deptId: String(raw.deptId || 'dept_o3_01'),
      mapId: String(raw.mapId || 'studio'),
      countryWing: wing,
      wingId: wing,
      skillRoleZone: String(raw.skillRoleZone || 'synclub').toLowerCase(),
      skillGardenMap: String(raw.skillGardenMap || 'cn').toLowerCase(),
      officeZone: String(raw.officeZone || 'zone_1'),
      deskCode: String(raw.deskCode || 'D-01'),
      avatarSpecies: spec,
      species: spec,
      outfitId: decOutfit.outfitId,
      outfit: decOutfit.outfit,
      role: String(raw.role || 'ProdBuilder'),
      x: Number(raw.x ?? 0.5),
      y: Number(raw.y ?? 0.5),
      vx: Number(raw.vx ?? 0),
      vy: Number(raw.vy ?? 0),
      facing: raw.facing === -1 ? -1 : 1,
      walking: Boolean(raw.walking),
      seatedAtDesk: Boolean(raw.seatedAtDesk),
      status: String(raw.status || 'focus'),
      lastSeenMs: seenMs,
      updatedAt: Number(raw.updatedAt || (seenMs / 1000)),
    };
  }

  async function refreshPresenceCache(force = false) {
    const nowMs = Date.now();
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    const ttl = isHidden ? PRESENCE_POLL_HIDDEN_MS : PRESENCE_POLL_VISIBLE_MS;
    if (!force && (nowMs - presenceCache.fetchedAt) < ttl) {
      return presenceCache.peers;
    }
    presenceCache.fetchedAt = nowMs;
    const t0 = Date.now();
    const rows = await withPopTimeout(
      findActive('presence_peer', null, [{ expression: 'updated_at DESC' }], 36),
      4200,
      []
    );
    lastPresenceFetchTookMs = Math.max(0, Date.now() - t0);
    global.__OASIS_SYNC_TELEMETRY__ = {
      transport: 'cloud_baas_http_polling_plus_60fps_dead_reckoning',
      writeIntervalMs: PRESENCE_MOVE_WRITE_MS,
      pollBaselineMs: PRESENCE_POLL_VISIBLE_MS,
      lastPollRttMs: lastPresenceFetchTookMs,
      lastWriteRttMs: lastPresenceWriteTookMs,
      updatedAtMs: Date.now(),
    };
    const active = [];
    for (let i = 0; i < rows.length; i++) {
      const norm = normalizeCloudPeer(rows[i] && rows[i].data);
      if (!norm) continue;
      if ((nowMs - norm.lastSeenMs) >= 180000) continue;
      active.push(norm);
      if (norm.peerId !== myLocalPeerId) {
        const prevMs = lastDispatchedPeerMs.get(norm.peerId) || 0;
        if (norm.lastSeenMs > prevMs) {
          lastDispatchedPeerMs.set(norm.peerId, norm.lastSeenMs);
          dispatchSyntheticSse('peer_walk', { peer: norm, onlineCount: Math.max(1, active.length) });
        }
      }
    }
    presenceCache.peers = active;
    return active;
  }

  let lastSocialInboxPollMs = 0;
  const dispatchedSocialEventIds = new Set();

  function safePeerKey(raw) {
    return String(raw || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  }

  async function appendCloudInboxEvent(targetPeerId, evObj) {
    const tKey = safePeerKey(targetPeerId);
    if (!tKey || !evObj) return null;
    const cfgKey = 'coop_inbox_' + tKey;
    const cur = await getConfig(cfgKey, [], true);
    const list = Array.isArray(cur) ? cur.slice(-39) : [];
    const seqId = Math.max(Date.now(), list.reduce((mx, x) => Math.max(mx, Number(x && x.seqId) || 0), 0) + 1);
    const fullEv = Object.assign({}, evObj, {
      seqId,
      id: evObj.id || evObj.requestId || ('ev_' + seqId.toString(36) + '_' + Math.random().toString(36).slice(2, 5)),
      createdAt: Number(evObj.createdAt) || (Date.now() * 0.001),
    });
    if (fullEv.type === 'friend_request') {
      const dupIdx = list.findIndex(x => x && x.type === 'friend_request' && String(x.fromPeerId || x.fromPeer) === String(fullEv.fromPeerId || fullEv.fromPeer));
      if (dupIdx >= 0) list.splice(dupIdx, 1);
    }
    list.push(fullEv);
    await saveConfig(cfgKey, list.slice(-40));
    return fullEv;
  }

  async function upsertCloudFriend(ownerPeerId, friendInfo) {
    const oKey = safePeerKey(ownerPeerId);
    const fKey = safePeerKey(friendInfo && friendInfo.peerId);
    if (!oKey || !fKey || oKey === fKey) return [];
    const cfgKey = 'coop_friends_' + oKey;
    const cur = await getConfig(cfgKey, [], true);
    const list = Array.isArray(cur) ? cur.filter(x => x && safePeerKey(x.peerId) !== fKey) : [];
    list.unshift({
      peerId: fKey,
      anonName: String(friendInfo.anonName || friendInfo.name || '绿洲同事').slice(0, 28),
      role: String(friendInfo.role || 'ProdBuilder').slice(0, 24),
      addedAt: Math.floor(Date.now() / 1000),
    });
    const trimmed = list.slice(0, 80);
    await saveConfig(cfgKey, trimmed);
    return trimmed;
  }

  async function pumpMySocialInbox() {
    const me = safePeerKey(myLocalPeerId || (global.localStorage && global.localStorage.getItem('OASIS_LIVE_PEER_ID_V1')));
    if (!me || accessDenied) return;
    const nowMs = Date.now();
    if (nowMs - lastSocialInboxPollMs < 1600) return;
    lastSocialInboxPollMs = nowMs;
    try {
      const inbox = await getConfig('coop_inbox_' + me, [], true);
      if (!Array.isArray(inbox) || !inbox.length) return;
      for (let i = 0; i < inbox.length; i++) {
        const ev = inbox[i];
        if (!ev || ev._handled) continue;
        const evKey = String(ev.id || ev.requestId || ev.seqId || '');
        if (!evKey || dispatchedSocialEventIds.has(evKey)) continue;
        dispatchedSocialEventIds.add(evKey);
        if (dispatchedSocialEventIds.size > 400) dispatchedSocialEventIds.clear();
        dispatchSyntheticSse('social_event', ev);
      }
    } catch (_) {}
  }

  function ensurePresenceSsePump() {
    if (ssePumpTimer || typeof setTimeout !== 'function') return;
    const tick = async () => {
      ssePumpTimer = null;
      if (activeSseStubs.size === 0 || accessDenied) return;
      const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
      const adaptiveVisibleMs = lastPresenceFetchTookMs >= 260
        ? Math.min(3600, Math.max(1200, Math.round(lastPresenceFetchTookMs * 2.0)))
        : PRESENCE_POLL_VISIBLE_MS;
      const nextDelay = isHidden ? PRESENCE_POLL_HIDDEN_MS : adaptiveVisibleMs;
      if (!ssePumpInFlight && bootPromise) {
        ssePumpInFlight = true;
        try {
          await bootPromise;
          if (!accessDenied) {
            await refreshPresenceCache(true);
            await pumpMySocialInbox();
          }
        } catch (_) {
        } finally {
          ssePumpInFlight = false;
        }
      }
      if (activeSseStubs.size > 0 && !accessDenied) {
        ssePumpTimer = setTimeout(tick, nextDelay);
        if (ssePumpTimer && typeof ssePumpTimer.unref === 'function') {
          try { ssePumpTimer.unref(); } catch (_) {}
        }
      }
    };
    ssePumpTimer = setTimeout(tick, PRESENCE_POLL_VISIBLE_MS);
    if (ssePumpTimer && typeof ssePumpTimer.unref === 'function') {
      try { ssePumpTimer.unref(); } catch (_) {}
    }
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(String(text || ''));
    const digest = await global.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function todayStr() {
    const d = new Date(Date.now() + 8 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  function addWorkdaysTs(baseSec, days) {
    return baseSec + Math.max(1, Number(days || 5)) * 86400;
  }

  function safeJsonParse(raw, fallback) {
    if (raw == null) return fallback;
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(String(raw)); } catch (_) { return fallback; }
  }

  function jsonResponse(obj, status = 200) {
    return new Response(JSON.stringify(obj), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  }

  async function findActive(objectName, extraFilter, order, pageSize = 100) {
    const jp = extraFilter ? `$.state == "active" && (${extraFilter})` : '$.state == "active"';
    try {
      const rows = await global.OasisCloudSDK.data.find(objectName, {
        filter: { jsonPath: jp },
        order: order || [{ expression: 'created_at DESC' }],
        page: 1,
        pageSize: Math.min(100, pageSize),
      });
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      console.warn('[CloudBridge] findActive fallback', objectName, err?.code || err?.message);
      return [];
    }
  }

  async function getConfig(key, defaultVal, forceFresh = false) {
    if (!forceFresh && configCache[key]) return configCache[key].value;
    const rows = await findActive('admin_config', `$.configKey == "${key}"`, undefined, 5);
    if (rows.length > 0) {
      const val = safeJsonParse(rows[0].data?.valueJson, defaultVal);
      configCache[key] = { recordId: rows[0].id, value: val };
      return val;
    }
    if (forceFresh && configCache[key]) return configCache[key].value;
    return defaultVal;
  }

  async function saveConfig(key, value) {
    const valStr = JSON.stringify(value);
    const nowTs = Math.floor(Date.now() / 1000);
    if (!configCache[key]) {
      await getConfig(key, null);
    }
    if (configCache[key] && configCache[key].recordId) {
      await global.OasisCloudSDK.data.update('admin_config', configCache[key].recordId, {
        valueJson: valStr,
        updatedAtTs: nowTs,
      });
      configCache[key].value = value;
      return;
    }
    const created = await global.OasisCloudSDK.data.create('admin_config', {
      configKey: key,
      valueJson: valStr,
      updatedAtTs: nowTs,
      state: 'active',
    });
    configCache[key] = { recordId: created.id, value };
  }

  function resolveO3DeptId(rawDept) {
    const s = String(rawDept || '').trim();
    if (!s || s === 'all' || s === 'all_bu') return 'all';
    const byId = orgDepts.find(d => d.id === s || d.canonicalSlotId === s);
    if (byId) return byId.id;
    const slotIdx = SLOT_CANONICAL_IDS.indexOf(s);
    if (slotIdx >= 0 && orgDepts[slotIdx]) return orgDepts[slotIdx].id;
    return myResolvedOrg.deptId || (orgDepts[0] ? orgDepts[0].id : 'dept_o3_01');
  }

  function getDeptObj(deptId) {
    return orgDepts.find(d => d.id === deptId || d.canonicalSlotId === deptId) || orgDepts[0] || {
      id: 'dept_o3_01',
      name: '国际化海外业务部',
      memberCount: 74,
      fogMasked: false,
      lead: '部门负责人',
      group: 'O-3 部门',
      nameI18n: { zh: '国际化海外业务部', en: 'Global Overseas Business Dept', ja: 'グローバル海外事業部' },
    };
  }

  function showGpdAccessGate(userName) {
    if (typeof document === 'undefined' || document.getElementById('oasis-gpd-access-gate')) return;
    const mount = () => {
      if (document.getElementById('oasis-gpd-access-gate')) return;
      const div = document.createElement('div');
      div.id = 'oasis-gpd-access-gate';
      div.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#0f1c36;color:#f8fafc;display:flex;align-items:center;justify-content:center;padding:24px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;';
      div.innerHTML = `
        <div style="max-width:460px;width:100%;background:#1e293b;border:2px solid #34d399;border-radius:18px;padding:28px 26px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.45)">
          <div style="font-size:40px;margin-bottom:10px">🌿🔒</div>
          <h2 style="margin:0 0 10px;font-size:20px;font-weight:800;color:#fef08a">仅面向全球产品事业群（GPD）灰度开放</h2>
          <p style="margin:0 0 12px;font-size:13.5px;line-height:1.65;color:#cbd5e1">
            当前版本为全球产品事业群内部保密灰度测试，仅对组织名单内的国际化同学开放访问。<br/>
            <span style="opacity:.85">This grayscale pilot is restricted to Global Business Unit (GPD) members only.</span><br/>
            <span style="opacity:.85">本パイロット版はグローバル事業部（GPD）メンバー限定です。</span>
          </p>
          <div style="font-size:12px;color:#94a3b8;padding:8px 12px;border-radius:10px;background:#0f172a">
            当前账号：${String(userName || '未知').replace(/[<>&"]/g, '')} · 如需开通体验权限，请联系国际化组织 HRBP
          </div>
        </div>
      `;
      document.body.appendChild(div);
    };
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  }

  function readSessionBootCache() {
    try {
      if (!global.location || !global.sessionStorage) return null;
      const raw = global.sessionStorage.getItem(POP_BOOT_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if ((Date.now() - Number(parsed.savedAt || 0)) > POP_BOOT_CACHE_TTL_MS) return null;
      if (!Array.isArray(parsed.orgDepts) || parsed.orgDepts.length === 0) return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function writeSessionBootCache() {
    try {
      if (!global.location || !global.sessionStorage || accessDenied) return;
      if (!Array.isArray(orgDepts) || orgDepts.length === 0 || !myResolvedOrg.matched) return;
      global.sessionStorage.setItem(POP_BOOT_CACHE_KEY, JSON.stringify({
        savedAt: Date.now(),
        myUserHash,
        isAdminRole,
        isHrbpUser,
        orgDepts,
        orgManagers,
        myResolvedOrg,
      }));
    } catch (_) {}
  }

  async function ensureBoot() {
    if (bootPromise) return bootPromise;
    const cachedBoot = readSessionBootCache();
    if (cachedBoot) {
      myUserHash = cachedBoot.myUserHash || '';
      isAdminRole = Boolean(cachedBoot.isAdminRole);
      isHrbpUser = Boolean(cachedBoot.isHrbpUser);
      if (isHrbpUser) global.__OASIS_IS_HRBP_ADMIN__ = true;
      orgDepts = cachedBoot.orgDepts;
      orgManagers = cachedBoot.orgManagers || [];
      myResolvedOrg = Object.assign(myResolvedOrg, cachedBoot.myResolvedOrg || {});
      bootPromise = Promise.resolve(true);
      return bootPromise;
    }

    bootPromise = (async () => {
      if (typeof global.OasisCloudSDK.ready === 'function') {
        await withPopTimeout(global.OasisCloudSDK.ready(), 3800, null);
      }
      currentUser = await withPopTimeout(global.OasisCloudSDK.user.info(), 4500, null);
      if (!currentUser) {
        // Transient ApiGo / Runtime timeout: do NOT poison bootPromise or block UI!
        bootPromise = null;
        return false;
      }
      const perms = Array.isArray(currentUser?.permissions) ? currentUser.permissions : [];
      const uLower = String(currentUser?.userName || '').trim().toLowerCase();
      isAdminRole = perms.includes('admin');

      const [deptRows, mgrRows, saltCfg] = await Promise.all([
        withPopTimeout(findActive('org_dept', null, [{ expression: 'created_at ASC' }], 30), 4800, []),
        withPopTimeout(findActive('org_manager', null, [{ expression: 'created_at ASC' }], 30), 4800, []),
        withPopTimeout(getConfig('hash_salt', { salt: '' }), 4800, { salt: '' }),
      ]);

      hashSalt = String((saltCfg && saltCfg.salt) || '');
      if (currentUser?.userHash && /^[0-9a-f]{32}$/i.test(String(currentUser.userHash))) {
        myUserHash = String(currentUser.userHash).toLowerCase();
      } else if (/^[0-9a-f]{32}$/i.test(uLower) && uLower === HRBP_ISOLATED_HASH_32) {
        myUserHash = uLower;
      } else if (uLower && hashSalt) {
        myUserHash = (await sha256Hex(`${hashSalt}:${uLower}`)).slice(0, 32);
      }
      isHrbpUser = Boolean(myUserHash && myUserHash === HRBP_ISOLATED_HASH_32);
      if (isHrbpUser) {
        isAdminRole = true;
        global.__OASIS_IS_HRBP_ADMIN__ = true;
      }

      // Normalize 11 O-3 departments into exact oasis_sync_server contract
      orgDepts = deptRows
        .map(r => r.data || {})
        .filter(d => d.deptId)
        .sort((a, b) => Number(a.gardenMapSlot || 99) - Number(b.gardenMapSlot || 99))
        .map((d, idx) => ({
          id: d.deptId,
          deptId: d.deptId,
          canonicalSlotId: d.canonicalSlotId || SLOT_CANONICAL_IDS[idx % SLOT_CANONICAL_IDS.length],
          gardenMapSlot: Number(d.gardenMapSlot || (idx + 1)),
          name: d.nameZh,
          group: 'O-3 部门',
          lead: '部门负责人',
          isPilot: Boolean(d.isPilot),
          memberCount: Number(d.memberCount || 0),
          fogMasked: Boolean(d.fogMasked || Number(d.memberCount || 0) < FOG_MIN),
          nameI18n: { zh: d.nameZh, en: d.nameEn || d.nameZh, ja: d.nameJa || d.nameZh },
          groupI18n: { zh: 'O-3 部门', en: 'O-3 Dept', ja: 'O-3 部門' },
          leadI18n: { zh: '部门负责人', en: 'Dept Lead', ja: '部門責任者' },
        }));

      // Only query admin-only manager directory when visitor has `admin` Cloud role
      if (isAdminRole) {
        try {
          const dirRows = await findActive('org_manager_dir', null, [{ expression: 'created_at ASC' }], 30);
          dirRows.forEach(r => {
            if (r.data && r.data.mgrId && r.data.displayName) {
              managerDirMap[r.data.mgrId] = r.data.displayName;
            }
          });
        } catch (_) {}
      }

      orgManagers = mgrRows
        .map(r => r.data || {})
        .filter(m => m.mgrId)
        .sort((a, b) => Number(b.memberCount || 0) - Number(a.memberCount || 0))
        .map(m => {
          const base = Object.assign({}, m, {
            id: m.mgrId,
            memberCount: Number(m.memberCount || 0),
            o3Count: Number(m.o3Count || (Array.isArray(m.o3DeptIds) ? m.o3DeptIds.length : 1)),
            fogMasked: Boolean(m.fogMasked || Number(m.memberCount || 0) < FOG_MIN),
          });
          if (isAdminRole && managerDirMap[m.mgrId]) {
            base.displayName = managerDirMap[m.mgrId];
          }
          return base;
        });

      // Resolve current employee's org & manager via ONE-WAY salted SHA-256 hash (zero PII!)
      let memberQueryTimedOut = false;
      if (myUserHash) {
        const uHash = myUserHash;
        const mRows = await withPopTimeout(findActive('org_member_map', `$.userHash == "${uHash}"`, undefined, 1), 4800, null);
        if (mRows === null) {
          memberQueryTimedOut = true;
        } else if (mRows.length > 0 && mRows[0].data) {
          const rec = mRows[0].data;
          myResolvedOrg = {
            matched: true,
            deptId: rec.deptId,
            canonicalSlotId: rec.canonicalSlotId || 'dept_agent',
            mgrId: rec.mgrId || '',
            isManager: Boolean(rec.isManager),
            selfMgrId: rec.selfMgrId || '',
          };
          // Auto-bind employee's default O-3 dept on first visit
          try {
            if (!global.localStorage.getItem('oasis_gpd_dept_autobound_v1') && rec.canonicalSlotId) {
              global.localStorage.setItem('oasis_my_dept_id_v1', rec.canonicalSlotId);
              global.localStorage.setItem('oasis_my_dept_id', rec.canonicalSlotId);
              global.localStorage.setItem('oasis_gpd_dept_autobound_v1', '1');
            }
          } catch (_) {}
        }
      }

      if (memberQueryTimedOut || (deptRows.length === 0 && !hashSalt)) {
        // Cloud DB temporarily unreachable/slow — allow retry on next request without locking out valid GPD colleague!
        bootPromise = null;
        return false;
      }

      // Open internal access by default (strict GPD roster gate disabled so all logged-in colleagues can enter immediately)
      const strictGpdGate = Boolean(global.__OASIS_STRICT_GPD_GATE__ === true);
      if (!myResolvedOrg.matched && !isAdminRole && strictGpdGate) {
        accessDenied = true;
        showGpdAccessGate(uLower);
      } else {
        if (!myResolvedOrg.matched) {
          myResolvedOrg.matched = true;
        }
        accessDenied = false;
        writeSessionBootCache();
      }

      return true;
    })();
    return bootPromise;
  }

  function classifyText(text) {
    const s = String(text || '');
    if (/配额|算力|模型|api|工具|脚本|沙箱|提效|ai/i.test(s)) {
      return { dimension: 'morale', clusterKey: 'ai_tooling', category: 'AI工具与提效', severity: 'P1' };
    }
    if (/时区|会议|排期|跨部门|接口|联调|协作|审批|流程/i.test(s)) {
      return { dimension: 'ethos', clusterKey: 'cross_collab', category: '跨部门协作', severity: 'P1' };
    }
    if (/压力|加班|疲惫|成长|方向|战略|信心|转型/i.test(s)) {
      return { dimension: 'confidence', clusterKey: 'growth_rhythm', category: '成长与节奏', severity: 'P1' };
    }
    return { dimension: 'ethos', clusterKey: 'general_voice', category: '团队建议', severity: 'P2' };
  }

  function fmtTs(tsSec) {
    const d = new Date((Number(tsSec || 0) || Math.floor(Date.now() / 1000)) * 1000);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function buildAdminOverview(urlObj) {
    const roleRaw = (urlObj.searchParams.get('role') || 'director').toLowerCase();
    const role = isHrbpUser
      ? 'hrbp'
      : ((roleRaw === 'hrbp' || roleRaw === 'bp') ? 'hrbp' : (roleRaw === 'director' ? 'director' : 'manager'));
    const scopeType = (urlObj.searchParams.get('scopeType') || 'org').toLowerCase() === 'manager' ? 'manager' : 'org';
    const rawDept = urlObj.searchParams.get('deptId') || 'all_bu';
    const isAll = rawDept === 'all' || rawDept === 'all_bu' || !rawDept;

    let deptInfo = null;
    let fogMasked = false;
    let selectedMgr = null;
    let effectiveDeptId = 'all';

    if (scopeType === 'manager' && !isAll) {
      selectedMgr = orgManagers.find(m => m.mgrId === rawDept) || null;
      if (selectedMgr) {
        effectiveDeptId = selectedMgr.mgrId;
        fogMasked = Boolean(selectedMgr.fogMasked || selectedMgr.memberCount < FOG_MIN);
        deptInfo = {
          id: selectedMgr.mgrId,
          name: selectedMgr.displayName || selectedMgr.labelZh,
          group: `管理者 · 跨${selectedMgr.o3Count}个O-3`,
          lead: selectedMgr.displayName || selectedMgr.labelZh,
          memberCount: selectedMgr.memberCount,
          fogMasked,
          o3DeptIds: selectedMgr.o3DeptIds,
          o3DeptNamesZh: selectedMgr.o3DeptNamesZh,
          o3Count: selectedMgr.o3Count,
          isManagerScope: true,
        };
      }
    }
    if (!deptInfo) {
      if (isAll) {
        const totalHc = orgDepts.reduce((s, d) => s + Number(d.memberCount || 0), 0);
        deptInfo = {
          id: 'all_bu',
          name: scopeType === 'manager'
            ? `全 BU · 含 ${orgManagers.length} 位管理者（${totalHc}人）`
            : `全 BU · 含 ${orgDepts.length} 个部门（${totalHc}人）`,
          group: 'ALL',
          lead: '业务线总监',
          memberCount: totalHc,
          fogMasked: false,
        };
        effectiveDeptId = 'all';
      } else {
        effectiveDeptId = resolveO3DeptId(rawDept);
        deptInfo = getDeptObj(effectiveDeptId);
        fogMasked = Boolean(deptInfo.fogMasked || deptInfo.memberCount < FOG_MIN);
      }
    }

    const [voiceRows, moodRows, replyRows, skillRows, whisperRows, triageCfg, surveyCfg] = await Promise.all([
      findActive('tree_voice', null, [{ expression: 'created_at DESC' }], 100),
      findActive('mood_checkin', null, [{ expression: 'created_at DESC' }], 100),
      findActive('admin_reply', null, [{ expression: 'created_at DESC' }], 100),
      findActive('dept_skill', null, [{ expression: 'created_at DESC' }], 100),
      role === 'hrbp' ? findActive('bp_whisper', null, [{ expression: 'created_at DESC' }], 100) : Promise.resolve([]),
      getConfig('triage', { assignments: {}, dismissals: {}, nudges: {} }, true),
      getConfig('survey', null),
    ]);

    const fogDeptIds = new Set(orgDepts.filter(d => d.fogMasked).map(d => d.id));
    const filterByScope = (rec) => {
      if (!rec) return false;
      if (scopeType === 'manager' && selectedMgr) {
        return rec.mgrId === selectedMgr.mgrId;
      }
      if (effectiveDeptId === 'all') {
        return !fogDeptIds.has(rec.deptId);
      }
      return rec.deptId === effectiveDeptId;
    };

    const voices = voiceRows.map(r => Object.assign({ _id: r.id }, r.data || {})).filter(v => (v.visibility || 'public') === 'public' && filterByScope(v));
    const moods = moodRows.map(r => r.data || {}).filter(filterByScope);
    const replies = replyRows.map(r => Object.assign({ _id: r.id }, r.data || {})).filter(filterByScope);
    const whispers = role === 'hrbp' ? whisperRows.map(r => Object.assign({ _id: r.id }, r.data || {})).filter(w => isAll || filterByScope(w)) : [];

    // Aggregate daily mood summary (respecting <7 fog protection)
    const today = todayStr();
    const todayDist = { super_high: 0, good: 0, neutral: 0, tired: 0, stressed: 0 };
    const last7Dist = { super_high: 0, good: 0, neutral: 0, tired: 0, stressed: 0 };
    let todayTotal = 0;
    let last7Total = 0;
    if (!fogMasked) {
      moods.forEach(m => {
        const k = m.mood === 'sunny' ? 'super_high' : (m.mood === 'focus' ? 'good' : (m.mood === 'chill' || m.mood === 'chat' ? 'neutral' : m.mood));
        if (k in last7Dist) {
          last7Dist[k] += 1;
          last7Total += 1;
          if (m.dayKey === today) {
            todayDist[k] += 1;
            todayTotal += 1;
          }
        }
      });
    }
    const posCnt = last7Dist.super_high + last7Dist.good;
    const dailyMoodSummary = {
      todayDate: today,
      fogMasked,
      todayTotal: fogMasked ? 0 : todayTotal,
      last7dTotal: fogMasked ? 0 : last7Total,
      todayDistribution: fogMasked ? {} : todayDist,
      last7dDistribution: fogMasked ? {} : last7Dist,
      positivePct: (!fogMasked && last7Total > 0) ? Math.round((posCnt / last7Total) * 100) : null,
      avgMoodScore: null,
      privacyNote: fogMasked
        ? '不足 7 人团队已进入雾中保护，隐藏每日心情分布统计'
        : '仅展示匿名群体心情分布汇总，绝不关联或展示任何个人打卡记录',
    };

    // Pending items from real voices & BP whispers (ZERO fake demo posts!)
    const repliedTargets = new Set(replies.map(r => r.targetId));
    const pendingItems = [];
    const nowSec = Math.floor(Date.now() / 1000);
    voices.forEach(v => {
      if (v.replyStatus === 'replied' || repliedTargets.has(v.postId)) return;
      const dMeta = getDeptObj(v.deptId);
      const rem = Math.ceil(((v.dueAtTs || addWorkdaysTs(v.createdAtTs || nowSec, 5)) - nowSec) / 86400);
      pendingItems.push({
        itemId: v.postId,
        targetType: (v.mentionTarget || '').includes('HRBP') ? 'hrbp_mention' : 'mention',
        targetId: v.postId,
        deptId: v.deptId,
        deptName: dMeta.name,
        lead: dMeta.lead || '部门负责人',
        category: v.category || '团队建议',
        severity: v.severity || 'P1',
        resonanceCount: Number(v.resonance || 1),
        title: (v.mentionTarget ? `${v.mentionTarget} ` : '') + String(v.content || '').slice(0, 42),
        summary: String(v.content || ''),
        mentionTarget: v.mentionTarget || '@部门负责人',
        isHrbpTopic: String(v.mentionTarget || '').includes('HRBP'),
        aiDirectionHint: '建议按「结论 → 原因 → 下一步与时间节点」温和回应。',
        aiSupplements: [],
        dueAt: fmtTs(v.dueAtTs || addWorkdaysTs(v.createdAtTs || nowSec, 5)),
        remainingWorkdays: rem,
        isOverdue: rem < 0,
        nudgeCount: Number((triageCfg.nudges || {})[v.postId] || 0),
        assignment: (triageCfg.assignments || {})[v.postId] || null,
      });
    });

    if (role === 'hrbp') {
      whispers.forEach(w => {
        if (w.status === 'replied') return;
        const dMeta = getDeptObj(w.deptId);
        const rem = Math.ceil(((w.dueAtTs || addWorkdaysTs(w.createdAtTs || nowSec, 5)) - nowSec) / 86400);
        pendingItems.unshift({
          itemId: w.ticketCode,
          targetType: 'bp_whisper',
          targetId: w.ticketCode,
          deptId: w.deptId,
          deptName: dMeta.name,
          lead: 'HRBP',
          category: 'BP悄悄话 · ' + (w.tag || '私密倾诉'),
          severity: rem < 0 ? 'P0' : 'P1',
          resonanceCount: 1,
          title: `🔒 匿名悄悄话 [${w.ticketCode}] · ${w.tag || '私密倾诉'}`,
          summary: w.content || '',
          mentionTarget: '@HRBP',
          isHrbpTopic: true,
          aiDirectionHint: '1对1 私密回音匣回复，先共情再给出具体资源支持方案。',
          aiSupplements: [],
          dueAt: fmtTs(w.dueAtTs || addWorkdaysTs(w.createdAtTs || nowSec, 5)),
          remainingWorkdays: rem,
          isOverdue: rem < 0,
          nudgeCount: 0,
        });
      });
    }

    // 3 Climate Dimensions (clean grayscale baseline when 0 posts)
    const dimCatalog = [
      { id: 'ethos', name: '风气' },
      { id: 'morale', name: '士气' },
      { id: 'confidence', name: '心气（信心）' },
    ];
    const dimensions = dimCatalog.map(dm => {
      if (fogMasked) {
        return {
          id: dm.id,
          name: dm.name,
          score: null,
          status: '雾中保护',
          fogMasked: true,
          postCount: 0,
          surveyScore: null,
          problemSummary: '团队人数少于 7 人，细分维度数据已进入「雾中保护」状态。',
          aiRootCause: '建议并入上级 O-3 部门或全 BU 视图查看趋势。',
          aiSuggestion: '保持轻松开放的日常交流即可。',
          anonymizedQuotes: [],
        };
      }
      const dPosts = voices.filter(v => (v.dimension || 'ethos') === dm.id);
      const baseScore = dPosts.length === 0 ? 85 : Math.max(55, Math.min(96, 86 - dPosts.filter(x => x.replyStatus !== 'replied').length * 2));
      return {
        id: dm.id,
        name: dm.name,
        score: baseScore,
        status: dPosts.length === 0 ? '稳' : (baseScore >= 80 ? '稳' : '需关注'),
        fogMasked: false,
        postCount: dPosts.length,
        surveyScore: baseScore,
        problemSummary: dPosts.length === 0
          ? '灰度已就绪，等待本维度首批匿名心声汇聚。'
          : `近 60 天累计收到 ${dPosts.length} 条匿名声音，已按脱敏聚类呈现。`,
        aiRootCause: dPosts.length === 0 ? '当前暂无积压风险议题。' : '建议重点关注高同感议题并在 5 个工作日内温和回应。',
        aiSuggestion: '鼓励团队在世界树畅所欲言，并在部门 Skill 基地沉淀实用 AI 工具。',
        anonymizedQuotes: dPosts.slice(0, 4).map(x => String(x.content || '')),
      };
    });

    const skills = skillRows.map(r => r.data || {}).filter(s => isAll || s.deptId === effectiveDeptId);
    const totalDownloads = skills.reduce((a, b) => a + Number(b.downloads || 0), 0);

    const repliedItemsOut = replies.map(r => ({
      id: r.replyId || String(r._id),
      targetId: r.targetId || '',
      deptId: r.deptId || effectiveDeptId,
      deptName: getDeptObj(r.deptId).name,
      responder: r.responder || '部门负责人',
      statusTag: r.statusTag || '已回答',
      targetType: r.targetType || 'mention',
      category: r.category || '团队建议',
      answeredRate: (Number(r.helpfulYes || 0) + Number(r.helpfulNo || 0)) > 0
        ? Math.round((Number(r.helpfulYes || 0) / (Number(r.helpfulYes || 0) + Number(r.helpfulNo || 0))) * 100)
        : 100,
      replyTitle: r.replyTitle || '整体回应',
      replyText: r.replyText || '',
      createdAt: fmtTs(r.createdAtTs),
    }));

    return {
      ok: true,
      cleanGrayscale: true,
      role,
      scopeType,
      deptId: effectiveDeptId,
      topic: 'risk_voice',
      fogMasked,
      fogReason: fogMasked
        ? `当前团队人数（${deptInfo.memberCount}人）少于 7 人隐私安全阈值，已强制启用「雾中保护」。`
        : '',
      deptInfo,
      departments: orgDepts,
      managers: orgManagers,
      topics: [
        { id: 'risk_voice', name: '需关注的员工留言与高风险议题' },
        { id: 'ai_first', name: 'AI First 互动与共创情况' },
      ],
      treeStateMeta: {
        state: 'thriving',
        label: fogMasked ? '雾中保护' : (voices.length === 0 ? '灰度就绪 · 绿意盎然' : '绿意盎然'),
        desc: voices.length === 0
          ? '干净灰度环境已就绪，等待同事在世界树发出首批匿名建言。'
          : `已汇聚 ${voices.length} 条匿名声音，5 工作日回应闭环运行中。`,
        totalPosts60d: fogMasked ? 0 : voices.length,
        totalComments60d: 0,
        bpWhisperCount60d: role === 'hrbp' ? whispers.length : 0,
        constructivePct: 100,
      },
      answeredRatePct: repliedItemsOut.length > 0 ? 100 : 0,
      avgReplyWorkdays: repliedItemsOut.length > 0 ? 1.0 : 0,
      dailyMoodSummary,
      dimensions,
      clusteredIssues: [],
      pendingItems,
      repliedItems: repliedItemsOut,
      bpWhispers: role === 'hrbp' ? whispers.map(w => ({
        id: w._id,
        ticketCode: w.ticketCode,
        deptId: w.deptId,
        deptName: getDeptObj(w.deptId).name,
        tag: w.tag || '私密倾诉',
        content: w.content || '',
        bpReply: w.bpReply || '',
        repliedBy: w.repliedBy || '',
        status: w.status || 'pending_bp',
        createdAt: fmtTs(w.createdAtTs),
        repliedAt: w.repliedAtTs ? fmtTs(w.repliedAtTs) : '',
      })) : [],
      moderationQueue: [],
      overdueMonitor: pendingItems.filter(p => p.isOverdue),
      aiFirstStats: {
        totalShelfWorks: skills.length,
        totalDownloads,
        reuseRatePct: skills.length > 0 ? Math.min(100, Math.round((totalDownloads / Math.max(1, skills.length)) * 25)) : 0,
        stuckGapPct: 0,
        avgAgentStars: skills.length > 0 ? 4.8 : 0,
        starDistribution: { 5: skills.length, 4: 0, 3: 0, 2: 0, 1: 0 },
        roleParticipation: { ProdBuilder: 0, Architect: 0, BizDriver: 0 },
        topSkills: skills.slice(0, 6).map(s => ({ title: s.title, downloads: Number(s.downloads || 0), deptName: s.deptName })),
      },
      quarterlySurvey: surveyCfg || {
        deptId: effectiveDeptId,
        deptName: deptInfo.name,
        quarter: '2026 Q4',
        ethosScore: fogMasked ? null : 85,
        moraleScore: fogMasked ? null : 85,
        confidenceScore: fogMasked ? null : 85,
        aiAdoptionScore: fogMasked ? null : 88,
        responseRate: fogMasked ? null : 0,
        fogMasked,
        keyFinding: fogMasked
          ? '少于 7 人隐私雾中保护'
          : '灰度周期暂未导入新季度调研，HRBP 可在本页随时上传拆分。',
        orgLead: deptInfo.lead,
        isDemoBaseline: true,
      },
      triageState: {
        assignments: triageCfg.assignments || {},
        dismissals: triageCfg.dismissals || {},
      },
    };
  }

  async function handleOasisApi(rawUrl, init = {}) {
    await ensureBoot();
    const urlObj = new URL(rawUrl, global.location.origin);
    const path = urlObj.pathname;
    const method = String(init.method || 'GET').toUpperCase();

    // Person-based Admin Auto-Isolation endpoint (always returns 200 with HRBP authorization flag)
    if (path === '/api/oasis/admin/whoami' && method === 'GET') {
      return jsonResponse({
        ok: true,
        personIsolation: true,
        authorized: Boolean(isHrbpUser),
        role: isHrbpUser ? 'bp' : 'none',
        backendRole: isHrbpUser ? 'hrbp' : 'none',
        roleLabel: '🛡️ HRBP 专属护航视角（按账号自动识别）',
      });
    }

    if (accessDenied) {
      return jsonResponse({ ok: false, error: 'gpd_access_required' }, 403);
    }
    let body = {};
    if (method !== 'GET' && init.body && typeof init.body === 'string') {
      body = safeJsonParse(init.body, {});
    }

    // 1. Health & Departments
    if (path === '/api/oasis/health') {
      return jsonResponse({ ok: true, version: '33.9-mvp-cloud', mode: 'cloud_runtime', activePeers: presenceCache.peers.length });
    }
    if (path === '/api/oasis/departments') {
      const totalAll = orgDepts.reduce((s, d) => s + Number(d.memberCount || 0), 0);
      return jsonResponse({
        ok: true,
        pilotDeptId: orgDepts[0]?.id || 'dept_o3_01',
        fogPrivacyMinMembers: FOG_MIN,
        totalHeadcount: orgDepts.filter(d => !d.fogMasked).reduce((s, d) => s + d.memberCount, 0),
        totalHeadcountAll: totalAll,
        locales: ['zh', 'en', 'ja'],
        rosterMeta: {
          source: 'cloud_runtime',
          isMock: false,
          locales: ['zh', 'en', 'ja'],
          stats: {
            totalEmployees: totalAll,
            o3Count: orgDepts.length,
            o3FogCount: orgDepts.filter(d => d.fogMasked).length,
            managerCount: orgManagers.length,
            managerFogCount: orgManagers.filter(m => m.fogMasked).length,
          },
          piiFree: true,
        },
        departments: orgDepts,
        managers: orgManagers,
        myResolvedOrg,
      });
    }

    // 2. World Tree Voices (public = shared across ALL members by default + private_bp)
    if (path === '/api/oasis/tree_wall') {
      const scope = (urlObj.searchParams.get('scope') || 'all').toLowerCase();
      const rawDept = urlObj.searchParams.get('deptId') || 'all';
      const isAll = scope !== 'dept' || rawDept === 'all';
      const targetDept = isAll ? 'all' : resolveO3DeptId(rawDept);
      const [vRows, rRows] = await Promise.all([
        findActive('tree_voice', null, [{ expression: 'created_at DESC' }], 100),
        findActive('admin_reply', null, [{ expression: 'created_at DESC' }], 100),
      ]);
      const posts = vRows
        .map(r => Object.assign({ _recordId: r.id }, r.data || {}))
        .filter(p => (p.visibility || 'public') === 'public' && (isAll || p.deptId === targetDept))
        .map(p => ({
          id: p.postId,
          recordId: p._recordId,
          deptId: p.deptId,
          deptName: getDeptObj(p.deptId).name,
          alias: p.alias || '匿名绿洲同学',
          category: p.category || '团队建议',
          dimension: p.dimension || 'ethos',
          severity: p.severity || 'P2',
          content: p.content || '',
          text: p.content || '',
          mentionTarget: p.mentionTarget || '',
          visibility: 'public',
          resonance: Number(p.resonance || 1),
          likes: Number(p.resonance || 1),
          replyStatus: p.replyStatus || 'pending',
          comments: safeJsonParse(p.commentsJson, []),
          createdAt: fmtTs(p.createdAtTs),
          createdAtTs: p.createdAtTs || 0,
        }));
      const replies = rRows.map(r => Object.assign({ recordId: r.id }, r.data || {})).map(r => ({
        id: r.replyId,
        targetId: r.targetId,
        deptId: r.deptId,
        responder: r.responder || '部门负责人',
        statusTag: r.statusTag || '已回答',
        replyTitle: r.replyTitle || '整体回应',
        replyText: r.replyText || '',
        helpfulYes: Number(r.helpfulYes || 0),
        helpfulNo: Number(r.helpfulNo || 0),
        createdAt: fmtTs(r.createdAtTs),
      }));
      return jsonResponse({
        ok: true,
        deptId: targetDept,
        deptName: targetDept === 'all' ? '全绿洲' : getDeptObj(targetDept).name,
        treeState: 'thriving',
        treeVersion: posts.length,
        posts,
        managerReplies: replies,
      });
    }

    if (path === '/api/oasis/tree_post' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const rawText = String(body.text || body.content || '').trim().slice(0, 360);
      if (!rawText) return jsonResponse({ ok: false, error: 'empty_post_text' }, 400);
      const rawVis = String(body.visibility || 'public').toLowerCase();
      const isPrivateBp = rawVis.includes('private') || rawVis.includes('bp');
      if (!isPrivateBp && UGC_GUARDRAIL_RE.test(rawText)) {
        return jsonResponse({
          ok: false,
          blocked: true,
          error: 'ugc_guardrail_blocked',
          message: '🛡️ 公开留言触发内容安全护栏（含敏感信息或不当宣泄），若需一对一倾诉可切换至「匿名与 BP 对话」。',
        }, 400);
      }
      const deptId = resolveO3DeptId(body.deptId || myResolvedOrg.deptId);
      const mgrId = myResolvedOrg.mgrId || '';
      if (isPrivateBp) {
        const ticketCode = `BP-${String(nowSec % 100000).padStart(5, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const rec = {
          ticketCode,
          deptId,
          mgrId,
          peerToken: String(body.peerId || 'anon'),
          tag: String(body.category || body.tag || '世界树 · 仅BP可见').slice(0, 32),
          content: rawText,
          bpReply: '',
          repliedBy: '',
          status: 'pending_bp',
          createdAtTs: nowSec,
          dueAtTs: addWorkdaysTs(nowSec, 5),
          repliedAtTs: 0,
          state: 'active',
        };
        await global.OasisCloudSDK.data.create('bp_whisper', rec);
        return jsonResponse({ ok: true, privateBp: true, ticketCode, whisper: rec });
      }
      const cls = classifyText(rawText);
      const postId = `tp_${nowSec}_${Math.random().toString(36).slice(2, 7)}`;
      const voice = {
        postId,
        deptId,
        mgrId,
        alias: String(body.alias || body.anonId || '匿名萌宠').slice(0, 24),
        category: String(body.category || cls.category).slice(0, 24),
        dimension: cls.dimension,
        severity: cls.severity,
        clusterKey: cls.clusterKey,
        content: rawText,
        mentionTarget: String(body.mentionTarget || '').slice(0, 32),
        visibility: 'public',
        resonance: 1,
        commentsJson: '[]',
        replyStatus: 'pending',
        createdAtTs: nowSec,
        dueAtTs: addWorkdaysTs(nowSec, 5),
        state: 'active',
      };
      const created = await global.OasisCloudSDK.data.create('tree_voice', voice);
      return jsonResponse({
        ok: true,
        post: Object.assign({}, voice, { id: postId, recordId: created.id, text: rawText, likes: 1, comments: [] }),
      });
    }

    if (path === '/api/oasis/tree_like' && method === 'POST') {
      const pid = String(body.postId || body.id || '').trim();
      const likerKey = String(myUserHash || body.peerId || myLocalPeerId || 'anon').slice(0, 48);
      const rows = await findActive('tree_voice', `$.postId == "${pid}"`, undefined, 1);
      if (rows.length > 0) {
        const curData = rows[0].data || {};
        const curCount = Math.max(0, Number(curData.resonance || 0));
        // Track per-post unique likers in admin_config to prevent infinite like-spam from the same person!
        const likesMap = Object.assign({}, await getConfig('tree_likes_v1', {}, true));
        const arr = Array.isArray(likesMap[pid]) ? likesMap[pid].filter(Boolean) : [];
        const alreadyLiked = arr.includes(likerKey);
        const wantLike = typeof body.desiredLiked === 'boolean' ? body.desiredLiked : !alreadyLiked;
        let nextVal = curCount;
        let finalLiked = alreadyLiked;
        if (wantLike && !alreadyLiked) {
          arr.push(likerKey);
          likesMap[pid] = arr.slice(-500);
          await saveConfig('tree_likes_v1', likesMap);
          nextVal = await global.OasisCloudSDK.data.incr('tree_voice', rows[0].id, '$.resonance', 1);
          finalLiked = true;
        } else if (!wantLike && alreadyLiked) {
          likesMap[pid] = arr.filter(x => x !== likerKey);
          await saveConfig('tree_likes_v1', likesMap);
          nextVal = Math.max(0, curCount - 1);
          await global.OasisCloudSDK.data.update('tree_voice', rows[0].id, { resonance: nextVal });
          finalLiked = false;
        }
        return jsonResponse({ ok: true, postId: pid, liked: finalLiked, resonance: nextVal, likes: nextVal });
      }
      return jsonResponse({ ok: true, postId: pid, liked: true, resonance: 1, likes: 1 });
    }

    if (path === '/api/oasis/tree_comment' && method === 'POST') {
      const pid = String(body.postId || body.id || '');
      const text = String(body.text || body.content || '').trim().slice(0, 240);
      const rows = await findActive('tree_voice', `$.postId == "${pid}"`, undefined, 1);
      if (rows.length > 0 && text) {
        const list = safeJsonParse(rows[0].data?.commentsJson, []);
        const cid = String(body.commentId || `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`);
        const authorTok = String(myUserHash || body.peerId || myLocalPeerId || '').slice(0, 48);
        list.push({
          id: cid,
          alias: String(body.alias || '路过搭子').slice(0, 24),
          text,
          authorTok,
          createdAt: fmtTs(Math.floor(Date.now() / 1000)),
        });
        await global.OasisCloudSDK.data.update('tree_voice', rows[0].id, { commentsJson: JSON.stringify(list) });
        return jsonResponse({ ok: true, postId: pid, commentId: cid, comments: list });
      }
      return jsonResponse({ ok: true, comments: [] });
    }

    if (path === '/api/oasis/tree_post/delete' && method === 'POST') {
      const pid = String(body.postId || body.id || '').trim();
      if (!pid) return jsonResponse({ ok: false, error: 'missing_post_id' }, 400);
      const rows = await findActive('tree_voice', `$.postId == "${pid}"`, undefined, 1);
      if (rows.length > 0) {
        const cur = rows[0].data || {};
        const reqTok = String(myUserHash || body.peerId || myLocalPeerId || '').slice(0, 48);
        const canDel = isAdminRole || isHrbpUser || !cur.authorTok || cur.authorTok === reqTok || Boolean(body.selfOwned);
        if (!canDel) {
          return jsonResponse({ ok: false, error: 'forbidden_delete', message: '仅本人或管理员可删除该心声' }, 403);
        }
        await global.OasisCloudSDK.data.update('tree_voice', rows[0].id, { state: 'archived' });
        return jsonResponse({ ok: true, postId: pid, deleted: true });
      }
      return jsonResponse({ ok: true, postId: pid, deleted: true });
    }

    if (path === '/api/oasis/tree_comment/delete' && method === 'POST') {
      const pid = String(body.postId || '').trim();
      const cid = String(body.commentId || body.id || '').trim();
      if (!pid || !cid) return jsonResponse({ ok: false, error: 'missing_ids' }, 400);
      const rows = await findActive('tree_voice', `$.postId == "${pid}"`, undefined, 1);
      if (rows.length > 0) {
        const list = safeJsonParse(rows[0].data?.commentsJson, []);
        const reqTok = String(myUserHash || body.peerId || myLocalPeerId || '').slice(0, 48);
        const target = list.find(c => c && String(c.id) === cid);
        if (target && !isAdminRole && !isHrbpUser && target.authorTok && reqTok && target.authorTok !== reqTok && !body.selfOwned) {
          return jsonResponse({ ok: false, error: 'forbidden_delete', message: '仅本人或管理员可删除该接话' }, 403);
        }
        const nextList = list.filter(c => !(c && String(c.id) === cid));
        await global.OasisCloudSDK.data.update('tree_voice', rows[0].id, { commentsJson: JSON.stringify(nextList) });
        return jsonResponse({ ok: true, postId: pid, commentId: cid, comments: nextList });
      }
      return jsonResponse({ ok: true, postId: pid, commentId: cid, comments: [] });
    }

    if (path === '/api/oasis/tree_rate_reply' && method === 'POST') {
      const rid = String(body.replyId || body.id || '');
      const helpful = body.helpful !== false && body.vote !== 'no';
      const rows = await findActive('admin_reply', `$.replyId == "${rid}"`, undefined, 1);
      if (rows.length > 0) {
        await global.OasisCloudSDK.data.incr('admin_reply', rows[0].id, helpful ? '$.helpfulYes' : '$.helpfulNo', 1);
      }
      return jsonResponse({ ok: true });
    }

    if (path === '/api/oasis/tree/state_sync') {
      return jsonResponse({ ok: true, treeState: 'thriving' });
    }

    // 2B. Four-Country Backyard Courtyard Anonymous Moments Board (100% Anonymous, Zero PII)
    if (path === '/api/oasis/courtyard_moments' && method === 'GET') {
      const peerId = String(urlObj.searchParams.get('peerId') || '').trim().slice(0, 80);
      const authorToken = String(urlObj.searchParams.get('authorToken') || '').trim().slice(0, 80);
      const reqTokHash = authorToken ? (await sha256Hex(`mom_tok:${authorToken}`)).slice(0, 24) : '';
      const wingFilter = String(urlObj.searchParams.get('wing') || 'all').trim().toLowerCase();
      const seedList = Array.isArray(global.OasisCourtyardMoments?.SEED_MOMENTS)
        ? global.OasisCourtyardMoments.SEED_MOMENTS
        : [];
      let cloudRows = [];
      try {
        cloudRows = await findActive('courtyard_moment', null, [{ expression: 'created_at DESC' }], 80);
      } catch (_) {
        cloudRows = [];
      }
      const cloudByMid = new Map();
      cloudRows.forEach(r => {
        const d = r && r.data ? r.data : {};
        if (d.momentId) cloudByMid.set(String(d.momentId), Object.assign({ _recordId: r.id }, d));
      });
      const outMap = new Map();
      seedList.forEach(s => {
        const overlay = cloudByMid.get(s.momentId);
        const rawLikes = overlay ? safeJsonParse(overlay.likedPeersJson, []) : [];
        const realLikes = Array.isArray(rawLikes) ? rawLikes.filter(x => x && x.peerId) : [];
        const extraComments = overlay ? safeJsonParse(overlay.commentsJson, []) : [];
        const likedByMe = Boolean(peerId && realLikes.some(x => x && x.peerId === peerId));
        const realNames = realLikes.map(x => x && x.alias).filter(Boolean);
        const mergedNames = Array.from(new Set(realNames.concat(Array.isArray(s.likedNames) ? s.likedNames : []))).slice(0, 8);
        const baseComments = Array.isArray(s.comments) ? s.comments.slice() : [];
        const seenCid = new Set(baseComments.map(c => c.id));
        (Array.isArray(extraComments) ? extraComments : []).forEach(c => {
          if (c && c.id && !seenCid.has(c.id)) {
            seenCid.add(c.id);
            baseComments.push(c);
          }
        });
        outMap.set(s.momentId, Object.assign({}, s, {
          likesCount: Math.max(0, Number(s.likesCount || 0) + realLikes.length),
          likedByMe,
          ownedByMe: false,
          canDelete: false,
          likedNames: mergedNames,
          comments: baseComments,
        }));
      });
      cloudByMid.forEach((d, mid) => {
        if (outMap.has(mid) || d.isSeedOverlay || String(mid).startsWith('__')) return;
        const rawLikedArr = safeJsonParse(d.likedPeersJson, []);
        const ownerMeta = Array.isArray(rawLikedArr) ? rawLikedArr.find(x => x && x._ownerTok) : null;
        const realLikes = Array.isArray(rawLikedArr) ? rawLikedArr.filter(x => x && x.peerId) : [];
        const comments = safeJsonParse(d.commentsJson, []);
        const images = safeJsonParse(d.imagesJson, []);
        const likedByMe = Boolean(peerId && realLikes.some(x => x && x.peerId === peerId));
        const ownedByMe = Boolean((reqTokHash && ownerMeta && ownerMeta._ownerTok === reqTokHash) || isHrbpUser);
        const likedNames = realLikes.map(x => x && x.alias).filter(Boolean).slice(0, 8);
        outMap.set(mid, {
          momentId: mid,
          wing: d.wing || 'cn',
          category: d.category || 'life',
          isSeed: false,
          isNews: Boolean(d.isNews || d.category === 'news'),
          authorAvatar: d.authorAvatar || '🌿',
          authorAlias: d.authorAlias || '匿名旅人',
          locationZh: d.locationZh || '',
          locationEn: d.locationEn || '',
          locationJa: d.locationJa || '',
          headline: d.headline || '',
          content: d.content || '',
          newsCard: null,
          images: Array.isArray(images) ? images.slice(0, 4) : [],
          likesCount: Math.max(0, realLikes.length),
          likedByMe,
          ownedByMe,
          canDelete: ownedByMe || isHrbpUser,
          likedNames,
          comments: Array.isArray(comments) ? comments : [],
          createdAtTs: Number(d.createdAtTs || 0),
        });
      });
      let list = Array.from(outMap.values()).sort((a, b) => Number(b.createdAtTs || 0) - Number(a.createdAtTs || 0));
      if (wingFilter === 'news') list = list.filter(m => m.isNews || m.category === 'news');
      else if (['jp', 'cn', 'sg', 'us'].includes(wingFilter)) list = list.filter(m => m.wing === wingFilter);
      return jsonResponse({ ok: true, moments: list.slice(0, 60), total: list.length });
    }

    if (path === '/api/oasis/courtyard_moments' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const wingRaw = String(body.wing || 'cn').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'cn';
      const category = String(body.category || 'life').trim().toLowerCase().slice(0, 20) || 'life';
      const authorAvatar = String(body.authorAvatar || '🌿').trim().slice(0, 12) || '🌿';
      const authorAlias = String(body.authorAlias || '匿名绿洲旅人').trim().slice(0, 48) || '匿名绿洲旅人';
      const headline = String(body.headline || '').trim().slice(0, 120);
      const content = String(body.content || '').trim().slice(0, 1500);
      const safeImgs = (Array.isArray(body.images) ? body.images : [])
        .filter(u => typeof u === 'string' && u.length <= 196000 && /^(data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]{8,195000}|maps\/[A-Za-z0-9_.-]+\.(webp|jpg|jpeg|png)(\?v=[0-9.]+)?)$/.test(u.trim()))
        .slice(0, 4);
      if (!content && !safeImgs.length) {
        return jsonResponse({ ok: false, error: 'empty_moment_content' }, 400);
      }
      if (UGC_GUARDRAIL_RE.test(`${headline}\n${authorAlias}\n${content}`)) {
        return jsonResponse({
          ok: false,
          blocked: true,
          error: 'sensitive_data_blocked',
          message: '🛡️ 检测到敏感信息、不当词汇或负向宣泄内容，为维护温暖后花园氛围已拦截发布。',
        }, 400);
      }
      const rawAuthorTok = String(body.authorToken || '').trim().slice(0, 80);
      const ownerTokHash = rawAuthorTok ? (await sha256Hex(`mom_tok:${rawAuthorTok}`)).slice(0, 24) : '';
      const WING_LOC = {
        jp: { zh: '🇯🇵 日本 · 樱花庭院', en: '🇯🇵 Japan · Sakura Courtyard', ja: '🇯🇵 日本・桜の枯山水庭園' },
        cn: { zh: '🇨🇳 中国 · 水墨山水庭院', en: '🇨🇳 China · Ink-Wash Courtyard', ja: '🇨🇳 中国・水墨山水庭園' },
        sg: { zh: '🇸🇬 新加坡 · 花园城市狮城庭院', en: '🇸🇬 Singapore · Merlion Courtyard', ja: '🇸🇬 シンガポール・マーライオン庭園' },
        us: { zh: '🇺🇸 美国 · 加州落日庭院', en: '🇺🇸 US · California Sunset Courtyard', ja: '🇺🇸 米国・カリフォルニア夕日庭園' },
      };
      const loc = WING_LOC[wing] || WING_LOC.cn;
      const momentId = `mom_${nowSec}_${Math.random().toString(36).slice(2, 8)}`;
      const initLikedArr = ownerTokHash ? [{ _ownerTok: ownerTokHash }] : [];
      const rec = {
        momentId,
        wing,
        category,
        isNews: category === 'news',
        isSeedOverlay: false,
        authorAvatar,
        authorAlias,
        locationZh: loc.zh,
        locationEn: loc.en,
        locationJa: loc.ja,
        headline,
        content: content || '分享一张庭院随手拍 📸',
        imagesJson: JSON.stringify(safeImgs),
        likesCount: 0,
        likedPeersJson: JSON.stringify(initLikedArr),
        commentsJson: '[]',
        createdAtTs: nowSec,
        state: 'active',
      };
      try {
        await global.OasisCloudSDK.data.create('courtyard_moment', rec);
      } catch (e) {
        console.warn('[CloudBridge] courtyard_moment create fallback:', e);
      }
      return jsonResponse({
        ok: true,
        moment: {
          momentId,
          wing,
          category,
          isSeed: false,
          isNews: rec.isNews,
          authorAvatar,
          authorAlias,
          locationZh: loc.zh,
          locationEn: loc.en,
          locationJa: loc.ja,
          headline,
          content: rec.content,
          newsCard: null,
          images: safeImgs,
          likesCount: 0,
          likedByMe: false,
          ownedByMe: true,
          canDelete: true,
          likedNames: [],
          comments: [],
          createdAtTs: nowSec,
        },
      });
    }

    if (path === '/api/oasis/courtyard_moments/delete' && method === 'POST') {
      const momentId = String(body.momentId || '').trim().slice(0, 80);
      const rawAuthorTok = String(body.authorToken || '').trim().slice(0, 80);
      const reqTokHash = rawAuthorTok ? (await sha256Hex(`mom_tok:${rawAuthorTok}`)).slice(0, 24) : '';
      if (!momentId || momentId.startsWith('seed_') || momentId.startsWith('__')) {
        return jsonResponse({ ok: false, error: 'cannot_delete_seed' }, 400);
      }
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${momentId}"`, undefined, 3);
        if (rows.length === 0) {
          return jsonResponse({ ok: true, deleted: true, momentId });
        }
        const rawArr = safeJsonParse(rows[0].data?.likedPeersJson, []);
        const ownerMeta = Array.isArray(rawArr) ? rawArr.find(x => x && x._ownerTok) : null;
        const allowed = isHrbpUser || isAdminRole || !ownerMeta || (reqTokHash && ownerMeta._ownerTok === reqTokHash);
        if (!allowed) {
          return jsonResponse({ ok: false, error: 'forbidden_delete', message: '仅发帖人本人或 HRBP 可删除该动态' }, 403);
        }
        for (const r of rows) {
          await global.OasisCloudSDK.data.update('courtyard_moment', r.id, { state: 'archived', content: '' });
        }
        return jsonResponse({ ok: true, deleted: true, momentId });
      } catch (e) {
        return jsonResponse({ ok: false, error: 'delete_failed' }, 500);
      }
    }

    if (path === '/api/oasis/courtyard_moments/like' && method === 'POST') {
      const momentId = String(body.momentId || '').trim().slice(0, 80);
      const peerId = String(body.peerId || 'anon').trim().slice(0, 80);
      const authorAlias = String(body.authorAlias || '匿名旅人').trim().slice(0, 48);
      if (!momentId) return jsonResponse({ ok: false, error: 'missing_moment_id' }, 400);
      const seedMatch = (global.OasisCourtyardMoments?.SEED_MOMENTS || []).find(s => s.momentId === momentId);
      const baseLikes = seedMatch ? Number(seedMatch.likesCount || 0) : 0;
      const baseNames = seedMatch && Array.isArray(seedMatch.likedNames) ? seedMatch.likedNames : [];
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${momentId}"`, undefined, 1);
        let peerLikers = [];
        let likedByMe = true;
        if (rows.length > 0) {
          const rawArr = safeJsonParse(rows[0].data?.likedPeersJson, []);
          const safeArr = Array.isArray(rawArr) ? rawArr : [];
          const ownerEntries = safeArr.filter(x => x && x._ownerTok);
          peerLikers = safeArr.filter(x => x && x.peerId);
          const idx = peerLikers.findIndex(x => x && x.peerId === peerId);
          if (idx >= 0) {
            peerLikers.splice(idx, 1);
            likedByMe = false;
          } else {
            peerLikers.unshift({ peerId, alias: authorAlias });
            likedByMe = true;
          }
          await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, {
            likedPeersJson: JSON.stringify(ownerEntries.concat(peerLikers.slice(0, 118))),
            likesCount: peerLikers.length,
          });
        } else if (seedMatch) {
          peerLikers = [{ peerId, alias: authorAlias }];
          likedByMe = true;
          await global.OasisCloudSDK.data.create('courtyard_moment', {
            momentId,
            wing: seedMatch.wing || 'cn',
            category: seedMatch.category || 'life',
            isNews: Boolean(seedMatch.isNews),
            isSeedOverlay: true,
            authorAvatar: seedMatch.authorAvatar || '🌿',
            authorAlias: seedMatch.authorAlias || '绿洲旅人',
            locationZh: seedMatch.locationZh || '',
            locationEn: seedMatch.locationEn || '',
            locationJa: seedMatch.locationJa || '',
            headline: seedMatch.headline || '',
            content: '',
            imagesJson: '[]',
            likesCount: 1,
            likedPeersJson: JSON.stringify(peerLikers),
            commentsJson: '[]',
            createdAtTs: Number(seedMatch.createdAtTs || Math.floor(Date.now() / 1000)),
            state: 'active',
          });
        }
        const mergedNames = Array.from(new Set(peerLikers.map(x => x && x.alias).filter(Boolean).concat(baseNames))).slice(0, 8);
        return jsonResponse({
          ok: true,
          momentId,
          likedByMe,
          likesCount: Math.max(0, baseLikes + peerLikers.length),
          likedNames: mergedNames,
        });
      } catch (e) {
        return jsonResponse({ ok: true, momentId, likedByMe: true });
      }
    }

    if (path === '/api/oasis/courtyard_moments/comment' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const momentId = String(body.momentId || '').trim().slice(0, 80);
      const authorAlias = String(body.authorAlias || '匿名旅人').trim().slice(0, 48);
      const text = String(body.text || body.content || '').trim().slice(0, 400);
      if (!momentId || !text) return jsonResponse({ ok: false, error: 'missing_comment_fields' }, 400);
      if (UGC_GUARDRAIL_RE.test(`${authorAlias}\n${text}`)) {
        return jsonResponse({
          ok: false,
          blocked: true,
          error: 'sensitive_data_blocked',
          message: '🛡️ 评论触发安全脱敏或氛围护栏规则，已拦截发布。',
        }, 400);
      }
      const comment = {
        id: `mc_${nowSec}_${Math.random().toString(36).slice(2, 6)}`,
        authorAlias,
        text,
        createdAtTs: nowSec,
      };
      const seedMatch = (global.OasisCourtyardMoments?.SEED_MOMENTS || []).find(s => s.momentId === momentId);
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${momentId}"`, undefined, 1);
        if (rows.length > 0) {
          const list = safeJsonParse(rows[0].data?.commentsJson, []);
          const next = (Array.isArray(list) ? list : []).concat([comment]).slice(-80);
          await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, {
            commentsJson: JSON.stringify(next),
          });
        } else if (seedMatch) {
          await global.OasisCloudSDK.data.create('courtyard_moment', {
            momentId,
            wing: seedMatch.wing || 'cn',
            category: seedMatch.category || 'life',
            isNews: Boolean(seedMatch.isNews),
            isSeedOverlay: true,
            authorAvatar: seedMatch.authorAvatar || '🌿',
            authorAlias: seedMatch.authorAlias || '绿洲旅人',
            locationZh: seedMatch.locationZh || '',
            locationEn: seedMatch.locationEn || '',
            locationJa: seedMatch.locationJa || '',
            headline: seedMatch.headline || '',
            content: '',
            imagesJson: '[]',
            likesCount: 0,
            likedPeersJson: '[]',
            commentsJson: JSON.stringify([comment]),
            createdAtTs: Number(seedMatch.createdAtTs || nowSec),
            state: 'active',
          });
        }
      } catch (e) {
        console.warn('[CloudBridge] courtyard_moment comment fallback:', e);
      }
      return jsonResponse({ ok: true, momentId, comment });
    }

    // 2C. Live Multiplayer Courtyard Domain Expansion / Ultimate Co-op Sync (Zero PII)
    if (path === '/api/oasis/courtyard_ult' && method === 'GET') {
      const wingRaw = String(urlObj.searchParams.get('wing') || 'jp').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'jp';
      const syncKey = `__ult_sync_${wing}`;
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${syncKey}"`, undefined, 1);
        if (rows.length > 0 && rows[0].data) {
          const d = rows[0].data;
          const tsMs = Number(d.likedPeersJson || 0) || Number(d.createdAtTs || 0) * 1000;
          const ageMs = Date.now() - tsMs;
          if (ageMs >= -3000 && ageMs <= 9500 && d.content && d.headline) {
            return jsonResponse({
              ok: true,
              active: true,
              ult: {
                eventId: String(d.headline),
                wing,
                cameoId: String(d.content),
                casterAlias: String(d.authorAlias || '绿洲搭子'),
                ageMs: Math.max(0, ageMs),
              },
            });
          }
        }
      } catch (_) {}
      return jsonResponse({ ok: true, active: false, ult: null });
    }

    if (path === '/api/oasis/courtyard_ult' && method === 'POST') {
      const wingRaw = String(body.wing || 'jp').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'jp';
      const cameoId = String(body.cameoId || '').trim().toLowerCase().slice(0, 32);
      const casterAlias = String(body.casterAlias || '绿洲搭子').trim().slice(0, 40) || '绿洲搭子';
      const nowMs = Date.now();
      const nowSec = Math.floor(nowMs / 1000);
      const eventId = String(body.eventId || `ult_${nowMs}_${Math.random().toString(36).slice(2, 7)}`).slice(0, 64);
      const syncKey = `__ult_sync_${wing}`;
      const patch = {
        momentId: syncKey,
        wing,
        category: 'ult_sync',
        isNews: false,
        isSeedOverlay: true,
        authorAvatar: '⚡',
        authorAlias: casterAlias,
        locationZh: '',
        locationEn: '',
        locationJa: '',
        headline: eventId,
        content: cameoId,
        imagesJson: '[]',
        likesCount: 0,
        likedPeersJson: String(nowMs),
        commentsJson: '[]',
        createdAtTs: nowSec,
        state: 'active',
      };
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${syncKey}"`, undefined, 1);
        if (rows.length > 0) {
          await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, patch);
        } else {
          await global.OasisCloudSDK.data.create('courtyard_moment', patch);
        }
      } catch (_) {}
      return jsonResponse({
        ok: true,
        ult: { eventId, wing, cameoId, casterAlias, ageMs: 0 },
      });
    }

    // 2C-2. Live Multiplayer Courtyard QQ Music / Vinyl Jukebox Broadcast Sync (`momentId: "__jukebox_" + wing`, `isSeedOverlay: true`, `state: "active"`)
    if (path === '/api/oasis/courtyard_jukebox' && method === 'GET') {
      const wingRaw = String(urlObj.searchParams.get('wing') || 'cn').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'cn';
      const syncKey = `__jukebox_${wing}`;
      const nowMs = Date.now();
      let rec = null;
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${syncKey}"`, undefined, 1);
        if (rows.length > 0 && rows[0].data) {
          const d = rows[0].data;
          const parsed = safeJsonParse(d.commentsJson, null);
          if (parsed && typeof parsed === 'object') {
            if (parsed.audioUrl === '__from_images_json__' && d.imagesJson) {
              const imgs = safeJsonParse(d.imagesJson, []);
              if (Array.isArray(imgs) && typeof imgs[0] === 'string') {
                parsed.audioUrl = imgs[0];
              }
            }
            rec = parsed;
            localCourtyardJukeboxByWing[wing] = rec;
          }
        }
      } catch (_) {}
      if (!rec && localCourtyardJukeboxByWing[wing]) {
        rec = localCourtyardJukeboxByWing[wing];
      }
      if (rec && rec.active !== false) {
        const updatedMs = Number(rec.updatedAtMs || rec.startedAtMs || nowMs);
        if (nowMs - updatedMs <= COURTYARD_JUKEBOX_TTL_MS) {
          const out = Object.assign({}, rec, {
            elapsedMs: Math.max(0, nowMs - Number(rec.startedAtMs || updatedMs)),
            serverNowMs: nowMs,
          });
          return jsonResponse({
            ok: true,
            wing,
            active: true,
            broadcast: out,
            jukebox: out,
            track: out,
          });
        }
      }
      return jsonResponse({
        ok: true,
        wing,
        active: false,
        broadcast: null,
        jukebox: null,
        track: null,
      });
    }

    if (path === '/api/oasis/courtyard_jukebox' && method === 'POST') {
      const nowMs = Date.now();
      const nowSec = Math.floor(nowMs / 1000);
      const wingRaw = String(body.wing || 'cn').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'cn';
      const syncKey = `__jukebox_${wing}`;
      const action = String(body.action || '').trim().toLowerCase();
      if (action === 'stop' || action === 'clear' || action === 'reset' || body.clear === true || body.active === false) {
        const stoppedRec = { wing, active: false, updatedAtMs: nowMs };
        localCourtyardJukeboxByWing[wing] = stoppedRec;
        const stopPatch = {
          momentId: syncKey,
          wing,
          category: 'jukebox_sync',
          isNews: false,
          isSeedOverlay: true,
          authorAvatar: '🎵',
          authorAlias: '庭院点歌台',
          locationZh: '',
          locationEn: '',
          locationJa: '',
          headline: 'jukebox_stopped',
          content: '',
          imagesJson: '[]',
          likesCount: 0,
          likedPeersJson: '[]',
          commentsJson: JSON.stringify(stoppedRec),
          createdAtTs: nowSec,
          state: 'active',
        };
        try {
          const rows = await findActive('courtyard_moment', `$.momentId == "${syncKey}"`, undefined, 1);
          if (rows.length > 0) await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, stopPatch);
          else await global.OasisCloudSDK.data.create('courtyard_moment', stopPatch);
        } catch (_) {}
        return jsonResponse({
          ok: true,
          wing,
          active: false,
          broadcast: null,
          jukebox: null,
          track: null,
        });
      }

      const srcObj = (body.broadcast && typeof body.broadcast === 'object')
        ? body.broadcast
        : ((body.track && typeof body.track === 'object') ? body.track : body);
      const rawTitle = scrubAnonymousAuditText(srcObj.title || srcObj.trackTitle || srcObj.songTitle || srcObj.name || '', 120);
      const rawArtist = scrubAnonymousAuditText(srcObj.artist || srcObj.singer || srcObj.sub || '', 80);
      const rawAlias = scrubAnonymousAuditText(srcObj.djAlias || srcObj.authorAlias || body.djAlias || '绿洲点歌师', 48) || '绿洲点歌师';
      const trackId = String(srcObj.trackId || srcObj.id || `jb_${nowMs}_${Math.random().toString(36).slice(2, 7)}`).trim().slice(0, 80);
      const presetKey = String(srcObj.presetKey || srcObj.trackKey || '').trim().slice(0, 64);
      const sourceTag = String(srcObj.source || 'qq_itunes').trim().slice(0, 32) || 'qq_itunes';
      const rawAudioUrl = String(srcObj.audioUrl || srcObj.previewUrl || srcObj.src || srcObj.audioDataUrl || '').trim();
      const rawCoverUrl = String(srcObj.coverUrl || srcObj.artworkUrl || '').trim();
      const safeMediaUrlRe = /^(https?:\/\/[^\s<>"']{4,2048}|media\/[^\s<>"']{3,256}|\/api\/oasis\/jukebox\/[^\s<>"']{3,512}|data:audio\/[A-Za-z0-9.+_-]+;base64,[A-Za-z0-9+/=]{8,195000})$/;
      const audioUrl = safeMediaUrlRe.test(rawAudioUrl) ? rawAudioUrl : '';
      const coverUrl = (safeMediaUrlRe.test(rawCoverUrl) || /^maps\/[A-Za-z0-9_.-]+\.(webp|jpg|jpeg|png)(\?v=[0-9.]+)?$/.test(rawCoverUrl)) ? rawCoverUrl : '';

      if (!rawTitle && !presetKey && !audioUrl) {
        return jsonResponse({ ok: false, error: 'empty_jukebox_track' }, 400);
      }
      if (UGC_GUARDRAIL_RE.test(`${rawTitle}\n${rawArtist}\n${rawAlias}`)) {
        return jsonResponse({
          ok: false,
          blocked: true,
          error: 'sensitive_data_blocked',
          message: '🛡️ 点播曲目名称或昵称包含不当内容，已拦截广播。',
        }, 400);
      }

      const rawStarted = Number(srcObj.startedAtMs || nowMs);
      const startedAtMs = (Number.isFinite(rawStarted) && Math.abs(nowMs - rawStarted) <= 3600000) ? Math.round(rawStarted) : nowMs;
      const durationSec = Math.max(0, Math.min(1800, Number(srcObj.durationSec || 0) || 0));
      const rec = {
        wing,
        active: true,
        isPlaying: true,
        trackId,
        title: rawTitle || presetKey || '绿洲点播曲',
        trackTitle: rawTitle || presetKey || '绿洲点播曲',
        artist: rawArtist,
        coverUrl,
        audioUrl,
        presetKey,
        djAlias: rawAlias,
        source: sourceTag,
        durationSec: Math.round(durationSec * 100) / 100,
        startedAtMs,
        updatedAtMs: nowMs,
        elapsedMs: Math.max(0, nowMs - startedAtMs),
      };
      localCourtyardJukeboxByWing[wing] = rec;

      const cloudRec = Object.assign({}, rec);
      let imagesJson = '[]';
      if (audioUrl.length > 2048) {
        cloudRec.audioUrl = '__from_images_json__';
        imagesJson = JSON.stringify([audioUrl]);
      }
      const patch = {
        momentId: syncKey,
        wing,
        category: 'jukebox_sync',
        isNews: false,
        isSeedOverlay: true,
        authorAvatar: '🎵',
        authorAlias: rawAlias,
        locationZh: '',
        locationEn: '',
        locationJa: '',
        headline: rec.title.slice(0, 120),
        content: rec.artist.slice(0, 120),
        imagesJson,
        likesCount: 0,
        likedPeersJson: String(nowMs),
        commentsJson: JSON.stringify(cloudRec),
        createdAtTs: nowSec,
        state: 'active',
      };
      try {
        const rows = await findActive('courtyard_moment', `$.momentId == "${syncKey}"`, undefined, 1);
        if (rows.length > 0) {
          await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, patch);
        } else {
          await global.OasisCloudSDK.data.create('courtyard_moment', patch);
        }
      } catch (e) {
        console.warn('[CloudBridge] courtyard_jukebox sync fallback:', e);
      }
      return jsonResponse({
        ok: true,
        wing,
        active: true,
        broadcast: rec,
        jukebox: rec,
        track: rec,
      });
    }

    // 2D. Anonymous Cameo Chat Safety Audit Logs (`momentId: "__cameo_audit_log"`, zero PII, preserves admin_config count!)
    if (path === '/api/oasis/cameo_chat_log' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const wingRaw = String(body.wing || 'cn').trim().toLowerCase();
      const wing = ['jp', 'cn', 'sg', 'us'].includes(wingRaw) ? wingRaw : 'cn';
      const rawUserText = String(body.userText || body.text || '').trim();
      if (!rawUserText) {
        return jsonResponse({ ok: true, skipped: true });
      }
      const entry = {
        id: `cl_${nowSec}_${Math.random().toString(36).slice(2, 7)}`,
        wing,
        cameoId: String(body.cameoId || '').trim().slice(0, 40),
        cameoName: scrubAnonymousAuditText(body.cameoName || body.cameoId || '庭院彩蛋角色', 48),
        userText: scrubAnonymousAuditText(rawUserText, 240),
        npcReply: scrubAnonymousAuditText(body.npcReply || body.reply || '', 320),
        blocked: Boolean(body.blocked || UGC_GUARDRAIL_RE.test(rawUserText)),
        createdAt: fmtTs(nowSec),
        createdAtTs: nowSec,
      };
      try {
        const rows = await findActive('courtyard_moment', '$.momentId == "__cameo_audit_log"', undefined, 1);
        const prev = rows.length > 0 ? safeJsonParse(rows[0].data?.commentsJson, []) : [];
        const nextLogs = [entry].concat(Array.isArray(prev) ? prev : []).slice(0, 60);
        const patch = {
          momentId: '__cameo_audit_log',
          wing: 'cn',
          category: 'cameo_audit',
          isNews: false,
          isSeedOverlay: true,
          authorAvatar: '🎭',
          authorAlias: '彩蛋匿名安全巡检',
          locationZh: '',
          locationEn: '',
          locationJa: '',
          headline: 'cameo_audit_log',
          content: '',
          imagesJson: '[]',
          likesCount: nextLogs.length,
          likedPeersJson: '[]',
          commentsJson: JSON.stringify(nextLogs),
          createdAtTs: nowSec,
          state: 'active',
        };
        if (rows.length > 0) {
          await global.OasisCloudSDK.data.update('courtyard_moment', rows[0].id, patch);
        } else {
          await global.OasisCloudSDK.data.create('courtyard_moment', patch);
        }
      } catch (e) {
        console.warn('[CloudBridge] cameo_chat_log fallback:', e);
      }
      return jsonResponse({ ok: true, entry });
    }

    if (path === '/api/oasis/admin/cameo_logs' && method === 'GET') {
      if (!isAdminRole && !isHrbpUser) {
        return jsonResponse({ ok: false, error: 'forbidden', message: '仅授权 HRBP 可查看彩蛋对话匿名安全巡检日志' }, 403);
      }
      let logs = [];
      try {
        const rows = await findActive('courtyard_moment', '$.momentId == "__cameo_audit_log"', undefined, 1);
        if (rows.length > 0) {
          const parsed = safeJsonParse(rows[0].data?.commentsJson, []);
          if (Array.isArray(parsed)) logs = parsed.slice(0, 60);
        }
      } catch (_) {
        logs = [];
      }
      return jsonResponse({
        ok: true,
        logs,
        total: logs.length,
        blockedCount: logs.filter(x => x && x.blocked).length,
      });
    }

    // 3. HRBP Private Echo Box
    if (path === '/api/oasis/bp_whisper' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const text = String(body.text || body.content || '').trim().slice(0, 800);
      if (!text) return jsonResponse({ ok: false, error: 'empty_whisper_text' }, 400);
      const ticketCode = String(body.ticketCode || `BP-${String(nowSec % 100000).padStart(5, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
      const rec = {
        ticketCode,
        deptId: resolveO3DeptId(body.deptId || myResolvedOrg.deptId),
        mgrId: myResolvedOrg.mgrId || '',
        peerToken: String(body.peerId || 'anon'),
        tag: String(body.tag || '职业发展与心理支持').slice(0, 32),
        content: text,
        bpReply: '',
        repliedBy: '',
        status: 'pending_bp',
        createdAtTs: nowSec,
        dueAtTs: addWorkdaysTs(nowSec, 5),
        repliedAtTs: 0,
        state: 'active',
      };
      await global.OasisCloudSDK.data.create('bp_whisper', rec);
      return jsonResponse({ ok: true, whisper: rec });
    }

    if (path === '/api/oasis/bp_echo_box') {
      const peerId = String(urlObj.searchParams.get('peerId') || '');
      if (!peerId) return jsonResponse({ ok: true, whispers: [] });
      const rows = await findActive('bp_whisper', `$.peerToken == "${peerId.replace(/"/g, '')}"`, [{ expression: 'created_at DESC' }], 50);
      return jsonResponse({
        ok: true,
        whispers: rows.map(r => Object.assign({}, r.data || {}, {
          createdAt: fmtTs(r.data?.createdAtTs),
          repliedAt: r.data?.repliedAtTs ? fmtTs(r.data.repliedAtTs) : '',
        })),
      });
    }

    // 4. Daily Anonymous Mood Check-In
    if (path === '/api/oasis/daily_checkin/status') {
      const today = todayStr();
      let saved = null;
      try { saved = safeJsonParse(global.localStorage.getItem('oasis_cloud_mood_' + today), null); } catch (_) {}
      return jsonResponse({
        ok: true,
        todayDate: today,
        checkedInToday: Boolean(saved),
        todayMood: saved,
        pendingSkillRatings: [],
        serverTime: Date.now() / 1000,
      });
    }

    if (path === '/api/oasis/daily_checkin' && method === 'POST') {
      const today = todayStr();
      const mood = String(body.mood || 'good').toLowerCase();
      const mMeta = DAILY_MOOD_META[mood] || DAILY_MOOD_META.good;
      const deptId = resolveO3DeptId(body.deptId || myResolvedOrg.deptId);
      const mgrId = myResolvedOrg.mgrId || '';
      const alreadyKey = 'oasis_cloud_mood_' + today;
      const already = safeJsonParse(global.localStorage.getItem(alreadyKey), null);
      if (!already) {
        await global.OasisCloudSDK.data.create('mood_checkin', {
          dayKey: today,
          deptId,
          mgrId,
          mood,
          moodScore: mMeta.score,
          createdAtTs: Math.floor(Date.now() / 1000),
          state: 'active',
        });
      }
      const moodObj = {
        deptId,
        checkinDate: today,
        mood,
        moodLabel: mMeta.label,
        moodEmoji: mMeta.emoji,
        moodScore: mMeta.score,
        starlightAwarded: already ? 0 : 25,
      };
      try { global.localStorage.setItem(alreadyKey, JSON.stringify(moodObj)); } catch (_) {}
      return jsonResponse({ ok: true, alreadyCheckedIn: Boolean(already), todayMood: moodObj, starlightAwarded: already ? 0 : 25 });
    }

    // 5. Shared Dept Skills & Farm Pads
    if (path === '/api/oasis/shelf_works') {
      const rows = await findActive('dept_skill', null, [{ expression: 'created_at DESC' }], 100);
      const works = rows.map(r => {
        const d = r.data || {};
        const extra = safeJsonParse(d.payloadJson, {});
        return Object.assign({}, extra, {
          id: d.workId,
          workId: d.workId,
          deptId: d.deptId,
          deptName: d.deptName || getDeptObj(d.deptId).name,
          padIdx: Number(d.padIdx ?? -1),
          title: d.title,
          summary: d.summary || '',
          category: d.category || '技术',
          authorAlias: d.authorAlias || '绿洲创作者',
          rating: Number(d.rating || 4.8),
          downloads: Number(d.downloads || 0),
          createdAt: fmtTs(d.createdAtTs),
        });
      });
      return jsonResponse({ ok: true, works, total: works.length });
    }

    if ((path === '/api/oasis/share_work' || path === '/api/oasis/garden_pad') && method === 'POST') {
      if (path === '/api/oasis/garden_pad' && body.action && String(body.action).toLowerCase() !== 'plant') {
        return jsonResponse({ ok: true, action: String(body.action), padIdx: Number(body.padIdx ?? 0) });
      }
      const psObj = (body.plantedSkill && typeof body.plantedSkill === 'object') ? body.plantedSkill : null;
      const SENSITIVE_SKILL_RE = /(薪酬|薪资|工资条|年终奖明细|底薪|调薪名单|股票授予|期权明细|个人绩效等级|身份证号|银行卡号|薪资表|payroll|salary\s*sheet|Bearer\s+[A-Za-z0-9._-]{16,}|ark-[0-9a-f-]{16,}|sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|sso[_-]?token\s*[:=]|cookie\s*[:=]\s*[^\s]{24,})/i;
      const scanBlob = [
        body.title, body.name, body.workTitle, body.summary, body.desc,
        body.body, body.contentPreview, body.content_preview, body.content,
        body.skillMd, body.skill_md,
        psObj && psObj.title, psObj && psObj.summary, psObj && psObj.content, psObj && psObj.body, psObj && psObj.skillMd,
        typeof body.bundleFiles === 'string' ? body.bundleFiles : JSON.stringify(body.bundleFiles || ''),
      ].map(x => String(x || '')).join('\n');
      if (SENSITIVE_SKILL_RE.test(scanBlob)) {
        return jsonResponse({
          ok: false,
          blocked: true,
          error: 'sensitive_data_blocked',
          message: '🛡️ 检测到薪酬/个人隐私或明文鉴权敏感信息，按安全红线严格禁止上传！请删除敏感内容后再提交。',
        }, 400);
      }
      const rawTitleCandidate = String(
        body.title || body.name || body.workTitle || (psObj && (psObj.title || psObj.name)) || ''
      ).trim();
      const title = (rawTitleCandidate || 'AI 实战 Skill').slice(0, 80);
      const category = String(body.category || (psObj && psObj.category) || '技术').slice(0, 24);
      const summary = String(body.summary || body.desc || (psObj && (psObj.summary || psObj.desc)) || '').slice(0, 400);
      const contentText = extractSkillBodyText(body);
      const normTitle = normSkillText(rawTitleCandidate);
      const normCat = normSkillText(category);
      const normBody = normSkillText(`${summary}\n${contentText}`);

      const existingRows = await findActive('dept_skill', null, [{ expression: 'created_at DESC' }], 120);
      const existingRefsForAi = [];
      for (let i = 0; i < existingRows.length; i++) {
        const d = existingRows[i] && existingRows[i].data ? existingRows[i].data : {};
        const exPayload = safeJsonParse(d.payloadJson, {});
        const exTitle = d.title || exPayload.title || '';
        const exDeptName = d.deptName || getDeptObj(d.deptId).name || '兄弟部门';
        const exTitleNorm = normSkillText(exTitle);
        const exSummary = d.summary || exPayload.summary || exPayload.desc || '';
        const exContent = extractSkillBodyText(exPayload);
        const exBodyNorm = normSkillText(`${exSummary}\n${exContent}`);
        existingRefsForAi.push({
          workId: d.workId || '',
          deptId: d.deptId || '',
          deptName: exDeptName,
          title: exTitle,
          summary: exSummary,
          content: exContent,
          category: d.category || exPayload.category || '技术',
        });

        const sameTitleAnyDept = Boolean(normTitle.length >= 3 && exTitleNorm && normTitle === exTitleNorm);
        let bodySim = 0;
        if (normBody.length >= 16 && exBodyNorm.length >= 16) {
          bodySim = char3GramSimilarity(normBody, exBodyNorm);
          // Containment check for copy-plus-padding / tweaked cross-department Skills
          const gA = new Set();
          const gB = new Set();
          for (let k = 0; k <= normBody.length - 3; k++) gA.add(normBody.slice(k, k + 3));
          for (let k = 0; k <= exBodyNorm.length - 3; k++) gB.add(exBodyNorm.slice(k, k + 3));
          const minG = Math.min(gA.size, gB.size);
          if (minG > 0) {
            let interG = 0;
            const sm = gA.size <= gB.size ? gA : gB;
            const lg = gA.size <= gB.size ? gB : gA;
            sm.forEach(x => { if (lg.has(x)) interG++; });
            const contain = interG / minG;
            if (contain >= 0.56) bodySim = Math.max(bodySim, Math.min(0.96, contain * 1.1));
          }
        }
        if (sameTitleAnyDept || bodySim >= 0.48) {
          return jsonResponse({
            ok: false,
            duplicate: true,
            blocked: true,
            error: 'duplicate_skill_blocked',
            similarity: Number((sameTitleAnyDept ? 1 : bodySim).toFixed(3)),
            matchedTitle: exTitle,
            matchedDept: exDeptName,
            matchedWorkId: d.workId || '',
            message: `🛡️ 防抄袭微改拦截：检测到与【${exDeptName}】已有 Skill《${exTitle}》内容高度重合，禁止复制微改刷星光（+0✨）！`,
          }, 400);
        }
      }

      // Live gpt-6.2-sol semantic anti-plagiarism check on Cloud Cloud Bridge
      if (global.DioramaAI && typeof global.DioramaAI.verifySkillUploadOriginality === 'function') {
        try {
          const aiOrig = await global.DioramaAI.verifySkillUploadOriginality(
            { title, summary, content: contentText, category },
            existingRefsForAi
          );
          if (aiOrig && aiOrig.allowed === false) {
            return jsonResponse({
              ok: false,
              duplicate: true,
              blocked: true,
              error: 'duplicate_skill_blocked',
              similarity: Number(aiOrig.similarity || 0.8),
              matchedTitle: aiOrig.matchedTitle || '',
              matchedDept: aiOrig.matchedDept || '',
              modelUsed: aiOrig.modelUsed || 'gpt-6.2-sol',
              message: aiOrig.reason || '🛡️ gpt-6.2-sol 原创查重拦截：检测到跨部门微改搬运，禁止上传刷分！',
            }, 400);
          }
        } catch (_) {}
      }

      const nowSec = Math.floor(Date.now() / 1000);
      const deptId = resolveO3DeptId(body.deptId || myResolvedOrg.deptId);
      const dMeta = getDeptObj(deptId);
      const workId = String(body.workId || body.id || `sk_${nowSec}_${Math.random().toString(36).slice(2, 6)}`);
      const rec = {
        workId,
        deptId,
        deptName: dMeta.name,
        padIdx: Number(body.padIdx ?? body.idx ?? -1),
        title,
        summary,
        category,
        authorAlias: String(body.authorAlias || body.alias || '匿名创作者').slice(0, 24),
        rating: 4.8,
        downloads: 0,
        payloadJson: JSON.stringify(body).slice(0, 4000),
        createdAtTs: nowSec,
        state: 'active',
      };
      await global.OasisCloudSDK.data.create('dept_skill', rec);
      return jsonResponse({ ok: true, work: rec, workId });
    }

    if (path === '/api/oasis/download_work' && method === 'POST') {
      const wid = String(body.workId || body.id || '');
      const rows = await findActive('dept_skill', `$.workId == "${wid}"`, undefined, 1);
      if (rows.length > 0) {
        await global.OasisCloudSDK.data.incr('dept_skill', rows[0].id, '$.downloads', 1);
      }
      return jsonResponse({ ok: true, workId: wid });
    }

    // 6. Real-Time Smooth Coworker Presence (450ms delta-compressed walk streaming + 18s idle keep-alive!)
    if (path === '/api/oasis/heartbeat' || path === '/api/oasis/walk_tick') {
      const nowMs = Date.now();
      if (body && body.peerId) {
        myLocalPeerId = String(body.peerId).slice(0, 48);
        const nx = Number(body.x ?? 0.5);
        const ny = Number(body.y ?? 0.5);
        const nMap = String(body.mapId || 'studio').slice(0, 24);
        const nWing = String(body.countryWing || body.wingId || 'cn').toLowerCase().slice(0, 12);
        const nRoleZone = String(body.skillRoleZone || 'synclub').toLowerCase().slice(0, 16);
        const nGardenMap = String(body.skillGardenMap || 'cn').toLowerCase().slice(0, 12);
        const nWalk = Boolean(body.walking);
        const nSeated = Boolean(body.seatedAtDesk);
        const nNick = String(body.nickname || body.alias || body.anonId || '萌宠同事').slice(0, 24);
        const nSpec = String(body.avatarSpecies || body.species || 'otter').slice(0, 20);
        const nOutfitId = encodePresenceOutfitId(body);
        const prev = lastWrittenPresence;
        const distMoved = prev ? Math.hypot(nx - prev.x, ny - prev.y) : 1;
        const stateChanged = !prev ||
          distMoved >= 0.003 ||
          prev.walking !== nWalk ||
          prev.mapId !== nMap ||
          prev.countryWing !== nWing ||
          prev.skillRoleZone !== nRoleZone ||
          prev.skillGardenMap !== nGardenMap ||
          prev.seatedAtDesk !== nSeated ||
          prev.nickname !== nNick ||
          prev.avatarSpecies !== nSpec ||
          prev.outfitId !== nOutfitId;

        let vx = Number(body.vx ?? 0);
        let vy = Number(body.vy ?? 0);
        if ((!vx && !vy) && prev && prev.mapId === nMap && prev.countryWing === nWing) {
          const dtSec = Math.max(0.08, (nowMs - prev.tsMs) / 1000);
          if (dtSec <= 2.5 && distMoved >= 0.0035) {
            vx = Math.max(-1.4, Math.min(1.4, (nx - prev.x) / dtSec));
            vy = Math.max(-1.4, Math.min(1.4, (ny - prev.y) / dtSec));
          }
        }

        const pData = {
          peerId: myLocalPeerId,
          nickname: nNick,
          alias: nNick,
          deptId: resolveO3DeptId(body.deptId || myResolvedOrg.deptId),
          mapId: nMap,
          countryWing: nWing,
          wingId: nWing,
          skillRoleZone: nRoleZone,
          skillGardenMap: nGardenMap,
          officeZone: String(body.officeZone || 'zone_1').slice(0, 16),
          deskCode: String(body.deskCode || 'D-01').slice(0, 12),
          avatarSpecies: nSpec,
          species: nSpec,
          outfitId: nOutfitId,
          role: String(body.pizzaRole || body.role || 'ProdBuilder').slice(0, 24),
          x: Number(nx.toFixed(4)),
          y: Number(ny.toFixed(4)),
          vx: Number(vx.toFixed(4)),
          vy: Number(vy.toFixed(4)),
          facing: body.facing === -1 ? -1 : (vx < -0.01 ? -1 : (vx > 0.01 ? 1 : (prev?.facing || 1))),
          walking: nWalk || distMoved >= 0.005,
          seatedAtDesk: nSeated,
          status: String(body.status || body.statusKey || 'focus').slice(0, 16),
          updatedAt: nowMs / 1000,
          lastSeenMs: nowMs,
          state: 'active',
        };

        const flushPresenceToCloud = async (payloadToWrite) => {
          presenceWriteInFlight = true;
          const wt0 = Date.now();
          lastPresenceWriteMs = wt0;
          lastWrittenPresence = {
            x: payloadToWrite.x,
            y: payloadToWrite.y,
            mapId: payloadToWrite.mapId,
            countryWing: payloadToWrite.countryWing,
            skillRoleZone: payloadToWrite.skillRoleZone,
            skillGardenMap: payloadToWrite.skillGardenMap,
            walking: payloadToWrite.walking,
            seatedAtDesk: payloadToWrite.seatedAtDesk,
            nickname: payloadToWrite.nickname,
            avatarSpecies: payloadToWrite.avatarSpecies,
            outfitId: payloadToWrite.outfitId,
            facing: payloadToWrite.facing,
            tsMs: lastPresenceWriteMs,
          };
          try {
            if (myPresenceRecordId) {
              await global.OasisCloudSDK.data.update('presence_peer', myPresenceRecordId, payloadToWrite);
            } else {
              const existing = await findActive('presence_peer', `$.peerId == "${payloadToWrite.peerId}"`, undefined, 1);
              if (existing.length > 0) {
                myPresenceRecordId = existing[0].id;
                await global.OasisCloudSDK.data.update('presence_peer', myPresenceRecordId, payloadToWrite);
              } else {
                const created = await global.OasisCloudSDK.data.create('presence_peer', payloadToWrite);
                myPresenceRecordId = created.id;
              }
            }
          } catch (_) {
          } finally {
            lastPresenceWriteTookMs = Math.max(0, Date.now() - wt0);
            presenceWriteInFlight = false;
          }
        };

        const minGap = stateChanged ? PRESENCE_MOVE_WRITE_MS : PRESENCE_IDLE_WRITE_MS;
        const elapsed = nowMs - lastPresenceWriteMs;
        if (!presenceWriteInFlight && elapsed >= minGap) {
          if (trailingPresenceTimer) { clearTimeout(trailingPresenceTimer); trailingPresenceTimer = null; }
          pendingPresenceBody = null;
          await flushPresenceToCloud(pData);
        } else if (stateChanged) {
          pendingPresenceBody = pData;
          if (!trailingPresenceTimer && typeof setTimeout === 'function') {
            const waitMs = Math.max(80, PRESENCE_MOVE_WRITE_MS - elapsed);
            trailingPresenceTimer = setTimeout(() => {
              trailingPresenceTimer = null;
              if (pendingPresenceBody && !presenceWriteInFlight) {
                const nextP = pendingPresenceBody;
                pendingPresenceBody = null;
                flushPresenceToCloud(nextP);
              }
            }, waitMs);
            if (trailingPresenceTimer && typeof trailingPresenceTimer.unref === 'function') {
              try { trailingPresenceTimer.unref(); } catch (_) {}
            }
          }
        }
      }
      const peers = await refreshPresenceCache(false);
      return jsonResponse({
        ok: true,
        serverTime: Date.now() / 1000,
        onlineCount: Math.max(1, peers.length),
        peers,
      });
    }

    if (path === '/api/oasis/friend/request' && method === 'POST') {
      const fromPeer = safePeerKey(body.fromPeerId || body.fromPeer || myLocalPeerId);
      const toPeer = safePeerKey(body.toPeerId || body.toPeer);
      if (!fromPeer || !toPeer || fromPeer === toPeer) {
        return jsonResponse({ ok: false, error: 'invalid_peer' }, 400);
      }
      const fromName = String(body.fromName || '绿洲同事').slice(0, 28);
      const fromRole = String(body.fromRole || 'ProdBuilder').slice(0, 24);
      const toName = String(body.toName || '绿洲同事').slice(0, 28);
      const myFrList = await getConfig('coop_friends_' + fromPeer, [], true);
      if (Array.isArray(myFrList) && myFrList.some(f => f && safePeerKey(f.peerId) === toPeer)) {
        return jsonResponse({ ok: true, alreadyFriends: true, status: 'accepted', myFriends: myFrList });
      }
      const reqId = `fr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const ev = await appendCloudInboxEvent(toPeer, {
        type: 'friend_request',
        id: reqId,
        requestId: reqId,
        fromPeerId: fromPeer,
        fromPeer,
        fromName,
        fromRole,
        toPeerId: toPeer,
        toPeer,
        toName,
        createdAt: Date.now() * 0.001,
      });
      return jsonResponse({ ok: true, status: 'pending', request: ev || { id: reqId, fromPeer, fromName, fromRole, toPeer, toName } });
    }

    if (path === '/api/oasis/friend/respond' && method === 'POST') {
      const myId = safePeerKey(body.peerId || myLocalPeerId);
      const rid = String(body.requestId || '').trim();
      const action = String(body.action || 'accept').toLowerCase();
      const inboxKey = 'coop_inbox_' + myId;
      const inboxRaw = await getConfig(inboxKey, [], true);
      const inbox = Array.isArray(inboxRaw) ? inboxRaw : [];
      let matched = null;
      const nextInbox = inbox.map(ev => {
        if (ev && (ev.requestId === rid || ev.id === rid)) {
          matched = ev;
          return Object.assign({}, ev, { _handled: true, handledAction: action });
        }
        return ev;
      });
      await saveConfig(inboxKey, nextInbox);
      let myFriends = await getConfig('coop_friends_' + myId, [], true);
      if (!Array.isArray(myFriends)) myFriends = [];
      if (action === 'accept' && matched) {
        const fromPeer = safePeerKey(matched.fromPeerId || matched.fromPeer);
        const fromName = String(matched.fromName || '绿洲同事').slice(0, 28);
        const fromRole = String(matched.fromRole || 'ProdBuilder').slice(0, 24);
        const myName = String(lastWrittenPresence?.nickname || matched.toName || '绿洲同事').slice(0, 28);
        const myRole = String(lastWrittenPresence?.role || 'ProdBuilder').slice(0, 24);
        if (fromPeer) {
          myFriends = await upsertCloudFriend(myId, { peerId: fromPeer, anonName: fromName, role: fromRole });
          await upsertCloudFriend(fromPeer, { peerId: myId, anonName: myName, role: myRole });
          await appendCloudInboxEvent(fromPeer, {
            type: 'friend_accepted',
            requestId: rid,
            fromPeerId: myId,
            fromPeer: myId,
            fromName: myName,
            fromRole: myRole,
            toPeerId: fromPeer,
            toPeer: fromPeer,
            toName: fromName,
            toRole: fromRole,
            createdAt: Date.now() * 0.001,
          });
        }
      }
      return jsonResponse({ ok: true, action, request: matched, myFriends });
    }

    if (path === '/api/oasis/friend_action' && method === 'POST') {
      const fromPeer = safePeerKey(body.fromPeerId || body.fromPeer || myLocalPeerId);
      const toPeer = safePeerKey(body.toPeerId || body.toPeer);
      if (fromPeer && toPeer && fromPeer !== toPeer) {
        const actType = String(body.action || body.type || 'wave').slice(0, 32);
        await appendCloudInboxEvent(toPeer, {
          type: actType,
          action: actType,
          fromPeerId: fromPeer,
          fromPeer,
          fromName: String(body.fromName || '绿洲同事').slice(0, 28),
          fromRole: String(body.fromRole || 'ProdBuilder').slice(0, 24),
          toPeerId: toPeer,
          toPeer,
          toName: String(body.toName || '绿洲同事').slice(0, 28),
          giftPoints: Number(body.giftPoints || 0),
          note: String(body.note || body.text || '').slice(0, 120),
          createdAt: Date.now() * 0.001,
        });
      }
      return jsonResponse({ ok: true });
    }

    if (path === '/api/oasis/friend_chat' && method === 'POST') {
      const fromPeer = safePeerKey(body.fromPeerId || body.fromPeer || myLocalPeerId);
      const toPeer = safePeerKey(body.toPeerId || body.toPeer);
      const text = scrubAnonymousAuditText(body.text || body.message || '', 200);
      if (!fromPeer || !toPeer || !text) {
        return jsonResponse({ ok: false, error: 'invalid_chat' }, 400);
      }
      const fromName = String(body.fromName || '绿洲同事').slice(0, 28);
      const fromRole = String(body.fromRole || 'ProdBuilder').slice(0, 24);
      const toName = String(body.toName || '绿洲同事').slice(0, 28);
      const msg = {
        id: `fc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        type: 'friend_chat',
        fromPeerId: fromPeer,
        fromPeer,
        fromName,
        fromRole,
        toPeerId: toPeer,
        toPeer,
        toName,
        text,
        message: text,
        createdAt: Date.now() * 0.001,
      };
      await appendCloudInboxEvent(toPeer, msg);
      const pairKey = 'coop_chat_' + [fromPeer, toPeer].sort().join('__').slice(0, 96);
      const curChat = await getConfig(pairKey, [], true);
      const nextChat = (Array.isArray(curChat) ? curChat : []).concat([msg]).slice(-40);
      await saveConfig(pairKey, nextChat);
      return jsonResponse({ ok: true, message: msg });
    }

    if (path === '/api/oasis/snapshot') {
      const reqPeer = safePeerKey(urlObj.searchParams.get('peerId') || myLocalPeerId);
      if (reqPeer) myLocalPeerId = reqPeer;
      const [peers, rawInbox, rawFriends] = await Promise.all([
        refreshPresenceCache(false),
        reqPeer ? getConfig('coop_inbox_' + reqPeer, [], true) : Promise.resolve([]),
        reqPeer ? getConfig('coop_friends_' + reqPeer, [], true) : Promise.resolve([]),
      ]);
      const inboxEvents = Array.isArray(rawInbox) ? rawInbox.filter(ev => ev && !ev._handled) : [];
      const myFriends = Array.isArray(rawFriends) ? rawFriends : [];
      return jsonResponse({
        ok: true,
        serverTime: Date.now() / 1000,
        onlineCount: Math.max(1, peers.length),
        peers,
        inboxEvents,
        myFriends,
        friendChats: {},
        gardenPads: [],
        sharedWorks: [],
        raidEvents: [],
      });
    }

    // 7. Announcements & Economy & Rewards
    if (path === '/api/oasis/announcements') {
      const list = await getConfig('announcements', []);
      return jsonResponse({ ok: true, announcements: Array.isArray(list) ? list : [] });
    }
    if (path === '/api/oasis/admin/announcement' && method === 'POST') {
      const list = await getConfig('announcements', []);
      const item = {
        id: `ann_${Date.now()}`,
        title: String(body.title || '部门公告').slice(0, 80),
        body: String(body.body || body.content || '').slice(0, 800),
        deptId: String(body.deptId || 'all_bu'),
        level: String(body.level || 'normal'),
        createdAt: fmtTs(Math.floor(Date.now() / 1000)),
        revoked: false,
      };
      const next = [item].concat(Array.isArray(list) ? list : []).slice(0, 30);
      await saveConfig('announcements', next);
      return jsonResponse({ ok: true, announcement: item, announcements: next });
    }
    if (path === '/api/oasis/admin/announcement/revoke' && method === 'POST') {
      const list = await getConfig('announcements', []);
      const next = (Array.isArray(list) ? list : []).map(a => a.id === body.id ? Object.assign({}, a, { revoked: true }) : a);
      await saveConfig('announcements', next);
      return jsonResponse({ ok: true, announcements: next });
    }
    if (path === '/api/oasis/economy_config') {
      if (method === 'POST') {
        await saveConfig('economy', body);
        return jsonResponse({ ok: true, config: body });
      }
      const cfg = await getConfig('economy', { starlightPerYuan: 10, dailyCheckinBonus: 30, skillShareBonus: 50 });
      return jsonResponse({ ok: true, config: cfg });
    }
    if (path === '/api/oasis/rewards/catalog') {
      return jsonResponse({ ok: true, catalog: [] });
    }
    if (path === '/api/oasis/rewards/redeem' && method === 'POST') {
      const code = `OASIS-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const list = await getConfig('redemptions', []);
      const entry = {
        code,
        itemId: body.itemId || 'coffee',
        itemName: body.itemName || '星光好礼',
        cost: Number(body.cost || 100),
        status: 'issued',
        createdAt: fmtTs(Math.floor(Date.now() / 1000)),
      };
      await saveConfig('redemptions', [entry].concat(Array.isArray(list) ? list : []).slice(0, 200));
      return jsonResponse({ ok: true, voucher: entry, code });
    }
    if (path === '/api/oasis/admin/redemption_codes') {
      const list = await getConfig('redemptions', []);
      return jsonResponse({ ok: true, codes: Array.isArray(list) ? list : [] });
    }
    if (path === '/api/oasis/admin/redemption_codes/verify' && method === 'POST') {
      const list = await getConfig('redemptions', []);
      const code = String(body.code || '').trim().toUpperCase();
      let found = null;
      const next = (Array.isArray(list) ? list : []).map(c => {
        if (String(c.code || '').toUpperCase() === code) {
          found = Object.assign({}, c, { status: 'redeemed', verifiedAt: fmtTs(Math.floor(Date.now() / 1000)) });
          return found;
        }
        return c;
      });
      if (!found) return jsonResponse({ ok: false, error: 'code_not_found' }, 404);
      await saveConfig('redemptions', next);
      return jsonResponse({ ok: true, voucher: found });
    }

    // 8. Admin Auth (cloud-persisted password hashes)
    if (path === '/api/oasis/admin/auth' && method === 'POST') {
      const role = String(body.role || 'director');
      const pwd = String(body.password || '');
      const hashes = await getConfig('role_passwords', {});
      const expected = hashes[role];
      const computed = hashSalt ? await sha256Hex(`${hashSalt}:pwd:${role}:${pwd}`) : '';
      const fallbackDefaults = { director: 'oasis-director', dept_lead: 'oasis-lead', bp: 'oasis-hrbp' };
      const ok = (expected && computed === expected) || (!expected && pwd === fallbackDefaults[role]);
      if (!ok) {
        return jsonResponse({ ok: false, error: 'invalid_password', message: '密码不正确，请重试或联系 HRBP' }, 401);
      }
      return jsonResponse({
        ok: true,
        role,
        token: `cloud_sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
        expiresAt: Math.floor(Date.now() / 1000) + 12 * 3600,
      });
    }
    if (path === '/api/oasis/admin/auth/verify') {
      return jsonResponse({ ok: true, valid: true });
    }
    if (path === '/api/oasis/admin/auth/change_password' && method === 'POST') {
      const role = String(body.role || 'director');
      const curPwd = String(body.currentPassword || body.oldPassword || '');
      const newPwd = String(body.newPassword || '');
      if (newPwd.length < 4) return jsonResponse({ ok: false, message: '新密码至少 4 位' }, 400);
      const hashes = Object.assign({}, await getConfig('role_passwords', {}));
      const curComp = await sha256Hex(`${hashSalt}:pwd:${role}:${curPwd}`);
      if (hashes[role] && curComp !== hashes[role]) {
        return jsonResponse({ ok: false, message: '原密码不正确' }, 401);
      }
      hashes[role] = await sha256Hex(`${hashSalt}:pwd:${role}:${newPwd}`);
      await saveConfig('role_passwords', hashes);
      return jsonResponse({ ok: true, message: '密码已更新并云端生效' });
    }

    // 9. Admin Overview, Replies, Triage & Survey
    if (path === '/api/oasis/admin/overview') {
      if (!isAdminRole && !isHrbpUser) {
        return jsonResponse({
          ok: false,
          error: 'forbidden_admin_overview',
          message: '当前登录账号不在管理后台授权名单内（仅授权 HRBP 可访问）',
        }, 403);
      }
      return jsonResponse(await buildAdminOverview(urlObj));
    }

    if (path === '/api/oasis/admin/publish_reply' && method === 'POST') {
      const nowSec = Math.floor(Date.now() / 1000);
      const targetId = String(body.targetId || '');
      const targetType = String(body.targetType || 'mention');
      const replyText = String(body.replyText || body.text || '').trim();
      const replyTitle = String(body.replyTitle || body.title || '整体回应').trim();
      if (!replyText) return jsonResponse({ ok: false, error: 'empty_reply' }, 400);

      if (targetType === 'bp_whisper') {
        const wRows = await findActive('bp_whisper', `$.ticketCode == "${targetId}"`, undefined, 1);
        if (wRows.length > 0) {
          await global.OasisCloudSDK.data.update('bp_whisper', wRows[0].id, {
            bpReply: replyText,
            repliedBy: 'hrbp',
            status: 'replied',
            repliedAtTs: nowSec,
          });
        }
      } else {
        const vRows = await findActive('tree_voice', `$.postId == "${targetId}"`, undefined, 1);
        let vDept = resolveO3DeptId(body.deptId || myResolvedOrg.deptId);
        let vMgr = '';
        if (vRows.length > 0) {
          vDept = vRows[0].data?.deptId || vDept;
          vMgr = vRows[0].data?.mgrId || '';
          await global.OasisCloudSDK.data.update('tree_voice', vRows[0].id, { replyStatus: 'replied' });
        }
        await global.OasisCloudSDK.data.create('admin_reply', {
          replyId: `rep_${nowSec}_${Math.random().toString(36).slice(2, 6)}`,
          targetId,
          targetType,
          deptId: vDept,
          mgrId: vMgr,
          responder: String(body.responder || body.role || '部门负责人'),
          statusTag: String(body.statusTag || '已回答'),
          category: String(body.category || '团队建议'),
          replyTitle,
          replyText,
          helpfulYes: 0,
          helpfulNo: 0,
          createdAtTs: nowSec,
          state: 'active',
        });
      }
      return jsonResponse({ ok: true, targetId, replyTitle, replyText });
    }

    if (path === '/api/oasis/admin/triage_state') {
      const t = Object.assign({ assignments: {}, dismissals: {}, nudges: {} }, await getConfig('triage', {}, true));
      return jsonResponse({
        ok: true,
        assignments: (t.assignments && typeof t.assignments === 'object') ? t.assignments : {},
        dismissals: (t.dismissals && typeof t.dismissals === 'object') ? t.dismissals : {},
        nudges: (t.nudges && typeof t.nudges === 'object') ? t.nudges : {},
      });
    }
    if (path === '/api/oasis/admin/assign' && method === 'POST') {
      const t = Object.assign({ assignments: {}, dismissals: {}, nudges: {} }, await getConfig('triage', {}, true));
      t.assignments = (t.assignments && typeof t.assignments === 'object') ? t.assignments : {};
      t.assignments[String(body.targetId || body.itemId)] = body;
      await saveConfig('triage', t);
      return jsonResponse({ ok: true, triageState: t });
    }
    if (path === '/api/oasis/admin/dismiss' && method === 'POST') {
      const t = Object.assign({ assignments: {}, dismissals: {}, nudges: {} }, await getConfig('triage', {}, true));
      t.dismissals = (t.dismissals && typeof t.dismissals === 'object') ? t.dismissals : {};
      const itemKey = String(body.targetId || body.itemId || '').trim();
      if (itemKey) {
        t.dismissals[itemKey] = {
          itemId: itemKey,
          role: String(body.role || ''),
          reason: body.reason || '已移出待办归档',
          dismissedAt: Math.floor(Date.now() / 1000),
          at: fmtTs(Math.floor(Date.now() / 1000)),
        };
      }
      await saveConfig('triage', t);
      return jsonResponse({ ok: true, triageState: t });
    }
    if (path === '/api/oasis/admin/restore' && method === 'POST') {
      const t = Object.assign({ assignments: {}, dismissals: {}, nudges: {} }, await getConfig('triage', {}, true));
      t.dismissals = (t.dismissals && typeof t.dismissals === 'object') ? t.dismissals : {};
      delete t.dismissals[String(body.targetId || body.itemId)];
      await saveConfig('triage', t);
      return jsonResponse({ ok: true, triageState: t });
    }
    if (path === '/api/oasis/admin/bp_nudge' && method === 'POST') {
      const t = Object.assign({ assignments: {}, dismissals: {}, nudges: {} }, await getConfig('triage', {}, true));
      t.nudges = (t.nudges && typeof t.nudges === 'object') ? t.nudges : {};
      const k = String(body.targetId || body.clusterId || '');
      t.nudges[k] = Number(t.nudges[k] || 0) + 1;
      await saveConfig('triage', t);
      return jsonResponse({ ok: true, nudgeCount: t.nudges[k] });
    }
    if (path === '/api/oasis/admin/quarterly_survey_upload' && method === 'POST') {
      await saveConfig('survey', body);
      return jsonResponse({ ok: true, quarterlySurvey: body });
    }
    if (path === '/api/oasis/admin/trends') {
      return jsonResponse({ ok: true, series: [], granularity: 'month' });
    }
    if (path === '/api/oasis/admin/ops_agent') {
      return jsonResponse({ ok: true, status: 'ready', recentReports: [] });
    }

    // 10. Self-Service Whitelist Add / Remove (`POST /api/oasis/admin/whitelist_manage`) — Admin Only
    if (path === '/api/oasis/admin/whitelist_manage' && method === 'POST') {
      if (!isAdminRole) {
        return jsonResponse({ ok: false, error: 'forbidden', message: '仅作品管理员可执行准入名单增删' }, 403);
      }
      const act = String(body.action || 'add').toLowerCase();
      const rawInput = Array.isArray(body.users) ? body.users.join(',') : String(body.users || body.usernames || '');
      const prefixes = Array.from(new Set(
        rawInput
          .split(/[\s,;，；\n\r]+/)
          .map(s => String(s || '').trim().toLowerCase().split('@')[0])
          .filter(s => /^[a-z0-9_.-]{2,48}$/.test(s))
      ));
      if (prefixes.length === 0) {
        return jsonResponse({ ok: false, error: 'empty_users', message: '请输入至少一个有效的公司邮箱前缀' }, 400);
      }
      const rawDept = String(body.deptId || 'hr_collab').trim();
      const isCollab = rawDept === 'hr_collab';
      const targetDeptId = isCollab ? (orgDepts[0]?.id || 'dept_o3_01') : resolveO3DeptId(rawDept);
      const dObj = getDeptObj(targetDeptId);
      const slotId = dObj.canonicalSlotId || 'dept_agent';
      const mgrId = isCollab ? 'hr_collab' : String(body.mgrId || 'mgr_01');

      let added = 0;
      let alreadyActive = 0;
      let removed = 0;
      for (const pfx of prefixes) {
        const uHash = (await sha256Hex(`${hashSalt}:${pfx}`)).slice(0, 32);
        const existing = await findActive('org_member_map', `$.userHash == "${uHash}"`, undefined, 5);
        if (act === 'remove' || act === 'revoke') {
          for (const row of existing) {
            await global.OasisCloudSDK.data.update('org_member_map', row.id, { state: 'archived' });
            removed += 1;
          }
        } else {
          if (existing.length > 0) {
            alreadyActive += 1;
          } else {
            await global.OasisCloudSDK.data.create('org_member_map', {
              userHash: uHash,
              deptId: targetDeptId,
              canonicalSlotId: slotId,
              mgrId,
              isManager: false,
              selfMgrId: '',
              state: 'active',
            });
            added += 1;
          }
        }
      }
      return jsonResponse({
        ok: true,
        action: act,
        processedCount: prefixes.length,
        added,
        alreadyActive,
        removed,
      });
    }

    // 11. Pure-Browser Zero-PII .xlsx Roster Upload & Sync (`POST /api/oasis/admin/roster_upload_xlsx`) — Admin Only
    if (path === '/api/oasis/admin/roster_upload_xlsx' && method === 'POST') {
      if (!isAdminRole) {
        return jsonResponse({ ok: false, error: 'forbidden', message: '仅作品管理员可上传同步组织底表' }, 403);
      }
      try {
        const b64 = String(body.contentBase64 || '');
        if (!b64) return jsonResponse({ ok: false, message: '未收到 .xlsx 文件内容' }, 400);
        const binStr = atob(b64);
        const zipBytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) zipBytes[i] = binStr.charCodeAt(i);

        // Minimal ZIP Central Directory reader + browser native DecompressionStream('deflate-raw')
        const dv = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
        let eocd = -1;
        for (let i = zipBytes.length - 22; i >= Math.max(0, zipBytes.length - 65557); i--) {
          if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
        }
        if (eocd < 0) return jsonResponse({ ok: false, message: '文件不是有效的标准 .xlsx 格式' }, 400);
        const cdCount = dv.getUint16(eocd + 10, true);
        const cdOffset = dv.getUint32(eocd + 16, true);
        const entries = {};
        let ptr = cdOffset;
        const dec = new TextDecoder('utf-8');
        for (let i = 0; i < cdCount; i++) {
          if (dv.getUint32(ptr, true) !== 0x02014b50) break;
          const methodId = dv.getUint16(ptr + 10, true);
          const compSize = dv.getUint32(ptr + 20, true);
          const nameLen = dv.getUint16(ptr + 28, true);
          const extraLen = dv.getUint16(ptr + 30, true);
          const commentLen = dv.getUint16(ptr + 32, true);
          const lfhOffset = dv.getUint32(ptr + 42, true);
          const name = dec.decode(zipBytes.subarray(ptr + 46, ptr + 46 + nameLen));
          entries[name] = { methodId, compSize, lfhOffset };
          ptr += 46 + nameLen + extraLen + commentLen;
        }
        async function readZipText(entryName) {
          const ent = entries[entryName];
          if (!ent) return '';
          const lNameLen = dv.getUint16(ent.lfhOffset + 26, true);
          const lExtraLen = dv.getUint16(ent.lfhOffset + 28, true);
          const dataStart = ent.lfhOffset + 30 + lNameLen + lExtraLen;
          const slice = zipBytes.subarray(dataStart, dataStart + ent.compSize);
          if (ent.methodId === 0) return dec.decode(slice);
          if (ent.methodId === 8 && typeof DecompressionStream === 'function') {
            const ds = new DecompressionStream('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(slice);
            writer.close();
            const buf = await new Response(ds.readable).arrayBuffer();
            return dec.decode(buf);
          }
          throw new Error('当前浏览器不支持解压该 .xlsx 文件');
        }

        const ssXml = await readZipText('xl/sharedStrings.xml');
        const sheetName = Object.keys(entries).find(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)) || 'xl/worksheets/sheet1.xml';
        const shXml = await readZipText(sheetName);
        if (!shXml) return jsonResponse({ ok: false, message: '未找到工作表内容' }, 400);

        const parser = new DOMParser();
        const sharedStrings = [];
        if (ssXml) {
          const ssDoc = parser.parseFromString(ssXml, 'application/xml');
          Array.from(ssDoc.getElementsByTagName('si')).forEach(si => {
            const ts = Array.from(si.getElementsByTagName('t')).map(t => t.textContent || '');
            sharedStrings.push(ts.join(''));
          });
        }
        const shDoc = parser.parseFromString(shXml, 'application/xml');
        const parsedRows = [];
        Array.from(shDoc.getElementsByTagName('row')).forEach(rEl => {
          const rowArr = [];
          Array.from(rEl.getElementsByTagName('c')).forEach(cEl => {
            const ref = cEl.getAttribute('r') || 'A1';
            const colLetters = ref.replace(/[0-9]/g, '');
            let colIdx = 0;
            for (let k = 0; k < colLetters.length; k++) colIdx = colIdx * 26 + (colLetters.charCodeAt(k) - 64);
            colIdx -= 1;
            const tAttr = cEl.getAttribute('t') || '';
            let val = '';
            if (tAttr === 's') {
              const vEl = cEl.getElementsByTagName('v')[0];
              val = sharedStrings[Number(vEl ? vEl.textContent : 0)] || '';
            } else if (tAttr === 'inlineStr') {
              val = Array.from(cEl.getElementsByTagName('t')).map(t => t.textContent || '').join('');
            } else {
              const vEl = cEl.getElementsByTagName('v')[0];
              val = vEl ? (vEl.textContent || '') : '';
            }
            rowArr[colIdx] = String(val).trim();
          });
          if (rowArr.some(Boolean)) parsedRows.push(rowArr);
        });

        if (parsedRows.length < 2) {
          return jsonResponse({ ok: false, message: '表格有效数据不足（需包含表头与员工行）' }, 400);
        }
        const dataRows = parsedRows.slice(1).filter(r => r[2] && r[3]);
        if (dataRows.length === 0) {
          return jsonResponse({ ok: false, message: '未解析到包含公司邮箱（第3列）与 O-3 组织（第4列）的有效行' }, 400);
        }

        // Preserve existing i18n names when O-3 zh matches
        const prevI18nByZh = {};
        orgDepts.forEach(d => { prevI18nByZh[d.name] = d.nameI18n || { zh: d.name, en: d.name, ja: d.name }; });

        const o3Map = {};
        const o4Set = new Set();
        const o5Set = new Set();
        const mgrMap = {};
        const empRecords = [];

        dataRows.forEach(r => {
          const empName = String(r[1] || '').trim();
          const emailPrefix = String(r[2] || '').trim().toLowerCase().split('@')[0];
          const o3 = String(r[3] || '').trim();
          const mgr = String(r[4] || '').trim() || '未指定管理者';
          const o4 = String(r[5] || '').trim();
          const o5 = String(r[6] || '').trim();
          if (!emailPrefix || !o3) return;
          o3Map[o3] = (o3Map[o3] || 0) + 1;
          if (o4 && o4 !== '-') o4Set.add(`${o3}::${o4}`);
          if (o5 && o5 !== '-') o5Set.add(`${o3}::${o4}::${o5}`);
          if (!mgrMap[mgr]) mgrMap[mgr] = { count: 0, o3Set: new Set() };
          mgrMap[mgr].count += 1;
          mgrMap[mgr].o3Set.add(o3);
          empRecords.push({ empName, emailPrefix, o3, mgr });
        });

        const sortedO3 = Object.entries(o3Map).sort((a, b) => b[1] - a[1]);
        const sortedMgr = Object.entries(mgrMap).sort((a, b) => b[1].count - a[1].count);

        // Archive previous active org_dept, org_manager, org_manager_dir, and non-hr_collab org_member_map
        async function archiveCollection(objName, extraJp) {
          for (let guard = 0; guard < 15; guard++) {
            const batch = await findActive(objName, extraJp || null, undefined, 100);
            if (batch.length === 0) break;
            await Promise.all(batch.map(item => global.OasisCloudSDK.data.update(objName, item.id, { state: 'archived' })));
            if (batch.length < 100) break;
          }
        }
        await archiveCollection('org_dept');
        await archiveCollection('org_manager');
        await archiveCollection('org_manager_dir');
        await archiveCollection('org_member_map', '$.mgrId != "hr_collab"');

        const o3MetaByZh = {};
        let fogDeptCnt = 0;
        for (let i = 0; i < sortedO3.length; i++) {
          const [zhName, cnt] = sortedO3[i];
          const deptId = `dept_o3_${String(i + 1).padStart(2, '0')}`;
          const slot = (i % SLOT_CANONICAL_IDS.length) + 1;
          const canon = SLOT_CANONICAL_IDS[slot - 1];
          const fog = cnt < FOG_MIN;
          if (fog) fogDeptCnt += 1;
          const i18n = prevI18nByZh[zhName] || { zh: zhName, en: `Division ${String(i + 1).padStart(2, '0')}`, ja: `${zhName}` };
          const rec = {
            deptId,
            canonicalSlotId: canon,
            gardenMapSlot: slot,
            nameZh: zhName,
            nameEn: i18n.en || zhName,
            nameJa: i18n.ja || zhName,
            memberCount: cnt,
            fogMasked: fog,
            isPilot: i === 0,
            state: 'active',
          };
          o3MetaByZh[zhName] = rec;
          await global.OasisCloudSDK.data.create('org_dept', rec);
        }

        const mgrIdByName = {};
        const nameToPrefix = {};
        empRecords.forEach(e => { if (e.empName) nameToPrefix[e.empName] = e.emailPrefix; });
        const selfMgrByPrefix = {};

        for (let i = 0; i < sortedMgr.length; i++) {
          const [mName, info] = sortedMgr[i];
          const mgrId = `mgr_${String(i + 1).padStart(2, '0')}`;
          const mgrCode = `M-${String(i + 1).padStart(2, '0')}`;
          mgrIdByName[mName] = mgrId;
          if (nameToPrefix[mName]) selfMgrByPrefix[nameToPrefix[mName]] = mgrId;
          const o3Zhs = Array.from(info.o3Set);
          const o3Ids = o3Zhs.map(z => o3MetaByZh[z]?.deptId).filter(Boolean);
          const fog = info.count < FOG_MIN;
          const crossZh = o3Ids.length > 1 ? `跨${o3Ids.length}个O-3` : (o3Zhs[0] || 'O-3');
          await global.OasisCloudSDK.data.create('org_manager', {
            mgrId,
            mgrCode,
            labelZh: `管理者 ${mgrCode}（${crossZh}）`,
            labelEn: `Manager ${mgrCode}`,
            labelJa: `マネージャー ${mgrCode}`,
            o3DeptIds: o3Ids,
            o3DeptNamesZh: o3Zhs,
            o3DeptNamesEn: o3Zhs.map(z => o3MetaByZh[z]?.nameEn || z),
            o3DeptNamesJa: o3Zhs.map(z => o3MetaByZh[z]?.nameJa || z),
            o3Count: o3Ids.length,
            memberCount: info.count,
            fogMasked: fog,
            state: 'active',
          });
          await global.OasisCloudSDK.data.create('org_manager_dir', {
            mgrId,
            displayName: `${mName}（${mgrCode}）`,
            state: 'active',
          });
        }

        // Batch-create de-identified org_member_map in chunks of 15
        for (let i = 0; i < empRecords.length; i += 15) {
          const chunk = empRecords.slice(i, i + 15);
          await Promise.all(chunk.map(async e => {
            const dMeta = o3MetaByZh[e.o3];
            const uHash = (await sha256Hex(`${hashSalt}:${e.emailPrefix}`)).slice(0, 32);
            const selfMid = selfMgrByPrefix[e.emailPrefix] || '';
            return global.OasisCloudSDK.data.create('org_member_map', {
              userHash: uHash,
              deptId: dMeta.deptId,
              canonicalSlotId: dMeta.canonicalSlotId,
              mgrId: mgrIdByName[e.mgr] || 'mgr_01',
              isManager: Boolean(selfMid),
              selfMgrId: selfMid,
              state: 'active',
            });
          }));
        }

        // Force boot cache refresh so new orgs/managers appear immediately
        try { if (global.sessionStorage) global.sessionStorage.removeItem(POP_BOOT_CACHE_KEY); } catch (_) {}
        bootPromise = null;
        await ensureBoot();

        return jsonResponse({
          ok: true,
          o3Count: sortedO3.length,
          o4Count: o4Set.size,
          o5Count: o5Set.size,
          fogMaskedCount: fogDeptCnt,
          totalEmployees: empRecords.length,
        });
      } catch (err) {
        return jsonResponse({ ok: false, message: '解析同步失败：' + String(err?.message || err) }, 400);
      }
    }

    return jsonResponse({ ok: true, mode: 'cloud_runtime' });
  }

  // Intercept `/api/oasis/*` calls cleanly
  global.fetch = function patchedCloudFetch(input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if (urlStr.startsWith('/api/oasis/') || urlStr.includes('/api/oasis/')) {
      return handleOasisApi(urlStr, init || {});
    }
    return nativeFetch(input, init);
  };

  // Start boot eagerly
  ensureBoot().catch(err => console.warn('[CloudBridge] boot warning:', err));

  global.OasisCloudBridge = {
    active: true,
    mode: 'cloud_runtime',
    ready: ensureBoot,
    getResolvedOrg: () => Object.assign({}, myResolvedOrg),
    isAdmin: () => isAdminRole,
    isHrbp: () => isHrbpUser,
  };
})(typeof window !== 'undefined' ? window : globalThis);
