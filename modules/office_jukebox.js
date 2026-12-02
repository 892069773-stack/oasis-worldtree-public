/**
 * modules/office_jukebox.js — Big Screen Shared Office Jukebox & Cozy Lo-Fi Radio
 * Namespace: `window.OasisModules.OfficeJukebox`
 *
 * Features:
 * - Subtle bottom-left mini music bar (non-colliding with bottom nav, keyhint & xiaodu tracker; collapsible)
 * - Full shared modal: 「🎵 绿洲大屏点歌台 · 全员排队点歌」
 * - Live SSE sync via `applyServerState(payload)` + `GET /api/oasis/jukebox` hydration + offline/Surge local fallback
 * - 12 Curated Quick-Pick Tracks (real NetEase Song IDs & QQ Music metadata + Lo-Fi presets)
 * - Smart Custom Song Request Form with automatic NetEase / QQ Music URL parser
 * - Shared Live Queue sorted by upvotes (👍 顶歌 +1) & FIFO, Track Skip (⏭ 切到下一首)
 * - Native App Launchers (`orpheus://song/<id>` & `qqmusicmac://` + safe HTTPS web fallback)
 * - Toggleable Official NetEase Cloud Music Outer Player iframe (`music.163.com/outchain/player`)
 * - Zero-DRM Web Audio Cozy Office Lo-Fi / Rhodes Piano Radio with soft vinyl/rain ambience
 * - Big-Screen Host Mac Auto-Handoff (`POST /api/oasis/jukebox/host_open` on localhost / 127.0.0.1)
 * - Strict XSS escaping (`esc()`), solid opaque dark-emerald styling, self-injected `<style id="oasis-jukebox-style">`
 */
