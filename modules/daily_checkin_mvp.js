/* ============================================================================
 * 《绿洲工区 · 世界树 v32.6 MVP》
 * File: modules/daily_checkin_mvp.js
 * Global Export: window.OasisDailyCheckin & window.OasisModules.DailyCheckin
 *
 * WeChat-Style Overhead Status Check-in (+10✨/day) + Peer Human Skill Rating (+8✨/day)
 * Daily 3-Step Light Loop:
 *   ① 挂上今日头顶状态 (+10✨) → ② 去世界树匿名逛逛 (+10✨) → ③ 给下载/偷到的 Skill 人工打分 (+8✨)
 * Aesthetic: Warm Storybook Parchment (#FFF8EA) + Crisp 3px Black Border (#1E1B18)
 *            + Hard Offset Shadow (6px 6px 0 #1E1B18) · Solid warm surfaces · Zero dark navy
 * ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'OASIS_DAILY_CHECKIN_MVP_V1';
  const PEER_ID_KEY = 'oasis_mvp_peer_id';
  const LOCAL_DL_KEY = 'OASIS_MVP_DOWNLOADED_SKILLS_V1';
  const STYLE_ID = 'oasis-daily-checkin-mvp-css';
  const MODAL_ID = 'oasis-daily-checkin-modal';

  const CHECKIN_DAILY_PTS = 10;
  const SKILL_RATE_DAILY_PTS = 8;

  // Backend enum keys strictly preserved (`super_high`, `good`, `neutral`, `tired`, `stressed`)
  // Negative labels replaced with cozy WeChat-style overhead statuses + full zh/en/ja support!
  const MOOD_OPTIONS = Object.freeze([
    Object.freeze({
      id: 'super_high',
      key: 'super_high',
      legacyAlias: 'high',
      score: 5,
      emoji: '🔥',
      title: '状态超棒',
      label: '🔥 状态超棒',
      titleEn: 'On Fire',
      titleJa: '絶好調',
      sub: '灵感满格 · 冲刺顺畅',
      subEn: 'Full of ideas · Smooth sprint',
      subJa: 'ひらめき満点・快調に進行中',
      infoflowStatus: 'collab',
      bg: '#FEF3C7',
      activeBg: '#FDE68A',
      accent: '#B45309',
    }),
    Object.freeze({
      id: 'good',
      key: 'good',
      score: 4,
      emoji: '😊',
      title: '顺手平稳',
      label: '😊 顺手平稳',
      titleEn: 'Smooth Flow',
      titleJa: '順調モード',
      sub: '节奏舒服 · 稳步推进',
      subEn: 'Comfy pace · Steady progress',
      subJa: '心地よいペースで着実に前進',
      infoflowStatus: 'ai_pair',
      bg: '#DCFCE7',
      activeBg: '#BBF7D0',
      accent: '#166534',
    }),
    Object.freeze({
      id: 'neutral',
      key: 'neutral',
      score: 3,
      emoji: '😌',
      title: '常规推进',
      label: '😌 常规推进',
      titleEn: 'Steady Pace',
      titleJa: '通常運転',
      sub: '按部就班 · 平常心态',
      subEn: 'Step by step · Calm focus',
      subJa: 'マイペースに一歩ずつ進行',
      infoflowStatus: 'focus',
      bg: '#FAF1DE',
      activeBg: '#F4E4C1',
      accent: '#574B3F',
    }),
    Object.freeze({
      id: 'tired',
      key: 'tired',
      score: 2,
      emoji: '☕',
      title: '☕ 咖啡续命中',
      label: '☕ 咖啡续命中',
      titleEn: '☕ Powered by Coffee',
      titleJa: '☕ コーヒー充電中',
      sub: '需要一杯热饮慢慢回血',
      subEn: 'Recharging with a warm cup',
      subJa: '温かい飲み物でゆっくり回復中',
      infoflowStatus: 'break',
      bg: '#FFEDD5',
      activeBg: '#FED7AA',
      accent: '#9A3412',
    }),
    Object.freeze({
      id: 'stressed',
      key: 'stressed',
      legacyAlias: 'low',
      score: 1,
      emoji: '🎧',
      title: '🎧 沉浸攻坚中',
      label: '🎧 沉浸攻坚中',
      titleEn: '🎧 Deep Focus Mode',
      titleJa: '🎧 集中攻略モード',
      sub: '戴上耳机专注清任务勿扰',
      subEn: 'Headphones on · Deep focus, DND',
      subJa: 'イヤホン装着・集中タスク消化中',
      infoflowStatus: 'focus',
      bg: '#E0E7FF',
      activeBg: '#C7D2FE',
      accent: '#3730A3',
    }),
  ]);

  const STAR_LABELS = Object.freeze({
    zh: Object.freeze({
      1: '1★ 暂不太适用',
      2: '2★ 略需改造',
      3: '3★ 还算顺手',
      4: '4★ 很实用省时',
      5: '5★ 神级必收藏！',
    }),
    en: Object.freeze({
      1: '1★ Needs rework',
      2: '2★ Needs tweaks',
      3: '3★ Handy baseline',
      4: '4★ Great time-saver',
      5: '5★ Must-have gem!',
    }),
    ja: Object.freeze({
      1: '1★ 合わなかった',
      2: '2★ 調整が必要',
      3: '3★ 普通に便利',
      4: '4★ かなり時短になる',
      5: '5★ 神スキル・必携！',
    }),
  });

  const runtime = {
    initialized: false,
    isOpen: false,
    step: 'form', // 'form' | 'celebrate'
    submitting: false,
    selectedMood: '',
    noteText: '',
    pendingSkillRatings: [],
    ratingsByWorkId: {},
    errorMsg: '',
    lastResult: null,
    serverCheckedInToday: false,
    todayMoodId: '',
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getLang() {
    try {
      const l = (global.OasisI18n && typeof global.OasisI18n.getLang === 'function')
        ? String(global.OasisI18n.getLang() || 'zh').toLowerCase()
        : 'zh';
      if (l.startsWith('ja')) return 'ja';
      if (l.startsWith('en')) return 'en';
    } catch (_) {}
    return 'zh';
  }

  function tr(zh, en, ja, langOpt) {
    const l = langOpt || getLang();
    if (l === 'ja') return ja || en || zh;
    if (l === 'en') return en || zh;
    return zh;
  }

  function normalizeMoodId(rawId) {
    const k = String(rawId || '').trim().toLowerCase();
    if (!k) return '';
    if (k === 'high') return 'super_high';
    if (k === 'low') return 'stressed';
    const hit = MOOD_OPTIONS.find(m => m.id === k || m.legacyAlias === k);
    return hit ? hit.id : '';
  }

  function getMoodDisplay(moodMeta, langOpt) {
    if (!moodMeta) return { title: '', sub: '' };
    const l = langOpt || getLang();
    return {
      title: tr(moodMeta.title, moodMeta.titleEn, moodMeta.titleJa, l),
      sub: tr(moodMeta.sub, moodMeta.subEn, moodMeta.subJa, l),
    };
  }

  // Asia/Singapore (UTC+8) natural day key YYYY-MM-DD
  function getSgtDateYmd(tsMs) {
    const base = typeof tsMs === 'number' ? new Date(tsMs) : new Date();
    const sgt = new Date(base.getTime() + (base.getTimezoneOffset() * 60000) + (8 * 3600 * 1000));
    const y = sgt.getFullYear();
    const m = String(sgt.getMonth() + 1).padStart(2, '0');
    const d = String(sgt.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function getPeerId() {
    try {
      const livePeer = global.OasisModules?.LiveCoop?.getMyPeerId?.();
      if (livePeer && typeof livePeer === 'string' && livePeer.trim()) {
        try { global.localStorage?.setItem(PEER_ID_KEY, livePeer.trim()); } catch (_) {}
        return livePeer.trim();
      }
    } catch (_) {}
    try {
      const cached = global.localStorage?.getItem(PEER_ID_KEY);
      if (cached && cached.trim()) return cached.trim();
      const fresh = 'peer_mvp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      global.localStorage?.setItem(PEER_ID_KEY, fresh);
      return fresh;
    } catch (_) {
      return 'peer_mvp_guest';
    }
  }

  function getDeptId() {
    try {
      const ds = global.DioramaState;
      if (ds && typeof ds.getMyDeptId === 'function') {
        const d = ds.getMyDeptId();
        if (d) return String(d);
      }
    } catch (_) {}
    return 'dept_agent';
  }

  function isStaticHosting() {
    if (!global.location) return true;
    const h = String(global.location.hostname || '').toLowerCase();
    const p = String(global.location.protocol || '').toLowerCase();
    if (p === 'file:' || !h) return true;
    if (global.OasisModules?.LiveCoop && typeof global.OasisModules.LiveCoop.canUseBackendApi === 'function') {
      return !global.OasisModules.LiveCoop.canUseBackendApi();
    }
    return /\.(surge\.sh|vercel\.app|netlify\.app|github\.io|pages\.dev)$/i.test(h);
  }

  function buildApiUrl(path) {
    if (global.OasisModules?.LiveCoop && typeof global.OasisModules.LiveCoop.canUseBackendApi === 'function') {
      return global.OasisModules.LiveCoop.buildApiUrl(path);
    }
    return path;
  }

  function hasSkipCheckinParam() {
    try {
      const sp = new URLSearchParams(global.location?.search || '');
      const v = String(sp.get('skipCheckin') || '').trim().toLowerCase();
      return v === '1' || v === 'true' || v === 'yes';
    } catch (_) {
      return false;
    }
  }

  function readLocalStore() {
    try {
      const raw = global.localStorage?.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return { lastCompletedDate: '', lastSkillRateDate: '', lastMood: '', lastNote: '', ratedWorkIds: [] };
  }

  function writeLocalStore(obj) {
    try {
      global.localStorage?.setItem(STORAGE_KEY, JSON.stringify(obj || {}));
    } catch (_) {}
  }

  function hasCheckedInToday() {
    const today = getSgtDateYmd();
    const rec = readLocalStore();
    return Boolean(runtime.serverCheckedInToday || rec.lastCompletedDate === today);
  }

  function readLocalDownloads() {
    try {
      const raw = global.localStorage?.getItem(LOCAL_DL_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr;
      }
    } catch (_) {}
    return [];
  }

  function writeLocalDownloads(arr) {
    try {
      global.localStorage?.setItem(LOCAL_DL_KEY, JSON.stringify(Array.isArray(arr) ? arr.slice(0, 40) : []));
    } catch (_) {}
  }

  function recordDownloadedWorkLocal(work) {
    if (!work || !(work.workId || work.id)) return;
    const wid = String(work.workId || work.id).trim();
    if (!wid) return;
    try {
      global.DioramaAI?.recordDownloadedSkillFingerprint?.(work);
    } catch (_) {}
    const list = readLocalDownloads();
    const today = getSgtDateYmd();
    if (list.some(x => x && x.workId === wid)) return;
    list.unshift({
      workId: wid,
      title: String(work.title || '共享 Skill').slice(0, 80),
      category: String(work.category || '实用工具').slice(0, 24),
      downloadedDate: today,
      rated: false,
    });
    writeLocalDownloads(list);
  }

  function getLocalFallbackPendingRatings() {
    const store = readLocalStore();
    const ratedSet = new Set(Array.isArray(store.ratedWorkIds) ? store.ratedWorkIds : []);
    return readLocalDownloads()
      .filter(item => item && item.workId && !item.rated && !ratedSet.has(item.workId))
      .slice(0, 5);
  }

  function normalizePendingRatings(rawList) {
    const merged = [];
    const seen = new Set();
    const pushItem = (item) => {
      if (!item || typeof item !== 'object') return;
      const workId = String(item.workId || item.work_id || item.id || '').trim();
      if (!workId || seen.has(workId)) return;
      seen.add(workId);
      merged.push({
        workId,
        title: String(item.title || item.workTitle || item.name || '已下载 Skill').trim().slice(0, 80),
        category: String(item.category || item.role || '实用 Skill').trim().slice(0, 24),
        downloadedAt: String(item.downloadedAt || item.downloaded_at || '').trim(),
      });
    };
    if (Array.isArray(rawList)) rawList.forEach(pushItem);
    getLocalFallbackPendingRatings().forEach(pushItem);
    return merged.slice(0, 5);
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 9600;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(30, 27, 24, 0.56);
      }
      #${MODAL_ID}.show {
        display: flex;
      }
      .odc-card {
        width: min(650px, 100%);
        max-height: calc(100vh - 36px);
        overflow-y: auto;
        background: #FFF8EA;
        border: 3px solid #1E1B18;
        border-radius: 22px;
        box-shadow: 6px 6px 0 #1E1B18;
        color: #1E1B18;
        padding: 20px 22px;
        display: flex;
        flex-direction: column;
        gap: 13px;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      }
      .odc-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding-bottom: 12px;
        border-bottom: 2px dashed rgba(30, 27, 24, 0.22);
      }
      .odc-title {
        font-size: 18.5px;
        font-weight: 900;
        color: #1E1B18;
        line-height: 1.3;
      }
      .odc-sub {
        font-size: 12.5px;
        font-weight: 700;
        color: #574B3F;
        margin-top: 4px;
      }
      .odc-badge-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 6px;
      }
      .odc-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 800;
        border: 2px solid #1E1B18;
        background: #FEF3C7;
        color: #92400E;
      }
      .odc-pill.green {
        background: #DCFCE7;
        color: #166534;
      }
      .odc-close-btn {
        padding: 5px 11px;
        border-radius: 999px;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 2px 2px 0 #1E1B18;
        flex-shrink: 0;
      }
      .odc-close-btn:hover { background: #FDE68A; }
      .odc-sec-title {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 14px;
        font-weight: 900;
        color: #1E1B18;
      }
      .odc-mood-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 9px;
      }
      @media (max-width: 600px) {
        .odc-mood-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .odc-mood-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 5px;
        padding: 12px 7px;
        border-radius: 16px;
        border: 2.5px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        cursor: pointer;
        box-shadow: 3px 3px 0 #1E1B18;
        transition: transform 0.12s ease, background-color 0.12s ease, box-shadow 0.12s ease;
      }
      .odc-mood-card:hover {
        transform: translateY(-2px);
        box-shadow: 4px 5px 0 #1E1B18;
      }
      .odc-mood-card.active {
        transform: translateY(-2px);
        border-width: 3px;
        box-shadow: 4px 5px 0 #1E1B18;
      }
      .odc-mood-emoji {
        font-size: 27px;
        line-height: 1.05;
      }
      .odc-mood-name {
        font-size: 12px;
        font-weight: 900;
        color: #1E1B18;
        line-height: 1.25;
      }
      .odc-mood-sub {
        font-size: 10.5px;
        font-weight: 700;
        color: #574B3F;
        line-height: 1.25;
      }
      .odc-note-inp {
        width: 100%;
        box-sizing: border-box;
        height: 40px;
        padding: 0 13px;
        border-radius: 12px;
        border: 2px solid #1E1B18;
        background: #FFFFFF;
        color: #1E1B18;
        font-size: 13.5px;
        font-weight: 600;
      }
      .odc-note-inp:focus {
        outline: none;
        border-color: #D97706;
        background: #FFFDF7;
      }
      .odc-rating-box {
        padding: 13px 14px;
        border-radius: 16px;
        background: #F5EBD6;
        border: 2.5px solid #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .odc-skill-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 12px;
        border-radius: 12px;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
      }
      .odc-stars {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .odc-star-btn {
        width: 32px;
        height: 32px;
        border-radius: 9px;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #9CA3AF;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.1s ease, background-color 0.1s ease;
      }
      .odc-star-btn:hover {
        transform: scale(1.08);
        background: #FEF3C7;
      }
      .odc-star-btn.lit {
        background: #FDE68A;
        color: #D97706;
        box-shadow: 2px 2px 0 #1E1B18;
      }
      .odc-alert {
        padding: 9px 12px;
        border-radius: 12px;
        background: #FEE2E2;
        border: 2px solid #991B1B;
        color: #7F1D1D;
        font-size: 12.5px;
        font-weight: 800;
      }
      .odc-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding-top: 8px;
        border-top: 2px dashed rgba(30, 27, 24, 0.22);
      }
      .odc-btn-primary {
        padding: 11px 22px;
        border-radius: 14px;
        border: 2.5px solid #1E1B18;
        background: #16A34A;
        color: #FFFFFF;
        font-size: 14.5px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: 4px 4px 0 #1E1B18;
        transition: transform 0.12s ease, background-color 0.12s ease;
      }
      .odc-btn-primary:hover:not(:disabled) {
        background: #15803D;
        transform: translateY(-1px);
      }
      .odc-btn-primary:disabled {
        opacity: 0.55;
        cursor: not-allowed;
      }
      .odc-btn-huge {
        width: 100%;
        padding: 14px 20px;
        border-radius: 16px;
        border: 3px solid #1E1B18;
        background: #16A34A;
        color: #FFFFFF;
        font-size: 15.5px;
        font-weight: 900;
        cursor: pointer;
        box-shadow: 5px 5px 0 #1E1B18;
        transition: transform 0.12s ease, background-color 0.12s ease;
      }
      .odc-btn-huge:hover {
        background: #15803D;
        transform: translateY(-2px);
      }
      .odc-btn-secondary {
        padding: 9px 16px;
        border-radius: 13px;
        border: 2px solid #1E1B18;
        background: #FAF1DE;
        color: #1E1B18;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 3px 3px 0 #1E1B18;
      }
      .odc-btn-secondary:hover { background: #FDE68A; }
      .odc-celebrate-hero {
        text-align: center;
        padding: 15px 14px;
        border-radius: 18px;
        background: #DCFCE7;
        border: 2.5px solid #1E1B18;
        box-shadow: 4px 4px 0 #1E1B18;
      }
      .odc-loop-box {
        padding: 11px 13px;
        border-radius: 16px;
        background: #FAF1DE;
        border: 2.5px solid #1E1B18;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .odc-loop-step {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 11px;
        background: #FFFFFF;
        border: 2px solid #1E1B18;
        font-size: 12px;
        line-height: 1.45;
        color: #1E1B18;
      }
      .odc-loop-step.done { background: #DCFCE7; }
    `;
    document.head.appendChild(style);
  }

  function ensureModalDom() {
    if (typeof document === 'undefined' || !document.body) return null;
    ensureStyles();
    let el = document.getElementById(MODAL_ID);
    if (!el) {
      el = document.createElement('section');
      el.id = MODAL_ID;
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', '今日头顶状态与 Skill 人工评分');
      document.body.appendChild(el);
    }
    return el;
  }

  function syncHudPill() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('hud-checkin-btn');
    if (!btn) return;
    const lang = getLang();
    const rec = readLocalStore();
    const done = hasCheckedInToday();
    const normId = normalizeMoodId(runtime.todayMoodId || rec.lastMood);
    const moodMeta = MOOD_OPTIONS.find(m => m.id === normId);
    btn.classList.toggle('done', done);
    if (done) {
      const emo = moodMeta ? moodMeta.emoji : '✅';
      btn.textContent = tr(`${emo} 今日状态已挂好`, `${emo} Status Active`, `${emo} 本日の状態ON`, lang);
      btn.title = tr(
        '今日头顶状态已挂好！点击可随时更换头顶状态或给下载的 Skill 人工打分 (+8✨)',
        'Overhead status active! Click anytime to switch status or rate downloaded Skills (+8✨)',
        '頭上ステータス設定済み！クリックで変更やダウンロード済みスキルの評価（+8✨）ができます',
        lang
      );
    } else {
      btn.textContent = tr('☀️ 今日心情', '☀️ Daily Mood', '☀️ 今日の状態', lang);
      btn.title = tr(
        '① 挂上今日头顶状态 (+10✨) · 给下载过的 Skill 人工打分 (+8✨) · 纯匿名不记姓名工号',
        '① Set Overhead Status (+10✨) · Rate Downloaded Skills (+8✨) · 100% Anonymous',
        '① 頭上ステータス設定 (+10✨)・スキル評価 (+8✨)・完全匿名',
        lang
      );
    }
  }

  function playUiSfx(name) {
    try {
      if (global.DioramaState && typeof global.DioramaState.isAudioMuted === 'function' && global.DioramaState.isAudioMuted()) {
        return;
      }
      if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
        global.DioramaBiz.playSfx(name);
      }
    } catch (_) {}
  }

  async function fetchCheckinStatus() {
    if (isStaticHosting() || typeof global.fetch !== 'function') {
      return {
        offline: true,
        checkedInToday: hasCheckedInToday(),
        pendingSkillRatings: getLocalFallbackPendingRatings(),
      };
    }
    const peerId = getPeerId();
    const url = buildApiUrl(`/api/oasis/daily_checkin/status?peerId=${encodeURIComponent(peerId)}&includeSameDay=1`);
    let ctrl = null;
    let tid = null;
    try {
      if (typeof AbortController === 'function') {
        ctrl = new AbortController();
        tid = setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 3500);
      }
      const res = await global.fetch(url, {
        method: 'GET',
        cache: 'no-store',
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      if (tid) clearTimeout(tid);
      if (!res || !res.ok) {
        return {
          offline: true,
          checkedInToday: hasCheckedInToday(),
          pendingSkillRatings: getLocalFallbackPendingRatings(),
        };
      }
      const data = await res.json();
      const checkedInToday = Boolean(
        data.checkedInToday ?? data.checked_in_today ?? data.checkedIn ?? data.completedToday ?? false
      );
      const pendingRaw = data.pendingSkillRatings || data.pending_skill_ratings || data.pendingRatings || [];
      const pendingSkillRatings = normalizePendingRatings(pendingRaw);
      runtime.serverCheckedInToday = checkedInToday;
      const rawServerMood = (data.todayMood && typeof data.todayMood === 'object')
        ? data.todayMood.mood
        : (data.todayMood || data.mood || '');
      const normServerMood = normalizeMoodId(rawServerMood);
      if (normServerMood) {
        runtime.todayMoodId = normServerMood;
      }
      if (checkedInToday) {
        const rec = readLocalStore();
        rec.lastCompletedDate = getSgtDateYmd();
        if (runtime.todayMoodId) rec.lastMood = runtime.todayMoodId;
        writeLocalStore(rec);
      }
      syncHudPill();
      return {
        offline: false,
        checkedInToday,
        pendingSkillRatings,
        raw: data,
      };
    } catch (_) {
      if (tid) clearTimeout(tid);
      return {
        offline: true,
        checkedInToday: hasCheckedInToday(),
        pendingSkillRatings: getLocalFallbackPendingRatings(),
      };
    }
  }

  async function submitCheckin() {
    if (runtime.submitting) return;
    const lang = getLang();
    const normPick = normalizeMoodId(runtime.selectedMood);
    const moodMeta = MOOD_OPTIONS.find(m => m.id === normPick);
    if (!moodMeta) {
      runtime.errorMsg = tr(
        '请先点选一张代表你现在状态的头顶卡片～',
        'Please pick an overhead status card first!',
        '今の気分を表すステータスカードを1枚選んでください～',
        lang
      );
      renderModal();
      return;
    }

    runtime.submitting = true;
    runtime.errorMsg = '';
    renderModal();

    const peerId = getPeerId();
    const deptId = getDeptId();
    const dateYmd = getSgtDateYmd();
    const cleanNote = String(runtime.noteText || '').trim().slice(0, 120);
    const skillRatings = runtime.pendingSkillRatings
      .map(item => ({
        workId: item.workId,
        title: item.title,
        stars: Math.max(0, Math.min(5, Math.floor(Number(runtime.ratingsByWorkId[item.workId]) || 0))),
      }))
      .filter(r => r.stars >= 1 && r.stars <= 5);

    const disp = getMoodDisplay(moodMeta, lang);
    const resolvedMoodLabel = disp.title.startsWith(moodMeta.emoji)
      ? disp.title
      : `${moodMeta.emoji} ${disp.title}`;

    const payload = {
      peerId,
      deptId,
      dateYmd,
      mood: moodMeta.id,
      moodLabel: resolvedMoodLabel,
      moodScore: moodMeta.score,
      note: cleanNote,
      skillRatings,
    };

    let serverMsg = '';
    if (!isStaticHosting() && typeof global.fetch === 'function') {
      try {
        const res = await global.fetch(buildApiUrl('/api/oasis/daily_checkin'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res && res.ok) {
          const data = await res.json();
          serverMsg = String(data.message || '');
        }
      } catch (_) {}
    }

    const prevRec = readLocalStore();
    const alreadyCheckedInToday = prevRec.lastCompletedDate === dateYmd;
    const alreadyRatedSkillToday = prevRec.lastSkillRateDate === dateYmd;

    let starlightAwarded = 0;
    const ds = global.DioramaState;

    // 1) Daily Mood Check-in: +10✨ strictly once per day
    if (!alreadyCheckedInToday) {
      let okMood = true;
      if (ds && typeof ds.addPoints === 'function') {
        try { okMood = Boolean(ds.addPoints(CHECKIN_DAILY_PTS, 'daily_checkin')); } catch (_) {}
      }
      if (okMood) starlightAwarded += CHECKIN_DAILY_PTS;
      try { ds?.completeDailyTask?.('open_blindbox'); } catch (_) {}
    }

    // 2) Rating a Downloaded Skill: +8✨ strictly once per day
    let rateBonusAwarded = 0;
    if (skillRatings.length > 0 && !alreadyRatedSkillToday) {
      let okRate = true;
      if (ds && typeof ds.addPoints === 'function') {
        try { okRate = Boolean(ds.addPoints(SKILL_RATE_DAILY_PTS, 'skill_rate')); } catch (_) {}
      }
      if (okRate) {
        rateBonusAwarded = SKILL_RATE_DAILY_PTS;
        starlightAwarded += SKILL_RATE_DAILY_PTS;
      }
      try { ds?.completeDailyTask?.('workshop_or_social'); } catch (_) {}
    }

    const ratedSet = new Set(Array.isArray(prevRec.ratedWorkIds) ? prevRec.ratedWorkIds : []);
    skillRatings.forEach(r => ratedSet.add(r.workId));
    writeLocalStore({
      lastCompletedDate: dateYmd,
      lastSkillRateDate: (skillRatings.length > 0) ? dateYmd : (prevRec.lastSkillRateDate || ''),
      lastMood: moodMeta.id,
      lastNote: cleanNote,
      ratedWorkIds: Array.from(ratedSet).slice(-80),
    });
    if (skillRatings.length > 0) {
      const dls = readLocalDownloads().map(d => (
        d && ratedSet.has(d.workId) ? Object.assign({}, d, { rated: true }) : d
      ));
      writeLocalDownloads(dls);
    }

    runtime.serverCheckedInToday = true;
    runtime.todayMoodId = moodMeta.id;
    runtime.pendingSkillRatings = runtime.pendingSkillRatings.filter(p => !ratedSet.has(p.workId));
    runtime.submitting = false;
    runtime.step = 'celebrate';
    runtime.lastResult = {
      mood: moodMeta,
      moodLabel: resolvedMoodLabel,
      starlightAwarded,
      rateBonusAwarded,
      ratedCount: skillRatings.length,
      serverMsg,
    };

    // Sync WeChat-style overhead status onto DioramaState so colleagues see it above head
    try {
      if (ds) {
        if (ds.state && typeof ds.state === 'object') {
          ds.state.dailyMood = moodMeta.id;
          ds.state.dailyMoodLabel = resolvedMoodLabel;
        }
        if (typeof ds.setDailyMood === 'function') {
          ds.setDailyMood(moodMeta.id, resolvedMoodLabel);
        } else if (typeof ds.setInfoflowStatus === 'function' && moodMeta.infoflowStatus) {
          ds.setInfoflowStatus(moodMeta.infoflowStatus, { silent: true });
        }
      }
    } catch (_) {}

    syncHudPill();
    try { global.DioramaUI?.syncHud?.(); } catch (_) {}
    try { global.OasisHudUnlock?.unlock?.('daily', '今日小目标 & 星光值'); } catch (_) {}
    playUiSfx('reward');
    if (global.DioramaVFX && typeof global.DioramaVFX.spawnFloatingText === 'function') {
      try {
        global.DioramaVFX.spawnFloatingText(
          0.5,
          0.35,
          starlightAwarded > 0
            ? `${moodMeta.emoji} ${tr('头顶状态已挂好', 'Status Set', '状態セット完了', lang)} +${starlightAwarded}✨!`
            : `${moodMeta.emoji} ${tr('头顶状态已更新！', 'Status Updated!', '状態を更新しました！', lang)}`,
          '#fde047'
        );
      } catch (_) {}
    }
    renderModal();
  }

  function goToWorldTreeCompose() {
    closeCheckinModal();
    const DS = global.DioramaState;
    const DE = global.DioramaEngine || global.DioramaScene;
    const UI = global.DioramaUI;
    const OD = global.OasisDialogue;

    const openComposer = () => {
      if (OD && typeof OD.openWorldTreeDialogue === 'function') {
        OD.openWorldTreeDialogue({ initialTab: 'compose', privateMode: false });
      }
    };

    if (DS && DS.state && DS.state.currentMap === 'sanctuary') {
      openComposer();
      return;
    }
    if (UI && typeof UI.quickTeleport === 'function') {
      UI.quickTeleport('sanctuary');
      setTimeout(openComposer, 220);
      return;
    }
    if (DE && typeof DE.switchScene === 'function') {
      DE.switchScene('sanctuary', undefined, { viaPortal: true });
      setTimeout(openComposer, 260);
      return;
    }
    if (DS && typeof DS.switchMap === 'function') {
      DS.switchMap('sanctuary', { viaPortal: true });
    }
    openComposer();
  }

  function goToSkillHub() {
    closeCheckinModal();
    const UI = global.DioramaUI;
    const DE = global.DioramaEngine || global.DioramaScene;
    const DS = global.DioramaState;
    if (UI && typeof UI.quickTeleport === 'function') {
      UI.quickTeleport('gallery');
      return;
    }
    if (DE && typeof DE.switchScene === 'function') {
      DE.switchScene('gallery', undefined, { viaPortal: true });
      return;
    }
    if (DS && typeof DS.switchMap === 'function') {
      DS.switchMap('gallery', { viaPortal: true });
    }
  }

  function renderModal() {
    const modal = ensureModalDom();
    if (!modal) return;
    if (!runtime.isOpen) {
      modal.classList.remove('show');
      return;
    }

    const lang = getLang();
    const starDict = STAR_LABELS[lang] || STAR_LABELS.zh;
    const today = getSgtDateYmd();
    const alreadyDone = hasCheckedInToday();
    const rec = readLocalStore();
    const alreadyRatedToday = rec.lastSkillRateDate === today;

    if (runtime.step === 'celebrate' && runtime.lastResult) {
      const r = runtime.lastResult;
      const disp = getMoodDisplay(r.mood, lang);
      const dispLabel = disp.title.startsWith(r.mood.emoji) ? disp.title : `${r.mood.emoji} ${disp.title}`;
      const awardPill = r.starlightAwarded > 0
        ? `<span class="odc-pill green" style="font-size:13.5px;padding:5px 14px">${esc(tr(`✨ 已到账 +${r.starlightAwarded} 星光`, `✨ Earned +${r.starlightAwarded} Starlight`, `✨ +${r.starlightAwarded} スターライト獲得`, lang))}</span>`
        : `<span class="odc-pill" style="font-size:13px;padding:5px 14px">${esc(tr('✅ 头顶状态已更新（今日打卡星光已领）', '✅ Status Updated (Daily +10✨ Claimed)', '✅ 頭上ステータス更新済み（本日分獲得済）', lang))}</span>`;
      const ratedPill = r.ratedCount > 0
        ? `<span class="odc-pill" style="font-size:12.5px;padding:4px 12px">${esc(tr(`⭐ 已完成 ${r.ratedCount} 个 Skill 同事人工打分`, `⭐ Rated ${r.ratedCount} Skill(s)`, `⭐ ${r.ratedCount}件のスキルを評価済み`, lang))}</span>`
        : '';

      modal.innerHTML = `
        <div class="odc-card" onclick="event.stopPropagation()">
          <div class="odc-head">
            <div>
              <div class="odc-title">${esc(tr('🎉 今日头顶状态已挂好！', '🎉 Overhead Status Active!', '🎉 頭上ステータスを設定しました！', lang))}</div>
              <div class="odc-sub">${esc(today)} · ${esc(tr('全站纯匿名体验，不记录姓名工号', '100% Anonymous · Zero Name or ID Recorded', '完全匿名・氏名や社員番号の記録なし', lang))}</div>
            </div>
            <button type="button" class="odc-close-btn" id="odc-btn-close">${esc(tr('收起 ×', 'Close ×', '閉じる ×', lang))}</button>
          </div>

          <div class="odc-celebrate-hero">
            <div style="font-size:40px;line-height:1.1;margin-bottom:6px">${esc(r.mood.emoji)}</div>
            <div style="font-size:17.5px;font-weight:900;color:#1E1B18;margin-bottom:6px">
              ${esc(tr(`头顶状态：${dispLabel}`, `Overhead Status: ${dispLabel}`, `頭上ステータス：${dispLabel}`, lang))}
            </div>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:6px">
              ${awardPill}
              ${ratedPill}
            </div>
            <div style="font-size:12.5px;font-weight:700;color:#166534;margin-top:8px">
              ${esc(tr('状态已挂到你的小动物头顶，顺着下方 3 步轻闭环去逛逛吧～', 'Your status bubble is live above your avatar! Follow the 3-step daily loop below.', 'キャラクターの頭上に表示されました！下の3ステップで気軽に散策しましょう～', lang))}
            </div>
          </div>

          <div class="odc-loop-box" aria-label="每日三步轻闭环">
            <div style="font-size:13px;font-weight:900;color:#1E1B18;">${esc(tr('🌿 今日 3 步轻闭环（轻松逛，每步可跳过）', '🌿 Daily 3-Step Cozy Loop', '🌿 今日の3ステップ軽やかループ', lang))}</div>
            <div class="odc-loop-step done">
              <span style="font-weight:900;">✅ ①</span>
              <div>${esc(tr(`挂上今日头顶状态 (+10✨)：当前挂着「${dispLabel}」，随时可换`, `Set Overhead Status (+10✨): Currently "${dispLabel}"`, `頭上ステータス設定 (+10✨)：現在「${dispLabel}」`, lang))}</div>
            </div>
            <div class="odc-loop-step">
              <span style="font-weight:900;">🌳 ②</span>
              <div>${esc(tr('去世界树匿名逛逛 (+10✨)：发公开心声，或匿名与 BP 对话（BP 完全不知道你是谁）', 'Visit World Tree (+10✨): Public voice or 100% anonymous BP chat (BP never knows who you are)', '世界樹を匿名散策 (+10✨)：公開投稿やBPとの完全匿名対話（BPにも誰か分かりません）', lang))}</div>
            </div>
            <div class="odc-loop-step ${r.ratedCount > 0 || alreadyRatedToday ? 'done' : ''}">
              <span style="font-weight:900;">${r.ratedCount > 0 || alreadyRatedToday ? '✅' : '⭐'} ③</span>
              <div>${esc(tr('给下载/偷到的 Skill 人工打分 (+8✨)：全靠同事真实试用后人工打分，无任何机器自动刷分', 'Rate a Downloaded/Raided Skill (+8✨): 100% peer human ratings after real trial', 'ダウンロード/探索したスキルを手動評価 (+8✨)：同僚の実体験による評価のみ', lang))}</div>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:9px">
            <button type="button" class="odc-btn-huge" id="odc-btn-go-tree">
              ${esc(tr('🌳 ② 去世界树匿名逛逛 (+10✨)', '🌳 ② Visit World Tree (+10✨)', '🌳 ② 世界樹を匿名散策 (+10✨)', lang))}
            </button>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
              <button type="button" class="odc-btn-secondary" id="odc-btn-go-skills">
                ${esc(tr('🏆 ③ 去 Top Skill 淘工具 & 打分 (+8✨)', '🏆 ③ Top Skill & Rate (+8✨)', '🏆 ③ Top Skill で探して評価 (+8✨)', lang))}
              </button>
              <button type="button" class="odc-btn-secondary" id="odc-btn-stay-hall">
                ${esc(tr('跳过本步 · 留在我的工区', 'Skip · Stay in My Workspace', 'スキップ・自分の工区に留まる', lang))}
              </button>
            </div>
          </div>
        </div>
      `;

      modal.classList.add('show');
      document.getElementById('odc-btn-close')?.addEventListener('click', () => closeCheckinModal());
      document.getElementById('odc-btn-stay-hall')?.addEventListener('click', () => closeCheckinModal());
      document.getElementById('odc-btn-go-skills')?.addEventListener('click', () => goToSkillHub());
      document.getElementById('odc-btn-go-tree')?.addEventListener('click', () => goToWorldTreeCompose());
      return;
    }

    const normSelected = normalizeMoodId(runtime.selectedMood);
    const moodCardsHtml = MOOD_OPTIONS.map(m => {
      const active = normSelected === m.id;
      const disp = getMoodDisplay(m, lang);
      return `
        <button type="button"
                class="odc-mood-card ${active ? 'active' : ''}"
                data-odc-mood="${esc(m.id)}"
                style="background:${active ? m.activeBg : m.bg}">
          <span class="odc-mood-emoji">${esc(m.emoji)}</span>
          <span class="odc-mood-name">${esc(disp.title)}</span>
          <span class="odc-mood-sub">${esc(disp.sub)}</span>
        </button>
      `;
    }).join('');

    const hasPendingSkills = runtime.pendingSkillRatings.length > 0;
    const skillSectionHtml = hasPendingSkills ? `
      <div class="odc-rating-box">
        <div class="odc-sec-title">
          <span>${esc(tr('⭐ ③ 给下载/偷到的 Skill 人工打分 (+8✨)', '⭐ ③ Rate Downloaded/Raided Skills (+8✨)', '⭐ ③ ダウンロード/探索したスキルを手動評価 (+8✨)', lang))}</span>
          <span class="odc-pill">${runtime.pendingSkillRatings.length} ${esc(tr('个待评', 'pending', '件未評価', lang))}</span>
        </div>
        <div style="font-size:11.5px;font-weight:700;color:#574B3F;">
          ${esc(tr('榜单星级完全由同事真实试用后人工打分产生（每日首次打分奖 +8✨）～', 'Skill ratings come 100% from peer human trials (+8✨ once/day)!', 'スキル評価はすべて同僚の試用レビューで決まります（1日1回 +8✨）！', lang))}
        </div>
        ${runtime.pendingSkillRatings.map(sk => {
          const picked = Math.max(0, Math.min(5, Math.floor(Number(runtime.ratingsByWorkId[sk.workId]) || 0)));
          const starsHtml = [1, 2, 3, 4, 5].map(n => `
            <button type="button"
                    class="odc-star-btn ${n <= picked ? 'lit' : ''}"
                    data-odc-rate-work="${esc(sk.workId)}"
                    data-odc-rate-star="${n}"
                    title="${esc(starDict[n] || `${n}★`)}">⭐</button>
          `).join('');
          return `
            <div class="odc-skill-row">
              <div style="min-width:0;flex:1">
                <div style="font-size:13px;font-weight:900;color:#1E1B18;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  📦 ${esc(sk.title)}
                </div>
                <div style="font-size:11px;font-weight:700;color:#574B3F;margin-top:2px">
                  ${esc(sk.category)}${picked > 0 ? ` · ${esc(starDict[picked] || `${picked}★`)}` : ` · ${esc(tr('点击右侧星星人工打分', 'Click stars to rate', '右の星をクリックして評価', lang))}`}
                </div>
              </div>
              <div class="odc-stars">${starsHtml}</div>
            </div>
          `;
        }).join('')}
      </div>
    ` : '';

    modal.innerHTML = `
      <div class="odc-card" onclick="event.stopPropagation()">
        <div class="odc-head">
          <div>
            <div class="odc-title">${esc(tr('☀️ 全球产品研发中心工区 · 挂上今日头顶状态', '☀️ Global Product Division Workspace · Set Today\'s Overhead Status', '☀️ 国際化事業部工区・今日の頭上ステータス設定', lang))}</div>
            <div class="odc-sub">${esc(tr('像微信状态一样选张卡片挂在头顶，全站纯匿名体验 · 不记录姓名工号', 'Pick a WeChat-style overhead status bubble · 100% Anonymous, zero name/ID recorded', 'WeChatステータスのように頭上アイコンを設定・完全匿名（氏名/社員番号記録なし）', lang))}</div>
            <div class="odc-badge-row">
              <span class="odc-pill">📅 ${esc(today)} (UTC+8)</span>
              <span class="odc-pill green">${esc(alreadyDone
                ? tr('✅ 今日已领 +10✨ 状态星光', '✅ Daily +10✨ Claimed', '✅ 本日分の +10✨ 獲得済み', lang)
                : tr('🎁 每日首次挂状态 +10✨ · 评 Skill +8✨', '🎁 Daily Status +10✨ · Rate Skill +8✨', '🎁 毎日ステータス +10✨・スキル評価 +8✨', lang))}</span>
            </div>
          </div>
          <button type="button" class="odc-close-btn" id="odc-btn-close" title="${esc(tr('随时可跳过，点顶栏【☀️ 今日心情】可再打开', 'Skip anytime; reopen from top bar', 'いつでもスキップ可能', lang))}">${esc(alreadyDone ? tr('收起 ×', 'Close ×', '閉じる ×', lang) : tr('跳过 ×', 'Skip ×', 'スキップ ×', lang))}</button>
        </div>

        <div style="padding:8px 11px;border-radius:11px;background:#FAF1DE;border:1.8px solid #1E1B18;font-size:11.5px;font-weight:800;color:#574B3F;line-height:1.45;">
          ${esc(tr(
            '🌿 每日 3 步轻闭环：① 挂上今日头顶状态 (+10✨) → ② 去世界树匿名逛逛 (+10✨) → ③ 给下载/偷到的 Skill 人工打分 (+8✨)',
            '🌿 Daily 3-Step Loop: ① Set Overhead Status (+10✨) → ② Visit World Tree (+10✨) → ③ Rate a Downloaded Skill (+8✨)',
            '🌿 毎日3ステップ：① 頭上ステータス設定 (+10✨) → ② 世界樹を匿名散策 (+10✨) → ③ 試したスキルを手動評価 (+8✨)',
            lang
          ))}
        </div>

        <div class="odc-sec-title">
          <span>${esc(tr('① 选一张你现在的头顶状态卡片', '① Pick Your Current Overhead Status Card', '① 今の頭上ステータスカードを1枚選択', lang))}</span>
        </div>
        <div class="odc-mood-grid">${moodCardsHtml}</div>

        <div>
          <input type="text"
                 class="odc-note-inp"
                 id="odc-note-inp"
                 maxlength="120"
                 value="${esc(runtime.noteText)}"
                 placeholder="${esc(tr('顺手写一句头顶小字，选填（如：先喝杯热美式回血 / 专注写方案中）…', 'Optional short status note (e.g. Grabbing an iced latte / Deep in code)...', '任意のひとことメモ（例：コーヒーで一息 / 集中作業中）…', lang))}" />
        </div>

        ${skillSectionHtml}

        ${runtime.errorMsg ? `<div class="odc-alert">⚠️ ${esc(runtime.errorMsg)}</div>` : ''}

        <div class="odc-foot">
          <span style="font-size:12px;font-weight:700;color:#574B3F">
            ${esc(tr('🔒 纯匿名头顶气泡 · 随时点顶栏更换', '🔒 100% Anonymous Overhead Bubble · Change Anytime', '🔒 完全匿名の頭上バブル・いつでも変更可能', lang))}
          </span>
          <div style="display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap">
            <button type="button" class="odc-btn-secondary" id="odc-btn-skip-foot">${esc(tr('跳过本步', 'Skip Step', 'スキップ', lang))}</button>
            <button type="button"
                    class="odc-btn-primary"
                    id="odc-btn-submit"
                    ${runtime.submitting || !normSelected ? 'disabled' : ''}>
              ${esc(runtime.submitting
                ? tr('⏳ 同步中…', '⏳ Saving...', '⏳ 同期中…', lang)
                : (alreadyDone
                  ? tr('✅ 更新头顶状态', '✅ Update Status', '✅ ステータス更新', lang)
                  : tr('✨ 挂上头顶状态 (+10✨)', '✨ Set Status (+10✨)', '✨ 頭上ステータス設定 (+10✨)', lang)))}
            </button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add('show');

    document.getElementById('odc-btn-close')?.addEventListener('click', () => closeCheckinModal());
    document.getElementById('odc-btn-skip-foot')?.addEventListener('click', () => closeCheckinModal());

    modal.querySelectorAll('[data-odc-mood]').forEach(btn => {
      btn.addEventListener('click', () => {
        runtime.selectedMood = normalizeMoodId(btn.getAttribute('data-odc-mood') || '');
        runtime.errorMsg = '';
        playUiSfx('choice');
        renderModal();
      });
    });

    if (typeof document !== 'undefined' && !global.__oasisDailyCheckinEscBound) {
      global.__oasisDailyCheckinEscBound = true;
      document.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
          const m = document.getElementById(MODAL_ID);
          if (m && m.classList.contains('show')) {
            ev.preventDefault();
            closeCheckinModal();
          }
        }
      });
    }
    const noteInp = document.getElementById('odc-note-inp');
    if (noteInp) {
      noteInp.addEventListener('input', () => {
        runtime.noteText = noteInp.value;
      });
      noteInp.addEventListener('keydown', ev => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closeCheckinModal();
          return;
        }
        ev.stopPropagation();
      });
      noteInp.addEventListener('keyup', ev => ev.stopPropagation());
    }

    modal.querySelectorAll('[data-odc-rate-work]').forEach(btn => {
      btn.addEventListener('click', () => {
        const wid = btn.getAttribute('data-odc-rate-work') || '';
        const star = Number(btn.getAttribute('data-odc-rate-star') || 0);
        if (!wid || star < 1 || star > 5) return;
        runtime.ratingsByWorkId[wid] = star;
        playUiSfx('choice');
        renderModal();
      });
    });

    document.getElementById('odc-btn-submit')?.addEventListener('click', () => submitCheckin());
  }

  async function openCheckinModal(opts = {}) {
    const force = Boolean(opts && opts.force);
    const status = await fetchCheckinStatus();
    if (!force && status.checkedInToday && status.pendingSkillRatings.length === 0) {
      syncHudPill();
      return false;
    }
    const rec = readLocalStore();
    runtime.pendingSkillRatings = status.pendingSkillRatings || [];
    runtime.selectedMood = normalizeMoodId(runtime.todayMoodId || (status.checkedInToday ? rec.lastMood : '')) || '';
    runtime.noteText = status.checkedInToday ? (rec.lastNote || '') : '';
    runtime.errorMsg = '';
    runtime.step = 'form';
    runtime.isOpen = true;
    try { global.DioramaUI?.closePopovers?.(); } catch (_) {}
    renderModal();
    return true;
  }

  function closeCheckinModal() {
    runtime.isOpen = false;
    const modal = typeof document !== 'undefined' ? document.getElementById(MODAL_ID) : null;
    if (modal) modal.classList.remove('show');
    syncHudPill();
    return true;
  }

  async function autoCheckOnBoot() {
    syncHudPill();
    if (hasSkipCheckinParam()) return false;
    const today = getSgtDateYmd();
    const rec = readLocalStore();
    if (rec.lastCompletedDate === today) {
      fetchCheckinStatus().catch(() => {});
      return false;
    }
    if (global.OasisVisualGuide && typeof global.OasisVisualGuide.isOpen === 'function' && global.OasisVisualGuide.isOpen()) {
      return false;
    }
    const roleModal = typeof document !== 'undefined' ? document.getElementById('role-onboard-modal') : null;
    if (roleModal && roleModal.classList.contains('show')) {
      const waitTimer = setInterval(() => {
        if (!roleModal.classList.contains('show')) {
          clearInterval(waitTimer);
          if (!hasCheckedInToday() && !hasSkipCheckinParam()) {
            openCheckinModal({ force: false });
          }
        }
      }, 400);
      return false;
    }
    return openCheckinModal({ force: false });
  }

  function init() {
    if (runtime.initialized) {
      syncHudPill();
      return;
    }
    runtime.initialized = true;
    ensureStyles();
    syncHudPill();
    if (typeof global.addEventListener === 'function') {
      const onLang = () => {
        syncHudPill();
        if (runtime.isOpen) renderModal();
      };
      global.addEventListener('oasis:lang-changed', onLang);
      global.addEventListener('oasis:langChanged', onLang);
    }
    setTimeout(() => {
      autoCheckOnBoot().catch(() => {});
    }, 650);
  }

  const OasisDailyCheckin = {
    VERSION: '32.6.0-overhead-status-3step',
    MOOD_OPTIONS,
    CHECKIN_DAILY_PTS,
    SKILL_RATE_DAILY_PTS,
    init,
    openCheckinModal,
    closeCheckinModal,
    openModal: openCheckinModal,
    closeModal: closeCheckinModal,
    checkStatus: fetchCheckinStatus,
    hasCheckedInToday,
    getSgtDateYmd,
    getPeerId,
    recordDownloadedWorkLocal,
    syncHudPill,
    maybeAutoPromptAfterGuide: () => {
      if (!hasSkipCheckinParam() && !hasCheckedInToday()) {
        setTimeout(() => {
          if (!hasCheckedInToday() && !runtime.isOpen) {
            openCheckinModal({ force: false });
          }
        }, 260);
      }
    },
    isOpen: () => Boolean(runtime.isOpen),
  };

  global.OasisDailyCheckin = OasisDailyCheckin;
  if (!global.OasisModules || typeof global.OasisModules !== 'object') {
    global.OasisModules = {};
  }
  global.OasisModules.DailyCheckin = OasisDailyCheckin;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init());
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
