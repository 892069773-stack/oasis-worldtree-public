/* ============================================================================
 * 《绿洲工区 · 咱组的世界树》 v25.0 Full Multiplayer Co-op, Shared Garden & Live Friends
 * File: modules/live_coop_sync.js
 * Global Export: window.OasisModules.LiveCoop
 * Philosophy: "好玩不复杂" — Distinct Cute Nicknames (#NNN preserved), Autonomous
 *             Co-op Peer Pets, Shared 8-Plot Garden, 1-Click Live Friends & Chat,
 *             Spacious Two-Wing Zones, Dynamic NPC Seat-Yielding & 60fps Crowd LOD.
 * ============================================================================ */
(function (global) {
  'use strict';

  const CHANNEL_NAME = 'oasis_worldtree_coop_v1';
  const PEER_STORAGE_KEY = 'OASIS_LIVE_PEER_ID_V1';
  const LIVE_SOCIAL_STORAGE_PREFIX = 'OASIS_LIVE_SOCIAL_V25_';
  const SEEN_ANNOUNCEMENTS_STORAGE_KEY = 'OASIS_SEEN_ANNOUNCEMENTS_V30';
  const HEARTBEAT_BASE_MS = 2600;
  const HEARTBEAT_JITTER_MS = 160;
  const WALK_TICK_MOVING_MS = 120;
  const WALK_TICK_SAME_MAP_IDLE_MS = 450;
  const WALK_TICK_ALONE_MS = 1800;
  const FETCH_TIMEOUT_MS = 1800;
  const PEER_STALE_SEC = 90;
  const MAX_PEERS = 64;
  const MAX_SHARED_WORKS = 30;
  const MAX_RAID_EVENTS = 15;
  const WHISPER_COOLDOWN_MS = 20000;
  const NEARBY_DIST_THRESHOLD = 0.14;
  const NEARBY_PEER_COOLDOWN_MS = 90000;
  const BC_WALK_THROTTLE_MS = 50;
  const TEA_GIFT_COOLDOWN_MS = 30000;
  const WAVE_REWARD_COOLDOWN_MS = 15000;
  const LOCAL_PAD_GUARD_MS = 3200;

  const CROWD_LOD_THRESHOLD = 12;
  const CROWD_FULL_PILL_MAX = 8;
  const CROWD_NEAR_DIST = 0.18;
  const GOLDEN_ANGLE = 2.399963229728653;

  const NAMEPLATE_FONT = '800 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  const BUBBLE_FONT = '800 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  const PET_EMOJI_FONT = '15px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';

  // Mandatory XSS HTML Sanitizer
  function esc(str) {
    if (global.DioramaState && typeof global.DioramaState.esc === 'function') {
      return global.DioramaState.esc(str);
    }
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeAttrId(str) {
    return esc(String(str ?? '').replace(/[^a-zA-Z0-9_:-]/g, ''));
  }

  const DEPT_NAME_BY_ID = Object.freeze({
    home: '新加坡智能体组',
    dept_agent: '新加坡智能体组',
    dept_search: '搜索架构组',
    dept_growth: '商业化增长组',
    dept_multimodal: '多模态大模型组',
    dept_sg_local: '狮城本地化合规组',
    dept_infra: '跨国云原生基建组',
    dept_ops: '用户运营增长组',
    dept_risk: '安全风控护航组',
    dept_security: '安全风控护航组',
    dept_eval: 'Agent评测与标准组',
    dept_cs: '智能客服体验组',
    dept_platform: '智能客服体验组',
    dept_data: '数据平台基座组',
    dept_product: '狮城本地化合规组',
  });

  const MAP_LABEL_ZH = Object.freeze({
    studio: '🏢 独立工区',
    courtyard: '🌸 后花园庭院',
    plaza: '🏛️ 绿洲中央广场',
    skill_plaza: '🌾 Skill 菜园广场',
    workshop: '🌱 Skill 角色田园',
    sanctuary: '🌳 世界树',
    gallery: '🏆 部门 Top Skill',
    gallery_pizza: '🏆 部门 Top Skill',
    gallery_architect: '🏗️ 技术 Top Skill',
    gallery_prod: '🚀 产品 Top Skill',
    gallery_biz: '📈 业务 Top Skill',
    neighbor: '🐾 跨区 Skill 田园',
    palace: '🎁 星光兑换',
    lighthouse: '🔒 世界树 · 仅BP可见',
    gacha: '🎰 星光抽卡大厅',
    gacha_hall: '🎰 星光抽卡大厅',
    pizza_kitchen: '🍕 披萨共创厨房',
  });

  const MAT_META_BY_ID = Object.freeze({
    wood: { icon: '🪵', name: '木头' },
    leaf: { icon: '🍃', name: '绿叶' },
    dew: { icon: '💧', name: '露水' },
    amber: { icon: '💎', name: '紫水晶' },
    blueprint: { icon: '📜', name: '图纸' },
  });

  const ROLE_SHORT_MAP = Object.freeze({
    prod_builder: 'ProdBuilder',
    product_builder: 'ProdBuilder',
    'product builder': 'ProdBuilder',
    prodbuilder: 'ProdBuilder',
    architect: 'Architect',
    biz_driver: 'BizDriver',
    'business driver': 'BizDriver',
    bizdriver: 'BizDriver',
  });

  const ROLE_BADGE_MAP = Object.freeze({
    ProdBuilder: '🚀ProdBuilder',
    Architect: '🏗️Architect',
    BizDriver: '🧭BizDriver',
  });

  const SPECIES_EMOJI_MAP = Object.freeze({
    otter: '🦦',
    capybara: '🦫',
    shiba: '🐕',
    redpanda: '🦊',
    cat: '🐱',
    bunny: '🐰',
    corgi: '🐶',
    goose: '🦢',
    nailong: '🐲',
    cloudspirit: '☁️',
  });

  const SPECIES_SPRITE_FILE = Object.freeze({
    otter: 'sprites/char_otter.webp',
    capybara: 'sprites/char_capybara.webp',
    shiba: 'sprites/char_shiba.webp',
    redpanda: 'sprites/char_redpanda.webp',
    cat: 'sprites/char_cat.webp',
    bunny: 'sprites/char_stylist.webp',
    corgi: 'sprites/pet_corgi_walk1.webp',
    goose: 'sprites/prop_goose.webp',
    ghost: 'sprites/char_ghost.webp',
  });

  const WARDROBE_SUPPORTED_SPECIES = new Set([
    'otter', 'capybara', 'shiba', 'redpanda', 'cat', 'bunny',
    'corgi', 'goose', 'nailong', 'cloudspirit',
  ]);

  // Pre-frozen 4-color glowing online status jewels (Zero per-frame string allocations)
  const STATUS_JEWEL_BY_KEY = Object.freeze({
    focus: Object.freeze({ color: '#22c55e', halo: 'rgba(34, 197, 94, 0.34)', border: '#34d399' }),
    collab: Object.freeze({ color: '#facc15', halo: 'rgba(250, 204, 21, 0.34)', border: '#facc15' }),
    ai_pair: Object.freeze({ color: '#c084fc', halo: 'rgba(192, 132, 252, 0.36)', border: '#c084fc' }),
    break: Object.freeze({ color: '#38bdf8', halo: 'rgba(56, 189, 248, 0.34)', border: '#38bdf8' }),
  });

  // Calibrated 36-Desk Local Layout (`0..35` for D-01..D-36 & D-37..D-72)
  const STUDIO_DESK_COORDS = Object.freeze([
    Object.freeze({ x: 0.180, y: 0.345 }), // 0: D-01 / D-37
    Object.freeze({ x: 0.150, y: 0.425 }), // 1: D-02 / D-38
    Object.freeze({ x: 0.262, y: 0.295 }), // 2: D-03 / D-39
    Object.freeze({ x: 0.335, y: 0.295 }), // 3: D-04 / D-40
    Object.freeze({ x: 0.408, y: 0.295 }), // 4: D-05 / D-41
    Object.freeze({ x: 0.240, y: 0.422 }), // 5: D-06 / D-42
    Object.freeze({ x: 0.316, y: 0.422 }), // 6: D-07 / D-43
    Object.freeze({ x: 0.392, y: 0.422 }), // 7: D-08 / D-44
    Object.freeze({ x: 0.592, y: 0.295 }), // 8: D-09 / D-45
    Object.freeze({ x: 0.665, y: 0.295 }), // 9: D-10 / D-46
    Object.freeze({ x: 0.606, y: 0.422 }), // 10: D-11 / D-47
    Object.freeze({ x: 0.684, y: 0.422 }), // 11: D-12 / D-48
    Object.freeze({ x: 0.748, y: 0.345 }), // 12: D-13 / D-49
    Object.freeze({ x: 0.785, y: 0.445 }), // 13: D-14 / D-50
    Object.freeze({ x: 0.125, y: 0.640 }), // 14: D-15 / D-51
    Object.freeze({ x: 0.100, y: 0.735 }), // 15: D-16 / D-52
    Object.freeze({ x: 0.195, y: 0.668 }), // 16: D-17 / D-53
    Object.freeze({ x: 0.285, y: 0.668 }), // 17: D-18 / D-54
    Object.freeze({ x: 0.368, y: 0.668 }), // 18: D-19 / D-55
    Object.freeze({ x: 0.095, y: 0.845 }), // 19: D-20 / D-56
    Object.freeze({ x: 0.420, y: 0.645 }), // 20: D-21 / D-57
    Object.freeze({ x: 0.422, y: 0.785 }), // 21: D-22 / D-58
    Object.freeze({ x: 0.152, y: 0.858 }), // 22: D-23 / D-59
    Object.freeze({ x: 0.252, y: 0.858 }), // 23: D-24 / D-60
    Object.freeze({ x: 0.348, y: 0.858 }), // 24: D-25 / D-61
    Object.freeze({ x: 0.578, y: 0.645 }), // 25: D-26 / D-62
    Object.freeze({ x: 0.578, y: 0.785 }), // 26: D-27 / D-63
    Object.freeze({ x: 0.630, y: 0.668 }), // 27: D-28 / D-64
    Object.freeze({ x: 0.715, y: 0.668 }), // 28: D-29 / D-65
    Object.freeze({ x: 0.805, y: 0.668 }), // 29: D-30 / D-66
    Object.freeze({ x: 0.875, y: 0.645 }), // 30: D-31 / D-67
    Object.freeze({ x: 0.898, y: 0.745 }), // 31: D-32 / D-68
    Object.freeze({ x: 0.652, y: 0.858 }), // 32: D-33 / D-69
    Object.freeze({ x: 0.748, y: 0.858 }), // 33: D-34 / D-70
    Object.freeze({ x: 0.845, y: 0.858 }), // 34: D-35 / D-71
    Object.freeze({ x: 0.908, y: 0.845 }), // 35: D-36 / D-72
  ]);

  const STUDIO_OBSTACLES = Object.freeze([
    Object.freeze({ x1: 0.000, y1: 0.000, x2: 0.438, y2: 0.258 }),
    Object.freeze({ x1: 0.138, y1: 0.262, x2: 0.438, y2: 0.440 }),
    Object.freeze({ x1: 0.558, y1: 0.262, x2: 0.725, y2: 0.440 }),
    Object.freeze({ x1: 0.055, y1: 0.622, x2: 0.418, y2: 0.895 }),
    Object.freeze({ x1: 0.582, y1: 0.622, x2: 0.945, y2: 0.895 }),
    Object.freeze({ x1: 0.735, y1: 0.235, x2: 0.930, y2: 0.475 }),
    Object.freeze({ x1: 0.755, y1: 0.145, x2: 0.965, y2: 0.385 }),
  ]);

  const MAX_GARDEN_PADS = 16;

  const WORKSHOP_OBSTACLES = Object.freeze([
    Object.freeze({ x1: 0.410, y1: 0.000, x2: 0.590, y2: 0.195 }),
  ]);

  const MAP_BOUNDS = Object.freeze({
    studio: Object.freeze({ minX: 0.056, maxX: 0.944, minY: 0.165, maxY: 0.918 }),
    skill_plaza: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.240, maxY: 0.930 }),
    workshop: Object.freeze({ minX: 0.050, maxX: 0.950, minY: 0.180, maxY: 0.930 }),
    sanctuary: Object.freeze({ minX: 0.150, maxX: 0.860, minY: 0.190, maxY: 0.910 }),
    palace: Object.freeze({ minX: 0.250, maxX: 0.750, minY: 0.400, maxY: 0.880 }),
    gallery: Object.freeze({ minX: 0.100, maxX: 0.900, minY: 0.265, maxY: 0.890 }),
    gallery_pizza: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_architect: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_prod: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    gallery_biz: Object.freeze({ minX: 0.030, maxX: 0.970, minY: 0.580, maxY: 0.900 }),
    neighbor: Object.freeze({ minX: 0.050, maxX: 0.950, minY: 0.180, maxY: 0.930 }),
    lighthouse: Object.freeze({ minX: 0.050, maxX: 0.920, minY: 0.390, maxY: 0.900 }),
    gacha: Object.freeze({ minX: 0.140, maxX: 0.860, minY: 0.300, maxY: 0.910 }),
    gacha_hall: Object.freeze({ minX: 0.140, maxX: 0.860, minY: 0.300, maxY: 0.910 }),
    pizza_kitchen: Object.freeze({ minX: 0.140, maxX: 0.860, minY: 0.300, maxY: 0.900 }),
    courtyard: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.240, maxY: 0.920 }),
    plaza: Object.freeze({ minX: 0.080, maxX: 0.920, minY: 0.220, maxY: 0.920 }),
  });

  // --------------------------------------------------------------------------
  // 1. Stable Per-Tab Peer ID (`sessionStorage` so 2 tabs = 2 live colleagues!)
  // --------------------------------------------------------------------------
  let fallbackPeerId = '';
  function resolvePeerId() {
    if (fallbackPeerId) return fallbackPeerId;
    const generated = `peer_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      if (global.sessionStorage) {
        const existing = global.sessionStorage.getItem(PEER_STORAGE_KEY);
        if (existing && /^peer_[a-z0-9_]{6,64}$/i.test(existing)) {
          fallbackPeerId = existing;
          return existing;
        }
        global.sessionStorage.setItem(PEER_STORAGE_KEY, generated);
      }
    } catch (_) {
      // Ignore sandboxed storage restrictions
    }
    fallbackPeerId = generated;
    return generated;
  }

  const myPeerId = resolvePeerId();

  // --------------------------------------------------------------------------
  // 2. Internal State, Shared 8-Plot Garden & Live Social Caches
  // --------------------------------------------------------------------------
  const peersById = new Map();          // peerId -> live peer state + smooth render coords
  let sharedWorksList = [];             // up to 30 most recent
  let raidEventsList = [];              // up to 15 most recent
  let sharedPadsCache = new Array(MAX_GARDEN_PADS).fill(null);
  let serverOnlineCount = 1;
  let backendConnected = false;
  let consecutiveStaticMisses = 0;
  let lastStaticProbeAt = 0;
  let hasHydratedInitialSnapshot = false;
  let hasPublishedInitialLocalCrops = false;
  let isApplyingSharedPads = false;
  let isSyncingServerAnonName = false;
  let lastLocalNickEditAt = 0;
  let lastAppliedHttpServerTime = 0;
  let lastAppliedHttpReqStartedAtMs = 0;
  let localBcOutSeq = 0;
  const recentBcLeaves = new Map(); // peerId -> leftAtMs

  const pendingLocalPadWrites = new Map(); // padIdx -> guardExpiresAtMs
  const seenWorkIds = new Set();
  const seenRaidKeys = new Set();
  const recentPublishedKeys = new Map();   // dedup key -> timestamp ms
  const nearbyGreetedAt = new Map();       // peerId -> timestamp ms

  // Mutual Live Friendships, Overhead Speech Bubbles, Tea Cooldowns & Real-Time Chat
  const liveFriendsMap = new Map();        // friendPeerId -> friendObj
  const friendChatsByPeer = new Map();     // friendPeerId -> msgs[]
  let lastInboxSeq = 0;
  const processedInboxEventKeys = new Set();
  const processedChatToastIds = new Set();
  let unreadChatCount = 0;
  const unreadByPeer = new Map();          // friendPeerId -> count
  const peerOverheadBubbles = new Map();   // peerId -> { text, borderColor, expiresAt }
  const teaCooldownByPeer = new Map();     // peerId -> cooldownExpiresAtMs
  const waveRewardCooldownByPeer = new Map(); // peerId -> cooldownExpiresAtMs
  const rewardedLiveFriendPeers = new Set();

  let activeInteractPeerId = '';
  let activeChatToastPeerId = '';
  let modalInlineRenameOpen = false;
  let teaCooldownUiTimer = null;

  let lastWhisperAt = 0;
  let heartbeatTimer = null;
  let walkTickTimer = null;
  let walkWatchTimer = null;
  let immediateSyncTimer = null;
  let walkTickInFlight = false;
  let walkTickUnsupportedUntilMs = 0;
  let lastWalkTickIntervalMs = WALK_TICK_ALONE_MS;
  let lastKnownTreeVersion = null;

  // Real-time SSE EventSource client state (with seamless HTTP polling fallback)
  let sseSource = null;
  let lastSseEventId = 0;
  let sseConnected = false;
  let sseReconnectTimer = null;
  let sseReconnectDelayMs = 1000;
  let sseConsecutiveErrors = 0;
  let sseFallbackOnlyUntilMs = 0;
  let sseSubscribedZone = '';
  let sseSubscribedOfficeZone = '';
  let sseSubscribedDeptId = '';

  let listenersBound = false;
  let bindRetryTimer = null;
  let loopsStarted = false;
  let bcChannel = null;
  let lastBcWalkSentAt = 0;
  let lastSentWalkX = -1;
  let lastSentWalkY = -1;
  let lastSentPetX = -1;
  let lastSentPetY = -1;
  let lastSamplePosX = -1;
  let lastSamplePosY = -1;
  let lastSampleTimeMs = 0;
  let lastLocalVx = 0;
  let lastLocalVy = 0;
  let lastLocalFacing = 1;
  let lastRenderTimeMs = 0;
  let lastPetInterpMs = 0;
  let lastJitterDelayMs = HEARTBEAT_BASE_MS;
  let peerUpsertSeq = 0;

  // Passive mouse hover & click tracker (zero per-frame DOM queries)
  let hoverTrackerBound = false;
  const trackedHoverNorm = { active: false, x: -1, y: -1, clientX: -1, clientY: -1 };

  const spriteImageCache = new Map();
  const labelWidthCache = new Map();

  let lastCrowdLodStats = {
    renderedCount: 0,
    fullPillCount: 0,
    jewelDotCount: 0,
    crowdMode: false,
    lastRenderMs: 0,
  };

  // --------------------------------------------------------------------------
  // 3. Sanitizers, Distinct Nameplate Formatters & State Readers
  // --------------------------------------------------------------------------
  function unrefTimer(t) {
    if (t && typeof t.unref === 'function') {
      try { t.unref(); } catch (_) {}
    }
    return t;
  }

  function nextJitteredHeartbeatMs() {
    lastJitterDelayMs = HEARTBEAT_BASE_MS + Math.floor(Math.random() * HEARTBEAT_JITTER_MS);
    return lastJitterDelayMs;
  }

  function cleanText(val, maxLen, fallback = '') {
    if (val === null || val === undefined) return fallback;
    const str = String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
    return str ? str.slice(0, maxLen) : fallback;
  }

  function cleanSingleLine(val, maxLen, fallback = '') {
    const str = cleanText(val, maxLen * 2, fallback).replace(/\s+/g, ' ').trim();
    return str ? str.slice(0, maxLen) : fallback;
  }

  function clampNum(val, lo, hi, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function hashString(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Keep `#NNN` intact! Only trim if total character count > 15.
  function formatPeerDisplayName(anonName) {
    const s = cleanSingleLine(anonName, 48, '绿洲同事');
    const chars = Array.from(s);
    if (chars.length <= 15) return s;
    const numMatch = s.match(/(#\d{2,4})\s*$/);
    if (numMatch) {
      const suffix = ` ${numMatch[1]}`;
      const suffixChars = Array.from(suffix);
      const basePart = s.slice(0, s.length - numMatch[0].length).trim();
      const maxBase = Math.max(2, 15 - suffixChars.length);
      return `${Array.from(basePart).slice(0, maxBase).join('')}${suffix}`;
    }
    return chars.slice(0, 15).join('');
  }

  // Compact up to 10 chars while keeping `#NNN` if present (e.g. `小熊猫甜品官 #818` -> `小熊猫#818`)
  function shortOwnerTag(anonName) {
    const s = cleanSingleLine(anonName, 48, '队友');
    const autoSpeciesMatch = s.match(/^(水獭|柴犬|水豚|小熊猫|三花猫|粉耳兔|柯基|大白鹅|奶龙|云朵).*?(#[0-9]{2,4})\s*$/);
    if (autoSpeciesMatch) {
      return `${autoSpeciesMatch[1]}${autoSpeciesMatch[2]}`;
    }
    const numMatch = s.match(/(#[0-9]{2,4})\s*$/);
    if (numMatch) {
      const suffix = numMatch[1];
      const suffixLen = Array.from(suffix).length;
      const base = s.slice(0, s.length - numMatch[0].length).trim();
      const maxBase = Math.max(1, 10 - suffixLen);
      const trimmedBase = Array.from(base).slice(0, maxBase).join('');
      return `${trimmedBase}${suffix}`;
    }
    const chars = Array.from(s);
    return chars.length > 10 ? chars.slice(0, 10).join('') : s;
  }

  function normalizePeerIdInput(peerOrId) {
    if (!peerOrId) return '';
    if (typeof peerOrId === 'string') {
      return peerOrId.trim().replace(/^live_/, '');
    }
    if (typeof peerOrId === 'object') {
      const raw = peerOrId.peerId || peerOrId.friendPeerId || peerOrId.id || peerOrId.cwId || '';
      return String(raw).trim().replace(/^live_/, '');
    }
    return '';
  }

  function normalizeMapId(raw) {
    const m = cleanSingleLine(raw, 24, 'studio').toLowerCase();
    if (m === 'wardrobe') return 'studio';
    if (m === 'bazaar') return 'workshop';
    if (m === 'gacha_hall') return 'gacha';
    const valid = ['studio', 'courtyard', 'plaza', 'skill_plaza', 'sanctuary', 'gallery', 'workshop', 'neighbor', 'palace', 'lighthouse', 'gacha', 'pizza_kitchen'];
    return valid.includes(m) ? m : 'studio';
  }

  function normalizeZoneId(raw) {
    if (raw === 'zone_2' || raw === 2 || raw === '2' || raw === 'wing_2' || raw === 'wing2') {
      return 'zone_2';
    }
    return 'zone_1';
  }

  function getActiveOfficeZone(zoneIdOpt) {
    if (zoneIdOpt) return normalizeZoneId(zoneIdOpt);
    const oz = global.OasisModules && global.OasisModules.OfficeZones;
    if (oz && typeof oz.getCurrentZone === 'function') {
      try {
        return normalizeZoneId(oz.getCurrentZone());
      } catch (_) {}
    }
    return 'zone_1';
  }

  function parseDeskCodeInfo(rawCode) {
    if (typeof rawCode !== 'string' || !rawCode) return null;
    const m = rawCode.trim().match(/^D-(\d{1,3})$/i);
    if (!m) return null;
    const num = parseInt(m[1], 10);
    if (!Number.isFinite(num) || num < 1 || num > 72) return null;
    return {
      num,
      localIdx: (num - 1) % 36,
      zoneId: num > 36 ? 'zone_2' : 'zone_1',
      code: `D-${String(num).padStart(2, '0')}`,
    };
  }

  function resolveStudioDeskAnchor(localIdx) {
    const ds = getDS();
    if (ds && Array.isArray(ds.STUDIO_DESKS) && ds.STUDIO_DESKS[localIdx]) {
      const d = ds.STUDIO_DESKS[localIdx];
      if (Number.isFinite(d.x) && Number.isFinite(d.y)) return d;
    }
    return STUDIO_DESK_COORDS[localIdx] || STUDIO_DESK_COORDS[7];
  }

  function normalizeRoleLabel(raw) {
    const key = cleanSingleLine(raw, 32, 'ProdBuilder');
    const mapped = ROLE_SHORT_MAP[key.toLowerCase()];
    if (mapped) return mapped;
    const low = key.toLowerCase();
    if (low.includes('arch') || low.includes('架构')) return 'Architect';
    if (low.includes('biz') || low.includes('driver') || low.includes('业务') || low.includes('商业')) return 'BizDriver';
    if (low.includes('prod') || low.includes('build') || low.includes('产品')) return 'ProdBuilder';
    return key.length > 12 ? key.slice(0, 12) : key;
  }

  function formatRoleBadge(roleShort) {
    const norm = normalizeRoleLabel(roleShort);
    return ROLE_BADGE_MAP[norm] || `🚀${norm}`;
  }

  function getSpeciesEmoji(species) {
    const sp = String(species || 'otter').trim().toLowerCase();
    return SPECIES_EMOJI_MAP[sp] || '🦦';
  }

  function formatPeerLocationLabel(peer) {
    if (!peer) return '办公大厅';
    const mapId = normalizeMapId(peer.mapId || 'studio');
    if (mapId === 'studio') {
      const zLabel = normalizeZoneId(peer.officeZone) === 'zone_2' ? '2工区' : '1工区';
      const dCode = cleanSingleLine(peer.deskCode || peer.assignedDeskCode || '', 12, '');
      return dCode ? `${zLabel} · ${dCode}` : `${zLabel} · 办公大厅`;
    }
    return MAP_LABEL_ZH[mapId] || '办公大厅';
  }

  function resolveJewelMeta(statusKey) {
    const k = String(statusKey || 'focus').toLowerCase();
    if (k === 'collab' || k === 'chat') return STATUS_JEWEL_BY_KEY.collab;
    if (k === 'ai_pair' || k === 'aipair') return STATUS_JEWEL_BY_KEY.ai_pair;
    if (k === 'break' || k === 'kopi_o' || k === 'idle' || k === 'astral') return STATUS_JEWEL_BY_KEY.break;
    return STATUS_JEWEL_BY_KEY.focus;
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getDSState() {
    const ds = getDS();
    return ds && ds.state ? ds.state : null;
  }

  function getEngine() {
    return global.DioramaEngine || null;
  }

  function getMyAnonName() {
    const st = getDSState();
    return cleanSingleLine(st?.anonId, 48, '绿洲同事');
  }

  function getMySpecies() {
    const ds = getDS();
    const st = getDSState();
    return cleanSingleLine(
      st?.avatarSpecies || (ds && typeof ds.getAvatarSpeciesInfo === 'function' ? ds.getAvatarSpeciesInfo()?.id : 'otter'),
      24,
      'otter'
    ).toLowerCase();
  }

  function getMyRoleShort() {
    const st = getDSState();
    return normalizeRoleLabel(st?.pizzaRole || st?.myRole || 'ProdBuilder');
  }

  function getPerfNowMs() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  }

  function getMyDeptId() {
    const ds = getDS();
    const st = getDSState();
    if (ds && typeof ds.getMyDeptId === 'function') {
      try {
        const did = ds.getMyDeptId();
        if (did) return cleanSingleLine(did, 32, 'dept_agent');
      } catch (_) {}
    }
    const raw = cleanSingleLine(st?.myDeptId || 'dept_agent', 32, 'dept_agent');
    return raw === 'home' ? 'dept_agent' : raw;
  }

  function getMyDeptName() {
    const ds = getDS();
    if (ds && typeof ds.getMyDeptName === 'function') {
      try {
        const nm = ds.getMyDeptName();
        if (nm) return cleanSingleLine(nm, 48, '新加坡智能体组');
      } catch (_) {}
    }
    const did = getMyDeptId();
    return DEPT_NAME_BY_ID[did] || '新加坡智能体组';
  }

  function getMyOutfitSnapshot() {
    const st = getDSState();
    let w = null;
    try {
      if (global.DioramaWardrobe && typeof global.DioramaWardrobe.getState === 'function') {
        w = global.DioramaWardrobe.getState();
      }
    } catch (_) {}
    if (!w || typeof w !== 'object') {
      w = st && st.wardrobe ? st.wardrobe : null;
    }
    const outfitId = cleanSingleLine(w?.equippedOutfitId || 'outfit_001', 32, 'outfit_001');
    if (w && w.mode === 'custom' && w.customParts && typeof w.customParts === 'object') {
      return {
        outfitId,
        outfit: {
          mode: 'custom',
          outfitId,
          headId: cleanSingleLine(w.customParts.headId || 'head_none', 32, 'head_none'),
          topId: cleanSingleLine(w.customParts.topId || 'top_bear_hoodie', 32, 'top_bear_hoodie'),
          accId: cleanSingleLine(w.customParts.accId || 'acc_none', 32, 'acc_none'),
          dyeId: cleanSingleLine(w.customParts.dyeId || 'dye_default', 32, 'dye_default'),
        },
      };
    }
    return { outfitId, outfit: outfitId };
  }

  function playSocialSfx(kind = 'reward') {
    const ds = getDS();
    const st = getDSState();
    if ((ds && typeof ds.isAudioMuted === 'function' && ds.isAudioMuted()) || (st && st.audioMuted)) {
      return;
    }
    if (kind === 'water') {
      try {
        if (global.DioramaAudio && typeof global.DioramaAudio.play === 'function') {
          global.DioramaAudio.play('water');
          return;
        }
      } catch (_) {}
    }
    const mapped = kind === 'reward' ? 'coin' : (kind === 'water' ? 'water' : kind);
    try {
      if (global.DioramaAudio && typeof global.DioramaAudio.play === 'function') {
        global.DioramaAudio.play(mapped);
      } else if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
        global.DioramaBiz.playSfx(mapped);
      } else if (global.OasisAudio && typeof global.OasisAudio.sfx === 'function') {
        global.OasisAudio.sfx(mapped);
      }
    } catch (_) {}
  }

  function popGoldenConfetti(nx, ny, floatText) {
    const eng = getEngine();
    const ds = getDS();
    const local = getLocalPlayerCoords();
    const tx = Number.isFinite(nx) ? nx : local.x;
    const ty = Number.isFinite(ny) ? ny : local.y;
    try {
      if (eng && typeof eng.spawnGachaConfettiBurst === 'function') {
        eng.spawnGachaConfettiBurst(tx, Math.max(0.12, ty - 0.03));
      }
      if (floatText && eng && typeof eng.spawnFloatText === 'function') {
        eng.spawnFloatText(tx, Math.max(0.12, ty - 0.05), floatText, '#fbbf24');
      }
      if (ds && typeof ds.emit === 'function') {
        ds.emit('vfx:burst', {
          x: tx,
          y: Math.max(0.12, ty - 0.04),
          kind: 'celebrate',
          color: '#fbbf24',
          text: floatText || '',
        });
      }
    } catch (_) {}
  }

  function showSocialToast(message) {
    const clean = cleanSingleLine(message, 160, '');
    if (!clean) return false;
    const ui = global.DioramaUI;
    if (ui && typeof ui.showWhisper === 'function') {
      try {
        ui.showWhisper(clean);
        return true;
      } catch (_) {}
    }
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      try {
        ds.setLiveLog(clean);
        return true;
      } catch (_) {}
    }
    if (typeof document !== 'undefined') {
      const box = document.getElementById('live-whisper');
      if (box) {
        box.textContent = clean;
        box.classList.add('show');
        return true;
      }
    }
    return false;
  }

  function setPeerOverheadBubble(peerId, text, borderColor = '#fbbf24', durationMs = 6000) {
    const pid = normalizePeerIdInput(peerId);
    const clean = cleanSingleLine(text, 42, '');
    if (!pid || !clean) return;
    peerOverheadBubbles.set(pid, {
      text: clean,
      borderColor: borderColor || '#fbbf24',
      expiresAt: Date.now() + Math.max(1500, Number(durationMs) || 6000),
    });
  }

  // --------------------------------------------------------------------------
  // 4. Local Player & Autonomous Pet Presence Payload Builders
  // --------------------------------------------------------------------------
  function getLocalPlayerCoords() {
    const eng = getEngine();
    const st = getDSState();
    const engPlayer = eng && typeof eng.getPlayer === 'function' ? eng.getPlayer() : null;
    const x = clampNum(
      engPlayer && Number.isFinite(engPlayer.x) ? engPlayer.x : st?.playerPos?.x,
      0.03,
      0.97,
      0.392
    );
    const y = clampNum(
      engPlayer && Number.isFinite(engPlayer.y) ? engPlayer.y : st?.playerPos?.y,
      0.06,
      0.95,
      0.422
    );
    const mapId = normalizeMapId(
      (eng && typeof eng.getCurrentScene === 'function' && eng.getCurrentScene()) ||
      st?.currentMap ||
      'studio'
    );
    return { x, y, mapId };
  }

  function buildMyPetStatePayload() {
    const ds = getDS();
    const st = getDSState();
    let customPet = null;
    if (ds && typeof ds.getCustomAiPet === 'function') {
      try { customPet = ds.getCustomAiPet(); } catch (_) {}
    }
    if (!customPet && st && st.customAiPet && typeof st.customAiPet === 'object') {
      customPet = st.customAiPet;
    }
    if (!customPet || customPet.active === false || customPet.recalled === true) return null;
    if (!customPet.name && !customPet.species && !customPet.emoji && !customPet.id) return null;

    const petAi = global.OasisModules && global.OasisModules.PetGardenAI;
    let petStatus = null;
    let guardQuota = null;
    if (petAi && typeof petAi.getStatus === 'function') {
      try { petStatus = petAi.getStatus(); } catch (_) {}
    }
    if (petAi && typeof petAi.getGuardQuotaSummary === 'function') {
      try { guardQuota = petAi.getGuardQuotaSummary({ ds, st, petObj: customPet }); } catch (_) {}
    }

    const trophiesMod = global.OasisModules && global.OasisModules.GardenLootTrophies;
    let trophies = null;
    if (trophiesMod) {
      try {
        if (typeof trophiesMod.getEquippedTrophies === 'function') {
          trophies = trophiesMod.getEquippedTrophies(customPet);
        } else if (typeof trophiesMod.getPetTrophies === 'function') {
          trophies = trophiesMod.getPetTrophies(customPet);
        }
      } catch (_) {}
    }

    const mode = cleanSingleLine(petStatus?.mode || 'patrol', 32, 'patrol');
    const isAwayInNeighbor = mode === 'away_in_neighbor';
    const petMapId = isAwayInNeighbor ? 'neighbor' : 'workshop';
    const neighborDeptId = isAwayInNeighbor
      ? cleanSingleLine(
          petStatus?.expedition?.deptId ||
          petStatus?.expedition?.targetDeptId ||
          st?.activeNeighborDeptId ||
          'dept_search',
          32,
          'dept_search'
        )
      : '';

    const px = clampNum(petStatus?.x, 0.06, 0.94, 0.465);
    const py = clampNum(petStatus?.y, 0.14, 0.90, 0.565);
    const facing = petStatus?.facing === -1 ? -1 : 1;
    const rawBubble = (petStatus?.raidAnim && petStatus.raidAnim.stealLine) ||
      petStatus?.currentBubble ||
      (isAwayInNeighbor ? '🕵️ 潜入邻园寻果中' : '🛡️ 帮全组护园中');

    const cleanTrophies = trophies && typeof trophies === 'object'
      ? {
          guardCount: Math.max(0, Math.floor(Number(trophies.guardCount) || 0)),
          showGuardShield: Boolean(trophies.showGuardShield),
          raidCount: Math.max(0, Math.floor(Number(trophies.raidCount) || 0)),
          latestDeptId: cleanSingleLine(trophies.latestDeptId || '', 32, ''),
          showFruitHat: Boolean(trophies.showFruitHat),
        }
      : null;

    return {
      id: cleanSingleLine(customPet.id || `pet_${myPeerId.slice(-6)}`, 48, `pet_${myPeerId.slice(-6)}`),
      name: cleanSingleLine(customPet.name || 'AI灵宠', 32, 'AI灵宠'),
      emoji: cleanSingleLine(customPet.emoji || '🐾', 12, '🐾'),
      species: cleanSingleLine(customPet.species || 'otter', 24, 'otter').toLowerCase(),
      spriteKey: cleanSingleLine(customPet.spriteKey || '', 40, ''),
      auraHex: cleanSingleLine(customPet.auraHex || '#38bdf8', 16, '#38bdf8'),
      movementStyle: cleanSingleLine(customPet.movementStyle || 'bouncy', 24, 'bouncy'),
      vfxStyle: cleanSingleLine(customPet.vfxStyle || 'sparkle', 24, 'sparkle'),
      palette: (customPet.palette && typeof customPet.palette === 'object' && !Array.isArray(customPet.palette))
        ? customPet.palette
        : null,
      pixelFrames: Array.isArray(customPet.pixelFrames) ? customPet.pixelFrames.slice(0, 4) : null,
      trophies: cleanTrophies,
      mapId: petMapId,
      neighborDeptId,
      x: Number(px.toFixed(4)),
      y: Number(py.toFixed(4)),
      facing,
      mode,
      level: Math.max(1, Math.min(4, Math.floor(Number(guardQuota?.level ?? customPet.level) || 1))),
      dailyGuardCap: Math.max(5, Math.floor(Number(guardQuota?.dailyGuardCap ?? customPet.dailyGuardCap) || 5)),
      dailyGuardedStarlight: Math.max(0, Math.floor(Number(guardQuota?.dailyGuardedStarlight ?? customPet.dailyGuardedStarlight) || 0)),
      bubble: cleanSingleLine(rawBubble, 72, '🛡️ 帮全组护园中'),
    };
  }

  function normalizeRemotePetState(rawPetState, fallbackName, fallbackEmoji) {
    let ps = rawPetState;
    if (typeof ps === 'string' && ps.trim().startsWith('{')) {
      try { ps = JSON.parse(ps); } catch (_) { ps = null; }
    }
    if (!ps || typeof ps !== 'object' || Array.isArray(ps)) {
      if (!fallbackName && !fallbackEmoji) return null;
      return null;
    }
    const mode = cleanSingleLine(ps.mode || 'patrol', 32, 'patrol');
    const isNeighbor = mode === 'away_in_neighbor' || String(ps.mapId || '').toLowerCase() === 'neighbor';
    return {
      id: cleanSingleLine(ps.id || '', 48, ''),
      name: cleanSingleLine(ps.name || fallbackName || 'AI灵宠', 32, 'AI灵宠'),
      emoji: cleanSingleLine(ps.emoji || fallbackEmoji || '🐾', 12, '🐾'),
      species: cleanSingleLine(ps.species || 'otter', 24, 'otter').toLowerCase(),
      spriteKey: cleanSingleLine(ps.spriteKey || '', 40, ''),
      auraHex: cleanSingleLine(ps.auraHex || '#38bdf8', 16, '#38bdf8'),
      movementStyle: cleanSingleLine(ps.movementStyle || 'bouncy', 24, 'bouncy'),
      vfxStyle: cleanSingleLine(ps.vfxStyle || 'sparkle', 24, 'sparkle'),
      palette: (ps.palette && typeof ps.palette === 'object' && !Array.isArray(ps.palette)) ? ps.palette : null,
      pixelFrames: Array.isArray(ps.pixelFrames) ? ps.pixelFrames.slice(0, 4) : null,
      trophies: (ps.trophies && typeof ps.trophies === 'object' && !Array.isArray(ps.trophies)) ? ps.trophies : null,
      mapId: isNeighbor ? 'neighbor' : 'workshop',
      neighborDeptId: isNeighbor ? cleanSingleLine(ps.neighborDeptId || '', 32, '') : '',
      x: clampNum(ps.x, 0.06, 0.94, 0.465),
      y: clampNum(ps.y, 0.14, 0.90, 0.565),
      facing: Number(ps.facing) < 0 ? -1 : 1,
      mode: isNeighbor ? 'away_in_neighbor' : mode,
      bubble: cleanSingleLine(ps.bubble || (isNeighbor ? '🕵️ 潜入邻园寻果中' : '🛡️ 帮全组护园中'), 72, '🛡️ 帮全组护园中'),
    };
  }

  function sampleLocalMotionState(x, y) {
    const nowMs = getPerfNowMs();
    const eng = getEngine();
    const engPlayer = eng && typeof eng.getPlayer === 'function' ? eng.getPlayer() : null;
    if (engPlayer && (engPlayer.facing === 1 || engPlayer.facing === -1)) {
      lastLocalFacing = engPlayer.facing;
    }
    let vx = 0;
    let vy = 0;
    if (lastSampleTimeMs > 0 && lastSamplePosX >= 0 && lastSamplePosY >= 0) {
      const dtSec = Math.max(0.016, (nowMs - lastSampleTimeMs) * 0.001);
      if (dtSec <= 1.5) {
        vx = clampNum((x - lastSamplePosX) / dtSec, -1.5, 1.5, 0);
        vy = clampNum((y - lastSamplePosY) / dtSec, -1.5, 1.5, 0);
      }
    }
    if (Math.abs(vx) > 0.005) {
      lastLocalFacing = vx < 0 ? -1 : 1;
    }
    lastSamplePosX = x;
    lastSamplePosY = y;
    lastSampleTimeMs = nowMs;
    lastLocalVx = vx;
    lastLocalVy = vy;
    const speed = Math.hypot(vx, vy);
    const walking = Boolean(speed > 0.01 || (engPlayer && Number(engPlayer.walkPhase) > 0));
    return {
      vx: Number(vx.toFixed(4)),
      vy: Number(vy.toFixed(4)),
      speed,
      walking,
      facing: lastLocalFacing,
    };
  }

  function buildLocalPresencePayload() {
    const st = getDSState();
    const { x, y, mapId } = getLocalPlayerCoords();
    const officeZone = getActiveOfficeZone();
    const oz = global.OasisModules && global.OasisModules.OfficeZones;

    const anonName = getMyAnonName();
    const role = getMyRoleShort();
    const species = getMySpecies();
    const deptId = getMyDeptId();
    const deptName = getMyDeptName();
    const { outfitId, outfit } = getMyOutfitSnapshot();
    const motion = sampleLocalMotionState(x, y);
    const statusKey = st?.astral
      ? 'astral'
      : cleanSingleLine(st?.infoflowStatus || st?.myPresence || 'focus', 24, 'focus');

    const assignedDeskCode = cleanSingleLine(
      (oz && typeof oz.getAssignedDeskCode === 'function' ? oz.getAssignedDeskCode() : '') ||
      st?.assignedDeskCode ||
      '',
      16,
      ''
    );
    const deskCode = cleanSingleLine(
      (oz && typeof oz.getDeskDisplayCode === 'function' && Number.isInteger(st?.deskIndex)
        ? oz.getDeskDisplayCode(st.deskIndex, officeZone)
        : '') ||
      st?.deskCode ||
      assignedDeskCode ||
      'D-08',
      16,
      'D-08'
    );

    const petState = buildMyPetStatePayload();
    const petName = petState ? cleanSingleLine(petState.name, 32, '') : '';
    const petEmoji = petState ? cleanSingleLine(petState.emoji, 12, '') : '';

    return {
      peerId: myPeerId,
      anonName,
      role,
      species,
      deptId,
      deptName,
      outfitId,
      outfit,
      statusKey,
      mapId,
      officeZone,
      countryWing: (global.DioramaScene && typeof global.DioramaScene.getCountryWing === 'function')
        ? global.DioramaScene.getCountryWing()
        : ((global.DioramaState && typeof global.DioramaState.getCountryWing === 'function')
            ? global.DioramaState.getCountryWing()
            : 'cn'),
      skillRoleZone: String((getDS()?.getSkillGardenZone?.()?.roleZone) || (getDSState() && (getDSState().skillRoleZone || getDSState().activeSkillRoleZone)) || 'synclub').toLowerCase(),
      skillGardenMap: String((getDSState() && getDSState().activeSkillGardenMap) || 'cn').toLowerCase(),
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      vx: motion.vx,
      vy: motion.vy,
      walking: motion.walking,
      facing: motion.facing,
      deskCode,
      assignedDeskCode: assignedDeskCode || deskCode,
      pet: petState,
      petName,
      petEmoji,
      petState,
      sinceSeq: lastInboxSeq,
    };
  }

  // --------------------------------------------------------------------------
  // 5. Gentle Rate-Limited Whisper (for passive ambient events)
  // --------------------------------------------------------------------------
  function maybeWhisper(message) {
    const clean = cleanSingleLine(message, 140, '');
    if (!clean) return false;
    const now = Date.now();
    if (now - lastWhisperAt < WHISPER_COOLDOWN_MS) return false;

    if (typeof document !== 'undefined') {
      const onboard = document.getElementById('role-onboard-modal');
      if (onboard && onboard.classList && (onboard.classList.contains('open') || onboard.classList.contains('show'))) {
        return false;
      }
    }

    const ui = global.DioramaUI;
    if (ui && typeof ui.showWhisper === 'function') {
      lastWhisperAt = now;
      try {
        ui.showWhisper(clean);
        return true;
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  function isRecentlyPublishedKey(key, ttlMs = 6000) {
    const now = Date.now();
    for (const [k, ts] of recentPublishedKeys.entries()) {
      if (now - ts > 30000) recentPublishedKeys.delete(k);
    }
    const prev = recentPublishedKeys.get(key);
    if (prev && now - prev < ttlMs) return true;
    recentPublishedKeys.set(key, now);
    return false;
  }

  // --------------------------------------------------------------------------
  // 6. HUD Online & Unread Chat Indicator + Live Peer Modal Styles (ZERO Blur!)
  // --------------------------------------------------------------------------
  function ensureHudCoopStyles() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('oasis-live-coop-style')) return;
    const style = document.createElement('style');
    style.id = 'oasis-live-coop-style';
    // v31.0 Warm Storybook Parchment + Bold Ink Border styling — zero glass blur!
    style.textContent = [
      '.hud-live-coop-badge {',
      '  display: none;',
      '  align-items: center;',
      '  gap: 3px;',
      '  margin-left: 3px;',
      '  padding: 1.5px 7px;',
      '  border-radius: 999px;',
      '  background-color: #DCFCE7;',
      '  border: 1.5px solid #166534;',
      '  color: #166534;',
      '  font-size: 10.5px;',
      '  font-weight: 900;',
      '  line-height: 1.25;',
      '  white-space: nowrap;',
      '  pointer-events: none;',
      '}',
      '.hud-live-coop-badge.active {',
      '  display: inline-flex;',
      '}',
      '.hud-live-unread-badge {',
      '  display: none;',
      '  align-items: center;',
      '  gap: 2px;',
      '  margin-left: 3px;',
      '  padding: 1.5px 7px;',
      '  border-radius: 999px;',
      '  background-color: #DC2626;',
      '  border: 1.5px solid #1E1B18;',
      '  color: #FFFFFF;',
      '  font-size: 10.5px;',
      '  font-weight: 900;',
      '  line-height: 1.25;',
      '  white-space: nowrap;',
      '  pointer-events: none;',
      '}',
      '.hud-live-unread-badge.active {',
      '  display: inline-flex;',
      '}',
      '#live-peer-interact-modal {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 96;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 14px;',
      '  background-color: rgba(30, 27, 24, 0.52);',
      '}',
      '#live-peer-interact-modal.show {',
      '  display: flex;',
      '}',
      '.live-peer-card {',
      '  width: min(500px, calc(100vw - 24px));',
      '  max-height: calc(100vh - 28px);',
      '  overflow-y: auto;',
      '  border-radius: 20px;',
      '  background-color: #FFF8EA;',
      '  border: 3px solid #1E1B18;',
      '  box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);',
      '  padding: 16px 18px 14px;',
      '  color: #1E1B18;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;',
      '}',
      '.live-peer-head {',
      '  display: flex;',
      '  align-items: flex-start;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding-bottom: 11px;',
      '  border-bottom: 2px solid #1E1B18;',
      '}',
      '.live-peer-avatar-orb {',
      '  width: 46px;',
      '  height: 46px;',
      '  border-radius: 14px;',
      '  background-color: #F4E4C1;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  font-size: 24px;',
      '  flex-shrink: 0;',
      '}',
      '.live-peer-actions-row {',
      '  display: grid;',
      '  grid-template-columns: repeat(3, minmax(0, 1fr));',
      '  gap: 8px;',
      '  margin-top: 12px;',
      '}',
      '.live-peer-act-btn {',
      '  padding: 8px 7px;',
      '  border-radius: 12px;',
      '  border: 2px solid #1E1B18;',
      '  background-color: #FAF1DE;',
      '  color: #1E1B18;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  cursor: pointer;',
      '  text-align: center;',
      '  line-height: 1.3;',
      '  box-shadow: 0 3px 0 #1E1B18;',
      '  transition: transform 0.12s ease, background-color 0.12s ease;',
      '}',
      '.live-peer-act-btn:hover:not(:disabled) {',
      '  transform: translateY(-1px);',
      '  background-color: #FDE68A;',
      '}',
      '.live-peer-act-btn.gold {',
      '  background-color: #F59E0B;',
      '  color: #1E1B18;',
      '}',
      '.live-peer-act-btn.pending {',
      '  background-color: #FEF3C7;',
      '  color: #92400E;',
      '}',
      '.live-peer-act-btn.friend-done {',
      '  background-color: #16A34A;',
      '  color: #FFFFFF;',
      '}',
      '.live-peer-act-btn.sky {',
      '  background-color: #E0F2FE;',
      '  color: #0369A1;',
      '}',
      '.live-peer-act-btn.tea {',
      '  background-color: #F3E8FF;',
      '  color: #6B21A8;',
      '}',
      '.live-peer-act-btn:disabled {',
      '  opacity: 0.65;',
      '  cursor: default;',
      '  box-shadow: none;',
      '}',
      '.live-peer-chat-box {',
      '  margin-top: 12px;',
      '  padding: 11px;',
      '  border-radius: 14px;',
      '  background-color: #F5EBD6;',
      '  border: 2px solid #2A231D;',
      '}',
      '.live-peer-chat-list {',
      '  max-height: 175px;',
      '  min-height: 74px;',
      '  overflow-y: auto;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '  padding-right: 3px;',
      '}',
      '.live-chat-msg {',
      '  max-width: 85%;',
      '  padding: 7px 11px;',
      '  border-radius: 12px;',
      '  font-size: 12.5px;',
      '  line-height: 1.45;',
      '  word-break: break-word;',
      '}',
      '.live-chat-msg.mine {',
      '  align-self: flex-end;',
      '  background-color: #DCFCE7;',
      '  border: 1.5px solid #166534;',
      '  color: #14532D;',
      '}',
      '.live-chat-msg.theirs {',
      '  align-self: flex-start;',
      '  background-color: #FFFFFF;',
      '  border: 1.5px solid #2A231D;',
      '  color: #1E1B18;',
      '}',
      '.live-peer-chat-form {',
      '  display: flex;',
      '  gap: 6px;',
      '  margin-top: 8px;',
      '}',
      '.live-peer-chat-inp {',
      '  flex: 1;',
      '  min-width: 0;',
      '  padding: 8px 11px;',
      '  border-radius: 10px;',
      '  border: 2px solid #2A231D;',
      '  background-color: #FFFFFF;',
      '  color: #1E1B18;',
      '  font-size: 13px;',
      '  outline: none;',
      '}',
      '.live-peer-chat-inp:focus {',
      '  border-color: #D97706;',
      '}',
      '.live-peer-foot {',
      '  margin-top: 10px;',
      '  padding-top: 9px;',
      '  border-top: 2px dashed rgba(42, 35, 29, 0.22);',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '  font-size: 11.5px;',
      '  color: #574B3F;',
      '}',
      '.live-peer-nick-link {',
      '  background: transparent;',
      '  border: none;',
      '  color: #0369A1;',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '  padding: 2px 4px;',
      '}',
      '.live-peer-nick-link:hover {',
      '  color: #B45309;',
      '  text-decoration: underline;',
      '}',
      '.live-friends-sec {',
      '  padding: 12px 14px;',
      '  border-radius: 16px;',
      '  background-color: #F5EBD6;',
      '  border: 2px solid #1E1B18;',
      '  margin-bottom: 10px;',
      '  color: #1E1B18;',
      '}',
      '.live-friend-item {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 8px 10px;',
      '  border-radius: 12px;',
      '  background-color: #FFFFFF;',
      '  border: 2px solid #2A231D;',
      '  color: #1E1B18;',
      '}',
      '.live-friend-item.is-mutual {',
      '  border-color: #1E1B18;',
      '  background-color: #FEF3C7;',
      '}',
      '.live-friend-item.is-incoming {',
      '  border-color: #166534;',
      '  background-color: #ECFDF5;',
      '}',
      '#oasis-friend-chat-toast {',
      '  position: fixed;',
      '  bottom: 108px;',
      '  right: 14px;',
      '  width: 332px;',
      '  max-width: calc(100vw - 24px);',
      '  z-index: 9400;',
      '  display: none;',
      '  flex-direction: column;',
      '  gap: 8px;',
      '  padding: 12px 14px;',
      '  border-radius: 18px;',
      '  background-color: #FFF8EA;',
      '  border: 3px solid #1E1B18;',
      '  box-shadow: 0 6px 0 #1E1B18, 0 16px 32px rgba(30, 27, 24, 0.24);',
      '  color: #1E1B18;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;',
      '}',
      '#oasis-friend-chat-toast.show {',
      '  display: flex;',
      '}',
      '.oasis-chat-toast-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 6px;',
      '  padding-bottom: 7px;',
      '  border-bottom: 2px solid #1E1B18;',
      '}',
      '.oasis-chat-toast-title {',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '  flex: 1;',
      '  min-width: 0;',
      '}',
      '.oasis-chat-toast-btn {',
      '  padding: 3.5px 8px;',
      '  border-radius: 8px;',
      '  border: 1.5px solid #1E1B18;',
      '  background-color: #FAF1DE;',
      '  color: #1E1B18;',
      '  font-size: 11px;',
      '  font-weight: 800;',
      '  cursor: pointer;',
      '  white-space: nowrap;',
      '}',
      '.oasis-chat-toast-btn:hover {',
      '  background-color: #FDE68A;',
      '}',
      '.oasis-chat-toast-msgs {',
      '  max-height: 156px;',
      '  min-height: 52px;',
      '  overflow-y: auto;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 5px;',
      '  padding-right: 2px;',
      '}',
      '.oasis-chat-toast-form {',
      '  display: flex;',
      '  gap: 6px;',
      '  align-items: center;',
      '}',
      '.oasis-chat-toast-inp {',
      '  flex: 1;',
      '  min-width: 0;',
      '  height: 32px;',
      '  padding: 0 10px;',
      '  border-radius: 10px;',
      '  border: 2px solid #2A231D;',
      '  background-color: #FFFFFF;',
      '  color: #1E1B18;',
      '  font-size: 12.5px;',
      '  outline: none;',
      '}',
      '.oasis-chat-toast-inp:focus {',
      '  border-color: #D97706;',
      '}',
      '.oasis-chat-toast-send {',
      '  height: 32px;',
      '  padding: 0 12px;',
      '  border-radius: 10px;',
      '  border: 2px solid #1E1B18;',
      '  background-color: #16A34A;',
      '  color: #FFFFFF;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  cursor: pointer;',
      '  flex-shrink: 0;',
      '}',
      '.oasis-chat-toast-send:hover {',
      '  background-color: #047857;',
      '  border-color: #fbbf24;',
      '}',
      '#oasis-global-announcement-modal {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 9920;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 20px;',
      '  background-color: rgba(30, 27, 24, 0.56);',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif;',
      '}',
      '.oasis-ann-card {',
      '  width: min(490px, 94vw);',
      '  border-radius: 18px;',
      '  background: #FFF8EA;',
      '  border: 3px solid #1E1B18;',
      '  box-shadow: 0 8px 0 #1E1B18, 0 22px 44px rgba(30, 27, 24, 0.36);',
      '  color: #1E1B18;',
      '  padding: 20px 22px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 13px;',
      '}',
      '.oasis-ann-card.level-urgent {',
      '  border-color: #1E1B18;',
      '  background: #FFF3EF;',
      '}',
      '.oasis-ann-card.level-celebrate {',
      '  border-color: #1E1B18;',
      '  background: #F4FBF4;',
      '}',
      '.oasis-ann-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '  padding-bottom: 10px;',
      '  border-bottom: 2px solid #1E1B18;',
      '}',
      '.oasis-ann-badge {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 4px;',
      '  padding: 2.5px 10px;',
      '  border-radius: 999px;',
      '  font-size: 11px;',
      '  font-weight: 900;',
      '  background: #FDE68A;',
      '  border: 2px solid #1E1B18;',
      '  color: #1E1B18;',
      '}',
      '.oasis-ann-badge.level-urgent {',
      '  background: #FECDD3;',
      '  border-color: #1E1B18;',
      '  color: #881337;',
      '}',
      '.oasis-ann-badge.level-celebrate {',
      '  background: #BBF7D0;',
      '  border-color: #1E1B18;',
      '  color: #14532D;',
      '}',
      '.oasis-ann-title {',
      '  font-size: 17px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  line-height: 1.4;',
      '}',
      '.oasis-ann-body {',
      '  font-size: 14px;',
      '  color: #3D332B;',
      '  line-height: 1.68;',
      '  white-space: pre-wrap;',
      '  word-break: break-word;',
      '  max-height: 44vh;',
      '  overflow-y: auto;',
      '  background: #FFFFFF;',
      '  border: 2px solid #1E1B18;',
      '  border-radius: 12px;',
      '  padding: 12px 14px;',
      '}',
      '.oasis-ann-foot {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  padding-top: 8px;',
      '  border-top: 2px dashed rgba(30, 27, 24, 0.25);',
      '}',
      '.oasis-ann-ok-btn {',
      '  appearance: none;',
      '  padding: 8px 22px;',
      '  border-radius: 10px;',
      '  background: #F59E0B;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 0 3px 0 #1E1B18;',
      '  color: #1E1B18;',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  cursor: pointer;',
      '}',
      '.oasis-ann-ok-btn:hover {',
      '  transform: translateY(-1px);',
      '  background: #FBBF24;',
      '}',
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function updateHudOnlineIndicator() {
    if (typeof document === 'undefined') return;
    const friendsBtn = document.getElementById('hud-friends-btn');
    if (!friendsBtn) return;

    ensureHudCoopStyles();

    let badge = document.getElementById('hud-live-coop-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.id = 'hud-live-coop-badge';
      badge.className = 'hud-live-coop-badge';
      badge.setAttribute('aria-live', 'polite');
      friendsBtn.appendChild(badge);
    }

    let unreadEl = document.getElementById('hud-live-unread-badge');
    if (!unreadEl) {
      unreadEl = document.createElement('span');
      unreadEl.id = 'hud-live-unread-badge';
      unreadEl.className = 'hud-live-unread-badge';
      friendsBtn.appendChild(unreadEl);
    }

    pruneStalePeers();
    const activePeers = Array.from(peersById.values());
    const totalOnline = getOnlineCount();
    const ds = getDS();
    const st = getDSState();

    // Update combined friend counter (`NPC friends + Live mutual friends`)
    const cntEl = document.getElementById('hud-friends-cnt');
    if (cntEl && ds) {
      const npcCount = typeof ds.getFriendsList === 'function' ? ds.getFriendsList().length : 0;
      const totalFriends = npcCount + liveFriendsMap.size;
      cntEl.textContent = String(totalFriends);
      friendsBtn.classList.toggle('has-friends', totalFriends > 0 || unreadChatCount > 0);
    }

    if (!friendsBtn.dataset.baseTitle) {
      friendsBtn.dataset.baseTitle = friendsBtn.getAttribute('title') || '';
    }

    const curLang = (global.OasisI18n && typeof global.OasisI18n.getLang === 'function')
      ? global.OasisI18n.getLang()
      : (st && st.lang ? st.lang : 'zh');
    badge.textContent = curLang === 'en' ? `🟢 ${totalOnline} Live` : (curLang === 'ja' ? `🟢 ${totalOnline}名オンライン` : `🟢 ${totalOnline}人在线`);
    badge.classList.add('active');

    if (unreadChatCount > 0) {
      unreadEl.textContent = `💬 ${unreadChatCount > 99 ? '99+' : unreadChatCount}`;
      unreadEl.classList.add('active');
    } else {
      unreadEl.textContent = '';
      unreadEl.classList.remove('active');
    }

    const names = activePeers
      .slice(0, 4)
      .map(p => p.displayName || formatPeerDisplayName(p.anonName))
      .join('、');
    const baseTitle = friendsBtn.dataset.baseTitle;
    const namesSuffix = names ? `：${names}${activePeers.length > 4 ? '…' : ''}` : '';
    friendsBtn.setAttribute(
      'title',
      `${baseTitle} · 🟢 绿洲实时在线 (${totalOnline}人)${namesSuffix}`
    );
  }

  // --------------------------------------------------------------------------
  // 7. Local Social Persistence Mirror (`localStorage` + `DioramaState.friends`)
  // --------------------------------------------------------------------------
  function mirrorLiveFriendToDioramaState(friendObj) {
    if (!friendObj || !friendObj.friendPeerId) return;
    const ds = getDS();
    const st = getDSState();
    if (!st) return;
    const fKey = `live_${friendObj.friendPeerId}`;
    const existing = st.friends && st.friends[fKey];
    if (existing && existing.name === friendObj.anonName) return;
    const entry = {
      cwId: fKey,
      isLivePeer: true,
      peerId: friendObj.friendPeerId,
      name: friendObj.anonName || friendObj.displayName || '绿洲队友',
      species: friendObj.species || 'otter',
      role: friendObj.role || 'ProdBuilder',
      addedAt: Number(friendObj.addedAt) > 1e11 ? Number(friendObj.addedAt) : Date.now(),
    };
    if (ds && typeof ds.batch === 'function') {
      ds.batch(s => {
        if (!s.friends || typeof s.friends !== 'object') s.friends = {};
        s.friends[fKey] = entry;
      });
      try { ds.saveNow?.(); } catch (_) {}
    } else {
      if (!st.friends || typeof st.friends !== 'object') st.friends = {};
      st.friends[fKey] = entry;
    }
  }

  function persistLocalSocialCache() {
    try {
      if (!global.localStorage) return;
      const friendsArr = Array.from(liveFriendsMap.values()).slice(0, 64);
      const chatsObj = {};
      for (const [fpid, arr] of friendChatsByPeer.entries()) {
        chatsObj[fpid] = arr.slice(-40);
      }
      global.localStorage.setItem(
        `${LIVE_SOCIAL_STORAGE_PREFIX}${myPeerId}`,
        JSON.stringify({ lastInboxSeq, friends: friendsArr, chats: chatsObj })
      );
    } catch (_) {}
  }

  function hydrateLocalSocialCache() {
    try {
      if (!global.localStorage) return;
      const raw = global.localStorage.getItem(`${LIVE_SOCIAL_STORAGE_PREFIX}${myPeerId}`);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (Number.isFinite(Number(parsed.lastInboxSeq))) {
        lastInboxSeq = Math.max(lastInboxSeq, Math.floor(Number(parsed.lastInboxSeq)));
      }
      if (Array.isArray(parsed.friends)) {
        for (const f of parsed.friends) {
          if (!f || !f.friendPeerId || f.friendPeerId === myPeerId) continue;
          liveFriendsMap.set(f.friendPeerId, {
            ...f,
            displayName: formatPeerDisplayName(f.anonName || f.displayName),
          });
          rewardedLiveFriendPeers.add(f.friendPeerId);
        }
      }
      if (parsed.chats && typeof parsed.chats === 'object') {
        for (const fpid of Object.keys(parsed.chats)) {
          if (Array.isArray(parsed.chats[fpid])) {
            friendChatsByPeer.set(fpid, parsed.chats[fpid].slice(-50));
          }
        }
      }
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // 8. Peer, Pet, Shared Garden, SharedWork & RaidEvent Normalization
  // --------------------------------------------------------------------------
  function pruneStalePeers() {
    const nowSec = Date.now() * 0.001;
    let changed = false;
    for (const [id, p] of peersById.entries()) {
      if (id === myPeerId || nowSec - (p.lastSeenLocalSec || p.updatedAt || 0) > PEER_STALE_SEC) {
        peersById.delete(id);
        changed = true;
      }
    }
    return changed;
  }

  function stripCollisionTag(name) {
    return String(name || '').replace(/\s*#\d{2,4}\s*$/, '').trim();
  }

  function isServerDisambiguatedVariant(serverAnonName, localAnonName) {
    const srv = String(serverAnonName || '').trim();
    const loc = String(localAnonName || '').trim();
    if (!srv || !loc || srv === loc) return false;
    const m = srv.match(/^(.*?)\s*(#\d{2,4})\s*$/);
    if (!m) return false;
    const srvBase = m[1].trim();
    const locBase = stripCollisionTag(loc);
    return Boolean(srvBase && (srvBase === loc || srvBase === locBase));
  }

  function upsertRemotePeer(rawPeer, opts = {}) {
    if (!rawPeer || typeof rawPeer !== 'object') return null;
    const peerId = cleanSingleLine(rawPeer.peerId || rawPeer.peer_id, 80, '');
    if (!peerId || peerId === myPeerId) return null;

    const nowMs = Date.now();
    const nowSec = nowMs * 0.001;
    const incomingServerUpdatedAt = Number(rawPeer.updatedAt || rawPeer.updated_at) || 0;
    const isFromBc = Boolean(opts.fromBc);
    const isFromSse = Boolean(opts.fromSse);
    const isFromHttp = Boolean(opts.fromHttp);
    const isServerSource = isFromHttp || isFromSse || (!isFromBc && incomingServerUpdatedAt > 0);

    const prev = peersById.get(peerId);

    if (isFromBc) {
      recentBcLeaves.delete(peerId);
      const bcSentAtMs = Number(opts.bcSentAtMs) || 0;
      if (prev && prev.lastBcSentAtMs > 0 && bcSentAtMs > 0 && bcSentAtMs < prev.lastBcSentAtMs) {
        return prev;
      }
    } else if (isServerSource) {
      const leftAtMs = recentBcLeaves.get(peerId) || 0;
      if (leftAtMs > 0) {
        const reqStart = Number(opts.requestStartedAtMs) || 0;
        if ((reqStart > 0 && reqStart < leftAtMs) || (nowMs - leftAtMs < 2000)) {
          return prev || null;
        }
        if (nowMs - leftAtMs >= 8000) {
          recentBcLeaves.delete(peerId);
        }
      }
    }

    let anonName = cleanSingleLine(
      rawPeer.anonName || rawPeer.anon_name,
      48,
      prev ? prev.anonName : '绿洲同事'
    );

    if (isServerSource && prev) {
      const sseSeq = Number(opts.sseSeq) || 0;
      if (isFromSse && sseSeq > 0 && prev.lastSsePeerSeq > 0 && sseSeq < prev.lastSsePeerSeq) {
        return prev;
      }
      if (
        incomingServerUpdatedAt > 0 &&
        prev.serverUpdatedAt > 0 &&
        incomingServerUpdatedAt < prev.serverUpdatedAt - 0.002
      ) {
        return prev;
      }
      const reqStart = Number(opts.requestStartedAtMs) || 0;
      if (
        isFromHttp &&
        reqStart > 0 &&
        prev.lastServerSyncMs > 0 &&
        reqStart < prev.lastServerSyncMs &&
        (!incomingServerUpdatedAt || incomingServerUpdatedAt <= prev.serverUpdatedAt + 0.002)
      ) {
        return prev;
      }
      if (prev.lastBcAtMs > 0 && !isServerDisambiguatedVariant(anonName, prev.anonName)) {
        if (isFromHttp && reqStart > 0 && reqStart < prev.lastBcAtMs) {
          return prev;
        }
        if (prev.bcPendingServerAck) {
          const bcAgeMs = nowMs - (prev.lastBcPresenceAtMs || prev.lastBcAtMs);
          if (
            prev.serverUpdatedAtAtLastBc > 0 &&
            incomingServerUpdatedAt > 0 &&
            incomingServerUpdatedAt <= prev.serverUpdatedAtAtLastBc + 0.002 &&
            bcAgeMs < 3000
          ) {
            return prev;
          }
          if (prev.serverUpdatedAtAtLastBc === 0 && bcAgeMs < 2500 && anonName !== prev.anonName) {
            return prev;
          }
        }
      }
    }

    if (isFromBc && prev && prev.serverUpdatedAt > 0 && isServerDisambiguatedVariant(prev.anonName, anonName)) {
      anonName = prev.anonName;
    }

    const nextMapId = normalizeMapId(rawPeer.mapId || rawPeer.map_id || (prev ? prev.mapId : 'studio'));

    const rawAssignedDesk = cleanSingleLine(
      rawPeer.assignedDeskCode || rawPeer.assigned_desk_code || (prev ? prev.assignedDeskCode : '') || '',
      16,
      ''
    );
    const rawDeskCode = cleanSingleLine(
      rawPeer.deskCode || rawPeer.desk_code || rawAssignedDesk || (prev ? prev.deskCode : '') || 'D-08',
      16,
      'D-08'
    );
    const parsedAssigned = parseDeskCodeInfo(rawAssignedDesk);
    const parsedDesk = parseDeskCodeInfo(rawDeskCode);
    const effectiveDeskInfo = parsedAssigned || parsedDesk;

    const rawZone = rawPeer.officeZone || rawPeer.office_zone || rawPeer.assignedZone || rawPeer.assigned_zone || rawPeer.zone;
    const officeZone = rawZone
      ? normalizeZoneId(rawZone)
      : (prev && prev.officeZone ? prev.officeZone : (effectiveDeskInfo ? effectiveDeskInfo.zoneId : 'zone_1'));

    const hasExplicitX = rawPeer.x !== undefined && rawPeer.x !== null && Number.isFinite(Number(rawPeer.x));
    const hasExplicitY = rawPeer.y !== undefined && rawPeer.y !== null && Number.isFinite(Number(rawPeer.y));
    let targetX = clampNum(rawPeer.x, 0.03, 0.97, prev ? prev.x : 0.392);
    let targetY = clampNum(rawPeer.y, 0.06, 0.95, prev ? prev.y : 0.422);

    if (nextMapId === 'studio' && effectiveDeskInfo && effectiveDeskInfo.zoneId === officeZone) {
      const seatAnchor = resolveStudioDeskAnchor(effectiveDeskInfo.localIdx);
      const isDefaultD08Spawn = Math.hypot(targetX - 0.392, targetY - 0.422) < 0.008;
      if (!hasExplicitX || !hasExplicitY || (effectiveDeskInfo.localIdx !== 7 && isDefaultD08Spawn)) {
        targetX = seatAnchor.x;
        targetY = seatAnchor.y;
      } else if (Math.hypot(targetX - seatAnchor.x, targetY - seatAnchor.y) < 0.012) {
        targetX = seatAnchor.x;
        targetY = seatAnchor.y;
      }
    }

    const perfNow = getPerfNowMs();
    const sameMapAndZone = Boolean(prev && prev.mapId === nextMapId && (nextMapId !== 'studio' || prev.officeZone === officeZone));
    let displayX = targetX;
    let displayY = targetY;
    let facing = rawPeer.facing === -1 ? -1 : (rawPeer.facing === 1 ? 1 : (prev ? prev.facing : 1));
    let walkPhase = prev ? prev.walkPhase : 0;
    let vx = Number.isFinite(Number(rawPeer.vx)) ? clampNum(rawPeer.vx, -1.5, 1.5, 0) : 0;
    let vy = Number.isFinite(Number(rawPeer.vy)) ? clampNum(rawPeer.vy, -1.5, 1.5, 0) : 0;

    if (sameMapAndZone) {
      displayX = Number.isFinite(prev.displayX) ? prev.displayX : targetX;
      displayY = Number.isFinite(prev.displayY) ? prev.displayY : targetY;
      const dx = targetX - prev.x;
      const dy = targetY - prev.y;
      if (rawPeer.vx === undefined || rawPeer.vy === undefined) {
        const dtSrv = Math.max(0.08, (perfNow - (prev.lastServerUpdateMs || (perfNow - 220))) * 0.001);
        if (dtSrv <= 2.8) {
          vx = clampNum(dx / dtSrv, -1.5, 1.5, 0);
          vy = clampNum(dy / dtSrv, -1.5, 1.5, 0);
        }
      }
      if (Math.abs(dx) > 0.0015) {
        facing = dx >= 0 ? 1 : -1;
      } else if (Math.abs(vx) > 0.005) {
        facing = vx >= 0 ? 1 : -1;
      }
    }

    const posDelta = sameMapAndZone ? Math.hypot(targetX - prev.x, targetY - prev.y) : 0;
    const walking = rawPeer.walking !== undefined
      ? Boolean(rawPeer.walking)
      : Boolean(Math.hypot(vx, vy) > 0.012 || posDelta > 0.002);
    const lastMovedMs = (walking || posDelta > 0.0015) ? perfNow : (prev ? (prev.lastMovedMs || 0) : 0);

    const displayName = formatPeerDisplayName(anonName);
    const ownerTag = shortOwnerTag(anonName);
    const roleShort = normalizeRoleLabel(rawPeer.role || (prev ? prev.role : '') || 'ProdBuilder');
    const species = cleanSingleLine(rawPeer.species || rawPeer.avatarSpecies || (prev ? prev.species : ''), 24, 'otter').toLowerCase();
    const deptId = cleanSingleLine(rawPeer.deptId || rawPeer.dept_id || (prev ? prev.deptId : '') || 'dept_agent', 32, 'dept_agent');
    const deptName = cleanSingleLine(rawPeer.deptName || rawPeer.dept_name || DEPT_NAME_BY_ID[deptId] || (prev ? prev.deptName : '') || '新加坡智能体组', 48, '新加坡智能体组');
    let incomingOutfitObj = rawPeer.outfit && typeof rawPeer.outfit === 'object' ? rawPeer.outfit : null;
    const rawOutfitIdStr = String(
      rawPeer.outfitId || rawPeer.outfit_id || (typeof rawPeer.outfit === 'string' ? rawPeer.outfit : '') || incomingOutfitObj?.outfitId || (prev ? prev.outfitId : '') || 'outfit_001'
    ).trim();
    if (!incomingOutfitObj && rawOutfitIdStr.startsWith('mix|')) {
      const mParts = rawOutfitIdStr.split('|');
      incomingOutfitObj = {
        mode: 'custom',
        outfitId: 'custom_mix',
        headId: mParts[1] || 'head_none',
        topId: mParts[2] || 'top_bear_hoodie',
        accId: mParts[3] || 'acc_none',
        dyeId: mParts[4] || 'dye_default',
      };
    }
    const outfitId = cleanSingleLine(
      incomingOutfitObj ? (incomingOutfitObj.outfitId || 'custom_mix') : (rawOutfitIdStr === 'casual_hoodie' ? 'outfit_001' : rawOutfitIdStr),
      32,
      'outfit_001'
    );
    const rawOutfit = incomingOutfitObj || (
      rawPeer.outfit === undefined && prev && prev.outfit && typeof prev.outfit === 'object' && prev.outfitId === outfitId
        ? prev.outfit
        : null
    );
    const statusKey = cleanSingleLine(
      rawPeer.statusKey || rawPeer.status_key || (prev ? prev.statusKey : '') || 'focus',
      24,
      'focus'
    );
    const petName = cleanSingleLine(rawPeer.petName || rawPeer.pet_name, 32, '');
    const petEmoji = cleanSingleLine(rawPeer.petEmoji || rawPeer.pet_emoji, 12, '');
    const petState = normalizeRemotePetState(rawPeer.pet ?? rawPeer.petState ?? rawPeer.pet_state, petName, petEmoji);

    let petDisplayX = petState ? petState.x : 0.465;
    let petDisplayY = petState ? petState.y : 0.565;
    let petFacing = petState ? petState.facing : 1;
    if (petState && prev && prev.petState && prev.petState.mapId === petState.mapId) {
      if (Number.isFinite(prev.petDisplayX) && Number.isFinite(prev.petDisplayY)) {
        const jumpDist = Math.hypot(petState.x - prev.petDisplayX, petState.y - prev.petDisplayY);
        if (jumpDist <= 0.36) {
          petDisplayX = prev.petDisplayX;
          petDisplayY = prev.petDisplayY;
        }
      }
      const pdx = petState.x - prev.petState.x;
      if (Math.abs(pdx) > 0.002) {
        petFacing = pdx >= 0 ? 1 : -1;
      } else {
        petFacing = petState.facing || prev.petFacing || 1;
      }
    }

    const bcSentAtMs = Number(opts.bcSentAtMs) || 0;
    const bcSeq = Number(opts.bcSeq) || 0;
    const bcMetadataChanged = Boolean(
      isFromBc && (
        opts.bcType === 'presence' ||
        !prev ||
        anonName !== prev.anonName ||
        species !== prev.species ||
        roleShort !== prev.role ||
        deptId !== prev.deptId ||
        outfitId !== prev.outfitId ||
        statusKey !== prev.statusKey
      )
    );
    const nextServerUpdatedAt = isServerSource
      ? Math.max(prev ? (prev.serverUpdatedAt || 0) : 0, incomingServerUpdatedAt)
      : (prev ? (prev.serverUpdatedAt || 0) : 0);
    const nextLastServerSyncMs = isServerSource ? nowMs : (prev ? (prev.lastServerSyncMs || 0) : 0);
    const nextLastSsePeerSeq = (isFromSse && opts.sseSeq)
      ? Math.max(prev ? (prev.lastSsePeerSeq || 0) : 0, Number(opts.sseSeq) || 0)
      : (prev ? (prev.lastSsePeerSeq || 0) : 0);
    const nextLastBcAtMs = isFromBc ? nowMs : (prev ? (prev.lastBcAtMs || 0) : 0);
    const nextLastBcPresenceAtMs = (isFromBc && (opts.bcType === 'presence' || bcMetadataChanged))
      ? nowMs
      : (prev ? (prev.lastBcPresenceAtMs || 0) : 0);
    const nextLastBcSentAtMs = (isFromBc && bcSentAtMs > 0)
      ? bcSentAtMs
      : (prev ? (prev.lastBcSentAtMs || 0) : 0);
    const nextLastBcSeq = (isFromBc && bcSeq > 0)
      ? bcSeq
      : (prev ? (prev.lastBcSeq || 0) : 0);
    const nextServerUpdatedAtAtLastBc = isFromBc
      ? (prev ? (prev.serverUpdatedAt || 0) : 0)
      : (prev ? (prev.serverUpdatedAtAtLastBc || 0) : 0);
    let nextBcPendingServerAck = prev ? Boolean(prev.bcPendingServerAck) : false;
    if (isFromBc) {
      if (bcMetadataChanged) nextBcPendingServerAck = true;
    } else if (isServerSource) {
      nextBcPendingServerAck = false;
    }

    const record = {
      peerId,
      anonName,
      displayName,
      shortName: displayName,
      ownerTag,
      role: roleShort,
      roleShort,
      species,
      deptId,
      deptName,
      outfitId,
      outfit: rawOutfit || outfitId,
      statusKey,
      mapId: nextMapId,
      officeZone,
      countryWing: String(rawPeer.countryWing || rawPeer.country_wing || (prev && prev.countryWing) || 'cn').toLowerCase(),
      skillRoleZone: String(rawPeer.skillRoleZone || rawPeer.skill_role_zone || (prev && prev.skillRoleZone) || 'bizdriver').toLowerCase(),
      skillGardenMap: String(rawPeer.skillGardenMap || rawPeer.skill_garden_map || (prev && prev.skillGardenMap) || 'cn').toLowerCase(),
      x: targetX,
      y: targetY,
      vx,
      vy,
      walking,
      lastServerUpdateMs: perfNow,
      lastMovedMs,
      displayX,
      displayY,
      _lastInterpMapId: sameMapAndZone ? (prev._lastInterpMapId || nextMapId) : nextMapId,
      facing,
      walkPhase,
      deskCode: parsedDesk ? parsedDesk.code : rawDeskCode,
      assignedDeskCode: parsedAssigned ? parsedAssigned.code : (parsedDesk ? parsedDesk.code : ''),
      localDeskIdx: effectiveDeskInfo ? effectiveDeskInfo.localIdx : -1,
      petName: petState ? petState.name : petName,
      petEmoji: petState ? petState.emoji : petEmoji,
      petState,
      petDisplayX,
      petDisplayY,
      petFacing,
      updatedAt: incomingServerUpdatedAt || (prev ? (prev.updatedAt || 0) : 0) || nowSec,
      serverUpdatedAt: nextServerUpdatedAt,
      lastServerSyncMs: nextLastServerSyncMs,
      lastSsePeerSeq: nextLastSsePeerSeq,
      lastBcAtMs: nextLastBcAtMs,
      lastBcPresenceAtMs: nextLastBcPresenceAtMs,
      lastBcSentAtMs: nextLastBcSentAtMs,
      lastBcSeq: nextLastBcSeq,
      serverUpdatedAtAtLastBc: nextServerUpdatedAtAtLastBc,
      bcPendingServerAck: nextBcPendingServerAck,
      lastSeenLocalSec: nowSec,
      _seq: ++peerUpsertSeq,
    };

    peersById.set(peerId, record);

    // Keep live friend metadata fresh when friend is online
    if (liveFriendsMap.has(peerId)) {
      const fPrev = liveFriendsMap.get(peerId);
      const updatedFriend = {
        ...fPrev,
        anonName,
        displayName,
        species,
        role: roleShort,
        online: true,
        mapId: nextMapId,
        officeZone,
        deskCode: record.deskCode,
        x: targetX,
        y: targetY,
      };
      liveFriendsMap.set(peerId, updatedFriend);
      mirrorLiveFriendToDioramaState(updatedFriend);
    }

    if (peersById.size > MAX_PEERS) {
      const sorted = Array.from(peersById.values()).sort(
        (a, b) => (b.lastSeenLocalSec - a.lastSeenLocalSec) || ((b._seq || 0) - (a._seq || 0))
      );
      for (let i = MAX_PEERS; i < sorted.length; i++) {
        peersById.delete(sorted[i].peerId);
      }
    }

    if (!opts.silentWhisper) {
      checkNearbyColleagueWhisper(record);
    }

    return record;
  }

  function stepPeerPetInterpolation(dtOpt) {
    const nowMs = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
    if (dtOpt === undefined && nowMs - lastPetInterpMs < 10) {
      return;
    }
    const elapsedSec = dtOpt !== undefined && Number.isFinite(Number(dtOpt))
      ? Math.max(0.004, Math.min(0.12, Number(dtOpt) > 2 ? Number(dtOpt) * 0.001 : Number(dtOpt)))
      : Math.max(0.008, Math.min(0.10, (nowMs - (lastPetInterpMs || (nowMs - 16))) * 0.001));
    lastPetInterpMs = nowMs;

    const alpha = Math.min(0.45, Math.max(0.12, elapsedSec * 9.5));
    for (const peer of peersById.values()) {
      const ps = peer.petState;
      if (!ps) continue;
      if (!Number.isFinite(peer.petDisplayX) || !Number.isFinite(peer.petDisplayY)) {
        peer.petDisplayX = ps.x;
        peer.petDisplayY = ps.y;
        continue;
      }
      const dx = ps.x - peer.petDisplayX;
      const dy = ps.y - peer.petDisplayY;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.36) {
        peer.petDisplayX = ps.x;
        peer.petDisplayY = ps.y;
      } else if (dist > 0.001) {
        peer.petDisplayX += dx * alpha;
        peer.petDisplayY += dy * alpha;
        if (Math.abs(dx) > 0.0015) {
          peer.petFacing = dx >= 0 ? 1 : -1;
        }
      } else {
        peer.petDisplayX = ps.x;
        peer.petDisplayY = ps.y;
      }
    }
  }

  function getLivePeerPetsForMap(mapId, activeNeighborDeptId) {
    pruneStalePeers();
    stepPeerPetInterpolation();

    const targetMap = normalizeMapId(mapId || 'workshop');
    if (targetMap !== 'workshop' && targetMap !== 'neighbor') {
      return [];
    }

    const wantDept = cleanSingleLine(activeNeighborDeptId || '', 32, '');
    const matchedPeers = [];

    for (const peer of peersById.values()) {
      if (peer.peerId === myPeerId) continue;
      const ps = peer.petState;
      if (!ps) continue;
      const isAway = ps.mode === 'away_in_neighbor' || ps.mapId === 'neighbor';
      if (targetMap === 'workshop') {
        if (!isAway) matchedPeers.push(peer);
      } else if (targetMap === 'neighbor') {
        if (isAway && (!wantDept || !ps.neighborDeptId || ps.neighborDeptId === wantDept)) {
          matchedPeers.push(peer);
        }
      }
    }

    if (matchedPeers.length === 0) return [];

    // Deterministic order so anti-stacking offsets never flicker between frames
    matchedPeers.sort((a, b) => (a.peerId < b.peerId ? -1 : (a.peerId > b.peerId ? 1 : 0)));

    const usedCoords = [];
    const myPet = buildMyPetStatePayload();
    if (myPet && myPet.mapId === targetMap) {
      usedCoords.push(myPet.x, myPet.y);
    }

    const bounds = MAP_BOUNDS[targetMap] || MAP_BOUNDS.workshop;
    const out = [];

    for (let i = 0; i < matchedPeers.length; i++) {
      const peer = matchedPeers[i];
      const ps = peer.petState;
      let px = Number.isFinite(peer.petDisplayX) ? peer.petDisplayX : ps.x;
      let py = Number.isFinite(peer.petDisplayY) ? peer.petDisplayY : ps.y;

      let stacked = false;
      for (let j = 0; j < usedCoords.length; j += 2) {
        if (Math.hypot(px - usedCoords[j], py - usedCoords[j + 1]) < 0.026) {
          stacked = true;
          break;
        }
      }
      if (stacked) {
        const angle = ((hashString(peer.peerId) % 360) * Math.PI) / 180 + i * GOLDEN_ANGLE;
        px = clampNum(px + Math.cos(angle) * 0.028, bounds.minX, bounds.maxX, px);
        py = clampNum(py + Math.sin(angle) * 0.028 * 0.82, bounds.minY, bounds.maxY, py);
      }
      usedCoords.push(px, py);

      out.push({
        peerId: peer.peerId,
        ownerName: peer.displayName || formatPeerDisplayName(peer.anonName),
        ownerShortName: peer.ownerTag || shortOwnerTag(peer.anonName),
        isFriend: isLiveFriend(peer.peerId),
        pet: { ...ps },
        x: px,
        y: py,
        screenPt: projectWorldToScreen(px, py, 1376, 768),
        facing: peer.petFacing || ps.facing || 1,
        bubble: ps.bubble || (targetMap === 'neighbor' ? '🕵️ 潜入邻园寻果中' : '🛡️ 帮全组护园中'),
      });
    }

    out.sort((a, b) => a.y - b.y);
    return out;
  }

  function checkNearbyColleagueWhisper(peer) {
    if (!peer || peer.peerId === myPeerId) return;
    const local = getLocalPlayerCoords();
    if (peer.mapId !== local.mapId) return;
    if (local.mapId === 'studio' && (peer.officeZone || 'zone_1') !== getActiveOfficeZone()) {
      return;
    }
    const dist = Math.hypot(peer.x - local.x, peer.y - local.y);
    if (dist > NEARBY_DIST_THRESHOLD) return;

    const now = Date.now();
    const lastGreet = nearbyGreetedAt.get(peer.peerId) || 0;
    if (now - lastGreet < NEARBY_PEER_COOLDOWN_MS) return;

    if (maybeWhisper(`✨ 真人队友【${peer.displayName}】就在你附近同屏溜达呢，点TA即可打招呼加好友～`)) {
      nearbyGreetedAt.set(peer.peerId, now);
    }
  }

  // --------------------------------------------------------------------------
  // 9. Bidirectional Shared 16-Plot Garden (`sharedPads`)
  // --------------------------------------------------------------------------
  function normalizeSharedPadEntry(raw, idx) {
    const code = `P-${String(idx + 1).padStart(2, '0')}`;
    if (!raw || typeof raw !== 'object') {
      return {
        padIdx: idx,
        code,
        buildingId: '',
        level: 1,
        ownerPeerId: '',
        ownerName: '',
        plantedSkill: null,
        updatedAt: 0,
      };
    }
    const psRaw = raw.plantedSkill && typeof raw.plantedSkill === 'object' && !Array.isArray(raw.plantedSkill)
      ? { ...raw.plantedSkill }
      : null;
    const bId = cleanSingleLine(raw.buildingId || (psRaw ? 'skill_plot' : ''), 32, '');
    return {
      padIdx: idx,
      code: cleanSingleLine(raw.code || code, 12, code),
      buildingId: bId,
      level: Math.min(3, Math.max(1, Math.floor(Number(raw.level) || 1))),
      ownerPeerId: cleanSingleLine(raw.ownerPeerId || raw.owner_peer_id || '', 80, ''),
      ownerName: cleanSingleLine(raw.ownerName || raw.owner_name || (psRaw && psRaw.authorName) || '', 48, ''),
      plantedSkill: psRaw,
      updatedAt: Number(raw.updatedAt || raw.updated_at) || 0,
    };
  }

  function applySharedPadsToLocalState(sharedPads, opts = {}) {
    if (!Array.isArray(sharedPads)) return false;

    const padCap = Math.min(MAX_GARDEN_PADS, Math.max(8, sharedPads.length));
    const normalizedPads = new Array(MAX_GARDEN_PADS).fill(null);
    for (let i = 0; i < MAX_GARDEN_PADS; i++) {
      const found = sharedPads.find(p => p && Number(p.padIdx) === i) ?? sharedPads[i] ?? null;
      normalizedPads[i] = normalizeSharedPadEntry(found, i);
    }
    sharedPadsCache = normalizedPads;

    const ds = getDS();
    const st = getDSState();
    if (!ds || !st || !Array.isArray(st.pads)) return false;

    // One-time initial hydration auto-publish: if local player already had a local plantedSkill
    // in localStorage before connecting and the server pad is empty, publish it once for everyone!
    if (!hasPublishedInitialLocalCrops) {
      hasPublishedInitialLocalCrops = true;
      for (let idx = 0; idx < padCap; idx++) {
        const localSlot = st.pads[idx];
        const srv = normalizedPads[idx];
        const srvEmpty = !srv || (!srv.plantedSkill && !srv.buildingId);
        if (
          srvEmpty &&
          localSlot &&
          typeof localSlot === 'object' &&
          localSlot.plantedSkill &&
          !localSlot.isSharedFromPeer
        ) {
          pendingLocalPadWrites.set(idx, Date.now() + 4500);
          const localSkill = { ...localSlot.plantedSkill, authorName: localSlot.plantedSkill.authorName || getMyAnonName() };
          setTimeout(() => {
            publishGardenPadUpdate({
              action: 'plant',
              padIdx: idx,
              buildingId: 'skill_plot',
              level: localSlot.level || 1,
              plantedSkill: localSkill,
            });
          }, 60 * (idx + 1));
        }
      }
    }

    const nowMs = Date.now();
    let mutated = false;

    isApplyingSharedPads = true;
    try {
      const applyInner = stateTarget => {
        while (stateTarget.pads.length < padCap) stateTarget.pads.push(null);
        for (let idx = 0; idx < padCap; idx++) {
          const guardUntil = pendingLocalPadWrites.get(idx) || 0;
          const sp = normalizedPads[idx];
          const cur = stateTarget.pads[idx];

          if (sp && sp.plantedSkill) {
            const curPs = cur && typeof cur === 'object' ? cur.plantedSkill : null;
            const sameWork = Boolean(
              curPs && (
                (curPs.workId && sp.plantedSkill.workId && curPs.workId === sp.plantedSkill.workId) ||
                (curPs.title && sp.plantedSkill.title && curPs.title === sp.plantedSkill.title)
              )
            );
            const mergedSkill = Object.assign({}, sameWork ? curPs : {}, sp.plantedSkill);
            if (!mergedSkill.authorName) {
              mergedSkill.authorName = sp.ownerName || '队友';
            }
            const nextOwnerName = sp.ownerName || mergedSkill.authorName || '队友';
            const nextPad = {
              buildingId: 'skill_plot',
              type: 'skill_plot',
              level: sp.level || 1,
              ownerPeerId: sp.ownerPeerId || '',
              ownerName: nextOwnerName,
              ownerShortName: shortOwnerTag(nextOwnerName),
              isSharedFromPeer: Boolean(sp.ownerPeerId && sp.ownerPeerId !== myPeerId),
              plantedSkill: mergedSkill,
            };
            const prevSig = cur ? `${cur.buildingId}|${cur.level}|${cur.ownerPeerId}|${cur.ownerName}|${cur.plantedSkill?.title || ''}|${cur.plantedSkill?.readyBatches ?? ''}` : 'null';
            const nextSig = `${nextPad.buildingId}|${nextPad.level}|${nextPad.ownerPeerId}|${nextPad.ownerName}|${nextPad.plantedSkill?.title || ''}|${nextPad.plantedSkill?.readyBatches ?? ''}`;
            if (prevSig !== nextSig) {
              stateTarget.pads[idx] = nextPad;
              mutated = true;
            }
          } else if (sp && sp.buildingId) {
            if (nowMs < guardUntil && !opts.fromPublishResponse && cur && cur.plantedSkill) {
              continue;
            }
            const isPeerOwned = Boolean(sp.ownerPeerId && sp.ownerPeerId !== 'dept' && sp.ownerPeerId !== myPeerId);
            const nextPad = {
              buildingId: sp.buildingId,
              level: sp.level || 1,
              ownerPeerId: sp.ownerPeerId || '',
              ownerName: sp.ownerName || '',
              ownerShortName: (sp.ownerName && sp.ownerPeerId !== 'dept') ? shortOwnerTag(sp.ownerName) : '',
              isSharedFromPeer: isPeerOwned,
              plantedSkill: null,
            };
            const prevSig = cur ? `${cur.buildingId}|${cur.level}|${cur.ownerPeerId}|${cur.ownerName}|${Boolean(cur.plantedSkill)}` : 'null';
            const nextSig = `${nextPad.buildingId}|${nextPad.level}|${nextPad.ownerPeerId}|${nextPad.ownerName}|false`;
            if (prevSig !== nextSig) {
              stateTarget.pads[idx] = nextPad;
              mutated = true;
            }
          } else {
            // Empty on server: respect 3s local write guard unless explicitly demolished
            if (cur !== null && (nowMs >= guardUntil || Boolean(opts.explicitDemolish))) {
              stateTarget.pads[idx] = null;
              mutated = true;
            }
          }
        }
      };

      if (typeof ds.batch === 'function') {
        ds.batch(applyInner);
      } else {
        applyInner(st);
      }

      if (mutated) {
        try { ds.saveNow?.(); } catch (_) {}
        try { ds.emit?.('coop:sharedPadsSynced', { sharedPads: getSharedPads() }); } catch (_) {}
      }
    } finally {
      isApplyingSharedPads = false;
    }

    return mutated;
  }

  async function publishGardenPadUpdate(actionPayload = {}) {
    if (!actionPayload || typeof actionPayload !== 'object' || isApplyingSharedPads) {
      return { ok: false, sharedPads: getSharedPads() };
    }

    const action = cleanSingleLine(actionPayload.action || 'plant', 24, 'plant').toLowerCase();
    const rawIdx = Number.isInteger(actionPayload.padIdx)
      ? actionPayload.padIdx
      : (Number.isInteger(actionPayload.preferredPadIdx) ? actionPayload.preferredPadIdx : -1);

    const dedupTitle = actionPayload.plantedSkill?.title || actionPayload.buildingId || '';
    const dedupKey = `gpad:${action}:${rawIdx}:${dedupTitle}:${actionPayload.level || 1}`;
    if (isRecentlyPublishedKey(dedupKey, 1200)) {
      return { ok: true, deduped: true, padIdx: rawIdx, sharedPads: getSharedPads() };
    }

    if (rawIdx >= 0 && rawIdx < MAX_GARDEN_PADS) {
      if (action === 'demolish') {
        pendingLocalPadWrites.delete(rawIdx);
      } else {
        pendingLocalPadWrites.set(rawIdx, Date.now() + LOCAL_PAD_GUARD_MS);
      }
    }

    const myName = getMyAnonName();
    const myDeptId = cleanSingleLine(actionPayload.deptId || getMyDeptId(), 32, 'dept_agent');
    const body = {
      ...actionPayload,
      action,
      deptId: myDeptId,
      ownerPeerId: actionPayload.ownerPeerId || myPeerId,
      ownerName: actionPayload.ownerName || myName,
    };
    if (body.plantedSkill && typeof body.plantedSkill === 'object') {
      body.plantedSkill = {
        ...body.plantedSkill,
        authorName: body.plantedSkill.authorName || body.ownerName || myName,
        ownerPeerId: body.plantedSkill.ownerPeerId || myPeerId,
      };
    }
    if (action === 'water' && !body.helperPeerId) {
      body.helperPeerId = myPeerId;
      body.helperName = myName;
    }

    // Optimistic local cache update for instant BroadcastChannel multi-tab responsiveness
    let optIdx = rawIdx >= 0 && rawIdx < MAX_GARDEN_PADS ? rawIdx : -1;
    if (optIdx < 0 && (action === 'plant' || action === 'build')) {
      optIdx = sharedPadsCache.findIndex(s => !s || (!s.plantedSkill && !s.buildingId));
    }
    if (optIdx >= 0 && optIdx < MAX_GARDEN_PADS) {
      const prevSlot = sharedPadsCache[optIdx] || normalizeSharedPadEntry(null, optIdx);
      if (action === 'demolish') {
        sharedPadsCache[optIdx] = normalizeSharedPadEntry(null, optIdx);
      } else if (action === 'plant' && body.plantedSkill) {
        sharedPadsCache[optIdx] = normalizeSharedPadEntry({
          padIdx: optIdx,
          buildingId: 'skill_plot',
          level: body.level || prevSlot.level || 1,
          ownerPeerId: body.ownerPeerId,
          ownerName: body.ownerName,
          plantedSkill: body.plantedSkill,
          updatedAt: Date.now() * 0.001,
        }, optIdx);
      } else if (action === 'build' || action === 'upgrade') {
        sharedPadsCache[optIdx] = normalizeSharedPadEntry({
          padIdx: optIdx,
          buildingId: body.buildingId || prevSlot.buildingId,
          level: body.level || (action === 'upgrade' ? Math.min(3, (prevSlot.level || 1) + 1) : 1),
          ownerPeerId: body.ownerPeerId,
          ownerName: body.ownerName,
          plantedSkill: action === 'upgrade' ? prevSlot.plantedSkill : null,
          updatedAt: Date.now() * 0.001,
        }, optIdx);
      }
      broadcastMessage({
        type: 'shared_pads_sync',
        senderId: myPeerId,
        sharedPads: getSharedPads(),
        explicitDemolish: action === 'demolish',
      });
    }

    const res = await postJsonSafe('/api/oasis/garden_pad', body, { force: true });
    if (res && res.ok && Array.isArray(res.sharedPads)) {
      applySharedPadsToLocalState(res.sharedPads, {
        fromPublishResponse: true,
        explicitDemolish: action === 'demolish',
      });
      broadcastMessage({
        type: 'shared_pads_sync',
        senderId: myPeerId,
        sharedPads: res.sharedPads,
        explicitDemolish: action === 'demolish',
      });
      const ds = getDS();
      try { ds?.emit?.('coop:gardenPadUpdated', res); } catch (_) {}
      return {
        ok: true,
        padIdx: Number.isInteger(res.padIdx) ? res.padIdx : optIdx,
        pad: res.pad || (optIdx >= 0 ? sharedPadsCache[optIdx] : null),
        sharedPads: getSharedPads(),
      };
    }

    return {
      ok: Boolean(optIdx >= 0),
      padIdx: optIdx,
      pad: optIdx >= 0 ? sharedPadsCache[optIdx] : null,
      sharedPads: getSharedPads(),
    };
  }

  function getSharedPads() {
    return sharedPadsCache.map((p, idx) => (p ? { ...p, plantedSkill: p.plantedSkill ? { ...p.plantedSkill } : null } : normalizeSharedPadEntry(null, idx)));
  }

  function hasMyPlantedWork() {
    const myName = getMyAnonName();
    for (let i = 0; i < sharedPadsCache.length; i++) {
      const sp = sharedPadsCache[i];
      if (sp && sp.plantedSkill && (sp.ownerPeerId === myPeerId || sp.ownerName === myName)) {
        return true;
      }
    }
    const st = getDSState();
    if (st && Array.isArray(st.pads)) {
      for (let i = 0; i < st.pads.length; i++) {
        const sl = st.pads[i];
        if (sl && sl.plantedSkill && !sl.isSharedFromPeer) {
          return true;
        }
      }
    }
    return sharedWorksList.some(w => w && w.authorName === myName);
  }

  // --------------------------------------------------------------------------
  // 10. Mutual Live Friendships, Emotes, Tea Gifts & Real-Time Chat
  // --------------------------------------------------------------------------
  function isLiveFriend(peerOrId) {
    const pid = normalizePeerIdInput(peerOrId);
    if (!pid || pid === myPeerId) return false;
    if (liveFriendsMap.has(pid)) return true;
    const st = getDSState();
    return Boolean(st && st.friends && st.friends[`live_${pid}`]);
  }

  function resolvePeerOrFriendSnapshot(peerOrId) {
    const pid = normalizePeerIdInput(peerOrId);
    const livePeer = pid ? peersById.get(pid) : null;
    const friendRec = pid ? liveFriendsMap.get(pid) : null;
    const rawObj = (peerOrId && typeof peerOrId === 'object') ? peerOrId : null;
    const anonName = cleanSingleLine(
      livePeer?.anonName || friendRec?.anonName || rawObj?.anonName || rawObj?.name || '绿洲队友',
      48,
      '绿洲队友'
    );
    const species = cleanSingleLine(
      livePeer?.species || friendRec?.species || rawObj?.species || 'otter',
      24,
      'otter'
    ).toLowerCase();
    const role = normalizeRoleLabel(
      livePeer?.role || friendRec?.role || rawObj?.role || 'ProdBuilder'
    );
    const online = Boolean(livePeer) || Boolean(!peersById.size && friendRec?.online);
    const mapId = normalizeMapId(livePeer?.mapId || friendRec?.mapId || rawObj?.mapId || 'studio');
    const officeZone = normalizeZoneId(livePeer?.officeZone || friendRec?.officeZone || rawObj?.officeZone || 'zone_1');
    const deskCode = cleanSingleLine(livePeer?.deskCode || friendRec?.deskCode || rawObj?.deskCode || 'D-08', 16, 'D-08');
    const x = clampNum(livePeer?.x ?? friendRec?.x ?? rawObj?.x, 0.03, 0.97, 0.5);
    const y = clampNum(livePeer?.y ?? friendRec?.y ?? rawObj?.y, 0.06, 0.95, 0.5);

    return {
      peerId: pid,
      friendPeerId: pid,
      anonName,
      displayName: formatPeerDisplayName(anonName),
      ownerTag: shortOwnerTag(anonName),
      species,
      role,
      roleShort: role,
      online,
      mapId,
      officeZone,
      countryWing: (global.DioramaScene && typeof global.DioramaScene.getCountryWing === 'function')
        ? global.DioramaScene.getCountryWing()
        : ((global.DioramaState && typeof global.DioramaState.getCountryWing === 'function')
            ? global.DioramaState.getCountryWing()
            : 'cn'),
      skillRoleZone: String((getDS()?.getSkillGardenZone?.()?.roleZone) || (getDSState() && (getDSState().skillRoleZone || getDSState().activeSkillRoleZone)) || 'synclub').toLowerCase(),
      skillGardenMap: String((getDSState() && getDSState().activeSkillGardenMap) || 'cn').toLowerCase(),
      deskCode,
      x,
      y,
      isFriend: isLiveFriend(pid),
    };
  }

  function getLiveFriends() {
    pruneStalePeers();
    const list = [];
    for (const [fpid, rec] of liveFriendsMap.entries()) {
      if (!fpid || fpid === myPeerId) continue;
      const livePeer = peersById.get(fpid);
      list.push({
        ...rec,
        friendPeerId: fpid,
        peerId: fpid,
        anonName: livePeer ? livePeer.anonName : rec.anonName,
        displayName: formatPeerDisplayName(livePeer ? livePeer.anonName : rec.anonName),
        species: livePeer ? livePeer.species : (rec.species || 'otter'),
        role: normalizeRoleLabel(livePeer ? livePeer.role : (rec.role || 'ProdBuilder')),
        online: Boolean(livePeer),
        mapId: livePeer ? livePeer.mapId : normalizeMapId(rec.mapId || 'studio'),
        officeZone: livePeer ? livePeer.officeZone : normalizeZoneId(rec.officeZone || 'zone_1'),
        deskCode: livePeer ? livePeer.deskCode : (rec.deskCode || 'D-08'),
        x: livePeer ? livePeer.x : (Number(rec.x) || 0.5),
        y: livePeer ? livePeer.y : (Number(rec.y) || 0.5),
        unreadCount: unreadByPeer.get(fpid) || 0,
      });
    }
    list.sort((a, b) => (Number(b.online) - Number(a.online)) || ((b.addedAt || 0) - (a.addedAt || 0)));
    return list;
  }

  function getOnlinePeersAll() {
    pruneStalePeers();
    return Array.from(peersById.values())
      .filter(p => p.peerId !== myPeerId)
      .map(p => ({
        ...p,
        isFriend: isLiveFriend(p.peerId),
        locationLabel: formatPeerLocationLabel(p),
        unreadCount: unreadByPeer.get(p.peerId) || 0,
      }))
      .sort((a, b) => (Number(b.isFriend) - Number(a.isFriend)) || (b.lastSeenLocalSec - a.lastSeenLocalSec));
  }

  const recentSentChatGuard = new Map();

  function mergeFriendChatMessage(otherPeerId, rawMsg) {
    const fpid = normalizePeerIdInput(otherPeerId);
    if (!fpid || !rawMsg || typeof rawMsg !== 'object') return false;
    const text = cleanSingleLine(rawMsg.text, 240, '');
    if (!text) return false;
    const incomingId = cleanSingleLine(rawMsg.id || `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 80, '');
    const incomingClientMsgId = cleanSingleLine(rawMsg.clientMsgId || rawMsg.client_msg_id || '', 80, '');
    const msgObj = {
      id: incomingId,
      clientMsgId: incomingClientMsgId || (incomingId.startsWith('local_') ? incomingId : ''),
      fromPeerId: cleanSingleLine(rawMsg.fromPeerId || rawMsg.from_peer_id || '', 80, ''),
      fromName: cleanSingleLine(rawMsg.fromName || rawMsg.from_name || '队友', 48, '队友'),
      toPeerId: cleanSingleLine(rawMsg.toPeerId || rawMsg.to_peer_id || '', 80, ''),
      toName: cleanSingleLine(rawMsg.toName || rawMsg.to_name || '队友', 48, '队友'),
      text,
      createdAt: Number(rawMsg.createdAt || rawMsg.created_at) || (Date.now() * 0.001),
    };
    const list = friendChatsByPeer.get(fpid) || [];
    const existingIdx = list.findIndex(m => {
      if (!m) return false;
      if (m.id && msgObj.id && m.id === msgObj.id) return true;
      if (msgObj.clientMsgId && (m.id === msgObj.clientMsgId || m.clientMsgId === msgObj.clientMsgId)) return true;
      if (m.clientMsgId && msgObj.id && m.clientMsgId === msgObj.id) return true;
      if (m.fromPeerId === msgObj.fromPeerId && m.text === msgObj.text && Math.abs(m.createdAt - msgObj.createdAt) <= 12) {
        return true;
      }
      return false;
    });
    if (existingIdx >= 0) {
      const existing = list[existingIdx];
      const existingIsLocal = String(existing.id || '').startsWith('local_');
      const incomingIsCanonical = Boolean(msgObj.id && !String(msgObj.id).startsWith('local_'));
      if (existingIsLocal && incomingIsCanonical) {
        existing.clientMsgId = existing.clientMsgId || existing.id || msgObj.clientMsgId;
        existing.id = msgObj.id;
        existing.createdAt = msgObj.createdAt;
        if (msgObj.fromName) existing.fromName = msgObj.fromName;
        if (msgObj.toName) existing.toName = msgObj.toName;
        list.sort((a, b) => a.createdAt - b.createdAt);
        friendChatsByPeer.set(fpid, list);
      }
      return false;
    }
    list.push(msgObj);
    list.sort((a, b) => a.createdAt - b.createdAt);
    if (list.length > 60) list.splice(0, list.length - 60);
    friendChatsByPeer.set(fpid, list);
    return true;
  }

  function getFriendChatHistory(peerOrId) {
    const fpid = normalizePeerIdInput(peerOrId);
    if (!fpid) return [];
    return (friendChatsByPeer.get(fpid) || []).map(m => ({ ...m }));
  }

  function processInboxEvents(events, opts = {}) {
    if (!Array.isArray(events) || events.length === 0) return;
    const sorted = [...events].sort((a, b) => (Number(a?.seqId) || 0) - (Number(b?.seqId) || 0));
    const nowSec = Date.now() * 0.001;
    let changedSocial = false;
    let changedChat = false;

    for (const ev of sorted) {
      if (!ev || typeof ev !== 'object') continue;
      const seqId = Math.floor(Number(ev.seqId) || 0);
      if (seqId > 0 && seqId <= lastInboxSeq) continue;
      if (seqId > lastInboxSeq) lastInboxSeq = seqId;

      const evType = cleanSingleLine(ev.type || '', 24, '');
      const fromPeerId = cleanSingleLine(ev.fromPeerId || ev.from_peer_id || '', 80, '');
      const toPeerId = cleanSingleLine(ev.toPeerId || ev.to_peer_id || '', 80, '');
      const fromName = formatPeerDisplayName(ev.fromName || ev.from_name || '绿洲队友');
      const createdAt = Number(ev.createdAt || ev.created_at) || nowSec;
      const dedupKey = seqId > 0
        ? `seq:${seqId}`
        : `ev:${evType}:${fromPeerId}:${toPeerId}:${cleanSingleLine(ev.text || '', 24, '')}:${Math.round(createdAt)}`;

      if (processedInboxEventKeys.has(dedupKey)) continue;
      processedInboxEventKeys.add(dedupKey);
      if (processedInboxEventKeys.size > 400) {
        const firstKey = processedInboxEventKeys.values().next().value;
        processedInboxEventKeys.delete(firstKey);
      }

      // Self-originated events: store outgoing chat, skip self-toasts
      if (fromPeerId === myPeerId) {
        if ((evType === 'chat' || evType === 'friend_chat') && toPeerId) {
          if (mergeFriendChatMessage(toPeerId, ev)) changedChat = true;
        }
        continue;
      }

      if (toPeerId !== myPeerId) continue;

      const isFreshLiveEvent = !opts.isInitial && (nowSec - createdAt < 30);
      const isFreshSocialNotice = !opts.isInitial || (nowSec - createdAt < 30);

      if (evType === 'friend_request') {
        ingestIncomingFriendRequest(ev, { silentToast: !isFreshSocialNotice });
        changedSocial = true;
      } else if (evType === 'friend_accepted' || evType === 'friend_added') {
        const otherPeerId = fromPeerId === myPeerId ? toPeerId : fromPeerId;
        const otherName = fromPeerId === myPeerId ? (ev.toName || '绿洲同事') : fromName;
        const otherRole = fromPeerId === myPeerId ? (ev.toRole || 'ProdBuilder') : (ev.fromRole || 'ProdBuilder');
        if (otherPeerId && otherPeerId !== myPeerId) {
          finalizeAcceptedFriendship({ peerId: otherPeerId, anonName: otherName, role: otherRole }, { silentToast: !isFreshSocialNotice });
          changedSocial = true;
        }
      } else if (evType === 'wave') {
        if (isFreshSocialNotice) {
          playSocialSfx('choice');
          showSocialToast(`👋 队友【${fromName}】向你热情挥手！`);
          setPeerOverheadBubble(fromPeerId, '👋 嗨～一起玩！', '#38bdf8', 6000);
        }
      } else if (evType === 'gift_tea') {
        if (isFreshSocialNotice) {
          const ds = getDS();
          if (ds && typeof ds.addPoints === 'function') {
            try { ds.addPoints(15, 'live_friend_tea'); } catch (_) {}
          }
          playSocialSfx('reward');
          showSocialToast(`🍵 队友【${fromName}】请你喝南洋冰拉茶 (+15✨)！`);
          setPeerOverheadBubble(fromPeerId, '🍵 请你喝拉茶！', '#fbbf24', 6000);
          popGoldenConfetti(undefined, undefined, '🍵 +15✨ 收到冰拉茶!');
        }
      } else if (evType === 'chat' || evType === 'friend_chat') {
        const cleanMsg = cleanSingleLine(ev.text || '', 200, '');
        if (!cleanMsg) continue;
        const msgId = ev.id || `seq_${seqId || Date.now()}`;
        const toastKey = String(ev.id || (seqId > 0 ? `seq:${seqId}` : dedupKey));
        const added = mergeFriendChatMessage(fromPeerId, {
          id: msgId,
          fromPeerId,
          fromName,
          toPeerId,
          toName: getMyAnonName(),
          text: cleanMsg,
          createdAt,
        });

        // Ensure sender is in liveFriendsMap so chat thread is always reachable
        if (!liveFriendsMap.has(fromPeerId)) {
          const peerSnap = resolvePeerOrFriendSnapshot({ peerId: fromPeerId, anonName: fromName });
          const friendRec = { ...peerSnap, addedAt: createdAt };
          liveFriendsMap.set(fromPeerId, friendRec);
          mirrorLiveFriendToDioramaState(friendRec);
          changedSocial = true;
        }

        const shouldPopToast = !opts.isInitial && !processedChatToastIds.has(toastKey);
        if (added || shouldPopToast) {
          if (added) changedChat = true;
          if (isFreshLiveEvent || shouldPopToast) {
            processedChatToastIds.add(toastKey);
            if (processedChatToastIds.size > 400) {
              const firstToastKey = processedChatToastIds.values().next().value;
              processedChatToastIds.delete(firstToastKey);
            }
            const modalOpenForSender = isInteractModalOpenFor(fromPeerId);
            if (!modalOpenForSender) {
              unreadChatCount += 1;
              unreadByPeer.set(fromPeerId, (unreadByPeer.get(fromPeerId) || 0) + 1);
            }
            playSocialSfx('water');
            setPeerOverheadBubble(
              fromPeerId,
              `💬 ${Array.from(cleanMsg).slice(0, 24).join('')}`,
              '#fbbf24',
              9000
            );
            if (!modalOpenForSender) {
              openFriendChatToast(fromPeerId, { preserveFocus: true });
            }
          }
        }
      }
    }

    if (changedSocial || changedChat) {
      persistLocalSocialCache();
      updateHudOnlineIndicator();
      if (activeInteractPeerId) {
        refreshOpenInteractModal(changedChat);
      }
      if (changedChat && activeChatToastPeerId) {
        renderFriendChatToastMessages(activeChatToastPeerId);
      }
      const ds = getDS();
      if (changedSocial) {
        try { ds?.emit?.('coop:friendsUpdated', { friends: getLiveFriends() }); } catch (_) {}
        try { ds?.emit?.('friend:added', { isLivePeer: true }); } catch (_) {}
      }
      if (changedChat) {
        try { ds?.emit?.('coop:chatUpdated', { unreadChatCount }); } catch (_) {}
        try { ds?.emit?.('friend:chatUpdated', { isLivePeer: true }); } catch (_) {}
      }
      try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    }
  }

  // v31.0 Mutual Friend Request Approval State (NEVER forcibly add without consent!)
  const pendingIncomingRequests = new Map(); // requestId -> { id, fromPeer, fromName, fromRole, toPeer, createdAt }
  const pendingOutgoingPeerIds = new Set();  // toPeerId

  function getPendingIncomingRequests() {
    return Array.from(pendingIncomingRequests.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
  }

  function isOutgoingRequestPending(peerId) {
    return pendingOutgoingPeerIds.has(normalizePeerIdInput(peerId));
  }

  function finalizeAcceptedFriendship(peerOrMeta, opts = {}) {
    const target = resolvePeerOrFriendSnapshot(peerOrMeta);
    const toPeerId = target.peerId;
    if (!toPeerId || toPeerId === myPeerId) return null;

    pendingOutgoingPeerIds.delete(toPeerId);
    for (const [rid, r] of pendingIncomingRequests.entries()) {
      if (r && (r.fromPeer === toPeerId || r.toPeer === toPeerId)) {
        pendingIncomingRequests.delete(rid);
      }
    }

    const already = isLiveFriend(toPeerId);
    const friendRec = {
      ...target,
      friendPeerId: toPeerId,
      peerId: toPeerId,
      isFriend: true,
      addedAt: Date.now() * 0.001,
    };
    liveFriendsMap.set(toPeerId, friendRec);
    mirrorLiveFriendToDioramaState(friendRec);

    let awarded = 0;
    if (!already && !rewardedLiveFriendPeers.has(toPeerId)) {
      rewardedLiveFriendPeers.add(toPeerId);
      awarded = 20;
      const ds = getDS();
      if (ds && typeof ds.addPoints === 'function') {
        try { ds.addPoints(20, 'live_friend_add'); } catch (_) {}
      }
      try { ds?.completeDailyTask?.('workshop_or_social'); } catch (_) {}
    }

    setPeerOverheadBubble(toPeerId, '💛 已互为联机好友！', '#fbbf24', 6000);
    playSocialSfx('reward');
    const liveP = peersById.get(toPeerId);
    popGoldenConfetti(liveP?.displayX, liveP?.displayY, awarded > 0 ? `💛 好友 +20✨!` : '💛 联机好友!');

    if (!opts.silentToast) {
      showSocialToast(
        global.OASIS_MVP_MODE
          ? `💛 已与真人队友【${target.displayName}】互加为好友${awarded > 0 ? ' (+20✨)' : ''}！随时私聊切磋，还能派宠去TA菜园偷Skill～`
          : `💛 已与真人队友【${target.displayName}】互加为好友${awarded > 0 ? ' (+20✨)' : ''}！现在可以直接邀请TA一起进【🍕 披萨共创厨房】啦～`
      );
    }

    persistLocalSocialCache();
    updateHudOnlineIndicator();
    if (activeInteractPeerId === toPeerId) refreshOpenInteractModal(false);

    const ds = getDS();
    try { ds?.emit?.('coop:friendsUpdated', { friends: getLiveFriends() }); } catch (_) {}
    try { ds?.emit?.('friend:added', { isLivePeer: true, peerId: toPeerId }); } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    return friendRec;
  }

  function ingestIncomingFriendRequest(rawReq, opts = {}) {
    if (!rawReq || typeof rawReq !== 'object') return null;
    const reqObj = rawReq.request && typeof rawReq.request === 'object' ? rawReq.request : rawReq;
    const fromPeer = cleanSingleLine(reqObj.fromPeer || reqObj.fromPeerId || reqObj.from_peer || '', 80, '');
    const toPeer = cleanSingleLine(reqObj.toPeer || reqObj.toPeerId || reqObj.to_peer || '', 80, '');
    if (!fromPeer || fromPeer === myPeerId) return null;
    if (toPeer && toPeer !== myPeerId) return null;
    if (isLiveFriend(fromPeer)) return null;

    const reqId = cleanSingleLine(reqObj.id || reqObj.requestId || reqObj.request_id || `fr_${fromPeer}`, 80, `fr_${fromPeer}`);
    const normalized = {
      id: reqId,
      requestId: reqId,
      fromPeer,
      fromPeerId: fromPeer,
      fromName: formatPeerDisplayName(reqObj.fromName || reqObj.from_name || '绿洲同事'),
      fromRole: normalizeRoleLabel(reqObj.fromRole || reqObj.from_role || 'ProdBuilder'),
      toPeer: myPeerId,
      toName: getMyAnonName(),
      status: 'pending',
      createdAt: Number(reqObj.createdAt || reqObj.created_at) || Date.now() * 0.001,
    };

    const isNew = !pendingIncomingRequests.has(reqId);
    pendingIncomingRequests.set(reqId, normalized);
    updateHudOnlineIndicator();
    const ds = getDS();
    try { ds?.emit?.('coop:friendsUpdated', { friends: getLiveFriends(), incomingRequests: getPendingIncomingRequests() }); } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}

    if (isNew && !opts.silentToast) {
      playSocialSfx('choice');
      let toastShownByModule = false;
      try {
        const cfs = global.OasisModules && global.OasisModules.CreativeForgeSocial;
        if (cfs && typeof cfs.showFriendRequestToast === 'function') {
          cfs.showFriendRequestToast(normalized);
          toastShownByModule = true;
        }
      } catch (_) {}
      if (!toastShownByModule) {
        showSocialToast(`💌 队友【${normalized.fromName}】发来好友申请！打开顶部「好友」点击 ✅ 同意 或 🙈 忽略～`);
      }
    }
    return normalized;
  }

  async function respondFriendRequest(requestId, accept = true, meta = {}) {
    const rid = cleanSingleLine(requestId || '', 80, '');
    const pending = rid ? pendingIncomingRequests.get(rid) : null;
    const action = accept ? 'accept' : 'decline';
    if (rid) pendingIncomingRequests.delete(rid);

    const res = await postJsonSafe('/api/oasis/friend/respond', {
      requestId: rid,
      action,
      peerId: myPeerId,
    }, { force: true });

    const fromPeer = cleanSingleLine(
      (res && res.request && (res.request.fromPeer || res.request.from_peer))
      || (pending && pending.fromPeer)
      || meta.fromPeer
      || '',
      80,
      ''
    );
    const fromName = formatPeerDisplayName(
      (res && res.request && (res.request.fromName || res.request.from_name))
      || (pending && pending.fromName)
      || meta.fromName
      || '绿洲同事'
    );
    const fromRole = normalizeRoleLabel(
      (res && res.request && (res.request.fromRole || res.request.from_role))
      || (pending && pending.fromRole)
      || meta.fromRole
      || 'ProdBuilder'
    );

    if (accept && fromPeer) {
      finalizeAcceptedFriendship({ peerId: fromPeer, anonName: fromName, role: fromRole });
      broadcastMessage({
        type: 'social_event',
        senderId: myPeerId,
        event: {
          seqId: 0,
          type: 'friend_accepted',
          requestId: rid,
          fromPeerId: fromPeer,
          fromName,
          fromRole,
          toPeerId: myPeerId,
          toName: getMyAnonName(),
          toRole: getMyRoleShort(),
          createdAt: Date.now() * 0.001,
        },
      });
    } else if (!accept) {
      showSocialToast(`🙈 已忽略【${fromName}】的好友申请`);
    }

    if (res && res.ok && Array.isArray(res.myFriends)) {
      hydrateServerFriendsArray(res.myFriends);
    }
    updateHudOnlineIndicator();
    const ds = getDS();
    try { ds?.emit?.('coop:friendsUpdated', { friends: getLiveFriends(), incomingRequests: getPendingIncomingRequests() }); } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    return { ok: true, action, fromPeer };
  }

  function inviteFriendToPizzaTeam(peerOrId) {
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const pid = target.peerId;
    if (!pid) return { ok: false };
    if (!isLiveFriend(pid)) {
      showSocialToast(`💡 请先与【${target.displayName}】互加为好友，再邀进 Pizza 团队哦！`);
      return { ok: false, reason: 'not_friends' };
    }
    const ds = getDS();
    const st = getDSState();
    if (st) {
      if (!st.pizzaSquad || !Array.isArray(st.pizzaSquad.members)) {
        st.pizzaSquad = { members: [], lastRaidAt: 0 };
      }
      const exists = st.pizzaSquad.members.some(m => m && (m.peerId === pid || m.cwId === pid || m.alias === target.displayName));
      if (!exists) {
        if (st.pizzaSquad.members.length >= 4) st.pizzaSquad.members.shift();
        st.pizzaSquad.members.push({
          idx: -1,
          cwId: pid,
          peerId: pid,
          alias: target.displayName,
          anonName: target.displayName,
          role: target.role || 'ProdBuilder',
          growthBadge: '💛联机真好友',
          pizzaBadge: formatRoleBadge(target.role),
          isLiveFriend: true,
        });
      }
      try { ds?.save?.(); } catch (_) {}
      try { ds?.emit?.('squad:updated', { members: st.pizzaSquad.members }); } catch (_) {}
      try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    }
    playSocialSfx('reward');
    setPeerOverheadBubble(pid, '🍕 邀请你去披萨共创厨房！', '#f59e0b', 6000);
    showSocialToast(`🍕 已邀请真好友【${target.displayName}】加入你的 Pizza 共创团队！随时前往【🍕 披萨共创厨房】一起揉面烘烤吧～`);
    return { ok: true, member: target };
  }

  async function addLiveFriend(peerOrId, opts = {}) {
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const toPeerId = target.peerId;
    if (!toPeerId || toPeerId === myPeerId) {
      return { ok: false, reason: 'invalid_peer' };
    }

    if (isLiveFriend(toPeerId)) {
      if (!opts.silentToast) {
        showSocialToast(`💛 你和【${target.displayName}】已经是联机真好友啦，随时私聊或邀进披萨队～`);
      }
      return { ok: true, alreadyFriends: true, status: 'accepted' };
    }

    // If there is already a pending incoming request FROM this peer, accept it directly!
    for (const [rid, req] of pendingIncomingRequests.entries()) {
      if (req && req.fromPeer === toPeerId) {
        return respondFriendRequest(rid, true, req);
      }
    }

    if (pendingOutgoingPeerIds.has(toPeerId)) {
      if (!opts.silentToast) {
        showSocialToast(`📨 已向【${target.displayName}】发送过好友申请，正等待对方同意哦～`);
      }
      return { ok: true, pending: true, status: 'pending' };
    }

    pendingOutgoingPeerIds.add(toPeerId);
    setPeerOverheadBubble(toPeerId, '📨 好友申请已发出…', '#f59e0b', 5000);
    playSocialSfx('choice');

    if (!opts.silentToast) {
      showSocialToast(`📨 已向队友【${target.displayName}】发送好友申请，待对方同意后即可互为好友并组队做披萨！`);
    }

    const res = await postJsonSafe('/api/oasis/friend/request', {
      fromPeer: myPeerId,
      fromPeerId: myPeerId,
      fromName: getMyAnonName(),
      fromRole: getMyRoleShort(),
      toPeer: toPeerId,
      toPeerId,
      toName: target.anonName,
    }, { force: true });

    const reqId = (res && res.request && res.request.id) || `fr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    broadcastMessage({
      type: 'social_event',
      senderId: myPeerId,
      event: {
        seqId: 0,
        type: 'friend_request',
        requestId: reqId,
        id: reqId,
        fromPeerId: myPeerId,
        fromPeer: myPeerId,
        fromName: getMyAnonName(),
        fromRole: getMyRoleShort(),
        toPeerId,
        toPeer: toPeerId,
        toName: target.anonName,
        createdAt: Date.now() * 0.001,
      },
    });

    if (res && res.alreadyFriends) {
      finalizeAcceptedFriendship(target, { silentToast: opts.silentToast });
      return { ok: true, alreadyFriends: true, status: 'accepted' };
    }

    if (activeInteractPeerId === toPeerId) refreshOpenInteractModal(false);
    const ds = getDS();
    try { ds?.emit?.('coop:friendsUpdated', { friends: getLiveFriends() }); } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    return { ok: true, pending: true, status: 'pending', requestId: reqId };
  }

  async function sendPeerAction(peerOrId, actionKind = 'wave', extraOpts = {}) {
    const act = cleanSingleLine(actionKind, 24, 'wave').toLowerCase();
    if (act === 'add_friend') {
      return addLiveFriend(peerOrId, extraOpts);
    }

    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const toPeerId = target.peerId;
    if (!toPeerId || toPeerId === myPeerId) {
      return { ok: false, reason: 'invalid_peer' };
    }

    const nowMs = Date.now();
    const ds = getDS();

    if (act === 'gift_tea') {
      const cdUntil = teaCooldownByPeer.get(toPeerId) || 0;
      if (nowMs < cdUntil) {
        const remSec = Math.max(1, Math.ceil((cdUntil - nowMs) / 1000));
        showSocialToast(`🍵 刚请【${target.displayName}】喝过冰拉茶啦，歇 ${remSec} 秒再来续杯吧～`);
        return { ok: false, reason: 'cooldown', remainingSec: remSec };
      }
      teaCooldownByPeer.set(toPeerId, nowMs + TEA_GIFT_COOLDOWN_MS);
      playSocialSfx('reward');
      setPeerOverheadBubble(toPeerId, '🍵 请你喝冰拉茶 (+15✨)！', '#fbbf24', 6000);
      const liveP = peersById.get(toPeerId);
      popGoldenConfetti(liveP?.displayX, liveP?.displayY, '🍵 请喝冰拉茶!');
      showSocialToast(`🍵 已请队友【${target.displayName}】喝南洋冰拉茶（赠TA +15✨）！`);
      if (activeInteractPeerId === toPeerId) refreshOpenInteractModal(false);
    } else {
      // 'wave'
      const waveCdUntil = waveRewardCooldownByPeer.get(toPeerId) || 0;
      let bonusPts = 0;
      if (nowMs >= waveCdUntil) {
        waveRewardCooldownByPeer.set(toPeerId, nowMs + WAVE_REWARD_COOLDOWN_MS);
        bonusPts = 5;
        if (ds && typeof ds.addPoints === 'function') {
          try { ds.addPoints(5, 'live_peer_wave'); } catch (_) {}
        }
      }
      playSocialSfx('choice');
      setPeerOverheadBubble(toPeerId, '👋 嗨～一起玩！', '#38bdf8', 6000);
      const liveP = peersById.get(toPeerId);
      if (bonusPts > 0) {
        popGoldenConfetti(liveP?.displayX, liveP?.displayY, '👋 挥手 +5✨');
      }
      showSocialToast(`👋 已向队友【${target.displayName}】热情挥手打招呼${bonusPts > 0 ? ' (+5✨)' : ''}！`);
    }

    const bcEv = {
      seqId: 0,
      type: act === 'gift_tea' ? 'gift_tea' : 'wave',
      fromPeerId: myPeerId,
      fromName: getMyAnonName(),
      toPeerId,
      toName: target.anonName,
      emote: cleanSingleLine(extraOpts.emote || (act === 'gift_tea' ? '🍵' : '👋'), 12, '👋'),
      createdAt: nowMs * 0.001,
    };
    broadcastMessage({ type: 'social_event', senderId: myPeerId, event: bcEv });

    const res = await postJsonSafe('/api/oasis/friend_action', {
      action: act === 'gift_tea' ? 'gift_tea' : 'wave',
      fromPeerId: myPeerId,
      fromName: getMyAnonName(),
      fromSpecies: getMySpecies(),
      fromRole: getMyRoleShort(),
      toPeerId,
      toName: target.anonName,
      toSpecies: target.species,
      toRole: target.role,
      emote: bcEv.emote,
    }, { force: true });

    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    return { ok: true, response: res };
  }

  async function sendFriendChat(peerOrId, rawText) {
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const toPeerId = target.peerId;
    const text = cleanSingleLine(rawText, 200, '');
    if (!toPeerId || toPeerId === myPeerId || !text) {
      return { ok: false, reason: 'empty' };
    }

    // 350ms duplicate-send guard for identical (toPeerId, text)
    const nowMs = Date.now();
    const guardKey = `${toPeerId}||${text}`;
    const lastSentAt = recentSentChatGuard.get(guardKey) || 0;
    if (nowMs - lastSentAt < 350) {
      return { ok: false, reason: 'duplicate_guard' };
    }
    recentSentChatGuard.set(guardKey, nowMs);
    if (recentSentChatGuard.size > 120) {
      for (const [k, ts] of recentSentChatGuard.entries()) {
        if (nowMs - ts > 5000) recentSentChatGuard.delete(k);
      }
    }

    // Do NOT silently bypass mutual friend consent! (v31.0 approval flow)
    if (!isLiveFriend(toPeerId) && !pendingOutgoingPeerIds.has(toPeerId)) {
      addLiveFriend(target, { silentToast: true }).catch(() => {});
    }

    const nowSec = nowMs * 0.001;
    const myName = getMyAnonName();
    const localId = `local_${nowMs}_${Math.random().toString(36).slice(2, 6)}`;
    const optimisticMsg = {
      id: localId,
      clientMsgId: localId,
      fromPeerId: myPeerId,
      fromName: myName,
      toPeerId,
      toName: target.anonName,
      text,
      createdAt: nowSec,
    };
    mergeFriendChatMessage(toPeerId, optimisticMsg);
    persistLocalSocialCache();

    setPeerOverheadBubble(toPeerId, `💬 ${Array.from(text).slice(0, 24).join('')}`, '#fbbf24', 9000);
    playSocialSfx('choice');

    if (activeInteractPeerId === toPeerId) {
      renderChatMessagesInModal(toPeerId);
    }
    if (activeChatToastPeerId === toPeerId) {
      renderFriendChatToastMessages(toPeerId);
    }

    broadcastMessage({
      type: 'social_event',
      senderId: myPeerId,
      event: {
        seqId: 0,
        id: localId,
        clientMsgId: localId,
        type: 'friend_chat',
        fromPeerId: myPeerId,
        fromName: myName,
        toPeerId,
        toName: target.anonName,
        text,
        createdAt: nowSec,
      },
    });

    const res = await postJsonSafe('/api/oasis/friend_chat', {
      fromPeerId: myPeerId,
      fromName: myName,
      toPeerId,
      toName: target.anonName,
      text,
      clientMsgId: localId,
    }, { force: true });

    if (res && res.ok) {
      if (res.message && typeof res.message === 'object') {
        mergeFriendChatMessage(toPeerId, Object.assign({ clientMsgId: localId }, res.message));
      }
      if (Array.isArray(res.chatHistory)) {
        for (const m of res.chatHistory) {
          mergeFriendChatMessage(toPeerId, m);
        }
      }
      persistLocalSocialCache();
      if (activeInteractPeerId === toPeerId) {
        renderChatMessagesInModal(toPeerId);
      }
      if (activeChatToastPeerId === toPeerId) {
        renderFriendChatToastMessages(toPeerId);
      }
    }

    const ds = getDS();
    try { ds?.emit?.('coop:chatUpdated', { peerId: toPeerId, unreadChatCount }); } catch (_) {}
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    return { ok: true, message: res?.message || optimisticMsg, chatHistory: getFriendChatHistory(toPeerId) };
  }

  function visitFriendNeighborFarm(peerOrId) {
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    closeLivePeerInteractModal();
    try { global.DioramaUI?.closePopovers?.(); } catch (_) {}
    const ds = getDS();
    const eng = getEngine();
    if (global.DioramaUI && typeof global.DioramaUI.quickTeleport === 'function') {
      global.DioramaUI.quickTeleport('neighbor');
    } else if (eng && typeof eng.switchScene === 'function') {
      try { eng.switchScene('neighbor', undefined, { viaPortal: true }); } catch (_) {}
    } else if (ds && typeof ds.switchMap === 'function') {
      try { ds.switchMap('neighbor', { viaPortal: true }); } catch (_) {}
    }
    showSocialToast(`🐾 已派宠前往隔壁 Skill 基地拜访【${target.displayName || '好友'}】，快去逛逛偷学好 Skill 切磋吧！`);
    return true;
  }

  function leadToLivePeer(peerOrId) {
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    if (!target.peerId) return false;
    closeLivePeerInteractModal();
    try { global.DioramaUI?.closePopovers?.(); } catch (_) {}

    const ds = getDS();
    const eng = getEngine();
    const st = getDSState();
    const destMap = normalizeMapId(target.mapId || 'studio');

    const walkNearTarget = () => {
      const fresh = peersById.get(target.peerId) || target;
      if (destMap === 'studio') {
        const oz = global.OasisModules && global.OasisModules.OfficeZones;
        const wantZone = normalizeZoneId(fresh.officeZone || 'zone_1');
        if (oz && typeof oz.switchZone === 'function' && getActiveOfficeZone() !== wantZone) {
          try { oz.switchZone(wantZone, { viaClick: true }); } catch (_) {}
        }
      }
      if (eng && typeof eng.walkTo === 'function') {
        const tx = clampNum(fresh.x, 0.08, 0.92, 0.50);
        const ty = clampNum(fresh.y + 0.032, 0.18, 0.89, 0.52);
        try { eng.walkTo(tx, ty); } catch (_) {}
      }
    };

    const curMap = normalizeMapId(
      (eng && typeof eng.getCurrentScene === 'function' && eng.getCurrentScene()) ||
      st?.currentMap ||
      'studio'
    );

    if (curMap !== destMap) {
      if (eng && typeof eng.switchScene === 'function') {
        try { eng.switchScene(destMap, undefined, { viaPortal: true }); } catch (_) {}
      } else if (ds && typeof ds.switchMap === 'function') {
        try { ds.switchMap(destMap, { viaPortal: true }); } catch (_) {}
      }
      setTimeout(walkNearTarget, 420);
    } else {
      walkNearTarget();
    }

    showSocialToast(`📍 正在前往【${formatPeerLocationLabel(target)}】找队友【${target.displayName}】汇合～`);
    return true;
  }

  // --------------------------------------------------------------------------
  // 11. Floating Live Peer Interaction & Chat Modal (`#live-peer-interact-modal`)
  // --------------------------------------------------------------------------
  function isInteractModalOpenFor(peerId) {
    if (!activeInteractPeerId || activeInteractPeerId !== peerId) return false;
    if (typeof document === 'undefined') return false;
    const modal = document.getElementById('live-peer-interact-modal');
    return Boolean(modal && modal.classList && modal.classList.contains('show'));
  }

  function ensureInteractModalDom() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureHudCoopStyles();
    let modal = document.getElementById('live-peer-interact-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'live-peer-interact-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', '联机队友互动与实时聊天');
      modal.addEventListener('pointerdown', ev => {
        if (ev.target === modal) {
          closeLivePeerInteractModal();
        }
      });
      document.body.appendChild(modal);
    }
    return modal;
  }

  function renderChatMessagesInModal(peerId) {
    if (typeof document === 'undefined') return;
    const listEl = document.getElementById('live-peer-chat-list');
    if (!listEl) return;
    const msgs = getFriendChatHistory(peerId);
    if (msgs.length === 0) {
      listEl.innerHTML = `<div style="color:#94a3b8;font-size:11.5px;text-align:center;padding:18px 8px">✨ 发句悄悄话打个招呼吧（发送消息将自动互加联机好友）～</div>`;
      return;
    }
    listEl.innerHTML = msgs.map(m => {
      const isMine = m.fromPeerId === myPeerId;
      const d = new Date((Number(m.createdAt) || (Date.now() * 0.001)) * 1000);
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const senderTag = isMine ? '我' : formatPeerDisplayName(m.fromName);
      return `
        <div class="live-chat-msg ${isMine ? 'mine' : 'theirs'}">
          <div style="font-size:10px;opacity:0.78;margin-bottom:2px">${esc(senderTag)} · ${esc(hm)}</div>
          <div>${esc(m.text)}</div>
        </div>
      `;
    }).join('');
    listEl.scrollTop = listEl.scrollHeight;
  }

  function refreshOpenInteractModal(onlyChat = false) {
    if (!activeInteractPeerId || typeof document === 'undefined') return;
    const modal = document.getElementById('live-peer-interact-modal');
    if (!modal || !modal.classList.contains('show')) return;
    if (onlyChat) {
      renderChatMessagesInModal(activeInteractPeerId);
      return;
    }
    const prevInput = document.getElementById('live-peer-chat-inp');
    const draftVal = prevInput ? prevInput.value : '';
    const hadFocus = typeof document !== 'undefined' && document.activeElement === prevInput;
    openLivePeerInteractModal(activeInteractPeerId, { preserveDraft: draftVal, restoreChatFocus: hadFocus });
  }

  function openLivePeerInteractModal(peerOrId, opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const pid = target.peerId;
    if (!pid || pid === myPeerId) return false;

    try { global.DioramaUI?.closePopovers?.(); } catch (_) {}
    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) {
      try { global.OasisDialogue.close('open_live_peer_modal'); } catch (_) {}
    }

    // Clear unread badge for this peer
    const prevUnread = unreadByPeer.get(pid) || 0;
    if (prevUnread > 0) {
      unreadByPeer.set(pid, 0);
      unreadChatCount = Math.max(0, unreadChatCount - prevUnread);
      updateHudOnlineIndicator();
    }

    activeInteractPeerId = pid;
    const modal = ensureInteractModalDom();
    if (!modal) return false;

    const isFriend = isLiveFriend(pid);
    const isPendingOut = isOutgoingRequestPending(pid);
    const incomingFromThisPeer = getPendingIncomingRequests().find(r => r.fromPeer === pid) || null;
    const emoji = getSpeciesEmoji(target.species);
    const roleBadge = formatRoleBadge(target.role);
    const locLabel = target.online ? `🟢 ${formatPeerLocationLabel(target)}` : '⚪ 当前离线';
    const teaCdUntil = teaCooldownByPeer.get(pid) || 0;
    const teaRemSec = Math.max(0, Math.ceil((teaCdUntil - Date.now()) / 1000));
    const myAnonName = getMyAnonName();

    modal.innerHTML = `
      <div class="live-peer-card" onclick="event.stopPropagation()">
        <div class="live-peer-head">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
            <div class="live-peer-avatar-orb">${esc(emoji)}</div>
            <div style="min-width:0;flex:1">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <b style="font-size:16px;color:#1E1B18">${esc(target.displayName)}</b>
                <span class="tag ${isFriend ? 'amber' : 'emerald'}" style="padding:1px 8px;font-size:11px">
                  ${isFriend ? '💛 已是联机好友' : (isPendingOut ? '📨 等待对方同意' : '✨ 同屏真队友')}
                </span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;font-size:12px;color:#574B3F;font-weight:700">
                <span>${esc(roleBadge)}</span>
                <span>·</span>
                <span>${esc(locLabel)}</span>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
            ${target.online ? `<button type="button" class="btn xs blue" id="live-peer-goto-btn" title="切换到TA所在地图/工区并走到TA身边">📍 去找TA</button>` : ''}
            <button type="button" class="btn xs" id="live-peer-close-btn">收起 Esc ×</button>
          </div>
        </div>

        <div class="live-peer-actions-row">
          <button type="button" class="live-peer-act-btn ${isFriend ? 'friend-done' : (isPendingOut ? 'pending' : 'gold')}" id="live-peer-btn-friend" ${isPendingOut ? 'disabled' : ''}>
            ${isFriend
              ? (global.OASIS_MVP_MODE ? '🐾 去TA菜园偷Skill' : '🍕 邀进披萨队')
              : (incomingFromThisPeer ? '✅ 同意好友申请' : (isPendingOut ? '📨 已发申请，待同意' : '💛 申请加好友'))}
          </button>
          <button type="button" class="live-peer-act-btn sky" id="live-peer-btn-wave">
            👋 挥手打招呼 (+5✨)
          </button>
          <button type="button" class="live-peer-act-btn tea" id="live-peer-btn-tea" ${teaRemSec > 0 ? 'disabled' : ''}>
            ${teaRemSec > 0 ? `🍵 冰拉茶冷却 (${teaRemSec}s)` : '🍵 请喝冰拉茶 (赠TA +15✨)'}
          </button>
        </div>

        <div class="live-peer-chat-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px">
            <b style="font-size:12.5px;color:#1E1B18">💬 实时悄悄话 / 聊天</b>
            <span style="font-size:11px;color:#574B3F;font-weight:700">${isFriend ? '已互为好友 · 回车即发' : (global.OASIS_MVP_MODE ? '互加好友后可私聊、去TA菜园偷Skill' : '互加好友后可组队进披萨厨房')}</span>
          </div>
          <div class="live-peer-chat-list" id="live-peer-chat-list"></div>
          <form class="live-peer-chat-form" id="live-peer-chat-form">
            <input type="text" class="live-peer-chat-inp" id="live-peer-chat-inp" maxlength="160"
              placeholder="和 ${esc(target.displayName)} 说句悄悄话吧…" autocomplete="off" />
            <button type="submit" class="btn sm emerald" id="live-peer-chat-send" style="flex-shrink:0">发送 💬</button>
          </form>
        </div>

        <div class="live-peer-foot">
          <button type="button" class="live-peer-nick-link" id="live-peer-rename-toggle">
            ✏️ 顺便改我的昵称（当前：${esc(myAnonName)}）
          </button>
          <span style="font-size:11px;color:#574B3F;font-weight:700">双向同意 · 真同事联机互动</span>
        </div>
        <div id="live-peer-inline-rename" style="display:${modalInlineRenameOpen ? 'flex' : 'none'};gap:6px;margin-top:7px;align-items:center">
          <input type="text" class="live-peer-chat-inp" id="live-peer-nick-inp" maxlength="14"
            value="${esc(myAnonName)}" placeholder="输入 1~14 字新昵称…" autocomplete="off" />
          <button type="button" class="btn xs amber" id="live-peer-nick-save">✅ 保存昵称</button>
        </div>
      </div>
    `;

    modal.classList.add('show');
    renderChatMessagesInModal(pid);

    const closeBtn = document.getElementById('live-peer-close-btn');
    if (closeBtn) closeBtn.onclick = () => closeLivePeerInteractModal();

    const gotoBtn = document.getElementById('live-peer-goto-btn');
    if (gotoBtn) gotoBtn.onclick = () => leadToLivePeer(pid);

    const friendBtn = document.getElementById('live-peer-btn-friend');
    if (friendBtn) {
      friendBtn.onclick = () => {
        if (isLiveFriend(pid)) {
          if (global.OASIS_MVP_MODE) {
            visitFriendNeighborFarm(pid);
          } else {
            inviteFriendToPizzaTeam(pid);
          }
        } else {
          addLiveFriend(pid);
        }
      };
    }

    const waveBtn = document.getElementById('live-peer-btn-wave');
    if (waveBtn) {
      waveBtn.onclick = () => {
        sendPeerAction(pid, 'wave');
      };
    }

    const teaBtn = document.getElementById('live-peer-btn-tea');
    if (teaBtn) {
      teaBtn.onclick = () => {
        sendPeerAction(pid, 'gift_tea');
      };
    }

    const chatForm = document.getElementById('live-peer-chat-form');
    const chatInp = document.getElementById('live-peer-chat-inp');
    if (chatInp) {
      if (typeof opts.preserveDraft === 'string' && opts.preserveDraft) {
        chatInp.value = opts.preserveDraft;
      }
      chatInp.addEventListener('keydown', ev => {
        if (ev.isComposing || ev.keyCode === 229) {
          if (ev.key === 'Enter' || ev.code === 'NumpadEnter') ev.preventDefault();
          ev.stopPropagation();
          return;
        }
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closeLivePeerInteractModal();
          return;
        }
        if ((ev.key === 'Enter' || ev.code === 'NumpadEnter') && !ev.shiftKey) {
          ev.preventDefault();
          ev.stopPropagation();
          if (chatForm && typeof chatForm.onsubmit === 'function') {
            chatForm.onsubmit(ev);
          }
          return;
        }
        ev.stopPropagation();
      });
      if (opts.restoreChatFocus !== false) {
        setTimeout(() => {
          try { chatInp.focus({ preventScroll: true }); } catch (_) {}
        }, 20);
      }
    }
    if (chatForm) {
      chatForm.onsubmit = ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!chatInp) return;
        const val = chatInp.value.trim();
        if (!val) return;
        chatInp.value = '';
        sendFriendChat(pid, val);
        try { chatInp.focus({ preventScroll: true }); } catch (_) {}
      };
    }

    const renameToggle = document.getElementById('live-peer-rename-toggle');
    const renameRow = document.getElementById('live-peer-inline-rename');
    const nickInp = document.getElementById('live-peer-nick-inp');
    const nickSave = document.getElementById('live-peer-nick-save');
    if (renameToggle && renameRow) {
      renameToggle.onclick = () => {
        modalInlineRenameOpen = !modalInlineRenameOpen;
        renameRow.style.display = modalInlineRenameOpen ? 'flex' : 'none';
        if (modalInlineRenameOpen && nickInp) {
          setTimeout(() => {
            try { nickInp.focus(); nickInp.select(); } catch (_) {}
          }, 20);
        }
      };
    }
    const applyInlineNick = () => {
      if (!nickInp) return;
      const ds = getDS();
      if (ds && typeof ds.setCustomNickname === 'function') {
        lastLocalNickEditAt = Date.now();
        const r = ds.setCustomNickname(nickInp.value);
        if (r && r.ok) {
          modalInlineRenameOpen = false;
          showSocialToast(`✏️ 你的昵称已更新为【${r.anonId}】，同屏队友即刻可见！`);
          refreshOpenInteractModal(false);
        }
      }
    };
    if (nickSave) nickSave.onclick = applyInlineNick;
    if (nickInp) {
      nickInp.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          modalInlineRenameOpen = false;
          if (renameRow) renameRow.style.display = 'none';
          return;
        }
        if (ev.key === 'Enter') {
          ev.preventDefault();
          ev.stopPropagation();
          applyInlineNick();
          return;
        }
        ev.stopPropagation();
      });
    }

    if (teaCooldownUiTimer) clearInterval(teaCooldownUiTimer);
    if (teaRemSec > 0) {
      teaCooldownUiTimer = unrefTimer(setInterval(() => {
        if (!activeInteractPeerId) {
          clearInterval(teaCooldownUiTimer);
          teaCooldownUiTimer = null;
          return;
        }
        const btn = document.getElementById('live-peer-btn-tea');
        const rem = Math.max(0, Math.ceil(((teaCooldownByPeer.get(activeInteractPeerId) || 0) - Date.now()) / 1000));
        if (!btn) return;
        if (rem <= 0) {
          btn.disabled = false;
          btn.textContent = '🍵 请喝冰拉茶 (赠TA +15✨)';
          clearInterval(teaCooldownUiTimer);
          teaCooldownUiTimer = null;
        } else {
          btn.disabled = true;
          btn.textContent = `🍵 冰拉茶冷却 (${rem}s)`;
        }
      }, 1000));
    }

    return true;
  }

  let friendChatToastLayoutObserver = null;
  let friendChatToastBodyWatcher = null;
  let friendChatToastResizeBound = false;

  function syncFriendChatToastOffset() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const toast = document.getElementById('oasis-friend-chat-toast');
    if (!toast) return;
    if (!toast.classList.contains('show')) {
      toast.style.bottom = '';
      toast.style.right = '';
      return;
    }
    const nbPill = document.getElementById('oasis-neighbor-14dept-pill');
    if (!nbPill || nbPill.style.display === 'none') {
      toast.style.bottom = '';
      toast.style.right = '';
      return;
    }
    const nbRect = nbPill.getBoundingClientRect();
    const isExpanded = nbRect.width > 0 && nbRect.height > 70;
    if (!isExpanded) {
      toast.style.bottom = '';
      toast.style.right = '';
      return;
    }
    const desiredBottom = Math.round(window.innerHeight - nbRect.top + 12);
    const toastHeight = toast.offsetHeight || 200;
    const maxSafeBottom = Math.max(108, window.innerHeight - toastHeight - 72);
    if (desiredBottom <= maxSafeBottom) {
      toast.style.bottom = `${desiredBottom}px`;
      toast.style.right = '14px';
    } else {
      const shiftRight = Math.round(window.innerWidth - nbRect.left + 12);
      const maxSafeRight = Math.max(14, window.innerWidth - (toast.offsetWidth || 320) - 14);
      toast.style.bottom = '108px';
      toast.style.right = `${Math.min(shiftRight, maxSafeRight)}px`;
    }
  }

  function attachFriendChatToastLayoutSync() {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    if (!friendChatToastResizeBound) {
      friendChatToastResizeBound = true;
      window.addEventListener('resize', syncFriendChatToastOffset, { passive: true });
    }
    if (typeof MutationObserver !== 'function') return;
    const bindNbObserver = nbPill => {
      if (!nbPill || friendChatToastLayoutObserver) return;
      if (friendChatToastBodyWatcher) {
        try { friendChatToastBodyWatcher.disconnect(); } catch (_) {}
        friendChatToastBodyWatcher = null;
      }
      friendChatToastLayoutObserver = new MutationObserver(() => syncFriendChatToastOffset());
      friendChatToastLayoutObserver.observe(nbPill, {
        attributes: true,
        attributeFilter: ['style'],
        childList: true,
      });
    };
    const existingNb = document.getElementById('oasis-neighbor-14dept-pill');
    if (existingNb) {
      bindNbObserver(existingNb);
    } else if (!friendChatToastBodyWatcher && document.body) {
      friendChatToastBodyWatcher = new MutationObserver(() => {
        const nbNow = document.getElementById('oasis-neighbor-14dept-pill');
        if (nbNow) {
          bindNbObserver(nbNow);
          syncFriendChatToastOffset();
        }
      });
      friendChatToastBodyWatcher.observe(document.body, { childList: true });
    }
  }

  function closeFriendChatToast() {
    activeChatToastPeerId = '';
    if (typeof document !== 'undefined') {
      const toast = document.getElementById('oasis-friend-chat-toast');
      if (toast) {
        toast.classList.remove('show');
        toast.style.bottom = '';
        toast.style.right = '';
      }
    }
    return true;
  }

  function ensureFriendChatToastDom() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureHudCoopStyles();
    let toast = document.getElementById('oasis-friend-chat-toast');
    if (!toast) {
      toast = document.createElement('section');
      toast.id = 'oasis-friend-chat-toast';
      toast.setAttribute('role', 'region');
      toast.setAttribute('aria-label', '好友实时消息弹框');
      toast.addEventListener('pointerdown', ev => ev.stopPropagation());
      toast.addEventListener('click', ev => ev.stopPropagation());
      document.body.appendChild(toast);
    }
    attachFriendChatToastLayoutSync();
    return toast;
  }

  function renderFriendChatToastMessages(peerId) {
    if (typeof document === 'undefined') return;
    const listEl = document.getElementById('oasis-friend-chat-toast-msgs');
    if (!listEl) return;
    const msgs = getFriendChatHistory(peerId).slice(-6);
    if (msgs.length === 0) {
      listEl.innerHTML = `<div style="font-size:11.5px;color:#94a3b8;text-align:center;padding:10px 6px">💬 输入消息按 Enter 即可秒回～</div>`;
      return;
    }
    listEl.innerHTML = msgs.map(m => {
      const isMine = m.fromPeerId === myPeerId;
      const d = new Date((Number(m.createdAt) || (Date.now() * 0.001)) * 1000);
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const senderTag = isMine ? '我' : formatPeerDisplayName(m.fromName);
      return `
        <div class="live-chat-msg ${isMine ? 'mine' : 'theirs'}" style="padding:5px 9px;font-size:11.5px">
          <div style="font-size:9.5px;opacity:0.76;margin-bottom:1px">${esc(senderTag)} · ${esc(hm)}</div>
          <div>${esc(m.text)}</div>
        </div>
      `;
    }).join('');
    listEl.scrollTop = listEl.scrollHeight;
    syncFriendChatToastOffset();
  }

  function openFriendChatToast(peerOrId, opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    const target = resolvePeerOrFriendSnapshot(peerOrId);
    const pid = target.peerId;
    if (!pid || pid === myPeerId) return false;

    const toast = ensureFriendChatToastDom();
    if (!toast) return false;

    const existingInp = document.getElementById('oasis-friend-chat-toast-inp');
    const wasAlreadyOpenForSamePeer = activeChatToastPeerId === pid && toast.classList.contains('show');
    const draftText = (wasAlreadyOpenForSamePeer && existingInp) ? existingInp.value : '';
    const hadInputFocus = Boolean(existingInp && document.activeElement === existingInp);

    activeChatToastPeerId = pid;
    const emoji = getSpeciesEmoji(target.species);

    if (!wasAlreadyOpenForSamePeer) {
      toast.innerHTML = `
        <div class="oasis-chat-toast-head">
          <div class="oasis-chat-toast-title" title="${esc(target.displayName)}">${esc(emoji)} ${esc(target.displayName)}</div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
            <button type="button" class="oasis-chat-toast-btn" id="oasis-chat-toast-open-list">打开好友列表</button>
            <button type="button" class="oasis-chat-toast-btn" id="oasis-chat-toast-collapse">— 收起</button>
          </div>
        </div>
        <div class="oasis-chat-toast-msgs" id="oasis-friend-chat-toast-msgs"></div>
        <form class="oasis-chat-toast-form" id="oasis-friend-chat-toast-form">
          <input type="text" class="oasis-chat-toast-inp" id="oasis-friend-chat-toast-inp" maxlength="160"
            placeholder="输入消息按 Enter 秒回…" autocomplete="off" />
          <button type="submit" class="oasis-chat-toast-send" id="oasis-friend-chat-toast-send">发送</button>
        </form>
      `;

      const openListBtn = document.getElementById('oasis-chat-toast-open-list');
      if (openListBtn) {
        openListBtn.onclick = ev => {
          ev.stopPropagation();
          const prevUnread = unreadByPeer.get(pid) || 0;
          if (prevUnread > 0) {
            unreadByPeer.set(pid, 0);
            unreadChatCount = Math.max(0, unreadChatCount - prevUnread);
            updateHudOnlineIndicator();
          }
          if (global.DioramaUI && typeof global.DioramaUI.toggleFriendsPopover === 'function') {
            global.DioramaUI.toggleFriendsPopover(null, 'friends');
          } else {
            openLivePeerInteractModal(pid);
          }
        };
      }

      const collapseBtn = document.getElementById('oasis-chat-toast-collapse');
      if (collapseBtn) {
        collapseBtn.onclick = ev => {
          ev.stopPropagation();
          closeFriendChatToast();
        };
      }

      const inp = document.getElementById('oasis-friend-chat-toast-inp');
      const form = document.getElementById('oasis-friend-chat-toast-form');
      if (inp) {
        if (draftText) inp.value = draftText;
        const clearUnreadOnFocus = () => {
          const prevUnread = unreadByPeer.get(pid) || 0;
          if (prevUnread > 0) {
            unreadByPeer.set(pid, 0);
            unreadChatCount = Math.max(0, unreadChatCount - prevUnread);
            updateHudOnlineIndicator();
          }
        };
        inp.addEventListener('focus', clearUnreadOnFocus);
        ['keydown', 'keyup', 'keypress'].forEach(evtType => {
          inp.addEventListener(evtType, ev => {
            if (ev.isComposing || ev.keyCode === 229) return;
            if (evtType === 'keydown' && ev.key === 'Escape') {
              ev.preventDefault();
              ev.stopPropagation();
              closeFriendChatToast();
              return;
            }
            ev.stopPropagation();
          });
        });
      }
      if (form) {
        form.onsubmit = ev => {
          ev.preventDefault();
          ev.stopPropagation();
          const curInp = document.getElementById('oasis-friend-chat-toast-inp');
          if (!curInp) return;
          const val = curInp.value.trim();
          if (!val) return;
          curInp.value = '';
          const prevUnread = unreadByPeer.get(pid) || 0;
          if (prevUnread > 0) {
            unreadByPeer.set(pid, 0);
            unreadChatCount = Math.max(0, unreadChatCount - prevUnread);
            updateHudOnlineIndicator();
          }
          sendFriendChat(pid, val);
          try { curInp.focus({ preventScroll: true }); } catch (_) {}
        };
      }
    }

    toast.classList.add('show');
    renderFriendChatToastMessages(pid);
    syncFriendChatToastOffset();
    if (hadInputFocus || opts.autoFocusInput) {
      const inp = document.getElementById('oasis-friend-chat-toast-inp');
      if (inp) {
        try { inp.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    return true;
  }

  function closeLivePeerInteractModal() {
    activeInteractPeerId = '';
    modalInlineRenameOpen = false;
    if (teaCooldownUiTimer) {
      clearInterval(teaCooldownUiTimer);
      teaCooldownUiTimer = null;
    }
    if (typeof document !== 'undefined') {
      const modal = document.getElementById('live-peer-interact-modal');
      if (modal) modal.classList.remove('show');
    }
    return true;
  }

  // Render clean 🌐 实时联机队友 & 好友 section for the top of `#friends-popover` / Friends modal
  function renderLiveFriendsSectionHtml() {
    ensureHudCoopStyles();
    const myFriends = getLiveFriends();
    const onlinePeers = getOnlinePeersAll();
    const unaddedOnline = onlinePeers.filter(p => !isLiveFriend(p.peerId));
    const incomingReqs = getPendingIncomingRequests();
    const totalOnline = getOnlineCount();

    const incomingRowsHtml = incomingReqs.length === 0
      ? ''
      : `
        <div style="margin-bottom:9px">
          <div style="font-size:12px;font-weight:900;color:#166534;margin-bottom:5px">💌 待你审批的好友申请 (${incomingReqs.length})</div>
          <div style="display:grid;gap:6px;max-height:135px;overflow-y:auto">
            ${incomingReqs.map(req => {
              const srid = safeAttrId(req.id || req.requestId);
              return `
                <div class="live-friend-item is-incoming">
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                      <b style="font-size:13px;color:#1E1B18">💌 ${esc(req.fromName)}</b>
                      <span class="tag emerald" style="padding:1px 6px;font-size:10.5px">${esc(formatRoleBadge(req.fromRole))}</span>
                    </div>
                    <div style="font-size:11.5px;color:#166534;margin-top:2px;font-weight:700">${global.OASIS_MVP_MODE ? '想与你结为好友，一起交流 Skill 与菜园切磋～' : '想与你结为好友并一起组队做披萨～'}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-shrink:0">
                    <button type="button" class="btn xs emerald" onclick="window.OasisModules.LiveCoop.respondFriendRequest('${srid}', true)">✅ 同意</button>
                    <button type="button" class="btn xs" onclick="window.OasisModules.LiveCoop.respondFriendRequest('${srid}', false)">🙈 忽略</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

    const mutualRowsHtml = myFriends.length === 0
      ? `<div style="font-size:12px;color:#574B3F;padding:6px 4px;font-weight:600">${global.OASIS_MVP_MODE ? '暂无已结交的真人联机好友 · 在下方在线队友列表点【💛 加好友】发起申请，对方同意后即可私聊或去TA菜园偷Skill！' : '暂无已结交的真人联机好友 · 在下方在线队友列表点【💛 加好友】发起申请，对方同意后即可私聊与邀进披萨队！'}</div>`
      : myFriends.map(f => {
          const spid = safeAttrId(f.peerId);
          const emoji = getSpeciesEmoji(f.species);
          const statusTxt = f.online
            ? `🟢 在线 · ${formatPeerLocationLabel(f)}`
            : '⚪ 离线';
          const unreadPill = f.unreadCount > 0
            ? `<span class="tag amber" style="background:#DC2626;color:#FFFFFF;border-color:#1E1B18;padding:1px 6px;font-size:10.5px">💬 ${f.unreadCount}条新消息</span>`
            : '';
          return `
            <div class="live-friend-item is-mutual">
              <div style="min-width:0;flex:1">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                  <span style="font-size:15px">${esc(emoji)}</span>
                  <b style="font-size:13px;color:#1E1B18">💛 ${esc(f.displayName)}</b>
                  <span class="tag blue" style="padding:1px 6px;font-size:10.5px">${esc(formatRoleBadge(f.role))}</span>
                  ${unreadPill}
                </div>
                <div style="font-size:11.5px;color:${f.online ? '#166534' : '#574B3F'};font-weight:700;margin-top:2px">${esc(statusTxt)}</div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0;flex-wrap:wrap">
                ${global.OASIS_MVP_MODE
                  ? `<button type="button" class="btn xs amber" onclick="window.OasisModules.LiveCoop.visitFriendNeighborFarm('${spid}')" title="派宠物去隔壁 Skill 基地拜访偷Skill切磋">🐾 去TA基地偷Skill</button>`
                  : `<button type="button" class="btn xs amber" onclick="window.OasisModules.LiveCoop.inviteFriendToPizzaTeam('${spid}')" title="直接邀请好友加入你的 Pizza 共创团队">🍕 邀进披萨队</button>`}
                <button type="button" class="btn xs emerald" onclick="window.OasisModules.LiveCoop.openLivePeerInteractModal('${spid}')">💬 聊天</button>
                ${f.online ? `<button type="button" class="btn xs blue" onclick="window.OasisModules.LiveCoop.leadToLivePeer('${spid}')">📍 去找TA</button>` : ''}
              </div>
            </div>
          `;
        }).join('');

    const onlineStrangerRowsHtml = unaddedOnline.length === 0
      ? `<div style="font-size:12px;color:#574B3F;padding:5px 4px;font-weight:600">${onlinePeers.length > 0 ? '🎉 当前同屏在线队友都已是你的好友啦！' : (global.OASIS_MVP_MODE ? '🌱 邀请同事一起打开绿洲链接，就能在这儿看到真队友同屏、互加好友与去TA菜园切磋！' : '🌱 邀请同事一起打开绿洲链接，就能在这儿看到真队友同屏、互发好友申请并组队做披萨！')}</div>`
      : unaddedOnline.map(p => {
          const spid = safeAttrId(p.peerId);
          const emoji = getSpeciesEmoji(p.species);
          const isPending = isOutgoingRequestPending(p.peerId);
          return `
            <div class="live-friend-item">
              <div style="min-width:0;flex:1;cursor:pointer" onclick="window.OasisModules.LiveCoop.openLivePeerInteractModal('${spid}')">
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
                  <span style="font-size:15px">${esc(emoji)}</span>
                  <b style="font-size:13px;color:#1E1B18">${esc(p.displayName)}</b>
                  <span class="tag emerald" style="padding:1px 6px;font-size:10.5px">${esc(formatRoleBadge(p.role))}</span>
                </div>
                <div style="font-size:11.5px;color:#0369A1;font-weight:700;margin-top:2px">🟢 ${esc(p.locationLabel)}</div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0;flex-wrap:wrap">
                ${isPending
                  ? `<button type="button" class="btn xs" disabled>📨 已发送，待同意</button>`
                  : `<button type="button" class="btn xs amber" onclick="window.OasisModules.LiveCoop.addLiveFriend('${spid}')">💛 加好友</button>`}
                <button type="button" class="btn xs" onclick="window.OasisModules.LiveCoop.sendPeerAction('${spid}', 'wave')">👋 打招呼</button>
                <button type="button" class="btn xs blue" onclick="window.OasisModules.LiveCoop.leadToLivePeer('${spid}')">📍 去找TA</button>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div class="live-friends-sec" id="live-coop-friends-section">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <b style="font-size:14px;color:#1E1B18">🌐 实时联机队友 &amp; 好友</b>
            <span class="tag emerald" style="padding:1.5px 8px;font-size:11px">🟢 ${totalOnline}人实时在线</span>
          </div>
          <span style="font-size:12px;color:#92400E;font-weight:800">我的昵称：<b>${esc(getMyAnonName())}</b></span>
        </div>

        ${incomingRowsHtml}

        <div style="margin-bottom:9px">
          <div style="font-size:12px;font-weight:900;color:#92400E;margin-bottom:5px">💛 我的联机真好友 (${myFriends.length})</div>
          <div style="display:grid;gap:6px;max-height:155px;overflow-y:auto">${mutualRowsHtml}</div>
        </div>

        <div>
          <div style="font-size:12px;font-weight:900;color:#0369A1;margin-bottom:5px">🟢 当前在线队友 · 发起好友申请 (${unaddedOnline.length})</div>
          <div style="display:grid;gap:6px;max-height:155px;overflow-y:auto">${onlineStrangerRowsHtml}</div>
        </div>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 12. Shared Works, Raid Events & Server Snapshot Hydration
  // --------------------------------------------------------------------------
  function normalizeWorkItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const workId = cleanSingleLine(raw.workId || raw.work_id, 80, '');
    const title = cleanSingleLine(raw.title, 80, '');
    if (!workId && !title) return null;
    const nowSec = Date.now() * 0.001;
    return {
      workId: workId || `wk_${hashString(title).toString(36)}`,
      authorName: cleanSingleLine(raw.authorName || raw.author_name, 48, '绿洲同事'),
      deptName: cleanSingleLine(raw.deptName || raw.dept_name, 48, '绿洲共创组'),
      role: normalizeRoleLabel(raw.role || 'ProdBuilder'),
      title: title || '未命名AI作品',
      summary: cleanSingleLine(raw.summary, 280, ''),
      fileName: cleanSingleLine(raw.fileName || raw.file_name, 80, 'skill_pack.md'),
      contentPreview: cleanText(raw.contentPreview || raw.content_preview, 4000, ''),
      downloads: Math.max(0, Math.floor(Number(raw.downloads) || 0)),
      createdAt: Number(raw.createdAt || raw.created_at) || nowSec,
    };
  }

  function mergeSharedWorks(incomingList, opts = {}) {
    if (!Array.isArray(incomingList)) return;
    const byId = new Map();
    for (const existing of sharedWorksList) {
      byId.set(existing.workId, existing);
    }

    const st = getDSState();
    const localAnon = cleanSingleLine(st?.anonId, 48, '');
    const nowSec = Date.now() * 0.001;

    for (const raw of incomingList) {
      const item = normalizeWorkItem(raw);
      if (!item) continue;
      const isNew = !seenWorkIds.has(item.workId);
      seenWorkIds.add(item.workId);
      byId.set(item.workId, item);

      if (
        isNew &&
        hasHydratedInitialSnapshot &&
        !opts.isInitial &&
        !opts.fromSelf &&
        item.authorName !== localAnon &&
        nowSec - item.createdAt < 45
      ) {
        const dispAuthor = formatPeerDisplayName(item.authorName);
        maybeWhisper(`🌱 真人队友【${dispAuthor}】刚种下共享作品《${item.title}》！`);
      }
    }

    sharedWorksList = Array.from(byId.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_SHARED_WORKS);
  }

  function buildRaidDedupKey(item) {
    if (item.id) return `id:${item.id}`;
    return `${item.actorName}|${item.targetDept}|${item.actionKind}|${Math.floor(item.createdAt / 5)}`;
  }

  function normalizeRaidItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const nowSec = Date.now() * 0.001;
    return {
      id: raw.id ? Number(raw.id) : 0,
      actorName: cleanSingleLine(raw.actorName || raw.actor_name, 48, '绿洲同事'),
      petName: cleanSingleLine(raw.petName || raw.pet_name, 32, ''),
      petEmoji: cleanSingleLine(raw.petEmoji || raw.pet_emoji, 12, '🐾'),
      targetDept: cleanSingleLine(raw.targetDept || raw.target_dept, 48, '隔壁果园'),
      actionKind: cleanSingleLine(raw.actionKind || raw.action_kind, 24, 'steal'),
      detailText: cleanSingleLine(raw.detailText || raw.detail_text, 240, ''),
      createdAt: Number(raw.createdAt || raw.created_at) || nowSec,
    };
  }

  function mergeRaidEvents(incomingList, opts = {}) {
    if (!Array.isArray(incomingList)) return;
    const merged = [];
    const keyMap = new Map();

    const all = [...incomingList.map(normalizeRaidItem), ...raidEventsList].filter(Boolean);
    const st = getDSState();
    const localAnon = cleanSingleLine(st?.anonId, 48, '');
    const nowSec = Date.now() * 0.001;

    for (const item of all) {
      const semanticKey = `${item.actorName}|${item.targetDept}|${item.actionKind}|${item.detailText}|${Math.round(item.createdAt / 4)}`;
      if (keyMap.has(semanticKey)) continue;
      keyMap.set(semanticKey, true);
      merged.push(item);

      const dedupKey = buildRaidDedupKey(item);
      const isNew = !seenRaidKeys.has(dedupKey) && !seenRaidKeys.has(semanticKey);
      seenRaidKeys.add(dedupKey);
      seenRaidKeys.add(semanticKey);

      if (
        isNew &&
        hasHydratedInitialSnapshot &&
        !opts.isInitial &&
        !opts.fromSelf &&
        item.actorName !== localAnon &&
        nowSec - item.createdAt < 45
      ) {
        const dispActor = formatPeerDisplayName(item.actorName);
        const summary = item.detailText || `去【${item.targetDept}】串门摘了果子`;
        maybeWhisper(`🐾 真人队友【${dispActor}】${summary}！`);
      }
    }

    raidEventsList = merged
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_RAID_EVENTS);
  }

  function hydrateServerFriendsArray(myFriendsArr, opts = {}) {
    if (!Array.isArray(myFriendsArr)) return;
    let changed = false;
    for (const f of myFriendsArr) {
      if (!f || typeof f !== 'object') continue;
      const fpid = cleanSingleLine(f.friendPeerId || f.peerId || '', 80, '');
      if (!fpid || fpid === myPeerId) continue;
      const livePeer = peersById.get(fpid);
      const preferLivePeerName = Boolean(
        livePeer && livePeer.anonName && (livePeer.bcPendingServerAck || opts.isStaleHttpSnap)
      );
      const anonName = preferLivePeerName
        ? livePeer.anonName
        : cleanSingleLine(f.anonName || '绿洲队友', 48, '绿洲队友');
      const prev = liveFriendsMap.get(fpid);
      const nextRec = {
        friendPeerId: fpid,
        peerId: fpid,
        anonName,
        displayName: formatPeerDisplayName(anonName),
        species: cleanSingleLine(f.species || prev?.species || 'otter', 24, 'otter').toLowerCase(),
        role: normalizeRoleLabel(f.role || prev?.role || 'ProdBuilder'),
        online: Boolean((opts.isStaleHttpSnap && livePeer) ? true : (f.online ?? peersById.has(fpid))),
        mapId: normalizeMapId(f.mapId || prev?.mapId || 'studio'),
        officeZone: normalizeZoneId(f.officeZone || prev?.officeZone || 'zone_1'),
        deskCode: cleanSingleLine(f.deskCode || prev?.deskCode || 'D-08', 16, 'D-08'),
        x: clampNum(f.x, 0.03, 0.97, prev?.x ?? 0.5),
        y: clampNum(f.y, 0.06, 0.95, prev?.y ?? 0.5),
        addedAt: Number(f.addedAt) || prev?.addedAt || (Date.now() * 0.001),
      };
      if (!prev || prev.anonName !== nextRec.anonName || prev.online !== nextRec.online) {
        changed = true;
      }
      liveFriendsMap.set(fpid, nextRec);
      rewardedLiveFriendPeers.add(fpid);
      mirrorLiveFriendToDioramaState(nextRec);
    }
    if (changed) {
      persistLocalSocialCache();
    }
  }

  function checkServerTreeVersion(res) {
    if (!res || typeof res !== 'object' || res.treeVersion === undefined || res.treeVersion === null) return;
    const tv = Number(res.treeVersion);
    if (!Number.isFinite(tv)) return;
    if (lastKnownTreeVersion === null) {
      lastKnownTreeVersion = tv;
      return;
    }
    if (tv > lastKnownTreeVersion) {
      lastKnownTreeVersion = tv;
      if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
        try {
          global.dispatchEvent(new global.CustomEvent('oasis:tree-updated', { detail: { treeVersion: tv } }));
        } catch (_) {}
      }
      const ds = getDS();
      try { ds?.emit?.('oasis:tree-updated', { treeVersion: tv }); } catch (_) {}
    }
  }

  function isLocalNicknameCustomLocked() {
    const st = getDSState();
    if (st && (st.customNicknameLocked || st.customNicknameSet)) return true;
    try {
      if (global.localStorage) {
        const saved = global.localStorage.getItem('OASIS_CUSTOM_NICK_V28');
        if (saved && saved.trim()) return true;
      }
    } catch (_) {}
    return false;
  }

  function forwardZoneAndYouMetadata(res, opts = {}) {
    if (!res || typeof res !== 'object') return;
    checkServerTreeVersion(res);
    const oz = global.OasisModules && global.OasisModules.OfficeZones;
    if (oz) {
      if (res.you && typeof res.you === 'object' && typeof oz.applyServerSeatAssignment === 'function') {
        try { oz.applyServerSeatAssignment(res.you); } catch (_) {}
      }
      if (res.zoneCounts && typeof res.zoneCounts === 'object' && typeof oz.updateZoneCounts === 'function') {
        try { oz.updateZoneCounts(res.zoneCounts); } catch (_) {}
      }
    }

    // Never overwrite a custom-locked nickname UNLESS server disambiguated a live collision by appending `#NNN` to the exact same base name!
    if (
      res.you &&
      typeof res.you.anonName === 'string' &&
      res.you.anonName.trim()
    ) {
      const serverAnon = cleanSingleLine(res.you.anonName, 32, '');
      const ds = getDS();
      const st = getDSState();
      if (serverAnon && st && st.anonId !== serverAnon && !isSyncingServerAnonName) {
        const curBase = String(st.anonId || '').replace(/\s*#\d{2,4}\s*$/, '').trim();
        let lockedBase = curBase;
        try {
          const lsSaved = global.localStorage && global.localStorage.getItem('OASIS_CUSTOM_NICK_V28');
          if (lsSaved && lsSaved.trim()) {
            lockedBase = lsSaved.replace(/\s*#\d{2,4}\s*$/, '').trim() || curBase;
          }
        } catch (_) {}
        const srvMatch = serverAnon.match(/^(.*?)\s*(#\d{2,4})\s*$/);
        const isSameBaseCollisionSuffix = Boolean(
          srvMatch && lockedBase && srvMatch[1].trim() === lockedBase
        );
        const reqStartedAtMs = Number(opts.requestStartedAtMs) || 0;
        if (
          opts.fromHttp &&
          reqStartedAtMs > 0 &&
          lastLocalNickEditAt > 0 &&
          reqStartedAtMs < lastLocalNickEditAt &&
          !isSameBaseCollisionSuffix
        ) {
          return;
        }
        if (isLocalNicknameCustomLocked()) {
          if (!isSameBaseCollisionSuffix) return;
        } else if (Date.now() - lastLocalNickEditAt <= 2500 && !isSameBaseCollisionSuffix) {
          return;
        }
        isSyncingServerAnonName = true;
        try {
          if (ds && typeof ds.batch === 'function') {
            ds.batch(s => { s.anonId = serverAnon; });
          } else {
            st.anonId = serverAnon;
          }
          try { ds?.saveNow?.(); } catch (_) {}
          if (typeof document !== 'undefined') {
            const el = document.getElementById('hud-anon');
            if (el) el.textContent = serverAnon;
          }
          try { global.DioramaUI?.syncHud?.(); } catch (_) {}
        } finally {
          isSyncingServerAnonName = false;
        }
      }
    }
  }

  function applyServerSnapshot(snap, opts = {}) {
    if (!snap || snap.ok !== true) return;
    const isInitial = !hasHydratedInitialSnapshot;
    const snapServerTime = Number(snap.serverTime || snap.serverTs || 0) || 0;
    const reqStartedAtMs = Number(opts.requestStartedAtMs) || 0;
    const isStaleByServerTime = Boolean(
      opts.fromHttp &&
      snapServerTime > 0 &&
      lastAppliedHttpServerTime > 0 &&
      snapServerTime < lastAppliedHttpServerTime - 0.002
    );
    const isStaleByReqOrder = Boolean(
      opts.fromHttp &&
      reqStartedAtMs > 0 &&
      lastAppliedHttpReqStartedAtMs > 0 &&
      reqStartedAtMs < lastAppliedHttpReqStartedAtMs &&
      (!snapServerTime || snapServerTime <= lastAppliedHttpServerTime + 0.002)
    );
    const isStaleHttpSnap = isStaleByServerTime || isStaleByReqOrder;
    if (opts.fromHttp && !isStaleHttpSnap) {
      if (snapServerTime > lastAppliedHttpServerTime) lastAppliedHttpServerTime = snapServerTime;
      if (reqStartedAtMs > lastAppliedHttpReqStartedAtMs) lastAppliedHttpReqStartedAtMs = reqStartedAtMs;
    }

    if (!isStaleHttpSnap) {
      forwardZoneAndYouMetadata(snap, opts);
    }

    if (!isStaleHttpSnap && Array.isArray(snap.peers)) {
      const incomingIds = new Set();
      for (let i = 0; i < snap.peers.length; i++) {
        const rp = snap.peers[i];
        const pid = rp && cleanSingleLine(rp.peerId || rp.peer_id, 80, '');
        if (pid && pid !== myPeerId) incomingIds.add(pid);
      }
      if (!opts.keepExistingPeers) {
        const nowSec = Date.now() * 0.001;
        for (const [pid, existing] of peersById.entries()) {
          const protectedByNewerBc = Boolean(
            opts.fromHttp && reqStartedAtMs > 0 && existing.lastBcAtMs > reqStartedAtMs
          );
          if (!protectedByNewerBc && !incomingIds.has(pid) && (opts.strictReplace || nowSec - existing.lastSeenLocalSec > 6.5)) {
            peersById.delete(pid);
          }
        }
      }
      for (const rawPeer of snap.peers) {
        upsertRemotePeer(rawPeer, {
          silentWhisper: isInitial || Boolean(opts.silentWhisper),
          fromHttp: Boolean(opts.fromHttp),
          requestStartedAtMs: reqStartedAtMs,
        });
      }
    }

    const activeDeptId = getMyDeptId();
    const padsPayload = (snap.sharedPadsByDept && Array.isArray(snap.sharedPadsByDept[activeDeptId]))
      ? snap.sharedPadsByDept[activeDeptId]
      : snap.sharedPads;
    if (Array.isArray(padsPayload) && (!snap.deptId || snap.deptId === activeDeptId)) {
      applySharedPadsToLocalState(padsPayload, { isInitial });
    }

    if (Array.isArray(snap.myFriends)) {
      hydrateServerFriendsArray(snap.myFriends, { isStaleHttpSnap });
    }

    // Run processInboxEvents BEFORE merging snap.friendChats so incoming live chat events still trigger pop-out toast!
    if (Array.isArray(snap.inboxEvents) && snap.inboxEvents.length > 0) {
      processInboxEvents(snap.inboxEvents, { isInitial });
    }

    if (snap.friendChats && typeof snap.friendChats === 'object' && !Array.isArray(snap.friendChats)) {
      for (const fpid of Object.keys(snap.friendChats)) {
        const arr = snap.friendChats[fpid];
        if (Array.isArray(arr)) {
          for (const m of arr) mergeFriendChatMessage(fpid, m);
        }
      }
    }

    if (Array.isArray(snap.sharedWorks)) {
      mergeSharedWorks(snap.sharedWorks, { isInitial });
    }
    if (Array.isArray(snap.raidEvents)) {
      mergeRaidEvents(snap.raidEvents, { isInitial });
    }
    if (!isStaleHttpSnap && Number.isFinite(Number(snap.onlineCount))) {
      serverOnlineCount = Math.max(1, Math.floor(Number(snap.onlineCount)));
    }

    hasHydratedInitialSnapshot = true;
    updateHudOnlineIndicator();

    const oz = global.OasisModules && global.OasisModules.OfficeZones;
    if (oz && typeof oz.syncUi === 'function' && !snap.zoneCounts) {
      try { oz.syncUi(); } catch (_) {}
    }

    const ds = getDS();
    if (ds && typeof ds.emit === 'function' && !opts.silentEmit) {
      try {
        ds.emit('coop:snapshot', {
          onlineCount: getOnlineCount(),
          peers: getAllLivePeers(),
          sharedPads: getSharedPads(),
          liveFriends: getLiveFriends(),
          sharedWorks: getSharedWorks(),
          raidEvents: getRecentRaidEvents(),
        });
      } catch (_) {}
    }
  }

  // --------------------------------------------------------------------------
  // 13. HTTP Fetch (`heartbeat`, `snapshot`, `garden_pad`, `friend_*`) & BC
  // --------------------------------------------------------------------------
  function normalizeApiBaseCandidate(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (!/^https?:\/\/[^/\s]+/i.test(s) && !s.startsWith('/')) return '';
    return s.replace(/\/+$/, '');
  }

  function resolveConfiguredApiBase() {
    const directGlobal = normalizeApiBaseCandidate(global.__OASIS_API_BASE__);
    if (directGlobal) return directGlobal;
    const envObj = global.OASIS_LOCAL_ENV || global.__DIORAMA_LOCAL_ENV__;
    if (envObj && typeof envObj === 'object') {
      const envBase = normalizeApiBaseCandidate(envObj.apiBase);
      if (envBase) return envBase;
    }
    try {
      if (global.location && global.location.search && typeof global.URLSearchParams === 'function') {
        const qp = new global.URLSearchParams(global.location.search).get('api');
        const qBase = normalizeApiBaseCandidate(qp);
        if (qBase) return qBase;
      }
    } catch (_) {}
    try {
      if (global.localStorage) {
        const lsBase = normalizeApiBaseCandidate(
          global.localStorage.getItem('OASIS_API_BASE') || global.localStorage.getItem('oasis_api_base')
        );
        if (lsBase) return lsBase;
      }
    } catch (_) {}
    return '';
  }

  function isStaticHostingDomain() {
    const h = String((global.location && global.location.hostname) || '').trim();
    return /\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(h);
  }

  function canUseBackendApi() {
    if (!global.location) return false;
    if (global.location.protocol === 'file:') return false;
    if (isStaticHostingDomain() && !resolveConfiguredApiBase()) return false;
    return true;
  }

  function buildApiUrl(path) {
    const rawPath = String(path || '');
    if (/^https?:\/\//i.test(rawPath)) return rawPath;
    const base = resolveConfiguredApiBase();
    if (!base) return rawPath;
    return `${base}${rawPath.startsWith('/') ? rawPath : '/' + rawPath}`;
  }

  function canAttemptHttp(forceImmediate) {
    if (!global.fetch || !global.location) return false;
    if (!canUseBackendApi()) return false;
    if (forceImmediate) return true;
    if (consecutiveStaticMisses >= 2) {
      return Date.now() - lastStaticProbeAt >= 20000;
    }
    return true;
  }

  async function requestJsonSafe(url, fetchOpts, opts = {}) {
    if (!canAttemptHttp(Boolean(opts.force))) return null;
    lastStaticProbeAt = Date.now();
    const targetUrl = buildApiUrl(url);
    const Ctrl = global.AbortController;
    const controller = Ctrl ? new Ctrl() : null;
    const timer = controller
      ? unrefTimer(setTimeout(() => {
          try { controller.abort(); } catch (_) {}
        }, FETCH_TIMEOUT_MS))
      : null;

    try {
      const res = await global.fetch(targetUrl, {
        ...fetchOpts,
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) {
        if (res.status === 404 || res.status === 405 || res.status === 501) {
          if (opts.ignoreNotFoundMiss) {
            return { _httpNotFound: true, status: res.status };
          }
          consecutiveStaticMisses = Math.min(10, consecutiveStaticMisses + 1);
        }
        backendConnected = false;
        return null;
      }
      consecutiveStaticMisses = 0;
      backendConnected = true;
      return await res.json();
    } catch (_) {
      if (timer) clearTimeout(timer);
      backendConnected = false;
      return null;
    }
  }

  function postJsonSafe(url, payload, opts = {}) {
    return requestJsonSafe(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      },
      opts
    );
  }

  function getJsonSafe(url, opts = {}) {
    return requestJsonSafe(url, { method: 'GET' }, opts);
  }

  async function fetchSnapshot(opts = {}) {
    const { mapId } = getLocalPlayerCoords();
    const officeZone = getActiveOfficeZone(opts && opts.officeZone);
    const deptId = cleanSingleLine((opts && opts.deptId) || getMyDeptId(), 32, 'dept_agent');
    const qs = [
      `peerId=${encodeURIComponent(myPeerId)}`,
      `mapId=${encodeURIComponent(mapId)}`,
      `officeZone=${encodeURIComponent(officeZone)}`,
      `deptId=${encodeURIComponent(deptId)}`,
    ].join('&');
    const requestStartedAtMs = Date.now();
    const snap = await getJsonSafe(`/api/oasis/snapshot?${qs}`, opts);
    if (snap && snap.ok) {
      applyServerSnapshot(snap, { ...opts, fromHttp: true, requestStartedAtMs });
    }
    return snap;
  }

  // --------------------------------------------------------------------------
  // 13B. Real-Time SSE EventSource Client (`/api/oasis/events`) + HTTP Fallback
  // --------------------------------------------------------------------------
  function disconnectSseStream() {
    if (sseReconnectTimer) {
      clearTimeout(sseReconnectTimer);
      sseReconnectTimer = null;
    }
    if (sseSource) {
      try { sseSource.close(); } catch (_) {}
      sseSource = null;
    }
    sseConnected = false;
  }

  function emitWindowAndStateEvent(eventName, detail, stateEventName) {
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try {
        global.dispatchEvent(new global.CustomEvent(eventName, { detail: detail || {} }));
      } catch (_) {}
    }
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit(eventName, detail || {}); } catch (_) {}
      if (stateEventName && stateEventName !== eventName) {
        try { ds.emit(stateEventName, detail || {}); } catch (_) {}
      }
    }
  }

  function handleSseEvent(eventType, rawData, rawLastEventId) {
    let envelope = null;
    try {
      envelope = rawData ? JSON.parse(rawData) : null;
    } catch (_) {
      return;
    }
    if (!envelope || typeof envelope !== 'object') return;
    const seqNum = Math.floor(Number(envelope.seq || rawLastEventId) || 0);
    if (seqNum > lastSseEventId) lastSseEventId = seqNum;
    const payload = (envelope.payload && typeof envelope.payload === 'object') ? envelope.payload : envelope;

    if (eventType === 'peer_walk') {
      const peerData = payload.peer || payload;
      if (peerData && peerData.peerId !== myPeerId) {
        upsertRemotePeer(peerData, { silentWhisper: true, fromSse: true, sseSeq: seqNum });
        updateHudOnlineIndicator();
      }
      return;
    }

    if (eventType === 'peer_presence') {
      if (payload.socialEvent && typeof payload.socialEvent === 'object') {
        hasHydratedInitialSnapshot = true;
        processInboxEvents([payload.socialEvent], { isInitial: false });
      }
      const peerData = payload.peer || (payload.peerId ? payload : null);
      if (peerData && peerData.peerId !== myPeerId) {
        upsertRemotePeer(peerData, { silentWhisper: false, fromSse: true, sseSeq: seqNum });
      }
      if (Number.isFinite(Number(payload.onlineCount))) {
        serverOnlineCount = Math.max(1, Math.floor(Number(payload.onlineCount)));
      }
      updateHudOnlineIndicator();
      return;
    }

    if (eventType === 'chat_message') {
      hasHydratedInitialSnapshot = true;
      const msg = payload.message && typeof payload.message === 'object' ? payload.message : null;
      const evObj = payload.event && typeof payload.event === 'object'
        ? payload.event
        : (msg ? {
            id: msg.id,
            type: 'chat',
            fromPeerId: msg.fromPeerId || payload.fromPeerId,
            fromName: msg.fromName || payload.fromName,
            toPeerId: msg.toPeerId || payload.toPeerId,
            toName: msg.toName || payload.toName,
            text: msg.text,
            createdAt: msg.createdAt,
          } : null);
      if (evObj) {
        processInboxEvents([evObj], { isInitial: false });
      }
      return;
    }

    if (eventType === 'tree_post' || eventType === 'tree_comment' || eventType === 'tree_reply') {
      if (Number.isFinite(Number(payload.treeVersion))) {
        lastKnownTreeVersion = Math.max(Number(lastKnownTreeVersion) || 0, Number(payload.treeVersion));
      }
      emitWindowAndStateEvent('oasis:tree-updated', { eventType, ...payload }, 'coop:treeUpdated');
      return;
    }

    if (eventType === 'bp_echo') {
      emitWindowAndStateEvent('oasis:bp-echo', payload, 'coop:bpEcho');
      return;
    }

    if (eventType === 'announcement' || eventType === 'global_announcement') {
      const annObj = (payload.announcement && typeof payload.announcement === 'object')
        ? payload.announcement
        : payload;
      enqueueAnnouncements([annObj]);
      emitWindowAndStateEvent('oasis:announcement', annObj, 'coop:announcement');
      return;
    }

    if (eventType === 'admin_update') {
      const ds = getDS();
      if (ds && typeof ds.refreshEconomyConfig === 'function') {
        try { ds.refreshEconomyConfig(); } catch (_) {}
      }
      emitWindowAndStateEvent('oasis:admin-update', payload, 'coop:adminUpdate');
      return;
    }

    if (eventType === 'tree_state_sync') {
      if (Number.isFinite(Number(payload.treeVersion))) {
        lastKnownTreeVersion = Math.max(Number(lastKnownTreeVersion) || 0, Number(payload.treeVersion));
      }
      const nextMode = cleanSingleLine(payload.treeMode || payload.treeState || '', 24, '');
      const ds = getDS();
      if (nextMode && ds && typeof ds.setTreeMode === 'function') {
        try { ds.setTreeMode(nextMode, { fromServer: true }); } catch (_) {}
      }
      emitWindowAndStateEvent('oasis:tree-updated', { eventType, ...payload }, 'coop:treeUpdated');
      return;
    }

    if (eventType === 'tree_coin_toss') {
      try {
        if (global.DioramaScene && typeof global.DioramaScene.triggerWorldTreeCoinToss === 'function') {
          global.DioramaScene.triggerWorldTreeCoinToss(payload);
        }
      } catch (_) {}
      if (payload.peerId && payload.peerId !== myPeerId) {
        const who = formatPeerDisplayName(payload.nickname || '绿洲同事');
        showSocialToast(`🪙 队友【${who}】向世界树许愿池投下一枚幸运币！`);
      }
      emitWindowAndStateEvent('oasis:tree-coin-toss', payload, 'coop:treeCoinToss');
      return;
    }

    if (eventType === 'pizza_update') {
      try {
        const pk = global.OasisModules && global.OasisModules.PizzaKitchen;
        if (pk && typeof pk.applyServerState === 'function') {
          pk.applyServerState(payload);
        }
      } catch (_) {}
      emitWindowAndStateEvent('oasis:pizza-update', payload, 'coop:pizzaUpdated');
      return;
    }

    if (eventType === 'pet_fusion_update') {
      try {
        const cfs = global.OasisModules && global.OasisModules.CreativeForgeSocial;
        if (cfs && typeof cfs.applyPetFusionServerState === 'function') {
          cfs.applyPetFusionServerState(payload);
        }
      } catch (_) {}
      emitWindowAndStateEvent('oasis:pet-fusion-update', payload, 'coop:petFusionUpdated');
      return;
    }

    if (eventType === 'friend_request') {
      const toPeer = cleanSingleLine(payload.toPeer || payload.toPeerId || payload.request?.toPeer || '', 80, '');
      if (toPeer === myPeerId) {
        ingestIncomingFriendRequest(payload, { silentToast: false });
      }
      emitWindowAndStateEvent('oasis:friend-request', payload, 'coop:friendRequest');
      return;
    }

    if (eventType === 'friend_accepted') {
      const fromPeer = cleanSingleLine(payload.fromPeer || payload.fromPeerId || payload.request?.fromPeer || '', 80, '');
      const toPeer = cleanSingleLine(payload.toPeer || payload.toPeerId || payload.request?.toPeer || '', 80, '');
      if (fromPeer === myPeerId || toPeer === myPeerId) {
        const otherPeer = fromPeer === myPeerId ? toPeer : fromPeer;
        const otherName = fromPeer === myPeerId ? (payload.toName || payload.request?.toName || '绿洲同事') : (payload.fromName || payload.request?.fromName || '绿洲同事');
        const otherRole = fromPeer === myPeerId ? (payload.toRole || 'ProdBuilder') : (payload.fromRole || 'ProdBuilder');
        if (otherPeer && otherPeer !== myPeerId) {
          finalizeAcceptedFriendship({ peerId: otherPeer, anonName: otherName, role: otherRole }, { silentToast: false });
        }
      }
      emitWindowAndStateEvent('oasis:friend-accepted', payload, 'coop:friendAccepted');
      return;
    }

    if (eventType === 'friend_declined') {
      const fromPeer = cleanSingleLine(payload.fromPeer || payload.fromPeerId || '', 80, '');
      const toPeer = cleanSingleLine(payload.toPeer || payload.toPeerId || '', 80, '');
      if (fromPeer === myPeerId && toPeer) {
        pendingOutgoingPeerIds.delete(toPeer);
        if (activeInteractPeerId === toPeer) refreshOpenInteractModal(false);
        try { global.DioramaUI?.syncHud?.(); } catch (_) {}
      }
      return;
    }

    if (eventType === 'jukebox_update') {
      try {
        const jb = global.OasisModules && global.OasisModules.OfficeJukebox;
        if (jb && typeof jb.applyServerState === 'function') {
          jb.applyServerState(payload);
        }
      } catch (_) {}
      emitWindowAndStateEvent('oasis:jukebox-update', payload, 'coop:jukeboxUpdated');
      return;
    }

    if (eventType === 'courtyard_ult') {
      try {
        if (global.OasisCourtyardCameos && typeof global.OasisCourtyardCameos.applyRemoteUltEvent === 'function') {
          global.OasisCourtyardCameos.applyRemoteUltEvent(payload);
        }
      } catch (_) {}
      return;
    }

    if (eventType === 'garden_pad') {
      const activeDeptId = getMyDeptId();
      if (payload.deptId && payload.deptId !== activeDeptId) return;
      if (Array.isArray(payload.sharedPads)) {
        applySharedPadsToLocalState(payload.sharedPads, {
          fromPublishResponse: false,
          explicitDemolish: payload.action === 'demolish',
        });
        const ds = getDS();
        try { ds?.emit?.('coop:gardenPadUpdated', payload); } catch (_) {}
      }
      return;
    }

    if (eventType === 'raid_event') {
      hasHydratedInitialSnapshot = true;
      if (Array.isArray(payload.raidEvents)) {
        mergeRaidEvents(payload.raidEvents, { fromSelf: false });
      } else if (payload.event) {
        mergeRaidEvents([payload.event], { fromSelf: false });
      }
      const ds = getDS();
      try { ds?.emit?.('coop:raidRecorded', { event: payload.event || payload, raidEvents: getRecentRaidEvents() }); } catch (_) {}
      return;
    }

    if (eventType === 'sync_reset') {
      lastSseEventId = 0;
      fetchSnapshot({ force: true });
    }
  }

  function scheduleSseReconnect() {
    if (!loopsStarted || sseReconnectTimer) return;
    const delay = sseReconnectDelayMs;
    sseReconnectDelayMs = Math.min(15000, sseReconnectDelayMs * 2);
    sseReconnectTimer = unrefTimer(setTimeout(() => {
      sseReconnectTimer = null;
      if (loopsStarted) connectSseStream({ forceReconnect: true });
    }, delay));
  }

  function connectSseStream(opts = {}) {
    if (!loopsStarted || typeof global.EventSource !== 'function' || !global.location) return false;
    if (!canUseBackendApi()) {
      disconnectSseStream();
      return false;
    }
    if (!opts.force && Date.now() < sseFallbackOnlyUntilMs) return false;

    const { mapId } = getLocalPlayerCoords();
    const officeZone = getActiveOfficeZone();
    const deptId = getMyDeptId();

    if (
      sseSource &&
      !opts.forceReconnect &&
      sseSubscribedZone === mapId &&
      sseSubscribedOfficeZone === officeZone &&
      sseSubscribedDeptId === deptId
    ) {
      return true;
    }

    disconnectSseStream();
    sseSubscribedZone = mapId;
    sseSubscribedOfficeZone = officeZone;
    sseSubscribedDeptId = deptId;

    const qs = [
      `peerId=${encodeURIComponent(myPeerId)}`,
      `zone=${encodeURIComponent(mapId)}`,
      `officeZone=${encodeURIComponent(officeZone)}`,
      `deptId=${encodeURIComponent(deptId)}`,
      `lastEventId=${encodeURIComponent(String(lastSseEventId || 0))}`,
    ].join('&');

    try {
      const es = new global.EventSource(buildApiUrl(`/api/oasis/events?${qs}`));
      sseSource = es;

      es.onopen = () => {
        sseConnected = true;
        backendConnected = true;
        sseConsecutiveErrors = 0;
        sseReconnectDelayMs = 1000;
        sseFallbackOnlyUntilMs = 0;
      };

      const sseEvents = [
        'peer_walk',
        'peer_presence',
        'chat_message',
        'tree_post',
        'tree_comment',
        'tree_reply',
        'tree_state_sync',
        'tree_coin_toss',
        'pizza_update',
        'pet_fusion_update',
        'friend_request',
        'friend_accepted',
        'friend_declined',
        'garden_pad',
        'raid_event',
        'bp_echo',
        'announcement',
        'admin_update',
        'jukebox_update',
        'courtyard_ult',
        'sync_reset',
      ];
      for (let i = 0; i < sseEvents.length; i++) {
        const evName = sseEvents[i];
        es.addEventListener(evName, ev => {
          sseConnected = true;
          backendConnected = true;
          sseConsecutiveErrors = 0;
          handleSseEvent(evName, ev.data, ev.lastEventId);
        });
      }

      es.onerror = () => {
        sseConnected = false;
        sseConsecutiveErrors += 1;
        if (sseConsecutiveErrors >= 3) {
          sseFallbackOnlyUntilMs = Date.now() + 20000;
        }
        try { es.close(); } catch (_) {}
        if (sseSource === es) sseSource = null;
        scheduleSseReconnect();
      };
      return true;
    } catch (_) {
      sseConnected = false;
      sseSource = null;
      return false;
    }
  }

  function initBroadcastChannel() {
    if (bcChannel || typeof global.BroadcastChannel !== 'function') return;
    try {
      bcChannel = new global.BroadcastChannel(CHANNEL_NAME);
      bcChannel.onmessage = evt => {
        const msg = evt && evt.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.senderId === myPeerId) return;

        if ((msg.type === 'presence' || msg.type === 'walk_tick') && msg.peer) {
          const pid = cleanSingleLine(msg.peer.peerId || msg.peer.peer_id || msg.senderId, 80, '');
          if (pid) recentBcLeaves.delete(pid);
          upsertRemotePeer(msg.peer, {
            silentWhisper: msg.type === 'walk_tick',
            fromBc: true,
            bcType: msg.type,
            bcReason: msg.reason || '',
            bcSeq: Number(msg.bcSeq) || 0,
            bcSentAtMs: Number(msg.bcSentAtMs) || 0,
          });
          updateHudOnlineIndicator();
          global.OasisModules?.OfficeZones?.syncUi?.();
          if (msg.requestReply) {
            broadcastMessage({
              type: 'presence',
              senderId: myPeerId,
              peer: buildLocalPresencePayload(),
              requestReply: false,
            });
          }
        } else if (msg.type === 'leave' && msg.senderId) {
          recentBcLeaves.set(msg.senderId, Date.now());
          peersById.delete(msg.senderId);
          updateHudOnlineIndicator();
          global.OasisModules?.OfficeZones?.syncUi?.();
        } else if (msg.type === 'shared_pads_sync' && Array.isArray(msg.sharedPads)) {
          applySharedPadsToLocalState(msg.sharedPads, {
            fromPublishResponse: true,
            explicitDemolish: Boolean(msg.explicitDemolish),
          });
        } else if (msg.type === 'social_event' && msg.event) {
          hasHydratedInitialSnapshot = true;
          processInboxEvents([msg.event], { isInitial: false });
        } else if (msg.type === 'share_work' && msg.work) {
          hasHydratedInitialSnapshot = true;
          mergeSharedWorks([msg.work], { fromSelf: false });
          const ds = getDS();
          if (ds && typeof ds.emit === 'function') {
            try { ds.emit('coop:workShared', { work: msg.work, sharedWorks: getSharedWorks() }); } catch (_) {}
          }
        } else if (msg.type === 'work_download' && msg.workId) {
          const target = sharedWorksList.find(w => w.workId === msg.workId);
          if (target) target.downloads = (target.downloads || 0) + 1;
        } else if (msg.type === 'raid_event' && msg.event) {
          hasHydratedInitialSnapshot = true;
          mergeRaidEvents([msg.event], { fromSelf: false });
          const ds = getDS();
          if (ds && typeof ds.emit === 'function') {
            try { ds.emit('coop:raidRecorded', { event: msg.event, raidEvents: getRecentRaidEvents() }); } catch (_) {}
          }
        }
      };
    } catch (_) {
      bcChannel = null;
    }
  }

  function broadcastMessage(msg) {
    if (!bcChannel) initBroadcastChannel();
    if (!bcChannel) return;
    try {
      const payload = (msg && typeof msg === 'object')
        ? { ...msg, bcSeq: ++localBcOutSeq, bcSentAtMs: Date.now() }
        : msg;
      bcChannel.postMessage(payload);
    } catch (_) {}
  }

  async function sendHeartbeat(reason = 'interval', opts = {}) {
    if (immediateSyncTimer) {
      clearTimeout(immediateSyncTimer);
      immediateSyncTimer = null;
    }
    pruneStalePeers();
    const presence = buildLocalPresencePayload();
    lastSentWalkX = presence.x;
    lastSentWalkY = presence.y;
    if (presence.petState) {
      lastSentPetX = presence.petState.x;
      lastSentPetY = presence.petState.y;
    }

    broadcastMessage({
      type: 'presence',
      senderId: myPeerId,
      reason,
      peer: presence,
      requestReply: reason === 'boot',
    });

    const requestStartedAtMs = Date.now();
    const res = await postJsonSafe('/api/oasis/heartbeat', presence, opts);
    if (res && res.ok) {
      applyServerSnapshot(res, { ...opts, fromHttp: true, requestStartedAtMs });
      if (!Array.isArray(res.peers)) {
        await fetchSnapshot(opts);
      }
    } else {
      hasHydratedInitialSnapshot = true;
      updateHudOnlineIndicator();
    }
    return res;
  }

  function computeNextWalkTickIntervalMs() {
    pruneStalePeers();
    const { x, y, mapId } = getLocalPlayerCoords();
    const activeZone = mapId === 'studio' ? getActiveOfficeZone() : null;
    const perfNow = getPerfNowMs();
    const localMoved = (
      lastSentWalkX < 0 ||
      Math.abs(x - lastSentWalkX) > 0.0015 ||
      Math.abs(y - lastSentWalkY) > 0.0015 ||
      Math.hypot(lastLocalVx, lastLocalVy) > 0.01
    );
    let sameMapPeerCount = 0;
    let peerMovedRecently = false;
    for (const peer of peersById.values()) {
      if (peer.peerId === myPeerId) continue;
      if (peer.mapId !== mapId) continue;
      if (mapId === 'studio' && (peer.officeZone || 'zone_1') !== activeZone) continue;
      sameMapPeerCount += 1;
      if (peer.walking || (perfNow - (peer.lastMovedMs || 0)) < 3200) {
        peerMovedRecently = true;
      }
    }
    if (localMoved || peerMovedRecently) {
      lastWalkTickIntervalMs = WALK_TICK_MOVING_MS;
      return WALK_TICK_MOVING_MS;
    }
    if (sameMapPeerCount >= 1) {
      lastWalkTickIntervalMs = WALK_TICK_SAME_MAP_IDLE_MS;
      return WALK_TICK_SAME_MAP_IDLE_MS;
    }
    lastWalkTickIntervalMs = WALK_TICK_ALONE_MS;
    return WALK_TICK_ALONE_MS;
  }

  function applyWalkTickResponse(res, opts = {}) {
    if (!res || res.ok !== true) return;
    const isInitial = !hasHydratedInitialSnapshot;
    const snapServerTime = Number(res.serverTime || res.serverTs || 0) || 0;
    const reqStartedAtMs = Number(opts.requestStartedAtMs) || 0;
    const isStaleByServerTime = Boolean(
      opts.fromHttp &&
      snapServerTime > 0 &&
      lastAppliedHttpServerTime > 0 &&
      snapServerTime < lastAppliedHttpServerTime - 0.002
    );
    const isStaleByReqOrder = Boolean(
      opts.fromHttp &&
      reqStartedAtMs > 0 &&
      lastAppliedHttpReqStartedAtMs > 0 &&
      reqStartedAtMs < lastAppliedHttpReqStartedAtMs &&
      (!snapServerTime || snapServerTime <= lastAppliedHttpServerTime + 0.002)
    );
    const isStaleHttpSnap = isStaleByServerTime || isStaleByReqOrder;
    if (opts.fromHttp && !isStaleHttpSnap) {
      if (snapServerTime > lastAppliedHttpServerTime) lastAppliedHttpServerTime = snapServerTime;
      if (reqStartedAtMs > lastAppliedHttpReqStartedAtMs) lastAppliedHttpReqStartedAtMs = reqStartedAtMs;
    }

    if (!isStaleHttpSnap) {
      forwardZoneAndYouMetadata(res, opts);
      if (Array.isArray(res.peers)) {
        for (const rawPeer of res.peers) {
          upsertRemotePeer(rawPeer, {
            silentWhisper: isInitial,
            fromHttp: Boolean(opts.fromHttp),
            requestStartedAtMs: reqStartedAtMs,
          });
        }
      }
    }
    if (Array.isArray(res.inboxEvents) && res.inboxEvents.length > 0) {
      processInboxEvents(res.inboxEvents, { isInitial });
    }
    if (!isStaleHttpSnap && Number.isFinite(Number(res.onlineCount))) {
      serverOnlineCount = Math.max(1, Math.floor(Number(res.onlineCount)));
    }
    hasHydratedInitialSnapshot = true;
    updateHudOnlineIndicator();
  }

  async function sendWalkTick(reason = 'walk_tick', opts = {}) {
    if (walkTickInFlight && !opts.force) return null;
    walkTickInFlight = true;
    try {
      const payload = buildLocalPresencePayload();
      lastSentWalkX = payload.x;
      lastSentWalkY = payload.y;
      if (payload.petState) {
        lastSentPetX = payload.petState.x;
        lastSentPetY = payload.petState.y;
      }
      broadcastMessage({
        type: 'walk_tick',
        senderId: myPeerId,
        reason,
        peer: payload,
        requestReply: false,
      });

      const nowMs = Date.now();
      const requestStartedAtMs = nowMs;
      if (nowMs >= walkTickUnsupportedUntilMs) {
        const res = await postJsonSafe('/api/oasis/walk_tick', payload, {
          ...opts,
          ignoreNotFoundMiss: true,
        });
        if (res && res._httpNotFound) {
          walkTickUnsupportedUntilMs = nowMs + 15000;
          const fbRes = await postJsonSafe('/api/oasis/heartbeat', payload, opts);
          if (fbRes && fbRes.ok) applyServerSnapshot(fbRes, { ...opts, fromHttp: true, requestStartedAtMs });
          return fbRes;
        }
        if (res && res.ok) {
          applyWalkTickResponse(res, { ...opts, fromHttp: true, requestStartedAtMs });
        }
        return res;
      }

      const fbRes = await postJsonSafe('/api/oasis/heartbeat', payload, opts);
      if (fbRes && fbRes.ok) applyServerSnapshot(fbRes, { ...opts, fromHttp: true, requestStartedAtMs });
      return fbRes;
    } finally {
      walkTickInFlight = false;
    }
  }

  function scheduleNextWalkTick() {
    if (walkTickTimer) clearTimeout(walkTickTimer);
    const delayMs = computeNextWalkTickIntervalMs();
    walkTickTimer = unrefTimer(setTimeout(() => {
      const { x, y } = getLocalPlayerCoords();
      const petState = buildMyPetStatePayload();
      const playerMoved = Math.abs(x - lastSentWalkX) > 0.0015 || Math.abs(y - lastSentWalkY) > 0.0015;
      const petMoved = Boolean(petState && Math.hypot(petState.x - lastSentPetX, petState.y - lastSentPetY) >= 0.012);
      const shouldSend = playerMoved || petMoved || delayMs <= WALK_TICK_SAME_MAP_IDLE_MS || Date.now() - lastStaticProbeAt >= 2000;
      const p = shouldSend ? sendWalkTick('walk_tick_loop') : Promise.resolve(null);
      p.finally(() => {
        if (loopsStarted) scheduleNextWalkTick();
      });
    }, delayMs));
  }

  function scheduleNextJitteredHeartbeat() {
    if (heartbeatTimer) clearTimeout(heartbeatTimer);
    heartbeatTimer = unrefTimer(setTimeout(() => {
      tryBindDioramaEvents();
      sendHeartbeat('interval').finally(() => {
        if (loopsStarted) scheduleNextJitteredHeartbeat();
      });
    }, nextJitteredHeartbeatMs()));
  }

  function scheduleImmediateHeartbeat(reason) {
    if (isSyncingServerAnonName) return;
    const presence = buildLocalPresencePayload();
    broadcastMessage({
      type: 'presence',
      senderId: myPeerId,
      reason,
      peer: presence,
      requestReply: false,
    });
    if (reason === 'identity:changed' || reason === 'profile:nicknameChanged' || reason === 'dept:changed') {
      sendWalkTick(reason, { force: true });
    }
    if (immediateSyncTimer) clearTimeout(immediateSyncTimer);
    immediateSyncTimer = unrefTimer(setTimeout(() => {
      immediateSyncTimer = null;
      sendHeartbeat(reason, { force: true });
    }, 60));
  }

  // --------------------------------------------------------------------------
  // 14. Publishing Shared Works & Cross-Dept Raid Events
  // --------------------------------------------------------------------------
  async function publishSharedWork(rawInput = {}) {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const st = getDSState();
    const anonName = cleanSingleLine(rawInput.authorName || st?.anonId, 48, '绿洲同事');
    const role = normalizeRoleLabel(rawInput.role || st?.pizzaRole || st?.myRole || 'ProdBuilder');
    const deptId = cleanSingleLine(st?.activeWorkshopDeptId || 'home', 32, 'home');
    const deptName = cleanSingleLine(
      rawInput.deptName || DEPT_NAME_BY_ID[deptId] || '本部门绿洲基地',
      48,
      '本部门绿洲基地'
    );

    const title = cleanSingleLine(rawInput.title || rawInput.name, 80, '');
    if (!title) return null;

    const dedupKey = `work:${title.toLowerCase()}`;
    if (isRecentlyPublishedKey(dedupKey, 4500)) return null;

    const workId = cleanSingleLine(
      rawInput.workId || `wk_${myPeerId.slice(-6)}_${hashString(title).toString(36)}`,
      80,
      ''
    );
    const summary = cleanSingleLine(
      rawInput.summary || rawInput.yieldLabel || rawInput.verdict || '同事实战沉淀的可复用 AI 作品与提示词资产',
      280,
      ''
    );
    const fileName = cleanSingleLine(rawInput.fileName || `${title}.md`, 80, 'skill_pack.md');
    const contentPreview = cleanText(
      rawInput.contentPreview || rawInput.downloadContent || rawInput.prompt || rawInput.body || summary,
      3600,
      ''
    );

    const workObj = {
      workId,
      authorName: anonName,
      deptName,
      role,
      title,
      summary,
      fileName,
      contentPreview,
      downloads: Math.max(0, Math.floor(Number(rawInput.downloads) || 0)),
      createdAt: Date.now() * 0.001,
    };

    seenWorkIds.add(workId);
    mergeSharedWorks([workObj], { fromSelf: true });
    broadcastMessage({ type: 'share_work', senderId: myPeerId, work: workObj });

    const res = await postJsonSafe('/api/oasis/share_work', workObj);
    if (res && res.ok && Array.isArray(res.sharedWorks)) {
      mergeSharedWorks(res.sharedWorks, { fromSelf: true });
    }

    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('coop:workShared', { work: workObj, sharedWorks: getSharedWorks(), self: true }); } catch (_) {}
    }
    return workObj;
  }

  async function recordWorkDownload(workId) {
    const cleanId = cleanSingleLine(workId, 80, '');
    if (!cleanId) return null;
    const localHit = sharedWorksList.find(w => w.workId === cleanId);
    if (localHit) localHit.downloads = (localHit.downloads || 0) + 1;
    broadcastMessage({ type: 'work_download', senderId: myPeerId, workId: cleanId });
    const res = await postJsonSafe('/api/oasis/share_work', {
      workId: cleanId,
      incrementDownload: true,
    });
    if (res && res.ok && Array.isArray(res.sharedWorks)) {
      mergeSharedWorks(res.sharedWorks, { fromSelf: true });
    }
    return localHit || (res && res.work) || null;
  }

  async function publishRaidEvent(rawInput = {}) {
    if (!rawInput || typeof rawInput !== 'object') return null;
    const st = getDSState();
    const customPet = st?.customAiPet || null;
    const actorName = cleanSingleLine(rawInput.actorName || st?.anonId, 48, '绿洲同事');
    const petName = cleanSingleLine(rawInput.petName ?? customPet?.name, 32, '');
    const petEmoji = cleanSingleLine(rawInput.petEmoji ?? customPet?.emoji, 12, '🐾');
    const targetDept = cleanSingleLine(
      rawInput.targetDept || DEPT_NAME_BY_ID[rawInput.deptId] || rawInput.deptId || '隔壁果园',
      48,
      '隔壁果园'
    );
    const actionKind = cleanSingleLine(rawInput.actionKind || 'steal', 24, 'steal');
    const detailText = cleanSingleLine(rawInput.detailText, 240, `串门【${targetDept}】摘果互动`);

    const dedupKey = `raid:${targetDept}:${actionKind}:${detailText}`;
    if (isRecentlyPublishedKey(dedupKey, 3500)) return null;

    const evtObj = {
      actorName,
      petName,
      petEmoji,
      targetDept,
      actionKind,
      detailText,
      createdAt: Date.now() * 0.001,
    };

    mergeRaidEvents([evtObj], { fromSelf: true });
    broadcastMessage({ type: 'raid_event', senderId: myPeerId, event: evtObj });

    const res = await postJsonSafe('/api/oasis/raid_event', evtObj);
    if (res && res.ok && Array.isArray(res.raidEvents)) {
      mergeRaidEvents(res.raidEvents, { fromSelf: true });
    }

    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('coop:raidRecorded', { event: evtObj, raidEvents: getRecentRaidEvents(), self: true }); } catch (_) {}
    }
    return evtObj;
  }

  // --------------------------------------------------------------------------
  // 15. Unified `worldToScreen` Projection, Hit-Testing & Event Bindings
  // --------------------------------------------------------------------------
  function projectWorldToScreen(wx, wy, cw = 1376, ch = 768) {
    if (global.DioramaScene && typeof global.DioramaScene.worldToScreen === 'function') {
      const pt = global.DioramaScene.worldToScreen(wx, wy);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        return {
          x: pt.x,
          y: pt.y,
          scale: Number.isFinite(pt.scale) && pt.scale > 0 ? pt.scale : 1,
          mode: 'diorama_scene',
        };
      }
    }
    const eng = getEngine();
    if (eng && typeof eng.worldToScreen === 'function') {
      const pt = eng.worldToScreen(wx, wy);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
        return {
          x: pt.x,
          y: pt.y,
          scale: Number.isFinite(pt.scale) && pt.scale > 0 ? pt.scale : 1,
          mode: 'engine_fn',
        };
      }
    }
    const cam = eng && typeof eng.getCamera === 'function' ? eng.getCamera() : null;
    if (cam && Number.isFinite(cam.cx) && Number.isFinite(cam.cy) && Number.isFinite(cam.effectiveZoom) && cam.effectiveZoom > 0) {
      const perf = typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
      const vW = (perf && perf.logicalWidth) || cw || 1376;
      const vH = (perf && perf.logicalHeight) || ch || 768;
      const mW = eng.MAP_W || 1376;
      const mH = eng.MAP_H || 768;
      const zoom = cam.effectiveZoom;
      return {
        x: (wx - cam.cx) * mW * zoom + vW * 0.5,
        y: (wy - cam.cy) * mH * zoom + vH * 0.5,
        scale: zoom,
        mode: 'engine_cam',
      };
    }
    return { x: wx * cw, y: wy * ch, scale: 1, mode: 'raw' };
  }

  function resolveScreenSpaceCanvasFactors(ctx, sampleMode, cw, ch) {
    if (!ctx || sampleMode === 'raw' || typeof ctx.setTransform !== 'function') {
      return null;
    }
    const cvs = ctx.canvas;
    const eng = getEngine();
    const perf = eng && typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;

    if (sampleMode === 'diorama_scene' && global.DioramaScene && typeof global.DioramaScene.worldToScreen === 'function' && cvs) {
      const cam = eng && typeof eng.getCamera === 'function' ? eng.getCamera() : null;
      const centerPt = global.DioramaScene.worldToScreen(cam ? cam.cx : 0.5, cam ? cam.cy : 0.5);
      const rect = typeof cvs.getBoundingClientRect === 'function' ? cvs.getBoundingClientRect() : null;
      if (centerPt && rect && rect.width > 0 && Math.abs(centerPt.x - rect.width * 0.5) < 4) {
        return { sx: cvs.width / rect.width, sy: cvs.height / rect.height };
      }
      if (centerPt && Math.abs(centerPt.x - cvs.width * 0.5) < 4) {
        return { sx: 1, sy: 1 };
      }
    }

    if (perf && Number.isFinite(perf.renderScaleX) && perf.renderScaleX > 0) {
      return {
        sx: perf.renderScaleX,
        sy: Number.isFinite(perf.renderScaleY) && perf.renderScaleY > 0 ? perf.renderScaleY : perf.renderScaleX,
      };
    }
    if (cvs && cvs.width > 0 && cvs.height > 0) {
      return { sx: cvs.width / (cw || 1376), sy: cvs.height / (ch || 768) };
    }
    return null;
  }

  function clientToScreenSpacePoint(cvs, clientX, clientY) {
    const rect = cvs.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    if (cssX < 0 || cssX > rect.width || cssY < 0 || cssY > rect.height) return null;

    if (global.DioramaScene && typeof global.DioramaScene.worldToScreen === 'function') {
      const eng = getEngine();
      const cam = eng && typeof eng.getCamera === 'function' ? eng.getCamera() : null;
      const centerPt = global.DioramaScene.worldToScreen(cam ? cam.cx : 0.5, cam ? cam.cy : 0.5);
      if (centerPt && Math.abs(centerPt.x - rect.width * 0.5) < 4) {
        return { x: cssX, y: cssY };
      }
      if (centerPt && cvs.width > 0 && Math.abs(centerPt.x - cvs.width * 0.5) < 4) {
        return { x: (cssX / rect.width) * cvs.width, y: (cssY / rect.height) * cvs.height };
      }
    }

    const eng = getEngine();
    const perf = eng && typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
    const vW = (perf && perf.logicalWidth) || cvs.width || 1376;
    const vH = (perf && perf.logicalHeight) || cvs.height || 768;
    return {
      x: (cssX / rect.width) * vW,
      y: (cssY / rect.height) * vH,
    };
  }

  function clientToWorldNorm(cvs, clientX, clientY) {
    const rect = cvs.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const cssX = clientX - rect.left;
    const cssY = clientY - rect.top;
    if (cssX < 0 || cssX > rect.width || cssY < 0 || cssY > rect.height) return null;

    if (global.DioramaScene && typeof global.DioramaScene.screenToWorld === 'function') {
      const wpt = global.DioramaScene.screenToWorld(cssX, cssY);
      if (wpt && Number.isFinite(wpt.x) && Number.isFinite(wpt.y)) {
        return { x: wpt.x, y: wpt.y };
      }
    }

    const vxNorm = cssX / rect.width;
    const vyNorm = cssY / rect.height;

    const eng = getEngine();
    const cam = eng && typeof eng.getCamera === 'function' ? eng.getCamera() : null;
    if (cam && Number.isFinite(cam.cx) && Number.isFinite(cam.cy) && Number.isFinite(cam.effectiveZoom) && cam.effectiveZoom > 0) {
      const perf = eng && typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
      const vW = (perf && perf.logicalWidth) || 1376;
      const vH = (perf && perf.logicalHeight) || 768;
      const mW = eng.MAP_W || 1376;
      const mH = eng.MAP_H || 768;
      const wx = (vxNorm * vW - vW * 0.5) / cam.effectiveZoom + cam.cx * mW;
      const wy = (vyNorm * vH - vH * 0.5) / cam.effectiveZoom + cam.cy * mH;
      return { x: wx / mW, y: wy / mH };
    }
    return { x: vxNorm, y: vyNorm };
  }

  function findLivePeerAtClient(cvs, clientX, clientY, mapIdOpt) {
    const scrMouse = clientToScreenSpacePoint(cvs, clientX, clientY);
    if (!scrMouse) return null;
    const local = getLocalPlayerCoords();
    const targetMap = normalizeMapId(mapIdOpt || local.mapId);
    const peersHere = getLivePeersForMap(targetMap);
    let best = null;
    let bestDistPx = Infinity;
    for (let i = 0; i < peersHere.length; i++) {
      const p = peersHere[i];
      const wx = Number.isFinite(p.displayX) ? p.displayX : p.x;
      const wy = Number.isFinite(p.displayY) ? p.displayY : p.y;
      const pt = projectWorldToScreen(wx, wy, 1376, 768);
      const baseH = p.species === 'corgi' ? 46 : 54;
      const spriteDrawH = Math.round(baseH * (pt.scale || 1));
      const dBody = Math.hypot(scrMouse.x - pt.x, scrMouse.y - (pt.y - spriteDrawH * 0.5));
      const dFoot = Math.hypot(scrMouse.x - pt.x, scrMouse.y - pt.y);
      const dTag = Math.hypot(scrMouse.x - pt.x, scrMouse.y - (pt.y - spriteDrawH - 10));
      const dMin = Math.min(dBody, dFoot, dTag);
      const hitRadius = Math.max(32, spriteDrawH * 0.65);
      if (dMin <= hitRadius && dMin < bestDistPx) {
        bestDistPx = dMin;
        best = p;
      }
    }
    return best;
  }

  function findLivePeerNear(normX, normY, mapIdOpt, maxDist = 0.045) {
    const local = getLocalPlayerCoords();
    const targetMap = normalizeMapId(mapIdOpt || local.mapId);
    const peersHere = getLivePeersForMap(targetMap);
    let best = null;
    let bestDist = maxDist;
    for (let i = 0; i < peersHere.length; i++) {
      const p = peersHere[i];
      const px = Number.isFinite(p.displayX) ? p.displayX : p.x;
      const py = Number.isFinite(p.displayY) ? p.displayY : p.y;
      const dFoot = Math.hypot(px - normX, py - normY);
      const dBody = Math.hypot(px - normX, (py - 0.035) - normY);
      const d = Math.min(dFoot, dBody);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  function tryBindCanvasHoverTracker() {
    if (hoverTrackerBound || typeof document === 'undefined') return;
    const cvs = document.getElementById('diorama-canvas');
    if (!cvs || typeof cvs.addEventListener !== 'function') return;
    hoverTrackerBound = true;

    cvs.addEventListener('mousemove', e => {
      const pt = clientToWorldNorm(cvs, e.clientX, e.clientY);
      if (!pt) {
        trackedHoverNorm.active = false;
        return;
      }
      trackedHoverNorm.x = pt.x;
      trackedHoverNorm.y = pt.y;
      trackedHoverNorm.clientX = e.clientX;
      trackedHoverNorm.clientY = e.clientY;
      trackedHoverNorm.active = true;
    }, { passive: true });

    cvs.addEventListener('mouseleave', () => {
      trackedHoverNorm.active = false;
      trackedHoverNorm.x = -1;
      trackedHoverNorm.y = -1;
      trackedHoverNorm.clientX = -1;
      trackedHoverNorm.clientY = -1;
    }, { passive: true });

    // Direct 1-click teammate interaction on canvas using exact screen-projected `(pt.x, pt.y - spriteDrawH * 0.5)`
    cvs.addEventListener('click', e => {
      if (activeInteractPeerId) return;
      const startMapId = getLocalPlayerCoords().mapId;
      let hit = findLivePeerAtClient(cvs, e.clientX, e.clientY, startMapId);
      if (!hit) {
        const pt = clientToWorldNorm(cvs, e.clientX, e.clientY);
        if (pt) hit = findLivePeerNear(pt.x, pt.y, startMapId, 0.032);
      }
      if (!hit) return;
      // Do not open peer card if click actually landed on a map portal gate or triggered a scene switch
      setTimeout(() => {
        if (activeInteractPeerId) return;
        const nowMapId = getLocalPlayerCoords().mapId;
        if (nowMapId !== startMapId) return;
        if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) return;
        // Re-verify peer is still visible in this exact room/wing
        const stillHere = getLivePeersForMap(nowMapId).find(p => p && p.peerId === hit.peerId);
        if (!stillHere) return;
        openLivePeerInteractModal(stillHere);
      }, 36);
    });

    if (global.addEventListener) {
      global.addEventListener('keydown', e => {
        if (e.key === 'Escape' && activeInteractPeerId) {
          e.preventDefault();
          e.stopPropagation();
          closeLivePeerInteractModal();
          return;
        }
        if ((e.key === 'e' || e.key === 'E') && !e.metaKey && !e.ctrlKey && !e.altKey) {
          const activeEl = document.activeElement;
          if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT' || activeEl.isContentEditable)) {
            return;
          }
          if (activeInteractPeerId) return;
          setTimeout(() => {
            if (activeInteractPeerId) return;
            if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function' && global.OasisDialogue.isOpen()) return;
            const local = getLocalPlayerCoords();
            const nearPeer = findLivePeerNear(local.x, local.y, local.mapId, 0.072);
            if (nearPeer) {
              openLivePeerInteractModal(nearPeer);
            }
          }, 24);
        }
      });
    }
  }

  function tryBindDioramaEvents() {
    tryBindCanvasHoverTracker();
    if (listenersBound) return true;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return false;
    listenersBound = true;

    const immediateEvents = [
      'identity:changed',
      'profile:nicknameChanged',
      'dept:changed',
      'profile:deptChanged',
      'avatar:speciesChanged',
      'wardrobe:changed',
      'scene:switched',
      'map:changed',
      'office:zoneChanged',
      'infoflow:statusChanged',
      'presence:changed',
      'pizza:roleChanged',
      'role:changed',
      'pet:forged',
      'pet:customForged',
      'pet:tuned',
      'astral:started',
      'astral:ended',
    ];
    for (const evtName of immediateEvents) {
      ds.on(evtName, () => {
        if (evtName === 'profile:nicknameChanged' || evtName === 'identity:changed') {
          lastLocalNickEditAt = Date.now();
        }
        if (evtName === 'dept:changed' || evtName === 'profile:deptChanged') {
          sharedPadsCache = new Array(MAX_GARDEN_PADS).fill(null);
          pendingLocalPadWrites.clear();
          const st = getDSState();
          if (st && Array.isArray(st.pads)) {
            st.pads = new Array(MAX_GARDEN_PADS).fill(null);
          }
          connectSseStream({ forceReconnect: true });
          fetchSnapshot({ force: true });
        } else if (evtName === 'scene:switched' || evtName === 'map:changed' || evtName === 'office:zoneChanged') {
          connectSseStream();
        }
        scheduleImmediateHeartbeat(evtName);
      });
    }
    if (global.addEventListener) {
      global.addEventListener('oasis:identity-changed', () => {
        lastLocalNickEditAt = Date.now();
        scheduleImmediateHeartbeat('identity:changed');
      });
    }

    ds.on('economy:neighborStolen', payload => {
      const p = payload || {};
      const deptName = DEPT_NAME_BY_ID[p.deptId] || DEPT_NAME_BY_ID[p.neighborId] || '隔壁果园';
      const matMeta = MAT_META_BY_ID[p.mat] || { icon: '🍊', name: '果实' };
      const qty = Math.max(1, Number(p.qty) || 1);
      const st = getDSState();
      const pet = st?.customAiPet;
      const petClause = pet && pet.name ? `携灵宠【${pet.emoji || '🐾'}${pet.name}】` : '';
      const dewClause = p.bonusDew ? ` + 💧露水×${p.bonusDew}` : '';
      publishRaidEvent({
        deptId: p.deptId || p.neighborId,
        targetDept: deptName,
        actionKind: p.petDodgedGoose ? 'pet_raid' : 'steal',
        detailText: `${petClause}去【${deptName}】顺走 ${matMeta.icon}${matMeta.name}×${qty}${dewClause}`,
      });
      scheduleImmediateHeartbeat('economy:neighborStolen');
    });

    ds.on('economy:stealBlocked', payload => {
      const p = payload || {};
      const reason = String(p.reason || '');
      if (reason.includes('goose') || reason.includes('guard') || reason.includes('pet')) {
        const deptName = DEPT_NAME_BY_ID[p.deptId] || DEPT_NAME_BY_ID[p.neighborId] || '隔壁果园';
        publishRaidEvent({
          deptId: p.deptId || p.neighborId,
          targetDept: deptName,
          actionKind: 'guard_intercept',
          detailText: `潜入【${deptName}】时被护园守卫当场拦下啦`,
        });
      }
    });

    const onSkillPlanted = payload => {
      if (isApplyingSharedPads) return;
      const p = payload || {};
      const ps = p.plantedSkill || p.skill || p;
      const title = ps?.title || p.title;
      const padIdx = Number.isInteger(p.padIdx) ? p.padIdx : (Number.isInteger(p.idx) ? p.idx : -1);
      if (padIdx >= 0 && padIdx < MAX_GARDEN_PADS && ps) {
        publishGardenPadUpdate({
          action: 'plant',
          padIdx,
          buildingId: 'skill_plot',
          level: p.level || 1,
          plantedSkill: ps,
        });
      }
      if (!title) return;
      publishSharedWork({
        title,
        role: ps?.role || p.role,
        fileName: ps?.fileName || p.fileName,
        summary: ps?.yieldLabel ? `种入东门作品田（产出：${ps.yieldLabel}）` : (ps?.summary || p.summary || ''),
        contentPreview: ps?.downloadContent || ps?.contentPreview || p.contentPreview || '',
      });
    };
    ds.on('skillPlot:planted', onSkillPlanted);
    ds.on('workshop:skillPlanted', onSkillPlanted);

    ds.on('economy:built', payload => {
      if (isApplyingSharedPads) return;
      const p = payload || {};
      const padIdx = Number.isInteger(p.padIdx) ? p.padIdx : (Number.isInteger(p.idx) ? p.idx : -1);
      const bId = p.buildingId || p.id;
      if (padIdx >= 0 && padIdx < MAX_GARDEN_PADS && bId) {
        publishGardenPadUpdate({
          action: 'build',
          padIdx,
          buildingId: bId,
          level: p.level || 1,
        });
      }
    });

    ds.on('economy:upgraded', payload => {
      if (isApplyingSharedPads) return;
      const p = payload || {};
      const padIdx = Number.isInteger(p.padIdx) ? p.padIdx : (Number.isInteger(p.idx) ? p.idx : -1);
      if (padIdx >= 0 && padIdx < MAX_GARDEN_PADS) {
        const st = getDSState();
        const slot = st?.pads?.[padIdx];
        publishGardenPadUpdate({
          action: 'upgrade',
          padIdx,
          buildingId: p.buildingId || slot?.buildingId || '',
          level: p.level || slot?.level || 2,
        });
      }
    });

    ds.on('economy:demolished', payload => {
      if (isApplyingSharedPads) return;
      const p = payload || {};
      const padIdx = Number.isInteger(p.padIdx) ? p.padIdx : (Number.isInteger(p.idx) ? p.idx : -1);
      if (padIdx >= 0 && padIdx < MAX_GARDEN_PADS) {
        publishGardenPadUpdate({
          action: 'demolish',
          padIdx,
        });
      }
    });

    const onGalleryShared = payload => {
      const p = payload || {};
      if (p.accepted === false) return;
      const ex = p.exhibit || p.work || p;
      const title = ex?.title || p.title;
      if (!title) return;
      publishSharedWork({
        title,
        role: ex?.role || ex?.roleId || p.role,
        fileName: ex?.fileName || `${cleanSingleLine(title, 40, 'gallery_skill')}.md`,
        summary: ex?.verdict || p.verdict?.summary || ex?.summary || '入选东北门知识画廊精品典藏',
        contentPreview: ex?.promptBody || ex?.content || ex?.contentPreview || ex?.summary || '',
      });
    };
    ds.on('gallery:appraised', onGalleryShared);
    ds.on('gallery:exhibitSold', onGalleryShared);

    const onWorkflowUploaded = payload => {
      const p = payload || {};
      const wf = p.workflow || p.item || p;
      const title = wf?.title || p.title;
      if (!title) return;
      publishSharedWork({
        title,
        role: wf?.role || wf?.roleId || p.role,
        fileName: wf?.fileName || `${cleanSingleLine(title, 40, 'ai_workflow')}.md`,
        summary: wf?.scenario || wf?.summary || '东门游走商人老墨架上共享 AI 秘籍',
        contentPreview: wf?.prompt || wf?.body || wf?.contentPreview || '',
      });
    };
    ds.on('aiWorkflow:uploaded', onWorkflowUploaded);
    ds.on('ai:workflowUploaded', onWorkflowUploaded);

    ds.on('lang:changed', updateHudOnlineIndicator);
    return true;
  }

  // --------------------------------------------------------------------------
  // 16. Zone-Aware Filtering, NPC Seat-Yielding & 60fps Crowd LOD Canvas Render
  // --------------------------------------------------------------------------
  function getLivePeersForMap(mapId, zoneIdOpt) {
    pruneStalePeers();
    const targetMap = normalizeMapId(mapId || getLocalPlayerCoords().mapId);
    const activeZone = targetMap === 'studio' ? getActiveOfficeZone(zoneIdOpt) : null;
    const isMvp = Boolean(global.OASIS_MVP_MODE !== false);
    const myWing = (() => {
      try {
        const ds = global.DioramaState;
        const raw = ds && typeof ds.getCountryWing === 'function'
          ? ds.getCountryWing()
          : (ds?.state?.countryWing || 'cn');
        const w = String(raw || 'cn').toLowerCase().trim();
        return ['cn', 'us', 'sg', 'jp'].includes(w) ? w : 'cn';
      } catch (_) {
        return 'cn';
      }
    })();
    const myGarden = (() => {
      try {
        const ds = global.DioramaState;
        return {
          roleZone: String(ds?.getSkillRoleZone?.() || ds?.state?.skillRoleZone || 'bizdriver').toLowerCase().trim(),
          gardenMap: String(ds?.getSkillGardenMap?.() || ds?.state?.skillGardenMap || 'cn').toLowerCase().trim(),
        };
      } catch (_) {
        return { roleZone: 'bizdriver', gardenMap: 'cn' };
      }
    })();
    const list = [];

    for (const peer of peersById.values()) {
      if (peer.peerId === myPeerId) continue;
      if (peer.mapId !== targetMap) continue;
      if (targetMap === 'studio') {
        if (isMvp) {
          const pWing = String(peer.countryWing || peer.wingId || 'cn').toLowerCase().trim();
          if (pWing !== myWing) continue;
        } else if ((peer.officeZone || 'zone_1') !== activeZone) {
          continue;
        }
      } else if (targetMap === 'courtyard' && isMvp) {
        const pWing = String(peer.countryWing || peer.wingId || 'cn').toLowerCase().trim();
        if (pWing !== myWing) continue;
      } else if (targetMap === 'neighbor' || targetMap === 'workshop') {
        const pRole = String(peer.skillRoleZone || 'bizdriver').toLowerCase().trim();
        const pGarden = String(peer.skillGardenMap || 'cn').toLowerCase().trim();
        if (pRole !== myGarden.roleZone || pGarden !== myGarden.gardenMap) continue;
      }
      list.push({
        ...peer,
        isFriend: isLiveFriend(peer.peerId),
      });
    }
    list.sort((a, b) => a.y - b.y);
    return list;
  }

  function getOccupiedDeskIndicesInStudio(zoneIdOpt) {
    pruneStalePeers();
    const activeZone = getActiveOfficeZone(zoneIdOpt);
    const occupied = new Set();

    for (const peer of peersById.values()) {
      if (peer.peerId === myPeerId) continue;
      if (peer.mapId !== 'studio') continue;
      if ((peer.officeZone || 'zone_1') !== activeZone) continue;

      const assignedInfo = parseDeskCodeInfo(peer.assignedDeskCode);
      const deskInfo = parseDeskCodeInfo(peer.deskCode);

      if (assignedInfo && assignedInfo.zoneId === activeZone) {
        occupied.add(assignedInfo.localIdx);
        continue;
      }
      if (deskInfo && deskInfo.zoneId === activeZone) {
        occupied.add(deskInfo.localIdx);
        continue;
      }

      const fallbackInfo = assignedInfo || deskInfo;
      if (fallbackInfo) {
        const anchor = resolveStudioDeskAnchor(fallbackInfo.localIdx);
        if (Math.hypot(peer.x - anchor.x, peer.y - anchor.y) <= 0.055) {
          occupied.add(fallbackInfo.localIdx);
        }
      }
    }

    return occupied;
  }

  function isSafeNudgeFloorSpot(mapId, x, y) {
    const b = MAP_BOUNDS[mapId] || MAP_BOUNDS.studio;
    if (x < b.minX || x > b.maxX || y < b.minY || y > b.maxY) return false;

    const pf = global.OasisModules && global.OasisModules.Pathfinder;
    if (pf && typeof pf.isWalkable === 'function') {
      try {
        return Boolean(pf.isWalkable(mapId, x, y));
      } catch (_) {}
    }

    const pad = 0.008;
    if (mapId === 'studio') {
      for (let i = 0; i < STUDIO_OBSTACLES.length; i++) {
        const r = STUDIO_OBSTACLES[i];
        if (x > r.x1 - pad && x < r.x2 + pad && y > r.y1 - pad && y < r.y2 + pad) {
          return false;
        }
      }
      const cx = (x - 0.500) / 0.052;
      const cy = (y - 0.532) / 0.040;
      if (cx * cx + cy * cy < 1.0) return false;
      return true;
    }

    if (mapId === 'workshop') {
      for (let i = 0; i < WORKSHOP_OBSTACLES.length; i++) {
        const r = WORKSHOP_OBSTACLES[i];
        if (x > r.x1 - pad && x < r.x2 + pad && y > r.y1 - pad && y < r.y2 + pad) {
          return false;
        }
      }
      return true;
    }

    return true;
  }

  function resolveAntiStackedGoal(peer, targetMap, baseX, baseY, occupiedCoords) {
    const minSep = 0.025;
    let hasConflict = false;
    for (let j = 0; j < occupiedCoords.length; j += 2) {
      if (Math.hypot(baseX - occupiedCoords[j], baseY - occupiedCoords[j + 1]) < minSep) {
        hasConflict = true;
        break;
      }
    }
    if (!hasConflict) {
      return { x: baseX, y: baseY };
    }

    const phase = ((hashString(peer.peerId) % 360) * Math.PI) / 180;
    const b = MAP_BOUNDS[targetMap] || MAP_BOUNDS.studio;
    let bestX = baseX;
    let bestY = baseY;
    let bestMinDist = -1;

    for (let step = 1; step <= 32; step++) {
      const ringRadius = 0.028 + Math.floor((step - 1) / 7) * 0.024 + ((step - 1) % 7) * 0.0032;
      const angle = phase + step * GOLDEN_ANGLE;
      const candX = clampNum(baseX + Math.cos(angle) * ringRadius, b.minX, b.maxX, baseX);
      const candY = clampNum(baseY + Math.sin(angle) * ringRadius * 0.78, b.minY, b.maxY, baseY);

      if (!isSafeNudgeFloorSpot(targetMap, candX, candY)) continue;

      let minDist = Infinity;
      for (let j = 0; j < occupiedCoords.length; j += 2) {
        const d = Math.hypot(candX - occupiedCoords[j], candY - occupiedCoords[j + 1]);
        if (d < minDist) minDist = d;
        if (minDist < minSep * 0.72) break;
      }

      if (minDist >= minSep) {
        return { x: candX, y: candY };
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestX = candX;
        bestY = candY;
      }
    }

    return { x: bestX, y: bestY };
  }

  function getCachedSpriteImage(speciesOrKey) {
    const src = SPECIES_SPRITE_FILE[speciesOrKey] || SPECIES_SPRITE_FILE.otter;
    let img = spriteImageCache.get(src);
    if (!img && typeof Image !== 'undefined') {
      img = new Image();
      img.decoding = 'async';
      img.src = src;
      spriteImageCache.set(src, img);
    }
    return img;
  }

  function measureCachedLabelWidth(ctx, label) {
    let w = labelWidthCache.get(label);
    if (w !== undefined) return w;
    if (labelWidthCache.size >= 256) labelWidthCache.clear();
    w = typeof ctx.measureText === 'function' ? ctx.measureText(label).width : label.length * 9;
    labelWidthCache.set(label, w);
    return w;
  }

  function roundedCapsulePath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  function drawProceduralSpecialPeer(ctx, px, py, species, facing, bob, tSec) {
    ctx.save();
    ctx.translate(px, py - bob);
    ctx.scale(facing < 0 ? -1 : 1, 1);

    if (species === 'cloudspirit') {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -22, 14, 0, Math.PI * 2);
      ctx.arc(-10, -18, 10, 0, Math.PI * 2);
      ctx.arc(10, -18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(3, -23, 2.1, 0, Math.PI * 2);
      ctx.arc(10, -23, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'nailong') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -18, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1, -34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(3, -16, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(5, -35, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const breathe = Math.sin(tSec * 3.2) * 1.2;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(0, -16 + breathe * 0.4, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, -33 + breathe * 0.5, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function invokeCustomDrawHelper(drawHelper, ctx, peer, px, py, avatarOpts, tSec) {
    if (!drawHelper) return false;
    try {
      if (typeof drawHelper === 'object') {
        if (typeof drawHelper.drawPeer === 'function') {
          drawHelper.drawPeer(ctx, peer, px, py, avatarOpts, tSec);
          return true;
        }
        if (typeof drawHelper.drawPlayerSpeciesWorldAvatar === 'function') {
          drawHelper.drawPlayerSpeciesWorldAvatar(px, py, 54, avatarOpts);
          return true;
        }
        if (typeof drawHelper.drawAvatar === 'function') {
          drawHelper.drawAvatar(px, py, 54, avatarOpts);
          return true;
        }
        return false;
      }

      if (typeof drawHelper === 'function') {
        if (drawHelper._liveCoopMode === 'ctx') {
          drawHelper(ctx, peer, px, py, avatarOpts, tSec);
          return true;
        }
        if (drawHelper._liveCoopMode === 'world') {
          drawHelper(px, py, 54, avatarOpts);
          return true;
        }
        const fnHeader = Function.prototype.toString.call(drawHelper).slice(0, 120);
        const paramMatch = fnHeader.match(/^(?:function\s*\w*\s*\(([^)]*)\)|\(([^)]*)\)\s*=>|([a-zA-Z0-9_$]+)\s*=>)/);
        const rawParams = ((paramMatch && (paramMatch[1] || paramMatch[2] || paramMatch[3])) || '').trim();
        const firstParam = rawParams.split(',')[0].trim();

        if (/^ctx\b/i.test(firstParam)) {
          drawHelper._liveCoopMode = 'ctx';
          drawHelper(ctx, peer, px, py, avatarOpts, tSec);
        } else if (/^(px|x)\b/i.test(firstParam) || /SpeciesWorldAvatar|WorldAvatar/i.test(drawHelper.name || '')) {
          drawHelper._liveCoopMode = 'world';
          drawHelper(px, py, 54, avatarOpts);
        } else if (firstParam.startsWith('{')) {
          drawHelper({ ctx, peer, px, py, size: 54, ...avatarOpts, t: tSec });
        } else {
          drawHelper(peer, px, py, avatarOpts, tSec);
        }
        return true;
      }
    } catch (_) {
      return false;
    }
    return false;
  }

  function drawBuiltInPeerAvatar(ctx, peer, px, py, spriteDrawH, avatarOpts, tSec) {
    const isAstral = peer.statusKey === 'astral';
    const species = peer.species || 'otter';
    const facing = avatarOpts.facing >= 0 ? 1 : -1;
    const bob = Number(avatarOpts.bob) || 0;
    const drawSize = Math.max(24, Number(spriteDrawH) || (species === 'corgi' ? 46 : 54));

    if (!isAstral && WARDROBE_SUPPORTED_SPECIES.has(species)) {
      const dw = global.DioramaWardrobe;
      if (dw && typeof dw.renderWorldAvatar === 'function') {
        try {
          const isCustomMix = Boolean(peer.outfit && typeof peer.outfit === 'object');
          const ok = dw.renderWorldAvatar(ctx, px, py, drawSize, {
            outfit: isCustomMix ? peer.outfit : (peer.outfitId || peer.outfit || 'outfit_001'),
            outfitId: isCustomMix ? undefined : (peer.outfitId || 'outfit_001'),
            species,
            pose: avatarOpts.pose,
            facing,
            flip: facing,
            walkPhase: avatarOpts.walkPhase,
            bob,
            isLivePeer: true,
          });
          if (ok !== false) return;
        } catch (_) {}
      }
    }

    if (species === 'nailong' || species === 'cloudspirit') {
      drawProceduralSpecialPeer(ctx, px, py, species, facing, bob, tSec);
      return;
    }

    const spriteKey = isAstral ? 'ghost' : species;
    const img = getCachedSpriteImage(spriteKey);
    if (img && img.complete && img.naturalWidth > 0) {
      const h = drawSize;
      const w = h * (img.naturalWidth / img.naturalHeight);
      const isNativeLeft = spriteKey !== 'corgi' && spriteKey !== 'goose';
      const scaleX = isNativeLeft ? -facing : facing;
      ctx.save();
      ctx.translate(px, py - bob);
      ctx.scale(scaleX, 1);
      if (isAstral) ctx.globalAlpha = 0.86;
      ctx.drawImage(img, -w * 0.5, -h, w, h);
      ctx.restore();
      return;
    }

    drawProceduralSpecialPeer(ctx, px, py, species, facing, bob, tSec);
  }

  function drawLivePeerPill(ctx, centerX, centerY, peer, withRole, isMutualFriend) {
    const dispName = peer.displayName || formatPeerDisplayName(peer.anonName);
    const roleShort = peer.roleShort || peer.role || 'ProdBuilder';
    const prefix = isMutualFriend ? '💛 好友 · ' : '✨ ';
    const label = withRole ? `${prefix}${dispName} · ${roleShort}` : `${prefix}${dispName}`;
    const jewel = resolveJewelMeta(peer.statusKey);

    ctx.save();
    ctx.font = NAMEPLATE_FONT;
    const textW = measureCachedLabelWidth(ctx, label);
    const padX = 9;
    const boxW = Math.ceil(textW + padX * 2);
    const boxH = 21;
    const bx = Math.round(centerX - boxW * 0.5);
    const by = Math.round(centerY - boxH * 0.5);

    ctx.fillStyle = isMutualFriend ? 'rgba(46, 24, 6, 0.94)' : 'rgba(8, 22, 34, 0.92)';
    roundedCapsulePath(ctx, bx, by, boxW, boxH, 10.5);
    ctx.fill();

    ctx.lineWidth = isMutualFriend ? 1.75 : 1.4;
    ctx.strokeStyle = isMutualFriend ? '#fbbf24' : jewel.border;
    ctx.stroke();

    ctx.fillStyle = isMutualFriend ? '#fef3c7' : '#ecfdf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, Math.round(centerX), Math.round(by + boxH * 0.5 + 0.5));
    ctx.restore();
  }

  function drawPeerSpeechBubble(ctx, centerX, centerY, bubbleObj) {
    if (!bubbleObj || !bubbleObj.text) return;
    ctx.save();
    ctx.font = BUBBLE_FONT;
    const textW = measureCachedLabelWidth(ctx, bubbleObj.text);
    const padX = 10;
    const boxW = Math.ceil(textW + padX * 2);
    const boxH = 23;
    const bx = Math.round(centerX - boxW * 0.5);
    const by = Math.round(centerY - boxH * 0.5);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    roundedCapsulePath(ctx, bx, by, boxW, boxH, 11.5);
    ctx.fill();

    ctx.lineWidth = 1.65;
    ctx.strokeStyle = bubbleObj.borderColor || '#fbbf24';
    ctx.stroke();

    // Crisp speech pointer triangle
    ctx.beginPath();
    ctx.moveTo(centerX - 5, by + boxH - 0.5);
    ctx.lineTo(centerX, by + boxH + 5);
    ctx.lineTo(centerX + 5, by + boxH - 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.fill();
    ctx.strokeStyle = bubbleObj.borderColor || '#fbbf24';
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bubbleObj.text, Math.round(centerX), Math.round(by + boxH * 0.5 + 0.5));
    ctx.restore();
  }

  function drawLivePeerStatusJewelDot(ctx, centerX, centerY, peer) {
    const jewel = resolveJewelMeta(peer.statusKey);
    const cx = Math.round(centerX);
    const cy = Math.round(centerY);

    ctx.save();
    ctx.fillStyle = jewel.halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = jewel.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(cx - 1.3, cy - 1.3, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function resolveDrawCallInputs(arg6, arg7, arg8) {
    let tRaw = undefined;
    let playerOpt = null;
    let hoverOpt = null;
    let zoneOpt = null;

    if (typeof arg6 === 'number') {
      tRaw = arg6;
      if (arg7 && typeof arg7 === 'object') {
        if (arg7.player || arg7.hoverPt || arg7.hover || arg7.zoneId) {
          playerOpt = arg7.player || null;
          hoverOpt = arg7.hoverPt || arg7.hover || null;
          zoneOpt = arg7.zoneId || arg7.officeZone || null;
        } else if (Number.isFinite(arg7.x) && Number.isFinite(arg7.y)) {
          playerOpt = arg7;
        }
      }
      if (arg8 && typeof arg8 === 'object' && Number.isFinite(arg8.x) && Number.isFinite(arg8.y)) {
        hoverOpt = arg8;
      }
    } else if (arg6 && typeof arg6 === 'object') {
      if (Number.isFinite(arg6.t)) tRaw = arg6.t;
      if (arg6.player) playerOpt = arg6.player;
      else if (Number.isFinite(arg6.x) && Number.isFinite(arg6.y)) playerOpt = arg6;
      if (arg6.hoverPt || arg6.hover) hoverOpt = arg6.hoverPt || arg6.hover;
      if (arg6.zoneId || arg6.officeZone) zoneOpt = arg6.zoneId || arg6.officeZone;
      if (!hoverOpt && arg7 && typeof arg7 === 'object' && Number.isFinite(arg7.x) && Number.isFinite(arg7.y)) {
        hoverOpt = arg7;
      }
    }

    const tSec = (typeof tRaw === 'number' && Number.isFinite(tRaw))
      ? (tRaw > 100000 ? tRaw * 0.001 : tRaw)
      : ((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001);

    const local = getLocalPlayerCoords();
    const playerX = playerOpt && Number.isFinite(playerOpt.x) ? playerOpt.x : local.x;
    const playerY = playerOpt && Number.isFinite(playerOpt.y) ? playerOpt.y : local.y;

    let hoverX = -1;
    let hoverY = -1;
    let hoverActive = false;
    if (hoverOpt && Number.isFinite(hoverOpt.x) && Number.isFinite(hoverOpt.y) && hoverOpt.x >= 0 && hoverOpt.y >= 0) {
      hoverX = hoverOpt.x;
      hoverY = hoverOpt.y;
      hoverActive = true;
    } else if (trackedHoverNorm.active) {
      hoverX = trackedHoverNorm.x;
      hoverY = trackedHoverNorm.y;
      hoverActive = true;
    }

    return { tSec, playerX, playerY, localMapId: local.mapId, hoverX, hoverY, hoverActive, zoneOpt };
  }

  function drawLivePeersOnCanvas(ctx, mapW, mapH, mapId, drawHelper, arg6, arg7, arg8) {
    if (!ctx) return 0;
    const perfNow = getPerfNowMs();
    const dt = lastRenderTimeMs > 0
      ? Math.min(0.06, Math.max(0.004, (perfNow - lastRenderTimeMs) / 1000))
      : 0.016;
    lastRenderTimeMs = perfNow;

    tryBindCanvasHoverTracker();
    pruneStalePeers();
    stepPeerPetInterpolation(dt);

    const w = Number(mapW) || 1376;
    const h = Number(mapH) || 768;
    const { tSec, playerX, playerY, localMapId, hoverX, hoverY, hoverActive, zoneOpt } = resolveDrawCallInputs(arg6, arg7, arg8);
    const targetMap = normalizeMapId(mapId || localMapId);
    const activeZone = targetMap === 'studio' ? getActiveOfficeZone(zoneOpt) : null;

    const peersOnMap = [];
    const localSt = getDSState();
    const localRoleZone = String((localSt && localSt.activeSkillRoleZone) || 'bizdriver').toLowerCase();
    const localGardenMap = String((localSt && localSt.activeSkillGardenMap) || 'cn').toLowerCase();
    const localWing = (global.DioramaScene && typeof global.DioramaScene.getCountryWing === 'function')
      ? String(global.DioramaScene.getCountryWing() || 'cn').toLowerCase()
      : String((localSt && localSt.countryWing) || 'cn').toLowerCase();
    for (const peer of peersById.values()) {
      if (peer.peerId === myPeerId) continue;
      if (peer.mapId !== targetMap) continue;
      if (targetMap === 'studio' && (peer.officeZone || 'zone_1') !== activeZone) continue;
      if (targetMap === 'courtyard' && peer.countryWing && peer.countryWing !== localWing) continue;
      if (targetMap === 'workshop' && peer.skillRoleZone && peer.skillGardenMap && (peer.skillRoleZone !== localRoleZone || peer.skillGardenMap !== localGardenMap)) continue;
      peersOnMap.push(peer);
    }

    if (peersOnMap.length === 0) {
      lastCrowdLodStats = {
        renderedCount: 0,
        fullPillCount: 0,
        jewelDotCount: 0,
        crowdMode: false,
        lastRenderMs: 0,
      };
      return 0;
    }

    const nowMs = Date.now();

    // Step 1: Deterministic peerId order + 60FPS dt-based Smooth Pursuit Interpolation
    peersOnMap.sort((a, b) => (a.peerId < b.peerId ? -1 : (a.peerId > b.peerId ? 1 : 0)));

    const occupiedCoords = [];
    for (let i = 0; i < peersOnMap.length; i++) {
      const peer = peersOnMap[i];
      const mapSwitched = peer._lastInterpMapId !== targetMap;
      peer._lastInterpMapId = targetMap;

      if (
        mapSwitched ||
        !Number.isFinite(peer.displayX) ||
        !Number.isFinite(peer.displayY) ||
        Math.hypot(peer.x - peer.displayX, peer.y - peer.displayY) > 0.40
      ) {
        peer.displayX = peer.x;
        peer.displayY = peer.y;
        peer._frameStepDist = 0;
        peer._isVisiblyWalking = false;
        occupiedCoords.push(peer.displayX, peer.displayY);
        continue;
      }

      const ageSec = Math.max(0, (perfNow - (peer.lastServerUpdateMs || perfNow)) / 1000);
      const activelyWalking = Boolean(peer.walking && ageSec < 1.2);
      // Zero-overshoot smooth glide directly toward latest confirmed target (eliminates cloud-poll rubber-banding/twitching!)
      let goalX = clampNum(peer.x, 0.04, 0.96, peer.x);
      let goalY = clampNum(peer.y, 0.12, 0.94, peer.y);

      if (!activelyWalking) {
        const nudged = resolveAntiStackedGoal(peer, targetMap, goalX, goalY, occupiedCoords);
        goalX = nudged.x;
        goalY = nudged.y;
      }
      occupiedCoords.push(goalX, goalY);

      const dx = goalX - peer.displayX;
      const dy = goalY - peer.displayY;
      const dist = Math.hypot(dx, dy);
      peer._frameStepDist = dist;

      // Critically damped exponential smoothing (silky 60fps glide, never overshoots or snaps backward)
      const alpha = 1 - Math.exp(-8.5 * Math.min(0.1, Math.max(0.001, dt)));
      const prevDispX = peer.displayX;
      const prevDispY = peer.displayY;
      if (dist <= 0.0008) {
        peer.displayX = goalX;
        peer.displayY = goalY;
      } else {
        peer.displayX += dx * alpha;
        peer.displayY += dy * alpha;
        // Hysteresis deadzone prevents rapid left/right sprite flipping jitter
        if (Math.abs(dx) > 0.0045) {
          peer.facing = dx < 0 ? -1 : 1;
        }
      }

      const movedPx = Math.hypot(peer.displayX - prevDispX, peer.displayY - prevDispY);
      if (movedPx > 0.00045 || dist > 0.0045) {
        peer._walkHoldUntil = perfNow + 180;
      }
      const visiblyWalking = Boolean(dist > 0.0045 || (peer._walkHoldUntil && perfNow < peer._walkHoldUntil));
      if (visiblyWalking) {
        peer.walkPhase = (peer.walkPhase || 0) + dt * 9.5;
        peer._isVisiblyWalking = true;
      } else {
        peer._isVisiblyWalking = false;
      }
    }

    // Step 2: Compute Crowd Nameplate LOD (Mutual friends & active speech bubbles NEVER collapse to dots!)
    const isCrowdMode = peersOnMap.length > CROWD_LOD_THRESHOLD;
    if (isCrowdMode) {
      const nearIndices = [];
      for (let i = 0; i < peersOnMap.length; i++) {
        const p = peersOnMap[i];
        const dPlayer = Math.hypot(p.displayX - playerX, p.displayY - playerY);
        p._distToPlayer = dPlayer;
        const friendFlag = isLiveFriend(p.peerId);
        const bubbleObj = peerOverheadBubbles.get(p.peerId);
        const hasActiveBubble = Boolean(bubbleObj && nowMs < bubbleObj.expiresAt);
        p._showFullPill = friendFlag || hasActiveBubble;

        if (hoverActive) {
          const dFoot = Math.hypot(p.displayX - hoverX, p.displayY - hoverY);
          const dBody = Math.hypot(p.displayX - hoverX, (p.displayY - 0.036) - hoverY);
          if (dFoot <= 0.042 || dBody <= 0.042) {
            p._showFullPill = true;
          }
        }

        if (!p._showFullPill && dPlayer < CROWD_NEAR_DIST) {
          nearIndices.push(i);
        }
      }

      nearIndices.sort((ia, ib) => peersOnMap[ia]._distToPlayer - peersOnMap[ib]._distToPlayer);
      const limit = Math.min(CROWD_FULL_PILL_MAX, nearIndices.length);
      for (let k = 0; k < limit; k++) {
        peersOnMap[nearIndices[k]]._showFullPill = true;
      }
    }

    // Step 3: Painter's depth sort by displayY
    peersOnMap.sort((a, b) => a.displayY - b.displayY);

    let fullPillCount = 0;
    let jewelDotCount = 0;
    const helperDrawsBadge = Boolean(drawHelper && drawHelper.drawsOwnBadge === true);
    const isCustomTestHelper = Boolean(
      drawHelper &&
      (typeof drawHelper === 'object' || (typeof drawHelper === 'function' && drawHelper.name !== 'drawPlayerSpeciesWorldAvatar'))
    );

    const samplePt = projectWorldToScreen(peersOnMap[0].displayX, peersOnMap[0].displayY, w, h);
    const screenFactors = resolveScreenSpaceCanvasFactors(ctx, samplePt.mode, w, h);

    ctx.save();
    if (screenFactors && typeof ctx.setTransform === 'function') {
      ctx.setTransform(screenFactors.sx, 0, 0, screenFactors.sy, 0, 0);
    }

    for (let i = 0; i < peersOnMap.length; i++) {
      const peer = peersOnMap[i];
      const pt = projectWorldToScreen(peer.displayX, peer.displayY, w, h);
      const ptScale = Number.isFinite(pt.scale) && pt.scale > 0 ? pt.scale : 1;
      const baseSpriteH = peer.species === 'corgi' ? 46 : 54;
      const spriteDrawH = Math.round(baseSpriteH * ptScale);
      const isMoving = Boolean(peer._isVisiblyWalking);
      const walkBobPx = isMoving
        ? -Math.abs(Math.sin(peer.walkPhase || 0)) * 3.5
        : -Math.sin(tSec * 2.6 + i) * 0.6;
      const walkTiltRad = isMoving ? Math.sin(peer.walkPhase || 0) * 0.05 : 0;
      const pulse = 0.88 + Math.sin(tSec * 3.4 + i * 1.3) * 0.12;
      const mutualFriend = isLiveFriend(peer.peerId);

      // 1. Live-Colleague Ground Halo centered at `(pt.x, pt.y)`
      ctx.save();
      ctx.globalAlpha = (mutualFriend ? 0.24 : 0.18) * pulse;
      ctx.fillStyle = mutualFriend ? '#f59e0b' : '#10b981';
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 2 * ptScale, 21 * ptScale * pulse, 9 * ptScale * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = mutualFriend ? 0.88 : 0.76;
      ctx.strokeStyle = mutualFriend ? '#fbbf24' : '#34d399';
      ctx.lineWidth = mutualFriend ? 1.65 : 1.35;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 2 * ptScale, 19.5 * ptScale * pulse, 8.2 * ptScale * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2. Colleague Avatar Sprite centered horizontally at `pt.x`, feet/anchor at `pt.y` + 60fps hop & tilt
      const avatarOpts = {
        species: peer.species || 'otter',
        outfit: peer.outfit || peer.outfitId || 'outfit_001',
        outfitId: peer.outfitId || 'outfit_001',
        pose: isMoving ? 'walk' : 'stand',
        facing: peer.facing || 1,
        flip: peer.facing || 1,
        walkPhase: isMoving ? peer.walkPhase : 0,
        bob: 0,
        isLivePeer: true,
        isLiveFriend: mutualFriend,
        peer,
      };

      ctx.save();
      ctx.translate(pt.x, pt.y + walkBobPx);
      if (walkTiltRad) ctx.rotate(walkTiltRad);
      let usedHelper = false;
      if (isCustomTestHelper) {
        usedHelper = invokeCustomDrawHelper(drawHelper, ctx, peer, 0, 0, { ...avatarOpts, bob: -walkBobPx }, tSec);
      }
      if (!usedHelper) {
        drawBuiltInPeerAvatar(ctx, peer, 0, 0, spriteDrawH, avatarOpts, tSec);
      }
      ctx.restore();

      // 3. Fallback Outdoor Companion Pet projected through the exact same `worldToScreen`
      if ((targetMap === 'workshop' || targetMap === 'neighbor') && !peer.petState && peer.petEmoji && peersOnMap.length <= 24) {
        const petWorldX = clampNum(peer.displayX + (peer.facing >= 0 ? -0.018 : 0.018), 0.03, 0.97, peer.displayX);
        const petWorldY = clampNum(peer.displayY - 0.012, 0.06, 0.95, peer.displayY);
        const petPt = projectWorldToScreen(petWorldX, petWorldY, w, h);
        ctx.save();
        ctx.font = PET_EMOJI_FONT;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(peer.petEmoji, petPt.x, petPt.y + Math.sin(tSec * 4.2 + i) * 2.5);
        ctx.restore();
      }

      // 4. Overhead Nameplate centered at `(pt.x, pt.y - spriteDrawH - 10)` & Speech Bubble at `(pt.x, pt.y - spriteDrawH - 36)`
      const bubbleObj = peerOverheadBubbles.get(peer.peerId);
      const activeBubble = bubbleObj && nowMs < bubbleObj.expiresAt ? bubbleObj : null;
      if (bubbleObj && !activeBubble) {
        peerOverheadBubbles.delete(peer.peerId);
      }

      const eng = getEngine();
      const perf = eng && typeof eng.getPerformanceDiagnostics === 'function' ? eng.getPerformanceDiagnostics() : null;
      const cvsRect = ctx.canvas && typeof ctx.canvas.getBoundingClientRect === 'function' ? ctx.canvas.getBoundingClientRect() : null;
      const viewH = (cvsRect && cvsRect.height > 100) ? cvsRect.height : ((perf && perf.logicalHeight) || h || 768);
      const pillCenterY = Math.max(56, Math.min(viewH - 28, pt.y - spriteDrawH - (mutualFriend ? 24 : 10)));
      const bubbleCenterY = Math.max(56, Math.min(viewH - 28, pillCenterY - 26));

      if (mutualFriend && !helperDrawsBadge) {
        const heartBob = Math.sin(tSec * 3.6 + i * 0.9) * 2.2 * ptScale;
        const heartY = Math.max(44, pt.y - spriteDrawH - 10 * ptScale + heartBob);
        const hs = Math.max(0.75, Math.min(1.25, ptScale));
        ctx.save();
        ctx.translate(pt.x, heartY);
        ctx.scale(hs, hs);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
        ctx.beginPath();
        ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 7.6);
        ctx.bezierCurveTo(-9.5, 1.8, -10.5, -5.8, -4.8, -7.2);
        ctx.bezierCurveTo(-1.8, -7.9, 0, -5.2, 0, -3.6);
        ctx.bezierCurveTo(0, -5.2, 1.8, -7.9, 4.8, -7.2);
        ctx.bezierCurveTo(10.5, -5.8, 9.5, 1.8, 0, 7.6);
        ctx.closePath();
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = '#1E1B18';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.ellipse(-3.2, -3.4, 2.0, 1.2, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (!helperDrawsBadge) {
        if (mutualFriend || activeBubble || !isCrowdMode) {
          drawLivePeerPill(ctx, pt.x, pillCenterY, peer, false, mutualFriend);
          fullPillCount += 1;
        } else if (peer._showFullPill) {
          drawLivePeerPill(ctx, pt.x, pillCenterY, peer, true, false);
          fullPillCount += 1;
        } else {
          drawLivePeerStatusJewelDot(ctx, pt.x, pillCenterY, peer);
          jewelDotCount += 1;
        }
      }

      if (activeBubble) {
        drawPeerSpeechBubble(ctx, pt.x, bubbleCenterY, activeBubble);
      }
    }

    ctx.restore();

    const perfEnd = getPerfNowMs();
    lastCrowdLodStats = {
      renderedCount: peersOnMap.length,
      fullPillCount,
      jewelDotCount,
      crowdMode: isCrowdMode,
      lastRenderMs: Number(Math.max(0, perfEnd - perfNow).toFixed(3)),
    };

    return peersOnMap.length;
  }

  // --------------------------------------------------------------------------
  // 16B. v30.0 BP Global Announcement Live Popup (`📢 组织全服公告`)
  // --------------------------------------------------------------------------
  const announcementQueue = [];
  let activeAnnouncementId = '';
  let announcementsBootChecked = false;

  function readSeenAnnouncementIds() {
    try {
      if (global.localStorage) {
        const raw = global.localStorage.getItem(SEEN_ANNOUNCEMENTS_STORAGE_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr)) return new Set(arr.map(x => String(x || '').trim()).filter(Boolean));
        }
      }
    } catch (_) {}
    return new Set();
  }

  function markAnnouncementSeen(annId) {
    const id = cleanSingleLine(annId, 80, '');
    if (!id) return;
    const seen = readSeenAnnouncementIds();
    seen.add(id);
    const list = Array.from(seen).slice(-120);
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SEEN_ANNOUNCEMENTS_STORAGE_KEY, JSON.stringify(list));
      }
    } catch (_) {}
  }

  function formatAnnouncementTimestamp(rawTs) {
    if (!rawTs) return '刚刚';
    if (typeof rawTs === 'string' && !/^\d+(\.\d+)?$/.test(rawTs.trim())) {
      return cleanSingleLine(rawTs, 32, '刚刚');
    }
    const n = Number(rawTs);
    if (!Number.isFinite(n) || n <= 0) return '刚刚';
    const ms = n > 1e11 ? n : n * 1000;
    const sgt = new Date(ms + 8 * 3600 * 1000);
    const mm = String(sgt.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(sgt.getUTCDate()).padStart(2, '0');
    const hh = String(sgt.getUTCHours()).padStart(2, '0');
    const mi = String(sgt.getUTCMinutes()).padStart(2, '0');
    return `${mm}-${dd} ${hh}:${mi}`;
  }

  function normalizeAnnouncementItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.active === 0 || raw.active === false) return null;
    const title = cleanSingleLine(raw.title, 120, '');
    const body = cleanText(raw.body ?? raw.content ?? raw.message, 1500, '');
    if (!title && !body) return null;
    const id = cleanSingleLine(raw.id || raw.announcementId || `ann_${hashString(`${title}|${body}`)}`, 80, '');
    const rawLevel = String(raw.level || raw.severity || 'normal').trim().toLowerCase();
    const level = (rawLevel === 'urgent' || rawLevel === 'warning' || rawLevel === 'important' || rawLevel === 'high')
      ? 'urgent'
      : ((rawLevel === 'celebrate' || rawLevel === 'event' || rawLevel === 'success') ? 'celebrate' : 'normal');
    const levelLabel = level === 'urgent'
      ? '🔔 重要通知'
      : (level === 'celebrate' ? '🎉 活动喜报' : '📢 组织通知');
    return {
      id,
      title: title || '组织全服公告',
      body: body || title,
      level,
      levelLabel,
      author: cleanSingleLine(raw.author || raw.createdBy || raw.sender || '组织HRBP', 36, '组织HRBP'),
      createdAt: formatAnnouncementTimestamp(raw.createdAt ?? raw.created_at ?? Date.now()),
    };
  }

  function closeAnnouncementPopup(markCurrentSeen = true) {
    if (markCurrentSeen && activeAnnouncementId) {
      markAnnouncementSeen(activeAnnouncementId);
    }
    activeAnnouncementId = '';
    if (typeof document !== 'undefined') {
      const existing = document.getElementById('oasis-global-announcement-modal');
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    }
    if (announcementQueue.length > 0) {
      const nextAnn = announcementQueue.shift();
      if (nextAnn) showAnnouncementPopup(nextAnn, { force: true });
    }
  }

  function showAnnouncementPopup(rawAnn, opts = {}) {
    if (typeof document === 'undefined' || !document.body) return false;
    const ann = normalizeAnnouncementItem(rawAnn);
    if (!ann) return false;
    const seen = readSeenAnnouncementIds();
    if (!opts.force && seen.has(ann.id)) return false;

    if (activeAnnouncementId && activeAnnouncementId !== ann.id && !opts.replaceCurrent) {
      if (!announcementQueue.some(x => x.id === ann.id)) {
        announcementQueue.push(ann);
      }
      return true;
    }

    ensureHudCoopStyles();
    const prev = document.getElementById('oasis-global-announcement-modal');
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);

    activeAnnouncementId = ann.id;
    const modal = document.createElement('div');
    modal.id = 'oasis-global-announcement-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', '组织全服公告');
    modal.setAttribute('data-announcement-id', ann.id);

    modal.innerHTML = `
      <div class="oasis-ann-card level-${esc(ann.level)}">
        <div class="oasis-ann-head">
          <div style="display:inline-flex;align-items:center;gap:8px">
            <b style="font-size:15px;color:#1E1B18">📢 组织全服公告</b>
            <span class="oasis-ann-badge level-${esc(ann.level)}">${esc(ann.levelLabel)}</span>
          </div>
          <span style="font-size:11.5px;color:#574B3F;font-weight:700">${esc(ann.author)} · ${esc(ann.createdAt)}</span>
        </div>
        <div class="oasis-ann-title">${esc(ann.title)}</div>
        <div class="oasis-ann-body">${esc(ann.body)}</div>
        <div class="oasis-ann-foot">
          <span style="font-size:11.5px;color:#574B3F">关闭后不再重复弹出本条公告</span>
          <button type="button" class="oasis-ann-ok-btn" id="oasis-ann-ack-btn">我知道了</button>
        </div>
      </div>
    `;

    const ackBtn = modal.querySelector('#oasis-ann-ack-btn');
    if (ackBtn) {
      ackBtn.addEventListener('click', () => closeAnnouncementPopup(true));
    }
    modal.addEventListener('click', ev => {
      if (ev.target === modal) closeAnnouncementPopup(true);
    });

    document.body.appendChild(modal);
    playSocialSfx('reward');
    return true;
  }

  function enqueueAnnouncements(rawList) {
    if (!Array.isArray(rawList) || rawList.length === 0) return 0;
    const seen = readSeenAnnouncementIds();
    let shownOrQueued = 0;
    rawList.forEach(item => {
      const ann = normalizeAnnouncementItem(item);
      if (!ann || seen.has(ann.id)) return;
      if (activeAnnouncementId === ann.id) return;
      if (!activeAnnouncementId) {
        if (showAnnouncementPopup(ann, { force: true })) shownOrQueued += 1;
      } else if (!announcementQueue.some(x => x.id === ann.id)) {
        announcementQueue.push(ann);
        shownOrQueued += 1;
      }
    });
    return shownOrQueued;
  }

  async function checkLatestAnnouncementsOnce(opts = {}) {
    if (!opts.force && announcementsBootChecked) return [];
    if (!canUseBackendApi() || typeof global.fetch !== 'function') return [];
    announcementsBootChecked = true;
    let ctrl = null;
    let timer = null;
    try {
      if (typeof AbortController === 'function') {
        ctrl = new AbortController();
        timer = setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 2500);
      }
      const res = await global.fetch(buildApiUrl('/api/oasis/announcements'), {
        method: 'GET',
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      if (timer) clearTimeout(timer);
      if (!res || !res.ok) return [];
      const ct = (res.headers && res.headers.get('content-type')) || '';
      if (ct && !/json/i.test(ct)) return [];
      const data = await res.json();
      const rawList = Array.isArray(data)
        ? data
        : (Array.isArray(data?.announcements) ? data.announcements : (Array.isArray(data?.items) ? data.items : []));
      if (rawList.length > 0) {
        // Show most recent unseen active announcement(s)
        enqueueAnnouncements(rawList.slice(0, 3));
      }
      return rawList;
    } catch (_) {
      if (timer) clearTimeout(timer);
      return [];
    }
  }

  // --------------------------------------------------------------------------
  // 17. Lifecycle Bootstrapping & Public Contract Export
  // --------------------------------------------------------------------------
  function startSyncLoops() {
    if (loopsStarted) return LiveCoop;
    loopsStarted = true;

    hydrateLocalSocialCache();
    initBroadcastChannel();
    tryBindDioramaEvents();

    if (!listenersBound && !bindRetryTimer) {
      let attempts = 0;
      bindRetryTimer = unrefTimer(setInterval(() => {
        attempts += 1;
        if (tryBindDioramaEvents() || attempts > 40) {
          clearInterval(bindRetryTimer);
          bindRetryTimer = null;
        }
      }, 250));
    }

    sendHeartbeat('boot', { force: true });
    connectSseStream();
    scheduleNextJitteredHeartbeat();
    scheduleNextWalkTick();
    if (canUseBackendApi()) {
      unrefTimer(setTimeout(() => {
        try { checkLatestAnnouncementsOnce(); } catch (_) {}
      }, 1200));
    }

    // Fast 110ms cross-tab BroadcastChannel walk mirror for zero-latency multi-tab movement
    if (!walkWatchTimer) {
      walkWatchTimer = unrefTimer(setInterval(() => {
        const now = Date.now();
        if (now - lastBcWalkSentAt < BC_WALK_THROTTLE_MS) return;
        const { x, y } = getLocalPlayerCoords();
        const petState = buildMyPetStatePayload();
        const playerMoved = Math.abs(x - lastSentWalkX) > 0.0015 || Math.abs(y - lastSentWalkY) > 0.0015;
        const petMoved = Boolean(
          petState && Math.hypot(petState.x - lastSentPetX, petState.y - lastSentPetY) >= 0.012
        );
        if (playerMoved || petMoved) {
          lastBcWalkSentAt = now;
          broadcastMessage({
            type: 'walk_tick',
            senderId: myPeerId,
            reason: 'walk',
            peer: buildLocalPresencePayload(),
            requestReply: false,
          });
        }
      }, 110));
    }

    if (global.addEventListener) {
      global.addEventListener('pagehide', () => {
        disconnectSseStream();
        broadcastMessage({ type: 'leave', senderId: myPeerId });
      });
      global.addEventListener('beforeunload', () => {
        disconnectSseStream();
        broadcastMessage({ type: 'leave', senderId: myPeerId });
      });
    }

    return LiveCoop;
  }

  function getAllLivePeers() {
    pruneStalePeers();
    return Array.from(peersById.values()).map(p => ({ ...p, isFriend: isLiveFriend(p.peerId) }));
  }

  function getSharedWorks() {
    return sharedWorksList.map(w => ({ ...w }));
  }

  function getRecentRaidEvents() {
    return raidEventsList.map(e => ({ ...e }));
  }

  function getOnlineCount() {
    pruneStalePeers();
    return Math.max(peersById.size + 1, backendConnected ? serverOnlineCount : 1);
  }

  function clearPeers() {
    peersById.clear();
    serverOnlineCount = 1;
    updateHudOnlineIndicator();
  }

  const LiveCoop = {
    VERSION: '28.0.0-smooth-60fps-coop',
    CHANNEL_NAME,
    MAX_PEERS,
    esc,
    init: startSyncLoops,
    getPeerId: () => myPeerId,
    getMyPeerId: () => myPeerId,
    getMyAnonName,
    getMyDeptId,
    getMyDeptName,
    formatPeerDisplayName,
    shortOwnerTag,
    projectWorldToScreen,
    isBackendConnected: () => backendConnected,
    isSseConnected: () => sseConnected,
    connectSseStream,
    disconnectSseStream,
    getOnlineCount,
    getAllLivePeers,
    getOnlinePeersAll,
    getLivePeersForMap,
    getLivePeerPetsForMap,
    stepPeerPetInterpolation,
    buildMyPetStatePayload,
    findLivePeerNear,
    findLivePeerAtClient,
    getOccupiedDeskIndicesInStudio,
    drawLivePeersOnCanvas,
    getLastLodStats: () => ({ ...lastCrowdLodStats }),
    // Shared 16-Plot Garden
    publishGardenPadUpdate,
    applySharedPadsToLocalState,
    getSharedPads,
    hasMyPlantedWork,
    // Mutual Live Friends, Request Approval, Actions, Bubbles & Real-Time Pop-Out Chat
    isLiveFriend,
    getLiveFriends,
    addLiveFriend,
    respondFriendRequest,
    inviteFriendToPizzaTeam,
    visitFriendNeighborFarm,
    getPendingIncomingRequests,
    isOutgoingRequestPending,
    ingestIncomingFriendRequest,
    sendPeerAction,
    sendFriendChat,
    getFriendChatHistory,
    getUnreadChatCount: () => unreadChatCount,
    getUnreadCountForPeer: (peerId) => unreadByPeer.get(normalizePeerIdInput(peerId)) || 0,
    setPeerOverheadBubble,
    openFriendChatToast,
    closeFriendChatToast,
    openLivePeerInteractModal,
    closeLivePeerInteractModal,
    leadToLivePeer,
    renderLiveFriendsSectionHtml,
    // Shared Works & Raids
    getSharedWorks,
    getRecentRaidEvents,
    publishSharedWork,
    publishRaidEvent,
    recordWorkDownload,
    // Global Announcements
    showAnnouncementPopup,
    closeAnnouncementPopup,
    checkAnnouncements: checkLatestAnnouncementsOnce,
    // Sync & Lifecycle
    fetchSnapshot,
    applyServerSnapshot,
    ingestSnapshot: applyServerSnapshot,
    upsertPeer: (rawPeer, opts) => upsertRemotePeer(rawPeer, opts),
    clearPeers,
    sendWalkTick: (reason) => sendWalkTick(reason || 'manual_walk_tick', { force: true }),
    sendHeartbeat: (reason) => sendHeartbeat(reason || 'manual', { force: true }),
    syncNow: (reason) => {
      sendWalkTick(reason || 'manual', { force: true });
      return sendHeartbeat(reason || 'manual', { force: true });
    },
    updateHudOnlineIndicator,
    canUseBackendApi,
    buildApiUrl,
    resolveConfiguredApiBase,
    isStaticHostingDomain,
    isStaticOfflineMode: () => !canUseBackendApi(),
    getSyncLatencyStats: () => ({
      walkTickMovingMs: WALK_TICK_MOVING_MS,
      walkTickSameMapIdleMs: WALK_TICK_SAME_MAP_IDLE_MS,
      bcWalkThrottleMs: BC_WALK_THROTTLE_MS,
      sseConnected,
      broadcastChannelActive: Boolean(bcChannel),
      cloudSyncTelemetry: global.__OASIS_SYNC_TELEMETRY__ || null,
      supportedMaps: Object.keys(MAP_BOUNDS),
    }),
    getDiagnostics: () => ({
      peerId: myPeerId,
      maxPeers: MAX_PEERS,
      lastHeartbeatJitterMs: lastJitterDelayMs,
      lastWalkTickIntervalMs,
      walkTickMovingMs: WALK_TICK_MOVING_MS,
      bcWalkThrottleMs: BC_WALK_THROTTLE_MS,
      supportedMaps: Object.keys(MAP_BOUNDS),
      treeVersion: lastKnownTreeVersion,
      backendConnected,
      sseConnected,
      staticOfflineMode: !canUseBackendApi(),
      apiBase: resolveConfiguredApiBase(),
      lastSseEventId,
      broadcastChannelActive: Boolean(bcChannel),
      livePeerCount: peersById.size,
      liveFriendCount: liveFriendsMap.size,
      unreadChatCount,
      onlineCount: getOnlineCount(),
      officeZone: getActiveOfficeZone(),
      sharedWorkCount: sharedWorksList.length,
      raidEventCount: raidEventsList.length,
      lod: { ...lastCrowdLodStats },
    }),
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.LiveCoop = LiveCoop;
  global.OasisCoop = LiveCoop;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register('LiveCoop', LiveCoop); } catch (_) {}
  }

  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      updateHudOnlineIndicator();
      startSyncLoops();
    }, { once: true });
  } else {
    startSyncLoops();
  }
})(typeof window !== 'undefined' ? window : globalThis);