(function (global) {
  'use strict';

  const MODULE_VERSION = '31.0.0';
  const STYLE_ID = 'oasis-jukebox-style';
  const MINIBAR_ID = 'oasis-jukebox-minibar';
  const MODAL_OVERLAY_ID = 'oasis-jukebox-modal-overlay';

  const LOCAL_QUEUE_STORAGE_KEY = 'oasis_jukebox_local_v1';
  const HOST_HANDOFF_STORAGE_KEY = 'oasis_jukebox_host_handoff_v1';
  const MINIBAR_COLLAPSED_KEY = 'oasis_jukebox_mini_collapsed_v1';
  const UPVOTED_IDS_STORAGE_KEY = 'oasis_jukebox_upvoted_v1';

  const FETCH_TIMEOUT_MS = 3500;

  // 12 Curated Quick-Pick Tracks (real NetEase IDs & QQ Music search metadata)
  const CURATED_LIBRARY = Object.freeze([
    {
      id: 'lib_qingtian',
      title: '晴天',
      artist: '周杰伦',
      category: '华语经典',
      platform: 'netease',
      neteaseId: '186016',
      qqQuery: '晴天 周杰伦',
      durationSec: 269,
      mood: '阳光怀旧 · 办公大厅合唱神曲',
    },
    {
      id: 'lib_daoxiang',
      title: '稻香',
      artist: '周杰伦',
      category: '华语经典',
      platform: 'netease',
      neteaseId: '185924',
      qqQuery: '稻香 周杰伦',
      durationSec: 223,
      mood: '元气治愈 · 赶走周一困意',
    },
    {
      id: 'lib_jiangnan',
      title: '江南',
      artist: '林俊杰',
      category: '华语经典',
      platform: 'netease',
      neteaseId: '108242',
      qqQuery: '江南 林俊杰',
      durationSec: 267,
      mood: '细腻抒情 · 丝滑流畅写代码',
    },
    {
      id: 'lib_guyongzhe',
      title: '孤勇者',
      artist: '陈奕迅',
      category: '提神治愈',
      platform: 'netease',
      neteaseId: '1901371647',
      qqQuery: '孤勇者 陈奕迅',
      durationSec: 256,
      mood: '热血冲刺 · 上线发布前必点',
    },
    {
      id: 'lib_zhizu',
      title: '知足',
      artist: '五月天',
      category: '提神治愈',
      platform: 'netease',
      neteaseId: '386538',
      qqQuery: '知足 五月天',
      durationSec: 256,
      mood: '温柔舒缓 · 下午茶放松时光',
    },
    {
      id: 'lib_magic_potion',
      title: '给你一瓶魔法药水',
      artist: '告五人',
      category: '提神治愈',
      platform: 'netease',
      neteaseId: '1969519579',
      qqQuery: '给你一瓶魔法药水 告五人',
      durationSec: 262,
      mood: '轻快浪漫 · 午后满血复活',
    },
    {
      id: 'lib_hsr_feathers',
      title: '希望有羽毛和翅膀 (Hope Is the Thing With Feathers)',
      artist: 'HOYO-MiX / 知更鸟',
      category: '二次元 OST',
      platform: 'netease',
      neteaseId: '2155422573',
      qqQuery: '希望有羽毛和翅膀 HOYO-MiX',
      durationSec: 220,
      mood: '星穹铁道 · 燃向励志全场起立',
    },
    {
      id: 'lib_hsr_heart',
      title: '使一颗心免于哀伤 (If I Can Stop One Heart From Breaking)',
      artist: 'HOYO-MiX / 知更鸟',
      category: '二次元 OST',
      platform: 'netease',
      neteaseId: '2124385868',
      qqQuery: '使一颗心免于哀伤 HOYO-MiX',
      durationSec: 205,
      mood: '星穹铁道 · 温暖星夜治愈系',
    },
    {
      id: 'lib_genshin_liyue',
      title: '璃月 Liyue',
      artist: '陈致逸 / HOYO-MiX',
      category: '二次元 OST',
      platform: 'netease',
      neteaseId: '1492276411',
      qqQuery: '璃月 陈致逸 HOYO-MiX',
      durationSec: 274,
      mood: '原神 OST · 宏阔国风交响伴奏',
    },
    {
      id: 'lib_genshin_vaguelette',
      title: '轻涟 La vaguelette',
      artist: 'HOYO-MiX / 尚雯婕',
      category: '二次元 OST',
      platform: 'netease',
      neteaseId: '2097486090',
      qqQuery: '轻涟 La vaguelette HOYO-MiX',
      durationSec: 170,
      mood: '原神 OST · 优雅法式华尔兹',
    },
    {
      id: 'lib_lofi_sunny',
      title: '午后窗台 · 柔光键盘 (Rhodes Lo-Fi)',
      artist: 'Oasis Lo-Fi Studio',
      category: '专注轻音乐',
      platform: 'lofi',
      neteaseId: '',
      qqQuery: 'Lo-Fi Rhodes Chill Study',
      lofiPreset: 'sunny',
      durationSec: 240,
      mood: '内置零版权网页轻音乐 · 暖阳电钢',
    },
    {
      id: 'lib_lofi_rain',
      title: '细雨绿洲 · 深夜心流 (Rainy Lo-Fi)',
      artist: 'Oasis Lo-Fi Studio',
      category: '专注轻音乐',
      platform: 'lofi',
      neteaseId: '',
      qqQuery: 'Rainy Night Lo-Fi Piano',
      lofiPreset: 'rainy',
      durationSec: 240,
      mood: '内置零版权网页轻音乐 · 柔和雨声',
    },
  ]);

  const PLATFORM_META = Object.freeze({
    stream:  { id: 'stream',  label: '大厅同步流', badge: '🎵 同步广播', color: '#166534', bg: '#DCFCE7' },
    local:   { id: 'local',   label: '本地上传',   badge: '📤 同事上传', color: '#92400E', bg: '#FEF3C7' },
    netease: { id: 'netease', label: '网易云音乐', badge: '🔴 网易云',   color: '#991B1B', bg: '#FEE2E2' },
    qq:      { id: 'qq',      label: 'QQ音乐',     badge: '💚 QQ音乐',   color: '#166534', bg: '#DCFCE7' },
    lofi:    { id: 'lofi',    label: '内置轻音乐', badge: '🎹 轻音乐',   color: '#92400E', bg: '#FEF3C7' },
  });

  // Module state
  let initialized = false;
  let serverConnected = false;
  let activeTab = 'queue'; // 'queue' | 'search' | 'library' | 'request'
  let libraryCategory = '全部';
  let showNeteaseEmbed = false;
  let minibarCollapsed = false;
  let hostAutoHandoff = false;
  let hostStatusText = '';
  let lastHostOpenedTrackId = '';
  let toastText = '';
  let toastTimer = null;
  let tickInterval = null;
  let escBound = false;
  let serverClockOffsetMs = 0;

  // Live Search & Local Upload state
  let searchQuery = '';
  let searchLoading = false;
  let searchSource = '';
  let searchResults = [];
  let searchHasRun = false;
  let uploadBusy = false;
  let uploadHint = '';

  const upvotedIds = new Set();

  let state = {
    current: null,
    queue: [],
    history: [],
    updatedAt: Date.now(),
  };

  // ---------------------------------------------------------------------------
  // Security & Environment Utilities
  // ---------------------------------------------------------------------------
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHttpUrl(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      if (u.protocol === 'https:' || u.protocol === 'http:') return u.href;
    } catch (_) {}
    return '';
  }

  function normalizeApiBaseCandidate(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    if (!/^https?:\/\/[^/\s]+/i.test(s) && !s.startsWith('/')) return '';
    return s.replace(/\/+$/, '');
  }

  function resolveApiBase() {
    const direct = normalizeApiBaseCandidate(global.__OASIS_API_BASE__);
    if (direct) return direct;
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

  function isLocalHostEnv() {
    try {
      const h = String((global.location && global.location.hostname) || '').trim().toLowerCase();
      return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
    } catch (_) {
      return false;
    }
  }

  function canUseBackendApi() {
    if (typeof global.fetch !== 'function' || !global.location) return false;
    if (global.location.protocol === 'file:') return false;
    const h = String(global.location.hostname || '').trim();
    const isStatic = /\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(h);
    if (isStatic && !resolveApiBase()) return false;
    return true;
  }

  function buildApiUrl(path) {
    const rawPath = String(path || '');
    if (/^https?:\/\//i.test(rawPath)) return rawPath;
    const base = resolveApiBase();
    if (!base) return rawPath;
    return `${base}${rawPath.startsWith('/') ? rawPath : '/' + rawPath}`;
  }

  async function requestJsonSafe(path, fetchOpts = {}) {
    if (!canUseBackendApi()) return null;
    const Ctrl = global.AbortController;
    const controller = Ctrl ? new Ctrl() : null;
    const timer = controller
      ? setTimeout(() => { try { controller.abort(); } catch (_) {} }, FETCH_TIMEOUT_MS)
      : null;

    try {
      const res = await global.fetch(buildApiUrl(path), {
        ...fetchOpts,
        cache: 'no-store',
        signal: controller ? controller.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      serverConnected = true;
      return data;
    } catch (_) {
      if (timer) clearTimeout(timer);
      return null;
    }
  }

  function isAudioMuted() {
    try {
      if (global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function') {
        return Boolean(global.DioramaState.isAudioMuted());
      }
    } catch (_) {}
    return false;
  }

  function getCurrentUserInfo() {
    let nickname = '绿洲打工人';
    let dept = '星穹绿洲';
    try {
      const st = global.DioramaState;
      if (st) {
        const raw = st.raw || st.state || {};
        if (raw.player && raw.player.nickname) nickname = String(raw.player.nickname);
        else if (raw.nickname) nickname = String(raw.nickname);
        if (typeof st.getMyDeptName === 'function') dept = String(st.getMyDeptName() || dept);
      }
      if (nickname === '绿洲打工人' && typeof document !== 'undefined') {
        const domAnon = document.getElementById('hud-anon');
        if (domAnon && domAnon.textContent && domAnon.textContent.trim()) {
          nickname = domAnon.textContent.trim();
        }
      }
    } catch (_) {}
    return { nickname: nickname.slice(0, 28), dept: dept.slice(0, 24) };
  }

  function formatSec(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // ---------------------------------------------------------------------------
  // Smart Music Link Parser (NetEase Cloud Music + QQ Music)
  // ---------------------------------------------------------------------------
  function parseMusicLink(rawInput) {
    const raw = String(rawInput || '').trim();
    if (!raw) return { ok: false, platform: '', neteaseId: '', qqUrl: '', label: '' };

    // 1. NetEase Cloud Music URL or id=...
    const neMatch = raw.match(/music\.163\.com\/(?:#\/|m\/)?song\?[^#\s]*\bid=(\d{4,14})/i)
      || raw.match(/orpheus:\/\/song\/(\d{4,14})/i)
      || raw.match(/^id=(\d{4,14})$/i);
    if (neMatch && neMatch[1]) {
      return {
        ok: true,
        platform: 'netease',
        neteaseId: neMatch[1],
        qqUrl: '',
        label: `已自动识别网易云歌曲 ID：${neMatch[1]}`,
      };
    }

    // 2. QQ Music URL
    const qqUrlCandidate = safeHttpUrl(raw);
    if (qqUrlCandidate && /(?:^|\.)y\.qq\.com$/i.test(new URL(qqUrlCandidate).hostname)) {
      return {
        ok: true,
        platform: 'qq',
        neteaseId: '',
        qqUrl: qqUrlCandidate,
        label: '已自动识别 QQ 音乐直达链接',
      };
    }

    // 3. Fallback: check if a URL was pasted inside share text (e.g. NetEase / QQ mobile share copy)
    const embeddedUrlMatch = raw.match(/https?:\/\/[^\s"'<>]+/i);
    if (embeddedUrlMatch) {
      const embedded = embeddedUrlMatch[0];
      const innerNe = embedded.match(/music\.163\.com\/(?:#\/|m\/)?song\?[^#\s]*\bid=(\d{4,14})/i);
      if (innerNe && innerNe[1]) {
        return {
          ok: true,
          platform: 'netease',
          neteaseId: innerNe[1],
          qqUrl: '',
          label: `已从分享文案提取网易云 ID：${innerNe[1]}`,
        };
      }
      const validEmb = safeHttpUrl(embedded);
      if (validEmb && /(?:^|\.)y\.qq\.com$/i.test(new URL(validEmb).hostname)) {
        return {
          ok: true,
          platform: 'qq',
          neteaseId: '',
          qqUrl: validEmb,
          label: '已从分享文案提取 QQ 音乐链接',
        };
      }
    }

    return { ok: false, platform: '', neteaseId: '', qqUrl: '', label: '' };
  }

  function normalizeEpochMs(val, fallbackMs = 0) {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return fallbackMs;
    return n < 1e11 ? Math.round(n * 1000) : Math.round(n);
  }

  function resolvePlayableAudioSrc(track) {
    if (!track || typeof track !== 'object') return '';
    const proxy = String(track.proxyUrl || '').trim();
    if (proxy) {
      if (proxy.startsWith('/api/oasis/jukebox/')) return buildApiUrl(proxy);
      if (/^https?:\/\//i.test(proxy)) return proxy;
    }
    const raw = String(track.audioUrl || '').trim();
    if (!raw) return '';
    if (raw.startsWith('/api/oasis/jukebox/local_audio/')) return buildApiUrl(raw);
    if (raw.startsWith('/data/jukebox_audio/')) {
      const fname = raw.split('/').pop();
      return fname ? buildApiUrl(`/api/oasis/jukebox/local_audio/${encodeURIComponent(fname)}`) : '';
    }
    if (/^https?:\/\//i.test(raw)) {
      if (canUseBackendApi()) {
        return buildApiUrl(`/api/oasis/jukebox/audio_proxy?url=${encodeURIComponent(raw)}`);
      }
      return raw;
    }
    return '';
  }

  // ---------------------------------------------------------------------------
  // Track Normalization & Queue Sorting
  // ---------------------------------------------------------------------------
  function normalizeTrack(raw, fallbackIdx = 0) {
    if (!raw || typeof raw !== 'object') return null;
    const title = String(raw.title || raw.name || raw.songName || '').trim().slice(0, 80);
    if (!title) return null;

    let platform = String(raw.platform || raw.source || '').toLowerCase().trim();
    const neteaseId = String(raw.neteaseId || raw.netease_id || '').replace(/[^\d]/g, '').slice(0, 16);
    const qqUrl = safeHttpUrl(raw.qqUrl || raw.qq_url || '');
    const rawAudio = String(raw.audioUrl || raw.audio_url || '').trim().slice(0, 960);
    const rawProxy = String(raw.proxyUrl || raw.proxy_url || '').trim().slice(0, 1200);
    const coverUrl = safeHttpUrl(raw.coverUrl || raw.cover_url || '');

    if (!['stream', 'local', 'netease', 'qq', 'lofi'].includes(platform)) {
      if (rawAudio.startsWith('/api/oasis/jukebox/local_audio/')) platform = 'local';
      else if (rawAudio || rawProxy) platform = 'stream';
      else if (neteaseId) platform = 'netease';
      else if (qqUrl) platform = 'qq';
      else platform = 'stream';
    }

    const durationSec = Math.max(10, Math.min(3600, Math.floor(Number(raw.durationSec || raw.duration || (rawAudio ? 30 : 225)) || 30)));
    const createdAt = normalizeEpochMs(raw.createdAt || raw.created_at || raw.requestedAt, Date.now() + fallbackIdx);
    const startedAt = normalizeEpochMs(raw.startedAt || raw.started_at, 0);

    return {
      id: String(raw.id || raw.trackId || `trk_${Date.now()}_${fallbackIdx}_${Math.random().toString(36).slice(2, 6)}`).slice(0, 64),
      title,
      artist: String(raw.artist || raw.singer || '群星').trim().slice(0, 56) || '群星',
      note: String(raw.note || raw.dedication || raw.message || '').trim().slice(0, 140),
      platform,
      neteaseId,
      qqUrl,
      audioUrl: rawAudio,
      proxyUrl: rawProxy,
      coverUrl,
      qqQuery: String(raw.qqQuery || `${title} ${raw.artist || ''}`).trim().slice(0, 96),
      lofiPreset: raw.lofiPreset === 'rainy' ? 'rainy' : 'sunny',
      requester: String(raw.requester || raw.requestedBy || raw.nickname || '绿洲伙伴').trim().slice(0, 32),
      requesterDept: String(raw.requesterDept || raw.dept || '').trim().slice(0, 28),
      votes: Math.max(0, Math.floor(Number(raw.votes || raw.upvotes || 0))),
      durationSec,
      createdAt,
      startedAt,
    };
  }

  function sortQueueInPlace(list) {
    list.sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.createdAt - b.createdAt;
    });
    return list;
  }

  function createDefaultLocalState() {
    const now = Date.now();
    const t0 = normalizeTrack({
      ...CURATED_LIBRARY[0],
      id: 'seed_qingtian',
      requester: '绿洲小度DJ',
      requesterDept: '星穹大厅',
      note: '早安绿洲！欢迎全员在右侧点歌台排队点歌，点赞多的歌曲自动插队播放哦 ✨',
      votes: 3,
      createdAt: now - 60000,
      startedAt: now - 18000,
    }, 0);
    const t1 = normalizeTrack({
      ...CURATED_LIBRARY[6],
      id: 'seed_hsr_feathers',
      requester: '智能体组 · 摸鱼侠',
      requesterDept: '智能体组',
      note: '祝大家今天需求一次过，Bug 全自动消失！',
      votes: 2,
      createdAt: now - 40000,
    }, 1);
    const t2 = normalizeTrack({
      ...CURATED_LIBRARY[10],
      id: 'seed_lofi_sunny',
      requester: '世界树守护灵',
      requesterDept: '研发工坊',
      note: '需要心流专注的同学可以打开底部「网页轻音乐伴奏」🎹',
      votes: 1,
      createdAt: now - 20000,
    }, 2);
    return {
      current: t0,
      queue: [t1, t2],
      history: [],
      updatedAt: now,
    };
  }

  function persistLocalState() {
    try {
      if (!global.localStorage) return;
      global.localStorage.setItem(LOCAL_QUEUE_STORAGE_KEY, JSON.stringify({
        current: state.current,
        queue: state.queue.slice(0, 40),
        updatedAt: state.updatedAt,
      }));
    } catch (_) {}
  }

  function loadLocalState() {
    try {
      if (global.localStorage) {
        const raw = global.localStorage.getItem(LOCAL_QUEUE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const cur = normalizeTrack(parsed && parsed.current, 0);
          const q = Array.isArray(parsed && parsed.queue)
            ? parsed.queue.map((x, i) => normalizeTrack(x, i + 1)).filter(Boolean)
            : [];
          if (cur || q.length > 0) {
            state = {
              current: cur || q.shift() || null,
              queue: sortQueueInPlace(q),
              history: [],
              updatedAt: Number(parsed.updatedAt) || Date.now(),
            };
            if (state.current && !state.current.startedAt) state.current.startedAt = Date.now();
            return;
          }
        }
      }
    } catch (_) {}
    state = createDefaultLocalState();
  }

  function loadPersistedPreferences() {
    try {
      if (!global.localStorage) return;
      hostAutoHandoff = isLocalHostEnv() && global.localStorage.getItem(HOST_HANDOFF_STORAGE_KEY) === '1';
      minibarCollapsed = global.localStorage.getItem(MINIBAR_COLLAPSED_KEY) === '1';
      const upRaw = global.localStorage.getItem(UPVOTED_IDS_STORAGE_KEY);
      if (upRaw) {
        const arr = JSON.parse(upRaw);
        if (Array.isArray(arr)) arr.slice(-80).forEach(id => upvotedIds.add(String(id)));
      }
    } catch (_) {}
  }

  function saveUpvotedIds() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(UPVOTED_IDS_STORAGE_KEY, JSON.stringify(Array.from(upvotedIds).slice(-80)));
      }
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // Built-in Zero-DRM Web Audio Cozy Office Lo-Fi / Rhodes Piano Radio
  // ---------------------------------------------------------------------------
  const LofiRadio = (function () {
    let playing = false;
    let mood = 'sunny'; // 'sunny' | 'rainy'
    let volume = 0.28;
    let ctx = null;
    let masterGain = null;
    let noiseNode = null;
    let noiseGain = null;
    let stepTimer = null;
    let chordIdx = 0;

    // Warm Jazz-LoFi electric piano voicings (frequencies in Hz)
    const PROGRESSIONS = {
      sunny: [
        [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
        [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
        [293.66, 349.23, 440.00, 523.25, 659.25], // Dm9
        [196.00, 246.94, 329.63, 349.23, 440.00], // G13
      ],
      rainy: [
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9
        [164.81, 196.00, 246.94, 293.66, 392.00], // Em7
        [146.83, 220.00, 261.63, 329.63, 349.23], // Dm9
        [130.81, 196.00, 246.94, 293.66, 329.63], // Cmaj9
      ],
    };

    const PENTATONIC_TOP = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

    function ensureAudio() {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = volume;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        try { ctx.resume().catch(() => {}); } catch (_) {}
      }
      return ctx;
    }

    function startAmbienceBed(audioCtx) {
      if (noiseNode) return;
      const sampleRate = audioCtx.sampleRate || 44100;
      const length = sampleRate * 3;
      const buf = audioCtx.createBuffer(1, length, sampleRate);
      const data = buf.getChannelData(0);
      // Warm pink-ish noise (soft vinyl crackle / distant rain)
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        let sample = (b0 + b1 + b2 + white * 0.015) * 0.25;
        if (Math.random() < 0.00025) sample += (Math.random() - 0.5) * 0.14; // gentle vinyl dust
        data[i] = sample;
      }

      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = mood === 'rainy' ? 1150 : 780;
      filter.Q.value = 0.7;

      const g = audioCtx.createGain();
      g.gain.value = mood === 'rainy' ? 0.085 : 0.038;

      src.connect(filter);
      filter.connect(g);
      g.connect(masterGain);
      src.start();

      noiseNode = src;
      noiseGain = g;
    }

    function stopAmbienceBed() {
      if (noiseNode) {
        try { noiseNode.stop(); noiseNode.disconnect(); } catch (_) {}
        noiseNode = null;
      }
      if (noiseGain) {
        try { noiseGain.disconnect(); } catch (_) {}
        noiseGain = null;
      }
    }

    function playRhodesNote(audioCtx, freq, delaySec, durSec, amp) {
      const t0 = audioCtx.currentTime + delaySec;
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t0);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      osc2.detune.setValueAtTime(3.5, t0);

      const overtoneGain = audioCtx.createGain();
      overtoneGain.gain.setValueAtTime(0.18, t0);
      overtoneGain.gain.exponentialRampToValueAtTime(0.01, t0 + Math.min(0.45, durSec * 0.4));

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, t0);
      filter.frequency.exponentialRampToValueAtTime(520, t0 + durSec);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(amp, t0 + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + durSec + 0.05);
      osc2.stop(t0 + durSec + 0.05);
    }

    function scheduleNextChord() {
      if (!playing) return;
      if (isAudioMuted()) {
        stepTimer = setTimeout(scheduleNextChord, 1200);
        return;
      }
      const audioCtx = ensureAudio();
      if (!audioCtx) return;

      const prog = PROGRESSIONS[mood] || PROGRESSIONS.sunny;
      const chord = prog[chordIdx % prog.length];
      chordIdx += 1;

      // Soft strummed Rhodes chord
      chord.forEach((freq, idx) => {
        playRhodesNote(audioCtx, freq, idx * 0.055, 2.75, idx === 0 ? 0.14 : 0.085);
      });

      // Warm sub-bass root pulse
      playRhodesNote(audioCtx, chord[0] * 0.5, 0.02, 2.4, 0.12);

      // Delicate improvisational melody bells on beat 2 & 3
      if (Math.random() < 0.78) {
        const m1 = PENTATONIC_TOP[Math.floor(Math.random() * PENTATONIC_TOP.length)];
        playRhodesNote(audioCtx, m1, 0.85, 1.35, 0.055);
      }
      if (Math.random() < 0.58) {
        const m2 = PENTATONIC_TOP[Math.floor(Math.random() * PENTATONIC_TOP.length)];
        playRhodesNote(audioCtx, m2, 1.65, 1.15, 0.048);
      }

      const tempoMs = mood === 'rainy' ? 2850 : 2500;
      stepTimer = setTimeout(scheduleNextChord, tempoMs);
    }

    function start(nextMood) {
      if (nextMood === 'sunny' || nextMood === 'rainy') mood = nextMood;
      const audioCtx = ensureAudio();
      if (!audioCtx) return false;
      playing = true;
      if (masterGain) masterGain.gain.value = volume;
      startAmbienceBed(audioCtx);
      if (stepTimer) clearTimeout(stepTimer);
      scheduleNextChord();
      return true;
    }

    function stop() {
      playing = false;
      if (stepTimer) {
        clearTimeout(stepTimer);
        stepTimer = null;
      }
      stopAmbienceBed();
    }

    function toggle() {
      if (playing) {
        stop();
        return false;
      }
      return start(mood);
    }

    function setMood(nextMood) {
      mood = nextMood === 'rainy' ? 'rainy' : 'sunny';
      if (playing && ctx) {
        stopAmbienceBed();
        startAmbienceBed(ctx);
      }
    }

    function setVolume(v) {
      volume = Math.max(0.02, Math.min(0.85, Number(v) || 0.28));
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
      }
    }

    return {
      start,
      stop,
      toggle,
      setMood,
      setVolume,
      isPlaying: () => playing,
      getMood: () => mood,
      getVolume: () => volume,
    };
  })();

  // ---------------------------------------------------------------------------
  // Real Synchronized Lobby Audio Broadcast Player (Single Shared `<audio>`)
  // Strict Audio Exclusivity: NEVER overlaps with LofiRadio!
  // ---------------------------------------------------------------------------
  const LobbyAudioPlayer = (function () {
    let audioEl = null;
    let currentTrackId = '';
    let currentSrc = '';
    let volume = 0.72;
    let broadcastEnabled = false;
    let autoplayBlocked = false;
    let isPlayingNow = false;
    let lastError = '';
    let pendingSeekSec = 0;

    function getServerNowMs() {
      return Date.now() + serverClockOffsetMs;
    }

    function ensureElement() {
      if (typeof document === 'undefined' || typeof global.Audio !== 'function') return null;
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.id = 'oasis-jukebox-sync-audio';
        audioEl.preload = 'auto';
        audioEl.crossOrigin = 'anonymous';
        audioEl.volume = volume;
        audioEl.style.display = 'none';

        audioEl.addEventListener('loadedmetadata', () => {
          if (pendingSeekSec > 0.3 && Number.isFinite(audioEl.duration) && audioEl.duration > 1) {
            const target = Math.min(Math.max(0, audioEl.duration - 0.5), pendingSeekSec);
            try { audioEl.currentTime = target; } catch (_) {}
          }
        });
        audioEl.addEventListener('playing', () => {
          isPlayingNow = true;
          autoplayBlocked = false;
          broadcastEnabled = true;
          lastError = '';
          // STRICT AUDIO EXCLUSIVITY: kill Lo-Fi synth immediately whenever real lobby audio plays!
          if (LofiRadio.isPlaying()) LofiRadio.stop();
          renderMinibar();
          renderModalIfOpen();
        });
        audioEl.addEventListener('pause', () => {
          isPlayingNow = false;
          renderMinibar();
          renderModalIfOpen();
        });
        audioEl.addEventListener('ended', () => {
          isPlayingNow = false;
          const cur = state.current;
          // Auto-advance when synced track finishes (if there is another queued track or local mode)
          if (cur && cur.id === currentTrackId) {
            if (state.queue.length > 0 || !serverConnected) {
              skipCurrent('auto_end').catch(() => {});
            } else {
              // Single song in lobby: replay smoothly so lobby isn't dead silent if broadcast is on
              try {
                audioEl.currentTime = 0;
                audioEl.play().catch(() => {});
              } catch (_) {}
            }
          }
        });
        audioEl.addEventListener('error', () => {
          isPlayingNow = false;
          lastError = '该曲目音频流暂不可用，可点切歌或搜歌点播其他曲目';
          renderMinibar();
          renderModalIfOpen();
        });
        if (document.body) document.body.appendChild(audioEl);
      }
      return audioEl;
    }

    function computeTargetOffsetSec(track) {
      if (!track || !track.startedAt) return 0;
      const elapsedSec = Math.max(0, (getServerNowMs() - track.startedAt) / 1000);
      const dur = Math.max(5, Number(track.durationSec) || 30);
      return elapsedSec >= dur ? (elapsedSec % dur) : elapsedSec;
    }

    function stopAudio(keepEnabledFlag = true) {
      if (audioEl) {
        try { audioEl.pause(); } catch (_) {}
      }
      isPlayingNow = false;
      if (!keepEnabledFlag) {
        broadcastEnabled = false;
        autoplayBlocked = false;
      }
    }

    function syncToTrack(track, opts = {}) {
      const forceUserGesture = Boolean(opts.fromUserGesture);
      const src = resolvePlayableAudioSrc(track);
      if (!track || !src || track.platform === 'lofi') {
        currentTrackId = track ? track.id : '';
        currentSrc = '';
        stopAudio(true);
        autoplayBlocked = false;
        return false;
      }

      const el = ensureElement();
      if (!el) return false;
      if (isAudioMuted() && !forceUserGesture) {
        stopAudio(true);
        return false;
      }

      const targetSec = computeTargetOffsetSec(track);
      const trackChanged = currentTrackId !== track.id || currentSrc !== src;
      currentTrackId = track.id;
      currentSrc = src;
      lastError = '';

      if (trackChanged) {
        pendingSeekSec = targetSec;
        try {
          el.src = src;
          el.load();
        } catch (_) {}
      } else if (Number.isFinite(el.duration) && el.duration > 1) {
        const drift = Math.abs((el.currentTime || 0) - targetSec);
        if (drift > 2.4 && targetSec < el.duration - 1) {
          try { el.currentTime = targetSec; } catch (_) {}
        }
      }

      el.volume = volume;

      // Only attempt auto-play if user unlocked broadcast OR this is a fresh attempt on a playable track
      if (!forceUserGesture && !broadcastEnabled && autoplayBlocked) {
        return false;
      }

      // STRICT EXCLUSIVITY: stop Lo-Fi synth BEFORE playing real synced audio
      if (LofiRadio.isPlaying()) LofiRadio.stop();

      try {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            broadcastEnabled = true;
            autoplayBlocked = false;
            isPlayingNow = true;
            if (LofiRadio.isPlaying()) LofiRadio.stop();
            if (Number.isFinite(el.duration) && el.duration > 1 && Math.abs((el.currentTime || 0) - targetSec) > 1.8) {
              try { el.currentTime = Math.min(el.duration - 0.5, targetSec); } catch (_) {}
            }
            renderMinibar();
            renderModalIfOpen();
          }).catch(() => {
            isPlayingNow = false;
            autoplayBlocked = true;
            renderMinibar();
            renderModalIfOpen();
          });
        }
      } catch (_) {
        autoplayBlocked = true;
        isPlayingNow = false;
        renderMinibar();
      }
      return true;
    }

    function unlockAndPlayCurrent() {
      broadcastEnabled = true;
      autoplayBlocked = false;
      // STRICT EXCLUSIVITY: stop Lo-Fi before playing real broadcast
      if (LofiRadio.isPlaying()) LofiRadio.stop();
      if (state.current && resolvePlayableAudioSrc(state.current)) {
        syncToTrack(state.current, { fromUserGesture: true });
        showToast(`🔊 大厅同步广播已开启！正在全厅同步播放《${state.current.title}》`);
      } else {
        showToast('🔊 大厅广播已就绪！快去「搜歌点播」点一首全厅同事同步听的歌吧～');
      }
      renderMinibar();
      renderModalIfOpen();
    }

    function toggleBroadcastMute() {
      if (isPlayingNow) {
        stopAudio(false);
        showToast('🔇 已静音大厅广播（随时可再点开启同步收听）');
      } else {
        unlockAndPlayCurrent();
      }
      renderMinibar();
      renderModalIfOpen();
      return isPlayingNow;
    }

    function setVolume(v) {
      volume = Math.max(0.02, Math.min(1, Number(v) || 0.72));
      if (audioEl) audioEl.volume = volume;
    }

    return {
      syncToTrack,
      unlockAndPlayCurrent,
      toggleBroadcastMute,
      pauseForLofi: () => stopAudio(false),
      setVolume,
      getVolume: () => volume,
      isPlaying: () => isPlayingNow,
      isEnabled: () => broadcastEnabled,
      isAutoplayBlocked: () => autoplayBlocked,
      hasPlayableCurrent: () => Boolean(state.current && resolvePlayableAudioSrc(state.current)),
      getAudioCurrentTime: () => (audioEl && Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : null),
      getAudioDuration: () => (audioEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : null),
      getLastError: () => lastError,
    };
  })();

  // ---------------------------------------------------------------------------
  // Native Music App Deep-Links & Big-Screen Host Auto-Handoff
  // ---------------------------------------------------------------------------
  function launchCustomSchemeSafely(schemeUrl, webFallbackUrl) {
    if (typeof document === 'undefined') return;
    let hiddenTriggered = false;
    const onVisChange = () => {
      if (document.hidden) hiddenTriggered = true;
    };
    document.addEventListener('visibilitychange', onVisChange);

    try {
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = schemeUrl;
      document.body.appendChild(iframe);
      setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1200);
    } catch (_) {}

    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisChange);
      if (!hiddenTriggered && webFallbackUrl) {
        try {
          global.open(webFallbackUrl, '_blank', 'noopener,noreferrer');
        } catch (_) {}
      }
    }, 850);
  }

  function openInNetEase(track) {
    if (!track) return;
    if (track.neteaseId) {
      const webUrl = `https://music.163.com/#/song?id=${encodeURIComponent(track.neteaseId)}`;
      launchCustomSchemeSafely(`orpheus://song/${encodeURIComponent(track.neteaseId)}`, webUrl);
      showToast(`🔴 正在尝试唤起本机网易云音乐播放《${track.title}》...`);
    } else {
      const q = encodeURIComponent(`${track.title} ${track.artist}`.trim());
      const webUrl = `https://music.163.com/#/search/m/?s=${q}`;
      try { global.open(webUrl, '_blank', 'noopener,noreferrer'); } catch (_) {}
      showToast(`🔴 已在网易云音乐搜索《${track.title}》`);
    }
  }

  function openInQQMusic(track) {
    if (!track) return;
    const q = encodeURIComponent(track.qqQuery || `${track.title} ${track.artist}`.trim());
    const webUrl = track.qqUrl || `https://y.qq.com/n/ryqq/search?w=${q}`;
    const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform || navigator.userAgent || '');
    if (isMac) {
      launchCustomSchemeSafely(`qqmusicmac://`, webUrl);
      showToast(`💚 正在尝试唤起本机 QQ 音乐，并准备搜索《${track.title}》...`);
    } else {
      try { global.open(webUrl, '_blank', 'noopener,noreferrer'); } catch (_) {}
      showToast(`💚 已打开 QQ 音乐搜索《${track.title}》`);
    }
  }

  async function triggerHostMacOpen(track, forceManual) {
    if (!track || !isLocalHostEnv()) return false;
    if (!forceManual && !hostAutoHandoff) return false;
    if (!forceManual && track.id === lastHostOpenedTrackId) return false;

    lastHostOpenedTrackId = track.id;
    hostStatusText = `正在通知大屏主机唤起：${track.title}...`;
    renderModalIfOpen();

    const payload = {
      trackId: track.id,
      id: track.id,
      title: track.title,
      artist: track.artist,
      platform: track.platform,
      neteaseId: track.neteaseId || '',
      qqUrl: track.qqUrl || '',
      query: track.qqQuery || `${track.title} ${track.artist}`.trim(),
    };

    const res = await requestJsonSafe('/api/oasis/jukebox/host_open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res && (res.ok || res.opened || res.status === 'ok')) {
      const appLabel = res.app || (track.platform === 'qq' ? 'QQ音乐' : '网易云音乐');
      hostStatusText = `✅ 大屏主机已联动唤起 ${appLabel}：《${track.title}》`;
      if (forceManual) showToast(hostStatusText);
    } else {
      hostStatusText = `ℹ️ 主机后端未开启本地唤起接口，请点「本机网易云 / QQ音乐」手动播放`;
      if (forceManual) showToast(hostStatusText);
    }
    renderModalIfOpen();
    return Boolean(res && (res.ok || res.opened));
  }

  // ---------------------------------------------------------------------------
  // Server Sync & SSE Integration (`applyServerState` + CRUD actions)
  // ---------------------------------------------------------------------------
  function applyServerState(payload) {
    if (!payload || typeof payload !== 'object') return state;
    const src = (payload.jukebox && typeof payload.jukebox === 'object')
      ? payload.jukebox
      : (payload.data && typeof payload.data === 'object' && (payload.data.current || payload.data.queue || payload.data.nowPlaying))
        ? payload.data
        : payload;

    if (src.serverTime || payload.serverTime) {
      const srvMs = normalizeEpochMs(src.serverTime || payload.serverTime, 0);
      if (srvMs > 0) serverClockOffsetMs = srvMs - Date.now();
    }

    const prevTrackId = state.current ? state.current.id : '';

    const rawCur = src.current || src.nowPlaying || src.now_playing || null;
    const rawQueue = Array.isArray(src.queue)
      ? src.queue
      : (Array.isArray(src.tracks) ? src.tracks : (Array.isArray(src.upNext) ? src.upNext : null));

    const nextCur = normalizeTrack(rawCur, 0);
    if (nextCur && !nextCur.startedAt && (src.startedAt || payload.startedAt)) {
      nextCur.startedAt = normalizeEpochMs(src.startedAt || payload.startedAt, Date.now());
    }
    const nextQueue = rawQueue
      ? sortQueueInPlace(rawQueue.map((item, i) => normalizeTrack(item, i + 1)).filter(Boolean))
      : state.queue;

    state = {
      current: nextCur,
      queue: nextQueue,
      history: Array.isArray(src.history) ? src.history.slice(0, 20) : state.history,
      updatedAt: normalizeEpochMs(src.updatedAt || src.updated_at, Date.now()),
    };
    if (state.current && !state.current.startedAt) {
      state.current.startedAt = Date.now() + serverClockOffsetMs;
    }

    serverConnected = true;
    persistLocalState();

    // Sync real lobby audio stream across ALL connected browsers!
    if (state.current && resolvePlayableAudioSrc(state.current) && state.current.platform !== 'lofi') {
      // STRICT EXCLUSIVITY: if real synced song is active, ensure Lo-Fi synth doesn't overlap
      if (LobbyAudioPlayer.isEnabled() && LofiRadio.isPlaying()) {
        LofiRadio.stop();
      }
      LobbyAudioPlayer.syncToTrack(state.current, { fromUserGesture: false });
    } else if (state.current && state.current.platform === 'lofi') {
      LobbyAudioPlayer.pauseForLofi();
      if (LofiRadio.isPlaying()) LofiRadio.setMood(state.current.lofiPreset || 'sunny');
    } else {
      LobbyAudioPlayer.pauseForLofi();
    }

    renderMinibar();
    renderModalIfOpen();

    // If active song changed and host auto-handoff is enabled on localhost, launch host app!
    if (state.current && state.current.id !== prevTrackId) {
      if (state.current.platform === 'lofi' && LofiRadio.isPlaying()) {
        LofiRadio.setMood(state.current.lofiPreset || 'sunny');
      } else if (hostAutoHandoff && isLocalHostEnv() && state.current.platform !== 'lofi') {
        triggerHostMacOpen(state.current, false);
      }
    }

    return state;
  }

  async function searchSongs(keyword) {
    const q = String(keyword || '').trim();
    searchQuery = q;
    searchLoading = true;
    searchHasRun = true;
    renderModalIfOpen();

    const res = await requestJsonSafe(`/api/oasis/jukebox/search?q=${encodeURIComponent(q)}&limit=12`, {
      method: 'GET',
    });
    searchLoading = false;
    if (res && res.ok && Array.isArray(res.results)) {
      searchResults = res.results;
      searchSource = String(res.source || 'itunes');
    } else {
      // Graceful offline fallback using curated metadata
      const low = q.toLowerCase();
      searchResults = CURATED_LIBRARY
        .filter(item => item.platform !== 'lofi')
        .filter(item => !low || `${item.title} ${item.artist} ${item.category}`.toLowerCase().includes(low))
        .map(item => ({
          title: item.title,
          artist: item.artist,
          album: item.category,
          audioUrl: '',
          proxyUrl: '',
          coverUrl: '',
          durationSec: item.durationSec,
          platform: item.platform,
          neteaseId: item.neteaseId || '',
        }));
      searchSource = 'offline_curated';
    }
    renderModalIfOpen();
    return searchResults;
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (typeof global.FileReader !== 'function') {
        reject(new Error('FileReader unavailable'));
        return;
      }
      const reader = new global.FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('read_failed'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadLocalAudioFile(file, meta = {}) {
    if (!file) {
      showToast('请先选择本地 .mp3 / .m4a / .ogg / .wav 音频文件');
      return { ok: false, error: 'no_file' };
    }
    if (file.size > 15 * 1024 * 1024) {
      uploadHint = '⚠️ 文件超过 15MB 上限，请选择 15MB 以内的 MP3/M4A 歌曲';
      showToast(uploadHint);
      renderModalIfOpen();
      return { ok: false, error: 'too_large' };
    }

    uploadBusy = true;
    uploadHint = `📤 正在上传《${meta.title || file.name}》到全厅广播服务器…`;
    renderModalIfOpen();

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const user = getCurrentUserInfo();
      const cleanName = String(file.name || 'song.mp3');
      const fallbackTitle = cleanName.replace(/\.[^.]+$/, '') || '大厅分享歌曲';
      const payload = {
        title: String(meta.title || '').trim() || fallbackTitle,
        artist: String(meta.artist || '').trim() || '同事本地点歌',
        requester: user.nickname,
        note: String(meta.note || '').trim() || '📤 同事上传本地歌曲 · 全厅同步听',
        fileName: cleanName,
        mimeType: file.type || '',
        audioBase64: dataUrl,
        playNow: Boolean(meta.playNow),
      };

      const res = await requestJsonSafe('/api/oasis/jukebox/upload_audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      uploadBusy = false;

      if (res && res.ok) {
        uploadHint = `✅ 上传成功！《${payload.title}》已同步推给全厅同事收听`;
        applyServerState(res);
        // Unlock & sync audio immediately on user gesture
        if (state.current && resolvePlayableAudioSrc(state.current)) {
          LobbyAudioPlayer.syncToTrack(state.current, { fromUserGesture: true });
        }
        showToast(uploadHint);
        activeTab = 'queue';
        renderModalContent();
        return { ok: true, res };
      }

      uploadHint = '⚠️ 本地服务未在线（仅连接本地/团队后端时支持上传广播音频）';
      showToast(uploadHint);
      renderModalIfOpen();
      return { ok: false, error: 'upload_failed' };
    } catch (_) {
      uploadBusy = false;
      uploadHint = '⚠️ 读取或上传音频失败，请重试';
      showToast(uploadHint);
      renderModalIfOpen();
      return { ok: false, error: 'read_error' };
    }
  }

  async function hydrateFromServer() {
    const res = await requestJsonSafe('/api/oasis/jukebox', { method: 'GET' });
    if (res && typeof res === 'object') {
      applyServerState(res);
      return true;
    }
    return false;
  }

  async function requestSong(rawSong) {
    const user = getCurrentUserInfo();
    const candidate = normalizeTrack({
      ...rawSong,
      id: `trk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requester: rawSong.requester || user.nickname,
      requesterDept: rawSong.requesterDept || user.dept,
      votes: 1,
      createdAt: Date.now(),
    }, state.queue.length + 1);

    if (!candidate) return { ok: false, error: '请填写歌名' };

    const res = await requestJsonSafe('/api/oasis/jukebox/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(candidate),
    });

    if (res && typeof res === 'object' && (res.current || res.nowPlaying || res.queue || res.jukebox || res.data)) {
      applyServerState(res);
      if (state.current && resolvePlayableAudioSrc(state.current)) {
        LobbyAudioPlayer.syncToTrack(state.current, { fromUserGesture: true });
      }
    } else {
      // Graceful local mode update
      if (!state.current) {
        candidate.startedAt = Date.now();
        state.current = candidate;
        if (resolvePlayableAudioSrc(candidate)) {
          LobbyAudioPlayer.syncToTrack(candidate, { fromUserGesture: true });
        } else if (hostAutoHandoff && isLocalHostEnv() && candidate.platform !== 'lofi') {
          triggerHostMacOpen(candidate, false);
        }
      } else {
        state.queue.push(candidate);
        sortQueueInPlace(state.queue);
      }
      state.updatedAt = Date.now();
      persistLocalState();
      renderMinibar();
      renderModalIfOpen();
    }

    showToast(`🎵 已点歌广播全厅：《${candidate.title}》— ${candidate.artist}`);
    return { ok: true, track: candidate };
  }

  async function upvoteSong(trackId) {
    const id = String(trackId || '');
    if (!id) return false;
    if (upvotedIds.has(id)) {
      showToast('👍 你已经顶过这首歌啦，快看看其他同事点的歌吧！');
      return false;
    }
    upvotedIds.add(id);
    saveUpvotedIds();

    const user = getCurrentUserInfo();
    const res = await requestJsonSafe('/api/oasis/jukebox/upvote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trackId: id, id, voter: user.nickname }),
    });

    if (res && typeof res === 'object' && (res.current || res.queue || res.jukebox || res.data)) {
      applyServerState(res);
    } else {
      const target = state.queue.find(t => t.id === id);
      if (target) {
        target.votes += 1;
        sortQueueInPlace(state.queue);
        state.updatedAt = Date.now();
        persistLocalState();
        renderMinibar();
        renderModalIfOpen();
      }
    }
    showToast('👍 顶歌 +1！人气越高的歌曲越靠前播放');
    return true;
  }

  async function skipCurrent(reason) {
    const prev = state.current;
    const user = getCurrentUserInfo();

    const res = await requestJsonSafe('/api/oasis/jukebox/skip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        trackId: prev ? prev.id : '',
        currentId: prev ? prev.id : '',
        requester: user.nickname,
        reason: reason || 'manual',
      }),
    });

    if (res && typeof res === 'object' && (res.current !== undefined || res.queue || res.jukebox || res.data)) {
      applyServerState(res);
    } else {
      if (prev) {
        state.history.unshift(prev);
        if (state.history.length > 20) state.history = state.history.slice(0, 20);
      }
      if (state.queue.length > 0) {
        const next = state.queue.shift();
        next.startedAt = Date.now();
        state.current = next;
      } else {
        // Loop gently from curated library so the jukebox stays lively!
        const nextLib = CURATED_LIBRARY[Math.floor(Math.random() * CURATED_LIBRARY.length)];
        state.current = normalizeTrack({
          ...nextLib,
          id: `auto_${Date.now()}`,
          requester: '绿洲随机电台',
          requesterDept: '星穹大厅',
          note: '队列播完啦，电台为你随机续播一首好歌，欢迎随时点歌插队 🎵',
          startedAt: Date.now(),
        }, 0);
      }
      state.updatedAt = Date.now();
      persistLocalState();
      renderMinibar();
      renderModalIfOpen();

      if (state.current && hostAutoHandoff && isLocalHostEnv() && state.current.platform !== 'lofi') {
        triggerHostMacOpen(state.current, false);
      }
    }

    if (state.current && reason !== 'auto_end') {
      showToast(`⏭ 已切到下一首：《${state.current.title}》`);
    }
    return state.current;
  }

  // ---------------------------------------------------------------------------
  // Styles (STRICTLY ZERO glass blur filters, crisp solid emerald/navy palette)
  // ---------------------------------------------------------------------------
  function injectStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* ============================================================================
   v31.0 Oasis Office Jukebox — Warm Storybook Parchment + Bold Black Border
   ============================================================================ */
#${MINIBAR_ID},
#${MODAL_OVERLAY_ID} {
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif;
  box-sizing: border-box;
  user-select: none;
  -webkit-user-select: none;
}
#${MINIBAR_ID} *,
#${MODAL_OVERLAY_ID} * {
  box-sizing: border-box;
}
#${MODAL_OVERLAY_ID} input,
#${MODAL_OVERLAY_ID} textarea {
  user-select: text;
  -webkit-user-select: text;
}

/* Warm Storybook Bottom-Left Mini Music Bar (sits cleanly above collapsed keyhint pill) */
#${MINIBAR_ID} {
  position: fixed;
  left: 16px;
  bottom: 62px;
  z-index: 36;
  max-width: min(360px, calc(100vw - 32px));
  border-radius: 16px;
  background-color: #FFF8EA;
  border: 2.5px solid #1E1B18;
  box-shadow: 0 5px 0 #1E1B18, 0 12px 26px rgba(30, 27, 24, 0.24);
  color: #1E1B18;
  padding: 7px 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: opacity 0.2s ease, transform 0.16s ease;
}
#${MINIBAR_ID}.collapsed {
  padding: 6px 12px;
  border-radius: 999px;
}
body.dialogue-open #${MINIBAR_ID} {
  opacity: 0;
  pointer-events: none;
}

.ojb-mini-disc {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, #16A34A, #F59E0B);
  border: 2px solid #1E1B18;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
  cursor: pointer;
  overflow: hidden;
}
.ojb-mini-disc img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ojb-mini-disc.spinning {
  animation: ojbSpin 7s linear infinite;
}
.ojb-mini-info {
  flex: 1;
  min-width: 0;
  cursor: pointer;
}
.ojb-mini-title {
  font-size: 12.5px;
  font-weight: 900;
  color: #1E1B18;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.25;
}
.ojb-mini-sub {
  font-size: 11px;
  font-weight: 700;
  color: #574B3F;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.25;
}
.ojb-mini-unlock-btn {
  padding: 5px 10px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background-color: #F59E0B;
  color: #1E1B18;
  font-size: 11.5px;
  font-weight: 900;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 2px 0 #1E1B18;
  flex-shrink: 0;
}
.ojb-mini-unlock-btn:hover {
  background-color: #FBBF24;
  transform: translateY(-1px);
}
.ojb-mini-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}
.ojb-mini-btn {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  border: 2px solid #1E1B18;
  background-color: #FAF1DE;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  box-shadow: 0 2px 0 #1E1B18;
  transition: transform 0.12s ease, background-color 0.12s ease;
}
.ojb-mini-btn:hover {
  background-color: #FDE68A;
  transform: translateY(-1px);
}
.ojb-mini-btn.active {
  background-color: #16A34A;
  color: #FFFFFF;
}
.ojb-mini-chip-btn {
  border: none;
  background: transparent;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
}

/* Full Office Jukebox Modal — Warm Storybook Parchment Board */
#${MODAL_OVERLAY_ID} {
  position: fixed;
  inset: 0;
  z-index: 9420;
  background-color: rgba(30, 27, 24, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  animation: ojbFadeIn 0.18s ease-out;
}
.ojb-modal {
  width: min(960px, 94vw);
  max-height: min(90vh, 840px);
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background-color: #FFF8EA;
  border: 3px solid #1E1B18;
  box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);
  color: #1E1B18;
  overflow: hidden;
}
.ojb-head {
  padding: 14px 20px 13px;
  background-color: #F4E4C1;
  border-bottom: 2px solid #1E1B18;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.ojb-head-left {
  display: flex;
  align-items: center;
  gap: 11px;
}
.ojb-head-ico {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  background: linear-gradient(135deg, #16A34A, #F59E0B);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  border: 2px solid #1E1B18;
  box-shadow: 0 3px 0 #1E1B18;
}
.ojb-title {
  margin: 0;
  font-size: 18px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  font-weight: 700;
  color: #574B3F;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ojb-sync-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  background-color: #DCFCE7;
  color: #166534;
  border: 1.5px solid #166534;
}
.ojb-sync-pill.local {
  background-color: #FAF1DE;
  color: #574B3F;
  border-color: #2A231D;
}
.ojb-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ojb-lofi-toggle {
  padding: 7px 13px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background-color: #FAF1DE;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
  transition: transform 0.12s ease, background-color 0.12s ease;
}
.ojb-lofi-toggle:hover {
  background-color: #FDE68A;
  transform: translateY(-1px);
}
.ojb-lofi-toggle.on {
  background-color: #16A34A;
  color: #FFFFFF;
}
.ojb-close-btn {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  border: 2px solid #1E1B18;
  background-color: #FFFFFF;
  color: #1E1B18;
  font-size: 16px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
}
.ojb-close-btn:hover {
  background-color: #FEE2E2;
  color: #991B1B;
}

/* Tabs Bar */
.ojb-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #FAF1DE;
  border-bottom: 2px solid #1E1B18;
  flex-wrap: wrap;
}
.ojb-tab-btn {
  padding: 7px 15px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background-color: #FFFFFF;
  color: #1E1B18;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
  transition: transform 0.12s ease, background-color 0.12s ease;
}
.ojb-tab-btn:hover {
  background-color: #FDE68A;
  transform: translateY(-1px);
}
.ojb-tab-btn.active {
  background-color: #1E1B18;
  border-color: #1E1B18;
  color: #FFF8EA;
}
.ojb-toast {
  margin-left: auto;
  font-size: 12.5px;
  font-weight: 800;
  color: #92400E;
  max-width: 360px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Body */
.ojb-body {
  padding: 16px 20px 20px;
  overflow-y: auto;
  flex: 1;
}

/* Now Playing Card */
.ojb-now-card {
  border-radius: 18px;
  padding: 16px 18px;
  background-color: #FFFFFF;
  border: 2.5px solid #1E1B18;
  box-shadow: 0 5px 0 #1E1B18;
}
.ojb-now-top {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
}
.ojb-vinyl {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: radial-gradient(circle at center, #F59E0B 0 18%, #1E1B18 19% 34%, #3B312A 35% 68%, #1E1B18 69% 100%);
  border: 2.5px solid #1E1B18;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  animation: ojbSpin 9s linear infinite;
}
.ojb-vinyl img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ojb-now-meta {
  flex: 1;
  min-width: 220px;
}
.ojb-now-badges {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 5px;
}
.ojb-plat-badge {
  font-size: 11.5px;
  font-weight: 800;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1.5px solid #1E1B18;
}
.ojb-now-title {
  margin: 0;
  font-size: 19px;
  font-weight: 900;
  color: #1E1B18;
  line-height: 1.3;
}
.ojb-now-artist {
  font-size: 13.5px;
  color: #574B3F;
  margin-top: 2px;
  font-weight: 700;
}
.ojb-now-note {
  margin-top: 8px;
  padding: 7px 12px;
  border-radius: 10px;
  background-color: #FEF3C7;
  border: 1.5px solid #2A231D;
  border-left: 4px solid #D97706;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 700;
  line-height: 1.45;
}
.ojb-broadcast-banner {
  margin-top: 10px;
  padding: 9px 13px;
  border-radius: 12px;
  background-color: #FEF3C7;
  border: 2px solid #1E1B18;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 12.5px;
  font-weight: 800;
  color: #1E1B18;
}
.ojb-broadcast-banner.playing {
  background-color: #DCFCE7;
  border-color: #166534;
  color: #14532D;
}
.ojb-progress-wrap {
  margin-top: 12px;
}
.ojb-progress-track {
  height: 8px;
  border-radius: 999px;
  background-color: #F5EBD6;
  overflow: hidden;
  border: 1.5px solid #1E1B18;
}
.ojb-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #16A34A, #F59E0B);
  transition: width 0.5s linear;
}
.ojb-progress-times {
  display: flex;
  justify-content: space-between;
  font-size: 11.5px;
  color: #574B3F;
  margin-top: 4px;
  font-weight: 800;
}
.ojb-now-actions {
  margin-top: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.ojb-btn {
  padding: 7px 13px;
  border-radius: 11px;
  border: 2px solid #1E1B18;
  background-color: #FAF1DE;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 3px 0 #1E1B18;
  transition: transform 0.12s ease, background-color 0.12s ease;
}
.ojb-btn:hover {
  background-color: #FDE68A;
  transform: translateY(-1px);
}
.ojb-btn:active {
  transform: translateY(2px);
  box-shadow: 0 1px 0 #1E1B18;
}
.ojb-btn.netease { background-color: #FEE2E2; color: #991B1B; }
.ojb-btn.qq      { background-color: #DCFCE7; color: #166534; }
.ojb-btn.primary { background-color: #16A34A; color: #FFFFFF; }
.ojb-btn.primary:hover { background-color: #15803D; color: #FFFFFF; }
.ojb-btn.gold    { background-color: #F59E0B; color: #1E1B18; }
.ojb-btn.gold:hover { background-color: #FBBF24; }

.ojb-embed-wrap {
  margin-top: 12px;
  border-radius: 12px;
  overflow: hidden;
  background-color: #F5EBD6;
  border: 2px solid #2A231D;
  padding: 6px;
}

/* Cozy Lo-Fi Bar & Host Handoff Box */
.ojb-strip-grid {
  margin-top: 13px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ojb-strip-card {
  padding: 12px 14px;
  border-radius: 14px;
  background-color: #F5EBD6;
  border: 2px solid #2A231D;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ojb-strip-card.host {
  background-color: #FEF3C7;
  border-color: #1E1B18;
}
.ojb-strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-strip-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #574B3F;
  font-weight: 700;
}
.ojb-switch-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  font-size: 12.5px;
  font-weight: 800;
  color: #1E1B18;
}

/* Up Next Queue List */
.ojb-section-title {
  margin: 16px 0 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 14.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-queue-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ojb-queue-row {
  padding: 11px 14px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  display: flex;
  align-items: center;
  gap: 11px;
}
.ojb-rank {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background-color: #F4E4C1;
  border: 2px solid #1E1B18;
  color: #1E1B18;
  font-size: 12.5px;
  font-weight: 900;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.ojb-q-info {
  flex: 1;
  min-width: 0;
}
.ojb-q-title {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-q-sub {
  font-size: 12px;
  color: #574B3F;
  font-weight: 700;
  margin-top: 2px;
}
.ojb-q-note {
  font-size: 12px;
  color: #92400E;
  font-weight: 700;
  margin-top: 3px;
}
.ojb-upvote-btn {
  padding: 6px 12px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background-color: #DCFCE7;
  color: #166534;
  font-size: 12px;
  font-weight: 900;
  cursor: pointer;
  box-shadow: 0 2px 0 #1E1B18;
  flex-shrink: 0;
}
.ojb-upvote-btn:hover {
  background-color: #16A34A;
  color: #FFFFFF;
}
.ojb-upvote-btn.voted {
  background-color: #F5EBD6;
  border-color: #A89A8A;
  color: #574B3F;
  box-shadow: none;
}

/* Search & Upload Tab */
.ojb-search-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.ojb-search-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ojb-search-card {
  padding: 11px 12px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  display: flex;
  align-items: center;
  gap: 10px;
}
.ojb-cover-thumb {
  width: 48px;
  height: 48px;
  border-radius: 10px;
  border: 2px solid #1E1B18;
  background-color: #F4E4C1;
  object-fit: cover;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
  overflow: hidden;
}
.ojb-cover-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.ojb-upload-box {
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: 16px;
  background-color: #F5EBD6;
  border: 2px dashed #1E1B18;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* Curated Quick-Pick Library Grid */
.ojb-cat-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.ojb-cat-pill {
  padding: 5px 12px;
  border-radius: 999px;
  border: 2px solid #1E1B18;
  background-color: #FAF1DE;
  color: #1E1B18;
  font-size: 12px;
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 2px 0 #1E1B18;
}
.ojb-cat-pill.active {
  background-color: #1E1B18;
  color: #FFF8EA;
}
.ojb-lib-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ojb-lib-card {
  padding: 12px 13px;
  border-radius: 14px;
  background-color: #FFFFFF;
  border: 2px solid #2A231D;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.ojb-lib-card:hover {
  border-color: #D97706;
}
.ojb-lib-meta {
  flex: 1;
  min-width: 0;
}
.ojb-lib-title {
  font-size: 14px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-lib-sub {
  font-size: 12px;
  color: #574B3F;
  font-weight: 700;
  margin-top: 2px;
}
.ojb-lib-mood {
  font-size: 11.5px;
  color: #0369A1;
  font-weight: 700;
  margin-top: 3px;
}

/* Custom Song Request Form */
.ojb-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-width: 720px;
}
.ojb-field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.ojb-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ojb-label {
  font-size: 12.5px;
  font-weight: 900;
  color: #1E1B18;
}
.ojb-input,
.ojb-select {
  height: 40px;
  padding: 0 12px;
  border-radius: 11px;
  border: 2px solid #2A231D;
  background-color: #FFFFFF;
  color: #1E1B18;
  font-size: 13.5px;
  font-weight: 600;
  outline: none;
}
.ojb-input:focus,
.ojb-select:focus {
  border-color: #D97706;
}
.ojb-parse-hint {
  font-size: 12px;
  font-weight: 800;
  color: #166534;
  min-height: 17px;
}

@keyframes ojbSpin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}
@keyframes ojbFadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@media (max-width: 740px) {
  #${MINIBAR_ID} { left: 10px; bottom: 58px; max-width: calc(100vw - 20px); }
  .ojb-strip-grid,
  .ojb-search-grid,
  .ojb-lib-grid,
  .ojb-field-grid { grid-template-columns: 1fr; }
}
`;
    document.head.appendChild(style);
  }

  // ---------------------------------------------------------------------------
  // Toast Helper
  // ---------------------------------------------------------------------------
  function showToast(msg) {
    toastText = String(msg || '');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastText = '';
      const el = typeof document !== 'undefined' ? document.getElementById('ojb-modal-toast') : null;
      if (el) el.textContent = '';
    }, 4200);
    const el = typeof document !== 'undefined' ? document.getElementById('ojb-modal-toast') : null;
    if (el) el.textContent = toastText;
  }

  // ---------------------------------------------------------------------------
  // Bottom-Left Subtle Mini Music Bar
  // ---------------------------------------------------------------------------
  function renderMinibar() {
    if (typeof document === 'undefined' || !document.body) return;
    let bar = document.getElementById(MINIBAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = MINIBAR_ID;
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', '绿洲大屏点歌台迷你栏');
      document.body.appendChild(bar);
    }

    const cur = state.current;
    const lofiOn = LofiRadio.isPlaying();
    const realPlaying = LobbyAudioPlayer.isPlaying();
    const hasPlayable = LobbyAudioPlayer.hasPlayableCurrent();
    const needsUnlock = hasPlayable && !realPlaying && !lofiOn;

    if (minibarCollapsed) {
      bar.className = 'collapsed';
      bar.innerHTML = `
        <button type="button" class="ojb-mini-chip-btn" id="ojb-mini-expand" title="展开大屏点歌台迷你条">
          <span>🎵</span>
          <span>点歌台${state.queue.length ? ` (${state.queue.length})` : ''}</span>
        </button>
        ${needsUnlock
          ? `<button type="button" class="ojb-mini-unlock-btn" id="ojb-mini-unlock" title="点击开启全厅同步音乐广播">🔊 开启广播</button>`
          : `<button type="button" class="ojb-mini-btn${realPlaying || lofiOn ? ' active' : ''}" id="ojb-mini-sound" title="开关大厅广播/轻音乐">${realPlaying || lofiOn ? '🔊' : '🔇'}</button>`}
      `;
      const expBtn = bar.querySelector('#ojb-mini-expand');
      if (expBtn) {
        expBtn.addEventListener('click', () => {
          minibarCollapsed = false;
          try { global.localStorage && global.localStorage.setItem(MINIBAR_COLLAPSED_KEY, '0'); } catch (_) {}
          renderMinibar();
        });
      }
      const unlockBtn = bar.querySelector('#ojb-mini-unlock');
      if (unlockBtn) unlockBtn.addEventListener('click', () => LobbyAudioPlayer.unlockAndPlayCurrent());
      const sndBtn = bar.querySelector('#ojb-mini-sound');
      if (sndBtn) {
        sndBtn.addEventListener('click', () => {
          if (hasPlayable) LobbyAudioPlayer.toggleBroadcastMute();
          else toggleLofiRadio();
        });
      }
      return;
    }

    bar.className = '';
    const titleStr = cur ? cur.title : '绿洲点歌台空闲中';
    const subStr = cur
      ? `${cur.artist} · ${realPlaying ? '🔊 全厅同步广播中' : (lofiOn ? '🎹 轻音乐伴奏中' : `队列 ${state.queue.length} 首`)}`
      : '点我搜歌，全大厅同事一起听 🎵';
    const discInner = cur && cur.coverUrl
      ? `<img src="${esc(cur.coverUrl)}" alt="" onerror="this.outerHTML='🎵'">`
      : '🎵';

    bar.innerHTML = `
      <div class="ojb-mini-disc${realPlaying || lofiOn ? ' spinning' : ''}" id="ojb-mini-open-disc" title="打开绿洲大屏点歌台">${discInner}</div>
      <div class="ojb-mini-info" id="ojb-mini-open-info" title="点击打开【绿洲大屏点歌台 · 全厅同步听】">
        <div class="ojb-mini-title">${esc(titleStr)}</div>
        <div class="ojb-mini-sub">${esc(subStr)}</div>
      </div>
      ${needsUnlock
        ? `<button type="button" class="ojb-mini-unlock-btn" id="ojb-mini-unlock" title="浏览器首次需点击一次解锁声音，之后切歌全厅自动同步播">🔊 开启大厅广播声音</button>`
        : ''}
      <div class="ojb-mini-actions">
        ${!needsUnlock
          ? `<button type="button" class="ojb-mini-btn${realPlaying || lofiOn ? ' active' : ''}" id="ojb-mini-sound" title="${hasPlayable ? '静音/恢复大厅同步广播' : '开关网页轻音乐伴奏'}">${realPlaying || lofiOn ? '🔊' : '🔇'}</button>`
          : ''}
        <button type="button" class="ojb-mini-btn" id="ojb-mini-open" title="搜歌点播 / 上传本地歌">🔍</button>
        <button type="button" class="ojb-mini-btn" id="ojb-mini-collapse" title="收起迷你音乐条">▾</button>
      </div>
    `;

    const openTrigger = () => openModal('queue');
    const disc = bar.querySelector('#ojb-mini-open-disc');
    const info = bar.querySelector('#ojb-mini-open-info');
    const unlockBtn = bar.querySelector('#ojb-mini-unlock');
    const openBtn = bar.querySelector('#ojb-mini-open');
    const sndBtn = bar.querySelector('#ojb-mini-sound');
    const colBtn = bar.querySelector('#ojb-mini-collapse');

    if (disc) disc.addEventListener('click', openTrigger);
    if (info) info.addEventListener('click', openTrigger);
    if (unlockBtn) unlockBtn.addEventListener('click', () => LobbyAudioPlayer.unlockAndPlayCurrent());
    if (openBtn) openBtn.addEventListener('click', () => openModal('search'));
    if (sndBtn) {
      sndBtn.addEventListener('click', () => {
        if (hasPlayable) LobbyAudioPlayer.toggleBroadcastMute();
        else toggleLofiRadio();
      });
    }
    if (colBtn) {
      colBtn.addEventListener('click', () => {
        minibarCollapsed = true;
        try { global.localStorage && global.localStorage.setItem(MINIBAR_COLLAPSED_KEY, '1'); } catch (_) {}
        renderMinibar();
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Modal Rendering (`openModal` / `closeModal`)
  // ---------------------------------------------------------------------------
  function closeModal() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(MODAL_OVERLAY_ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function renderModalIfOpen() {
    if (typeof document === 'undefined') return;
    if (!document.getElementById(MODAL_OVERLAY_ID)) return;
    renderModalContent();
  }

  function getElapsedInfo(track) {
    if (!track) return { elapsed: 0, duration: 30, pct: 0 };
    const audioDur = LobbyAudioPlayer.getAudioDuration();
    const audioCur = LobbyAudioPlayer.getAudioCurrentTime();
    if (LobbyAudioPlayer.isPlaying() && audioDur && audioCur !== null) {
      const dur = Math.max(5, Math.floor(audioDur));
      const elapsed = Math.max(0, Math.min(dur, Math.floor(audioCur)));
      return { elapsed, duration: dur, pct: Math.min(100, (elapsed / dur) * 100) };
    }
    const dur = Math.max(10, Number(track.durationSec) || 30);
    const start = Number(track.startedAt) || (Date.now() + serverClockOffsetMs);
    const nowMs = Date.now() + serverClockOffsetMs;
    const elapsed = Math.max(0, Math.min(dur, Math.floor((nowMs - start) / 1000)));
    return { elapsed, duration: dur, pct: Math.min(100, (elapsed / dur) * 100) };
  }

  function renderQueueTabHtml() {
    const cur = state.current;
    const isHost = isLocalHostEnv();
    const lofiOn = LofiRadio.isPlaying();
    const lofiMood = LofiRadio.getMood();
    const realPlaying = LobbyAudioPlayer.isPlaying();
    const hasPlayable = LobbyAudioPlayer.hasPlayableCurrent();
    const audioErr = LobbyAudioPlayer.getLastError();

    let nowHtml = '';
    if (cur) {
      const pm = PLATFORM_META[cur.platform] || PLATFORM_META.stream;
      const prog = getElapsedInfo(cur);
      const vinylInner = cur.coverUrl ? `<img src="${esc(cur.coverUrl)}" alt="" onerror="this.outerHTML='🎵'">` : '🎵';
      const embedHtml = (showNeteaseEmbed && cur.neteaseId)
        ? `<div class="ojb-embed-wrap">
             <iframe frameborder="no" border="0" marginwidth="0" marginheight="0" width="100%" height="86"
               src="https://music.163.com/outchain/player?type=2&id=${encodeURIComponent(cur.neteaseId)}&auto=0&height=66"
               sandbox="allow-scripts allow-same-origin allow-popups"
               title="网易云音乐官方外链播放器"></iframe>
           </div>`
        : '';

      const broadcastBanner = hasPlayable
        ? (realPlaying
          ? `<div class="ojb-broadcast-banner playing">
               <span>🔊 大厅实时音频广播同步播放中（全厅在线同事同秒收听 · Lo-Fi 已自动静音防重叠）</span>
               <div style="display:inline-flex;align-items:center;gap:8px">
                 <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px">
                   <span>广播音量</span>
                   <input type="range" id="ojb-broadcast-vol" min="5" max="100" value="${Math.round(LobbyAudioPlayer.getVolume() * 100)}" style="width:76px">
                 </label>
                 <button type="button" class="ojb-btn" id="ojb-act-toggle-broadcast">🔇 暂停广播</button>
               </div>
             </div>`
          : `<div class="ojb-broadcast-banner">
               <span>${audioErr ? `⚠️ ${esc(audioErr)}` : '📻 这首歌支持全大厅真实同步播！点一下右侧按钮立即开启大厅广播声音'}</span>
               <button type="button" class="ojb-btn gold" id="ojb-act-unlock-broadcast">🔊 开启大厅广播声音</button>
             </div>`)
        : `<div class="ojb-broadcast-banner">
             <span>💡 当前曲目暂无网页直连音频，可点「🔍 搜歌点播」点一首全厅直接出声的歌，或点下方跳去客户端听完整 VIP 版</span>
             <button type="button" class="ojb-btn primary" id="ojb-act-go-search">🔍 搜歌全厅听</button>
           </div>`;

      nowHtml = `
        <div class="ojb-now-card">
          <div class="ojb-now-top">
            <div class="ojb-vinyl" aria-hidden="true">${vinylInner}</div>
            <div class="ojb-now-meta">
              <div class="ojb-now-badges">
                <span class="ojb-plat-badge" style="color:${pm.color};background-color:${pm.bg}">${esc(pm.badge)}</span>
                <span style="font-size:12px;color:#0369A1;font-weight:800">🙋 由 ${esc(cur.requester)}${cur.requesterDept ? ` · ${esc(cur.requesterDept)}` : ''} 点播</span>
              </div>
              <h3 class="ojb-now-title">${esc(cur.title)}</h3>
              <div class="ojb-now-artist">${esc(cur.artist)}</div>
              ${cur.note ? `<div class="ojb-now-note">💬 “${esc(cur.note)}”</div>` : ''}
            </div>
          </div>
          ${broadcastBanner}
          <div class="ojb-progress-wrap">
            <div class="ojb-progress-track">
              <div class="ojb-progress-fill" id="ojb-prog-fill" style="width:${prog.pct.toFixed(1)}%"></div>
            </div>
            <div class="ojb-progress-times">
              <span id="ojb-prog-cur">${formatSec(prog.elapsed)}</span>
              <span>${formatSec(prog.duration)}</span>
            </div>
          </div>
          <div class="ojb-now-actions">
            <button type="button" class="ojb-btn gold" id="ojb-act-skip">⏭ 切到下一首</button>
            <button type="button" class="ojb-btn netease" id="ojb-act-netease">🎧 网易云打开 (跳去客户端听完整VIP版)</button>
            <button type="button" class="ojb-btn qq" id="ojb-act-qq">💚 QQ音乐打开 (跳去客户端听完整VIP版)</button>
            ${cur.neteaseId ? `<button type="button" class="ojb-btn" id="ojb-act-embed">${showNeteaseEmbed ? '收起网易云外链 ▴' : '🎵 网易云外链 ▾'}</button>` : ''}
            ${isHost ? `<button type="button" class="ojb-btn primary" id="ojb-act-host-now">🖥️ 主机唤起客户端 (跳去客户端听完整VIP版)</button>` : ''}
          </div>
          ${embedHtml}
        </div>
      `;
    } else {
      nowHtml = `
        <div class="ojb-now-card" style="text-align:center;padding:24px">
          <div style="font-size:28px;margin-bottom:6px">🎶</div>
          <div style="font-size:16px;font-weight:900;color:#1E1B18">当前大厅点歌队列空闲</div>
          <div style="font-size:13px;color:#574B3F;margin:6px 0 12px">去「🔍 搜歌点播」搜一首周杰伦 / 林俊杰 / 动漫 OST，或上传本地 MP3/M4A，全厅 60 位同事同步听！</div>
          <button type="button" class="ojb-btn primary" id="ojb-act-go-search">🔍 立即搜歌点播（全厅同步听）</button>
        </div>
      `;
    }

    const stripsHtml = `
      <div class="ojb-strip-grid">
        <div class="ojb-strip-card">
          <div class="ojb-strip-head">
            <span>🎹 备用轻音乐伴奏 (Lo-Fi · 自动互斥防双播)</span>
            <button type="button" class="ojb-btn${lofiOn ? ' primary' : ''}" id="ojb-lofi-btn-inner">${lofiOn ? '🔊 轻音乐开（点此关）' : '🔇 轻音乐关（点此开）'}</button>
          </div>
          <div class="ojb-strip-row">
            <button type="button" class="ojb-cat-pill${lofiMood === 'sunny' ? ' active' : ''}" data-lofi-mood="sunny">☀️ 午后暖阳电钢</button>
            <button type="button" class="ojb-cat-pill${lofiMood === 'rainy' ? ' active' : ''}" data-lofi-mood="rainy">🌧️ 细雨绿洲夜曲</button>
            <label style="display:inline-flex;align-items:center;gap:5px;margin-left:auto">
              <span>音量</span>
              <input type="range" id="ojb-lofi-vol" min="5" max="80" value="${Math.round(LofiRadio.getVolume() * 100)}" style="width:72px">
            </label>
          </div>
        </div>

        <div class="ojb-strip-card host">
          <div class="ojb-strip-head">
            <span>🖥️ 大屏主机联动 (跳去客户端听完整VIP版)</span>
            <span style="font-size:11.5px;color:${isHost ? '#166534' : '#574B3F'}">${isHost ? '✅ 检测到本机大屏主机' : '所有同事浏览器已直接同步出声'}</span>
          </div>
          ${isHost
            ? `<label class="ojb-switch-label">
                 <input type="checkbox" id="ojb-host-handoff-chk" ${hostAutoHandoff ? 'checked' : ''}>
                 <span>切歌时顺便唤起本机 Mac 的 QQ音乐 / 网易云客户端</span>
               </label>
               <div style="font-size:11.5px;color:#574B3F">${esc(hostStatusText || '开启后大屏主机自动唤起客户端；普通同事在浏览器即可直接同步听')}</div>`
            : `<div style="font-size:12px;color:#574B3F;line-height:1.48">
                 无需安装任何客户端！你点播或上传的歌曲会通过大厅音频广播，让所有在线同事在浏览器里同秒一起听～
               </div>`
          }
        </div>
      </div>
    `;

    const queueRows = state.queue.length === 0
      ? `<div style="padding:18px;border-radius:14px;background-color:#F5EBD6;border:2px dashed #2A231D;text-align:center;color:#574B3F;font-size:13px;font-weight:700">
           排队列表空空的，快去「🔍 搜歌点播」或「📤 上传本地歌曲」抢占下一首吧！
         </div>`
      : state.queue.map((trk, idx) => {
          const pm = PLATFORM_META[trk.platform] || PLATFORM_META.stream;
          const voted = upvotedIds.has(trk.id);
          return `
            <div class="ojb-queue-row">
              <div class="ojb-rank">${idx + 1}</div>
              <div class="ojb-q-info">
                <div class="ojb-q-title">${esc(trk.title)} <span style="font-size:12.5px;color:#574B3F;font-weight:700">— ${esc(trk.artist)}</span></div>
                <div class="ojb-q-sub">
                  <span style="color:${pm.color};font-weight:900">${esc(pm.badge)}</span> · 点歌人：${esc(trk.requester)} · 时长 ${formatSec(trk.durationSec)}
                </div>
                ${trk.note ? `<div class="ojb-q-note">💬 “${esc(trk.note)}”</div>` : ''}
              </div>
              <button type="button" class="ojb-upvote-btn${voted ? ' voted' : ''}" data-upvote-id="${esc(trk.id)}">
                👍 顶歌 (${esc(trk.votes)})
              </button>
            </div>
          `;
        }).join('');

    return `
      ${nowHtml}
      ${stripsHtml}
      <div class="ojb-section-title">
        <span>📋 接下来播放 · 实时排歌单 (${state.queue.length} 首 · 按点赞人气排序)</span>
        <button type="button" class="ojb-btn primary" id="ojb-quick-go-req">🔍 搜歌点播 / 上传本地歌</button>
      </div>
      <div class="ojb-queue-list">${queueRows}</div>
    `;
  }

  function renderSearchUploadTabHtml() {
    const hotKeywords = ['周杰伦', '林俊杰', '陈奕迅', '五月天', '告五人', '原神 OST', '星穹铁道', '流行'];
    const resultCards = searchLoading
      ? `<div style="padding:24px;text-align:center;color:#574B3F;font-weight:800">🔍 正在检索可全厅同步播放的正版试听流…</div>`
      : (searchResults.length > 0
        ? `<div class="ojb-search-grid">
             ${searchResults.map((item, idx) => `
               <div class="ojb-search-card">
                 <div class="ojb-cover-thumb">${item.coverUrl ? `<img src="${esc(item.coverUrl)}" alt="" onerror="this.outerHTML='🎵'">` : '🎵'}</div>
                 <div class="ojb-lib-meta">
                   <div class="ojb-lib-title">${esc(item.title)}</div>
                   <div class="ojb-lib-sub">${esc(item.artist || '群星')}${item.album ? ` · ${esc(item.album)}` : ''}</div>
                   <div class="ojb-lib-mood">${item.audioUrl || item.proxyUrl ? '🔊 支持全厅同步广播' : '🔗 队列点歌'} · ${formatSec(item.durationSec || 30)}</div>
                 </div>
                 <button type="button" class="ojb-btn primary" data-pick-search-idx="${idx}">🎵 点歌全厅听</button>
               </div>
             `).join('')}
           </div>`
        : `<div style="padding:18px;border-radius:14px;background:#F5EBD6;border:2px dashed #2A231D;text-align:center;color:#574B3F;font-size:13px;font-weight:700">
             ${searchHasRun ? '没有搜到匹配歌曲，换个歌手或歌名试试，或在下方直接上传本地 MP3/M4A 歌曲！' : '输入歌手或歌名（如周杰伦、林俊杰、陈奕迅、动漫 OST），点击「🔍 搜歌」立即可全厅同步点播！'}
           </div>`);

    return `
      <form class="ojb-search-bar" id="ojb-search-form">
        <input type="text" class="ojb-input" id="ojb-search-inp" style="flex:1;min-width:220px"
          value="${esc(searchQuery)}"
          placeholder="搜索歌名或歌手（如：晴天、周杰伦、林俊杰、陈奕迅、动漫 OST）…">
        <button type="submit" class="ojb-btn primary" ${searchLoading ? 'disabled' : ''}>${searchLoading ? '⏳ 搜索中…' : '🔍 搜歌'}</button>
      </form>
      <div class="ojb-cat-bar" style="margin-top:9px;margin-bottom:8px">
        <span style="font-size:12px;font-weight:900;color:#574B3F">热门速搜：</span>
        ${hotKeywords.map(kw => `
          <button type="button" class="ojb-cat-pill${searchQuery === kw ? ' active' : ''}" data-hot-search="${esc(kw)}">${esc(kw)}</button>
        `).join('')}
      </div>
      ${resultCards}

      <div class="ojb-upload-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="font-size:14.5px;font-weight:900;color:#1E1B18">📤 上传本地 MP3 / M4A 全厅播（支持完整版歌曲 · 最大 15MB）</div>
          <span style="font-size:11.5px;font-weight:800;color:#166534">所有在线同事同步收听原音完整曲！</span>
        </div>
        <div class="ojb-field-grid">
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-up-file">选择本地音频文件 (.mp3 / .m4a / .ogg / .wav)</label>
            <input type="file" id="ojb-up-file" accept=".mp3,.m4a,.ogg,.wav,audio/*" class="ojb-input" style="padding-top:7px">
          </div>
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-up-title">歌名（留空自动用文件名）</label>
            <input type="text" id="ojb-up-title" class="ojb-input" maxlength="80" placeholder="例如：七里香 (完整版)">
          </div>
        </div>
        <div class="ojb-field-grid">
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-up-artist">歌手</label>
            <input type="text" id="ojb-up-artist" class="ojb-input" maxlength="56" placeholder="例如：周杰伦">
          </div>
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-up-note">送给全厅同事的祝福语</label>
            <input type="text" id="ojb-up-note" class="ojb-input" maxlength="120" placeholder="例如：下午茶时间，大家一起放松听首好歌～">
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
          <label class="ojb-switch-label">
            <input type="checkbox" id="ojb-up-playnow" checked>
            <span>立即切歌全厅开播</span>
          </label>
          <button type="button" class="ojb-btn gold" id="ojb-up-submit" ${uploadBusy ? 'disabled' : ''}>
            ${uploadBusy ? '⏳ 正在上传并广播…' : '📤 上传本地 MP3/M4A 全厅播'}
          </button>
          ${uploadHint ? `<span style="font-size:12px;font-weight:800;color:#92400E">${esc(uploadHint)}</span>` : ''}
        </div>
      </div>
    `;
  }

  function renderLibraryTabHtml() {
    const cats = ['全部', '华语经典', '二次元 OST', '提神治愈', '专注轻音乐'];
    const filtered = libraryCategory === '全部'
      ? CURATED_LIBRARY
      : CURATED_LIBRARY.filter(t => t.category === libraryCategory);

    return `
      <div class="ojb-cat-bar">
        ${cats.map(cat => `
          <button type="button" class="ojb-cat-pill${libraryCategory === cat ? ' active' : ''}" data-lib-cat="${esc(cat)}">${esc(cat)}</button>
        `).join('')}
      </div>
      <div class="ojb-lib-grid">
        ${filtered.map(item => {
          const pm = PLATFORM_META[item.platform] || PLATFORM_META.netease;
          return `
            <div class="ojb-lib-card">
              <div class="ojb-lib-meta">
                <div class="ojb-lib-title">${esc(item.title)}</div>
                <div class="ojb-lib-sub">${esc(item.artist)} · <span style="color:${pm.color};font-weight:900">${esc(pm.badge)}</span> · ${formatSec(item.durationSec)}</div>
                <div class="ojb-lib-mood">${esc(item.mood)}</div>
              </div>
              <button type="button" class="ojb-btn primary" data-pick-lib-id="${esc(item.id)}">🎵 点歌全厅听</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderRequestTabHtml() {
    return `
      <form class="ojb-form" id="ojb-req-form">
        <div class="ojb-field">
          <label class="ojb-label" for="ojb-inp-link">🔗 粘贴歌曲链接（自动提取网易云 ID 或 QQ 音乐链接，同时匹配大厅广播试听流）</label>
          <input type="text" class="ojb-input" id="ojb-inp-link" placeholder="例如：https://music.163.com/#/song?id=186016 或 https://y.qq.com/...">
          <div class="ojb-parse-hint" id="ojb-parse-hint"></div>
        </div>

        <div class="ojb-field-grid">
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-inp-title">🎵 歌名（必填）</label>
            <input type="text" class="ojb-input" id="ojb-inp-title" required maxlength="64" placeholder="例如：七里香 / 兰亭序 / 希望有羽毛和翅膀">
          </div>
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-inp-artist">🎤 歌手</label>
            <input type="text" class="ojb-input" id="ojb-inp-artist" maxlength="48" placeholder="例如：周杰伦 / 林俊杰 / HOYO-MiX">
          </div>
        </div>

        <div class="ojb-field-grid">
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-inp-platform">📻 来源平台</label>
            <select class="ojb-select" id="ojb-inp-platform">
              <option value="stream">🎵 大厅同步广播流</option>
              <option value="netease">🔴 网易云音乐 (跳去客户端听完整VIP版)</option>
              <option value="qq">💚 QQ音乐 (跳去客户端听完整VIP版)</option>
              <option value="lofi">🎹 内置轻音乐 (Lo-Fi)</option>
            </select>
          </div>
          <div class="ojb-field">
            <label class="ojb-label" for="ojb-inp-note">💌 点歌祝福 / 想对大家说的话</label>
            <input type="text" class="ojb-input" id="ojb-inp-note" maxlength="120" placeholder="例如：祝全组周五早点下班，需求零回滚！✨">
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:10px;margin-top:4px;flex-wrap:wrap">
          <button type="submit" class="ojb-btn primary" style="padding:10px 22px;font-size:14px">🎶 立即送入全厅点歌广播</button>
          <span style="font-size:12px;color:#574B3F;font-weight:700">提交后全办公室在线同事将实时同步收听并看到你的祝福</span>
        </div>
      </form>
    `;
  }

  function renderModalContent() {
    const overlay = document.getElementById(MODAL_OVERLAY_ID);
    if (!overlay) return;
    const realPlaying = LobbyAudioPlayer.isPlaying();
    const hasPlayable = LobbyAudioPlayer.hasPlayableCurrent();
    const lofiOn = LofiRadio.isPlaying();

    let bodyHtml = '';
    if (activeTab === 'search') bodyHtml = renderSearchUploadTabHtml();
    else if (activeTab === 'library') bodyHtml = renderLibraryTabHtml();
    else if (activeTab === 'request') bodyHtml = renderRequestTabHtml();
    else bodyHtml = renderQueueTabHtml();

    overlay.innerHTML = `
      <div class="ojb-modal">
        <div class="ojb-head">
          <div class="ojb-head-left">
            <div class="ojb-head-ico">🎵</div>
            <div>
              <h2 class="ojb-title">🎵 绿洲大厅音乐台 · 全厅同事同步听</h2>
              <div class="ojb-subtitle">
                <span class="ojb-sync-pill${serverConnected ? '' : ' local'}">${serverConnected ? '🟢 全厅实时同步广播中' : '💻 本地互动演示模式'}</span>
                <span>搜歌直连同步播 + 本地 MP3/M4A 全厅上传 + 互斥防重叠</span>
              </div>
            </div>
          </div>
          <div class="ojb-head-right">
            ${hasPlayable
              ? `<button type="button" class="ojb-lofi-toggle${realPlaying ? ' on' : ''}" id="ojb-head-broadcast-btn">
                   ${realPlaying ? '🔊 大厅同步广播：开' : '🔊 开启大厅广播声音'}
                 </button>`
              : `<button type="button" class="ojb-lofi-toggle${lofiOn ? ' on' : ''}" id="ojb-head-lofi-btn">
                   ${lofiOn ? '🔊 备用轻音乐：开' : '🔇 备用轻音乐：关'}
                 </button>`}
            <button type="button" class="ojb-close-btn" id="ojb-modal-close" aria-label="关闭">✕</button>
          </div>
        </div>

        <div class="ojb-tabs">
          <button type="button" class="ojb-tab-btn${activeTab === 'queue' ? ' active' : ''}" data-ojb-tab="queue">📻 正在播放 & 实时排歌单 (${state.queue.length})</button>
          <button type="button" class="ojb-tab-btn${activeTab === 'search' ? ' active' : ''}" data-ojb-tab="search">🔍 搜歌点播（全厅同步听）</button>
          <button type="button" class="ojb-tab-btn${activeTab === 'library' ? ' active' : ''}" data-ojb-tab="library">🔥 精选歌单 (12)</button>
          <button type="button" class="ojb-tab-btn${activeTab === 'request' ? ' active' : ''}" data-ojb-tab="request">🔗 贴链接点歌</button>
          <span class="ojb-toast" id="ojb-modal-toast">${esc(toastText)}</span>
        </div>

        <div class="ojb-body" id="ojb-modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    bindModalEvents(overlay);
  }

  function bindModalEvents(overlay) {
    const closeBtn = overlay.querySelector('#ojb-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    const headBroadcastBtn = overlay.querySelector('#ojb-head-broadcast-btn');
    if (headBroadcastBtn) {
      headBroadcastBtn.addEventListener('click', () => LobbyAudioPlayer.toggleBroadcastMute());
    }

    const headLofiBtn = overlay.querySelector('#ojb-head-lofi-btn');
    if (headLofiBtn) headLofiBtn.addEventListener('click', () => toggleLofiRadio());

    overlay.querySelectorAll('[data-ojb-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-ojb-tab') || 'queue';
        if (activeTab === 'search' && !searchHasRun && !searchLoading) {
          searchSongs('').catch(() => {});
          return;
        }
        renderModalContent();
      });
    });

    // Queue tab bindings
    const unlockBtn = overlay.querySelector('#ojb-act-unlock-broadcast');
    if (unlockBtn) unlockBtn.addEventListener('click', () => LobbyAudioPlayer.unlockAndPlayCurrent());

    const toggleBcBtn = overlay.querySelector('#ojb-act-toggle-broadcast');
    if (toggleBcBtn) toggleBcBtn.addEventListener('click', () => LobbyAudioPlayer.toggleBroadcastMute());

    const bcVol = overlay.querySelector('#ojb-broadcast-vol');
    if (bcVol) {
      bcVol.addEventListener('input', () => {
        LobbyAudioPlayer.setVolume(Number(bcVol.value) / 100);
      });
    }

    const goSearchBtn = overlay.querySelector('#ojb-act-go-search');
    if (goSearchBtn) {
      goSearchBtn.addEventListener('click', () => {
        activeTab = 'search';
        if (!searchHasRun && !searchLoading) searchSongs('').catch(() => {});
        else renderModalContent();
      });
    }

    const skipBtn = overlay.querySelector('#ojb-act-skip');
    if (skipBtn) skipBtn.addEventListener('click', () => skipCurrent('manual'));

    const neBtn = overlay.querySelector('#ojb-act-netease');
    if (neBtn) neBtn.addEventListener('click', () => openInNetEase(state.current));

    const qqBtn = overlay.querySelector('#ojb-act-qq');
    if (qqBtn) qqBtn.addEventListener('click', () => openInQQMusic(state.current));

    const embedBtn = overlay.querySelector('#ojb-act-embed');
    if (embedBtn) {
      embedBtn.addEventListener('click', () => {
        showNeteaseEmbed = !showNeteaseEmbed;
        renderModalContent();
      });
    }

    const hostNowBtn = overlay.querySelector('#ojb-act-host-now');
    if (hostNowBtn) {
      hostNowBtn.addEventListener('click', () => {
        if (state.current) triggerHostMacOpen(state.current, true);
      });
    }

    const innerLofiBtn = overlay.querySelector('#ojb-lofi-btn-inner');
    if (innerLofiBtn) innerLofiBtn.addEventListener('click', () => toggleLofiRadio());

    overlay.querySelectorAll('[data-lofi-mood]').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.getAttribute('data-lofi-mood');
        // STRICT EXCLUSIVITY: starting Lo-Fi stops real broadcast audio!
        LobbyAudioPlayer.pauseForLofi();
        LofiRadio.setMood(m);
        if (!LofiRadio.isPlaying()) LofiRadio.start(m);
        renderMinibar();
        renderModalContent();
      });
    });

    const volRange = overlay.querySelector('#ojb-lofi-vol');
    if (volRange) {
      volRange.addEventListener('input', () => {
        LofiRadio.setVolume(Number(volRange.value) / 100);
      });
    }

    const hostChk = overlay.querySelector('#ojb-host-handoff-chk');
    if (hostChk) {
      hostChk.addEventListener('change', () => {
        hostAutoHandoff = Boolean(hostChk.checked);
        try {
          if (global.localStorage) global.localStorage.setItem(HOST_HANDOFF_STORAGE_KEY, hostAutoHandoff ? '1' : '0');
        } catch (_) {}
        showToast(hostAutoHandoff
          ? '🖥️ 已开启大屏本机自动联动：后续切歌将顺便唤起本机音乐客户端'
          : '已关闭大屏本机自动联动');
      });
    }

    const goReqBtn = overlay.querySelector('#ojb-quick-go-req');
    if (goReqBtn) {
      goReqBtn.addEventListener('click', () => {
        activeTab = 'search';
        if (!searchHasRun && !searchLoading) searchSongs('').catch(() => {});
        else renderModalContent();
      });
    }

    overlay.querySelectorAll('[data-upvote-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        upvoteSong(btn.getAttribute('data-upvote-id'));
      });
    });

    // Search & Upload tab bindings
    const searchForm = overlay.querySelector('#ojb-search-form');
    if (searchForm) {
      searchForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const inp = searchForm.querySelector('#ojb-search-inp');
        searchSongs(inp ? inp.value : '').catch(() => {});
      });
    }
    overlay.querySelectorAll('[data-hot-search]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kw = btn.getAttribute('data-hot-search') || '';
        searchSongs(kw).catch(() => {});
      });
    });
    overlay.querySelectorAll('[data-pick-search-idx]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-pick-search-idx'));
        const item = searchResults[idx];
        if (!item) return;
        await requestSong({
          title: item.title,
          artist: item.artist || '群星',
          platform: item.audioUrl || item.proxyUrl ? 'stream' : (item.platform || 'stream'),
          audioUrl: item.audioUrl || '',
          proxyUrl: item.proxyUrl || '',
          coverUrl: item.coverUrl || '',
          neteaseId: item.neteaseId || '',
          durationSec: item.durationSec || 30,
          note: item.album ? `专辑《${item.album}》· 全厅同步点播` : '🔍 搜歌点播 · 全厅同步听',
        });
        activeTab = 'queue';
        renderModalContent();
      });
    });

    const upSubmit = overlay.querySelector('#ojb-up-submit');
    if (upSubmit) {
      upSubmit.addEventListener('click', () => {
        const fileInp = overlay.querySelector('#ojb-up-file');
        const titleInp = overlay.querySelector('#ojb-up-title');
        const artistInp = overlay.querySelector('#ojb-up-artist');
        const noteInp = overlay.querySelector('#ojb-up-note');
        const playNowChk = overlay.querySelector('#ojb-up-playnow');
        const f = fileInp && fileInp.files ? fileInp.files[0] : null;
        uploadLocalAudioFile(f, {
          title: titleInp ? titleInp.value : '',
          artist: artistInp ? artistInp.value : '',
          note: noteInp ? noteInp.value : '',
          playNow: playNowChk ? Boolean(playNowChk.checked) : true,
        });
      });
    }

    // Library tab bindings
    overlay.querySelectorAll('[data-lib-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        libraryCategory = btn.getAttribute('data-lib-cat') || '全部';
        renderModalContent();
      });
    });

    overlay.querySelectorAll('[data-pick-lib-id]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const libId = btn.getAttribute('data-pick-lib-id');
        const item = CURATED_LIBRARY.find(x => x.id === libId);
        if (!item) return;
        await requestSong({
          title: item.title,
          artist: item.artist,
          platform: item.platform === 'lofi' ? 'lofi' : 'stream',
          neteaseId: item.neteaseId || '',
          qqQuery: item.qqQuery || `${item.title} ${item.artist}`,
          lofiPreset: item.lofiPreset || 'sunny',
          durationSec: item.durationSec,
          note: item.mood,
        });
        activeTab = 'queue';
        renderModalContent();
      });
    });

    // Custom Request tab bindings
    const form = overlay.querySelector('#ojb-req-form');
    if (form) {
      const linkInp = form.querySelector('#ojb-inp-link');
      const platSel = form.querySelector('#ojb-inp-platform');
      const parseHint = form.querySelector('#ojb-parse-hint');
      let parsedMeta = { neteaseId: '', qqUrl: '' };

      if (linkInp) {
        linkInp.addEventListener('input', () => {
          const parsed = parseMusicLink(linkInp.value);
          if (parsed.ok) {
            parsedMeta = { neteaseId: parsed.neteaseId, qqUrl: parsed.qqUrl };
            if (platSel && parsed.platform) platSel.value = parsed.platform;
            if (parseHint) parseHint.textContent = `✅ ${parsed.label}`;
          } else {
            parsedMeta = { neteaseId: '', qqUrl: '' };
            if (parseHint) parseHint.textContent = '';
          }
        });
      }

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const titleEl = form.querySelector('#ojb-inp-title');
        const artistEl = form.querySelector('#ojb-inp-artist');
        const noteEl = form.querySelector('#ojb-inp-note');

        const title = titleEl ? titleEl.value.trim() : '';
        if (!title) {
          showToast('请先输入想点的歌名哦 🎵');
          return;
        }
        const rawLink = linkInp ? linkInp.value.trim() : '';
        const finalParsed = rawLink ? parseMusicLink(rawLink) : { ok: false };
        const platform = (platSel && platSel.value) || (finalParsed.ok ? finalParsed.platform : 'stream');

        await requestSong({
          title,
          artist: (artistEl && artistEl.value.trim()) || '群星',
          note: (noteEl && noteEl.value.trim()) || '',
          platform,
          neteaseId: finalParsed.ok ? finalParsed.neteaseId : parsedMeta.neteaseId,
          qqUrl: finalParsed.ok ? finalParsed.qqUrl : parsedMeta.qqUrl,
        });
        activeTab = 'queue';
        renderModalContent();
      });
    }
  }

  function openModal(tab) {
    if (typeof document === 'undefined' || !document.body) return null;
    injectStyles();
    if (tab && ['queue', 'search', 'library', 'request'].includes(tab)) {
      activeTab = tab;
    }

    let overlay = document.getElementById(MODAL_OVERLAY_ID);
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = MODAL_OVERLAY_ID;
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', '绿洲大厅音乐台');
      overlay.addEventListener('click', (ev) => {
        if (ev.target === overlay) closeModal();
      });
      document.body.appendChild(overlay);
    }

    if (activeTab === 'search' && !searchHasRun && !searchLoading) {
      searchSongs('').catch(() => {});
    } else {
      renderModalContent();
    }
    // Soft background refresh from server if available
    hydrateFromServer().catch(() => {});
    return overlay;
  }

  function toggleLofiRadio() {
    if (LofiRadio.isPlaying()) {
      LofiRadio.stop();
      showToast('🔇 网页轻音乐伴奏已暂停');
      renderMinibar();
      renderModalIfOpen();
      return false;
    }
    // STRICT AUDIO EXCLUSIVITY: pause real lobby stream when user explicitly enables Lo-Fi synth!
    LobbyAudioPlayer.pauseForLofi();
    const on = LofiRadio.start();
    showToast(on ? '🎹 网页轻音乐伴奏已开启（大厅广播已自动静音防重叠）' : '🔇 网页轻音乐开启失败');
    renderMinibar();
    renderModalIfOpen();
    return on;
  }

  // ---------------------------------------------------------------------------
  // Lightweight Progress Ticker (1s interval)
  // ---------------------------------------------------------------------------
  function startProgressTicker() {
    if (tickInterval) return;
    tickInterval = setInterval(() => {
      const cur = state.current;
      if (!cur) return;
      const prog = getElapsedInfo(cur);

      // Update live progress bar if modal is currently showing Queue tab
      if (typeof document !== 'undefined') {
        const fill = document.getElementById('ojb-prog-fill');
        const curLbl = document.getElementById('ojb-prog-cur');
        if (fill) fill.style.width = `${prog.pct.toFixed(1)}%`;
        if (curLbl) curLbl.textContent = formatSec(prog.elapsed);
      }

      // Auto-advance smoothly in local offline/static mode when song finishes
      if (!serverConnected && prog.elapsed >= prog.duration) {
        skipCurrent('auto_end');
      }
    }, 1000);
    if (tickInterval && typeof tickInterval.unref === 'function') tickInterval.unref();
  }

  // ---------------------------------------------------------------------------
  // Module Init & Export
  // ---------------------------------------------------------------------------
  function init() {
    if (global.OASIS_MVP_MODE) return OfficeJukebox;
    if (initialized) return OfficeJukebox;
    initialized = true;

    loadPersistedPreferences();
    loadLocalState();
    injectStyles();
    renderMinibar();
    startProgressTicker();

    if (typeof document !== 'undefined' && !escBound) {
      escBound = true;
      document.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape' && document.getElementById(MODAL_OVERLAY_ID)) {
          closeModal();
        }
      });
    }

    // Hydrate from server asynchronously (graceful local fallback on Surge/offline)
    hydrateFromServer().catch(() => {});
    return OfficeJukebox;
  }

  const OfficeJukebox = {
    VERSION: MODULE_VERSION,
    CURATED_LIBRARY,
    init,
    openModal,
    closeModal,
    applyServerState,
    requestSong,
    searchSongs,
    uploadLocalAudioFile,
    upvoteSong,
    skipCurrent,
    toggleLofiRadio,
    unlockLobbyAudio: () => LobbyAudioPlayer.unlockAndPlayCurrent(),
    parseMusicLink,
    openInNetEase,
    openInQQMusic,
    getState: () => ({
      current: state.current ? { ...state.current } : null,
      queue: state.queue.map(t => ({ ...t })),
      serverConnected,
      broadcastPlaying: LobbyAudioPlayer.isPlaying(),
      broadcastEnabled: LobbyAudioPlayer.isEnabled(),
      autoplayBlocked: LobbyAudioPlayer.isAutoplayBlocked(),
      lofiPlaying: LofiRadio.isPlaying(),
      lofiMood: LofiRadio.getMood(),
      hostAutoHandoff,
      isLocalHost: isLocalHostEnv(),
    }),
  };

  global.OasisModules = global.OasisModules || {};
  global.OasisModules.OfficeJukebox = OfficeJukebox;
  if (typeof global.OasisModules.register === 'function') {
    global.OasisModules.register('OfficeJukebox', OfficeJukebox);
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = OfficeJukebox;
  }
})(typeof window !== 'undefined' ? window : globalThis);
