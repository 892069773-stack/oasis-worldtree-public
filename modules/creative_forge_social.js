/**
 * modules/creative_forge_social.js —
 *   1. 「🥚 双宠融合孵蛋巢」 (`openPetFusionModal`)
 *   2. 「👗 AI 服装与动漫形象工坊」 (`openAiFashionStudio`) — Material-ONLY, NEVER Starlight!
 *   3. 「🏆 穿搭颜值榜公牌」 (`openFashionLeaderboardModal`) — 3-Tier QQ-Speed Gold/Silver/Bronze Podium
 *   4. 「💌 绿洲好友审批浮窗与收件箱」 (`showFriendRequestToast`, `openFriendInbox`)
 *
 * Namespace: `window.OasisModules.CreativeForgeSocial`
 * Aesthetic: Warm Storybook Parchment Board + Crisp Black Border (`暖色主板➕黑边`)
 * - Background: #FFF9ED / #FAF3E3, Border: 2.5px solid #1E1B18, Shadow: 0 8px 0 #1E1B18
 * - Espresso Ink #1E1B18, Warm Amber / Terracotta / Emerald / Violet accents
 * - ZERO dark-black backgrounds, ZERO blur filters, ZERO cold jargon
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'CreativeForgeSocial';
  const MODULE_VERSION = '32.0.0-storybook-forge-social';
  const STYLE_ID = 'oasis-cfs-style';
  const MODAL_OVERLAY_ID = 'oasis-cfs-modal-overlay';
  const TOAST_HOST_ID = 'oasis-cfs-friend-toast-host';

  const STORAGE_PET_FUSION = 'oasis_pet_fusion_v1';
  const STORAGE_AI_OUTFITS = 'oasis_ai_custom_outfits_v1';
  const STORAGE_ANIME_SKINS = 'oasis_custom_anime_avatars_v1';
  const STORAGE_FASHION_PRAISE = 'oasis_fashion_praise_v1';
  const STORAGE_FRIEND_INBOX = 'oasis_friend_inbox_v1';
  const STORAGE_MAT_TRIAL_PACK = 'oasis_fashion_trial_mats_v1';
  const FETCH_TIMEOUT_MS = 3800;

  // --------------------------------------------------------------------------
  // Rarity & Trait Config for Dual-Pet Egg Fusion
  // --------------------------------------------------------------------------
  const RARITY_TIERS = Object.freeze({
    C: Object.freeze({
      rank: 'C',
      glowTitle: 'C · 翠绿微光',
      badgeText: 'C 级 · 翠绿新芽',
      eggShell: '#DCFCE7',
      eggSpot: '#2F9E68',
      auraColor: '#2F9E68',
      glowBg: '#E6F9EE',
      pillBg: '#DCFCE7',
      pillColor: '#166534',
      yieldBonus: 15,
      guardBonus: 18,
      weight: 28,
      alertText: '🌿 蛋壳透出柔和的翠绿微光，元气小灵宠正在伸懒腰！',
    }),
    B: Object.freeze({
      rank: 'B',
      glowTitle: 'B · 晴空蓝光',
      badgeText: 'B 级 · 晴空精灵',
      eggShell: '#E0F2FE',
      eggSpot: '#2B7BBB',
      auraColor: '#2B7BBB',
      glowBg: '#E6F4FE',
      pillBg: '#E0F2FE',
      pillColor: '#1D4E89',
      yieldBonus: 24,
      guardBonus: 26,
      weight: 30,
      alertText: '💙 晴空蓝光温柔闪烁，一只机灵的双属性灵宠即将破壳！',
    }),
    A: Object.freeze({
      rank: 'A',
      glowTitle: 'A · 紫罗兰星辉',
      badgeText: 'A 级 · 星辉灵兽',
      eggShell: '#EDE9FE',
      eggSpot: '#7C3AED',
      auraColor: '#7C3AED',
      glowBg: '#F1ECFE',
      pillBg: '#EDE9FE',
      pillColor: '#5B21B6',
      yieldBonus: 35,
      guardBonus: 40,
      weight: 22,
      alertText: '🔮 紫罗兰星辉环绕蛋巢！双倍稀有特质正在融合觉醒！',
    }),
    S: Object.freeze({
      rank: 'S',
      glowTitle: 'S · 炽阳金芒',
      badgeText: 'S 级 · 炽阳守护神',
      eggShell: '#FEF3C7',
      eggSpot: '#D97706',
      auraColor: '#D97706',
      glowBg: '#FFF4CC',
      pillBg: '#FDE68A',
      pillColor: '#92400E',
      yieldBonus: 44,
      guardBonus: 48,
      weight: 10,
      alertText: '☀️ 炽阳金芒照亮整座部门 Skill 基地！高阶稀世灵宠马上降临！',
    }),
    SR: Object.freeze({
      rank: 'SR',
      glowTitle: 'SR · 绯紫超凡星芒',
      badgeText: 'SR · 绯紫超凡灵兽',
      eggShell: '#F3E8FF',
      eggSpot: '#9333EA',
      auraColor: '#C084FC',
      glowBg: '#FAF5FF',
      pillBg: '#F3E8FF',
      pillColor: '#6B21A8',
      yieldBonus: 54,
      guardBonus: 58,
      weight: 4,
      alertText: '⚡ 绯紫超凡星芒破壳而出！战力高达 195 CP 的 SR 稀有灵宠降临！',
    }),
    SSR: Object.freeze({
      rank: 'SSR',
      glowTitle: 'SSR · 七彩流光大货预警！',
      badgeText: 'SSR · 七彩传说灵宠',
      eggShell: '#FFF9ED',
      eggSpot: '#D95338',
      auraColor: '#F59E0B',
      glowBg: '#FEF3C7',
      pillBg: '#FDE8E2',
      pillColor: '#9E2F1B',
      yieldBonus: 65,
      guardBonus: 70,
      weight: 0,
      alertText: '🌈 七彩流光大货预警！整片世界树都在共鸣，快点破壳迎接传说灵宠！',
    }),
  });

  // Curated Same-Dept Partner Pets (merged with live colleagues' pets!)
  const DEPT_PARTNER_PET_POOL = Object.freeze([
    {
      id: 'partner_citrus_capy',
      ownerName: '水豚阿呆 #089',
      name: '金柑小水豚',
      emoji: '🍊',
      species: 'capybara',
      traitLabel: '材料产出 +25%',
      auraHex: '#F59E0B',
      palette: { K: '#1E1B18', B: '#C98A4B', L: '#F4D4A4', C: '#F59E0B', G: '#2F9E68', W: '#FFFDF7' },
    },
    {
      id: 'partner_matcha_cat',
      ownerName: '三花猫小橘 #512',
      name: '抹茶布丁猫',
      emoji: '🐱',
      species: 'cat',
      traitLabel: '护田战力 +30%',
      auraHex: '#2F9E68',
      palette: { K: '#1E1B18', B: '#6BBF7E', L: '#DCFCE7', C: '#F59E0B', G: '#D95338', W: '#FFFDF7' },
    },
    {
      id: 'partner_star_shiba',
      ownerName: '柴犬旺财 #607',
      name: '星糖小柴犬',
      emoji: '🐕',
      species: 'shiba',
      traitLabel: '菜园采收速度 +28%',
      auraHex: '#D95338',
      palette: { K: '#1E1B18', B: '#E29044', L: '#FFF4DC', C: '#D95338', G: '#F59E0B', W: '#FFFDF7' },
    },
    {
      id: 'partner_cloud_dragon',
      ownerName: '小熊猫团子 #315',
      name: '软云小奶龙',
      emoji: '🐲',
      species: 'dragon',
      traitLabel: '双倍幸运掉落 +32%',
      auraHex: '#7C3AED',
      palette: { K: '#1E1B18', B: '#9B7EDE', L: '#EDE9FE', C: '#F59E0B', G: '#2F9E68', W: '#FFFDF7' },
    },
  ]);

  // Outfit Workshop Quick Inspiration Presets & Material Costs (ZERO Starlight!)
  const OUTFIT_RECIPES = Object.freeze({
    craftsman: Object.freeze({
      id: 'craftsman',
      label: '✨ 匠心手作款',
      scoreRange: '装扮值 +85 ~ +145',
      minScore: 85,
      maxScore: 145,
      cost: Object.freeze({ wood: 2, leaf: 2 }),
      costLabel: '🪵木头×2 · 🍃叶子×2',
    }),
    couture: Object.freeze({
      id: 'couture',
      label: '🌟 典藏高定款',
      scoreRange: '装扮值 +160 ~ +260',
      minScore: 160,
      maxScore: 260,
      cost: Object.freeze({ wood: 3, leaf: 3, dew: 2, amber: 1 }),
      costLabel: '🪵木头×3 · 🍃叶子×3 · 💧露水×2 · 💎紫水晶×1',
    }),
  });

  const ANIME_SKIN_COST = Object.freeze({ wood: 3, leaf: 2, dew: 2 });
  const ANIME_SKIN_COST_LABEL = '🪵木头×3 · 🍃叶子×2 · 💧露水×2';

  const OUTFIT_PROMPT_CHIPS = Object.freeze([
    '南洋复古刺绣机能外套',
    '赛博星光发光披风',
    '森系草莓茶会贝雷装',
    '狮城鎏金汉服轻甲',
    '暖阳针织小熊工装',
  ]);

  const ANIME_PROMPT_CHIPS = Object.freeze([
    '白发眼罩剑士',
    '红披风机械少年',
    '暖阳猫耳法师',
    '蓝发星海音游少女',
    '金瞳竹林小狐仙',
  ]);

  // Curated Podium Challengers (merged with real online players + your live score!)
  const SEED_PODIUM_ENTRIES = Object.freeze([
    {
      id: 'pod_seed_1',
      name: '小熊猫团子 #315',
      deptName: '狮城本地生态组',
      species: 'redpanda',
      outfitId: 'outfit_038',
      outfitName: '娘惹金丝刺绣礼服',
      score: 435,
      likes: 68,
    },
    {
      id: 'pod_seed_2',
      name: '三花猫年糕 #185',
      deptName: '前端图形互动组',
      species: 'cat',
      outfitId: 'outfit_019',
      outfitName: '青玉流云广袖汉服',
      score: 392,
      likes: 54,
    },
    {
      id: 'pod_seed_3',
      name: '水豚慢吞吞 #418',
      deptName: '多模态推理组',
      species: 'capybara',
      outfitId: 'outfit_055',
      outfitName: '星辰守望大法师袍',
      score: 368,
      likes: 47,
    },
    {
      id: 'pod_seed_4',
      name: '柴犬旺财 #607',
      deptName: '新加坡智能体组',
      species: 'shiba',
      outfitId: 'outfit_005',
      outfitName: '焦糖贝雷帽针织衫',
      score: 315,
      likes: 33,
    },
    {
      id: 'pod_seed_5',
      name: '水獭圆圆 #903',
      deptName: 'SG 清结算工程组',
      species: 'otter',
      outfitId: 'outfit_037',
      outfitName: '滨海湾椰林花衬衫',
      score: 286,
      likes: 25,
    },
  ]);

  // --------------------------------------------------------------------------
  // Internal State
  // --------------------------------------------------------------------------
  let initialized = false;
  let activeModal = null; // null | 'pet_fusion' | 'fashion_studio' | 'fashion_leaderboard' | 'friend_inbox'

  // Pet Fusion state
  let fusionState = {
    selectedPartnerId: DEPT_PARTNER_PET_POOL[0].id,
    egg: null, // { id, rarity, parentA, parentB, deptName, createdAt, readyAt, hatched, fusedPet }
    hatchedHistory: [],
    hatchingAnim: false,
  };
  let fusionTickTimer = null;
  let petPreviewAnimTimer = null;
  let petAnimFrame = 0;

  // Fashion Studio state
  let fashionTab = 'outfit'; // 'outfit' | 'anime'
  let outfitPrompt = '';
  let outfitSnippet = '';
  let outfitTier = 'craftsman';
  let outfitRefColors = null;
  let outfitRefFileName = '';
  let previewAngle = 0.22;
  let latestCraftedOutfit = null;
  let customOutfits = [];

  let animePrompt = '';
  let animeRefColors = null;
  let animeRefFileName = '';
  let animeFacingFlip = false;
  let latestAnimeSkin = null;
  let customAnimeSkins = [];
  let activeAnimeSkinId = null;

  // Leaderboard state
  let serverLeaderboard = [];
  let praisedTodayMap = {}; // { 'YYYY-MM-DD': { entryId: true } }
  let localLikesDelta = {};

  // Friend Inbox & Toast state
  let friendRequests = []; // { requestId, fromPeerId, fromName, species, role, deptName, message, createdAt, status }
  let acceptedFriendsLocal = [];
  let activeToastReq = null;
  let toastAutoHideTimer = null;
  let audioCtx = null;

  // --------------------------------------------------------------------------
  // Safe Helpers & Bridges
  // --------------------------------------------------------------------------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getDS() { return global.DioramaState || null; }
  function getWardrobe() { return global.DioramaWardrobe || null; }
  function getPetAI() { return (global.OasisModules && global.OasisModules.PetGardenAI) || null; }
  function getLiveCoop() { return (global.OasisModules && global.OasisModules.LiveCoop) || global.OasisCoop || null; }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function hashStr(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function speciesEmoji(sp) {
    const map = {
      otter: '🦦', capybara: '🦫', shiba: '🐕', redpanda: '🦊', cat: '🐱',
      bunny: '🐰', corgi: '🐶', goose: '🦢', nailong: '🐲', cloudspirit: '☁️',
      dragon: '🐲', puffer: '🐡',
    };
    return map[String(sp || '').toLowerCase()] || '🦦';
  }

  function getPlayerProfile() {
    const ds = getDS();
    const lc = getLiveCoop();
    const raw = (ds && (ds.raw || ds.state)) || {};
    const peerId = (lc && typeof lc.getMyPeerId === 'function' && lc.getMyPeerId()) || raw.peerId || 'local_player';
    const name = (lc && typeof lc.getMyAnonName === 'function' && lc.getMyAnonName())
      || raw.customNickname
      || raw.anonName
      || raw.playerName
      || '绿洲萌新伙伴';
    const species = (getWardrobe() && typeof getWardrobe().getPlayerAvatarSpecies === 'function' && getWardrobe().getPlayerAvatarSpecies())
      || raw.avatarSpecies || 'otter';
    const deptName = (lc && typeof lc.getMyDeptName === 'function' && lc.getMyDeptName())
      || (ds && typeof ds.getActiveWorkshopDept === 'function' && ds.getActiveWorkshopDept()?.name)
      || '新加坡智能体组';
    return { peerId, name, species, deptName };
  }

  function getPlayerMats() {
    const ds = getDS();
    const m = (ds && ds.state && ds.state.mats) || (ds && ds.raw && ds.raw.mats) || {};
    return {
      wood: Math.max(0, Math.floor(Number(m.wood) || 0)),
      leaf: Math.max(0, Math.floor(Number(m.leaf) || 0)),
      dew: Math.max(0, Math.floor(Number(m.dew) || 0)),
      amber: Math.max(0, Math.floor(Number(m.amber) || 0)),
    };
  }

  function canAffordMats(cost) {
    const cur = getPlayerMats();
    return Object.entries(cost || {}).every(([k, need]) => (cur[k] || 0) >= (Number(need) || 0));
  }

  function spendPlayerMats(cost) {
    if (!canAffordMats(cost)) return false;
    const ds = getDS();
    if (!ds || typeof ds.updateMats !== 'function') return true;
    const patch = {};
    Object.entries(cost || {}).forEach(([k, need]) => {
      const n = Math.max(0, Math.floor(Number(need) || 0));
      if (n > 0) patch[k] = -n;
    });
    const ok = ds.updateMats(patch);
    if (ok && typeof ds.saveNow === 'function') {
      try { ds.saveNow(); } catch (_) {}
    }
    return ok;
  }

  function canClaimTrialMatsToday() {
    try {
      return typeof localStorage === 'undefined' || localStorage.getItem(STORAGE_MAT_TRIAL_PACK) !== todayKey();
    } catch (_) {
      return false;
    }
  }

  function claimTrialMatsPack() {
    if (!canClaimTrialMatsToday()) return false;
    const ds = getDS();
    if (ds && typeof ds.updateMats === 'function') {
      ds.updateMats({ wood: 5, leaf: 5, dew: 4, amber: 2 });
      if (typeof ds.saveNow === 'function') { try { ds.saveNow(); } catch (_) {} }
      if (typeof ds.setLiveLog === 'function') {
        ds.setLiveLog('🌿 已领取今日工坊试衣材料包（🪵木头+5 · 🍃叶子+5 · 💧露水+4 · 💎紫水晶+2），零星光消耗直接开做！');
      }
    }
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_MAT_TRIAL_PACK, todayKey());
    } catch (_) {}
    playSfx('chime');
    renderActiveModal();
    return true;
  }

  function canCallApi() {
    const lc = getLiveCoop();
    if (lc && typeof lc.canUseBackendApi === 'function') {
      try { return Boolean(lc.canUseBackendApi()); } catch (_) {}
    }
    if (typeof location !== 'undefined' && /surge\.sh|github\.io|netlify\.app|vercel\.app/i.test(location.hostname || '')) {
      return false;
    }
    return typeof fetch === 'function';
  }

  function buildApiUrl(path) {
    const lc = getLiveCoop();
    if (lc && typeof lc.buildApiUrl === 'function') {
      try { return lc.buildApiUrl(path); } catch (_) {}
    }
    return path;
  }

  async function apiJson(method, path, body) {
    if (!canCallApi()) return { ok: false, offline: true };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, FETCH_TIMEOUT_MS) : null;
    try {
      const opts = { method: method || 'GET', signal: ctrl ? ctrl.signal : undefined };
      if (body && method !== 'GET') {
        opts.headers = { 'Content-Type': 'application/json' };
        opts.body = JSON.stringify(body);
      }
      const res = await fetch(buildApiUrl(path), opts);
      if (!res.ok) return { ok: false, status: res.status };
      const data = await res.json().catch(() => ({}));
      return { ok: true, data };
    } catch (_) {
      return { ok: false, offline: true };
    } finally {
      if (tid) clearTimeout(tid);
    }
  }

  function playSfx(kind) {
    try {
      const ds = getDS();
      if (ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) return;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime;

      const note = (freq, start, dur, type, vol) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = type || 'triangle';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(vol || 0.08, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      };

      if (kind === 'chime') {
        note(587.33, now, 0.11, 'triangle', 0.08);
        note(783.99, now + 0.08, 0.16, 'sine', 0.08);
      } else if (kind === 'hatch') {
        note(392, now, 0.09, 'triangle', 0.08);
        note(523.25, now + 0.1, 0.10, 'triangle', 0.08);
        note(659.25, now + 0.22, 0.14, 'triangle', 0.09);
        note(1046.5, now + 0.36, 0.38, 'sine', 0.11);
      } else if (kind === 'applause') {
        note(523.25, now, 0.09, 'sine', 0.08);
        note(659.25, now + 0.07, 0.09, 'sine', 0.08);
        note(783.99, now + 0.14, 0.18, 'triangle', 0.09);
      } else if (kind === 'toast') {
        note(659.25, now, 0.08, 'sine', 0.07);
        note(880, now + 0.09, 0.14, 'sine', 0.07);
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Persistence Load / Save
  // --------------------------------------------------------------------------
  function loadAllPersisted() {
    try {
      if (typeof localStorage === 'undefined') return;
      const pf = localStorage.getItem(STORAGE_PET_FUSION);
      if (pf) {
        const parsed = JSON.parse(pf);
        if (parsed && typeof parsed === 'object') {
          if (parsed.selectedPartnerId) fusionState.selectedPartnerId = parsed.selectedPartnerId;
          if (parsed.egg) fusionState.egg = parsed.egg;
          if (Array.isArray(parsed.hatchedHistory)) fusionState.hatchedHistory = parsed.hatchedHistory.slice(0, 16);
        }
      }
      const ao = localStorage.getItem(STORAGE_AI_OUTFITS);
      if (ao) {
        const arr = JSON.parse(ao);
        if (Array.isArray(arr)) customOutfits = arr.slice(0, 20);
      }
      const as = localStorage.getItem(STORAGE_ANIME_SKINS);
      if (as) {
        const parsed = JSON.parse(as);
        if (parsed && Array.isArray(parsed.skins)) {
          customAnimeSkins = parsed.skins.slice(0, 16);
          activeAnimeSkinId = parsed.activeId || null;
          const ds = getDS();
          if (activeAnimeSkinId && ds && ds.raw) {
            const found = customAnimeSkins.find(s => s.id === activeAnimeSkinId);
            if (found) ds.raw.customAnimeAvatar = found;
          }
        }
      }
      const fp = localStorage.getItem(STORAGE_FASHION_PRAISE);
      if (fp) {
        const parsed = JSON.parse(fp);
        if (parsed && typeof parsed === 'object') praisedTodayMap = parsed;
      }
      const fi = localStorage.getItem(STORAGE_FRIEND_INBOX);
      if (fi) {
        const parsed = JSON.parse(fi);
        if (parsed && typeof parsed === 'object') {
          if (Array.isArray(parsed.requests)) friendRequests = parsed.requests.slice(0, 30);
          if (Array.isArray(parsed.accepted)) acceptedFriendsLocal = parsed.accepted.slice(0, 50);
        }
      }
    } catch (_) {}
  }

  function saveFusionState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_PET_FUSION, JSON.stringify({
        selectedPartnerId: fusionState.selectedPartnerId,
        egg: fusionState.egg,
        hatchedHistory: fusionState.hatchedHistory.slice(0, 16),
      }));
    } catch (_) {}
  }

  function saveCustomOutfits() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_AI_OUTFITS, JSON.stringify(customOutfits.slice(0, 20)));
    } catch (_) {}
  }

  function saveAnimeSkins() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_ANIME_SKINS, JSON.stringify({
        activeId: activeAnimeSkinId,
        skins: customAnimeSkins.slice(0, 16),
      }));
    } catch (_) {}
  }

  function savePraiseState() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_FASHION_PRAISE, JSON.stringify(praisedTodayMap));
    } catch (_) {}
  }

  function saveFriendInbox() {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_FRIEND_INBOX, JSON.stringify({
        requests: friendRequests.slice(0, 30),
        accepted: acceptedFriendsLocal.slice(0, 50),
      }));
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Color Harmonization (Storybook Warm Pastel Palette) + Reference Image Sampler
  // --------------------------------------------------------------------------
  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      return {
        r: parseInt(clean[0] + clean[0], 16) || 217,
        g: parseInt(clean[1] + clean[1], 16) || 119,
        b: parseInt(clean[2] + clean[2], 16) || 6,
      };
    }
    if (clean.length === 6) {
      return {
        r: parseInt(clean.slice(0, 2), 16) || 217,
        g: parseInt(clean.slice(2, 4), 16) || 119,
        b: parseInt(clean.slice(4, 6), 16) || 6,
      };
    }
    return { r: 217, g: 119, b: 6 };
  }

  function rgbToHex(r, g, b) {
    const cl = v => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + [cl(r), cl(g), cl(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  // Gently pulls raw colors into our warm storybook palette (never neon-harsh or dead-black)
  function harmonizeStorybookHex(hex) {
    const { r, g, b } = hexToRgb(hex);
    // Warm parchment tint blend (16%) + safe brightness floor
    const wr = Math.max(48, Math.min(242, r * 0.84 + 255 * 0.16));
    const wg = Math.max(44, Math.min(238, g * 0.84 + 244 * 0.16));
    const wb = Math.max(40, Math.min(232, b * 0.84 + 224 * 0.16));
    return rgbToHex(wr, wg, wb);
  }

  function extractColorsFromImageFile(file, onDone) {
    if (!file || typeof FileReader === 'undefined' || typeof Image === 'undefined' || typeof document === 'undefined') {
      onDone(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          const cvs = document.createElement('canvas');
          cvs.width = 24;
          cvs.height = 24;
          const ctx = cvs.getContext('2d');
          ctx.drawImage(img, 0, 0, 24, 24);
          const data = ctx.getImageData(0, 0, 24, 24).data;
          let r1 = 0, g1 = 0, b1 = 0, n1 = 0;
          let r2 = 0, g2 = 0, b2 = 0, n2 = 0;
          for (let y = 0; y < 24; y++) {
            for (let x = 0; x < 24; x++) {
              const i = (y * 24 + x) * 4;
              if (data[i + 3] < 80) continue;
              if (y < 11) {
                r1 += data[i]; g1 += data[i + 1]; b1 += data[i + 2]; n1++;
              } else {
                r2 += data[i]; g2 += data[i + 1]; b2 += data[i + 2]; n2++;
              }
            }
          }
          const primary = harmonizeStorybookHex(n2 ? rgbToHex(r2 / n2, g2 / n2, b2 / n2) : '#D95338');
          const secondary = harmonizeStorybookHex(n1 ? rgbToHex(r1 / n1, g1 / n1, b1 / n1) : '#F59E0B');
          onDone({ primary, secondary, accent: '#F59E0B' });
        } catch (_) {
          onDone(null);
        }
      };
      img.onerror = () => onDone(null);
      img.src = reader.result;
    };
    reader.onerror = () => onDone(null);
    try { reader.readAsDataURL(file); } catch (_) { onDone(null); }
  }

  // --------------------------------------------------------------------------
  // 16×16 Crisp Storybook Pixel Sprite Synthesizers (Fused Pets & Anime Avatars)
  // --------------------------------------------------------------------------
  function drawPixelGridToCanvas(canvasEl, frames, palette, frameIdx = 0, flipX = false) {
    if (!canvasEl || typeof canvasEl.getContext !== 'function') return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const rows = (Array.isArray(frames) && frames.length)
      ? frames[Math.abs(Math.floor(frameIdx)) % frames.length]
      : [];
    if (!rows.length) return;
    const gridH = rows.length;
    const gridW = rows[0].length || 16;
    const cw = canvasEl.width || 96;
    const ch = canvasEl.height || 96;
    ctx.clearRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false;
    const pad = 4;
    const cell = Math.max(1, Math.floor(Math.min((cw - pad * 2) / gridW, (ch - pad * 2) / gridH)));
    const ox = Math.floor((cw - cell * gridW) / 2);
    const oy = Math.floor((ch - cell * gridH) / 2);

    // Crisp Espresso Ink Outline (#1E1B18)
    ctx.fillStyle = '#1E1B18';
    for (let r = 0; r < gridH; r++) {
      const line = String(rows[r] || '');
      for (let c = 0; c < gridW; c++) {
        const k = line[c];
        if (!k || k === '.' || k === ' ') continue;
        if (!palette[k]) continue;
        const dc = flipX ? (gridW - 1 - c) : c;
        const px = ox + dc * cell;
        const py = oy + r * cell;
        ctx.fillRect(px - 1, py, cell + 2, cell);
        ctx.fillRect(px, py - 1, cell, cell + 2);
      }
    }

    // Vibrant Storybook Pixel Fill
    for (let r = 0; r < gridH; r++) {
      const line = String(rows[r] || '');
      for (let c = 0; c < gridW; c++) {
        const k = line[c];
        if (!k || k === '.' || k === ' ') continue;
        const col = palette[k];
        if (!col) continue;
        ctx.fillStyle = col;
        const dc = flipX ? (gridW - 1 - c) : c;
        ctx.fillRect(ox + dc * cell, oy + r * cell, cell, cell);
      }
    }
  }

  function buildFusedPetPixelFrames(rarity, seed) {
    const crownRow = rarity === 'SSR'
      ? '....G..Y..G.....'
      : (rarity === 'S' ? '.....Y.Y.Y......' : (rarity === 'A' ? '......C.C.......' : '................'));
    const wing = (seed % 2 === 0);
    const f0 = [
      crownRow,
      '....BB....BB....',
      '...BBLB..BLBB...',
      '...BBBBBBBBBB...',
      '..BBBBBBBBBBBB..',
      '..BBKBBBBBBKBB..',
      '..BBWBBBBBBWBB..',
      '..BBBBPBBPBBBB..',
      wing ? '.CCBBBBLLBBBBCC.' : '..BBBBLLLLBBBB..',
      wing ? 'CCCBBBLLLLBBBCCC' : '..BBBBLLLLBBBB..',
      '..BBBBLLLLBBBB..',
      '...BBBBBBBBBB...',
      '...BB..BB..BB...',
      '...BB......BB...',
      '................',
      '................',
    ];
    const f1 = [
      '................',
      crownRow,
      '....BB....BB....',
      '...BBLB..BLBB...',
      '...BBBBBBBBBB...',
      '..BBBBBBBBBBBB..',
      '..BBKBBBBBBKBB..',
      '..BBWBBBBBBWBB..',
      '..BBBBPBBPBBBB..',
      wing ? 'CCCBBBBLLBBBBCCC' : '..BBBBLLLLBBBB..',
      wing ? '.CCBBBLLLLBBBCC.' : '..BBBBLLLLBBBB..',
      '...BBBBBBBBBB...',
      '....BB....BB....',
      '....BB....BB....',
      '................',
      '................',
    ];
    return [f0, f1];
  }

  function buildCustomAnimePixelSkin(promptText, refColors) {
    const text = String(promptText || '暖阳猫耳法师').trim();
    const h = hashStr(text);

    // Semantic hair, outfit, and accessory detection
    let hair = '#F5EFE6';
    if (/(白发|银发|雪|白毛)/i.test(text)) hair = '#F1F5F9';
    else if (/(蓝发|冰|星海|海蓝)/i.test(text)) hair = '#3B82F6';
    else if (/(红发|火焰|赤)/i.test(text)) hair = '#D95338';
    else if (/(粉发|樱|草莓)/i.test(text)) hair = '#F472B6';
    else if (/(金发|暖阳|太阳)/i.test(text)) hair = '#F59E0B';
    else if (/(紫发|幻梦)/i.test(text)) hair = '#8B5CF6';
    else if (/(黑发|暗影|墨)/i.test(text)) hair = '#3B342E';
    else if (refColors && refColors.secondary) hair = refColors.secondary;
    else {
      const hairPool = ['#F59E0B', '#D95338', '#3B82F6', '#F1F5F9', '#F472B6', '#7C3AED'];
      hair = hairPool[h % hairPool.length];
    }

    let coat = '#D95338';
    if (/(红披风|赤|红衣|火)/i.test(text)) coat = '#D95338';
    else if (/(蓝|星海|青)/i.test(text)) coat = '#2B7BBB';
    else if (/(绿|竹林|森|草)/i.test(text)) coat = '#2F9E68';
    else if (/(紫|法师|魔导)/i.test(text)) coat = '#7C3AED';
    else if (/(白|剑士|礼服)/i.test(text)) coat = '#5C4A38';
    else if (refColors && refColors.primary) coat = refColors.primary;
    else {
      const coatPool = ['#D95338', '#2B7BBB', '#2F9E68', '#7C3AED', '#B45309'];
      coat = coatPool[(h >> 3) % coatPool.length];
    }

    let accent = '#F59E0B';
    if (/(金瞳|金边|暖阳|皇冠)/i.test(text)) accent = '#F59E0B';
    else if (/(机甲|机械|赛博|音游)/i.test(text)) accent = '#38BDF8';
    else if (/(狐|樱|甜)/i.test(text)) accent = '#FB7185';
    else if (refColors && refColors.accent) accent = refColors.accent;

    const hasEyepatch = /(眼罩|独眼|海盗|剑士)/i.test(text);
    const hasCatEars = /(猫耳|狐|狼|兔耳|兽耳)/i.test(text);
    const hasWizardHat = /(法师|魔女|巫师|帽)/i.test(text);
    const hasCape = /(披风|斗篷|剑士|法师|侠)/i.test(text);
    const hasWeapon = /(剑士|剑|刀|机械|法师|法杖)/i.test(text);

    const skinColor = '#FFE4C4';
    const eyeColor = /(金瞳)/i.test(text) ? '#F59E0B' : (/(红瞳)/i.test(text) ? '#D95338' : '#2B7BBB');

    const palette = {
      K: '#1E1B18',
      H: harmonizeStorybookHex(hair),
      S: skinColor,
      E: eyeColor,
      C: harmonizeStorybookHex(coat),
      A: harmonizeStorybookHex(accent),
      W: '#FFFDF7',
      P: '#F59E8B',
      B: '#5C4A38',
    };

    // Build crisp 16×16 2-frame walking anime sprite!
    const top0 = hasWizardHat ? '......AAAA......' : (hasCatEars ? '...HH......HH...' : '................');
    const top1 = hasWizardHat ? '.....CCCCCC.....' : (hasCatEars ? '..HPHH....HHPH..' : '.....HHHHHH.....');
    const top2 = hasWizardHat ? '...CCCCCCCCCC...' : '...HHHHHHHHHH...';
    const eyeRow = hasEyepatch ? '...HSKKSSEWSH...' : '...HSWEWSWEWH...';
    const weaponMid = hasWeapon ? 'A' : '.';

    const f0 = [
      top0,
      top1,
      top2,
      '...HHHHHHHHHH...',
      '..HHSSSSSSSSHH..',
      eyeRow,
      '..HHSPSSSSPSHH..',
      '...HHSSSSSSHH...',
      hasCape ? '..CCCCCCCCCCCC..' : '....CCCCCCCC....',
      hasCape ? `.CCCAACCCCACCC${weaponMid}.` : `...CCCACCCACC${weaponMid}..`,
      hasCape ? `.CCCCCCCCCCCCC${weaponMid}.` : `...CCCCCCCCCC${weaponMid}..`,
      hasCape ? '..CCBBBBBBBBCC..' : '....BBBBBBBB....',
      '....BBB..BBB....',
      '....KK....KK....',
      '................',
      '................',
    ];

    const f1 = [
      '................',
      top0,
      top1,
      top2,
      '...HHHHHHHHHH...',
      '..HHSSSSSSSSHH..',
      eyeRow,
      '..HHSPSSSSPSHH..',
      '...HHSSSSSSHH...',
      hasCape ? '..CCCCCCCCCCCC..' : '....CCCCCCCC....',
      hasCape ? `.CCCAACCCCACCC${weaponMid}.` : `...CCCACCCACC${weaponMid}..`,
      hasCape ? `.CCCCCCCCCCCCC${weaponMid}.` : `...CCCCCCCCCC${weaponMid}..`,
      '.....BB..BB.....',
      '...KK......KK...',
      '................',
      '................',
    ];

    const title = text.length > 14 ? `${text.slice(0, 14)}…` : text;
    return {
      id: `anime_${Date.now()}_${h % 9999}`,
      name: title,
      prompt: text,
      createdAt: Date.now(),
      palette,
      frames: [f0, f1],
      prestigeBonus: 120 + (h % 65),
      tags: [
        hasCatEars ? '萌耳头饰' : (hasWizardHat ? '星辉礼帽' : '动漫发型'),
        hasEyepatch ? '帅气眼罩' : '灵动星瞳',
        hasCape ? '飘逸披风' : '元气常服',
      ],
    };
  }

  // --------------------------------------------------------------------------
  // Feature 1: Dual-Pet Egg Fusion Logic (`openPetFusionModal`)
  // --------------------------------------------------------------------------
  function getMyActivePetForFusion() {
    const ds = getDS();
    const rawPet = ds && typeof ds.getCustomAiPet === 'function' ? ds.getCustomAiPet() : null;
    if (rawPet) {
      return {
        id: rawPet.id || 'my_active_pet',
        ownerName: `${getPlayerProfile().name}（我）`,
        name: rawPet.name || '我的绿洲灵宠',
        emoji: rawPet.emoji || '🐾',
        species: rawPet.species || 'otter',
        traitLabel: rawPet.skillName || '菜园护航 +20%',
        auraHex: rawPet.auraHex || '#F59E0B',
        pixelFrames: rawPet.pixelFrames || null,
        palette: rawPet.palette || { K: '#1E1B18', B: '#E29044', L: '#FFF4DC', C: '#F59E0B', G: '#2F9E68', W: '#FFFDF7' },
        rawObj: rawPet,
      };
    }
    return {
      id: 'my_starter_pet',
      ownerName: `${getPlayerProfile().name}（我）`,
      name: '小绿暖阳柴',
      emoji: '🐶',
      species: 'corgi',
      traitLabel: '元气采收 +20%',
      auraHex: '#F59E0B',
      palette: { K: '#1E1B18', B: '#E8A54B', L: '#FFF4D6', C: '#D95338', G: '#2F9E68', W: '#FFFDF7' },
    };
  }

  function getDeptPartnerPets() {
    const lc = getLiveCoop();
    const me = getPlayerProfile();
    const list = [];
    const seen = new Set();

    // Real online colleagues' pets in same department first!
    if (lc && typeof lc.getOnlinePeersAll === 'function') {
      try {
        const peers = lc.getOnlinePeersAll() || [];
        peers.forEach(p => {
          if (!p || !p.peerId || p.peerId === me.peerId) return;
          const pet = p.customAiPet || p.pet || null;
          const pid = `live_pet_${p.peerId}`;
          if (seen.has(pid)) return;
          seen.add(pid);
          list.push({
            id: pid,
            ownerName: `${p.displayName || p.anonName || '同部门同事'}（在线）`,
            name: (pet && pet.name) || `${p.displayName || '同事'}的守护宠`,
            emoji: (pet && pet.emoji) || speciesEmoji(p.species),
            species: (pet && pet.species) || p.species || 'otter',
            traitLabel: (pet && pet.skillName) || '同组协同护田 +30%',
            auraHex: (pet && pet.auraHex) || '#2B7BBB',
            palette: (pet && pet.palette) || { K: '#1E1B18', B: '#3B82F6', L: '#DBEAFE', C: '#F59E0B', G: '#2F9E68', W: '#FFFDF7' },
            isOnlinePeer: true,
          });
        });
      } catch (_) {}
    }

    // Curated same-department companion pets
    DEPT_PARTNER_PET_POOL.forEach(p => {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        list.push({ ...p });
      }
    });
    return list;
  }

  function rollEggRarity(seedStr) {
    // Standard non-ticket rarity distribution: C (36%), B (30%), A (20%), S (10%), SR (4%)
    const pg = getPetAI();
    if (pg && typeof pg.rollNormalDiyPetRarity === 'function') {
      return pg.rollNormalDiyPetRarity(String(seedStr || '').length);
    }
    const r = Math.random() * 100;
    if (r < 36) return 'C';
    if (r < 66) return 'B';
    if (r < 86) return 'A';
    if (r < 96) return 'S';
    return 'SR';
  }

  // Pet DIY Forge & AI Chat state (Items 4 & 6)
  let petModalSubTab = 'diy'; // 'diy' | 'fusion'
  let diyCodeText = '';
  let diyFileName = 'pet_helper.py';
  let diyPromptText = '';
  let diyStatusMsg = '';
  let diyBusy = false;
  let cfsPetChatLog = [];
  let cfsPetChatBusy = false;

  function adoptDefaultPet(presetOpts = {}) {
    const pg = getPetAI();
    const ds = getDS();
    let adopted;
    if (pg && typeof pg.adoptDefaultPet === 'function') {
      adopted = pg.adoptDefaultPet(Object.assign({ name: '暖阳小柴', emoji: '🐕' }, presetOpts));
    } else {
      adopted = {
        id: 'pet_adopt_' + Date.now().toString(36),
        name: String(presetOpts.name || '暖阳小柴'),
        emoji: String(presetOpts.emoji || '🐕'),
        rarity: 'C',
        level: 1,
        exp: 0,
        directAdoption: true,
        skillName: '🌱 初心护苗冲撞',
      };
      if (ds && typeof ds.saveCustomAiPet === 'function') ds.saveCustomAiPet(adopted);
    }
    diyStatusMsg = `🌱 领养成功！已获得默认灵宠【C级 Lv.1 · ${adopted.name}】（投喂或上传Skill升至Lv.3即可战胜Lv.1 SR）！`;
    playSfx('chime');
    if (activeModal === 'pet_fusion') renderActiveModal();
    return adopted;
  }

  async function forgeNormalDiyPet(params = {}) {
    const codeText = String(params.codeText !== undefined ? params.codeText : diyCodeText).trim();
    const fileName = String(params.fileName || diyFileName || 'diy_pet.js').trim();
    const promptText = String(params.promptText !== undefined ? params.promptText : (diyPromptText || '闪电机械小猫')).trim();
    const pg = getPetAI();
    const ds = getDS();
    const gc = (global.OasisModules && global.OasisModules.GachaCinema) || null;

    let forged = null;
    if (gc && typeof gc.forgePetFromSourceCodeBridge === 'function') {
      forged = await gc.forgePetFromSourceCodeBridge({
        codeText,
        fileName,
        promptText,
        useLegendaryTicket: false,
      });
    } else if (global.DioramaAI && typeof global.DioramaAI.forgeCustomPetFromCode === 'function') {
      const res = await global.DioramaAI.forgeCustomPetFromCode({
        codeText,
        fileName,
        promptText,
        useLegendaryTicket: false,
      });
      const r = ['C', 'B', 'A', 'S', 'SR'].includes(String(res && res.rarity).toUpperCase())
        ? String(res.rarity).toUpperCase()
        : rollEggRarity(codeText);
      forged = Object.assign({}, res, { rarity: r, level: 1, exp: 0, directAdoption: false });
      if (pg && typeof pg.sanitizePetObject === 'function') forged = pg.sanitizePetObject(forged);
    } else {
      const r = rollEggRarity(codeText);
      forged = {
        id: 'pet_diy_' + Date.now().toString(36),
        name: promptText.slice(0, 14) || '自制小灵宠',
        emoji: '🐾',
        rarity: r,
        level: 1,
        exp: 0,
        directAdoption: false,
        skillName: '⚡ 源码守护连击',
      };
      if (pg && typeof pg.sanitizePetObject === 'function') forged = pg.sanitizePetObject(forged);
    }

    if (!['C', 'B', 'A', 'S', 'SR'].includes(forged.rarity)) {
      forged.rarity = rollEggRarity(codeText);
    }
    forged.level = 1;
    forged.directAdoption = false;

    if (ds && typeof ds.saveCustomAiPet === 'function') ds.saveCustomAiPet(forged);
    if (ds && typeof ds.addPetToRoster === 'function') ds.addPetToRoster(forged);
    playSfx('hatch');
    diyStatusMsg = `🎉 源码锻造完成！诞生【${forged.rarity}级 Lv.1 · ${forged.name}】！`;
    if (activeModal === 'pet_fusion') renderActiveModal();
    return forged;
  }

  async function sendCfsPetChat(rawText) {
    if (cfsPetChatBusy) return null;
    const txt = String(rawText || '').trim();
    if (!txt) return null;
    const ds = getDS();
    const pg = getPetAI();
    const myPetObj = (ds && typeof ds.getCustomAiPet === 'function' && ds.getCustomAiPet()) || {
      name: '小绿暖阳柴',
      emoji: '🐶',
      rarity: 'C',
      level: 1,
    };
    cfsPetChatBusy = true;
    cfsPetChatLog.push({ role: 'user', text: txt });
    renderActiveModal();
    let reply = '';
    try {
      if (pg && typeof pg.chatWithMyPet === 'function') {
        const res = await pg.chatWithMyPet(myPetObj, txt);
        reply = res && res.reply ? res.reply : '';
      } else if (global.DioramaAI && typeof global.DioramaAI.chatWithPersona === 'function') {
        const res = await global.DioramaAI.chatWithPersona({
          npcId: `pet_${myPetObj.id || 'default'}`,
          npcName: myPetObj.name || '灵宠',
          personaPrompt: myPetObj.personaPrompt || `你是玩家可爱的灵宠${myPetObj.name}，简短温暖回应主人。`,
          userText: txt,
          lang: 'zh',
        });
        reply = res && res.reply ? res.reply : '';
      }
    } catch (_) {}
    if (!reply) {
      reply = `${myPetObj.emoji || '🐾'}「收到啦主人！${myPetObj.name}会努力升级守护菜园的✨！」`;
    }
    cfsPetChatLog.push({ role: 'pet', name: myPetObj.name || '灵宠', emoji: myPetObj.emoji || '🐾', text: reply });
    if (cfsPetChatLog.length > 10) cfsPetChatLog = cfsPetChatLog.slice(-10);
    cfsPetChatBusy = false;
    if (activeModal === 'pet_fusion') renderActiveModal();
    return reply;
  }

  function startPetFusion() {
    const myPet = getMyActivePetForFusion();
    const partners = getDeptPartnerPets();
    const partner = partners.find(p => p.id === fusionState.selectedPartnerId) || partners[0];
    const me = getPlayerProfile();

    const rarity = rollEggRarity(`${myPet.name}_${partner.name}_${Date.now()}`);
    const eggId = `egg_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    const now = Date.now();
    const egg = {
      id: eggId,
      rarity,
      parentA: { name: myPet.name, emoji: myPet.emoji, ownerName: myPet.ownerName, traitLabel: myPet.traitLabel, palette: myPet.palette },
      parentB: { name: partner.name, emoji: partner.emoji, ownerName: partner.ownerName, traitLabel: partner.traitLabel, palette: partner.palette },
      deptName: me.deptName,
      createdAt: now,
      readyAt: now + 8000, // short 8-second cozy incubation (also instant-hatchable!)
      hatched: false,
      fusedPet: null,
    };

    fusionState.egg = egg;
    fusionState.hatchingAnim = false;
    saveFusionState();
    playSfx('chime');

    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      const tier = RARITY_TIERS[rarity] || RARITY_TIERS.A;
      ds.setLiveLog(`🥚 【${myPet.name}】×【${partner.name}】融合蛋已放入「${me.deptName}」菜园蛋巢！蛋壳正散发 ${tier.glowTitle}！`);
    }

    apiJson('POST', '/api/oasis/pet_fusion/create', {
      egg,
      peerId: me.peerId,
      deptName: me.deptName,
    }).then(res => {
      if (res.ok && res.data && res.data.egg) {
        applyPetFusionServerState(res.data);
      }
    });

    startFusionCountdownTick();
    renderActiveModal();
  }

  function hatchMysteryEgg() {
    const egg = fusionState.egg;
    if (!egg || egg.hatched || fusionState.hatchingAnim) return;

    fusionState.hatchingAnim = true;
    playSfx('hatch');
    renderActiveModal();

    setTimeout(() => {
      if (!fusionState.egg || fusionState.egg.id !== egg.id) return;
      const tier = RARITY_TIERS[egg.rarity] || RARITY_TIERS.A;
      const seed = hashStr(`${egg.parentA.name}_${egg.parentB.name}_${egg.id}`);

      // Blend parent names & palettes into an unforgettable fused pet!
      const prefixA = String(egg.parentA.name || '暖阳').slice(0, 2);
      const suffixB = String(egg.parentB.name || '灵宠').slice(-2);
      const rareTitle = egg.rarity === 'SSR' ? '七彩' : (egg.rarity === 'S' ? '炽阳' : (egg.rarity === 'A' ? '星辉' : '元气'));
      const fusedName = `${rareTitle}${prefixA}${suffixB}`.slice(0, 12);

      const palA = egg.parentA.palette || {};
      const palB = egg.parentB.palette || {};
      const fusedPalette = {
        K: '#1E1B18',
        B: harmonizeStorybookHex(palA.B || '#F59E0B'),
        L: harmonizeStorybookHex(palB.L || '#FEF3C7'),
        C: harmonizeStorybookHex(tier.auraColor),
        G: harmonizeStorybookHex(palB.B || '#2F9E68'),
        Y: '#FDE047',
        P: '#FB7185',
        W: '#FFFDF7',
      };

      const raidBonusMap = { C: 10, B: 14, A: 18, S: 24, SSR: 30 };
      const raidBonusPct = raidBonusMap[egg.rarity] || 18;
      const fusedPet = {
        id: `fused_pet_${Date.now()}`,
        name: fusedName,
        rarity: egg.rarity,
        rarityBadge: tier.badgeText,
        emoji: egg.rarity === 'SSR' ? '🌈' : (egg.rarity === 'S' ? '☀️' : (egg.rarity === 'A' ? '✨' : '🐾')),
        species: 'fused_spirit',
        auraHex: tier.auraColor,
        yieldBonusPct: tier.yieldBonus,
        guardBonusPct: tier.guardBonus,
        raidBonusPct,
        traits: [
          `🌿 材料产出 +${tier.yieldBonus}%`,
          `🐾 隔壁串门星光 +${raidBonusPct}%`,
        ],
        skillName: `双脉共鸣（串门星光+${raidBonusPct}% · 护田+${tier.guardBonus}%）`,
        lineage: `${egg.parentA.name} × ${egg.parentB.name}`,
        pixelFrames: buildFusedPetPixelFrames(egg.rarity, seed),
        palette: fusedPalette,
        hatchedAt: Date.now(),
      };

      egg.hatched = true;
      egg.fusedPet = fusedPet;
      fusionState.hatchingAnim = false;
      fusionState.hatchedHistory.unshift(fusedPet);
      fusionState.hatchedHistory = fusionState.hatchedHistory.slice(0, 16);
      saveFusionState();

      const ds = getDS();
      if (ds) {
        if (typeof ds.setLiveLog === 'function') {
          ds.setLiveLog(`🎉 咔嚓破壳！恭喜孵出【${egg.rarity} 级 · ${fusedPet.name}】（${fusedPet.traits.join(' + ')}）！`);
        }
        if (typeof ds.emit === 'function') {
          const px = (ds.raw && ds.raw.playerPos && ds.raw.playerPos.x) || 0.5;
          const py = (ds.raw && ds.raw.playerPos && ds.raw.playerPos.y) || 0.5;
          try {
            ds.emit('vfx:burst', {
              x: px,
              y: Math.max(0.16, py - 0.05),
              kind: 'fireworks',
              color: tier.auraColor,
              text: `🥚 孵出 ${egg.rarity} ${fusedPet.name}!`,
            });
          } catch (_) {}
        }
      }

      apiJson('POST', '/api/oasis/pet_fusion/hatch', {
        eggId: egg.id,
        rarity: egg.rarity,
        fusedPet,
        peerId: getPlayerProfile().peerId,
      });

      renderActiveModal();
    }, 920);
  }

  function equipFusedPet(petId) {
    const pet = (fusionState.egg && fusionState.egg.fusedPet && fusionState.egg.fusedPet.id === petId)
      ? fusionState.egg.fusedPet
      : fusionState.hatchedHistory.find(p => p.id === petId);
    if (!pet) return;
    const ds = getDS();
    const raidBonusMap = { C: 10, B: 14, A: 18, S: 24, SSR: 30 };
    const petRaidPct = Number(pet.raidBonusPct) || raidBonusMap[pet.rarity] || 18;
    const gachaPct = Number(ds?.raw?.activeGachaPet?.raidBonusPct) || 0;
    const bestRaidPct = Math.max(petRaidPct, gachaPct);
    if (ds && typeof ds.saveCustomAiPet === 'function') {
      ds.saveCustomAiPet({
        name: pet.name,
        species: pet.species || 'fused_spirit',
        emoji: pet.emoji || '🐾',
        auraHex: pet.auraHex || '#F59E0B',
        skillName: pet.skillName,
        pixelFrames: pet.pixelFrames,
        palette: pet.palette,
        rarity: pet.rarity,
        raidBonusPct: bestRaidPct,
      });
    }
    playSfx('chime');
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`🐾 已将融合灵宠【${pet.rarity} · ${pet.name}】设为当前出战伙伴，正在菜园巡逻守护中！`);
    }
    renderActiveModal();
  }

  function resetFusionNest() {
    fusionState.egg = null;
    fusionState.hatchingAnim = false;
    saveFusionState();
    renderActiveModal();
  }

  function startFusionCountdownTick() {
    if (fusionTickTimer) clearInterval(fusionTickTimer);
    fusionTickTimer = setInterval(() => {
      if (activeModal !== 'pet_fusion' || !fusionState.egg || fusionState.egg.hatched) {
        clearInterval(fusionTickTimer);
        fusionTickTimer = null;
        return;
      }
      const cdEl = typeof document !== 'undefined' && document.getElementById('ocfs-egg-countdown');
      const rem = Math.max(0, Math.ceil((fusionState.egg.readyAt - Date.now()) / 1000));
      if (cdEl) {
        cdEl.textContent = rem > 0 ? `蛋巢暖孵倒计时：${rem} 秒（也可立即破壳体验）` : '✨ 温度刚刚好！点击下方立刻破壳孵化！';
      }
      if (rem === 0) {
        clearInterval(fusionTickTimer);
        fusionTickTimer = null;
      }
    }, 500);
  }

  // --------------------------------------------------------------------------
  // Feature 2: AI Outfit & Anime Character Studio (Material-ONLY!)
  // --------------------------------------------------------------------------
  function synthesizeAiOutfitBlueprint(promptText, snippetText, tierId, refColors) {
    const tier = OUTFIT_RECIPES[tierId] || OUTFIT_RECIPES.craftsman;
    const text = `${promptText || ''} ${snippetText || ''}`.trim() || '南洋复古刺绣机能外套';
    const h = hashStr(`${text}_${tierId}_${Date.now()}`);

    // Map prompt semantics cleanly to real DioramaWardrobe parts!
    let headId = 'head_beret';
    if (/(机能|赛博|发光|未来|霓虹)/i.test(text)) headId = 'head_cyber_visor';
    else if (/(汉服|古风|仙|鎏金)/i.test(text)) headId = 'head_lotus_crown';
    else if (/(法师|巫师|星光|魔法)/i.test(text)) headId = 'head_wizard_hat';
    else if (/(森系|草莓|森林|茶会)/i.test(text)) headId = 'head_elf_wreath';
    else if (/(小熊|暖阳|针织|工装)/i.test(text)) headId = 'head_bear_hood';
    else if (/(南洋|狮城|胡姬|草帽)/i.test(text)) headId = 'head_straw_sunhat';
    else if (/(皇冠|王)/i.test(text)) headId = 'head_worldtree_crown';

    let topId = 'top_windbreaker';
    if (/(刺绣|南洋|娘惹)/i.test(text)) topId = 'top_nyonya_kebaya';
    else if (/(披风|赛博|发光|机能)/i.test(text)) topId = 'top_cyber_coat';
    else if (/(汉服|轻甲|侠)/i.test(text)) topId = 'top_hanfu_cross';
    else if (/(洛丽塔|茶会|裙|草莓)/i.test(text)) topId = 'top_ruqun_peach';
    else if (/(小熊|卫衣)/i.test(text)) topId = 'top_bear_hoodie';
    else if (/(针织|工装|暖阳)/i.test(text)) topId = 'top_denim_overalls';
    else if (/(法师|星)/i.test(text)) topId = 'top_wizard_robe';
    else if (/(森|叶)/i.test(text)) topId = 'top_leaf_mantle';

    let accId = 'acc_sparkle_wand';
    if (/(发光|赛博|机能)/i.test(text)) accId = 'acc_mech_wings';
    else if (/(汉服|南洋|折扇)/i.test(text)) accId = 'acc_folding_fan';
    else if (/(茶会|草莓|奶茶)/i.test(text)) accId = 'acc_boba_jumbo';
    else if (/(星光|鎏金|仙)/i.test(text)) accId = 'acc_worldtree_aura';
    else if (/(小熊|工装)/i.test(text)) accId = 'acc_tote_canvas';
    else if (/(狮城|咖啡|拉茶)/i.test(text)) accId = 'acc_iced_kopi';

    let dyeId = 'dye_amber';
    if (/(红|草莓|锦鲤|火)/i.test(text)) dyeId = 'dye_crimson';
    else if (/(蓝|海|星海)/i.test(text)) dyeId = 'dye_ocean';
    else if (/(绿|森|南洋|斑兰|翡翠)/i.test(text)) dyeId = 'dye_pandan';
    else if (/(紫|赛博|星光|幻梦)/i.test(text)) dyeId = 'dye_nebula';
    else if (/(粉|樱|洛丽塔|蜜桃)/i.test(text)) dyeId = 'dye_sakura';
    else if (/(白|月光|雪)/i.test(text)) dyeId = 'dye_moonwhite';
    else if (/(黑|暗|轻甲)/i.test(text)) dyeId = 'dye_obsidian';
    else if (/(金|暖阳|鎏金|复古)/i.test(text)) dyeId = 'dye_amber';

    // Check hex color pasted in snippet
    const hexMatch = text.match(/#[0-9a-fA-F]{3,6}/);
    const swatchHex = harmonizeStorybookHex((refColors && refColors.primary) || (hexMatch && hexMatch[0]) || '#D95338');
    const scoreSpan = Math.max(1, tier.maxScore - tier.minScore);
    const prestigeScore = tier.minScore + (h % (scoreSpan + 1));
    const cleanTitle = (promptText || '').trim().slice(0, 18) || '暖阳高定穿搭';

    return {
      id: `ai_outfit_${Date.now()}_${h % 999}`,
      name: cleanTitle,
      prompt: text.slice(0, 140),
      tierId: tier.id,
      tierLabel: tier.label,
      prestigeScore,
      swatchHex,
      parts: { headId, topId, accId, dyeId },
      createdAt: Date.now(),
    };
  }

  function handleCraftAiOutfit() {
    const tier = OUTFIT_RECIPES[outfitTier] || OUTFIT_RECIPES.craftsman;
    if (!canAffordMats(tier.cost)) {
      const ds = getDS();
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🌿 世界树材料还差一点点哦（需 ${tier.costLabel}）——点击上方「领取今日试衣材料包」或去世界树菜园采收即可，绝不花星光！`);
      }
      return;
    }

    spendPlayerMats(tier.cost);
    const crafted = synthesizeAiOutfitBlueprint(outfitPrompt || OUTFIT_PROMPT_CHIPS[0], outfitSnippet, outfitTier, outfitRefColors);
    latestCraftedOutfit = crafted;
    customOutfits.unshift(crafted);
    customOutfits = customOutfits.slice(0, 20);
    saveCustomOutfits();

    // Immediately equip onto player in DioramaWardrobe!
    equipCustomAiOutfit(crafted.id, { silent: true });
    playSfx('chime');

    const ds = getDS();
    if (ds) {
      if (typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`👗 AI 服装工坊裁制成功！已穿上【${crafted.name}】（装扮值 +${crafted.prestigeScore}），仅消耗世界树材料，零星光扣除！`);
      }
      if (typeof ds.emit === 'function') {
        try { ds.emit('fashion:customOutfitCrafted', { outfit: crafted }); } catch (_) {}
      }
    }

    apiJson('POST', '/api/oasis/fashion/craft', {
      type: 'outfit',
      outfit: crafted,
      peerId: getPlayerProfile().peerId,
    });

    renderActiveModal();
  }

  function equipCustomAiOutfit(outfitId, opts = {}) {
    const item = customOutfits.find(o => o.id === outfitId) || latestCraftedOutfit;
    if (!item) return;
    latestCraftedOutfit = item;

    const w = getWardrobe();
    if (w && typeof w.equipCustomCombo === 'function') {
      try { w.equipCustomCombo(item.parts, { silent: Boolean(opts.silent) }); } catch (_) {}
    }
    const ds = getDS();
    if (ds && ds.raw) {
      ds.raw.activeAiOutfit = { ...item };
      if (typeof ds.saveNow === 'function') { try { ds.saveNow(); } catch (_) {} }
      if (!opts.silent && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`👗 已换上高定作品【${item.name}】（装扮值 +${item.prestigeScore}），穿搭颜值榜名次已实时更新！`);
      }
    }
    if (!opts.silent) {
      playSfx('chime');
      renderActiveModal();
    }
  }

  function handleCraftAnimeAvatar() {
    if (!canAffordMats(ANIME_SKIN_COST)) {
      const ds = getDS();
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🌿 定制动漫形象需要 ${ANIME_SKIN_COST_LABEL}（绝不消耗星光！），先点上方「领取今日试衣材料包」吧！`);
      }
      return;
    }

    spendPlayerMats(ANIME_SKIN_COST);
    const skin = buildCustomAnimePixelSkin(animePrompt || ANIME_PROMPT_CHIPS[0], animeRefColors);
    latestAnimeSkin = skin;
    customAnimeSkins.unshift(skin);
    customAnimeSkins = customAnimeSkins.slice(0, 16);
    equipAnimeSkin(skin.id, { silent: true });
    playSfx('hatch');

    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(`🎭 AI 动漫形象【${skin.name}】绘本像素化完成并已装备！装扮值额外 +${skin.prestigeBonus}！`);
    }

    apiJson('POST', '/api/oasis/fashion/craft', {
      type: 'anime_avatar',
      skin,
      peerId: getPlayerProfile().peerId,
    });

    renderActiveModal();
  }

  function equipAnimeSkin(skinId, opts = {}) {
    const skin = customAnimeSkins.find(s => s.id === skinId) || latestAnimeSkin;
    if (!skin) return;
    latestAnimeSkin = skin;
    activeAnimeSkinId = skin.id;
    saveAnimeSkins();

    const ds = getDS();
    if (ds && ds.raw) {
      ds.raw.customAnimeAvatar = { ...skin };
      if (typeof ds.saveNow === 'function') { try { ds.saveNow(); } catch (_) {} }
      if (typeof ds.emit === 'function') {
        try { ds.emit('oasis:customAvatarUpdated', { skin }); } catch (_) {}
      }
      if (!opts.silent && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🎭 已切换为自定义动漫形象【${skin.name}】！`);
      }
    }
    if (!opts.silent) {
      playSfx('chime');
      renderActiveModal();
    }
  }

  function clearActiveAnimeSkin() {
    activeAnimeSkinId = null;
    saveAnimeSkins();
    const ds = getDS();
    if (ds && ds.raw) {
      ds.raw.customAnimeAvatar = null;
      if (typeof ds.saveNow === 'function') { try { ds.saveNow(); } catch (_) {} }
      if (typeof ds.setLiveLog === 'function') {
        ds.setLiveLog('🐾 已恢复为绿洲原住民萌宠形象，自定义动漫皮肤仍为你妥善保存在衣柜里！');
      }
    }
    renderActiveModal();
  }

  // --------------------------------------------------------------------------
  // Feature 3: Studio Fashion Top-3 Podium Board (`openFashionLeaderboardModal`)
  // --------------------------------------------------------------------------
  function computePlayerFashionScore() {
    const w = getWardrobe();
    const ds = getDS();
    let unlockedCount = 18;
    try {
      const ws = w && typeof w.getWardrobeState === 'function' ? w.getWardrobeState() : null;
      if (ws && Array.isArray(ws.unlockedOutfits)) unlockedCount = ws.unlockedOutfits.length;
    } catch (_) {}

    const baseScore = 180 + Math.min(120, Math.floor(unlockedCount * 1.4));
    const bestOutfitBonus = customOutfits.reduce((mx, o) => Math.max(mx, Number(o.prestigeScore) || 0), 0);
    const collectionBonus = Math.min(90, customOutfits.length * 18);
    const animeBonus = activeAnimeSkinId
      ? (Number((customAnimeSkins.find(s => s.id === activeAnimeSkinId) || {}).prestigeBonus) || 120)
      : (customAnimeSkins.length > 0 ? 45 : 0);
    const likesBonus = (Number(localLikesDelta.self) || 0) * 8;
    const total = baseScore + bestOutfitBonus + collectionBonus + animeBonus + likesBonus;

    let outfitName = '绿洲原版穿搭';
    if (ds && ds.raw && ds.raw.activeAiOutfit && ds.raw.activeAiOutfit.name) {
      outfitName = `✨ ${ds.raw.activeAiOutfit.name}`;
    } else if (w && typeof w.getEquippedOutfit === 'function') {
      try { outfitName = w.getEquippedOutfit()?.name || outfitName; } catch (_) {}
    }

    return {
      total,
      baseScore,
      bestOutfitBonus,
      collectionBonus,
      animeBonus,
      outfitName,
    };
  }

  function buildRankedFashionBoard() {
    const me = getPlayerProfile();
    const myScore = computePlayerFashionScore();
    const activeSkin = activeAnimeSkinId ? customAnimeSkins.find(s => s.id === activeAnimeSkinId) : null;
    const w = getWardrobe();
    const myOutfitState = (w && typeof w.getWardrobeState === 'function') ? w.getWardrobeState() : null;

    const entries = [];
    const seen = new Set();

    // Self entry
    entries.push({
      id: 'self',
      isSelf: true,
      name: `${me.name}（我）`,
      deptName: me.deptName,
      species: me.species,
      outfitState: myOutfitState,
      outfitName: myScore.outfitName,
      animeSkin: activeSkin,
      score: myScore.total,
      likes: 16 + (Number(localLikesDelta.self) || 0),
    });
    seen.add(me.peerId);

    // Server entries if fetched
    serverLeaderboard.forEach(item => {
      if (!item || !item.id || seen.has(item.id) || item.peerId === me.peerId) return;
      seen.add(item.id);
      entries.push({
        ...item,
        likes: (Number(item.likes) || 12) + (Number(localLikesDelta[item.id]) || 0),
      });
    });

    // Live online peers
    const lc = getLiveCoop();
    if (lc && typeof lc.getOnlinePeersAll === 'function') {
      try {
        (lc.getOnlinePeersAll() || []).forEach(p => {
          if (!p || !p.peerId || seen.has(p.peerId)) return;
          seen.add(p.peerId);
          const pid = `peer_${p.peerId}`;
          const h = hashStr(p.peerId);
          entries.push({
            id: pid,
            name: p.displayName || p.anonName || '在线伙伴',
            deptName: p.deptName || '绿洲大厅',
            species: p.species || 'otter',
            outfitId: p.outfitId || 'outfit_005',
            outfitName: p.outfitName || '绿洲潮搭精选',
            score: 265 + (h % 145),
            likes: 18 + (h % 35) + (Number(localLikesDelta[pid]) || 0),
          });
        });
      } catch (_) {}
    }

    // Seed challengers so Top-3 Podium is always lively and inspiring
    SEED_PODIUM_ENTRIES.forEach(s => {
      if (seen.has(s.id)) return;
      seen.add(s.id);
      entries.push({
        ...s,
        likes: s.likes + (Number(localLikesDelta[s.id]) || 0),
      });
    });

    entries.sort((a, b) => (b.score - a.score) || (b.likes - a.likes));
    return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
  }

  function hasPraisedEntryToday(entryId) {
    const tk = todayKey();
    return Boolean(praisedTodayMap[tk] && praisedTodayMap[tk][entryId]);
  }

  function handlePraisePodiumEntry(entryId) {
    if (!entryId || hasPraisedEntryToday(entryId)) return;
    const tk = todayKey();
    if (!praisedTodayMap[tk]) praisedTodayMap[tk] = {};
    const firstPraiseToday = !praisedTodayMap[tk].__dailyRewarded;
    praisedTodayMap[tk][entryId] = true;
    praisedTodayMap[tk].__dailyRewarded = true;
    localLikesDelta[entryId] = (Number(localLikesDelta[entryId]) || 0) + 1;
    savePraiseState();

    playSfx('applause');

    const ds = getDS();
    if (ds) {
      if (firstPraiseToday && typeof ds.addPoints === 'function') {
        try { ds.addPoints(5, 'fashion_podium_praise'); } catch (_) {}
      }
      if (typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(firstPraiseToday
          ? '👏 为穿搭颜值榜同事打Call成功！收获今日首次点赞礼 +5✨！'
          : '👏 打Call心意已送达！（每日点赞星光礼限领 1 次）');
      }
    }

    apiJson('POST', '/api/oasis/fashion/praise', {
      entryId,
      peerId: getPlayerProfile().peerId,
    });

    renderActiveModal();
  }

  // --------------------------------------------------------------------------
  // Feature 4: Friend Request Approval Toast & Inbox
  // --------------------------------------------------------------------------
  function normalizeFriendReq(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const fromPeerId = String(raw.fromPeerId || raw.peerId || raw.senderId || `peer_${Date.now()}`).trim();
    const requestId = String(raw.requestId || raw.id || `freq_${fromPeerId}_${Date.now()}`).trim();
    return {
      requestId,
      fromPeerId,
      fromName: String(raw.fromName || raw.nickname || raw.anonName || raw.name || '热心绿洲同事').slice(0, 32),
      species: String(raw.species || 'shiba'),
      role: String(raw.role || 'ProdBuilder'),
      deptName: String(raw.deptName || '新加坡智能体组'),
      message: String(raw.message || '').slice(0, 100),
      createdAt: Number(raw.createdAt) || Date.now(),
      status: raw.status || 'pending',
    };
  }

  function ingestFriendRequest(rawReq) {
    const req = normalizeFriendReq(rawReq);
    if (!req) return null;
    const idx = friendRequests.findIndex(r => r.requestId === req.requestId || (r.fromPeerId === req.fromPeerId && r.status === 'pending'));
    if (idx >= 0) {
      friendRequests[idx] = { ...friendRequests[idx], ...req };
    } else {
      friendRequests.unshift(req);
      friendRequests = friendRequests.slice(0, 30);
    }
    saveFriendInbox();
    return req;
  }

  function respondToFriendRequest(requestId, action) {
    const idx = friendRequests.findIndex(r => r.requestId === requestId);
    const req = idx >= 0 ? friendRequests[idx] : (activeToastReq && activeToastReq.requestId === requestId ? activeToastReq : null);
    if (!req) return;

    const accepted = action === 'accept';
    req.status = accepted ? 'accepted' : 'declined';
    if (idx >= 0) friendRequests[idx] = req;

    if (accepted) {
      if (!acceptedFriendsLocal.some(f => f.peerId === req.fromPeerId)) {
        acceptedFriendsLocal.unshift({
          peerId: req.fromPeerId,
          name: req.fromName,
          species: req.species,
          role: req.role,
          deptName: req.deptName,
          addedAt: Date.now(),
        });
      }
      // Sync with LiveCoop if available
      const lc = getLiveCoop();
      if (lc && typeof lc.addLiveFriend === 'function') {
        try { lc.addLiveFriend(req.fromPeerId); } catch (_) {}
      }
      playSfx('chime');
    }

    saveFriendInbox();

    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(
        accepted
          ? `✅ 已同意【${req.fromName}】的好友申请，你们现在是互加绿洲好友啦！可以随时邀TA进 Pizza 小队！`
          : `🙈 已暂缓【${req.fromName}】的好友申请。`
      );
    }

    apiJson('POST', '/api/oasis/friend/respond', {
      requestId: req.requestId,
      fromPeerId: req.fromPeerId,
      toPeerId: getPlayerProfile().peerId,
      action: accepted ? 'accept' : 'decline',
    });

    if (activeToastReq && activeToastReq.requestId === requestId) {
      dismissFriendRequestToast();
    }
    if (activeModal === 'friend_inbox') {
      renderActiveModal();
    }
  }

  function showFriendRequestToast(rawReq) {
    if (!initialized) init();
    const req = ingestFriendRequest(rawReq || {
      fromPeerId: `demo_peer_${Date.now() % 1000}`,
      fromName: '水豚阿呆 #089',
      species: 'capybara',
      role: 'Architect',
      deptName: 'GPD 搜索架构组',
      message: '一起去砖窑烤张 2.5× 披萨呀！',
    });
    if (!req || typeof document === 'undefined') return false;

    activeToastReq = req;
    ensureStyles();
    playSfx('toast');

    let host = document.getElementById(TOAST_HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = TOAST_HOST_ID;
      document.body.appendChild(host);
    }

    host.innerHTML = `
      <div class="ocfs-toast-card" role="alertdialog" aria-label="好友申请提醒">
        <div class="ocfs-toast-head">
          <span>💌 收到绿洲好友申请</span>
          <button type="button" class="ocfs-toast-x" data-ocfs-toast-close="1" title="收进收件箱">✕</button>
        </div>
        <div class="ocfs-toast-body">
          <div class="ocfs-toast-avatar">${speciesEmoji(req.species)}</div>
          <div style="min-width:0;flex:1">
            <div class="ocfs-toast-title">💌 ${esc(req.fromName)} 想加你为绿洲好友</div>
            <div class="ocfs-toast-sub">${esc(req.deptName)} · ${esc(req.role)}</div>
            ${req.message ? `<div class="ocfs-toast-msg">“${esc(req.message)}”</div>` : ''}
          </div>
        </div>
        <div class="ocfs-toast-actions">
          <button type="button" class="ocfs-btn sm emerald" style="flex:1" data-ocfs-req-act="accept" data-ocfs-req-id="${esc(req.requestId)}">✅ 同意并互加</button>
          <button type="button" class="ocfs-btn sm" data-ocfs-req-act="decline" data-ocfs-req-id="${esc(req.requestId)}">🙈 暂不通过</button>
        </div>
      </div>
    `;

    host.onclick = (ev) => {
      const closeBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ocfs-toast-close]') : null;
      if (closeBtn) { dismissFriendRequestToast(); return; }
      const actBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ocfs-req-act]') : null;
      if (!actBtn) return;
      const act = actBtn.getAttribute('data-ocfs-req-act');
      const rid = actBtn.getAttribute('data-ocfs-req-id');
      respondToFriendRequest(rid, act);
    };

    if (toastAutoHideTimer) clearTimeout(toastAutoHideTimer);
    toastAutoHideTimer = setTimeout(() => {
      dismissFriendRequestToast();
    }, 24000);

    return true;
  }

  function dismissFriendRequestToast() {
    activeToastReq = null;
    if (toastAutoHideTimer) {
      clearTimeout(toastAutoHideTimer);
      toastAutoHideTimer = null;
    }
    if (typeof document !== 'undefined') {
      const host = document.getElementById(TOAST_HOST_ID);
      if (host) host.innerHTML = '';
    }
  }

  // --------------------------------------------------------------------------
  // Self-Injected Warm Storybook Parchment + Bold Black Border CSS
  // (ZERO blur filters, ZERO dark-black backgrounds!)
  // --------------------------------------------------------------------------
  function ensureStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
#${MODAL_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 10860;
  background: rgba(46, 34, 22, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  color: #1E1B18;
  box-sizing: border-box;
}
#${MODAL_OVERLAY_ID} *, #${MODAL_OVERLAY_ID} *::before, #${MODAL_OVERLAY_ID} *::after,
#${TOAST_HOST_ID} *, #${TOAST_HOST_ID} *::before, #${TOAST_HOST_ID} *::after {
  box-sizing: border-box;
}

.ocfs-board {
  width: min(1020px, 96vw);
  max-height: 92vh;
  background: #FFF9ED;
  border: 2.5px solid #1E1B18;
  border-radius: 22px;
  box-shadow: 0 8px 0 #1E1B18;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: ocfsPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1);
}
.ocfs-board.compact {
  width: min(760px, 95vw);
}
@keyframes ocfsPopIn {
  0% { opacity: 0; transform: translateY(12px) scale(0.96); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.ocfs-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 14px 20px;
  background: #FAF3E3;
  border-bottom: 2.5px solid #1E1B18;
  flex-shrink: 0;
}
.ocfs-header-left {
  display: flex;
  align-items: center;
  gap: 9px;
  flex-wrap: wrap;
}
.ocfs-title {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
  color: #1E1B18;
}
.ocfs-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background: #FEF3C7;
  color: #92400E;
  font-size: 12px;
  font-weight: 800;
}
.ocfs-pill.emerald { background: #DCFCE7; color: #166534; }
.ocfs-pill.terra { background: #FDE8E2; color: #9E2F1B; }
.ocfs-pill.violet { background: #EDE9FE; color: #5B21B6; }
.ocfs-pill.sky { background: #E0F2FE; color: #1D4E89; }
.ocfs-pill.cream { background: #FFFDF7; color: #5C4A38; }

.ocfs-body {
  padding: 18px 20px 20px;
  overflow-y: auto;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 15px;
  background: #FFF9ED;
}

.ocfs-two-col {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) minmax(360px, 1.15fr);
  gap: 16px;
}
@media (max-width: 820px) {
  .ocfs-two-col { grid-template-columns: 1fr; }
}

.ocfs-card {
  background: #FFFDF7;
  border: 2.5px solid #1E1B18;
  border-radius: 16px;
  box-shadow: 0 5px 0 #1E1B18;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.ocfs-card.warm { background: #FAF3E3; }

/* Tactile Buttons */
.ocfs-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 12px;
  border: 2.5px solid #1E1B18;
  background: #FFFDF7;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 4px 0 #1E1B18;
  transition: transform 0.1s ease, box-shadow 0.1s ease, background 0.14s ease;
  user-select: none;
}
.ocfs-btn:hover:not(:disabled) { background: #FEF3C7; }
.ocfs-btn:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 2px 0 #1E1B18; }
.ocfs-btn:disabled { opacity: 0.5; cursor: not-allowed; box-shadow: 0 2px 0 #1E1B18; }
.ocfs-btn.primary { background: #F59E0B; color: #1E1B18; }
.ocfs-btn.primary:hover:not(:disabled) { background: #FBBF24; }
.ocfs-btn.emerald { background: #2F9E68; color: #FFFDF7; }
.ocfs-btn.emerald:hover:not(:disabled) { background: #38B377; }
.ocfs-btn.terra { background: #D95338; color: #FFFDF7; }
.ocfs-btn.terra:hover:not(:disabled) { background: #E3644B; }
.ocfs-btn.violet { background: #7C3AED; color: #FFFDF7; }
.ocfs-btn.violet:hover:not(:disabled) { background: #8B5CF6; }
.ocfs-btn.sm { padding: 5px 10px; font-size: 12px; border-radius: 10px; box-shadow: 0 3px 0 #1E1B18; }
.ocfs-btn.close-btn { width: 36px; height: 36px; padding: 0; font-size: 17px; background: #FDE8E2; color: #9E2F1B; }

/* Inputs */
.ocfs-input, .ocfs-textarea {
  width: 100%;
  border: 2px solid #1E1B18;
  border-radius: 11px;
  background: #FFF9ED;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 600;
  padding: 9px 11px;
  font-family: inherit;
  outline: none;
}
.ocfs-input:focus, .ocfs-textarea:focus {
  background: #FFFDF7;
  box-shadow: 0 0 0 3px #FDE68A;
}

/* Tabs */
.ocfs-tabs {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}
.ocfs-tab {
  padding: 10px 14px;
  border-radius: 14px;
  border: 2.5px solid #1E1B18;
  background: #FAF3E3;
  color: #5C4A38;
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
}
.ocfs-tab.active {
  background: #F59E0B;
  color: #1E1B18;
  box-shadow: 0 4px 0 #1E1B18;
}

/* Material Pouch Bar */
.ocfs-pouch-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 14px;
  border-radius: 14px;
  border: 2.5px solid #1E1B18;
  background: #DCFCE7;
}
.ocfs-mat-chips {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
}
.ocfs-mat-chip {
  padding: 4px 10px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background: #FFFDF7;
  font-size: 12px;
  font-weight: 900;
  color: #1E1B18;
}

/* Pet Fusion Egg Nest Animations */
.ocfs-nest-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 18px 16px;
  border-radius: 18px;
  border: 2.5px solid #1E1B18;
  background: #FAF3E3;
  text-align: center;
  gap: 10px;
  position: relative;
}
.ocfs-egg-wrap {
  position: relative;
  width: 220px;
  height: 210px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ocfs-egg-pulse {
  transform-box: fill-box;
  transform-origin: 50% 80%;
  animation: ocfsEggPulse 1.8s ease-in-out infinite;
}
@keyframes ocfsEggPulse {
  0%, 100% { transform: scale(1) rotate(-1.5deg); }
  50% { transform: scale(1.05) rotate(1.5deg); }
}
.ocfs-egg-wobble-crack {
  transform-box: fill-box;
  transform-origin: 50% 80%;
  animation: ocfsEggCrackWobble 0.88s ease-in-out forwards;
}
@keyframes ocfsEggCrackWobble {
  0%   { transform: rotate(0deg) scale(1); }
  16%  { transform: rotate(-14deg) scale(1.05); }
  34%  { transform: rotate(15deg) scale(1.08); }
  52%  { transform: rotate(-17deg) scale(1.1); }
  72%  { transform: rotate(16deg) scale(1.13); }
  100% { transform: rotate(0deg) scale(1.22); opacity: 0.25; }
}
.ocfs-ssr-banner {
  padding: 7px 14px;
  border-radius: 999px;
  border: 2.5px solid #1E1B18;
  background: linear-gradient(90deg, #FDE68A, #FBCFE8, #BAE6FD, #BBF7D0, #FDE68A);
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
  animation: ocfsSsrBounce 1.1s ease-in-out infinite;
}
@keyframes ocfsSsrBounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

.ocfs-partner-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}
.ocfs-partner-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 12px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  cursor: pointer;
  text-align: left;
}
.ocfs-partner-item:hover { background: #FEF3C7; }
.ocfs-partner-item.active {
  background: #DCFCE7;
  box-shadow: 0 3px 0 #1E1B18;
}

/* Chips & Closet */
.ocfs-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ocfs-chip {
  padding: 5px 10px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  color: #1E1B18;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
}
.ocfs-chip:hover { background: #FDE68A; }

.ocfs-preview-box {
  background: #FAF3E3;
  border: 2.5px solid #1E1B18;
  border-radius: 16px;
  padding: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.ocfs-closet-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(165px, 1fr));
  gap: 8px;
  max-height: 170px;
  overflow-y: auto;
}
.ocfs-closet-item {
  padding: 8px 10px;
  border-radius: 12px;
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* 3-Tier Gold / Silver / Bronze Podium (QQ-Speed Style!) */
.ocfs-podium-stage {
  display: grid;
  grid-template-columns: 1fr 1.18fr 1fr;
  align-items: end;
  gap: 14px;
  padding: 18px 14px 8px;
  background: #FAF3E3;
  border: 2.5px solid #1E1B18;
  border-radius: 18px;
  box-shadow: 0 5px 0 #1E1B18;
}
@media (max-width: 720px) {
  .ocfs-podium-stage {
    grid-template-columns: 1fr;
    align-items: stretch;
  }
}
.ocfs-podium-col {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  text-align: center;
}
.ocfs-podium-avatar-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.ocfs-crown {
  font-size: 26px;
  line-height: 1;
  margin-bottom: -4px;
  z-index: 2;
}
.ocfs-podium-canvas {
  border-radius: 16px;
  border: 2.5px solid #1E1B18;
  background: #FFFDF7;
  box-shadow: 0 4px 0 #1E1B18;
}
.ocfs-pedestal {
  width: 100%;
  border: 2.5px solid #1E1B18;
  border-radius: 16px 16px 12px 12px;
  box-shadow: 0 5px 0 #1E1B18;
  padding: 12px 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.ocfs-pedestal.rank-1 {
  background: linear-gradient(180deg, #FDE68A 0%, #F59E0B 100%);
  min-height: 166px;
}
.ocfs-pedestal.rank-2 {
  background: linear-gradient(180deg, #F1F5F9 0%, #CBD5E1 100%);
  min-height: 142px;
}
.ocfs-pedestal.rank-3 {
  background: linear-gradient(180deg, #FCD5B5 0%, #D98A5C 100%);
  min-height: 126px;
}
.ocfs-rank-num {
  font-size: 20px;
  font-weight: 900;
  color: #1E1B18;
}
.ocfs-pod-name {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.ocfs-pod-outfit {
  font-size: 11px;
  font-weight: 800;
  color: #5C4A38;
  background: #FFFDF7;
  border: 1.5px solid #1E1B18;
  border-radius: 999px;
  padding: 2px 9px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ocfs-myrank-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 12px 15px;
  background: #FEF3C7;
  border: 2.5px solid #1E1B18;
  border-radius: 16px;
  box-shadow: 0 4px 0 #1E1B18;
}

/* Floating Friend Request Approval Toast (Warm Parchment + Black Border!) */
#${TOAST_HOST_ID} {
  position: fixed;
  top: 72px;
  right: 18px;
  z-index: 10940;
  width: min(360px, 92vw);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  pointer-events: none;
}
.ocfs-toast-card {
  pointer-events: auto;
  background: #FFF9ED;
  border: 2.5px solid #1E1B18;
  border-radius: 18px;
  box-shadow: 0 7px 0 #1E1B18;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: ocfsPopIn 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.ocfs-toast-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 900;
  color: #9E2F1B;
}
.ocfs-toast-x {
  border: 2px solid #1E1B18;
  background: #FAF3E3;
  color: #1E1B18;
  border-radius: 8px;
  width: 24px;
  height: 24px;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
}
.ocfs-toast-body {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ocfs-toast-avatar {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  border: 2px solid #1E1B18;
  background: #FEF3C7;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  flex-shrink: 0;
}
.ocfs-toast-title {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.ocfs-toast-sub {
  font-size: 11px;
  font-weight: 700;
  color: #5C4A38;
  margin-top: 2px;
}
.ocfs-toast-msg {
  font-size: 12px;
  color: #5C4A38;
  background: #FAF3E3;
  border: 1.5px solid #1E1B18;
  border-radius: 9px;
  padding: 4px 8px;
  margin-top: 5px;
}
.ocfs-toast-actions {
  display: flex;
  gap: 8px;
}
`;
    document.head.appendChild(style);
  }

  // --------------------------------------------------------------------------
  // SVG Illustrations (Cozy Woven Egg Nest + Glowing Rarity Egg!)
  // --------------------------------------------------------------------------
  function renderMysteryEggNestSvg(egg, isCracking) {
    const tier = RARITY_TIERS[egg.rarity] || RARITY_TIERS.A;
    const isSSR = egg.rarity === 'SSR';
    const eggCls = isCracking ? 'ocfs-egg-wobble-crack' : 'ocfs-egg-pulse';

    return `
      <svg viewBox="0 0 240 215" width="220" height="198" style="display:block;overflow:visible">
        <defs>
          <linearGradient id="ocfsSsrGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#FDE68A"/>
            <stop offset="32%" stop-color="#FBCFE8"/>
            <stop offset="66%" stop-color="#BAE6FD"/>
            <stop offset="100%" stop-color="#BBF7D0"/>
          </linearGradient>
        </defs>

        <!-- Rarity Aura Halo Behind Egg -->
        <circle cx="120" cy="100" r="76"
          fill="${isSSR ? 'url(#ocfsSsrGrad)' : tier.glowBg}"
          stroke="${tier.auraColor}" stroke-width="3.5" stroke-dasharray="9 6"/>
        <circle cx="120" cy="100" r="56"
          fill="none" stroke="${tier.auraColor}" stroke-width="2.5" opacity="0.7"/>

        <!-- Sparkle Stars around Aura -->
        <g fill="${tier.auraColor}" stroke="#1E1B18" stroke-width="1.5">
          <path d="M 48 56 L 51 64 L 59 67 L 51 70 L 48 78 L 45 70 L 37 67 L 45 64 Z"/>
          <path d="M 192 52 L 195 60 L 203 63 L 195 66 L 192 74 L 189 66 L 181 63 L 189 60 Z"/>
          ${isSSR || egg.rarity === 'S' ? `<path d="M 120 12 L 124 22 L 134 26 L 124 30 L 120 40 L 116 30 L 106 26 L 116 22 Z" fill="#FDE047"/>` : ''}
        </g>

        <!-- Back Rim of Woven Straw Nest -->
        <ellipse cx="120" cy="158" rx="84" ry="26" fill="#C98A4B" stroke="#1E1B18" stroke-width="3.2"/>
        <ellipse cx="120" cy="155" rx="68" ry="18" fill="#8C592B" stroke="#1E1B18" stroke-width="2.2"/>

        <!-- Glowing Speckled Mystery Egg -->
        <g class="${eggCls}">
          <path d="M 120 44 C 154 44 170 92 168 128 C 166 156 146 168 120 168 C 94 168 74 156 72 128 C 70 92 86 44 120 44 Z"
                fill="${isSSR ? 'url(#ocfsSsrGrad)' : tier.eggShell}" stroke="#1E1B18" stroke-width="3.5"/>
          <!-- Egg Spots -->
          <ellipse cx="98" cy="96" rx="11" ry="14" transform="rotate(-14 98 96)" fill="${tier.eggSpot}" opacity="0.72" stroke="#1E1B18" stroke-width="1.8"/>
          <circle cx="142" cy="114" r="10" fill="${tier.eggSpot}" opacity="0.72" stroke="#1E1B18" stroke-width="1.8"/>
          <circle cx="116" cy="134" r="8" fill="${tier.eggSpot}" opacity="0.65" stroke="#1E1B18" stroke-width="1.6"/>
          <ellipse cx="136" cy="76" rx="6" ry="9" transform="rotate(18 136 76)" fill="#FFFDF7" opacity="0.88"/>

          ${isCracking ? `
            <!-- Zigzag Eggshell Crack Lines -->
            <path d="M 76 112 L 98 102 L 114 118 L 132 98 L 148 116 L 166 106"
                  fill="none" stroke="#1E1B18" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M 114 118 L 122 142" fill="none" stroke="#1E1B18" stroke-width="3" stroke-linecap="round"/>
          ` : ''}
        </g>

        <!-- Front Woven Straw Basket & Tiny Wildflowers -->
        <path d="M 38 158 C 46 196 194 196 202 158 C 176 176 64 176 38 158 Z"
              fill="#DF9E57" stroke="#1E1B18" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M 56 172 Q 120 188 184 172" fill="none" stroke="#8C592B" stroke-width="2.5" stroke-dasharray="14 8"/>
        <circle cx="64" cy="166" r="6" fill="#FDE047" stroke="#1E1B18" stroke-width="1.8"/>
        <circle cx="178" cy="168" r="5.5" fill="#FB7185" stroke="#1E1B18" stroke-width="1.8"/>
        <path d="M 46 168 Q 36 152 48 144 Q 56 154 46 168 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
        <path d="M 192 168 Q 204 152 192 144 Q 184 154 192 168 Z" fill="#2F9E68" stroke="#1E1B18" stroke-width="2"/>
      </svg>
    `;
  }

  // --------------------------------------------------------------------------
  // Modal Body Builders
  // --------------------------------------------------------------------------
  function buildPetFusionModalHtml() {
    const me = getPlayerProfile();
    const myPet = getMyActivePetForFusion();
    const partners = getDeptPartnerPets();
    const selPartner = partners.find(p => p.id === fusionState.selectedPartnerId) || partners[0];
    const egg = fusionState.egg;

    let stageHtml = '';
    if (!egg) {
      stageHtml = `
        <div class="ocfs-two-col">
          <div class="ocfs-card warm">
            <div style="font-size:14px;font-weight:900">1️⃣ 选择两只同部门灵宠融合</div>
            <div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;margin-top:4px">
              <div class="ocfs-card" style="align-items:center;text-align:center;padding:12px 10px">
                <span class="ocfs-pill">我的出战宠</span>
                <canvas id="ocfs-pet-parent-a" width="84" height="84" style="image-rendering:pixelated"></canvas>
                <div style="font-size:14px;font-weight:900">${esc(myPet.emoji)} ${esc(myPet.name)}</div>
                <div style="font-size:11px;font-weight:700;color:#5C4A38">${esc(myPet.traitLabel)}</div>
              </div>
              <div style="font-size:24px;font-weight:900;color:#D95338">➕</div>
              <div class="ocfs-card" style="align-items:center;text-align:center;padding:12px 10px">
                <span class="ocfs-pill emerald">同组搭档宠</span>
                <canvas id="ocfs-pet-parent-b" width="84" height="84" style="image-rendering:pixelated"></canvas>
                <div style="font-size:14px;font-weight:900">${esc(selPartner.emoji)} ${esc(selPartner.name)}</div>
                <div style="font-size:11px;font-weight:700;color:#5C4A38">${esc(selPartner.traitLabel)}</div>
              </div>
            </div>
            <div style="font-size:12px;color:#5C4A38;line-height:1.5;background:#FFFDF7;border:2px solid #1E1B18;border-radius:12px;padding:9px 11px">
              🥚 融合后的神秘灵宠蛋会安放在 <b>「${esc(me.deptName)}」菜园角落的稻草蛋巢</b>！孵壳前的蛋壳光晕会悄悄剧透稀有度：
              <b>C 翠绿微光</b> · <b>B 晴空蓝光</b> · <b>A 紫罗兰星辉</b> · <b>S 炽阳金芒</b> · <b>SSR 七彩流光大货预警！</b>
            </div>
            <button type="button" class="ocfs-btn primary" style="width:100%;padding:12px;font-size:15px" data-ocfs-act="start-fusion">
              🥚 开始双宠融合 · 生成神秘灵宠蛋！
            </button>
          </div>

          <div class="ocfs-card">
            <div style="display:flex;align-items:center;justify-content:space-between">
              <span style="font-size:14px;font-weight:900">2️⃣ 挑选同部门同事的灵宠（${partners.length} 只可选）</span>
              <span class="ocfs-pill cream">${esc(me.deptName)}</span>
            </div>
            <div class="ocfs-partner-grid">
              ${partners.map(p => `
                <button type="button" class="ocfs-partner-item ${p.id === selPartner.id ? 'active' : ''}" data-ocfs-partner="${esc(p.id)}">
                  <span style="font-size:24px">${esc(p.emoji)}</span>
                  <div style="min-width:0;flex:1">
                    <div style="font-size:13px;font-weight:900;color:#1E1B18">${esc(p.name)}</div>
                    <div style="font-size:11px;color:#5C4A38">${esc(p.ownerName)}</div>
                    <div style="font-size:11px;font-weight:800;color:#2F9E68">${esc(p.traitLabel)}</div>
                  </div>
                </button>
              `).join('')}
            </div>
            ${fusionState.hatchedHistory.length ? `
              <div style="margin-top:6px;font-size:12px;font-weight:900;color:#5C4A38">🐣 我已孵出的融合灵宠图鉴（${fusionState.hatchedHistory.length}）</div>
              <div class="ocfs-closet-grid">
                ${fusionState.hatchedHistory.slice(0, 6).map(fp => `
                  <div class="ocfs-closet-item">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                      <span style="font-size:12px;font-weight:900">${esc(fp.emoji)} ${esc(fp.name)}</span>
                      <span class="ocfs-pill" style="padding:1px 7px;font-size:11px">${esc(fp.rarity)}</span>
                    </div>
                    <div style="font-size:11px;color:#5C4A38">${esc(fp.traits.join(' · '))}</div>
                    <button type="button" class="ocfs-btn sm emerald" style="margin-top:3px" data-ocfs-equip-pet="${esc(fp.id)}">🐾 设为出战</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    } else if (!egg.hatched) {
      const tier = RARITY_TIERS[egg.rarity] || RARITY_TIERS.A;
      const rem = Math.max(0, Math.ceil((egg.readyAt - Date.now()) / 1000));
      stageHtml = `
        <div class="ocfs-nest-stage">
          ${egg.rarity === 'SSR'
            ? `<div class="ocfs-ssr-banner">🌈 SSR 七彩流光大货预警！传说级灵宠正在敲壳！</div>`
            : `<span class="ocfs-pill" style="background:${tier.pillBg};color:${tier.pillColor};font-size:13px">✨ 蛋壳光晕预兆：${esc(tier.glowTitle)}</span>`
          }
          <div class="ocfs-egg-wrap">
            ${renderMysteryEggNestSvg(egg, fusionState.hatchingAnim)}
          </div>
          <div style="font-size:15px;font-weight:900;color:#1E1B18">
            🏡 安放于「${esc(egg.deptName)}」菜园蛋巢 · ${esc(egg.parentA.name)} × ${esc(egg.parentB.name)}
          </div>
          <div style="font-size:13px;font-weight:700;color:#5C4A38;max-width:520px">${esc(tier.alertText)}</div>
          <div id="ocfs-egg-countdown" style="font-size:12px;font-weight:800;color:#87725B">
            ${fusionState.hatchingAnim ? '💥 咔嚓咔嚓！蛋壳正在裂开……' : (rem > 0 ? `蛋巢暖孵倒计时：${rem} 秒（也可直接点击立即破壳）` : '✨ 温度刚刚好！点击下方立刻破壳孵化！')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:4px">
            <button type="button" class="ocfs-btn primary" style="padding:11px 22px;font-size:15px"
              data-ocfs-act="hatch-egg" ${fusionState.hatchingAnim ? 'disabled' : ''}>
              ✨ 破壳孵化！
            </button>
            <button type="button" class="ocfs-btn sm" data-ocfs-act="reset-nest" ${fusionState.hatchingAnim ? 'disabled' : ''}>
              换一对灵宠重孵
            </button>
          </div>
        </div>
      `;
    } else {
      const fp = egg.fusedPet;
      const tier = RARITY_TIERS[fp.rarity] || RARITY_TIERS.A;
      stageHtml = `
        <div class="ocfs-nest-stage">
          <span class="ocfs-pill" style="background:${tier.pillBg};color:${tier.pillColor};font-size:14px">
            🎉 破壳成功！${esc(tier.badgeText)}
          </span>
          <canvas id="ocfs-fused-pet-canvas" width="128" height="128"
            style="background:#FFFDF7;border:2.5px solid #1E1B18;border-radius:18px;box-shadow:0 5px 0 #1E1B18;image-rendering:pixelated"></canvas>
          <h3 style="margin:2px 0 0;font-size:22px;font-weight:900;color:#1E1B18">${esc(fp.emoji)} ${esc(fp.name)}</h3>
          <div style="font-size:12px;font-weight:800;color:#5C4A38">血脉传承：${esc(fp.lineage)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
            ${fp.traits.map(tr => `<span class="ocfs-pill emerald">${esc(tr)}</span>`).join('')}
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px">
            <button type="button" class="ocfs-btn emerald" style="padding:10px 18px;font-size:14px" data-ocfs-equip-pet="${esc(fp.id)}">
              🐾 设为当前出战灵宠
            </button>
            <button type="button" class="ocfs-btn primary" data-ocfs-act="reset-nest">
              🥚 再孵一颗新融合蛋
            </button>
          </div>
        </div>
      `;
    }

    const ds = getDS();
    const curPetObj = (ds && typeof ds.getCustomAiPet === 'function' && ds.getCustomAiPet()) || null;
    const curRarity = (curPetObj && curPetObj.rarity) || 'C';
    const curLv = (curPetObj && curPetObj.level) || 1;
    const diyStageHtml = `
      <div class="ocfs-two-col" style="margin-bottom:12px">
        <div class="ocfs-card warm">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:14px;font-weight:900">🌱 免费领养默认灵宠（固定 C级 Lv.1）</span>
            <span class="ocfs-pill emerald">0 消耗 · 升至Lv.3可赢1级SR</span>
          </div>
          <div style="font-size:12px;color:#5C4A38;line-height:1.45">
            新手直接免费领养的灵宠均为 <b>C级 Lv.1（基础战力 100 CP）</b>；通过投喂灵粮、上传原创 Skill 或护园切磋升到 <b>Lv.3（260 CP）</b> 即可稳稳击败 Lv.1 SR（195 CP）！
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ocfs-btn sm emerald" data-ocfs-act="adopt-default-c" data-pet-name="暖阳小柴" data-pet-emoji="🐕">🐕 领养默认 C级暖阳小柴</button>
            <button type="button" class="ocfs-btn sm" data-ocfs-act="adopt-default-c" data-pet-name="晨露小水豚" data-pet-emoji="🍊">🍊 领养默认 C级小水豚</button>
          </div>
          <div style="margin-top:6px;padding-top:8px;border-top:1.5px dashed #C8B698;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:12px;font-weight:800;color:#6B21A8">📜 想要保底 SR / SSR 佐助等专属神宠？</span>
            <button type="button" class="ocfs-btn sm violet" data-ocfs-act="open-legendary-forge">📜 去传说自制券锻造台</button>
          </div>
        </div>

        <div class="ocfs-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:14px;font-weight:900">🔥 普通 DIY 源码自制灵宠（随机 C~SR）</span>
            <span class="ocfs-pill">无需自制券 · C/B/A/S/SR</span>
          </div>
          <input type="text" id="ocfs-diy-pet-prompt" class="ocfs-input" maxlength="80"
            placeholder="输入角色/萌宠描述（如：闪电机械小猫 / 烈焰小火龙）" value="${esc(diyPromptText)}" />
          <textarea id="ocfs-diy-pet-code" class="ocfs-input" rows="2"
            placeholder="可选：粘贴任意源代码片段，代码越丰富越容易出高阶品质（C 36% / B 30% / A 20% / S 10% / SR 4%）">${esc(diyCodeText)}</textarea>
          <button type="button" class="ocfs-btn primary" style="width:100%" data-ocfs-act="forge-normal-diy" ${diyBusy ? 'disabled' : ''}>
            ${diyBusy ? '⚡ 正在编译锻造灵宠…' : '🔨 普通源码锻造灵宠（随机 C / B / A / S / SR）'}
          </button>
          ${diyStatusMsg ? `<div style="font-size:12px;font-weight:800;color:#166534">${esc(diyStatusMsg)}</div>` : ''}
        </div>
      </div>
    `;

    const petChatBoxHtml = `
      <div class="ocfs-card" style="margin-top:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <span style="font-size:14px;font-weight:900">💬 和我的灵宠聊天（AI）</span>
          <span class="ocfs-pill cream">${esc((curPetObj && curPetObj.emoji) || myPet.emoji)} ${esc((curPetObj && curPetObj.name) || myPet.name)} · ${esc(curRarity)} Lv.${curLv}</span>
        </div>
        <div id="ocfs-pet-chat-feed" style="display:flex;flex-direction:column;gap:6px;max-height:110px;overflow-y:auto;padding:8px 10px;background:#FAF3E3;border:1.5px solid #1E1B18;border-radius:10px;font-size:12.5px">
          ${cfsPetChatLog.length
            ? cfsPetChatLog.map(m => m.role === 'user'
                ? `<div style="align-self:flex-end;background:#DBEAFE;border:1.5px solid #1E1B18;padding:4px 9px;border-radius:9px;font-weight:800">🧑‍💻 我：${esc(m.text)}</div>`
                : `<div style="align-self:flex-start;background:#FFFDF7;border:1.5px solid #1E1B18;padding:4px 9px;border-radius:9px;font-weight:800">${esc(m.emoji || '🐾')} ${esc(m.name || '灵宠')}：${esc(m.text)}</div>`
              ).join('')
            : `<div style="color:#5C4A38;font-weight:700">${esc((curPetObj && curPetObj.emoji) || myPet.emoji)} ${esc((curPetObj && curPetObj.name) || myPet.name)}：主人好呀！和我聊聊天或者带我去菜园巡逻吧～</div>`
          }
        </div>
        <div style="display:flex;gap:8px">
          <input type="text" id="ocfs-pet-chat-input" class="ocfs-input" maxlength="120"
            placeholder="对你的灵宠说句话吧（支持中文输入法回车发送）…" style="flex:1" />
          <button type="button" class="ocfs-btn sm primary" data-ocfs-act="send-pet-chat" ${cfsPetChatBusy ? 'disabled' : ''}>
            ${cfsPetChatBusy ? '思考中…' : '发送'}
          </button>
        </div>
      </div>
    `;

    return `
      <div class="ocfs-header">
        <div class="ocfs-header-left">
          <h2 class="ocfs-title">🐾 灵宠领养 · 源码锻造 & 融合蛋巢</h2>
          <span class="ocfs-pill emerald">C / B / A / S / SR / SSR 阶梯</span>
          <span class="ocfs-pill terra">3级C 稳赢 1级SR</span>
        </div>
        <button type="button" class="ocfs-btn close-btn" data-ocfs-act="close">✕</button>
      </div>
      <div class="ocfs-body">
        <div class="ocfs-tabs" style="margin-bottom:10px">
          <button type="button" class="ocfs-tab ${petModalSubTab === 'diy' ? 'active' : ''}" data-ocfs-ptab="diy">🐾 免费领养 & 源码自制 (C~SR)</button>
          <button type="button" class="ocfs-tab ${petModalSubTab === 'fusion' ? 'active' : ''}" data-ocfs-ptab="fusion">🥚 双宠融合孵蛋巢</button>
        </div>
        ${petModalSubTab === 'diy' ? diyStageHtml : stageHtml}
        ${petChatBoxHtml}
      </div>
    `;
  }

  function buildFashionStudioModalHtml() {
    const mats = getPlayerMats();
    const myScore = computePlayerFashionScore();
    const recipe = OUTFIT_RECIPES[outfitTier] || OUTFIT_RECIPES.craftsman;
    const trialAvailable = canClaimTrialMatsToday();

    const pouchHtml = `
      <div class="ocfs-pouch-bar">
        <div class="ocfs-mat-chips">
          <span style="font-size:13px;font-weight:900;color:#166534">🌿 仅消耗世界树材料 · 绝不扣星光 ✨</span>
          <span class="ocfs-mat-chip">🪵 木头 ${mats.wood}</span>
          <span class="ocfs-mat-chip">🍃 叶子 ${mats.leaf}</span>
          <span class="ocfs-mat-chip">💧 露水 ${mats.dew}</span>
          <span class="ocfs-mat-chip">💎 紫水晶 ${mats.amber}</span>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          ${trialAvailable ? `<button type="button" class="ocfs-btn sm primary" data-ocfs-act="claim-trial-mats">🎁 领今日试衣材料包</button>` : ''}
          <button type="button" class="ocfs-btn sm" data-ocfs-act="open-podium">🏆 去穿搭榜（当前装扮值 ${myScore.total}）</button>
        </div>
      </div>
    `;

    let bodyGridHtml = '';
    if (fashionTab === 'outfit') {
      const afford = canAffordMats(recipe.cost);
      bodyGridHtml = `
        <div class="ocfs-two-col">
          <div class="ocfs-card">
            <div class="ocfs-preview-box">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
                <span class="ocfs-pill">👗 实时上身试穿台</span>
                <span class="ocfs-pill emerald">装扮值 ${myScore.total}</span>
              </div>
              <canvas id="ocfs-outfit-preview-canvas" width="200" height="210"
                style="border-radius:16px;border:2.5px solid #1E1B18;background:#FFFDF7"></canvas>
              <div style="display:flex;gap:8px">
                <button type="button" class="ocfs-btn sm" data-ocfs-act="spin-left">⟲ 左转</button>
                <button type="button" class="ocfs-btn sm" data-ocfs-act="spin-right">⟳ 右转</button>
              </div>
              ${latestCraftedOutfit ? `
                <div style="width:100%;background:#FEF3C7;border:2px solid #1E1B18;border-radius:12px;padding:8px 10px;text-align:center">
                  <div style="font-size:13px;font-weight:900">✨ 最新高定：${esc(latestCraftedOutfit.name)}</div>
                  <div style="font-size:12px;font-weight:800;color:#92400E">装扮值 +${latestCraftedOutfit.prestigeScore} · 已同步至我的衣橱</div>
                </div>
              ` : ''}
            </div>

            ${customOutfits.length ? `
              <div style="font-size:12px;font-weight:900;color:#5C4A38">🧥 我的工坊定制衣柜（${customOutfits.length} 件）</div>
              <div class="ocfs-closet-grid">
                ${customOutfits.slice(0, 6).map(o => `
                  <div class="ocfs-closet-item">
                    <div style="display:flex;align-items:center;gap:6px">
                      <span style="width:12px;height:12px;border-radius:50%;border:1.5px solid #1E1B18;background:${esc(o.swatchHex)};display:inline-block"></span>
                      <span style="font-size:12px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.name)}</span>
                    </div>
                    <div style="font-size:11px;font-weight:800;color:#92400E">装扮值 +${o.prestigeScore}</div>
                    <button type="button" class="ocfs-btn sm emerald" data-ocfs-wear-outfit="${esc(o.id)}">👗 立即换上</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <div class="ocfs-card warm">
            <div style="font-size:14px;font-weight:900">1️⃣ 写下你梦想中的穿搭灵感</div>
            <div class="ocfs-chip-row">
              ${OUTFIT_PROMPT_CHIPS.map(ch => `
                <button type="button" class="ocfs-chip" data-ocfs-outfit-chip="${esc(ch)}">${esc(ch)}</button>
              `).join('')}
            </div>
            <input type="text" id="ocfs-outfit-prompt" class="ocfs-input" maxlength="60"
              placeholder="例如：南洋复古刺绣机能外套 / 赛博星光发光披风" value="${esc(outfitPrompt)}" />
            <input type="text" id="ocfs-outfit-snippet" class="ocfs-input" maxlength="100"
              placeholder="可选：粘贴心仪色号（如 #D95338）或造型代码片段" value="${esc(outfitSnippet)}" />

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <label class="ocfs-btn sm" style="cursor:pointer">
                🖼️ 上传参考图自动取色${outfitRefFileName ? `（${esc(outfitRefFileName)}）` : ''}
                <input type="file" id="ocfs-outfit-ref-img" accept="image/*" style="display:none" />
              </label>
              ${outfitRefColors ? `
                <span class="ocfs-pill emerald">🎨 已调和绘本暖色
                  <i style="width:11px;height:11px;border-radius:50%;border:1.5px solid #1E1B18;background:${esc(outfitRefColors.primary)};display:inline-block"></i>
                </span>
              ` : ''}
            </div>

            <div style="font-size:14px;font-weight:900;margin-top:4px">2️⃣ 选择裁制档位（纯材料消耗）</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              ${Object.values(OUTFIT_RECIPES).map(rc => `
                <button type="button" class="ocfs-partner-item ${outfitTier === rc.id ? 'active' : ''}" data-ocfs-outfit-tier="${rc.id}">
                  <div style="width:100%">
                    <div style="font-size:13px;font-weight:900">${esc(rc.label)}</div>
                    <div style="font-size:11px;font-weight:800;color:#92400E;margin-top:2px">${esc(rc.scoreRange)}</div>
                    <div style="font-size:11px;color:#5C4A38;margin-top:3px">消耗：${esc(rc.costLabel)}</div>
                  </div>
                </button>
              `).join('')}
            </div>

            <button type="button" class="ocfs-btn primary" style="width:100%;padding:12px;font-size:15px;margin-top:4px"
              data-ocfs-act="craft-outfit" ${afford ? '' : 'disabled'}>
              🪡 开始绘本调和裁制并立即穿上！（消耗 ${esc(recipe.costLabel)}）
            </button>
            ${!afford ? `<div style="font-size:12px;font-weight:800;color:#9E2F1B;text-align:center">材料略显不足，点击上方「🎁 领今日试衣材料包」即可立刻裁制！</div>` : ''}
          </div>
        </div>
      `;
    } else {
      const affordSkin = canAffordMats(ANIME_SKIN_COST);
      const previewSkin = latestAnimeSkin || (activeAnimeSkinId && customAnimeSkins.find(s => s.id === activeAnimeSkinId)) || customAnimeSkins[0] || buildCustomAnimePixelSkin(animePrompt || ANIME_PROMPT_CHIPS[0], animeRefColors);
      bodyGridHtml = `
        <div class="ocfs-two-col">
          <div class="ocfs-card">
            <div class="ocfs-preview-box">
              <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
                <span class="ocfs-pill violet">🎭 16×16 绘本像素行走预览</span>
                <span class="ocfs-pill emerald">装扮值 +${previewSkin.prestigeBonus}</span>
              </div>
              <canvas id="ocfs-anime-preview-canvas" width="160" height="160"
                style="border-radius:16px;border:2.5px solid #1E1B18;background:#FFFDF7;image-rendering:pixelated"></canvas>
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
                <button type="button" class="ocfs-btn sm" data-ocfs-act="flip-anime">↔️ 切换朝向</button>
                ${activeAnimeSkinId ? `<button type="button" class="ocfs-btn sm" data-ocfs-act="clear-anime">🐾 切回原住民萌宠</button>` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">
                ${(previewSkin.tags || []).map(tg => `<span class="ocfs-pill cream">${esc(tg)}</span>`).join('')}
              </div>
            </div>

            ${customAnimeSkins.length ? `
              <div style="font-size:12px;font-weight:900;color:#5C4A38">🌟 我的动漫皮肤库（${customAnimeSkins.length} 套）</div>
              <div class="ocfs-closet-grid">
                ${customAnimeSkins.slice(0, 6).map(sk => `
                  <div class="ocfs-closet-item">
                    <div style="font-size:12px;font-weight:900">${esc(sk.name)}</div>
                    <div style="font-size:11px;color:#5B21B6;font-weight:800">装扮值 +${sk.prestigeBonus}</div>
                    <button type="button" class="ocfs-btn sm ${activeAnimeSkinId === sk.id ? 'emerald' : 'primary'}" data-ocfs-equip-anime="${esc(sk.id)}">
                      ${activeAnimeSkinId === sk.id ? '✅ 正在使用' : '🎭 立即变身'}
                    </button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>

          <div class="ocfs-card warm">
            <div style="font-size:14px;font-weight:900">1️⃣ 描述你喜欢的动漫 / 绘本角色形象</div>
            <div class="ocfs-chip-row">
              ${ANIME_PROMPT_CHIPS.map(ch => `
                <button type="button" class="ocfs-chip" data-ocfs-anime-chip="${esc(ch)}">${esc(ch)}</button>
              `).join('')}
            </div>
            <input type="text" id="ocfs-anime-prompt" class="ocfs-input" maxlength="60"
              placeholder="例如：白发眼罩剑士 / 红披风机械少年 / 暖阳猫耳法师" value="${esc(animePrompt)}" />

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <label class="ocfs-btn sm" style="cursor:pointer">
                🖼️ 上传参考角色图配色${animeRefFileName ? `（${esc(animeRefFileName)}）` : ''}
                <input type="file" id="ocfs-anime-ref-img" accept="image/*" style="display:none" />
              </label>
              ${animeRefColors ? `
                <span class="ocfs-pill violet">🎨 已提取角色暖调配色</span>
              ` : ''}
            </div>

            <div style="background:#FFFDF7;border:2px solid #1E1B18;border-radius:12px;padding:10px 12px;font-size:12px;color:#5C4A38;line-height:1.5">
              ✨ 系统会自动把你的描述或参考图调和为统一暖色绘本 16×16 像素画风，生成双帧行走小人，装备后立刻在穿搭榜与个人档案展示！
              <br/><b>消耗：${ANIME_SKIN_COST_LABEL}（绝不花星光！）</b>
            </div>

            <button type="button" class="ocfs-btn violet" style="width:100%;padding:12px;font-size:15px"
              data-ocfs-act="craft-anime" ${affordSkin ? '' : 'disabled'}>
              🎭 生成定制动漫像素形象并立即变身！
            </button>
            ${!affordSkin ? `<div style="font-size:12px;font-weight:800;color:#9E2F1B;text-align:center">材料略显不足，点击上方「🎁 领今日试衣材料包」即可立刻定制！</div>` : ''}
          </div>
        </div>
      `;
    }

    return `
      <div class="ocfs-header">
        <div class="ocfs-header-left">
          <h2 class="ocfs-title">👗 AI 服装与动漫形象工坊</h2>
          <span class="ocfs-pill emerald">暖色绘本调和</span>
          <span class="ocfs-pill">纯材料制作 · 零星光消耗</span>
        </div>
        <button type="button" class="ocfs-btn close-btn" data-ocfs-act="close">✕</button>
      </div>
      <div class="ocfs-body">
        ${pouchHtml}
        <div class="ocfs-tabs">
          <button type="button" class="ocfs-tab ${fashionTab === 'outfit' ? 'active' : ''}" data-ocfs-ftab="outfit">
            👗 AI 服装工坊（穿戴即加装扮值）
          </button>
          <button type="button" class="ocfs-tab ${fashionTab === 'anime' ? 'active' : ''}" data-ocfs-ftab="anime">
            🎭 AI 动漫形象定制（16×16 绘本像素人）
          </button>
        </div>
        ${bodyGridHtml}
      </div>
    `;
  }

  function buildFashionLeaderboardModalHtml() {
    const ranked = buildRankedFashionBoard();
    const top1 = ranked[0];
    const top2 = ranked[1];
    const top3 = ranked[2];
    const rest = ranked.slice(3, 6);
    const myEntry = ranked.find(r => r.isSelf) || ranked[0];
    const myScore = computePlayerFashionScore();

    // QQ-Speed style visual order: #2 on Left, #1 tall in Center C-Spot, #3 on Right!
    const podiumOrder = [
      { entry: top2, rankNum: 2, medal: '🥈', label: '亚军', size: 124 },
      { entry: top1, rankNum: 1, medal: '👑', label: 'C位冠军', size: 148 },
      { entry: top3, rankNum: 3, medal: '🥉', label: '季军', size: 118 },
    ].filter(x => Boolean(x.entry));

    const podiumHtml = podiumOrder.map(slot => {
      const e = slot.entry;
      const praised = hasPraisedEntryToday(e.id);
      return `
        <div class="ocfs-podium-col">
          <div class="ocfs-podium-avatar-wrap">
            <div class="ocfs-crown">${slot.medal}</div>
            <canvas class="ocfs-podium-canvas" data-ocfs-pod-canvas="${esc(e.id)}"
              width="${slot.size}" height="${slot.size + 12}"
              style="${e.animeSkin ? 'image-rendering:pixelated' : ''}"></canvas>
          </div>
          <div class="ocfs-pedestal rank-${slot.rankNum}">
            <div class="ocfs-rank-num">#${slot.rankNum} · ${slot.label}</div>
            <div class="ocfs-pod-name">${esc(e.name)}</div>
            <div class="ocfs-pod-outfit" title="${esc(e.outfitName)}">${esc(e.outfitName)}</div>
            <div style="font-size:13px;font-weight:900;color:#1E1B18">✨ 装扮值 ${e.score} · 👏 ${e.likes}</div>
            <button type="button" class="ocfs-btn sm ${praised ? 'emerald' : ''}" data-ocfs-praise="${esc(e.id)}" ${praised ? 'disabled' : ''}>
              ${praised ? '✅ 今日已打Call' : '👏 点赞打Call (+5✨)'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="ocfs-header">
        <div class="ocfs-header-left">
          <h2 class="ocfs-title">🏆 绿洲穿搭颜值榜公牌</h2>
          <span class="ocfs-pill">金银铜三阶荣耀领奖台</span>
          <span class="ocfs-pill emerald">点赞打Call 领 +5✨</span>
        </div>
        <button type="button" class="ocfs-btn close-btn" data-ocfs-act="close">✕</button>
      </div>
      <div class="ocfs-body">
        <div class="ocfs-podium-stage">${podiumHtml}</div>

        <div class="ocfs-myrank-bar">
          <div>
            <div style="font-size:15px;font-weight:900;color:#1E1B18">
              🌟 我的当前名次：第 #${myEntry.rank} 名 · 装扮值 ${myScore.total}
            </div>
            <div style="font-size:12px;font-weight:700;color:#5C4A38;margin-top:2px">
              基础衣橱 ${myScore.baseScore} + 高定作品 ${myScore.bestOutfitBonus} + 收藏加成 ${myScore.collectionBonus} + 动漫形象 ${myScore.animeBonus}
            </div>
          </div>
          <button type="button" class="ocfs-btn primary" data-ocfs-act="goto-fashion-studio">
            👗 去 AI 服装工坊冲榜
          </button>
        </div>

        ${rest.length ? `
          <div class="ocfs-card warm" style="padding:11px 14px">
            <div style="font-size:12px;font-weight:900;color:#5C4A38">✨ 潜力风尚榜（#4 ~ #6）</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px">
              ${rest.map(r => {
                const praised = hasPraisedEntryToday(r.id);
                return `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border-radius:12px;border:2px solid #1E1B18;background:#FFFDF7">
                    <div style="min-width:0">
                      <div style="font-size:13px;font-weight:900">#${r.rank} ${speciesEmoji(r.species)} ${esc(r.name)}</div>
                      <div style="font-size:11px;color:#5C4A38">${esc(r.outfitName)} · 装扮值 ${r.score}</div>
                    </div>
                    <button type="button" class="ocfs-btn sm ${praised ? 'emerald' : ''}" data-ocfs-praise="${esc(r.id)}" ${praised ? 'disabled' : ''}>
                      ${praised ? '✅' : '👏 +5✨'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function buildFriendInboxModalHtml() {
    const pending = friendRequests.filter(r => r.status === 'pending');
    const lc = getLiveCoop();
    const liveFriends = (lc && typeof lc.getLiveFriends === 'function') ? (lc.getLiveFriends() || []) : [];

    const mergedFriends = [];
    const seen = new Set();
    liveFriends.forEach(f => {
      const pid = String(f.peerId || f.friendPeerId || '');
      if (!pid || seen.has(pid)) return;
      seen.add(pid);
      mergedFriends.push({
        peerId: pid,
        name: f.displayName || f.anonName || '绿洲好友',
        species: f.species || 'otter',
        role: f.role || 'ProdBuilder',
        deptName: f.deptName || '互加好友',
        online: Boolean(f.online),
      });
    });
    acceptedFriendsLocal.forEach(f => {
      if (!f.peerId || seen.has(f.peerId)) return;
      seen.add(f.peerId);
      mergedFriends.push({ ...f, online: false });
    });

    return `
      <div class="ocfs-header">
        <div class="ocfs-header-left">
          <h2 class="ocfs-title">💌 绿洲好友收件箱</h2>
          <span class="ocfs-pill terra">待审批 ${pending.length}</span>
          <span class="ocfs-pill emerald">互加好友 ${mergedFriends.length}</span>
        </div>
        <button type="button" class="ocfs-btn close-btn" data-ocfs-act="close">✕</button>
      </div>
      <div class="ocfs-body">
        <div class="ocfs-card warm">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span style="font-size:14px;font-weight:900">📥 待处理的好友申请（${pending.length}）</span>
            <button type="button" class="ocfs-btn sm" data-ocfs-act="demo-friend-toast">💌 体验收到新好友浮窗</button>
          </div>
          ${pending.length ? pending.map(r => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:13px;border:2px solid #1E1B18;background:#FFFDF7;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                <div class="ocfs-toast-avatar">${speciesEmoji(r.species)}</div>
                <div style="min-width:0">
                  <div style="font-size:14px;font-weight:900">💌 ${esc(r.fromName)} 想加你为绿洲好友</div>
                  <div style="font-size:11px;color:#5C4A38">${esc(r.deptName)} · ${esc(r.role)}${r.message ? ` · “${esc(r.message)}”` : ''}</div>
                </div>
              </div>
              <div style="display:flex;gap:7px">
                <button type="button" class="ocfs-btn sm emerald" data-ocfs-req-act="accept" data-ocfs-req-id="${esc(r.requestId)}">✅ 同意并互加</button>
                <button type="button" class="ocfs-btn sm" data-ocfs-req-act="decline" data-ocfs-req-id="${esc(r.requestId)}">🙈 暂不通过</button>
              </div>
            </div>
          `).join('') : `
            <div style="font-size:13px;color:#5C4A38;padding:8px 2px">✨ 目前没有待审批的好友申请，清清爽爽！有同事发来申请时右上角会自动弹出暖色审批卡。</div>
          `}
        </div>

        <div class="ocfs-card">
          <div style="font-size:14px;font-weight:900">💛 我的绿洲互加好友（${mergedFriends.length}）</div>
          ${mergedFriends.length ? mergedFriends.map(f => `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:12px;border:2px solid #1E1B18;background:#FAF3E3">
              <div>
                <div style="font-size:13px;font-weight:900">${speciesEmoji(f.species)} ${esc(f.name)}
                  <span class="ocfs-pill ${f.online ? 'emerald' : 'cream'}" style="margin-left:4px">${f.online ? '🟢 在线' : '🌙 离线'}</span>
                </div>
                <div style="font-size:11px;color:#5C4A38;margin-top:2px">${esc(f.deptName)} · ${esc(f.role)}</div>
              </div>
              <button type="button" class="ocfs-btn sm primary" data-ocfs-act="open-pizza-team">🍕 一起烤披萨</button>
            </div>
          `).join('') : `
            <div style="font-size:13px;color:#5C4A38">🌱 同意好友申请或在大厅点击同事即可成为互加好友，组 Pizza 小队立刻触发双倍协同！</div>
          `}
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // Canvas Hydration after DOM render
  // --------------------------------------------------------------------------
  function paintActiveModalCanvases() {
    if (typeof document === 'undefined') return;

    if (activeModal === 'pet_fusion') {
      const petAI = getPetAI();
      const myPet = getMyActivePetForFusion();
      const partners = getDeptPartnerPets();
      const selPartner = partners.find(p => p.id === fusionState.selectedPartnerId) || partners[0];

      const cvsA = document.getElementById('ocfs-pet-parent-a');
      if (cvsA) {
        if (petAI && typeof petAI.drawPixelPetToCanvas === 'function' && myPet.rawObj) {
          petAI.drawPixelPetToCanvas(cvsA, myPet.rawObj, petAnimFrame, false);
        } else {
          drawPixelGridToCanvas(cvsA, buildFusedPetPixelFrames('B', 2), myPet.palette, petAnimFrame, false);
        }
      }
      const cvsB = document.getElementById('ocfs-pet-parent-b');
      if (cvsB) {
        drawPixelGridToCanvas(cvsB, buildFusedPetPixelFrames('A', 3), selPartner.palette, petAnimFrame, true);
      }
      const cvsFused = document.getElementById('ocfs-fused-pet-canvas');
      if (cvsFused && fusionState.egg && fusionState.egg.fusedPet) {
        const fp = fusionState.egg.fusedPet;
        drawPixelGridToCanvas(cvsFused, fp.pixelFrames, fp.palette, petAnimFrame, false);
      }
    }

    if (activeModal === 'fashion_studio') {
      const w = getWardrobe();
      if (fashionTab === 'outfit') {
        const cvs = document.getElementById('ocfs-outfit-preview-canvas');
        if (cvs && w && typeof w.renderAvatarPreviewCanvas === 'function') {
          const target = latestCraftedOutfit ? latestCraftedOutfit.parts : (w.getWardrobeState ? w.getWardrobeState() : null);
          try { w.renderAvatarPreviewCanvas(cvs, target, previewAngle); } catch (_) {}
        }
      } else {
        const cvs = document.getElementById('ocfs-anime-preview-canvas');
        const skin = latestAnimeSkin
          || (activeAnimeSkinId && customAnimeSkins.find(s => s.id === activeAnimeSkinId))
          || customAnimeSkins[0]
          || buildCustomAnimePixelSkin(animePrompt || ANIME_PROMPT_CHIPS[0], animeRefColors);
        if (cvs && skin) {
          drawPixelGridToCanvas(cvs, skin.frames, skin.palette, petAnimFrame, animeFacingFlip);
        }
      }
    }

    if (activeModal === 'fashion_leaderboard') {
      const ranked = buildRankedFashionBoard();
      const w = getWardrobe();
      ranked.slice(0, 3).forEach(entry => {
        const cvs = document.querySelector(`[data-ocfs-pod-canvas="${entry.id}"]`);
        if (!cvs) return;
        if (entry.animeSkin && entry.animeSkin.frames) {
          drawPixelGridToCanvas(cvs, entry.animeSkin.frames, entry.animeSkin.palette, petAnimFrame, false);
        } else if (w && typeof w.renderAvatarPreviewCanvas === 'function') {
          const input = entry.outfitState
            ? Object.assign({}, entry.outfitState, { species: entry.species })
            : { species: entry.species, outfitId: entry.outfitId || 'outfit_001' };
          try { w.renderAvatarPreviewCanvas(cvs, input, entry.rank === 1 ? 0.12 : -0.18); } catch (_) {}
        }
      });
    }
  }

  function ensurePreviewAnimLoop() {
    if (petPreviewAnimTimer) clearInterval(petPreviewAnimTimer);
    petPreviewAnimTimer = setInterval(() => {
      if (!activeModal) {
        clearInterval(petPreviewAnimTimer);
        petPreviewAnimTimer = null;
        return;
      }
      petAnimFrame = (petAnimFrame + 1) % 2;
      if (activeModal === 'pet_fusion' || (activeModal === 'fashion_studio' && fashionTab === 'anime') || activeModal === 'fashion_leaderboard') {
        paintActiveModalCanvases();
      }
    }, 460);
  }

  // --------------------------------------------------------------------------
  // Modal Host Render & Event Delegation
  // --------------------------------------------------------------------------
  function renderActiveModal() {
    if (!activeModal || typeof document === 'undefined') return;
    ensureStyles();

    let overlay = document.getElementById(MODAL_OVERLAY_ID);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = MODAL_OVERLAY_ID;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      document.body.appendChild(overlay);
      bindModalEvents(overlay);
    }

    let inner = '';
    const isCompact = activeModal === 'friend_inbox';
    if (activeModal === 'pet_fusion') inner = buildPetFusionModalHtml();
    else if (activeModal === 'fashion_studio') inner = buildFashionStudioModalHtml();
    else if (activeModal === 'fashion_leaderboard') inner = buildFashionLeaderboardModalHtml();
    else if (activeModal === 'friend_inbox') inner = buildFriendInboxModalHtml();

    overlay.innerHTML = `<div class="ocfs-board ${isCompact ? 'compact' : ''}">${inner}</div>`;
    paintActiveModalCanvases();
  }

  function bindModalEvents(overlay) {
    ['keydown', 'keyup', 'keypress'].forEach(evtName => {
      overlay.addEventListener(evtName, (ev) => {
        const t = ev.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
          ev.stopPropagation();
          if (evtName === 'keydown' && t.id === 'ocfs-pet-chat-input' && ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) {
            ev.preventDefault();
            sendCfsPetChat(t.value);
          }
        }
      });
    });

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) {
        closeModal();
        return;
      }
      const el = ev.target && ev.target.closest
        ? ev.target.closest('[data-ocfs-act],[data-ocfs-ptab],[data-ocfs-partner],[data-ocfs-equip-pet],[data-ocfs-ftab],[data-ocfs-outfit-chip],[data-ocfs-outfit-tier],[data-ocfs-wear-outfit],[data-ocfs-anime-chip],[data-ocfs-equip-anime],[data-ocfs-praise],[data-ocfs-req-act]')
        : null;
      if (!el) return;

      const ptab = el.getAttribute('data-ocfs-ptab');
      if (ptab === 'diy' || ptab === 'fusion') {
        petModalSubTab = ptab;
        renderActiveModal();
        return;
      }

      const act = el.getAttribute('data-ocfs-act');
      if (act === 'close') { closeModal(); return; }
      if (act === 'adopt-default-c') {
        adoptDefaultPet({
          name: el.getAttribute('data-pet-name') || '暖阳小柴',
          emoji: el.getAttribute('data-pet-emoji') || '🐕',
        });
        return;
      }
      if (act === 'forge-normal-diy') {
        if (!diyBusy) {
          diyBusy = true;
          renderActiveModal();
          forgeNormalDiyPet().finally(() => {
            diyBusy = false;
            renderActiveModal();
          });
        }
        return;
      }
      if (act === 'open-legendary-forge') {
        closeModal();
        if (global.OasisModules?.GachaCinema?.openLegendaryPetForgeModal) {
          global.OasisModules.GachaCinema.openLegendaryPetForgeModal();
        }
        return;
      }
      if (act === 'send-pet-chat') {
        const inp = document.getElementById('ocfs-pet-chat-input');
        if (inp && inp.value.trim()) {
          sendCfsPetChat(inp.value);
        }
        return;
      }
      if (act === 'start-fusion') { startPetFusion(); return; }
      if (act === 'hatch-egg') { hatchMysteryEgg(); return; }
      if (act === 'reset-nest') { resetFusionNest(); return; }
      if (act === 'claim-trial-mats') { claimTrialMatsPack(); return; }
      if (act === 'open-podium') { openFashionLeaderboardModal(); return; }
      if (act === 'goto-fashion-studio') { openAiFashionStudio('outfit'); return; }
      if (act === 'spin-left') { previewAngle -= 0.55; paintActiveModalCanvases(); return; }
      if (act === 'spin-right') { previewAngle += 0.55; paintActiveModalCanvases(); return; }
      if (act === 'craft-outfit') { handleCraftAiOutfit(); return; }
      if (act === 'craft-anime') { handleCraftAnimeAvatar(); return; }
      if (act === 'flip-anime') { animeFacingFlip = !animeFacingFlip; paintActiveModalCanvases(); return; }
      if (act === 'clear-anime') { clearActiveAnimeSkin(); return; }
      if (act === 'demo-friend-toast') { showFriendRequestToast(); renderActiveModal(); return; }
      if (act === 'open-pizza-team') {
        closeModal();
        if (global.OasisModules && global.OasisModules.PizzaKitchen && typeof global.OasisModules.PizzaKitchen.openOvenModal === 'function') {
          global.OasisModules.PizzaKitchen.openOvenModal({ skipIntro: true, initialTab: 'team' });
        }
        return;
      }

      const partnerId = el.getAttribute('data-ocfs-partner');
      if (partnerId) {
        fusionState.selectedPartnerId = partnerId;
        saveFusionState();
        renderActiveModal();
        return;
      }

      const equipPetId = el.getAttribute('data-ocfs-equip-pet');
      if (equipPetId) {
        equipFusedPet(equipPetId);
        return;
      }

      const ftab = el.getAttribute('data-ocfs-ftab');
      if (ftab === 'outfit' || ftab === 'anime') {
        fashionTab = ftab;
        renderActiveModal();
        return;
      }

      const ochip = el.getAttribute('data-ocfs-outfit-chip');
      if (ochip) {
        outfitPrompt = ochip;
        renderActiveModal();
        return;
      }

      const otier = el.getAttribute('data-ocfs-outfit-tier');
      if (otier && OUTFIT_RECIPES[otier]) {
        outfitTier = otier;
        renderActiveModal();
        return;
      }

      const wearId = el.getAttribute('data-ocfs-wear-outfit');
      if (wearId) {
        equipCustomAiOutfit(wearId);
        return;
      }

      const achip = el.getAttribute('data-ocfs-anime-chip');
      if (achip) {
        animePrompt = achip;
        latestAnimeSkin = buildCustomAnimePixelSkin(achip, animeRefColors);
        renderActiveModal();
        return;
      }

      const eqAnimeId = el.getAttribute('data-ocfs-equip-anime');
      if (eqAnimeId) {
        equipAnimeSkin(eqAnimeId);
        return;
      }

      const praiseId = el.getAttribute('data-ocfs-praise');
      if (praiseId) {
        handlePraisePodiumEntry(praiseId);
        return;
      }

      const reqAct = el.getAttribute('data-ocfs-req-act');
      const reqId = el.getAttribute('data-ocfs-req-id');
      if (reqAct && reqId) {
        respondToFriendRequest(reqId, reqAct);
      }
    });

    overlay.addEventListener('input', (ev) => {
      const t = ev.target;
      if (!t || !t.id) return;
      if (t.id === 'ocfs-outfit-prompt') outfitPrompt = t.value;
      else if (t.id === 'ocfs-outfit-snippet') outfitSnippet = t.value;
      else if (t.id === 'ocfs-diy-pet-prompt') diyPromptText = t.value;
      else if (t.id === 'ocfs-diy-pet-code') diyCodeText = t.value;
      else if (t.id === 'ocfs-anime-prompt') {
        animePrompt = t.value;
        latestAnimeSkin = buildCustomAnimePixelSkin(animePrompt || ANIME_PROMPT_CHIPS[0], animeRefColors);
        paintActiveModalCanvases();
      }
    });

    overlay.addEventListener('change', (ev) => {
      const t = ev.target;
      if (!t || !t.id) return;
      const file = t.files && t.files[0];
      if (!file) return;
      if (t.id === 'ocfs-outfit-ref-img') {
        outfitRefFileName = file.name.slice(0, 26);
        extractColorsFromImageFile(file, (cols) => {
          outfitRefColors = cols;
          renderActiveModal();
        });
      } else if (t.id === 'ocfs-anime-ref-img') {
        animeRefFileName = file.name.slice(0, 26);
        extractColorsFromImageFile(file, (cols) => {
          animeRefColors = cols;
          latestAnimeSkin = buildCustomAnimePixelSkin(animePrompt || ANIME_PROMPT_CHIPS[0], animeRefColors);
          renderActiveModal();
        });
      }
    });
  }

  function closeModal() {
    activeModal = null;
    if (fusionTickTimer) { clearInterval(fusionTickTimer); fusionTickTimer = null; }
    if (petPreviewAnimTimer) { clearInterval(petPreviewAnimTimer); petPreviewAnimTimer = null; }
    if (typeof document !== 'undefined') {
      const el = document.getElementById(MODAL_OVERLAY_ID);
      if (el) el.remove();
    }
    return true;
  }

  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------
  function init() {
    if (initialized) return CreativeForgeSocial;
    initialized = true;
    loadAllPersisted();
    ensureStyles();

    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && activeModal) closeModal();
      });
    }
    return CreativeForgeSocial;
  }

  function openPetFusionModal(opts = {}) {
    if (!initialized) init();
    activeModal = 'pet_fusion';
    if (opts && opts.partnerId) fusionState.selectedPartnerId = opts.partnerId;
    renderActiveModal();
    ensurePreviewAnimLoop();
    if (fusionState.egg && !fusionState.egg.hatched) {
      startFusionCountdownTick();
    }
    apiJson('GET', '/api/oasis/pet_fusion/state').then(res => {
      if (res.ok && res.data) applyPetFusionServerState(res.data);
    });
    return true;
  }

  function applyPetFusionServerState(payload) {
    if (!payload || typeof payload !== 'object') return false;
    if (payload.egg && typeof payload.egg === 'object') {
      if (!fusionState.egg || (Number(payload.egg.createdAt) || 0) >= (Number(fusionState.egg.createdAt) || 0)) {
        fusionState.egg = { ...payload.egg };
        saveFusionState();
        if (activeModal === 'pet_fusion') renderActiveModal();
        return true;
      }
    }
    return false;
  }

  function openAiFashionStudio(tab) {
    if (!initialized) init();
    fashionTab = (tab === 'anime') ? 'anime' : 'outfit';
    activeModal = 'fashion_studio';
    renderActiveModal();
    ensurePreviewAnimLoop();
    return true;
  }

  function openFashionLeaderboardModal() {
    if (!initialized) init();
    activeModal = 'fashion_leaderboard';
    renderActiveModal();
    ensurePreviewAnimLoop();
    apiJson('GET', '/api/oasis/fashion/leaderboard').then(res => {
      if (res.ok && res.data && Array.isArray(res.data.entries)) {
        serverLeaderboard = res.data.entries;
        if (activeModal === 'fashion_leaderboard') renderActiveModal();
      }
    });
    return true;
  }

  function openFriendInbox() {
    if (!initialized) init();
    activeModal = 'friend_inbox';
    renderActiveModal();
    return true;
  }

  const CreativeForgeSocial = {
    NAME: MODULE_NAME,
    VERSION: MODULE_VERSION,
    version: MODULE_VERSION,
    RARITY_TIERS,
    OUTFIT_RECIPES,
    ANIME_SKIN_COST,
    init,
    closeModal,
    // 1. Pet Adoption, Normal DIY Forge, AI Pet Chat & Dual-Pet Egg Fusion
    openPetFusionModal,
    openDiyPetForgeModal: (opts = {}) => {
      petModalSubTab = 'diy';
      return openPetFusionModal(opts);
    },
    adoptDefaultPet,
    forgeNormalDiyPet,
    sendPetChat: sendCfsPetChat,
    applyPetFusionServerState,
    getActiveEgg: () => (fusionState.egg ? { ...fusionState.egg } : null),
    // 2. AI Outfit & Anime Character Studio (Material-Only!)
    openAiFashionStudio,
    getCustomOutfits: () => customOutfits.map(o => ({ ...o })),
    getCustomAnimeAvatar: () => (activeAnimeSkinId ? (customAnimeSkins.find(s => s.id === activeAnimeSkinId) || null) : null),
    drawCustomAnimeAvatarToCanvas: (canvas, skin, frameIdx = 0, flipX = false) => {
      const s = skin || (activeAnimeSkinId ? customAnimeSkins.find(x => x.id === activeAnimeSkinId) : null);
      if (s && s.frames) drawPixelGridToCanvas(canvas, s.frames, s.palette, frameIdx, flipX);
    },
    // 3. Studio Fashion Top-3 Podium Board
    openFashionLeaderboardModal,
    getFashionScore: computePlayerFashionScore,
    // 4. Friend Request Approval Toast & Inbox
    showFriendRequestToast,
    dismissFriendRequestToast,
    openFriendInbox,
    ingestFriendRequest,
    respondToFriendRequest,
    getPendingFriendRequests: () => friendRequests.filter(r => r.status === 'pending').map(r => ({ ...r })),
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.CreativeForgeSocial = CreativeForgeSocial;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, CreativeForgeSocial); } catch (_) {}
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CreativeForgeSocial;
  }
})(typeof window !== 'undefined' ? window : globalThis);
