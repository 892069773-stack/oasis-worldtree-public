/**
 * modules/pet_garden_ai.js — Autonomous Garden AI Pet State Machine, 240-Point Fair Balancer & Daily Starlight Guard Quota
 * Philosophy: "好玩不复杂" (Playful & Effortless — Clean, Zero-Build Modular Architecture)
 *
 * Strictly Garden-Only (`followsPlayer: false`):
 *   - Active ONLY in `workshop` (Home Base 8 Plots) & `neighbor` (14 Dept Showcases).
 *   - NEVER follows the player into `studio`, `sanctuary`, `gallery`, `palace`, or `lighthouse`.
 *   - Integrates seamlessly with `window.OasisModules.GardenLootTrophies` when loaded.
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'PetGardenAI';
  const MODULE_VERSION = '27.0.0';
  const GARDEN_ONLY_MAPS = Object.freeze(['workshop', 'neighbor']);
  const ARCH_PORTAL_POS = Object.freeze({ x: 0.920, y: 0.560 });
  const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const GUARD_QUOTA_STORAGE_KEY = 'oasis_pet_guard_quota_v26';
  const VITALITY_DURATION_MS = 24 * 3600 * 1000;

  const PET_BALANCE_RULES = Object.freeze({
    TOTAL_BUDGET: 240,
    MIN_STAT: 72,
    MAX_STAT: 88,
    MIN_RAID_BONUS_PCT: 22,
    MAX_RAID_BONUS_PCT: 28,
    GOOSE_DODGE_SPEED_THRESHOLD: 81,
    BONUS_DEW_LOOT_THRESHOLD: 81,
  });

  const PET_GUARD_TIERS = Object.freeze([
    Object.freeze({ level: 1, minUploads: 0, title: 'Lv.1 萌宠', dailyGuardCap: 5, nextUploadsAt: 2, nextCap: 10 }),
    Object.freeze({ level: 2, minUploads: 2, title: 'Lv.2 灵宠', dailyGuardCap: 10, nextUploadsAt: 4, nextCap: 15 }),
    Object.freeze({ level: 3, minUploads: 4, title: 'Lv.3 仙宠', dailyGuardCap: 15, nextUploadsAt: 6, nextCap: 20 }),
    Object.freeze({ level: 4, minUploads: 6, title: 'Lv.4 宗师神宠', dailyGuardCap: 20, nextUploadsAt: null, nextCap: 20 }),
  ]);

  const DEFAULT_WORKSHOP_PADS = Object.freeze([
    { idx: 0,  code: 'P-01', x: 0.20, y: 0.36 }, { idx: 1,  code: 'P-02', x: 0.34, y: 0.36 },
    { idx: 2,  code: 'P-03', x: 0.20, y: 0.50 }, { idx: 3,  code: 'P-04', x: 0.34, y: 0.50 },
    { idx: 4,  code: 'P-05', x: 0.20, y: 0.64 }, { idx: 5,  code: 'P-06', x: 0.34, y: 0.64 },
    { idx: 6,  code: 'P-07', x: 0.20, y: 0.78 }, { idx: 7,  code: 'P-08', x: 0.34, y: 0.78 },
    { idx: 8,  code: 'P-09', x: 0.66, y: 0.36 }, { idx: 9,  code: 'P-10', x: 0.80, y: 0.36 },
    { idx: 10, code: 'P-11', x: 0.66, y: 0.50 }, { idx: 11, code: 'P-12', x: 0.80, y: 0.50 },
    { idx: 12, code: 'P-13', x: 0.66, y: 0.64 }, { idx: 13, code: 'P-14', x: 0.80, y: 0.64 },
    { idx: 14, code: 'P-15', x: 0.66, y: 0.78 }, { idx: 15, code: 'P-16', x: 0.80, y: 0.78 },
  ]);

  const STD_SPOTS = DEFAULT_WORKSHOP_PADS;
  const DEFAULT_NEIGHBOR_DEPTS = Object.freeze([
    { id: 'dept_agent',      flag: '🌴', deptName: '新加坡智能体组',    gardenName: '晴空椰林菜园',   spots: STD_SPOTS },
    { id: 'dept_search',     flag: '🌾', deptName: '搜索架构组',        gardenName: '金穗水车菜园',   spots: STD_SPOTS },
    { id: 'dept_multimodal', flag: '🔮', deptName: '多模态大模型组',    gardenName: '星露花谷菜园',   spots: STD_SPOTS },
    { id: 'dept_growth',     flag: '🍑', deptName: '商业化增长组',      gardenName: '蜜桃暖风菜园',   spots: STD_SPOTS },
    { id: 'dept_infra',      flag: '🌲', deptName: '跨国云原生基建组',  gardenName: '苍翠松溪菜园',   spots: STD_SPOTS },
    { id: 'dept_data',       flag: '💧', deptName: '数据平台基座组',    gardenName: '晶泉石阶菜园',   spots: STD_SPOTS },
    { id: 'dept_risk',       flag: '🎋', deptName: '安全风控护航组',    gardenName: '翠竹青石菜园',   spots: STD_SPOTS },
    { id: 'dept_sg_local',   flag: '🌺', deptName: '狮城本地化合规组',  gardenName: '娘惹胡姬菜园',   spots: STD_SPOTS },
    { id: 'dept_eval',       flag: '⭐', deptName: 'Agent评测与标准组', gardenName: '白石星盘菜园',   spots: STD_SPOTS },
    { id: 'dept_cs',         flag: '🧱', deptName: '智能客服体验组',    gardenName: '红砖钟楼菜园',   spots: STD_SPOTS },
    { id: 'dept_ops',        flag: '🌸', deptName: '用户运营增长组',    gardenName: '樱花茶垄菜园',   spots: STD_SPOTS },
  ]);

  // --- 0. SGT Date & Pet Guard Quota / 24h Vitality Helpers ---
  function getSgtYmd(nowMs = Date.now()) {
    const sgt = new Date(nowMs + 8 * 3600 * 1000);
    return sgt.toISOString().slice(0, 10);
  }

  function readSafeStorage(ds, key) {
    if (ds && typeof ds.safeStorageGet === 'function') {
      try { return ds.safeStorageGet(key); } catch (_) {}
    }
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function writeSafeStorage(ds, key, val) {
    if (ds && typeof ds.safeStorageSet === 'function') {
      try { ds.safeStorageSet(key, val); return true; } catch (_) {}
    }
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(key, val);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function computePetTierFromUploads(rawCount, minLevelOpt = 1) {
    const cnt = Math.max(0, Math.floor(Number(rawCount) || 0));
    const floorLv = Math.max(1, Math.min(4, Math.floor(Number(minLevelOpt) || 1)));
    let picked = PET_GUARD_TIERS[0];
    for (let i = 0; i < PET_GUARD_TIERS.length; i++) {
      if (cnt >= PET_GUARD_TIERS[i].minUploads || PET_GUARD_TIERS[i].level <= floorLv) {
        picked = PET_GUARD_TIERS[i];
      }
    }
    const effectiveCnt = Math.max(cnt, picked.minUploads);
    const nextLevelUploadsNeeded = picked.nextUploadsAt === null
      ? 0
      : Math.max(0, picked.nextUploadsAt - effectiveCnt);
    return {
      level: picked.level,
      levelTitle: picked.title,
      dailyGuardCap: picked.dailyGuardCap,
      nextLevelUploadsNeeded,
      nextCap: picked.nextCap,
    };
  }

  let memoryGuardQuota = {
    dateYmd: '',
    dailyGuardedStarlight: 0,
    uploadedWorksCount: 0,
    vitalityExpiresAt: 0,
    savedPetLevel: 1,
    affection: 60,
    followsPlayer: false,
    patrolLogs: [],
    hydrated: false,
  };

  function hydrateGuardQuotaOnce(ds) {
    if (memoryGuardQuota.hydrated) return;
    memoryGuardQuota.hydrated = true;
    const raw = readSafeStorage(ds, GUARD_QUOTA_STORAGE_KEY);
    if (!raw || typeof raw !== 'string') return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        memoryGuardQuota.dateYmd = String(parsed.dateYmd || '');
        memoryGuardQuota.dailyGuardedStarlight = Math.max(0, Math.floor(Number(parsed.dailyGuardedStarlight) || 0));
        memoryGuardQuota.uploadedWorksCount = Math.max(0, Math.floor(Number(parsed.uploadedWorksCount) || 0));
        memoryGuardQuota.vitalityExpiresAt = Math.max(0, Math.floor(Number(parsed.vitalityExpiresAt) || 0));
        memoryGuardQuota.savedPetLevel = Math.max(1, Math.min(4, Math.floor(Number(parsed.savedPetLevel) || 1)));
        memoryGuardQuota.affection = Math.max(0, Math.min(999, Math.floor(Number(parsed.affection ?? 60) || 60)));
        memoryGuardQuota.followsPlayer = Boolean(parsed.followsPlayer);
        if (Array.isArray(parsed.patrolLogs)) {
          memoryGuardQuota.patrolLogs = parsed.patrolLogs.slice(0, 8).map(s => String(s || '').slice(0, 110));
        }
      }
    } catch (_) {}
  }

  function appendPetPatrolLog(lineText, dsOpt) {
    const clean = String(lineText || '').trim();
    if (!clean) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const stamped = `[${hh}:${mm}] ${clean}`;
    if (memoryGuardQuota.patrolLogs[0] === stamped) return;
    memoryGuardQuota.patrolLogs.unshift(stamped);
    if (memoryGuardQuota.patrolLogs.length > 8) {
      memoryGuardQuota.patrolLogs.length = 8;
    }
    if (dsOpt) {
      const st = typeof dsOpt.getState === 'function' ? dsOpt.getState() : dsOpt.state;
      persistGuardQuota(dsOpt, st, st && st.customAiPet);
    }
  }

  function persistGuardQuota(ds, st, petObj) {
    const snap = {
      dateYmd: memoryGuardQuota.dateYmd,
      dailyGuardedStarlight: memoryGuardQuota.dailyGuardedStarlight,
      uploadedWorksCount: memoryGuardQuota.uploadedWorksCount,
      vitalityExpiresAt: memoryGuardQuota.vitalityExpiresAt,
      savedPetLevel: memoryGuardQuota.savedPetLevel,
      affection: memoryGuardQuota.affection,
      followsPlayer: Boolean(memoryGuardQuota.followsPlayer),
      patrolLogs: memoryGuardQuota.patrolLogs.slice(0, 8),
    };
    writeSafeStorage(ds, GUARD_QUOTA_STORAGE_KEY, JSON.stringify(snap));
    if (st && typeof st === 'object') {
      st.petGuardQuota = { ...snap };
      st.uploadedWorksCount = Math.max(Number(st.uploadedWorksCount) || 0, snap.uploadedWorksCount);
    }
    if (petObj && typeof petObj === 'object') {
      petObj.vitalityExpiresAt = snap.vitalityExpiresAt;
      petObj.dailyGuardedStarlight = snap.dailyGuardedStarlight;
      petObj.affection = snap.affection;
      petObj.followsPlayer = snap.followsPlayer;
    }
  }

  function computeUploadedWorksCount(st) {
    let fromWorkflows = 0;
    let fromPads = 0;
    let fromGallery = 0;
    if (st && typeof st === 'object') {
      if (Array.isArray(st.sharedAiWorkflows)) {
        fromWorkflows = st.sharedAiWorkflows.filter(w => w && (w.mine || w.isMine)).length;
      }
      if (Array.isArray(st.pads)) {
        fromPads = st.pads.filter(p => p && !p.isSharedFromPeer && (p.buildingId === 'skill_plot' || p.plantedSkill)).length;
      }
      if (Array.isArray(st.galleryExhibits)) {
        fromGallery = st.galleryExhibits.filter(g => g && (g.mine || g.isMine)).length;
      }
    }
    return Math.max(
      memoryGuardQuota.uploadedWorksCount || 0,
      Number(st?.uploadedWorksCount) || 0,
      Number(st?.petGuardQuota?.uploadedWorksCount) || 0,
      fromWorkflows,
      fromPads,
      fromGallery
    );
  }

  function syncAndBuildGuardQuotaSummary(opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    const st = opts.st || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = opts.petObj || (st && st.customAiPet) || null;
    const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();

    hydrateGuardQuotaOnce(ds);
    const todayYmd = getSgtYmd(nowMs);

    if (st && st.petGuardQuota && typeof st.petGuardQuota === 'object') {
      if (st.petGuardQuota.dateYmd === todayYmd) {
        memoryGuardQuota.dailyGuardedStarlight = Math.max(
          memoryGuardQuota.dateYmd === todayYmd ? memoryGuardQuota.dailyGuardedStarlight : 0,
          Math.max(0, Math.floor(Number(st.petGuardQuota.dailyGuardedStarlight) || 0))
        );
      }
      if (Number(st.petGuardQuota.vitalityExpiresAt) > memoryGuardQuota.vitalityExpiresAt) {
        memoryGuardQuota.vitalityExpiresAt = Math.floor(Number(st.petGuardQuota.vitalityExpiresAt));
      }
    }

    if (petObj && Number(petObj.vitalityExpiresAt) > memoryGuardQuota.vitalityExpiresAt) {
      memoryGuardQuota.vitalityExpiresAt = Math.floor(Number(petObj.vitalityExpiresAt));
    }

    let dirty = false;
    if (memoryGuardQuota.dateYmd !== todayYmd) {
      memoryGuardQuota.dateYmd = todayYmd;
      memoryGuardQuota.dailyGuardedStarlight = 0;
      dirty = true;
    }

    const uploadedCount = computeUploadedWorksCount(st);
    if (uploadedCount !== memoryGuardQuota.uploadedWorksCount) {
      memoryGuardQuota.uploadedWorksCount = uploadedCount;
      dirty = true;
    }

    if (petObj && memoryGuardQuota.vitalityExpiresAt <= 0) {
      memoryGuardQuota.vitalityExpiresAt = nowMs + VITALITY_DURATION_MS;
      dirty = true;
    }

    const inheritedLv = Math.max(
      memoryGuardQuota.savedPetLevel || 1,
      Number(petObj && petObj.level) || 1,
      Number(st && st.petGuardQuota && st.petGuardQuota.savedPetLevel) || 1
    );
    if (inheritedLv > memoryGuardQuota.savedPetLevel) {
      memoryGuardQuota.savedPetLevel = Math.min(4, Math.floor(inheritedLv));
      dirty = true;
    }

    const tier = computePetTierFromUploads(uploadedCount, memoryGuardQuota.savedPetLevel);
    if (tier.level > memoryGuardQuota.savedPetLevel) {
      memoryGuardQuota.savedPetLevel = tier.level;
      dirty = true;
    }
    const dailyGuardedToday = Math.min(tier.dailyGuardCap, Math.max(0, memoryGuardQuota.dailyGuardedStarlight));
    const remMs = memoryGuardQuota.vitalityExpiresAt > 0
      ? Math.max(0, memoryGuardQuota.vitalityExpiresAt - nowMs)
      : VITALITY_DURATION_MS;
    const vitalityHoursLeft = Number((remMs / (3600 * 1000)).toFixed(1));
    const vitalityActive = remMs > 0;
    const isCapReached = dailyGuardedToday >= tier.dailyGuardCap;

    if (petObj && typeof petObj === 'object') {
      petObj.level = tier.level;
      petObj.levelTitle = tier.levelTitle;
      petObj.dailyGuardCap = tier.dailyGuardCap;
      petObj.dailyGuardedStarlight = dailyGuardedToday;
      petObj.vitalityExpiresAt = memoryGuardQuota.vitalityExpiresAt;
      petObj.affection = memoryGuardQuota.affection;
      petObj.followsPlayer = Boolean(memoryGuardQuota.followsPlayer);
    }

    if (dirty) {
      persistGuardQuota(ds, st, petObj);
    }

    const statusText = !vitalityActive
      ? '🍙 24h守护灵力已歇息 · 点「投喂互动」或传新作品自动续满'
      : memoryGuardQuota.followsPlayer
        ? `👣 ${tier.levelTitle}正在身边贴身跟随 · 今日已守护 ${dailyGuardedToday}/${tier.dailyGuardCap}✨`
        : isCapReached
          ? `🛡️ 今日守护额度已满 (${tier.dailyGuardCap}/${tier.dailyGuardCap}✨) · 传新作品升阶提上限`
          : `🛡️ ${tier.levelTitle}巡园护宝中 · 今日已守护 ${dailyGuardedToday}/${tier.dailyGuardCap}✨ · 守护灵力剩余 ${vitalityHoursLeft}h`;

    return {
      level: tier.level,
      levelTitle: tier.levelTitle,
      uploadedCount,
      nextLevelUploadsNeeded: tier.nextLevelUploadsNeeded,
      nextCap: tier.nextCap,
      dailyGuardCap: tier.dailyGuardCap,
      dailyGuardedToday,
      dailyGuardedStarlight: dailyGuardedToday,
      isCapReached,
      vitalityExpiresAt: memoryGuardQuota.vitalityExpiresAt,
      vitalityHoursLeft,
      vitalityActive,
      affection: memoryGuardQuota.affection,
      followsPlayer: Boolean(memoryGuardQuota.followsPlayer),
      patrolLogs: memoryGuardQuota.patrolLogs.slice(0, 8),
      statusText,
    };
  }

  function feedPetVitalitySnack(opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    const st = opts.st || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = opts.petObj || (st && st.customAiPet) || null;
    const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
    hydrateGuardQuotaOnce(ds);
    memoryGuardQuota.dateYmd = getSgtYmd(nowMs);
    memoryGuardQuota.vitalityExpiresAt = nowMs + VITALITY_DURATION_MS;
    const gain = Math.max(5, Math.floor(Number(opts.affectionGain ?? 15) || 15));
    memoryGuardQuota.affection = Math.min(999, (memoryGuardQuota.affection || 60) + gain);
    const pName = (petObj && petObj.name) || '灵宠';
    appendPetPatrolLog(`🍖 给【${pName}】投喂了香喷喷灵粮，好感度 +${gain}（当前 ❤️${memoryGuardQuota.affection}），24h守护活力续满！`);
    persistGuardQuota(ds, st, petObj);
    return syncAndBuildGuardQuotaSummary({ ds, st, petObj, nowMs });
  }

  function setFollowPlayerMode(flag, opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    const st = opts.st || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = opts.petObj || (st && st.customAiPet) || null;
    hydrateGuardQuotaOnce(ds);
    memoryGuardQuota.followsPlayer = Boolean(flag);
    const pName = (petObj && petObj.name) || '灵宠';
    appendPetPatrolLog(
      memoryGuardQuota.followsPlayer
        ? `📣 已将【${pName}】召回身边贴身跟随，陪你逛大厅与各部门！`
        : `🛡️ 已派【${pName}】回到本组菜园巡逻看田，自动守护星光果实！`
    );
    persistGuardQuota(ds, st, petObj);
    if (ds && typeof ds.save === 'function') {
      try { ds.save(); } catch (_) {}
    }
    return Boolean(memoryGuardQuota.followsPlayer);
  }

  function toggleFollowPlayerMode(opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    hydrateGuardQuotaOnce(ds);
    return setFollowPlayerMode(!memoryGuardQuota.followsPlayer, opts);
  }

  function isFollowingPlayerMode() {
    const ds = global.DioramaState || null;
    hydrateGuardQuotaOnce(ds);
    return Boolean(memoryGuardQuota.followsPlayer);
  }

  function notifyWorkUploadedForPet(opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    const st = opts.st || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = opts.petObj || (st && st.customAiPet) || null;
    const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
    hydrateGuardQuotaOnce(ds);
    if (memoryGuardQuota.dateYmd !== getSgtYmd(nowMs)) {
      memoryGuardQuota.dateYmd = getSgtYmd(nowMs);
      memoryGuardQuota.dailyGuardedStarlight = 0;
    }
    const baseCount = computeUploadedWorksCount(st);
    if (Number.isFinite(Number(opts.count))) {
      memoryGuardQuota.uploadedWorksCount = Math.max(0, Math.floor(Number(opts.count)));
      if (st && typeof st === 'object') {
        st.uploadedWorksCount = memoryGuardQuota.uploadedWorksCount;
      }
    } else if (opts.increment !== false) {
      memoryGuardQuota.uploadedWorksCount = Math.max(baseCount, (memoryGuardQuota.uploadedWorksCount || 0) + 1);
    } else {
      memoryGuardQuota.uploadedWorksCount = baseCount;
    }
    // Uploading a work or adopting/forging a pet refreshes full 24h active guard vitality!
    memoryGuardQuota.vitalityExpiresAt = nowMs + VITALITY_DURATION_MS;
    persistGuardQuota(ds, st, petObj);
    return syncAndBuildGuardQuotaSummary({ ds, st, petObj, nowMs });
  }

  function recordDailyGuardedStarlight(amount = 1, opts = {}) {
    const ds = opts.ds || global.DioramaState || null;
    const st = opts.st || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = opts.petObj || (st && st.customAiPet) || null;
    const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
    const cur = syncAndBuildGuardQuotaSummary({ ds, st, petObj, nowMs });
    if (!cur.vitalityActive || cur.isCapReached) {
      return { added: 0, summary: cur };
    }
    const want = Math.max(1, Math.floor(Number(amount) || 1));
    const room = Math.max(0, cur.dailyGuardCap - cur.dailyGuardedToday);
    const added = Math.min(want, room);
    if (added > 0) {
      memoryGuardQuota.dailyGuardedStarlight = cur.dailyGuardedToday + added;
      persistGuardQuota(ds, st, petObj);
      if (ds && typeof ds.addPoints === 'function') {
        try { ds.addPoints(added, 'pet_daily_guard_starlight'); } catch (_) {}
      } else if (st && typeof st.points === 'number') {
        st.points += added;
      }
    }
    return {
      added,
      summary: syncAndBuildGuardQuotaSummary({ ds, st, petObj, nowMs }),
    };
  }

  // --- 1. Conversational Pet Name Cleaner, 240-Point Fair Stat Balancer & Sanitizer ---
  const PET_LEAD_CONV_RE = /^(?:(?:请问|麻烦|帮我|给我|我想|我要|想要|能不能|可以|求|请|来|整|搞|弄|造|召唤|领养|孵化|锻造|生成|捏|画|定制|做|养|换)+(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾|个|只|条|头|位|匹|架|台)?|(?:一个|一只|一条|一头|一位|一匹|一架|一台|一尾)|(?:超帅的|超酷的|可爱的|软萌的|威风的|霸气的|会喷火的|会飞的|发光的|无敌的|厉害的|超级|迷你|小小|专属|帅气的|呆萌的|奶凶的))\s*/u;
  const PET_LEAD_QUANT_RE = /^(?:个|只|条|头|位|匹|尾)(?=.{2,})\s*/u;
  const PET_LEAD_QUOTE_RE = /^[「『"'“‘【（(\s]+/u;
  const PET_TRAIL_PUNCT_RE = /[！!。，,？?～~…·、；;：:"'“”‘’「」『』（）()【】\[\]\s吧呀啊啦呢噢哦喔嘛呗哟]+$/u;
  const PET_RAW_CONV_PREFIX_RE = /^(?:请问|麻烦|帮我|给我|我想|我要|想要|来个|来只|来条|来头|来一|整个|整只|搞个|搞只|弄个|造个|造只|召唤|领养|生成|打造|孵化|锻造|名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|一只|一个)/u;

  function sanitizeCoCreationLine(rawLine) {
    return String(rawLine || '')
      .replace(/\u5077\u83dc\u9e45|\u5077\u83dc\u5c0f\u9e45|\u5077\u83dc\u5ba2/g, '贪玩白鹅')
      .replace(/\u5077\u83dc|\u5077\u679c\u5b50|\u5077\u6750\u6599|\u987a\u679c\u5b50|\u987a\u83dc|\u987a\u8d70/g, '串门采风')
      .replace(/\u9632\u5077/g, '护宝');
  }

  function extractCleanPetNameFromPrompt(rawPrompt, fallbackName = '贪吃奶龙') {
    const fb = String(fallbackName || '贪吃奶龙').trim().slice(0, 18) || '贪吃奶龙';
    let s = String(rawPrompt ?? '').trim();
    if (!s || s.startsWith('{') || s.startsWith('📦')) return fb;
    const quotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为|叫)\s*[「『"'“【]\s*([^」』"'”】\r\n]{1,14}?)\s*[」』"'”】]/u);
    if (quotedNamed && quotedNamed[1] && quotedNamed[1].trim()) {
      return quotedNamed[1].trim().slice(0, 16);
    }
    const unquotedNamed = s.match(/(?:名叫|叫作|叫做|名字叫|名字是|起名叫|取名叫|名为|命名为|叫)\s*([^，,。！!？?\s「」『』"'“”【】]{1,12}?)(?=的(?:[^\s，,。！!？?]{1,8}(?:[，,。！!？?\s]|$)|$)|[，,。！!？?\s「」『』"'“”【】]|$)/u);
    if (unquotedNamed && unquotedNamed[1] && unquotedNamed[1].trim()) {
      return unquotedNamed[1].trim().slice(0, 16);
    }
    const firstClause = s.split(/[，,。·:：;；!！?？\r\n]/)[0].trim();
    if (firstClause) s = firstClause;

    for (let i = 0; i < 6; i++) {
      const prev = s;
      s = s.replace(PET_LEAD_CONV_RE, '').trim();
      s = s.replace(PET_LEAD_QUANT_RE, '').trim();
      s = s.replace(PET_LEAD_QUOTE_RE, '').trim();
      s = s.replace(PET_TRAIL_PUNCT_RE, '').trim();
      if (s.length > 2 && /哈$/u.test(s)) {
        s = s.replace(/哈+$/u, '').trim();
      }
      if (s === prev) break;
    }

    if (!s || s.length > 14) return fb;
    return s.slice(0, 16);
  }

  function balancePetStatsFairly(rawInput = {}) {
    const src = (rawInput && typeof rawInput === 'object') ? rawInput : {};
    const sub = (src.stats && typeof src.stats === 'object' && !Array.isArray(src.stats)) ? src.stats : {};
    const num = (v, fb) => (Number.isFinite(Number(v)) ? Number(v) : fb);
    const rS = num(src.speedStat ?? src.speed ?? sub.speed ?? sub.agility, 80);
    const rG = num(src.guardStat ?? src.guard ?? sub.guard ?? sub.defense, 80);
    const rL = num(src.lootStat ?? src.loot ?? sub.loot ?? src.attack ?? sub.attack ?? sub.steal, 80);
    const rawBonus = num(src.raidBonusPct ?? src.raidBonus, 25);

    const balanceAdjusted = Boolean(
      Math.max(rS, rG, rL) > PET_BALANCE_RULES.MAX_STAT ||
      Math.min(rS, rG, rL) < PET_BALANCE_RULES.MIN_STAT ||
      Math.abs((rS + rG + rL) - PET_BALANCE_RULES.TOTAL_BUDGET) > 6 ||
      rawBonus > PET_BALANCE_RULES.MAX_RAID_BONUS_PCT
    );
    const weights = [Math.max(1, rS), Math.max(1, rG), Math.max(1, rL)];
    const vals = [80, 80, 80];
    const locked = [false, false, false];
    let remBudget = PET_BALANCE_RULES.TOTAL_BUDGET;

    for (let step = 0; step < 3; step++) {
      let wSum = 0, unlocked = 0;
      for (let i = 0; i < 3; i++) if (!locked[i]) { wSum += weights[i]; unlocked++; }
      if (!unlocked) break;
      const tentative = [0, 0, 0];
      let worstIdx = -1, worstMag = 0, worstClamp = 80;
      for (let i = 0; i < 3; i++) {
        if (locked[i]) continue;
        const v = wSum > 0 ? (weights[i] / wSum) * remBudget : (remBudget / unlocked);
        tentative[i] = v;
        if (v < PET_BALANCE_RULES.MIN_STAT && (PET_BALANCE_RULES.MIN_STAT - v) > worstMag) {
          worstMag = PET_BALANCE_RULES.MIN_STAT - v; worstIdx = i; worstClamp = PET_BALANCE_RULES.MIN_STAT;
        } else if (v > PET_BALANCE_RULES.MAX_STAT && (v - PET_BALANCE_RULES.MAX_STAT) > worstMag) {
          worstMag = v - PET_BALANCE_RULES.MAX_STAT; worstIdx = i; worstClamp = PET_BALANCE_RULES.MAX_STAT;
        }
      }
      if (worstIdx === -1) {
        for (let i = 0; i < 3; i++) if (!locked[i]) vals[i] = tentative[i];
        break;
      }
      locked[worstIdx] = true; vals[worstIdx] = worstClamp; remBudget -= worstClamp;
    }

    const ints = vals.map(v => Math.max(PET_BALANCE_RULES.MIN_STAT, Math.min(PET_BALANCE_RULES.MAX_STAT, Math.floor(v))));
    let diff = PET_BALANCE_RULES.TOTAL_BUDGET - (ints[0] + ints[1] + ints[2]);
    const order = [0, 1, 2].sort((a, b) => (vals[b] - ints[b]) - (vals[a] - ints[a]));
    for (let k = 0; k < 6 && diff !== 0; k++) {
      const idx = order[k % 3];
      if (diff > 0 && ints[idx] < PET_BALANCE_RULES.MAX_STAT) { ints[idx]++; diff--; }
      else if (diff < 0 && ints[idx] > PET_BALANCE_RULES.MIN_STAT) { ints[idx]--; diff++; }
    }

    const [speedStat, guardStat, lootStat] = ints;
    const raidBonusPct = PET_BALANCE_RULES.MIN_RAID_BONUS_PCT + Math.round(
      ((lootStat - PET_BALANCE_RULES.MIN_STAT) / 16) * (PET_BALANCE_RULES.MAX_RAID_BONUS_PCT - PET_BALANCE_RULES.MIN_RAID_BONUS_PCT)
    );
    const gooseDodgePct = 55 + Math.round(((speedStat - PET_BALANCE_RULES.MIN_STAT) / 16) * 30);
    const gardenShieldPct = 35 + Math.round(((guardStat - PET_BALANCE_RULES.MIN_STAT) / 16) * 15);
    return {
      speedStat, guardStat, lootStat, totalBudget: PET_BALANCE_RULES.TOTAL_BUDGET,
      raidBonusPct, gooseDodgePct, gardenShieldPct, balanceAdjusted,
      rawStatNote: `${Math.round(rS)}/${Math.round(rG)}/${Math.round(rL)}`,
    };
  }

  function sanitizePetObject(rawPet) {
    if (!rawPet || typeof rawPet !== 'object' || Array.isArray(rawPet)) return null;
    const rawName = typeof rawPet.name === 'string' ? rawPet.name.trim() : '';
    if (!rawName && !rawPet.species && !rawPet.promptPreview) return null;
    const cleanedName = (!rawName || PET_RAW_CONV_PREFIX_RE.test(rawName))
      ? extractCleanPetNameFromPrompt(rawName || rawPet.promptPreview || '', '贪吃奶龙')
      : rawName;
    const bal = balancePetStatsFairly(rawPet);
    const skillObj = (rawPet.skill && typeof rawPet.skill === 'object' && !Array.isArray(rawPet.skill)) ? rawPet.skill : null;
    const dlgObj = (rawPet.dialogues && typeof rawPet.dialogues === 'object' && !Array.isArray(rawPet.dialogues)) ? rawPet.dialogues : null;
    const rawIdle = Array.isArray(rawPet.idleLines) ? rawPet.idleLines : (dlgObj && Array.isArray(dlgObj.idle) ? dlgObj.idle : []);
    const battleCry = sanitizeCoCreationLine(rawPet.battleCry || (dlgObj && dlgObj.battleCry) || '咕噜噜～本部门星光田由我 24h 活力巡园守护！').trim().slice(0, 80);

    let palette = null;
    if (rawPet.palette && typeof rawPet.palette === 'object' && !Array.isArray(rawPet.palette)) {
      const cleanPal = {};
      Object.keys(rawPet.palette).slice(0, 20).forEach(k => {
        const val = String(rawPet.palette[k] || '').trim();
        if (k && k.length <= 2 && !DANGEROUS_KEYS.has(k) && /^(#[0-9a-f]{3,8}|rgba?\([^)]+\)|transparent)$/i.test(val)) cleanPal[k] = val;
      });
      if (Object.keys(cleanPal).length > 0) palette = cleanPal;
    }
    const pixelFrames = Array.isArray(rawPet.pixelFrames)
      ? rawPet.pixelFrames.slice(0, 4).map(f => (Array.isArray(f) ? f : String(f || '').split(/\r?\n/))
        .filter(r => typeof r === 'string' && r.trim()).slice(0, 24).map(r => r.replace(/\s+$/g, '').slice(0, 24))).filter(r => r.length >= 6)
      : [];

    const nowMs = Date.now();
    const vitalityExpiresAt = Number(rawPet.vitalityExpiresAt) > 0
      ? Math.floor(Number(rawPet.vitalityExpiresAt))
      : (nowMs + VITALITY_DURATION_MS);

    return {
      id: String(rawPet.id || ('pet_' + nowMs.toString(36))).slice(0, 48),
      name: (cleanedName || '噜噜大王').slice(0, 24),
      species: String(rawPet.species || 'king_chubby').trim().slice(0, 24),
      emoji: String(rawPet.emoji || '👑').trim().slice(0, 12),
      spriteKey: String(rawPet.spriteKey || 'char_redpanda').trim().slice(0, 32),
      auraHex: /^#[0-9a-f]{3,8}$/i.test(String(rawPet.auraHex || '').trim()) ? String(rawPet.auraHex).trim() : '#facc15',
      compositional: Boolean(rawPet.compositional),
      bodyArchetype: String(rawPet.bodyArchetype || '').slice(0, 24),
      overlays: Array.isArray(rawPet.overlays) ? rawPet.overlays.slice(0, 4).map(s => String(s)) : [],
      level: Math.max(1, Math.min(4, Math.floor(Number(rawPet.level) || 1))),
      affection: Math.max(0, Math.min(999, Math.floor(Number(rawPet.affection ?? 60) || 60))),
      followsPlayer: Boolean(rawPet.followsPlayer),
      ...bal,
      skillName: sanitizeCoCreationLine(rawPet.skillName || skillObj?.name || '👑 王冠震田护宝盾').trim().slice(0, 32),
      skillDesc: sanitizeCoCreationLine(rawPet.skillDesc || skillObj?.desc || `天平240点均衡守护（守护星光田+${bal.gardenShieldPct}% · 灵巧闪鹅${bal.gooseDodgePct}% · 串门采风+${bal.raidBonusPct}%）！`).trim().slice(0, 160),
      battleCry,
      promptPreview: String(rawPet.promptPreview || rawName || '噜噜大王').trim().slice(0, 120),
      followAllMaps: Boolean(rawPet.followsPlayer),
      dutyMode: rawPet.dutyMode === 'guard_only' ? 'guard_only' : 'guard_and_steal',
      movementStyle: String(rawPet.movementStyle || 'orbit_float').trim().slice(0, 24),
      vfxStyle: String(rawPet.vfxStyle || 'starlight').trim().slice(0, 24),
      idleLines: rawIdle.filter(s => typeof s === 'string' && s.trim()).slice(0, 5).map(s => sanitizeCoCreationLine(s).trim().slice(0, 48)),
      stealLine: sanitizeCoCreationLine(rawPet.stealLine || dlgObj?.steal || skillObj?.raidAction || battleCry).trim().slice(0, 72),
      vitalityExpiresAt,
      palette,
      pixelFrames,
      spriteDataUrls: Array.isArray(rawPet.spriteDataUrls) ? rawPet.spriteDataUrls.slice(0, 4) : [],
    };
  }

  // --- 2. Trophy Module Bridge (`window.OasisModules.GardenLootTrophies`) ---
  function invokeDrawPetTrophies(trophiesMod, ctx, px, py, mapW, mapH, petObj, t, actor) {
    if (!trophiesMod || typeof trophiesMod.drawPetTrophiesOnCanvas !== 'function') return null;
    try {
      return trophiesMod.drawPetTrophiesOnCanvas(ctx, px, py, petObj, actor.facing || 1, t);
    } catch (_) {
      return null;
    }
  }

  // --- 3. Autonomous Garden Pet Controller Factory (`createController`) ---
  function createController(deps = {}) {
    let simClockMs = Date.now();
    let lastKnownPet = null;
    let lastSyncedMode = '';
    let lastSyncedPadIdx = -1;
    let lastCoopSyncAtMs = 0;
    const actor = {
      x: 0.435, y: 0.545, facing: 1, followsPlayer: false, lastMapId: '',
      mode: 'patrol_home', targetPadIdx: 0, pauseTimer: 0.35,
      guardInterceptCooldown: 14.0, autoStealCooldown: 19.0,
      expedition: null, raidAnim: null, neighborSpotIdx: 0, neighborPauseTimer: 0.6,
      lastGuardReport: '', lastLootSummary: '', postRaidProudUntilMs: 0,
      bubbleIdx: 0, bubbleTimer: 4.8,
    };

    function notifyLiveCoopIfChanged(forceImmediate = false) {
      const modeChanged = actor.mode !== lastSyncedMode;
      const padChanged = actor.targetPadIdx !== lastSyncedPadIdx;
      if (!forceImmediate && !modeChanged && !padChanged) return;
      const nowWall = Date.now();
      const minGapMs = forceImmediate ? 200 : (modeChanged ? 900 : 2200);
      if (!forceImmediate && nowWall - lastCoopSyncAtMs < minGapMs) return;
      lastSyncedMode = actor.mode;
      lastSyncedPadIdx = actor.targetPadIdx;
      lastCoopSyncAtMs = nowWall;
      try {
        global.OasisModules?.LiveCoop?.syncNow?.();
      } catch (_) {}
    }

    const getTrophies = () => deps.trophiesModule || global.OasisModules?.GardenLootTrophies || null;
    const resolveDS = (c) => c?.ds || (deps.getDS ? deps.getDS() : global.DioramaState) || null;
    const resolveState = (ds, c) => c?.state || (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const resolveEcon = () => deps.economy || global.DioramaEconomy || null;
    const resolvePads = (ds, c) => {
      const cand = c?.workshopPads || (Array.isArray(ds?.WORKSHOP_PADS) && ds.WORKSHOP_PADS.length >= 16 ? ds.WORKSHOP_PADS : null) || deps.workshopPads;
      return (Array.isArray(cand) && cand.length >= 16) ? cand : DEFAULT_WORKSHOP_PADS;
    };
    const resolveDepts = () => {
      const engDepts = global.DioramaEngine?.NEIGHBOR_DEPTS_META;
      if (Array.isArray(engDepts) && engDepts.length > 0) return engDepts;
      if (Array.isArray(deps.neighborDeptsMeta) && deps.neighborDeptsMeta.length > 0) return deps.neighborDeptsMeta;
      return DEFAULT_NEIGHBOR_DEPTS;
    };

    function resolvePetObj(ds, st, explicitPet) {
      let p = explicitPet || null;
      if (!p && typeof ds?.getCustomAiPet === 'function') { try { p = ds.getCustomAiPet(); } catch (_) {} }
      if (!p && st?.customAiPet) p = st.customAiPet;
      if (!p || typeof p !== 'object' || p.forged === false || p.active === false || p.created === false) return null;
      if (!p.name && !p.spriteKey && !p.emoji) return null;
      lastKnownPet = p;
      return p;
    }

    function pickNextHomePadIdx(st, pads, prevIdx = -1) {
      const statePads = Array.isArray(st?.pads) ? st.pads : [];
      const occupied = [];
      for (let i = 0; i < pads.length; i++) {
        const slot = statePads[i];
        if (slot && ((slot.type && slot.type !== 'empty') || slot.plantedSkill)) occupied.push(i);
      }
      const pool = (occupied.length >= 2 && Math.random() < 0.72) ? occupied : pads.map((_, idx) => idx);
      const candidates = pool.filter(idx => idx !== prevIdx);
      const usePool = candidates.length > 0 ? candidates : pool;
      return usePool[Math.floor(Math.random() * usePool.length)] || 0;
    }

    function emitFloat(c, x, y, text, color) {
      const fn = c?.spawnFloatText || deps.spawnFloatText || global.DioramaEngine?.spawnFloatText;
      if (typeof fn === 'function') { try { fn(x, y, text, color); } catch (_) {} }
    }
    function emitConfetti(c, x, y) {
      const fn = c?.spawnConfettiBurst || deps.spawnConfettiBurst || global.DioramaEngine?.spawnGachaConfettiBurst;
      if (typeof fn === 'function') { try { fn(x, y); } catch (_) {} }
    }

    function shouldShowOnMap(mapId, activeDeptId, explicitPet) {
      if (!GARDEN_ONLY_MAPS.includes(String(mapId || ''))) return false;
      const ds = resolveDS(null), st = resolveState(ds, null);
      const petObj = resolvePetObj(ds, st, explicitPet || lastKnownPet);
      if (!petObj) return false;
      if (mapId === 'workshop') return !activeDeptId || activeDeptId === 'home';
      const deptId = activeDeptId || st?.activeNeighborDeptId || '';
      const isRaidingHere = Boolean(actor.expedition && (!deptId || actor.expedition.deptId === deptId));
      return Boolean(isRaidingHere || petObj.dutyMode !== 'guard_only' || (actor.raidAnim && simClockMs < actor.raidAnim.until));
    }

    function startExpedition(deptIdOrAuto = 'auto', opts = {}) {
      const ds = resolveDS(opts), st = resolveState(ds, opts);
      const petObj = resolvePetObj(ds, st, opts.petObj || lastKnownPet);
      if (!petObj) return { ok: false, reason: 'no_pet' };
      if (actor.expedition) return { ok: true, alreadyRunning: true, expedition: { ...actor.expedition } };

      const econ = resolveEcon();
      const econDepts = (typeof econ?.getAllNeighborDepts === 'function') ? econ.getAllNeighborDepts() : [];
      const deptsMeta = resolveDepts();
      let chosenId = String(deptIdOrAuto || 'auto').trim();
      if (!chosenId || chosenId === 'auto') {
        chosenId = econDepts.find(d => d && !d.stolen)?.id || econDepts[0]?.id || deptsMeta[0].id;
      }
      const meta = deptsMeta.find(m => m.id === chosenId) || econDepts.find(m => m && m.id === chosenId) || deptsMeta[0];
      const econMatch = econDepts.find(d => d && d.id === meta.id);
      if (econMatch?.stolen && !opts.allowAlreadyStolen) {
        const fallback = econDepts.find(d => d && !d.stolen);
        return fallback ? startExpedition(fallback.id, opts) : { ok: false, reason: 'all_visited_today', deptId: meta.id };
      }

      const exp = {
        deptId: meta.id, deptName: meta.deptName, deptFlag: meta.flag || '✨', gardenName: meta.gardenName || '兄弟展台',
        startMs: simClockMs, awayAtMs: simClockMs + 2100, returnAtMs: simClockMs + 4500, endMs: simClockMs + 6900,
        startX: Number.isFinite(actor.x) ? actor.x : 0.435, startY: Number.isFinite(actor.y) ? actor.y : 0.545,
        archX: ARCH_PORTAL_POS.x, archY: ARCH_PORTAL_POS.y,
        returnPadIdx: pickNextHomePadIdx(st, resolvePads(ds, opts), actor.targetPadIdx),
        stolenExecuted: false, returnedAnnounced: false, lootText: '', byCommand: Boolean(opts.byCommand),
      };
      actor.expedition = exp;
      actor.mode = 'departing_raid';
      actor.autoStealCooldown = 26.0;

      if ((opts.mapId || st?.currentMap || actor.lastMapId) === 'workshop') {
        emitFloat(opts, actor.x, Math.max(0.12, actor.y - 0.08),
          `🏃‍♂️ ${petObj.emoji || '🐾'}${petObj.name} 出发去【${exp.deptFlag}${exp.deptName}】串门采风咯！`, petObj.auraHex || '#38bdf8');
      }
      notifyLiveCoopIfChanged(true);
      return { ok: true, deptId: meta.id, deptName: meta.deptName, expedition: { ...exp } };
    }

    function triggerRaidDash(payload = {}) {
      const tx = Number.isFinite(Number(payload.targetX)) ? Number(payload.targetX) : 0.50;
      const ty = Number.isFinite(Number(payload.targetY)) ? Number(payload.targetY) : 0.48;
      actor.raidAnim = {
        start: simClockMs, until: simClockMs + 2600, targetX: tx, targetY: ty,
        stealLine: sanitizeCoCreationLine(payload.stealLine || '采风寻宝领星光咯！').slice(0, 36),
      };
      emitConfetti(payload, tx, ty - 0.02);
      return { ...actor.raidAnim };
    }

    function getGuardQuotaSummary(opts = {}) {
      const ds = resolveDS(opts);
      const st = resolveState(ds, opts);
      const petObj = resolvePetObj(ds, st, opts.petObj || lastKnownPet);
      return syncAndBuildGuardQuotaSummary({ ds, st, petObj, nowMs: opts.nowMs });
    }

    function buildShortStatusBubble(petObj) {
      const exp = actor.expedition;
      if (actor.mode === 'departing_raid' && exp) {
        return `✨ 去${exp.deptFlag || ''}${exp.deptName || '兄弟展台'}串门采风`;
      }
      if (actor.mode === 'away_in_neighbor' && exp) {
        return `🧭 在${exp.deptFlag || ''}${exp.deptName || '兄弟展台'}灵感寻宝`;
      }
      if (actor.mode === 'returning_raid' && exp) {
        return `🎒 采风带回${exp.lootText || '共创好礼'}！`;
      }
      if (actor.mode === 'roam_neighbor') {
        if (actor.raidAnim && simClockMs < actor.raidAnim.until && actor.raidAnim.stealLine) {
          return actor.raidAnim.stealLine;
        }
        return '🧭 展台串门灵感寻宝';
      }
      if (simClockMs < actor.postRaidProudUntilMs) {
        return '✨ 刚从兄弟展台采风带回好礼！';
      }

      const quota = getGuardQuotaSummary({ petObj });
      if (!quota.vitalityActive) {
        return '🍙 守护灵力歇息中 · 点我喂灵粮续满24h';
      }
      if (quota.isCapReached) {
        return `🛡️ 今日守护额度已满 (${quota.dailyGuardCap}/${quota.dailyGuardCap}✨) · 传新作品升阶提上限`;
      }

      const pool = [
        `🛡️ ${quota.levelTitle}守护星光田 (${quota.dailyGuardedToday}/${quota.dailyGuardCap}✨)`,
        `🌟 巡园护宝 · ${actor.targetPadIdx + 1}号展台`,
      ];
      if (Array.isArray(petObj?.idleLines)) {
        petObj.idleLines.slice(0, 2).forEach(s => {
          const c = sanitizeCoCreationLine(s).trim().slice(0, 20);
          if (c) pool.push(c);
        });
      }
      if (actor.lastLootSummary) pool.push('✨ 刚从外组采风带回建材！');
      return pool[actor.bubbleIdx % pool.length] || pool[0];
    }

    function buildPatrolBubble(petObj) {
      const pEmoji = petObj?.emoji || '🐾', pName = petObj?.name || 'AI灵宠';
      return `${pEmoji} ${pName} · ${buildShortStatusBubble(petObj)}`;
    }

    function tick(dt, t = 0, ctxState = {}) {
      const safeDt = Math.max(0, Math.min(1.0, Number(dt) || 0));
      simClockMs = Number.isFinite(ctxState.nowMs) ? ctxState.nowMs : (simClockMs + safeDt * 1000);
      const ds = resolveDS(ctxState), st = resolveState(ds, ctxState);
      const petObj = resolvePetObj(ds, st, ctxState.petObj);
      if (!petObj) return getStatus();

      const mapId = String(ctxState.mapId || st?.currentMap || 'studio');
      const pads = resolvePads(ds, ctxState);
      const deptsMeta = resolveDepts();
      const activeNeighbor = ctxState.activeNeighborDept || deptsMeta.find(d => d.id === (st?.activeNeighborDeptId || 'dept_agent')) || deptsMeta[0];

      if (actor.lastMapId !== mapId) {
        actor.lastMapId = mapId;
        if (mapId === 'workshop' && !actor.expedition) {
          const initPad = pads[actor.targetPadIdx] || pads[0];
          actor.x = initPad.x + 0.018; actor.y = initPad.y + 0.022; actor.mode = 'patrol_home';
        } else if (mapId === 'neighbor') {
          const sp0 = activeNeighbor?.spots?.[0] || { x: 0.482, y: 0.335 };
          actor.x = sp0.x + 0.025; actor.y = sp0.y + 0.022;
        }
      }

      const exp = actor.expedition;
      if (exp) {
        if (simClockMs < exp.awayAtMs) {
          actor.mode = 'departing_raid';
          const u = Math.max(0, Math.min(1, (simClockMs - exp.startMs) / Math.max(1, exp.awayAtMs - exp.startMs)));
          const nx = exp.startX + (exp.archX - exp.startX) * u;
          if (Math.abs(nx - actor.x) > 0.0002) actor.facing = nx >= actor.x ? 1 : -1;
          actor.x = nx; actor.y = exp.startY + (exp.archY - exp.startY) * u;
        } else if (simClockMs < exp.returnAtMs) {
          actor.mode = 'away_in_neighbor';
          if (!exp.stolenExecuted && simClockMs >= exp.awayAtMs + 650) {
            exp.stolenExecuted = true;
            const econ = resolveEcon();
            if (typeof econ?.stealNeighbor === 'function') {
              try {
                const res = econ.stealNeighbor({ deptId: exp.deptId, byPetDispatch: true, silentWorkshopExpedition: mapId === 'workshop' });
                exp.lootText = res?.ok && res.gainedQty
                  ? `+${res.gainedQty || 1}${res.gainedIcon || '🍃'}${res.bonusDew ? ` +${res.bonusDew}💧` : ''}`
                  : '采风寻宝归来';
              } catch (_) { exp.lootText = '采风带回建材'; }
            } else {
              exp.lootText = '+1🍑共创建材';
            }
            actor.lastLootSummary = exp.lootText;
            const trophies = getTrophies();
            if (typeof trophies?.recordPetRaidTrophy === 'function') {
              try { trophies.recordPetRaidTrophy(exp.deptId); } catch (_) {}
            }
          }
          if (mapId === 'neighbor') {
            const spots = activeNeighbor?.spots?.length ? activeNeighbor.spots : STD_SPOTS;
            const sp = spots[Math.floor((simClockMs - exp.awayAtMs) / 700) % spots.length];
            const gx = sp.x + Math.sin(t * 10) * 0.018;
            if (Math.abs(gx - actor.x) > 0.0002) actor.facing = gx >= actor.x ? 1 : -1;
            actor.x = gx; actor.y = sp.y + 0.020 + Math.cos(t * 10) * 0.010;
          }
        } else if (simClockMs < exp.endMs) {
          actor.mode = 'returning_raid';
          const retPad = pads[exp.returnPadIdx] || pads[0];
          const u = Math.max(0, Math.min(1, (simClockMs - exp.returnAtMs) / Math.max(1, exp.endMs - exp.returnAtMs)));
          const nx = exp.archX + ((retPad.x + 0.018) - exp.archX) * u;
          if (Math.abs(nx - actor.x) > 0.0002) actor.facing = nx >= actor.x ? 1 : -1;
          actor.x = nx; actor.y = exp.archY + ((retPad.y + 0.022) - exp.archY) * u;
          if (!exp.returnedAnnounced && mapId === 'workshop') {
            exp.returnedAnnounced = true;
            emitConfetti(ctxState, exp.archX - 0.02, exp.archY + 0.03);
            emitFloat(ctxState, exp.archX - 0.03, exp.archY + 0.02,
              `🎒 ${petObj.emoji || '🐾'}${petObj.name} 从【${exp.deptName}】串门采风带回 ${exp.lootText || '建材'}！`, '#fde047');
          }
        } else {
          actor.targetPadIdx = exp.returnPadIdx; actor.expedition = null;
          actor.mode = 'patrol_home'; actor.pauseTimer = 2.2;
          actor.postRaidProudUntilMs = simClockMs + 8500;
        }
        notifyLiveCoopIfChanged(false);
        return getStatus();
      }

      if (mapId === 'neighbor') {
        const spots = activeNeighbor?.spots?.length ? activeNeighbor.spots : STD_SPOTS;
        const raid = actor.raidAnim;
        actor.mode = 'roam_neighbor';
        if (raid && simClockMs < raid.until) {
          const u = Math.max(0, Math.min(1, (simClockMs - raid.start) / Math.max(1, raid.until - raid.start)));
          const origin = spots[actor.neighborSpotIdx % spots.length] || { x: 0.35, y: 0.55 };
          let gx = raid.targetX, gy = raid.targetY;
          if (u < 0.42) {
            const k = Math.min(1, (u / 0.42) * 1.4);
            gx = actor.x + (raid.targetX - actor.x) * k; gy = actor.y + (raid.targetY - actor.y) * k;
          } else if (u < 0.75) {
            gx = raid.targetX + Math.sin(t * 14) * 0.015; gy = raid.targetY + Math.cos(t * 14) * 0.009;
          } else {
            const k = (u - 0.75) / 0.25;
            gx = raid.targetX + ((origin.x + 0.03) - raid.targetX) * k; gy = raid.targetY + ((origin.y + 0.02) - raid.targetY) * k;
          }
          if (Math.abs(gx - actor.x) > 0.0002) actor.facing = gx >= actor.x ? 1 : -1;
          actor.x = gx; actor.y = gy;
        } else {
          if (raid && simClockMs >= raid.until) actor.raidAnim = null;
          const sp = spots[actor.neighborSpotIdx % spots.length] || spots[0];
          let goalX = sp.x + 0.022, goalY = sp.y + 0.020;
          const goose = ctxState.goose || global.DioramaEngine?.getGoose?.();
          if (goose && Math.hypot(actor.x - goose.x, actor.y - goose.y) < 0.088) {
            const ang = Math.atan2(actor.y - goose.y, actor.x - goose.x);
            goalX = Math.max(0.20, Math.min(0.82, actor.x + Math.cos(ang) * 0.075));
            goalY = Math.max(0.26, Math.min(0.78, actor.y + Math.sin(ang) * 0.055));
          }
          const dx = goalX - actor.x, dy = goalY - actor.y, dist = Math.hypot(dx, dy);
          const speed = 0.082 + Math.max(0, (Number(petObj.speedStat) || 80) - 65) * 0.0006;
          if (dist > 0.008) {
            const step = Math.min(dist, speed * safeDt);
            actor.x += (dx / dist) * step; actor.y += (dy / dist) * step;
            if (Math.abs(dx) > 0.0003) actor.facing = dx >= 0 ? 1 : -1;
          } else if ((actor.neighborPauseTimer -= safeDt) <= 0) {
            actor.neighborSpotIdx = (actor.neighborSpotIdx + 1) % spots.length;
            actor.neighborPauseTimer = 1.6 + (actor.neighborSpotIdx % 2) * 0.6;
          }
        }
        notifyLiveCoopIfChanged(false);
        return getStatus();
      }

      if (mapId === 'workshop' && ctxState.isHomeWorkshop !== false) {
        actor.mode = 'patrol_home';
        const quota = getGuardQuotaSummary({ ds, st, petObj });
        const tgtPad = pads[actor.targetPadIdx] || pads[0];
        const goalX = tgtPad.x + ((tgtPad.idx ?? actor.targetPadIdx) % 2 === 0 ? 0.018 : -0.018);
        const goalY = tgtPad.y + 0.022;
        const dx = goalX - actor.x, dy = goalY - actor.y, dist = Math.hypot(dx, dy);
        const speedScale = quota.vitalityActive ? 1.0 : 0.65;
        const speed = (0.074 + Math.max(0, (Number(petObj.speedStat) || 80) - 65) * 0.0006) * speedScale;
        if (dist > 0.007) {
          const step = Math.min(dist, speed * safeDt);
          actor.x += (dx / dist) * step; actor.y += (dy / dist) * step;
          if (Math.abs(dx) > 0.0003) actor.facing = dx >= 0 ? 1 : -1;
        } else if ((actor.pauseTimer -= safeDt) <= 0) {
          actor.targetPadIdx = pickNextHomePadIdx(st, pads, actor.targetPadIdx);
          actor.pauseTimer = 2.0 + Math.random() * 0.9;
        }

        if ((actor.bubbleTimer -= safeDt) <= 0) {
          actor.bubbleIdx = (actor.bubbleIdx + 1) % 8;
          actor.bubbleTimer = 4.8 + Math.random() * 1.2;
        }

        if ((actor.guardInterceptCooldown -= safeDt) <= 0) {
          if (!quota.vitalityActive) {
            actor.guardInterceptCooldown = 34.0;
            actor.lastGuardReport = '🍙 守护灵力24h已满期歇息中，喂口灵粮或传新作品即可续满24小时巡园护宝！';
          } else if (quota.isCapReached) {
            actor.guardInterceptCooldown = 34.0;
            actor.lastGuardReport = `🛡️ 今日守护额度已满 (${quota.dailyGuardCap}/${quota.dailyGuardCap}✨) · 传新作品升阶提上限`;
            emitFloat(
              ctxState,
              actor.x,
              Math.max(0.12, actor.y - 0.075),
              `🛡️ 今日守护额度已满 (${quota.dailyGuardCap}/${quota.dailyGuardCap}✨) · 传新作品升阶提上限`,
              '#fde68a'
            );
          } else {
            actor.guardInterceptCooldown = 19.0 + Math.random() * 5.0;
            const guardMat = Math.random() < 0.55 ? 'wood' : 'leaf';
            const guardIcon = guardMat === 'wood' ? '🪵' : '🍃';
            if (typeof ds?.updateMats === 'function') { try { ds.updateMats({ [guardMat]: 1 }); } catch (_) {} }
            const guardStarRes = recordDailyGuardedStarlight(1, { ds, st, petObj });
            const nextSnap = guardStarRes.summary;
            const padCode = `P-${String((actor.targetPadIdx || 0) + 1).padStart(2, '0')}`;
            actor.lastGuardReport = `🛡️【${petObj.emoji || '🐾'}${petObj.name}】(${nextSnap.levelTitle}) 在 ${padCode} 巡园护宝，守护星光 +${guardStarRes.added}✨ (${nextSnap.dailyGuardedToday}/${nextSnap.dailyGuardCap}✨) +1${guardIcon}！`;
            appendPetPatrolLog(`🛡️ 在本组菜园 ${padCode} 巡田护下 +${guardStarRes.added}✨ 星光（今日 ${nextSnap.dailyGuardedToday}/${nextSnap.dailyGuardCap}✨）`, ds);
            emitFloat(
              ctxState,
              actor.x,
              Math.max(0.12, actor.y - 0.075),
              `🛡️ 守护星光田 +${guardStarRes.added}✨ +1${guardIcon} (${nextSnap.dailyGuardedToday}/${nextSnap.dailyGuardCap}✨)`,
              '#6ee7b7'
            );
            const trophies = getTrophies();
            if (typeof trophies?.onPetGuardSuccess === 'function') {
              try { trophies.onPetGuardSuccess({ count: 1, qty: 1, pet: petObj, padIdx: actor.targetPadIdx, matKey: guardMat, matIcon: guardIcon, x: actor.x, y: actor.y, report: actor.lastGuardReport }); } catch (_) {}
            }
          }
        }

        if (quota.vitalityActive && petObj.dutyMode !== 'guard_only' && (actor.autoStealCooldown -= safeDt) <= 0) {
          actor.autoStealCooldown = 25.0 + Math.random() * 6.0;
          const econDepts = resolveEcon()?.getAllNeighborDepts?.() || [];
          const unraided = econDepts.find(d => d && !d.stolen);
          if (unraided) startExpedition(unraided.id, { byCommand: false, mapId });
        }
      }
      notifyLiveCoopIfChanged(false);
      return getStatus();
    }

    function renderInWorkshop(ctx, mapW, mapH, petObj, t = 0, helpers = {}) {
      if (!petObj) return;
      if (isFollowingPlayerMode()) return;
      const pEmoji = petObj.emoji || '🐾', pName = petObj.name || 'AI灵宠', auraCol = petObj.auraHex || '#38bdf8';
      const exp = actor.expedition, queueBadge = helpers.queueWorldBadge;
      const showBadge = Boolean(helpers.showBadge || helpers.isHovered || helpers.isClicked);
      const drawPass = () => {
        if (actor.mode === 'away_in_neighbor' && exp) {
          if (showBadge && typeof queueBadge === 'function') {
            queueBadge(ARCH_PORTAL_POS.x, 0.225, -22, `${pEmoji} ${pName} · 🧭正在【${exp.deptFlag}${exp.deptName}】采风寻宝…`,
              { minimal: false, border: '#fbbf24', color: '#fef08a', height: 23, fontPx: 11.5, padX: 10 });
          }
          return;
        }
        const px = actor.x * mapW, py = actor.y * mapH;
        if (typeof helpers.drawPetWorld === 'function') {
          helpers.drawPetWorld(px, py, petObj, actor.facing, t);
        } else if (ctx) {
          ctx.save(); ctx.translate(px, py - Math.abs(Math.sin(t * 6.2)) * 3.5);
          ctx.fillStyle = auraCol; ctx.globalAlpha = 0.28; ctx.beginPath(); ctx.ellipse(0, 4, 20, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1; ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pEmoji, 0, -4); ctx.restore();
        }
        invokeDrawPetTrophies(getTrophies(), ctx, px, py, mapW, mapH, petObj, t, actor);

        // Hide pet overhead text labels on map by default — reveal ONLY on direct hover/click!
        if (showBadge && typeof queueBadge === 'function') {
          const quota = getGuardQuotaSummary({ petObj });
          let petTag = buildPatrolBubble(petObj);
          let border = (simClockMs < actor.postRaidProudUntilMs || quota.isCapReached) ? '#fbbf24' : auraCol;
          let color = (simClockMs < actor.postRaidProudUntilMs || quota.isCapReached) ? '#fef08a' : '#f0f9ff';
          if (actor.mode === 'departing_raid' && exp) {
            petTag = `${pEmoji} ${pName} · 🏃‍♂️去${exp.deptFlag}${exp.deptName}串门采风`; border = '#fbbf24'; color = '#fef08a';
          } else if (actor.mode === 'returning_raid' && exp) {
            petTag = `${pEmoji} ${pName} · 🎒采风带回 ${exp.lootText || '建材'}！`; border = '#34d399'; color = '#dcfce7';
          }
          queueBadge(actor.x, actor.y, -48, petTag, { minimal: true, border, color });
        }
      };
      if (Array.isArray(helpers.drawQueue)) helpers.drawQueue.push({ y: (actor.mode === 'away_in_neighbor' && exp) ? 0.225 : actor.y, draw: drawPass });
      else drawPass();
    }

    function renderInNeighbor(ctx, mapW, mapH, petObj, t = 0, helpers = {}) {
      if (!petObj || !shouldShowOnMap('neighbor', helpers.activeDeptId, petObj)) return;
      const gpx = Number.isFinite(actor.x) ? actor.x : 0.482, gpy = Number.isFinite(actor.y) ? actor.y : 0.355;
      const showBadge = Boolean(helpers.showBadge || helpers.isHovered || helpers.isClicked);
      const drawPass = () => {
        const px = gpx * mapW, py = gpy * mapH;
        if (typeof helpers.drawPetWorld === 'function') helpers.drawPetWorld(px, py, petObj, actor.facing || 1, t);
        invokeDrawPetTrophies(getTrophies(), ctx, px, py, mapW, mapH, petObj, t, actor);
        // Hide pet overhead text labels on map by default — reveal ONLY on direct hover/click!
        if (showBadge && !helpers.transitionActive && typeof helpers.queueWorldBadge === 'function') {
          const pEmoji = petObj.emoji || '🐾', pName = petObj.name || 'AI灵宠';
          const tag = (actor.raidAnim && simClockMs < actor.raidAnim.until && actor.raidAnim.stealLine)
            ? `${pEmoji} ${pName} · ${actor.raidAnim.stealLine}` : `${pEmoji} ${pName} · 🧭串门采风寻宝`;
          helpers.queueWorldBadge(gpx, gpy, -46, tag, { minimal: true, border: petObj.auraHex || '#38bdf8', color: '#fef08a' });
        }
      };
      if (Array.isArray(helpers.drawQueue)) helpers.drawQueue.push({ y: gpy, draw: drawPass });
      else drawPass();
    }

    function getStatus() {
      const shortBubble = buildShortStatusBubble(lastKnownPet);
      const guardQuota = getGuardQuotaSummary({ petObj: lastKnownPet });
      return {
        x: actor.x, y: actor.y, facing: actor.facing, mode: actor.mode,
        targetPadIdx: actor.targetPadIdx, activePadIdx: actor.targetPadIdx,
        followsPlayer: isFollowingPlayerMode(), lastGuardReport: actor.lastGuardReport, lastLootSummary: actor.lastLootSummary,
        isPostRaidProud: simClockMs < actor.postRaidProudUntilMs,
        bubble: shortBubble,
        currentBubble: lastKnownPet ? buildPatrolBubble(lastKnownPet) : '',
        expedition: actor.expedition ? { ...actor.expedition } : null,
        raidAnim: (actor.raidAnim && simClockMs < actor.raidAnim.until) ? { ...actor.raidAnim } : null,
        guardQuota,
      };
    }

    return {
      tick, startExpedition, dispatchExpedition: startExpedition, triggerRaidDash,
      getStatus, shouldShowOnMap, renderInWorkshop, renderInNeighbor,
      getPatrolBubble: buildPatrolBubble, getShortBubble: buildShortStatusBubble,
      getGuardQuotaSummary,
      feedVitalitySnack: (opts) => feedPetVitalitySnack(opts),
      onWorkUploaded: (opts) => notifyWorkUploadedForPet(opts),
      recordDailyGuardedStarlight: (amt, opts) => recordDailyGuardedStarlight(amt, opts),
    };
  }

  // --- 4. Singleton Export, Pet Dashboard (`🐾 我的灵宠看板`), Neighbor Guardians & Cross-Dept Pet Clash ---
  const sharedDeps = {};
  const singleton = createController(sharedDeps);

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const FALLBACK_16_FRAMES = [
    [
      '....K..KK..K....',
      '....KGKGGKGK....',
      '....KGGWWGGK....',
      '....KKKKKKKK....',
      '...KBBBBBBBBK...',
      '..KBBBBBBBBBBK..',
      '..KBWKBLLBKWBK..',
      '..KBRBLLLLBRBK..',
      '..KAABLLLLBAAK..',
      '..KDBLLLLLLBDK..',
      '...KDBLLLLBDK...',
      '...KBBBBBBBBK...',
      '....KBBKKBBK....',
      '....KDD..DDK....',
      '....KKK..KKK....',
      '................',
    ],
    [
      '....K..KK..K....',
      '....KGKRRKGK....',
      '....KGGGGGGK....',
      '....KKKKKKKK....',
      '..KBBBBBBBBBBK..',
      '..KBWKBLLBKWBK..',
      '..KBRBLLLLBRBK..',
      '.KAAABLLLLBAAAK.',
      '..KDBLLLLLLBDK..',
      '...KDBLLLLBDK...',
      '...KBBBBBBBBK...',
      '...KBBK..KBBK...',
      '...KDDK..KDDK...',
      '...KKK....KKK...',
      '................',
      '................',
    ],
  ];

  const FALLBACK_16_PALETTE = {
    K: '#1c140e',
    W: '#ffffff',
    B: '#facc15',
    D: '#ca8a04',
    L: '#fefce8',
    A: '#f97316',
    G: '#fef08a',
    R: '#ef4444',
    C: '#38bdf8',
  };

  // Recognizable Iconic Stylized 16×16 Pixel Sprites for Popular Custom Prompts
  // (Ultraman / Pikachu / Monkey King / Nezha / Brown Bear / Dragon / Mecha)
  const ICONIC_PET_ARCHETYPES = Object.freeze({
    ultraman: Object.freeze({
      key: 'ultraman',
      labelZh: '光之奥特曼',
      emoji: '⚡',
      auraHex: '#38bdf8',
      vfxStyle: 'laser_cape',
      movementStyle: 'hero_hover',
      palette: Object.freeze({
        K: '#1e293b',
        S: '#e2e8f0',
        W: '#ffffff',
        Y: '#fef08a',
        R: '#dc2626',
        C: '#38bdf8',
      }),
      frames: Object.freeze([
        Object.freeze([
          '.......SS.......',
          '......SSSS......',
          '....KSSSSSSK....',
          '...KSYYSSYYSK...',
          '...KSYYSSYYSK...',
          '....KSSSSSSK....',
          '....KRSRSRSK....',
          '..KRRRSRSRRRK...',
          '.KRRRSSCCSSRRRK.',
          '.KSSKSSCCSSKSSK.',
          '..KK.KRSSRK.KK..',
          '....KSRSSRSK....',
          '....KSSKKSSK....',
          '....KRR..RRK....',
          '...KRRR..RRRK...',
          '....KKK..KKK....',
        ]),
        Object.freeze([
          '.......SS.......',
          '......SSSS......',
          '....KSSSSSSK....',
          '...KSYYSSYYSK...',
          '...KSYYSSYYSK...',
          '....KSSSSSSK....',
          '....KRSRSRSK....',
          '..KRRRSRRRSSCCW.',
          '..KRRSSCCSSWWCCW',
          '...K.KSSCCSSCCW.',
          '.....KRSSRK.....',
          '....KSRSSRSK....',
          '....KSSKKSSK....',
          '...KRRK..KRRK...',
          '...KRRK..KRRK...',
          '...KKK....KKK...',
        ]),
      ]),
    }),
    pikachu: Object.freeze({
      key: 'pikachu',
      labelZh: '闪电皮卡丘',
      emoji: '⚡',
      auraHex: '#facc15',
      vfxStyle: 'lightning',
      movementStyle: 'bouncy_waddle',
      palette: Object.freeze({
        K: '#1c140e',
        Y: '#facc15',
        D: '#ca8a04',
        W: '#ffffff',
        R: '#ef4444',
        C: '#38bdf8',
      }),
      frames: Object.freeze([
        Object.freeze([
          '..KK........KK..',
          '..KYK......KYK..',
          '...KYYK..KYYK...',
          '...KYYYYYYYYK...',
          '..KYYYYYYYYYYK..',
          '..KYKWYYYYWKYK..',
          '..KYRKYYYYKRYK..',
          '..KRRYYYYYYRRK.Y',
          '...KYYYYYYYYK.YY',
          '..KYYYYYYYYYYKYK',
          '..KYYYYYYYYYYKDK',
          '..KYYDYYYYDYYK..',
          '...KYYYYYYYYK...',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
        ]),
        Object.freeze([
          '.KK..........KK.',
          '.KYK........KYK.',
          '..KYYK....KYYK..',
          '...KYYYYYYYYK...',
          '..KYYYYYYYYYYK..',
          '.CKYKWYYYYWKYKC.',
          '..KYRKYYYYKRYK.Y',
          '.CKRRYYYYYYRRKYY',
          '...KYYYYYYYYKYYK',
          '..KYYYYYYYYYYKDK',
          '..KYYDYYYYDYYK..',
          '...KYYYYYYYYK...',
          '..KDDK....KDDK..',
          '..KKK......KKK..',
          '................',
          '................',
        ]),
      ]),
    }),
    monkey_king: Object.freeze({
      key: 'monkey_king',
      labelZh: '齐天大圣孙悟空',
      emoji: '🐵',
      auraHex: '#f59e0b',
      vfxStyle: 'orbit_stars',
      movementStyle: 'hero_hover',
      palette: Object.freeze({
        K: '#23170d',
        R: '#dc2626',
        G: '#facc15',
        D: '#b45309',
        B: '#92400e',
        P: '#fed7aa',
        W: '#f8fafc',
        C: '#bae6fd',
      }),
      frames: Object.freeze([
        Object.freeze([
          '.RR..........RR.',
          '..RGG......GGR..',
          '....KGGGGGGK....',
          '...KBBPPPPBBK.G.',
          '..KBPKPPPPKPBKG.',
          '..KBPPPPPPPPBKR.',
          '...KBBPPPPBBK.R.',
          '.RRKGGGGGGGGK.R.',
          'RRRKGRGGGGGRK.R.',
          'RRR.KGGGGGGK..R.',
          '.RR..KRRRRK...G.',
          '....KBBKKBBK..G.',
          '....KDD..DDK....',
          '..WWWWWCCWWWWW..',
          '.WWWWWWWWWWWWWW.',
          '................',
        ]),
        Object.freeze([
          '..RR........RR.G',
          '...RGG....GGR.GG',
          '....KGGGGGGK..R.',
          '...KBBPPPPBBK.R.',
          '..KBPKPPPPKPBKR.',
          '..KBPPPPPPPPBKG.',
          '...KBBPPPPBBK.G.',
          'RRRKGGGGGGGGK...',
          'RRRKGRGGGGGRK...',
          '.RR.KGGGGGGK....',
          '....KRRRRRRK....',
          '...KBBK..KBBK...',
          '..WWWWWCCWWWWW..',
          '.WWWWWWWWWWWWWW.',
          '..WWWWWWWWWWWW..',
          '................',
        ]),
      ]),
    }),
    nezha: Object.freeze({
      key: 'nezha',
      labelZh: '风火轮小哪吒',
      emoji: '🔥',
      auraHex: '#ef4444',
      vfxStyle: 'flame_puff',
      movementStyle: 'swift_dash',
      palette: Object.freeze({
        K: '#18181b',
        R: '#ef4444',
        A: '#fb7185',
        P: '#ffedd5',
        W: '#ffffff',
        G: '#facc15',
        F: '#f97316',
      }),
      frames: Object.freeze([
        Object.freeze([
          '..KKK......KKK..',
          '.KRRKK....KKRRK.',
          '..KKKPPPPPPKKK..',
          '..KPPPRRRRPPPK..',
          '..KPKWPPPPWKPK..',
          '.RRKPPPPPPPPKRR.',
          'RRA.KPPPPPPK.ARR',
          'RR..KRRRRRRK..RR',
          'R..KRRGGRRRRK..R',
          '...KRRRRRRRRK.G.',
          '....KPPKKPPK.G.G',
          '....KPP..PPK..G.',
          '...KFFK..KFFK...',
          '..KFGFFKKFFGFK..',
          '...KFFK..KFFK...',
          '................',
        ]),
        Object.freeze([
          '..KKK......KKK..',
          '.KRRKK....KKRRK.',
          '..KKKPPPPPPKKK..',
          '.RKPPPRRRRPPPKR.',
          'RRKPKWPPPPWKPKRR',
          'RA.KPPPPPPPPK.AR',
          'R...KPPPPPPK...R',
          '...KRRRRRRRRK.G.',
          '...KRRGGRRRK.G.G',
          '....KRRRRRRK..G.',
          '....KPPKKPPK....',
          '..KFFFK..KFFFK..',
          '.KFGFFFKFFGFGFK.',
          '..KFFFK..KFFFK..',
          '................',
          '................',
        ]),
      ]),
    }),
    brown_bear: Object.freeze({
      key: 'brown_bear',
      labelZh: '暖阳小棕熊',
      emoji: '🐻',
      auraHex: '#d97706',
      vfxStyle: 'hearts',
      movementStyle: 'bouncy_waddle',
      palette: Object.freeze({
        K: '#29170b',
        B: '#9a5b2c',
        D: '#6d3b18',
        L: '#fde6c2',
        W: '#ffffff',
        R: '#fb7185',
        A: '#ef4444',
        G: '#facc15',
      }),
      frames: Object.freeze([
        Object.freeze([
          '..KKK......KKK..',
          '.KBLBK....KBLBK.',
          '.KBBBKBBBBKBBBK.',
          '..KBBBBBBBBBBK..',
          '..KBBWKBKBWBBK..',
          '..KBBRLLLLRBBK..',
          '..KBBLKKKLLBBK..',
          '...KBBLLLLBBK...',
          '..KAAAAGGGAAAK..',
          '.KBBKLLLLLLKBBK.',
          '.KBBKLLLLLLKBBK.',
          '..KKKBBBBBBKKK..',
          '...KBBBBBBBBK...',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
        ]),
        Object.freeze([
          '..KKK......KKK..',
          '.KBLBK....KBLBK.',
          '.KBBBKBBBBKBBBK.',
          '..KBBBBBBBBBBK..',
          '..KBBWKBKBWBBK..',
          '..KBBRLLLLRBBK..',
          '..KBBLKKKLLBBK..',
          '..KAAAAGGGAAAK..',
          'KBBBKLLLLLLKBBBK',
          '.KK.KLLLLLLK.KK.',
          '...KBBBBBBBBK...',
          '...KBBK..KBBK...',
          '..KDDK....KDDK..',
          '..KKK......KKK..',
          '................',
          '................',
        ]),
      ]),
    }),
    dragon: Object.freeze({
      key: 'dragon',
      labelZh: '烈焰飞龙',
      emoji: '🐉',
      auraHex: '#f97316',
      vfxStyle: 'flame_puff',
      movementStyle: 'hero_hover',
      palette: Object.freeze({
        K: '#1f130d',
        B: '#ef4444',
        D: '#b91c1c',
        A: '#fb923c',
        L: '#fef08a',
        G: '#facc15',
        F: '#f97316',
        W: '#ffffff',
      }),
      frames: Object.freeze([
        Object.freeze([
          '...GG......GG...',
          '....KGKKKKGK....',
          '...KBBBBBBBBK...',
          '..KBBWKBKBWBBK..',
          '..KBBBBBBBBBBK..',
          'KKKBBBBBBBBBBKKK',
          'KAAKBBLLLLBBKAAK',
          'KDAKBBLLLLBBKADK',
          '.KK.KBLLLLBK.KK.',
          '....KBBBBBBK..F.',
          '...KBBBBBBBBKFG.',
          '...KBBK..KBBKBG.',
          '...KDDK..KDDK...',
          '...KKK....KKK...',
          '................',
          '................',
        ]),
        Object.freeze([
          'K..GG......GG..K',
          'KA..KGKKKKGK..AK',
          'KDAKBBBBBBBBKADK',
          '.KKBBWKBKBWBBKK.',
          '..KBBBBBBBBBBK.F',
          '..KBBBBBBBBBBKFG',
          '...KBBLLLLBBK.FF',
          '...KBBLLLLBBK...',
          '....KBLLLLBK..G.',
          '...KBBBBBBBBKFG.',
          '...KBBK..KBBKBK.',
          '..KDDK....KDDK..',
          '..KKK......KKK..',
          '................',
          '................',
          '................',
        ]),
      ]),
    }),
    mecha: Object.freeze({
      key: 'mecha',
      labelZh: '星航高达机甲',
      emoji: '🤖',
      auraHex: '#38bdf8',
      vfxStyle: 'lightning',
      movementStyle: 'hero_hover',
      palette: Object.freeze({
        K: '#0f172a',
        W: '#f8fafc',
        S: '#cbd5e1',
        B: '#2563eb',
        R: '#ef4444',
        G: '#facc15',
        C: '#38bdf8',
      }),
      frames: Object.freeze([
        Object.freeze([
          '...GG......GG...',
          '....GWWWWWWG....',
          '....KWGGGGWK....',
          '...KWWCCCCWWK...',
          '...KWWSSSSWWK...',
          '.KKKBBBBBBBBKKK.',
          'KWWKBBCCCCBBKWWK',
          'KBBKBBBBBBBBKBBK',
          '.KK.KRRRRRRK.KK.',
          '...KWWKGGKWWK...',
          '...KWWK..KWWK...',
          '...KSSK..KSSK...',
          '..KBBBK..KBBBK..',
          '..KRRRK..KRRRK..',
          '..KKKK....KKKK..',
          '................',
        ]),
        Object.freeze([
          '...GG......GG.C.',
          '....GWWWWWWG.CW.',
          '....KWGGGGWK.CW.',
          '...KWWCCCCWWKCW.',
          '...KWWSSSSWWKCW.',
          'KWWKBBBBBBBBKGGK',
          'KBBKBBCCCCBBKWWK',
          '.KKKBBBBBBBBKKK.',
          '....KRRRRRRK....',
          '...KWWKGGKWWK...',
          '...KWWK..KWWK...',
          '..KBBBK..KBBBK..',
          '..KRRRK..KRRRK..',
          '..KKKK....KKKK..',
          '................',
          '................',
        ]),
      ]),
    }),
  });

  function resolveRecognizablePetVisuals(petObj) {
    if (!petObj || typeof petObj !== 'object') return null;
    const hint = [
      petObj.name,
      petObj.promptPreview,
      petObj.species,
      petObj.key,
      petObj.bodyArchetype,
    ].filter(Boolean).join(' ').trim();
    if (!hint) return null;

    // Preserve 赛博大肥鱼 (cyber_puffer) intact!
    if (/(大肥鱼|肥鱼|河豚|puffer|cyber_puffer)/i.test(hint)) return null;

    let arch = null;
    let customPal = null;
    if (/(奥特曼|迪迦|赛罗|泰罗|泽塔|光之巨人|m78|凹凸曼|ultraman|tiga)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.ultraman;
    } else if (/(皮卡丘|皮卡|电鼠|闪电鼠|雷丘|pikachu|pika)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.pikachu;
    } else if (/(孙悟空|悟空|齐天|大圣|美猴王|猴哥|行者|金箍棒|monkey\s*king|wukong)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.monkey_king;
    } else if (/(哪吒|三太子|风火轮|混天绫|乾坤圈|魔童|nezha)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.nezha;
    } else if (/(高达|机甲|机器人|钢铁侠|初号机|eva|变形金刚|擎天柱|机兵|赛博机|mecha|mech|gundam|robot)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.mecha;
      if (/(红|赤|烈|crimson|red)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { B: '#dc2626', R: '#facc15' });
      } else if (/(紫|初号机|eva|purple)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { W: '#c084fc', B: '#7e22ce', C: '#4ade80' });
      }
    } else if (/(小熊|棕熊|暖阳小棕熊|泰迪|维尼|熊大|熊二|大熊|brown_bear|teddy|\bbear\b)/i.test(hint) && !/(熊猫|panda|redpanda)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.brown_bear;
    } else if (/(小火龙|喷火龙|神龙|青龙|冰龙|白龙|黑龙|金龙|雷龙|龙|dragon|drake|loong|wyvern)/i.test(hint) && !/(奶龙|nailong)/i.test(hint)) {
      arch = ICONIC_PET_ARCHETYPES.dragon;
      if (/(青龙|绿龙|翠|翡翠|jade|green)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { B: '#10b981', D: '#047857', A: '#34d399', F: '#38bdf8' });
      } else if (/(冰龙|蓝龙|海龙|霜|ice|blue|frost)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { B: '#38bdf8', D: '#0284c7', A: '#7dd3fc', F: '#e0f2fe' });
      } else if (/(黑龙|暗龙|紫龙|影|dark|black|purple|void)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { B: '#7c3aed', D: '#4c1d95', A: '#c084fc', F: '#f472b6' });
      } else if (/(金龙|黄龙|圣龙|gold|golden)/i.test(hint)) {
        customPal = Object.assign({}, arch.palette, { B: '#facc15', D: '#ca8a04', A: '#fde047', F: '#fb923c' });
      }
    }

    if (!arch) return null;
    const palette = customPal || arch.palette;
    return {
      archetypeKey: arch.key,
      frames: arch.frames,
      palette,
      auraHex: (customPal && customPal.B) || arch.auraHex,
      vfxStyle: arch.vfxStyle,
      movementStyle: arch.movementStyle,
      emoji: arch.emoji,
    };
  }

  function ensurePetPixelVisuals(petObj) {
    if (!petObj || typeof petObj !== 'object') {
      return { frames: FALLBACK_16_FRAMES, palette: FALLBACK_16_PALETTE };
    }
    const iconic = resolveRecognizablePetVisuals(petObj);
    if (iconic) {
      return { frames: iconic.frames, palette: iconic.palette, archetypeKey: iconic.archetypeKey };
    }
    if (Array.isArray(petObj.pixelFrames) && petObj.pixelFrames.length >= 1 && petObj.palette) {
      return { frames: petObj.pixelFrames, palette: petObj.palette };
    }
    if (global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
      try {
        const syn = global.DioramaAI.synthesizeCompositionalPixelPet(
          `${petObj.name || ''} ${petObj.promptPreview || ''} ${petObj.species || ''}`.trim() || '噜噜大王'
        );
        if (syn && Array.isArray(syn.pixelFrames) && syn.palette) {
          petObj.pixelFrames = syn.pixelFrames;
          petObj.palette = syn.palette;
          return { frames: syn.pixelFrames, palette: syn.palette };
        }
      } catch (_) {}
    }
    return {
      frames: FALLBACK_16_FRAMES,
      palette: Object.assign({}, FALLBACK_16_PALETTE, petObj.auraHex ? { B: petObj.auraHex } : {}),
    };
  }

  function drawPixelPetToCanvas(canvasEl, petObj, frameIdx = 0, flipX = false) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const vis = ensurePetPixelVisuals(petObj);
    const rows = vis.frames[Math.abs(Math.floor(frameIdx)) % vis.frames.length] || vis.frames[0];
    const pal = vis.palette || FALLBACK_16_PALETTE;
    const gridH = rows.length || 16;
    const gridW = (rows[0] && rows[0].length) || 16;
    const cw = canvasEl.width || 64;
    const ch = canvasEl.height || 64;
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    const pad = 2;
    const cell = Math.max(1, Math.floor(Math.min((cw - pad * 2) / gridW, (ch - pad * 2) / gridH)));
    const ox = Math.floor((cw - cell * gridW) / 2);
    const oy = Math.floor((ch - cell * gridH) / 2);

    // Subtle crisp dark outline pass for unmistakable silhouette readability
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    for (let r = 0; r < gridH; r++) {
      const line = String(rows[r] || '');
      for (let c = 0; c < gridW; c++) {
        const chKey = line[c];
        if (!chKey || chKey === '.' || chKey === ' ') continue;
        const col = pal[chKey];
        if (!col || col === 'transparent') continue;
        const drawCol = flipX ? (gridW - 1 - c) : c;
        const px = ox + drawCol * cell;
        const py = oy + r * cell;
        ctx.fillRect(px - 1, py, cell + 2, cell);
        ctx.fillRect(px, py - 1, cell, cell + 2);
      }
    }

    // Crisp pixel colors
    for (let r = 0; r < gridH; r++) {
      const line = String(rows[r] || '');
      for (let c = 0; c < gridW; c++) {
        const chKey = line[c];
        if (!chKey || chKey === '.' || chKey === ' ') continue;
        const col = pal[chKey];
        if (!col || col === 'transparent') continue;
        ctx.fillStyle = col;
        const drawCol = flipX ? (gridW - 1 - c) : c;
        ctx.fillRect(ox + drawCol * cell, oy + r * cell, cell, cell);
      }
    }
  }

  // --- Department Guardian Pets for Neighbor Farms (`neighbor`) ---
  const DEPT_GUARDIAN_ROSTER = {
    dept_agent: [
      { id: 'gd_agent_1', name: '狮城椰林大王', emoji: '👑', level: 3, prompt: '金色皇冠噜噜大王', battleCry: '「站住！这片椰林田归本大王罩着！」', anchorX: 0.27, anchorY: 0.48, radiusX: 0.08, radiusY: 0.11, phase: 0.2 },
      { id: 'gd_agent_2', name: '智能体零号机', emoji: '🤖', level: 2, prompt: '蓝色赛博护田机甲', battleCry: '「哔哔！智能体雷达锁定，借星光请过招！」', anchorX: 0.73, anchorY: 0.62, radiusX: 0.07, radiusY: 0.10, phase: 2.1 },
    ],
    dept_search: [
      { id: 'gd_search_1', name: '搜索闪电柴', emoji: '⚡', level: 3, prompt: '金色闪电柴犬王', battleCry: '「汪⚡！这片水车田归本闪电柴罩着！」', anchorX: 0.27, anchorY: 0.50, radiusX: 0.08, radiusY: 0.12, phase: 0.6 },
      { id: 'gd_search_2', name: '毫秒索引喵', emoji: '🐱', level: 2, prompt: '蓝色机甲小猫', battleCry: '「喵呜！毫秒级巡田检索中，休想白顺果子！」', anchorX: 0.73, anchorY: 0.56, radiusX: 0.07, radiusY: 0.10, phase: 2.8 },
    ],
    dept_multimodal: [
      { id: 'gd_mm_1', name: '多模态小火龙', emoji: '🐉', level: 3, prompt: '红色喷火小火龙', battleCry: '「嗷呜🔥！花谷星光田由本火龙喷火守护！」', anchorX: 0.27, anchorY: 0.46, radiusX: 0.08, radiusY: 0.11, phase: 1.1 },
      { id: 'gd_mm_2', name: '星瞳幻羽鸟', emoji: '🪽', level: 2, prompt: '紫色翅膀精灵鸟', battleCry: '「啾啾✨！视觉听觉全开，谁动果子都看清啦！」', anchorX: 0.73, anchorY: 0.64, radiusX: 0.07, radiusY: 0.10, phase: 3.3 },
    ],
    dept_growth: [
      { id: 'gd_growth_1', name: '增长噜噜王', emoji: '👑', level: 4, prompt: '噜噜大王', battleCry: '「站住！这片蜜桃田归本大王罩着！」', anchorX: 0.27, anchorY: 0.52, radiusX: 0.08, radiusY: 0.12, phase: 0.4 },
      { id: 'gd_growth_2', name: '蜜桃招财兔', emoji: '🍑', level: 2, prompt: '粉色皇冠跳跳兔', battleCry: '「蹦蹦！增长果子颗颗珍贵，先比划两招～」', anchorX: 0.73, anchorY: 0.48, radiusX: 0.07, radiusY: 0.10, phase: 2.5 },
    ],
    dept_infra: [
      { id: 'gd_infra_1', name: '云原生铁甲蛙', emoji: '🐸', level: 3, prompt: '绿色机甲荷叶蛙', battleCry: '「呱呱🛡️！四个九高可用护田盾已开启！」', anchorX: 0.27, anchorY: 0.56, radiusX: 0.08, radiusY: 0.11, phase: 1.5 },
      { id: 'gd_infra_2', name: '算力追风犬', emoji: '🐕', level: 2, prompt: '蓝色闪电狗', battleCry: '「汪！满载算力巡逻中，来切磋一下吧！」', anchorX: 0.73, anchorY: 0.52, radiusX: 0.07, radiusY: 0.11, phase: 3.7 },
    ],
    dept_data: [
      { id: 'gd_data_1', name: '晶泉星数猫', emoji: '🔮', level: 3, prompt: '紫色星空皇冠小猫', battleCry: '「喵✨！每颗星光都在账本里，借果先过招！」', anchorX: 0.27, anchorY: 0.50, radiusX: 0.08, radiusY: 0.12, phase: 0.9 },
      { id: 'gd_data_2', name: '数仓大王豚', emoji: '👑', level: 2, prompt: '蓝色大王团子', battleCry: '「站住！晶泉良田由本大王稳稳看守！」', anchorX: 0.73, anchorY: 0.60, radiusX: 0.07, radiusY: 0.10, phase: 2.9 },
    ],
    dept_security: [
      { id: 'gd_sec_1', name: '竹林剑客猴', emoji: '⚔️', level: 4, prompt: '拿剑的绿色齐天小灵猴', battleCry: '「站住⚔️！安全风控结界在此，先接俺老孙一招！」', anchorX: 0.27, anchorY: 0.48, radiusX: 0.08, radiusY: 0.11, phase: 0.3 },
      { id: 'gd_sec_2', name: '风控镇田王', emoji: '🛡️', level: 3, prompt: '黑色铁甲大王', battleCry: '「零信任护田巡逻中，来堂堂正正比一场！」', anchorX: 0.73, anchorY: 0.62, radiusX: 0.07, radiusY: 0.10, phase: 2.4 },
    ],
    dept_product: [
      { id: 'gd_prod_1', name: '向日葵暖阳兔', emoji: '🌻', level: 3, prompt: '金色皇冠跳跳兔', battleCry: '「站住🌻！体验组精心种的好果子，切磋赢了才给尝！」', anchorX: 0.27, anchorY: 0.52, radiusX: 0.08, radiusY: 0.12, phase: 1.2 },
    ],
    dept_eval: [
      { id: 'gd_eval_1', name: '星盘天平鸟', emoji: '⚖️', level: 3, prompt: '金色翅膀巡田鸟', battleCry: '「啾啾⚖️！评测标准严得很，先考考你的灵宠！」', anchorX: 0.27, anchorY: 0.50, radiusX: 0.08, radiusY: 0.12, phase: 0.8 },
      { id: 'gd_eval_2', name: '基准小火龙', emoji: '🐉', level: 2, prompt: '紫色小火龙', battleCry: '「嗷呜！通过本龙的护田小测验才能摘星光～」', anchorX: 0.73, anchorY: 0.58, radiusX: 0.07, radiusY: 0.10, phase: 2.6 },
    ],
    dept_platform: [
      { id: 'gd_plat_1', name: '效能涡轮机甲', emoji: '🤖', level: 3, prompt: '红色高达机甲剑士', battleCry: '「站住🚀！流水线全自动护田，来比比手速！」', anchorX: 0.27, anchorY: 0.48, radiusX: 0.08, radiusY: 0.11, phase: 1.4 },
    ],
    dept_ops: [
      { id: 'gd_ops_1', name: '樱花团子王', emoji: '🌸', level: 3, prompt: '粉色皇冠噜噜大王', battleCry: '「站住🌸！这片樱花茶垄归本大王罩着！」', anchorX: 0.27, anchorY: 0.52, radiusX: 0.08, radiusY: 0.12, phase: 0.5 },
      { id: 'gd_ops_2', name: '茶垄月桂兔', emoji: '🐰', level: 2, prompt: '粉色翅膀跳跳兔', battleCry: '「蹦蹦～运营组的甜果子由我贴心看护！」', anchorX: 0.73, anchorY: 0.56, radiusX: 0.07, radiusY: 0.10, phase: 2.7 },
    ],
  };

  const guardianSpriteCache = {};

  function buildGuardianPetInstance(def) {
    if (guardianSpriteCache[def.id]) return guardianSpriteCache[def.id];
    const iconic = resolveRecognizablePetVisuals({ name: def.name, promptPreview: def.prompt });
    let syn = null;
    if (!iconic && global.DioramaAI && typeof global.DioramaAI.synthesizeCompositionalPixelPet === 'function') {
      try { syn = global.DioramaAI.synthesizeCompositionalPixelPet(def.prompt); } catch (_) {}
    }
    const pet = Object.assign({}, syn || {}, {
      id: def.id,
      name: def.name,
      promptPreview: def.prompt,
      emoji: def.emoji || (iconic && iconic.emoji) || (syn && syn.emoji) || '🛡️',
      level: def.level || 3,
      battleCry: def.battleCry,
      auraHex: (iconic && iconic.auraHex) || (syn && syn.auraHex) || '#facc15',
      palette: (iconic && iconic.palette) || (syn && syn.palette) || FALLBACK_16_PALETTE,
      pixelFrames: (iconic && iconic.frames) || (syn && syn.pixelFrames) || FALLBACK_16_FRAMES,
      vfxStyle: (iconic && iconic.vfxStyle) || (syn && syn.vfxStyle) || 'starlight',
      movementStyle: (iconic && iconic.movementStyle) || (syn && syn.movementStyle) || 'bouncy_waddle',
      compositional: true,
    });
    guardianSpriteCache[def.id] = pet;
    return pet;
  }

  function getNeighborGuardianPets(deptId, nowSec = 0) {
    const rawDept = String(deptId || 'dept_search').trim();
    const deptAliasMap = {
      dept_risk: 'dept_security',
      dept_sg_local: 'dept_product',
      dept_cs: 'dept_platform',
    };
    const cleanDept = deptAliasMap[rawDept] || rawDept;
    const defs = DEPT_GUARDIAN_ROSTER[cleanDept] || DEPT_GUARDIAN_ROSTER[rawDept] || DEPT_GUARDIAN_ROSTER.dept_search;
    const t = Number.isFinite(nowSec) ? nowSec : (Date.now() / 1000);
    const out = defs.map((d, idx) => {
      const petObj = buildGuardianPetInstance(d);
      const ang = t * (0.58 + idx * 0.14) + d.phase;
      const wx = Math.max(0.14, Math.min(0.86, d.anchorX + Math.cos(ang) * d.radiusX));
      const wy = Math.max(0.32, Math.min(0.82, d.anchorY + Math.sin(ang * 1.3) * d.radiusY));
      const facing = -Math.sin(ang) >= 0 ? 1 : -1;
      return {
        id: d.id,
        x: wx,
        y: wy,
        facing,
        level: d.level,
        name: d.name,
        emoji: d.emoji,
        battleCry: d.battleCry,
        badgeText: `${d.emoji} ${d.name} Lv.${d.level} · 🛡️ 护田中`,
        petObj,
        isOnlinePeerPet: false,
      };
    });

    // Also include any real online peer's pet belonging to this department!
    const liveCoop = global.OasisModules && global.OasisModules.LiveCoop;
    const peerPetsFn = liveCoop && (liveCoop.getOnlinePeersAll || liveCoop.getAllLivePeers);
    if (typeof peerPetsFn === 'function') {
      try {
        const rawList = peerPetsFn.call(liveCoop) || [];
        if (Array.isArray(rawList)) {
          const matchedPeers = rawList.filter(p => {
            if (!p) return false;
            const peerPet = p.petState || p.pet || p.customAiPet;
            if (!peerPet) return false;
            const pDept = String(p.deptId || p.departmentId || '').trim();
            const normPDept = deptAliasMap[pDept] || pDept;
            return !pDept || pDept === rawDept || normPDept === cleanDept;
          });
          matchedPeers.slice(0, 2).forEach((p, idx) => {
            const peerPet = p.petState || p.pet || p.customAiPet;
            const ang = t * 0.65 + idx * 1.9 + 1.0;
            const wx = 0.50 + Math.cos(ang) * 0.14;
            const wy = 0.56 + Math.sin(ang) * 0.12;
            ensurePetPixelVisuals(peerPet);
            const ownerName = p.displayName || p.anonName || p.name || '同事';
            out.push({
              id: `peer_gd_${p.peerId || idx}`,
              x: wx,
              y: wy,
              facing: -Math.sin(ang) >= 0 ? 1 : -1,
              level: Number(peerPet.level) || 2,
              name: peerPet.name || '同事灵宠',
              emoji: peerPet.emoji || '🐾',
              battleCry: peerPet.battleCry || '「这片田由我和主人一起守护！」',
              badgeText: `${peerPet.emoji || '🐾'} ${peerPet.name || '同事灵宠'} (${ownerName}) · 🛡️ 护田中`,
              petObj: peerPet,
              isOnlinePeerPet: true,
            });
          });
        }
      } catch (_) {}
    }
    return out;
  }

  // --- `🐾 我的灵宠看板` (`openPetDashboard`) ---
  const DASHBOARD_MODAL_ID = 'oasis-pet-dashboard-modal';
  let dashboardAnimTimer = null;
  let dashboardFrameTick = 0;
  let dashboardEscListener = null;

  function resolveMyHomeGardenLabel(st) {
    const ds = global.DioramaState || null;
    const myDeptId = (ds && typeof ds.getMyDeptId === 'function') ? ds.getMyDeptId() : (st && st.myDeptId) || 'dept_agent';
    const found = DEFAULT_NEIGHBOR_DEPTS.find(d => d.id === myDeptId);
    return found ? `${found.flag} ${found.deptName} · ${found.gardenName}` : '🏡 本组菜园';
  }

  function closePetDashboard() {
    if (dashboardAnimTimer) {
      clearInterval(dashboardAnimTimer);
      dashboardAnimTimer = null;
    }
    if (dashboardEscListener && typeof window !== 'undefined') {
      window.removeEventListener('keydown', dashboardEscListener, true);
      dashboardEscListener = null;
    }
    if (typeof document !== 'undefined') {
      const el = document.getElementById(DASHBOARD_MODAL_ID);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
  }

  function openPetDashboard(opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    const ds = opts.ds || global.DioramaState || null;
    const st = (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const petObj = (opts && opts.petObj) || (st && st.customAiPet) || null;

    if (!petObj) {
      if (global.OasisDialogue && typeof global.OasisDialogue.openForgeDialogue === 'function') {
        global.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet', mode: 'ai_pet' });
        return true;
      }
      return false;
    }

    closePetDashboard();
    const quota = singleton.getGuardQuotaSummary({ ds, st, petObj });
    const status = singleton.getStatus();
    const padCode = `P-${String(((status && status.targetPadIdx) || 0) + 1).padStart(2, '0')}`;
    const gardenLabel = resolveMyHomeGardenLabel(st);
    const following = isFollowingPlayerMode();
    const isExpeditionActive = Boolean(status && status.expedition);
    const locText = isExpeditionActive
      ? `🧭 正在【${status.expedition.deptFlag || '✨'}${status.expedition.deptName || '隔壁 Skill 基地'}】串门采风中`
      : following
        ? '👣 正在你身边贴身跟随（全岛随行）'
        : `🏡 正在【${gardenLabel}】${padCode} 巡逻看田`;
    const starlightNow = Math.max(0, Math.floor(Number(st && st.points) || 0));
    const speedStat = Number(petObj.speedStat) || 80;
    const guardStat = Number(petObj.guardStat) || 80;
    const lootStat = Number(petObj.lootStat) || 80;
    const guardPct = Math.min(100, Math.round((quota.dailyGuardedToday / Math.max(1, quota.dailyGuardCap)) * 100));
    const vitalityPct = Math.min(100, Math.round((quota.vitalityHoursLeft / 24) * 100));
    const auraColor = /^#[0-9a-f]{3,8}$/i.test(String(petObj.auraHex || '')) ? petObj.auraHex : '#facc15';

    const tierStepsHtml = [
      { lv: 1, cap: 5, label: 'Lv.1 萌宠' },
      { lv: 2, cap: 10, label: 'Lv.2 灵宠' },
      { lv: 3, cap: 15, label: 'Lv.3 仙宠' },
      { lv: 4, cap: 20, label: 'Lv.4 宗师' },
    ].map(item => {
      const unlocked = quota.level >= item.lv;
      const isCurrent = quota.level === item.lv;
      return `<div style="flex:1;min-width:112px;padding:10px 12px;border-radius:12px;text-align:center;border:2.5px solid #1E1B18;background:${isCurrent ? '#FDE68A' : unlocked ? '#DCFCE7' : '#F3E7CE'};box-shadow:${isCurrent ? '0 3px 0 #1E1B18' : 'none'};">
        <div style="font-size:13px;font-weight:900;color:#1E1B18;">${escHtml(item.label)}</div>
        <div style="font-size:13px;font-weight:800;color:${unlocked ? '#166534' : '#6B5B47'};margin-top:4px;">上限 ${item.cap} ✨/天</div>
      </div>`;
    }).join('');

    const logs = (quota.patrolLogs && quota.patrolLogs.length > 0)
      ? quota.patrolLogs
      : [
          `🛡️ 【${petObj.name || '灵宠'}】正在 ${padCode} 精神抖擞看田中，今日已守护 ${quota.dailyGuardedToday}/${quota.dailyGuardCap} ✨`,
          `✨ 每上传/更新 2 件小工具自动升阶（每日守护上限 5 → 10 → 15 → 20 ✨）！`,
        ];

    const wrap = document.createElement('div');
    wrap.id = DASHBOARD_MODAL_ID;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10950;background:rgba(30,27,24,0.58);display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';
    wrap.innerHTML = `
      <div role="dialog" aria-label="我的灵宠看板" style="width:min(660px,95vw);max-height:92vh;overflow-y:auto;background:#FFF8EA;border:3px solid #1E1B18;border-radius:22px;box-shadow:0 10px 0 #1E1B18,0 24px 52px rgba(30,27,24,0.38);color:#1E1B18;padding:22px 24px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2.5px solid #1E1B18;padding-bottom:14px;margin-bottom:18px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:21px;font-weight:900;color:#1E1B18;letter-spacing:0.2px;">🐾 我的灵宠看板</span>
            <span id="oasis-pet-dash-starlight" style="padding:4px 12px;border-radius:999px;background:#FDE68A;border:2px solid #1E1B18;color:#1E1B18;font-size:13px;font-weight:900;">✦ 当前星光：${starlightNow} ✨</span>
          </div>
          <button type="button" data-pet-dash="close" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;color:#1E1B18;border-radius:10px;padding:6px 14px;font-size:13.5px;font-weight:900;cursor:pointer;">✕ 关闭</button>
        </div>

        <div style="display:flex;gap:18px;align-items:center;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:18px;padding:16px 18px;flex-wrap:wrap;">
          <div style="position:relative;width:108px;height:108px;flex-shrink:0;border-radius:18px;background:#FFFDF7;border:3px solid #1E1B18;box-shadow:0 4px 0 #1E1B18;display:flex;align-items:center;justify-content:center;transition:transform 0.2s ease;">
            <canvas id="oasis-pet-dash-canvas" width="80" height="80" style="width:88px;height:88px;image-rendering:pixelated;"></canvas>
            <span style="position:absolute;bottom:-9px;right:-9px;background:#FDE68A;border:2px solid #1E1B18;color:#1E1B18;font-size:12px;font-weight:900;padding:2px 9px;border-radius:999px;">Lv.${quota.level}</span>
          </div>
          <div style="flex:1;min-width:220px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span style="font-size:20px;font-weight:900;color:#1E1B18;">${escHtml(petObj.emoji || '🐾')} ${escHtml(petObj.name || '守护灵宠')}</span>
              <span id="oasis-pet-dash-affection" style="font-size:12.5px;font-weight:900;padding:2px 10px;border-radius:999px;background:#FBCFE8;border:2px solid #1E1B18;color:#831843;">❤️ 好感 ${quota.affection}</span>
              <span style="font-size:12.5px;font-weight:900;padding:2px 10px;border-radius:999px;background:#DCFCE7;border:2px solid #1E1B18;color:#14532D;">⚡ 活力 ${quota.vitalityHoursLeft}h</span>
            </div>
            <div id="oasis-pet-dash-loc" style="font-size:13.5px;color:#0369A1;font-weight:900;margin-top:8px;">${escHtml(locText)}</div>
            <div style="font-size:13px;color:#3F3326;margin-top:5px;">专属绝招：<strong style="color:#B45309;">${escHtml(petObj.skillName || '👑 王者护田盾')}</strong></div>
            <div style="font-size:12.5px;color:#5A4634;margin-top:4px;line-height:1.45;">${escHtml(petObj.battleCry || '「本组菜园由我全天候看护！」')}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
              <span style="padding:4px 10px;border-radius:9px;background:#E0F2FE;border:1.5px solid #1E1B18;font-size:12px;font-weight:900;color:#075985;">⚡ 灵巧 ${speedStat}</span>
              <span style="padding:4px 10px;border-radius:9px;background:#DCFCE7;border:1.5px solid #1E1B18;font-size:12px;font-weight:900;color:#166534;">🛡️ 守护 ${guardStat}</span>
              <span style="padding:4px 10px;border-radius:9px;background:#FEF3C7;border:1.5px solid #1E1B18;font-size:12px;font-weight:900;color:#92400E;">🎒 采风 ${lootStat}</span>
            </div>
          </div>
        </div>

        <div id="oasis-pet-dash-notice" style="display:none;margin-top:14px;padding:11px 14px;border-radius:12px;background:#DCFCE7;border:2px solid #1E1B18;color:#14532D;font-size:13.5px;font-weight:900;"></div>

        <div style="margin-top:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;">
          <button type="button" data-pet-dash="summon-follow" style="padding:13px 14px;border-radius:14px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:${following ? '#7DD3FC' : '#E0F2FE'};color:#1E1B18;font-size:14px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            <span>👣 召唤跟随</span>${following ? '<span style="font-size:11.5px;padding:2px 7px;border-radius:999px;background:#1E1B18;color:#FFF8EA;">当前</span>' : ''}
          </button>
          <button type="button" data-pet-dash="send-guard" style="padding:13px 14px;border-radius:14px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:${!following ? '#86EFAC' : '#DCFCE7'};color:#1E1B18;font-size:14px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            <span>🛡️ 派回看田</span>${!following ? '<span style="font-size:11.5px;padding:2px 7px;border-radius:999px;background:#1E1B18;color:#FFF8EA;">当前</span>' : ''}
          </button>
          <button type="button" data-pet-dash="feed" style="padding:13px 14px;border-radius:14px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:#FBCFE8;color:#1E1B18;font-size:14px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            <span>🍖 投喂互动</span><span style="font-size:11.5px;color:#831843;font-weight:800;">+15好感 · 续满24h</span>
          </button>
          <button type="button" data-pet-dash="dispatch-visit" style="padding:13px 14px;border-radius:14px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:#FDE68A;color:#1E1B18;font-size:14px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;">
            <span>🐾 派去隔壁偷 Skill</span><span style="font-size:11.5px;color:#78350F;font-weight:800;">跨组采风</span>
          </button>
        </div>

        <div style="margin-top:16px;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:16px;padding:15px 16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
            <span style="font-size:14px;font-weight:900;color:#1E1B18;">📈 守护等级进度（5 → 10 → 15 → 20 ✨/天）</span>
            <span style="font-size:13px;font-weight:900;color:#15803D;">今日已守护：${quota.dailyGuardedToday} / ${quota.dailyGuardCap} ✨</span>
          </div>
          <div style="height:10px;border-radius:999px;background:#FFFDF7;overflow:hidden;margin-bottom:12px;border:2px solid #1E1B18;">
            <div style="width:${guardPct}%;height:100%;background:linear-gradient(90deg,#22C55E,#F59E0B);border-radius:999px;"></div>
          </div>
          <div style="display:flex;align-items:stretch;gap:9px;flex-wrap:wrap;">${tierStepsHtml}</div>
          <div style="margin-top:10px;display:flex;align-items:center;gap:10px;font-size:12.5px;color:#5A4634;font-weight:800;">
            <span>⚡ 24h守护活力条</span>
            <div style="flex:1;height:8px;border-radius:999px;background:#FFFDF7;border:1.5px solid #1E1B18;overflow:hidden;">
              <div style="width:${vitalityPct}%;height:100%;background:#0EA5E9;border-radius:999px;"></div>
            </div>
            <span style="font-weight:900;color:#0369A1;">${quota.vitalityHoursLeft}h / 24h</span>
          </div>
        </div>

        <div style="margin-top:14px;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:16px;padding:14px 16px;">
          <div style="font-size:14px;font-weight:900;color:#1E1B18;margin-bottom:9px;">📋 今日看田与采风日志</div>
          <div id="oasis-pet-dash-logs" style="display:flex;flex-direction:column;gap:7px;max-height:132px;overflow-y:auto;font-size:12.5px;line-height:1.5;color:#1E1B18;">
            ${logs.map(l => `<div style="padding:7px 11px;background:#FFFDF7;border-radius:10px;border:1.5px solid #D6C3A3;border-left:4px solid #D97706;font-weight:700;">${escHtml(l)}</div>`).join('')}
          </div>
        </div>

        <div style="margin-top:15px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:12px;border-top:2px solid #1E1B18;">
          <span style="font-size:12px;color:#5A4634;font-weight:700;">🐾 重新脑洞换宠自动继承 Lv.${quota.level} 守护等级与今日进度</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${global.OASIS_MVP_MODE === false ? '<button type="button" data-pet-dash="open-fusion" style="padding:8px 14px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#E9D5FF;color:#1E1B18;font-size:12.5px;font-weight:900;cursor:pointer;">🥚 灵宠融合孵蛋</button>' : ''}
            <button type="button" data-pet-dash="reforge" style="padding:8px 14px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FDE68A;color:#1E1B18;font-size:12.5px;font-weight:900;cursor:pointer;">🔥 去炼金炉换新灵宠</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(wrap);

    if (typeof window !== 'undefined') {
      dashboardEscListener = (ev) => {
        if (ev.key !== 'Escape') return;
        const modalEl = document.getElementById(DASHBOARD_MODAL_ID);
        if (!modalEl) {
          closePetDashboard();
          return;
        }
        const ae = document.activeElement;
        if (ae && modalEl.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable)) {
          ae.blur();
          ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        ev.preventDefault();
        ev.stopPropagation();
        closePetDashboard();
      };
      window.addEventListener('keydown', dashboardEscListener, true);
    }

    const cvs = wrap.querySelector('#oasis-pet-dash-canvas');
    const noticeEl = wrap.querySelector('#oasis-pet-dash-notice');
    const showDashNotice = (msg, isAmber = false) => {
      if (!noticeEl) return;
      noticeEl.style.display = 'block';
      noticeEl.style.background = isAmber ? '#FEF3C7' : '#DCFCE7';
      noticeEl.style.borderColor = '#1E1B18';
      noticeEl.style.color = isAmber ? '#78350F' : '#14532D';
      noticeEl.textContent = msg;
    };

    dashboardFrameTick = 0;
    drawPixelPetToCanvas(cvs, petObj, 0, false);
    dashboardAnimTimer = setInterval(() => {
      dashboardFrameTick = (dashboardFrameTick + 1) % 2;
      drawPixelPetToCanvas(cvs, petObj, dashboardFrameTick, false);
    }, 380);
    if (dashboardAnimTimer && typeof dashboardAnimTimer.unref === 'function') dashboardAnimTimer.unref();

    wrap.addEventListener('click', (ev) => {
      if (ev.target === wrap) {
        closePetDashboard();
        return;
      }
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-pet-dash]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-pet-dash');
      if (act === 'close') {
        closePetDashboard();
        return;
      }
      if (act === 'summon-follow') {
        setFollowPlayerMode(true, { ds, st, petObj });
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`👣【${petObj.name}】已召回到你身边贴身跟随啦！`);
        }
        openPetDashboard(opts);
        return;
      }
      if (act === 'send-guard') {
        setFollowPlayerMode(false, { ds, st, petObj });
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`🛡️【${petObj.name}】已回到本组菜园巡逻看田！`);
        }
        openPetDashboard(opts);
        return;
      }
      if (act === 'toggle-follow') {
        const nowFollow = toggleFollowPlayerMode({ ds, st, petObj });
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(nowFollow
            ? `👣【${petObj.name}】已召回到你身边跟随啦！`
            : `🛡️【${petObj.name}】已回到本组菜园巡逻看田！`);
        }
        openPetDashboard(opts);
        return;
      }
      if (act === 'feed') {
        const nextQ = feedPetVitalitySnack({ ds, st, petObj, affectionGain: 15 });
        if (cvs && cvs.parentElement) {
          cvs.parentElement.style.transform = 'scale(1.10)';
          setTimeout(() => { if (cvs.parentElement) cvs.parentElement.style.transform = 'scale(1)'; }, 220);
        }
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`🍖【${petObj.name}】美滋滋吃饱啦！好感度升至 ❤️${nextQ.affection}，24h守护干劲满满！`);
        }
        openPetDashboard(opts);
        return;
      }
      if (act === 'dispatch-visit') {
        if (isFollowingPlayerMode()) {
          setFollowPlayerMode(false, { ds, st, petObj });
        }
        const expRes = singleton.startExpedition('auto', { ds, st, petObj, byCommand: true, allowAlreadyStolen: true });
        if (expRes && expRes.ok) {
          const dName = (expRes.expedition && expRes.expedition.deptName) || expRes.deptName || '隔壁部门';
          const msg = expRes.alreadyRunning
            ? `🧭【${petObj.name}】已经在前往【${dName}】串门采风的路上啦！`
            : `🧭 已派【${petObj.name}】出发去【${dName}】串门采风寻宝！`;
          appendPetPatrolLog(msg, ds);
          if (ds && typeof ds.setLiveLog === 'function') ds.setLiveLog(msg);
          showDashNotice(msg, false);
        } else {
          showDashNotice('✨ 今天所有隔壁 Skill 基地都已采风完成啦，明天再来串门吧！', true);
        }
        return;
      }
      if (act === 'open-fusion') {
        closePetDashboard();
        if (global.OasisModules?.CreativeForgeSocial?.openPetFusionModal) {
          global.OasisModules.CreativeForgeSocial.openPetFusionModal();
        } else {
          showDashNotice('🥚 灵宠融合孵蛋巢正在预热中，去自家菜园右上角蛋巢也可直接打开！', true);
        }
        return;
      }
      if (act === 'reforge') {
        closePetDashboard();
        if (global.OasisDialogue && typeof global.OasisDialogue.openForgeDialogue === 'function') {
          global.OasisDialogue.openForgeDialogue({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet', mode: 'ai_pet' });
        } else if (global.OasisDialogue && typeof global.OasisDialogue.openForEntity === 'function') {
          global.OasisDialogue.openForEntity({ id: 'alchemy_anvil', kind: 'alchemy_anvil' }, { tab: 'ai_pet', mode: 'ai_pet' });
        }
      }
    });
    return true;
  }

  // --- Pokemon-Style Cross-Department Pet Guard Clash Modal (`⚔️ 护田灵宠交锋`) ---
  const CLASH_OVERLAY_ID = 'oasis-pet-clash-overlay';
  let clashInProgress = false;

  function resolveHpBarColor(hpPct) {
    if (hpPct > 50) return '#22c55e';
    if (hpPct > 25) return '#f59e0b';
    return '#ef4444';
  }

  function safeCopyClashText(text) {
    const str = String(text || '').trim();
    if (!str) return false;
    try {
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        global.navigator.clipboard.writeText(str).catch(() => {});
        return true;
      }
    } catch (_) {}
    try {
      if (typeof document !== 'undefined' && document.body) {
        const ta = document.createElement('textarea');
        ta.value = str;
        ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function launchCrossDeptPetClash(opts = {}) {
    const safeOpts = (opts && typeof opts === 'object') ? opts : {};
    const ds = safeOpts.ds || global.DioramaState || null;
    const st = (ds && (typeof ds.getState === 'function' ? ds.getState() : ds.state)) || null;
    const targetDeptId = String(safeOpts.targetDeptId || safeOpts.deptId || (st && st.activeNeighborDeptId) || 'dept_search');
    const deptMeta = DEFAULT_NEIGHBOR_DEPTS.find(d => d.id === targetDeptId) || DEFAULT_NEIGHBOR_DEPTS[1] || DEFAULT_NEIGHBOR_DEPTS[0];
    const targetDeptName = String(
      safeOpts.targetDeptName ||
      (safeOpts.deptName ? `${safeOpts.deptFlag || deptMeta.flag || '🌾'} ${safeOpts.deptName}` : `${deptMeta.flag} ${deptMeta.deptName}`)
    );
    const cropWork = safeOpts.cropWork || null;
    const cropTitle = cropWork && (cropWork.title || cropWork.name)
      ? String(cropWork.title || cropWork.name).trim()
      : `${deptMeta.deptName}精选共创作品`;
    const cropCopyPayload = cropWork
      ? `【${cropTitle}】${cropWork.summary || cropWork.prompt || cropWork.desc || `来自${targetDeptName}菜园`}`
      : `【${cropTitle}】来自 ${targetDeptName} 菜园采风灵感`;

    const applyClashStarlight = (won) => {
      const delta = won ? 20 : -10;
      const reason = won ? 'cross_dept_pet_clash' : 'cross_dept_pet_clash_loss';
      if (ds && typeof ds.addPoints === 'function') {
        try { ds.addPoints(delta, reason); } catch (_) {}
        if (st && typeof st.points === 'number' && st.points < 0) {
          st.points = 0;
        }
      } else if (st && typeof st.points === 'number') {
        st.points = Math.max(0, Math.round(st.points + delta));
      }
      return delta;
    };

    const myPet = st && st.customAiPet ? st.customAiPet : null;
    const quota = singleton.getGuardQuotaSummary({ ds, st, petObj: myPet });
    const guardians = getNeighborGuardianPets(targetDeptId, Date.now() / 1000) || [];
    const fallbackRosterItem = (DEPT_GUARDIAN_ROSTER && DEPT_GUARDIAN_ROSTER.dept_growth && DEPT_GUARDIAN_ROSTER.dept_growth[0]) || {
      id: 'guard_fallback',
      name: '护田小灵兽',
      emoji: '🛡️',
      level: 2,
      battleCry: '「站住！这片田归本灵兽罩着！」',
    };
    const rawDefender = safeOpts.defenderOverride || guardians[0] || {
      name: '增长噜噜王',
      emoji: '👑',
      level: 3,
      battleCry: '「站住！这片田归本大王罩着！」',
      petObj: buildGuardianPetInstance(fallbackRosterItem),
    };
    const defender = {
      name: String(rawDefender.name || '护田灵兽'),
      emoji: String(rawDefender.emoji || '🛡️'),
      level: Math.max(1, Math.floor(Number(rawDefender.level) || 2)),
      battleCry: String(rawDefender.battleCry || '「站住！这片田归本灵兽罩着！」'),
      petObj: rawDefender.petObj || buildGuardianPetInstance(fallbackRosterItem),
    };

    const attackerLv = myPet ? Math.max(1, Math.floor(Number(quota.level) || 1)) : 1;
    const powerDelta = (attackerLv + (myPet ? 0.65 : -0.25) + Math.random() * 1.15) - defender.level;
    const isNarrowWin = typeof safeOpts.forceOutcome === 'boolean'
      ? safeOpts.forceOutcome
      : (safeOpts.forceOutcome === 'win' ? true : (safeOpts.forceOutcome === 'loss' ? false : powerDelta >= -0.25));
    const starlightDelta = isNarrowWin ? 20 : -10;
    const winCopy = `⚔️ 切磋获胜！获得 +20✨（已顺手带回《${cropTitle}》灵感！）`;
    const lossCopy = '😅 切磋惜败！扣除 -10✨（给灵宠升级再战！）';
    const resultText = isNarrowWin ? winCopy : lossCopy;

    // Headless / non-DOM fallback
    if (typeof document === 'undefined' || !document.body) {
      applyClashStarlight(isNarrowWin);
      if (typeof safeOpts.onResolved === 'function') {
        try {
          safeOpts.onResolved({
            won: isNarrowWin,
            outcome: isNarrowWin ? 'win' : 'loss',
            starlightDelta,
            starlightEarned: isNarrowWin ? 20 : 0,
            starlightLost: isNarrowWin ? 0 : 10,
            message: resultText,
            defenderName: defender.name,
            cropTitle,
            cropWork,
          });
        } catch (_) {}
      }
      return true;
    }

    if (clashInProgress) {
      // Safety check: if overlay was somehow removed externally, recover cleanly instead of deadlocking!
      if (document.getElementById(CLASH_OVERLAY_ID)) return true;
      clashInProgress = false;
    }
    clashInProgress = true;

    let overlay = null;
    let spriteTimer = null;
    const turnTimers = [];
    let clashEscListener = null;

    const cleanupOnError = () => {
      if (spriteTimer) { clearInterval(spriteTimer); spriteTimer = null; }
      while (turnTimers.length) clearTimeout(turnTimers.pop());
      if (clashEscListener && typeof window !== 'undefined') {
        window.removeEventListener('keydown', clashEscListener, true);
        clashEscListener = null;
      }
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      const stale = document.getElementById(CLASH_OVERLAY_ID);
      if (stale && stale.parentNode) stale.parentNode.removeChild(stale);
      clashInProgress = false;
    };

    try {
      const empName = (st && (st.anonId || (st.employee && st.employee.name))) || '绿洲冒险家';
      const attackerPetObj = myPet || {
        name: `${empName}（亲自出阵）`,
        emoji: '🏃',
        level: 1,
        auraHex: '#38bdf8',
        skillName: '⚡ 敏捷采风闪步',
        pixelFrames: FALLBACK_16_FRAMES,
        palette: Object.assign({}, FALLBACK_16_PALETTE, { B: '#38bdf8', D: '#0284c7' }),
      };
      const attackerSkill = String(attackerPetObj.skillName || '✨ 星光冲刺连击').trim();
      const defenderSkill = String((defender.petObj && defender.petObj.skillName) || '🛡️ 部门护田金钟罩').trim();

      const atkMaxHp = 90 + attackerLv * 15;
      const defMaxHp = 90 + defender.level * 15;
      let atkHp = atkMaxHp;
      let defHp = defMaxHp;

      // Precompute deterministic 3-turn Pokemon-style damage steps
      const t1Dmg = Math.round(defMaxHp * (isNarrowWin ? 0.44 : 0.30));
      const t2Dmg = Math.round(atkMaxHp * (isNarrowWin ? 0.34 : 0.46));
      const t3DmgDef = isNarrowWin ? (defMaxHp - t1Dmg) : Math.round(defMaxHp * 0.18);
      const t3DmgAtk = isNarrowWin ? Math.round(atkMaxHp * 0.14) : Math.max(10, atkMaxHp - t2Dmg);

      const existing = document.getElementById(CLASH_OVERLAY_ID);
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

      const primaryBtnLabel = isNarrowWin ? '✨ 收下 +20✨ 继续逛' : '😅 知道了 (-10✨)';
      const primaryBtnBg = isNarrowWin ? '#86EFAC' : '#FECACA';
      const copyBtnLabel = isNarrowWin ? '📋 拷贝作品灵感并收下' : '📋 拷贝灵感回去研究';

      overlay = document.createElement('div');
      overlay.id = CLASH_OVERLAY_ID;
      overlay.style.cssText = 'position:fixed;inset:0;z-index:11200;background:rgba(30,27,24,0.60);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';
      overlay.innerHTML = `
        <div role="dialog" aria-label="跨部门护田灵宠交锋" style="width:min(620px,95vw);background:#FFF8EA;border:3px solid #1E1B18;border-radius:22px;box-shadow:0 10px 0 #1E1B18,0 26px 56px rgba(30,27,24,0.42);padding:20px 22px;color:#1E1B18;position:relative;overflow:hidden;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;flex-wrap:wrap;padding-bottom:10px;border-bottom:2.5px solid #1E1B18;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="font-size:19px;font-weight:900;color:#1E1B18;">⚔️ 守田灵宠切磋！</span>
              <span style="font-size:12.5px;font-weight:900;color:#1E1B18;background:#FDE68A;padding:4px 11px;border-radius:999px;border:2px solid #1E1B18;">📍 ${escHtml(targetDeptName)}${safeOpts.plotCode ? ' · ' + escHtml(safeOpts.plotCode) : ''}</span>
            </div>
            <button type="button" data-clash-act="close" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;color:#1E1B18;border-radius:9px;padding:5px 12px;font-size:13px;font-weight:900;cursor:pointer;">✕</button>
          </div>

          <div style="background:linear-gradient(180deg,#FEF3C7 0%,#DCFCE7 100%);border:2.5px solid #1E1B18;border-radius:16px;padding:16px 18px;display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;">
            <!-- Left: Attacker (Player's Pet) -->
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="background:#FFFDF7;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;border-radius:12px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-size:13.5px;font-weight:900;color:#075985;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(attackerPetObj.emoji || '🐾')} ${escHtml(attackerPetObj.name)}</span>
                  <span style="font-size:12px;font-weight:900;color:#1E1B18;background:#BAE6FD;padding:1px 6px;border-radius:999px;border:1.5px solid #1E1B18;flex-shrink:0;">Lv.${attackerLv}</span>
                </div>
                <div style="margin-top:6px;display:flex;align-items:center;gap:7px;">
                  <span style="font-size:11px;font-weight:900;color:#B45309;">HP</span>
                  <div style="flex:1;height:10px;background:#E7DEC8;border-radius:999px;overflow:hidden;border:1.5px solid #1E1B18;">
                    <div id="oasis-clash-atk-hpbar" style="width:100%;height:100%;background:#22c55e;border-radius:999px;transition:width 0.36s ease-out,background-color 0.3s ease;"></div>
                  </div>
                  <span id="oasis-clash-atk-hptxt" style="font-size:11.5px;font-weight:900;color:#1E1B18;min-width:54px;text-align:right;">${atkHp}/${atkMaxHp}</span>
                </div>
              </div>
              <div id="oasis-clash-left-wrap" style="display:flex;flex-direction:column;align-items:center;padding:6px 0;transition:transform 0.18s ease-out;">
                <canvas id="oasis-clash-left-cvs" width="76" height="76" style="width:82px;height:82px;image-rendering:pixelated;"></canvas>
                <div style="width:76px;height:12px;border-radius:999px;background:rgba(14,165,233,0.22);border:2px solid #1E1B18;margin-top:-6px;"></div>
              </div>
            </div>

            <!-- Center VS / Hit Callout -->
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;">
              <div id="oasis-clash-sparks" style="font-size:25px;font-weight:900;color:#B45309;text-align:center;transition:transform 0.16s ease;">⚡VS⚡</div>
              <div id="oasis-clash-turn-pill" style="font-size:12px;font-weight:900;color:#1E1B18;background:#FDE68A;border:2px solid #1E1B18;padding:3px 10px;border-radius:999px;">准备过招</div>
            </div>

            <!-- Right: Defender (Dept Guardian Pet) -->
            <div style="display:flex;flex-direction:column;gap:8px;">
              <div style="background:#FFFDF7;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;border-radius:12px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-size:13.5px;font-weight:900;color:#9A3412;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(defender.emoji || '🛡️')} ${escHtml(defender.name)}</span>
                  <span style="font-size:12px;font-weight:900;color:#1E1B18;background:#FDE68A;padding:1px 6px;border-radius:999px;border:1.5px solid #1E1B18;flex-shrink:0;">Lv.${defender.level}</span>
                </div>
                <div style="margin-top:6px;display:flex;align-items:center;gap:7px;">
                  <span style="font-size:11px;font-weight:900;color:#B45309;">HP</span>
                  <div style="flex:1;height:10px;background:#E7DEC8;border-radius:999px;overflow:hidden;border:1.5px solid #1E1B18;">
                    <div id="oasis-clash-def-hpbar" style="width:100%;height:100%;background:#22c55e;border-radius:999px;transition:width 0.36s ease-out,background-color 0.3s ease;"></div>
                  </div>
                  <span id="oasis-clash-def-hptxt" style="font-size:11.5px;font-weight:900;color:#1E1B18;min-width:54px;text-align:right;">${defHp}/${defMaxHp}</span>
                </div>
              </div>
              <div id="oasis-clash-right-wrap" style="display:flex;flex-direction:column;align-items:center;padding:6px 0;transition:transform 0.18s ease-out;">
                <canvas id="oasis-clash-right-cvs" width="76" height="76" style="width:82px;height:82px;image-rendering:pixelated;"></canvas>
                <div style="width:76px;height:12px;border-radius:999px;background:rgba(245,158,11,0.26);border:2px solid #1E1B18;margin-top:-6px;"></div>
              </div>
            </div>
          </div>

          <!-- Turn-by-Turn Move Log -->
          <div style="margin-top:14px;background:#FAF0DC;border:2.5px solid #1E1B18;border-radius:14px;padding:12px 14px;">
            <div style="font-size:12.5px;font-weight:900;color:#1E1B18;margin-bottom:8px;">📜 切磋播报（胜 +20✨ / 败 -10✨）</div>
            <div id="oasis-clash-log" style="display:flex;flex-direction:column;gap:6px;min-height:84px;max-height:128px;overflow-y:auto;font-size:13px;line-height:1.45;color:#1E1B18;font-weight:700;">
              <div style="padding:6px 10px;border-radius:8px;background:#FFFDF7;border:1.5px solid #D6C3A3;border-left:4px solid #D97706;">⚔️ 遭遇【${escHtml(targetDeptName)}】守田灵宠【${escHtml(defender.name)}】！目标 Skill：《${escHtml(cropTitle)}》</div>
            </div>
          </div>

          <!-- Outcome & Actions -->
          <div id="oasis-clash-outcome" style="margin-top:12px;padding:12px 14px;border-radius:12px;background:#FEF3C7;border:2.5px solid #1E1B18;text-align:center;font-size:14px;font-weight:900;color:#1E1B18;">
            ⚡ 回合交锋进行中，请稍候…
          </div>
          <div id="oasis-clash-actions" style="display:none;margin-top:12px;grid-template-columns:1fr 1fr;gap:10px;">
            <button type="button" data-clash-act="copy-claim" style="padding:11px 14px;border-radius:12px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:#BAE6FD;color:#1E1B18;font-size:13.5px;font-weight:900;cursor:pointer;">${copyBtnLabel}</button>
            <button type="button" data-clash-act="claim" style="padding:11px 14px;border-radius:12px;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:${primaryBtnBg};color:#1E1B18;font-size:13.5px;font-weight:900;cursor:pointer;">${primaryBtnLabel}</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const leftCvs = overlay.querySelector('#oasis-clash-left-cvs');
      const rightCvs = overlay.querySelector('#oasis-clash-right-cvs');
      const leftWrap = overlay.querySelector('#oasis-clash-left-wrap');
      const rightWrap = overlay.querySelector('#oasis-clash-right-wrap');
      const sparksEl = overlay.querySelector('#oasis-clash-sparks');
      const turnPillEl = overlay.querySelector('#oasis-clash-turn-pill');
      const logEl = overlay.querySelector('#oasis-clash-log');
      const outcomeEl = overlay.querySelector('#oasis-clash-outcome');
      const actionsEl = overlay.querySelector('#oasis-clash-actions');
      const atkHpBar = overlay.querySelector('#oasis-clash-atk-hpbar');
      const atkHpTxt = overlay.querySelector('#oasis-clash-atk-hptxt');
      const defHpBar = overlay.querySelector('#oasis-clash-def-hpbar');
      const defHpTxt = overlay.querySelector('#oasis-clash-def-hptxt');

      const safeDrawPet = (cvsEl, petData, frame, flip) => {
        try {
          if (cvsEl && petData) drawPixelPetToCanvas(cvsEl, petData, frame, flip);
        } catch (_) {}
      };
      safeDrawPet(leftCvs, attackerPetObj, 0, false);
      safeDrawPet(rightCvs, defender.petObj, 0, true);

      const updateHpBars = () => {
        const aPct = Math.max(0, Math.min(100, Math.round((atkHp / atkMaxHp) * 100)));
        const dPct = Math.max(0, Math.min(100, Math.round((defHp / defMaxHp) * 100)));
        if (atkHpBar) {
          atkHpBar.style.width = `${aPct}%`;
          atkHpBar.style.backgroundColor = resolveHpBarColor(aPct);
        }
        if (atkHpTxt) atkHpTxt.textContent = `${Math.max(0, atkHp)}/${atkMaxHp}`;
        if (defHpBar) {
          defHpBar.style.width = `${dPct}%`;
          defHpBar.style.backgroundColor = resolveHpBarColor(dPct);
        }
        if (defHpTxt) defHpTxt.textContent = `${Math.max(0, defHp)}/${defMaxHp}`;
      };

      const appendClashLog = (line, borderHex = '#0284C7') => {
        if (!logEl) return;
        const row = document.createElement('div');
        row.style.cssText = `padding:6px 10px;border-radius:8px;background:#FFFDF7;border:1.5px solid #D6C3A3;border-left:4px solid ${borderHex};color:#1E1B18;font-weight:700;`;
        row.textContent = line;
        logEl.appendChild(row);
        logEl.scrollTop = logEl.scrollHeight;
      };

      let settled = false;
      const finishClash = () => {
        if (settled) return;
        settled = true;
        applyClashStarlight(isNarrowWin);
        if (isNarrowWin && st && st.neighborDepts && st.neighborDepts[targetDeptId]) {
          st.neighborDepts[targetDeptId].stolen = true;
        }
        appendPetPatrolLog(
          isNarrowWin
            ? `⚔️ 去【${targetDeptName}】切磋【${defender.name}】获胜！获得 +20✨ 并偷学《${cropTitle}》！`
            : `😅 去【${targetDeptName}】切磋【${defender.name}】惜败，扣除 -10✨（给灵宠升级再战！）`,
          ds
        );
        if (ds && typeof ds.setLiveLog === 'function') {
          try { ds.setLiveLog(resultText); } catch (_) {}
        }
        if (ds && typeof ds.save === 'function') {
          try { ds.save(); } catch (_) {}
        }
        if (typeof safeOpts.onResolved === 'function') {
          try {
            safeOpts.onResolved({
              won: isNarrowWin,
              outcome: isNarrowWin ? 'win' : 'loss',
              starlightDelta,
              starlightEarned: isNarrowWin ? 20 : 0,
              starlightLost: isNarrowWin ? 0 : 10,
              message: resultText,
              defenderName: defender.name,
              cropTitle,
              cropWork,
            });
          } catch (_) {}
        }
        if (outcomeEl) {
          outcomeEl.style.background = isNarrowWin ? '#DCFCE7' : '#FEE2E2';
          outcomeEl.style.borderColor = '#1E1B18';
          outcomeEl.style.color = isNarrowWin ? '#14532D' : '#991B1B';
          outcomeEl.textContent = resultText;
        }
        if (sparksEl) {
          sparksEl.textContent = isNarrowWin ? '🏆+20✨' : '😅-10✨';
          sparksEl.style.color = isNarrowWin ? '#15803D' : '#DC2626';
        }
        if (turnPillEl) {
          turnPillEl.textContent = isNarrowWin ? '🎉 切磋获胜' : '😅 切磋惜败';
          turnPillEl.style.background = isNarrowWin ? '#86EFAC' : '#FECACA';
        }
        if (actionsEl) {
          actionsEl.style.display = 'grid';
        }
      };

      let animFrame = 0;
      spriteTimer = setInterval(() => {
        animFrame = (animFrame + 1) % 2;
        safeDrawPet(leftCvs, attackerPetObj, animFrame, false);
        safeDrawPet(rightCvs, defender.petObj, (animFrame + 1) % 2, true);
      }, 300);
      if (spriteTimer && typeof spriteTimer.unref === 'function') spriteTimer.unref();

      const scheduleTurn = (delayMs, fn) => {
        const id = setTimeout(() => {
          try { fn(); } catch (_) {}
        }, delayMs);
        if (id && typeof id.unref === 'function') id.unref();
        turnTimers.push(id);
      };

      // Turn 1: Attacker attacks Defender!
      scheduleTurn(360, () => {
        if (turnPillEl) turnPillEl.textContent = '第 1 回合';
        if (leftWrap) leftWrap.style.transform = 'translate(34px, -10px)';
        if (rightWrap) rightWrap.style.transform = 'translate(8px, 0px)';
        if (sparksEl) { sparksEl.style.transform = 'scale(1.25)'; sparksEl.textContent = '💥⚡💥'; }
        defHp = Math.max(0, defHp - t1Dmg);
        updateHpBars();
        appendClashLog(`▶ 回合1：我方【${attackerPetObj.name}】使出「${attackerSkill}」！对【${defender.name}】造成 -${t1Dmg} HP！`, '#38bdf8');
        scheduleTurn(220, () => {
          if (leftWrap) leftWrap.style.transform = 'translate(0, 0)';
          if (rightWrap) rightWrap.style.transform = 'translate(0, 0)';
          if (sparksEl) sparksEl.style.transform = 'scale(1)';
        });
      });

      // Turn 2: Defender counter-attacks!
      scheduleTurn(1020, () => {
        if (turnPillEl) turnPillEl.textContent = '第 2 回合';
        if (rightWrap) rightWrap.style.transform = 'translate(-34px, -10px)';
        if (leftWrap) leftWrap.style.transform = 'translate(-8px, 0px)';
        if (sparksEl) { sparksEl.style.transform = 'scale(1.25)'; sparksEl.textContent = '🛡️💥🛡️'; }
        atkHp = Math.max(0, atkHp - t2Dmg);
        updateHpBars();
        appendClashLog(`▶ 回合2：对方【${defender.name}】发动「${defenderSkill}」护田反击！我方 -${t2Dmg} HP！`, '#facc15');
        scheduleTurn(220, () => {
          if (leftWrap) leftWrap.style.transform = 'translate(0, 0)';
          if (rightWrap) rightWrap.style.transform = 'translate(0, 0)';
          if (sparksEl) sparksEl.style.transform = 'scale(1)';
        });
      });

      // Turn 3: Decisive Climax & Settlement!
      scheduleTurn(1700, () => {
        if (turnPillEl) turnPillEl.textContent = '终极回合';
        if (isNarrowWin) {
          if (leftWrap) leftWrap.style.transform = 'translate(38px, -12px)';
          if (rightWrap) rightWrap.style.transform = 'translate(12px, 4px)';
          defHp = Math.max(0, defHp - t3DmgDef);
          atkHp = Math.max(12, atkHp - t3DmgAtk);
          updateHpBars();
          appendClashLog(`▶ 回合3：【${attackerPetObj.name}】打出绝杀会心一击（-${t3DmgDef} HP）！⚔️ 切磋获胜！获得 +20✨，顺手带回《${cropTitle}》！`, '#34d399');
        } else {
          if (rightWrap) rightWrap.style.transform = 'translate(-36px, -10px)';
          if (leftWrap) leftWrap.style.transform = 'translate(-12px, 4px)';
          defHp = Math.max(16, defHp - t3DmgDef);
          atkHp = Math.max(0, atkHp - t3DmgAtk);
          updateHpBars();
          appendClashLog(`▶ 回合3：【${defender.name}】金钟罩稳守菜田（我方 -${t3DmgAtk} HP）！😅 切磋惜败！扣除 -10✨（给灵宠升级再战！）`, '#ef4444');
        }
        scheduleTurn(240, () => {
          if (leftWrap) leftWrap.style.transform = 'translate(0, 0)';
          if (rightWrap) rightWrap.style.transform = 'translate(0, 0)';
          finishClash();
        });
      });

      let closed = false;
      const closeAll = () => {
        if (closed) return;
        closed = true;
        if (spriteTimer) { clearInterval(spriteTimer); spriteTimer = null; }
        while (turnTimers.length) clearTimeout(turnTimers.pop());
        if (clashEscListener && typeof window !== 'undefined') {
          window.removeEventListener('keydown', clashEscListener, true);
          clashEscListener = null;
        }
        finishClash();
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        clashInProgress = false;
      };

      if (typeof window !== 'undefined') {
        clashEscListener = (ev) => {
          if (ev.key === 'Escape') {
            ev.preventDefault();
            ev.stopPropagation();
            closeAll();
          }
        };
        window.addEventListener('keydown', clashEscListener, true);
      }

      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay) {
          closeAll();
          return;
        }
        const btn = ev.target && ev.target.closest ? ev.target.closest('[data-clash-act]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-clash-act');
        if (act === 'copy-claim') {
          safeCopyClashText(cropCopyPayload);
          if (ds && typeof ds.setLiveLog === 'function') {
            try {
              ds.setLiveLog(isNarrowWin
                ? `📋 已复制《${cropTitle}》灵感并获得 +20✨！`
                : `📋 已复制《${cropTitle}》灵感回去研究（本次切磋 -10✨，升级灵宠再战！）`);
            } catch (_) {}
          }
          closeAll();
          return;
        }
        if (act === 'claim' || act === 'close') {
          closeAll();
        }
      });

      if (Number.isFinite(Number(safeOpts.autoCloseMs)) && Number(safeOpts.autoCloseMs) > 0) {
        scheduleTurn(Number(safeOpts.autoCloseMs), closeAll);
      }
      return true;
    } catch (_) {
      cleanupOnError();
      return false;
    }
  }

  const PetGardenAI = {
    NAME: MODULE_NAME,
    VERSION: MODULE_VERSION,
    version: MODULE_VERSION,
    GARDEN_ONLY_MAPS,
    PET_BALANCE_RULES,
    PET_GUARD_TIERS,
    VITALITY_DURATION_MS,
    ICONIC_PET_ARCHETYPES,
    resolveRecognizablePetVisuals,
    extractCleanPetNameFromPrompt,
    balancePetStatsFairly,
    sanitizePetObject,
    sanitizeCustomAiPetObject: sanitizePetObject,
    computePetTierFromUploads,
    getGuardQuotaSummary: (opts) => singleton.getGuardQuotaSummary(opts),
    feedVitalitySnack: (opts) => singleton.feedVitalitySnack(opts),
    onWorkUploaded: (opts) => singleton.onWorkUploaded(opts),
    recordDailyGuardedStarlight: (amt, opts) => singleton.recordDailyGuardedStarlight(amt, opts),
    setFollowPlayer: setFollowPlayerMode,
    toggleFollowPlayer: toggleFollowPlayerMode,
    isFollowingPlayer: isFollowingPlayerMode,
    drawPixelPetToCanvas,
    openPetDashboard,
    closePetDashboard,
    getNeighborGuardianPets,
    launchCrossDeptPetClash,
    createController,
    init(ctx = {}) {
      if (ctx.state) sharedDeps.getDS = () => ctx.state;
      if (ctx.economy) sharedDeps.economy = ctx.economy;
      const ds = ctx.state || global.DioramaState || null;
      if (ds && typeof ds.on === 'function' && !PetGardenAI._coopEventsBound) {
        PetGardenAI._coopEventsBound = true;
        const refreshIfDashOpen = () => {
          if (typeof document !== 'undefined' && document.getElementById(DASHBOARD_MODAL_ID)) {
            openPetDashboard();
          }
        };
        ds.on('coop:raidRecorded', refreshIfDashOpen);
        ds.on('coop:sharedPadsSynced', refreshIfDashOpen);
      }
      return PetGardenAI;
    },
    tick: (dt, t, ctxState) => singleton.tick(dt, t, ctxState),
    startExpedition: (deptId, opts) => singleton.startExpedition(deptId, opts),
    dispatchExpedition: (deptId, opts) => singleton.startExpedition(deptId, opts),
    triggerRaidDash: (payload) => singleton.triggerRaidDash(payload),
    getStatus: () => singleton.getStatus(),
    shouldShowOnMap: (mapId, activeDeptId, petObj) => singleton.shouldShowOnMap(mapId, activeDeptId, petObj),
    renderInWorkshop: (ctx, mapW, mapH, petObj, t, helpers) => singleton.renderInWorkshop(ctx, mapW, mapH, petObj, t, helpers),
    renderInNeighbor: (ctx, mapW, mapH, petObj, t, helpers) => singleton.renderInNeighbor(ctx, mapW, mapH, petObj, t, helpers),
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.PetGardenAI = PetGardenAI;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, PetGardenAI); } catch (_) {}
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = PetGardenAI;
})(typeof window !== 'undefined' ? window : globalThis);
