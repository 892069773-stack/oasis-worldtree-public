/* ============================================================================
 * 《绿洲世界树（v22.0 极简清朗 · 去职级徽章、iAgent 报错排查、剧情陪伴灯塔与去盲盒版）》 靠近互动与圆润晶窗引擎
 * File: rpg_dialogue.js
 * Global Export: window.OasisDialogue
 * Owner: @rpg-dialogue
 *
 * v22.0 Clarity, Real iAgent Debugging & Storytelling Companionship Highlights:
 *  1. 🏛️ 东北门【知识画廊】（银狐首席鉴赏官·维克多）一等公民直达路由 + 鎏金画框实战范式品鉴；
 *  2. 👾【驯服野生 AI · iAgent 真实脱敏异常日志 #IA-409 排查与异步合击破盾】（支持贴入 Skill/护栏排查思路 + 一键提交合击破盾 ✨+80 + 💎×1）；
 *  3. ☀️ 清爽日常三目标（团队IM状态开启元气一天 / 世界树与灯塔真实发声或+1共鸣 / 老墨上传 Skill 资产包或跨部串门）+ 🧋 吧台/南门市场品牌周边礼遇（ANON-OASIS-XXXX 匿名核销码直兑）；
 *  4. 🪪 去职级徽章：同事与自身展示清爽角色标签（🧭BizDriver / 🚀ProdBuilder / 🏗️Architect）+ 探索/巧匠/共创宗师成长徽章；
 *  5. 🗼 西门海边灯塔【海风围炉夜话 · 守塔老爷爷陪聊】温情陪伴 + 物理级 `.rpg-slot-host` 晶窗隔离 (#GM-01)。
 * ============================================================================ */
(function (global) {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. HTML SAFE ESCAPER & CORE MODULE BRIDGES
  // --------------------------------------------------------------------------
  function safeText(val, fallback = '') {
    if (val === null || val === undefined) return fallback;
    if (typeof val === 'string') return val || fallback;
    if (typeof val === 'number' || typeof val === 'boolean') return String(val);
    if (typeof val === 'object') {
      const candidate = val.message ?? val.text ?? val.summary ?? val.reason ?? val.desc ?? val.title ?? val.name ?? val.code ?? '';
      if (typeof candidate === 'string' && candidate) return candidate;
      if (candidate && typeof candidate === 'object') return safeText(candidate, fallback);
      if (val.note && typeof val.note === 'object') return safeText(val.note, fallback);
      return fallback;
    }
    return fallback;
  }

  function esc(str) {
    const clean = safeText(str, '');
    if (global.DioramaState && typeof global.DioramaState.esc === 'function') {
      return global.DioramaState.esc(clean);
    }
    return clean
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getRpgLang() {
    try {
      if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
        const l = String(global.OasisI18n.getLang() || 'zh').toLowerCase();
        if (l.startsWith('en')) return 'en';
        if (l.startsWith('ja')) return 'ja';
      }
    } catch (_) {}
    return 'zh';
  }

  const RPG_TREE_I18N = {
    zh: {
      bpTabCompose: '🌙 一对一匿名倾诉',
      bpTabHistory: n => `💌 我的匿名倾诉记录 (${n})`,
      switchTreeBtn: '🌳 切回世界树模式',
      tabCompose: '✍️ 匿名留言 / 找 BP',
      tabWall: n => `💬 大家的心声 (${n})`,
      tabAnnounce: n => `📢 团队回应公告 (${n})`,
      bpIntroTitle: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）',
      bpIntroPill: '🔒 仅你与 BP 可见 · 绝不公开',
      bpIntroBody: '夜色安静，月光神殿里只有你和 BP。想聊工作节奏、人际困扰、发展困惑或任何不想公开的心事，都可以放心匿名倾诉——BP 完全不知道你是谁，全员不可见，只有 BP 能看到并一对一回复你。',
      visPubTitle: '🌍 公开心声（所有人可见）',
      visPubSub: '挂上世界树与同事共鸣交流（每日首次 +10✨）',
      visPrivTitle: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）',
      visPrivSub: '一对一私密直达真人 BP，绝不上公开墙（每日首次 +10✨）',
      reassureLeft: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）· 全站免填姓名工号',
      reassureBp: '🌙 一对一私密守护中 · 仅真人 BP 可读',
      reassurePriv: '🌙 私密树洞已开启 · 仅你自己与 BP 可见',
      reassurePub: '🛡️ 内容护栏自动温和润色，守护友善氛围',
      topicLabel: '话题分类：',
      phBp: '在这里放心匿名倾诉：工作节奏、协作困扰或任何想私下聊聊的心事（BP 完全不知道你是谁）…',
      phPriv: '写下想悄悄告诉 BP 的心里话（🔒 匿名与 BP 对话，BP 完全不知道你是谁，绝不公开上墙）…',
      phPub: '写下今天的工作想法、协作改进建议或实用点子（公开心声对同事可见）…',
      polishTitle: '把口语化匿名倾诉润色成自然温和的建设性表达',
      polishing: '✨ 润色中…',
      polishBtn: '✨ 帮我温和润色',
      restoreOrig: '↩️ 还原原话',
      submitting: '🪙 发送中…',
      submitBp: '🌙 匿名发给 BP (+10✨)',
      submitPriv: '🔒 匿名发给 BP (+10✨)',
      submitPub: '🪙 投币挂上世界树 (+10✨)',
      scopeDept: '🏡 本部门',
      scopeAll: '🌍 全绿洲',
      sortResonance: '🔥 共鸣优先',
      sortLatest: '🕒 最新',
      voteHit: n => `👍 答到了 (${n})`,
      voteMid: n => `😐 一般 (${n})`,
      voteMiss: n => `👎 没答到 (${n})`,
      leaveDefault: '先忙去啦',
      speakerBp: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）',
      speakerPriv: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）',
      speakerTree: '🌳 世界树 · 公开心声 & 🔒 匿名与 BP 对话',
      lineBp: '「🔒 匿名与 BP 对话（BP 完全不知道你是谁）。全员不可见，只有 BP 能看到并一对一陪你想办法。」',
      linePriv: '「🔒 匿名与 BP 对话（BP 完全不知道你是谁）· 全站免填姓名工号，这里说的话仅你自己和真人 BP 可见。」',
      lineTree: '「全站纯匿名体验 · 免填姓名工号。可以挂公开心声，或切到『🔒 匿名与 BP 对话（BP 完全不知道你是谁）』。」',
      palaceSpeaker: '🎁 星光兑换柜台 · 唯一匿名码换实物',
      palaceGreeting: '「欢迎来到【🎁 星光兑换】！平时坚持打卡与原创分享攒下的星光，可在此生成 OASIS-XXXX-XXXX 唯一匿名兑换码，线下找行政/BP 领实物，全程不问姓名工号！」',
      palaceLeave: '🚪 回全球产品事业群工区 / 我的工区',
    },
    en: {
      bpTabCompose: '🌙 1-on-1 Anon BP Chat',
      bpTabHistory: n => `💌 My Private Notes (${n})`,
      switchTreeBtn: '🌳 Back to World Tree',
      tabCompose: '✍️ Post / Anon BP Chat',
      tabWall: n => `💬 Team Voices (${n})`,
      tabAnnounce: n => `📢 Official Follow-ups (${n})`,
      bpIntroTitle: '🔒 Anonymous Chat with BP (BP never knows who you are)',
      bpIntroPill: '🔒 Visible Only to You & BP · Never Public',
      bpIntroBody: 'Everything shared here is 100% anonymous—BP never knows who you are, and teammates cannot see it. Feel free to talk about workload, team friction, or career questions 1-on-1.',
      visPubTitle: '🌍 Public Voice (Visible to Colleagues)',
      visPubSub: 'Post to the World Tree for peer resonance (+10✨ once/day)',
      visPrivTitle: '🔒 Anonymous Chat with BP (BP never knows who you are)',
      visPrivSub: 'Private 1-on-1 message to HRBP, never shown publicly (+10✨ once/day)',
      reassureLeft: '🔒 Anonymous Chat with BP (BP never knows who you are) · Zero Name/ID',
      reassureBp: '🌙 Private Moonlit Channel · Visible Only to BP',
      reassurePriv: '🌙 Private Mode On · Only You & BP Can Read',
      reassurePub: '🛡️ Friendly Community Guardrail Active',
      topicLabel: 'Topic:',
      phBp: 'Share anything privately with BP—workload, collaboration hurdles, or personal thoughts (BP never knows who you are)…',
      phPriv: 'Write a private note to BP (🔒 BP never knows who you are; never posted publicly)…',
      phPub: 'Share constructive workflow ideas, tool requests, or team suggestions…',
      polishTitle: 'Gently polish casual phrasing into constructive feedback',
      polishing: '✨ Polishing…',
      polishBtn: '✨ Gentle Polish',
      restoreOrig: '↩️ Restore Original',
      submitting: '🪙 Sending…',
      submitBp: '🌙 Send Anonymously to BP (+10✨)',
      submitPriv: '🔒 Send Anonymously to BP (+10✨)',
      submitPub: '🪙 Post to World Tree (+10✨)',
      scopeDept: '🏡 My Dept',
      scopeAll: '🌍 All GPD',
      sortResonance: '🔥 Top Resonance',
      sortLatest: '🕒 Latest',
      voteHit: n => `👍 Helpful (${n})`,
      voteMid: n => `😐 Okay (${n})`,
      voteMiss: n => `👎 Needs More (${n})`,
      leaveDefault: 'Back to Walk',
      speakerBp: '🔒 Anonymous Chat with BP (BP never knows who you are)',
      speakerPriv: '🔒 Anonymous Chat with BP (BP never knows who you are)',
      speakerTree: '🌳 World Tree · Public Voice & 🔒 Anon BP Chat',
      lineBp: '"🔒 Anonymous Chat with BP (BP never knows who you are). Invisible to peers—only BP reads and replies 1-on-1."',
      linePriv: '"🔒 Anonymous Chat with BP (BP never knows who you are). Zero name or ID—visible only to you and BP."',
      lineTree: '"100% anonymous—no name or ID needed. Share a public idea or switch to 🔒 Anonymous Chat with BP."',
      palaceSpeaker: '🎁 Starlight Store · Anonymous Merch Codes',
      palaceGreeting: '"Welcome to the Starlight Redemption Store! Save Starlight through steady participation to claim physical merch via unlinkable OASIS-XXXX-XXXX codes—zero name or ID asked!"',
      palaceLeave: '🚪 Back to My Workspace (GPD)',
    },
    ja: {
      bpTabCompose: '🌙 1対1 匿名BP相談',
      bpTabHistory: n => `💌 匿名相談履歴 (${n})`,
      switchTreeBtn: '🌳 世界樹モードへ戻る',
      tabCompose: '✍️ 匿名投稿 / BP相談',
      tabWall: n => `💬 みんなの声 (${n})`,
      tabAnnounce: n => `📢 公式フォロー回答 (${n})`,
      bpIntroTitle: '🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）',
      bpIntroPill: '🔒 自分とBPのみ閲覧可・完全非公開',
      bpIntroBody: 'ここは完全匿名の1対1相談窓口です。BPにもあなたが誰か一切分からず、他のメンバーにも公開されません。業務の悩みやキャリアの相談など安心して書いてください。',
      visPubTitle: '🌍 公開ボイス（全員に公開）',
      visPubSub: '世界樹に掛けてチームと共感・意見交換（1日1回 +10✨）',
      visPrivTitle: '🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）',
      visPrivSub: '公開ウォールには載せず、担当BPへ1対1で匿名送信（1日1回 +10✨）',
      reassureLeft: '🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）・氏名/社員番号不要',
      reassureBp: '🌙 1対1プライベート保護中・BPのみ閲覧可',
      reassurePriv: '🌙 非公開モード中・自分とBPのみ閲覧可',
      reassurePub: '🛡️ コミュニティ安心ガードレール有効',
      topicLabel: 'テーマ：',
      phBp: '業務の負荷や人間関係、相談したいことを自由にお書きください（BPにもあなたが誰か分かりません）…',
      phPriv: 'BPへこっそり伝えたいことを記入（🔒 BPにもあなたが誰か分からず、公開されません）…',
      phPub: '日々の改善アイデアやチームの工夫を書いてみましょう（公開ボイスとして共有されます）…',
      polishTitle: 'カジュアルな表現を穏やかで建設的な言葉に整えます',
      polishing: '✨ 調整中…',
      polishBtn: '✨ やさしく整える',
      restoreOrig: '↩️ 元の文に戻す',
      submitting: '🪙 送信中…',
      submitBp: '🌙 匿名でBPへ送る (+10✨)',
      submitPriv: '🔒 匿名でBPへ送る (+10✨)',
      submitPub: '🪙 世界樹に投稿 (+10✨)',
      scopeDept: '🏡 自部門',
      scopeAll: '🌍 全体',
      sortResonance: '🔥 共感順',
      sortLatest: '🕒 新着順',
      voteHit: n => `👍 納得 (${n})`,
      voteMid: n => `😐 ふつう (${n})`,
      voteMiss: n => `👎 要改善 (${n})`,
      leaveDefault: '閉じる',
      speakerBp: '🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）',
      speakerPriv: '🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）',
      speakerTree: '🌳 世界樹・公開ボイス & 🔒 匿名BP相談',
      lineBp: '「🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）。他の人には見えず、BPだけが1対1でお返事します。」',
      linePriv: '「🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）。氏名・社員番号不要で安心です。」',
      lineTree: '「完全匿名・氏名不要。公開ボイスを投稿するか、『🔒 BPと匿名チャット』に切り替えられます。」',
      palaceSpeaker: '🎁 スターライト交換所・匿名コードで実物交換',
      palaceGreeting: '「スターライト交換所へようこそ！日々の参加で貯めたスターライトで OASIS-XXXX-XXXX 匿名コードを発行し、氏名不要で実物グッズを受け取れます！」',
      palaceLeave: '🚪 マイワークスペース（国際事業部）へ戻る',
    },
  };

  function trRpgRuntime(str) {
    const raw = String(str ?? '');
    if (!raw) return raw;
    const lang = getRpgLang();
    if (lang === 'zh') return raw;
    try {
      if (global.OasisI18n && typeof global.OasisI18n.translateRuntimeText === 'function') {
        return global.OasisI18n.translateRuntimeText(raw, lang);
      }
    } catch (_) {}
    return raw;
  }

  function execFallbackCopyDom(val) {
    if (typeof document === 'undefined' || !document.body) return false;
    const prevFocus = document.activeElement;
    const ta = document.createElement('textarea');
    let ok = false;
    try {
      ta.value = val;
      ta.setAttribute('readonly', 'readonly');
      ta.setAttribute('aria-hidden', 'true');
      ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
      document.body.appendChild(ta);
      ta.focus({ preventScroll: true });
      ta.select();
      ta.setSelectionRange(0, val.length);
      ok = Boolean(document.execCommand && document.execCommand('copy'));
    } catch (_) {
      ok = false;
    } finally {
      if (ta.parentNode) ta.parentNode.removeChild(ta);
      if (prevFocus && typeof prevFocus.focus === 'function' && prevFocus.isConnected) {
        try { prevFocus.focus({ preventScroll: true }); } catch (_) {}
      }
    }
    return ok;
  }

  function safeCopyText(text) {
    const val = String(text ?? '');
    if (!val) return Promise.resolve(false);
    try {
      if (global.navigator && global.navigator.clipboard && typeof global.navigator.clipboard.writeText === 'function') {
        const p = global.navigator.clipboard.writeText(val);
        if (p && typeof p.then === 'function') {
          return p.then(
            () => true,
            () => execFallbackCopyDom(val)
          );
        }
      }
    } catch (_) {}
    return Promise.resolve(execFallbackCopyDom(val));
  }

  function pushDeskHistorySafe(kind, title, text) {
    const ds = getDS();
    const st = getState();
    const cleanText = String(text ?? '').trim();
    if (!cleanText) return;
    const entry = {
      id: `dh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: String(kind || 'note'),
      title: String(title || '工位记录'),
      text: cleanText,
      ts: new Date().toTimeString().slice(0, 5),
    };
    if (ds && typeof ds.pushDeskHistory === 'function') {
      try { ds.pushDeskHistory(entry); return; } catch (_) {}
    }
    if (st) {
      if (!Array.isArray(st.deskHistory)) st.deskHistory = [];
      st.deskHistory.unshift(entry);
      if (st.deskHistory.length > 8) st.deskHistory.length = 8;
    }
  }

  function getDS() {
    return global.DioramaState || null;
  }

  function getState() {
    const ds = getDS();
    const st = ds ? ds.state : null;
    if (!st || typeof st !== 'object') return null;
    if (!st.mats || typeof st.mats !== 'object' || Array.isArray(st.mats)) {
      try { st.mats = { wood: 0, leaf: 0, dew: 0, amber: 0, blueprint: 0 }; } catch (_) {}
    }
    if (!st.factors || typeof st.factors !== 'object' || Array.isArray(st.factors)) {
      try { st.factors = { voiceActive: 80, restHealth: 82, sunlightClose: 84, crossFlow: 78 }; } catch (_) {}
    }
    if (st.wardrobe === null || (st.wardrobe !== undefined && (typeof st.wardrobe !== 'object' || Array.isArray(st.wardrobe)))) {
      try { st.wardrobe = {}; } catch (_) {}
    }
    if (st.friends !== undefined && (st.friends === null || typeof st.friends !== 'object')) {
      try { st.friends = {}; } catch (_) {}
    }
    return st;
  }

  function getSgtTodayInfoSafe() {
    const nowMs = Date.now();
    const dateCtorMs = new Date().getTime();
    const clockShiftedViaNow = Math.abs(nowMs - dateCtorMs) > 60000;
    const ds = getDS();
    if (ds && !clockShiftedViaNow) {
      try {
        const key = typeof ds.getSgtDateKey === 'function'
          ? ds.getSgtDateKey()
          : (typeof ds.getDailyStatus === 'function' ? ds.getDailyStatus()?.dateKey : '');
        if (typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key)) {
          const parts = key.split('-').map(Number);
          return { ymd: key, daySeed: parts[2] + (parts[1] - 1) * 31 + parts[0] * 372 };
        }
      } catch (_) {}
    }
    const baseMs = clockShiftedViaNow ? nowMs : dateCtorMs;
    const sgt = new Date(baseMs + 8 * 3600 * 1000);
    const y = sgt.getUTCFullYear();
    const m = sgt.getUTCMonth() + 1;
    const d = sgt.getUTCDate();
    const ymd = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { ymd, daySeed: d + (m - 1) * 31 + y * 372 };
  }

  function isMutedSafe() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.isAudioMuted === 'function') {
      try { if (ds.isAudioMuted()) return true; } catch (_) {}
    }
    return Boolean(st && st.audioMuted);
  }

  function playSfx(kind) {
    try {
      if (isMutedSafe()) return;
      if (global.DioramaBiz && typeof global.DioramaBiz.playSfx === 'function') {
        global.DioramaBiz.playSfx(kind);
        return;
      }
      if (global.OasisAudio && typeof global.OasisAudio.sfx === 'function') {
        global.OasisAudio.sfx(kind);
      }
    } catch (_) {}
  }

  function emitVfxBurst(nx, ny, text, color, kind = 'sparkle') {
    const ds = getDS();
    const st = getState();
    const x = Number.isFinite(nx) ? nx : (st?.playerPos?.x ?? 0.5);
    const y = Number.isFinite(ny) ? ny : (st?.playerPos?.y ?? 0.5);
    if (global.DioramaEngine && typeof global.DioramaEngine.spawnFloatText === 'function' && text) {
      try {
        global.DioramaEngine.spawnFloatText(x, y, text, color || '#fde68a');
      } catch (_) {}
    }
    if (ds && typeof ds.emit === 'function') {
      ds.emit('vfx:burst', { x, y, kind, color: color || '#fde68a', text: text || '' });
    }
  }

  function notifyWhisper(msg) {
    const ds = getDS();
    if (ds && typeof ds.setLiveLog === 'function') {
      ds.setLiveLog(msg);
    } else if (global.DioramaUI && typeof global.DioramaUI.showWhisper === 'function') {
      global.DioramaUI.showWhisper(msg);
    }
  }

  // --------------------------------------------------------------------------
  // 2. DAILY BLIND BOX & 3-MINUTE GOALS HELPER (Seamless Sync with core_state)
  // --------------------------------------------------------------------------
  const DAILY_FORTUNES = [
    {
      rank: '🌟 今日灵感卡 · 准点下班运',
      good: '小贴士：甩出一张「免开会拍板卡」，傍晚六点半准时溜去吃肉骨茶',
      bad: '少踩坑：晚上九点半还在群里回「收到，我马上看」',
    },
    {
      rank: '🍀 今日顺畅卡 · 代码一遍过',
      good: '小贴士：去茶水间找林叔换杯冰拉茶，需求一次过审不返工',
      bad: '少踩坑：憋着委屈不吭声（去北门给大树提条建议立马顺心！）',
    },
    {
      rank: '✨ 今日惊喜卡 · 轻松好心情',
      good: '小贴士：去东门基地收一波积分，顺路找游走商人抄一条 AI 实战秘籍',
      bad: '少踩坑：空手硬闯大白鹅领地',
    },
    {
      rank: '🍊 今日暖阳卡 · 专注高效率',
      good: '小贴士：开个 25 分钟专注钟一口气搞定活儿，基地产积分飙升 25%',
      bad: '少踩坑：自己一个人硬扛跨国时差拉会',
    },
  ];

  function ensureDailyState() {
    const st = getState();
    if (!st) return null;
    if (!st.daily || typeof st.daily !== 'object') {
      st.daily = {
        boxOpened: false,
        fortune: null,
        lastRewardText: '',
        tasks: {
          box: false,
          tree: Boolean(st.sanctuaryRevealed),
          work: false,
        },
        bonusClaimed: false,
        streak: 3,
      };
    }
    if (!st.daily.tasks || typeof st.daily.tasks !== 'object') {
      st.daily.tasks = {
        box: Boolean(st.daily.boxOpened || st.daily.blindBoxOpened),
        tree: Boolean(st.sanctuaryRevealed),
        work: false,
      };
    }
    return st.daily;
  }

  function markDailyStep(stepKey) {
    const ds = getDS();
    const mapped =
      stepKey === 'box' ? 'open_blindbox' :
      stepKey === 'tree' ? 'visit_tree' :
      stepKey === 'work' ? 'workshop_or_social' :
      stepKey;
    if (ds && typeof ds.completeDailyTask === 'function') {
      try { ds.completeDailyTask(mapped); return; } catch (_) {}
    }
    const d = ensureDailyState();
    if (!d) return;
    if (stepKey === 'box') d.tasks.box = true;
    if (stepKey === 'tree') d.tasks.tree = true;
    if (stepKey === 'work') d.tasks.work = true;
  }

  function normalizeFortune(f, fallbackReward = '') {
    if (!f || typeof f !== 'object') return null;
    const rawGood = String(f.yi || f.good || '早点搞定手头活儿，准点下班吃顿好的');
    const rawBad = String(f.ji || f.bad || '晚上八点后临时拉会');
    return {
      rank: f.tag || f.rank || f.title || '🌟 今日早安灵感卡',
      good: rawGood.startsWith('小贴士') ? rawGood : `💡 小贴士：${rawGood.replace(/^宜：/, '')}`,
      bad: rawBad.startsWith('少踩坑') ? rawBad : `🌿 少踩坑：${rawBad.replace(/^忌：/, '')}`,
      comment: f.comment || '',
      rewardSummary: f.rewardSummary || fallbackReward || '早安奖励已揣进兜里',
    };
  }

  function getDailyProgressInfo() {
    const ds = getDS();
    if (ds && typeof ds.getDailyStatus === 'function') {
      try {
        const s = ds.getDailyStatus();
        if (s && typeof s === 'object') {
          const normFortune = normalizeFortune(s.fortune);
          const rawTasks = Array.isArray(s.tasks) ? s.tasks : [];
          const items = rawTasks.length > 0
            ? rawTasks.map((t, idx) => ({
                id: t.id,
                done: Boolean(t.done),
                label: t.id === 'open_blindbox' || idx === 0
                  ? '① 同步团队IM状态开启元气一天'
                  : (t.id === 'visit_tree' || idx === 1
                    ? '② 世界树/灯塔真实发声或+1共鸣'
                    : '③ 老墨上传 Skill 资产包或跨部串门'),
                target: t.id === 'open_blindbox' ? 'my_desk' : (t.id === 'visit_tree' ? 'sanctuary' : 'workshop'),
              }))
            : [
                { id: 'open_blindbox', done: Boolean(s.blindboxOpened), label: '① 同步团队IM状态开启元气一天', target: 'my_desk' },
                { id: 'visit_tree', done: Boolean(getState()?.sanctuaryRevealed), label: '② 世界树/灯塔真实发声或+1共鸣', target: 'sanctuary' },
                { id: 'workshop_or_social', done: false, label: '③ 老墨上传 Skill 资产包或跨部串门', target: 'workshop' },
              ];
          return {
            doneCount: Number(s.doneCount ?? items.filter(x => x.done).length),
            total: Number(s.totalCount || 3),
            boxOpened: Boolean(s.blindboxOpened),
            fortune: normFortune,
            lastRewardText: normFortune?.rewardSummary || '',
            bonusClaimed: Boolean(s.allBonusClaimed),
            streak: Number(s.streakDays || 1),
            items,
          };
        }
      } catch (_) {}
    }

    const st = getState();
    const d = ensureDailyState() || { boxOpened: false, tasks: {}, bonusClaimed: false, streak: 3 };
    const tBox = Boolean(d.boxOpened || d.blindboxOpened || d.tasks?.box);
    const tTree = Boolean(d.tasks?.tree || st?.sanctuaryRevealed);
    const tWork = Boolean(d.tasks?.work || d.tasks?.workshop || d.tasks?.bazaar);
    const items = [
      { id: 'open_blindbox', done: tBox, label: '① 同步团队IM状态开启元气一天', target: 'my_desk' },
      { id: 'visit_tree', done: tTree, label: '② 世界树/灯塔真实发声或+1共鸣', target: 'sanctuary' },
      { id: 'workshop_or_social', done: tWork, label: '③ 老墨上传 Skill 资产包或跨部串门', target: 'workshop' },
    ];
    const doneCount = items.filter(x => x.done).length;
    return {
      doneCount,
      total: 3,
      boxOpened: tBox,
      fortune: normalizeFortune(d.fortune, d.lastRewardText),
      lastRewardText: d.lastRewardText || '',
      bonusClaimed: Boolean(d.bonusClaimed || d.allBonusClaimed),
      streak: Number(d.streakDays || d.streak || 3),
      items,
    };
  }

  function triggerUnboxMorningGift(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return null;

    // 1:1 Native Delegation to core_state.js v3.0 `openDailyBlindbox()`
    if (typeof ds.openDailyBlindbox === 'function') {
      const preOpened = Boolean(ds.getDailyStatus && ds.getDailyStatus().blindboxOpened);
      const res = ds.openDailyBlindbox();
      const status = typeof ds.getDailyStatus === 'function' ? ds.getDailyStatus() : null;
      const fortune = normalizeFortune(res?.fortune || status?.fortune);
      const rewardText = fortune?.rewardSummary || res?.rewardSummary || '🪵木头 + 🍃新鲜叶子 + ✨积分';
      if (!preOpened) {
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, `🎁 ${fortune?.rank || '早安好运'}!`, '#fde047', 'celebrate');
      }
      return {
        ok: true,
        already: Boolean(preOpened || res?.alreadyOpened),
        fortune: fortune || DAILY_FORTUNES[0],
        rewardText,
      };
    }

    const d = ensureDailyState();
    if (d.boxOpened || d.blindboxOpened) {
      return {
        already: true,
        fortune: normalizeFortune(d.fortune, d.lastRewardText) || DAILY_FORTUNES[0],
        rewardText: d.lastRewardText || '🪵木头×2 + 🍃绿叶×2 + ✨25积分',
      };
    }

    const picked = DAILY_FORTUNES[Math.floor(Math.random() * DAILY_FORTUNES.length)];
    ds.updateMats({ wood: 2, leaf: 2 });
    ds.addPoints(25, 'season_reward');
    const rewardText = '🪵木头×2 + 🍃绿叶×2 + ✨25积分';

    d.boxOpened = true;
    d.blindboxOpened = true;
    d.tasks.box = true;
    d.fortune = picked;
    d.lastRewardText = rewardText;

    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, `☀️ ${picked.rank} · ${rewardText}`, '#fde047', 'celebrate');
    ds.setLiveLog(`☀️ 早安元气礼已领！【${picked.rank}】获得 ${rewardText}！`);
    return { ok: true, fortune: picked, rewardText };
  }

  function triggerClaimDailyGrandBonus(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    if (typeof ds.claimDailyAllBonus === 'function') {
      const r = ds.claimDailyAllBonus();
      if (r && r.ok !== false) {
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, '🎆 今日满贯 +60✨ +1💎 +1🧪!', '#fde047', 'celebrate');
        return { ok: true };
      }
      return { ok: false };
    }

    const info = getDailyProgressInfo();
    if (info.doneCount < 3) return { ok: false, reason: 'incomplete' };
    const d = ensureDailyState();
    if (d.bonusClaimed) return { ok: false, reason: 'claimed' };
    d.bonusClaimed = true;
    d.streak = (d.streak || 3) + 1;
    ds.addPoints(10, 'season_reward');
    ds.updateMats({ amber: 1 });
    st.potions = (st.potions || 0) + 1;
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, '🎆 今日3件事全搞定 +10✨ +1💎 +1🧪!', '#fde047', 'celebrate');
    return { ok: true, streak: d.streak };
  }

  // Six Cardinal Map Topology (`'gallery'` and `'neighbor'` preserved cleanly — NEVER force-redirected!)
  const SIX_CARDINAL_MAPS = [
    { id: 'studio',     icon: '🏢', shortLabel: '🏢 全球产品事业群工区 / 我的工区', label: '🏢 全球产品事业群工区 / 我的工区', portalCoords: { x: 0.500, y: 0.520 }, desc: '自由漫步、挂今日头顶状态 (+10✨)、随身换装与直通各核心区域' },
    { id: 'sanctuary',  icon: '🌳', shortLabel: '🌳 世界树',         label: '🌳 世界树 · 公开心声 & 🔒 匿名与 BP 对话', portalCoords: { x: 0.500, y: 0.175 }, desc: '全站纯匿名体验 · 公开心声墙、匿名与 BP 对话及团队回应公告' },
    { id: 'gallery',    icon: '🏆', shortLabel: '🏆 GPD Top Skill', label: '🏆 GPD Top Skill · 同事真实试用榜单', portalCoords: { x: 0.855, y: 0.215 }, desc: '同事下载试用后人工打分精选，实用 Skill 一键下载试用' },
    { id: 'workshop',   icon: '🌱', shortLabel: '🌱 本部门 Skill 基地',     label: '🌱 本部门 Skill 基地 · 原创上传 & 灵宠串门', portalCoords: { x: 0.925, y: 0.515 }, desc: '上传原创 Skill (+35✨) · 带灵宠去隔壁基地串门 (+5~10✨)' },
    { id: 'palace',     icon: '🎁', shortLabel: '🎁 星光兑换',       label: '🎁 星光兑换 · 唯一兑换码换实物', portalCoords: { x: 0.500, y: 0.855 }, desc: '用星光直兑公司实物好礼 · 唯一兑换码 (OASIS-XXXX-XXXX) 找行政/BP领奖' },
    { id: 'lighthouse', icon: '🔒', shortLabel: '🔒 匿名与 BP 对话', label: '🔒 匿名与 BP 对话（BP 完全不知道你是谁）', portalCoords: { x: 0.085, y: 0.515 }, desc: '全站纯匿名体验 · BP 完全不知道你是谁' },
  ];

  function normalizeSixMapId(rawMapId) {
    const raw = String(rawMapId || '').trim().toLowerCase();
    if (raw === 'gallery' || raw === 'knowledge_gallery' || raw === 'northeast_gallery') return 'gallery';
    if (raw === 'neighbor') return 'neighbor';
    if (raw === 'bazaar') return 'workshop';
    if (SIX_CARDINAL_MAPS.some(m => m.id === raw)) return raw;
    return raw || 'studio';
  }

  function teleportToMapSafe(mapId, opts = {}) {
    const ds = getDS();
    const st = getState();
    const dest = normalizeSixMapId(mapId);
    const meta = SIX_CARDINAL_MAPS.find(m => m.id === dest) || (dest === 'neighbor' ? { id: 'neighbor', label: '🌸 兄弟部门花园' } : SIX_CARDINAL_MAPS[0]);
    if (!opts.keepDialogueOpen) close('teleport_' + dest);
    playSfx('portal');

    if (st && st.currentMap === dest) {
      if (dest === 'studio' && opts.x !== undefined && global.DioramaEngine && typeof global.DioramaEngine.walkTo === 'function') {
        global.DioramaEngine.walkTo(opts.x, opts.y);
      }
      if (!opts.silent) notifyWhisper(`📍 你现在就在【${meta.label}】啦，鼠标直接点击目标即可交互，无需背按键～`);
      return true;
    }

    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene(dest, Object.assign({ viaPortal: true }, opts));
    } else if (ds && typeof ds.switchMap === 'function') {
      ds.switchMap(dest, Object.assign({ viaPortal: true }, opts));
    } else if (st) {
      st.currentMap = dest;
      ds?.emit?.('map:changed', { to: dest, mapId: dest });
    }
    if (!opts.silent) notifyWhisper(`✨ 已直达【${meta.label}】！`);
    return true;
  }

  // Pet Dog "Xiaodu" Lead-the-Way Helper
  function leadWithXiaodu(targetKey, fallbackCoords, whisperText) {
    const ds = getDS();
    const st = getState();
    const rawKey = String(targetKey || '').toLowerCase();
    if (rawKey === 'wardrobe' || rawKey === 'self_avatar') {
      openSelfAvatarWardrobe();
      return true;
    }
    const safeKey = rawKey === 'bazaar'
      ? 'workshop'
      : (rawKey === 'gallery' || rawKey === 'knowledge_gallery')
        ? 'gallery'
        : targetKey;
    const mapMeta = SIX_CARDINAL_MAPS.find(m => m.id === String(safeKey).toLowerCase());
    const safeCoords = rawKey === 'bazaar'
      ? { x: 0.925, y: 0.515 }
      : (fallbackCoords || mapMeta?.portalCoords || null);

    close('pet_lead');
    if (ds && typeof ds.markPetGreeted === 'function') {
      try { ds.markPetGreeted(); } catch (_) {}
    }
    if (ds && typeof ds.setPetLeadTarget === 'function') {
      try { ds.setPetLeadTarget(rawKey === 'bazaar' ? 'wandering_merchant' : safeKey); } catch (_) {}
    }
    if (whisperText) notifyWhisper(whisperText);
    playSfx('coin');

    if (global.DioramaEngine && typeof global.DioramaEngine.leadPlayerWithPet === 'function') {
      try {
        const handled = global.DioramaEngine.leadPlayerWithPet(safeKey);
        if (handled !== false) return true;
      } catch (_) {}
    }

    if (String(safeKey).toLowerCase() === 'gallery' && st && st.currentMap !== 'gallery') {
      if (st.currentMap === 'studio' && global.DioramaEngine && typeof global.DioramaEngine.walkTo === 'function' && safeCoords) {
        global.DioramaEngine.walkTo(safeCoords.x, safeCoords.y);
        return true;
      }
      return teleportToMapSafe('gallery', { keepDialogueOpen: true, silent: Boolean(whisperText) });
    }

    if (st && st.currentMap === 'studio' && global.DioramaEngine && typeof global.DioramaEngine.walkTo === 'function' && safeCoords) {
      global.DioramaEngine.walkTo(safeCoords.x, safeCoords.y);
      return true;
    }
    if (mapMeta && st && st.currentMap !== mapMeta.id) {
      return teleportToMapSafe(mapMeta.id, { keepDialogueOpen: true, silent: Boolean(whisperText) });
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // 2B. V3.5 COWORKER FRIENDSHIP, DEPT REVEAL & 1-ON-1 FREE CHAT ADAPTER
  // --------------------------------------------------------------------------
  const FALLBACK_DEPTS = [
    { dept: '绿洲国际 GPD · 搜索策略组', deptShort: 'GBU搜索组' },
    { dept: '新加坡研发中心 · 智能体平台组', deptShort: 'SG智能体组' },
    { dept: '商业化增长 · 东南亚本地化组', deptShort: '东南亚本地化' },
    { dept: 'AI 原生应用产品组', deptShort: 'AI产品组' },
    { dept: '跨国清结算与合规工程组', deptShort: '清结算工程组' },
    { dept: '多模态基础架构组', deptShort: '多模态架构组' },
  ];

  const FALLBACK_ALIASES = ['阿柴', '小橘', '团子', '阿泽', '阿呆', '咪咪', '小黄', '果果', '圆圆', '波波', '花花', '栗子'];

  function resolveCwId(entity) {
    if (!entity) return 'cw_D-01_0';
    if (typeof entity === 'string') return entity;
    return String(entity.coworker?.id || entity.cwId || entity.id || `cw_${entity.deskCode || 'D-01'}_0`);
  }

  function hashStr(str) {
    let h = 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function resolveGrowthBadgeLabel(rawLevel, idx = 0) {
    const s = String(rawLevel || '').trim().toLowerCase();
    if (/^(?:[l]?3|master|scale|co[_-]?creator)$/.test(s) || s.includes('共创') || s.includes('宗师') || s.includes('3阶')) {
      return '👑 3阶·宗师';
    }
    if (/^(?:[l]?2|artisan|craftsman|independent)$/.test(s) || s.includes('巧匠') || s.includes('实操') || s.includes('2阶')) {
      return '🌟 2阶·巧匠';
    }
    if (/^(?:[l]?1|explorer)$/.test(s) || s.includes('探索') || s.includes('新芽') || s.includes('1阶')) {
      return '🌱 1阶·新芽';
    }
    return (idx % 3 === 1) ? '👑 3阶·宗师' : '🌟 2阶·巧匠';
  }

  function getOasisTierSafe() {
    const ds = getDS();
    if (ds && typeof ds.getOasisTierProgress === 'function') {
      try {
        const tp = ds.getOasisTierProgress();
        if (tp && typeof tp === 'object' && tp.tierBadge) {
          return tp;
        }
      } catch (_) {}
    }
    const st = getState();
    const fallbackBadge = resolveGrowthBadgeLabel(st?.pizzaGrowthBadge || st?.pizzaLevel || 'explorer', 0);
    const tierNum = fallbackBadge.includes('3阶') ? 3 : (fallbackBadge.includes('2阶') ? 2 : 1);
    return {
      tierNum,
      tierBadge: fallbackBadge,
      tierTitle: fallbackBadge,
      exp: tierNum === 3 ? 300 : (tierNum === 2 ? 120 : 30),
      nextExp: tierNum === 3 ? 300 : (tierNum === 2 ? 300 : 100),
      pct: tierNum === 3 ? 100 : 40,
      isMax: tierNum >= 3,
      nextHint: tierNum >= 3 ? '已达最高阶宗师' : '上传作品种田或逛画廊即可攒经验升阶',
    };
  }

  const FALLBACK_AVATAR_SPECIES = [
    { id: 'otter',       icon: '🦦', name: '小水獭' },
    { id: 'capybara',    icon: '🦫', name: '卡皮巴拉' },
    { id: 'shiba',       icon: '🐕', name: '元气柴犬' },
    { id: 'redpanda',    icon: '🐾', name: '小熊猫' },
    { id: 'cat',         icon: '🐱', name: '奶糖三花猫' },
    { id: 'bunny',       icon: '🐰', name: '粉耳兔' },
    { id: 'corgi',       icon: '🐶', name: '短腿柯基' },
    { id: 'goose',       icon: '🦢', name: '大白鹅' },
    { id: 'nailong',     icon: '🐲', name: '软萌小奶龙' },
    { id: 'cloudspirit', icon: '☁️', name: '棉花糖云团' },
  ];

  function getAvatarSpeciesMetaSafe() {
    const ds = getDS();
    const st = getState();
    const list = (ds && Array.isArray(ds.AVATAR_SPECIES_LIST) && ds.AVATAR_SPECIES_LIST.length > 0)
      ? ds.AVATAR_SPECIES_LIST
      : FALLBACK_AVATAR_SPECIES;
    const curId = String(st?.avatarSpecies || 'otter');
    return list.find(x => x && x.id === curId) || list[0] || FALLBACK_AVATAR_SPECIES[0];
  }

  function randomizeAvatarSpeciesSafe(entity) {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.randomizeAvatarSpecies === 'function') {
      try {
        const res = ds.randomizeAvatarSpecies();
        const meta = (res && typeof res === 'object' && (res.name || res.label)) ? res : getAvatarSpeciesMetaSafe();
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🐾 变身【${meta.icon || '🐾'}${meta.name || meta.label}】!`, '#fde047', 'celebrate');
        return meta;
      } catch (_) {}
    }
    const list = (ds && Array.isArray(ds.AVATAR_SPECIES_LIST) && ds.AVATAR_SPECIES_LIST.length > 0)
      ? ds.AVATAR_SPECIES_LIST
      : FALLBACK_AVATAR_SPECIES;
    const curId = String(st?.avatarSpecies || 'otter');
    const pool = list.filter(x => x && x.id !== curId);
    const pick = pool[Math.floor(Math.random() * pool.length)] || list[0];
    if (ds && typeof ds.setAvatarSpecies === 'function') {
      try { ds.setAvatarSpecies(pick.id); } catch (_) {}
    } else if (st) {
      st.avatarSpecies = pick.id;
      ds?.emit?.('avatar:speciesChanged', { speciesId: pick.id, species: pick });
    }
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🐾 变身【${pick.icon || '🐾'}${pick.name || pick.label}】!`, '#fde047', 'celebrate');
    return pick;
  }

  function stripLegacyLevelFromBadge(rawBadge, fallbackBadge) {
    const cleaned = String(rawBadge || '').replace(/[·•\s-]*[lL][1-3]\b/g, '').trim();
    return cleaned || fallbackBadge;
  }

  function resolveCoworkerPizzaMeta(rawRole, idx, rawLevel) {
    const s = String(rawRole || '').trim().toLowerCase();
    let roleId = 'ProdBuilder';
    let icon = '🚀';
    if (s === 'architect' || s.includes('架构')) {
      roleId = 'Architect';
      icon = '🏗️';
    } else if (s === 'bizdriver' || s === 'biz_driver' || s === 'business driver' || s.includes('业务') || s.includes('商业') || s.includes('biz')) {
      roleId = 'BizDriver';
      icon = '🧭';
    }
    const growthBadge = resolveGrowthBadgeLabel(rawLevel, idx);
    return {
      roleId,
      icon,
      level: growthBadge,
      growthBadge,
      badge: `${icon}${roleId}`,
    };
  }

  function getCoworkerProfileSafe(cwId, entity) {
    const ds = getDS();
    const cw = entity?.coworker || {};
    const deskCode = entity?.deskCode || cw.deskCode || (String(cwId).match(/D-\d{2}/)?.[0]) || 'D-08';
    const rawFromDs = (ds && typeof ds.getCoworkerProfile === 'function')
      ? ds.getCoworkerProfile(cwId, cw)
      : null;

    const h = hashStr(cwId);
    const fbDept = FALLBACK_DEPTS[h % FALLBACK_DEPTS.length];
    const fbAlias = FALLBACK_ALIASES[h % FALLBACK_ALIASES.length];
    const p = rawFromDs || {};

    const parsedIdIdx = Number((String(p.cwId || cwId).match(/cw_(\d+)$/) || [])[1]);
    const resolvedIdx = Number.isFinite(Number(p.idx ?? cw.idx ?? entity?.idx))
      ? Number(p.idx ?? cw.idx ?? entity?.idx)
      : (Number.isFinite(parsedIdIdx) ? parsedIdIdx : (h % 22));
    const roleVal = p.pizzaRole || p.role || cw.pizzaRole || cw.role || 'Product Builder';
    const levelVal = p.growthBadge || p.pizzaLevel || p.level || p.maturityLevel || cw.pizzaLevel || cw.level || '';
    const pizzaMeta = resolveCoworkerPizzaMeta(roleVal, resolvedIdx, levelVal);

    return {
      id: p.cwId || cwId,
      idx: resolvedIdx,
      deskCode: p.deskCode || deskCode,
      anonName: p.anonName || p.name || cw.name || entity?.name || `工位小伙伴 (${deskCode})`,
      alias: p.alias || p.nickname || cw.alias || fbAlias,
      dept: p.trueDept || p.dept || p.department || p.deptName || fbDept.dept,
      deptShort: p.trueDeptShort || p.deptShort || fbDept.deptShort,
      portrait: p.portrait || null,
      affinity: Number(p.affinity || 0),
      giftedTeaToday: Boolean(p.giftedTeaToday),
      signature: p.signature || p.bio || p.mood || cw.bubble || '专心敲键盘中，递枚同心信物交个朋友吧～',
      role: roleVal,
      pizzaRole: pizzaMeta.roleId,
      pizzaIcon: pizzaMeta.icon,
      pizzaLevel: pizzaMeta.growthBadge,
      growthBadge: pizzaMeta.growthBadge,
      pizzaBadge: stripLegacyLevelFromBadge(p.pizzaBadge || p.roleBadge || cw.pizzaBadge, pizzaMeta.badge),
    };
  }

  function checkIsFriend(cwId) {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.isFriend === 'function') {
      try { return Boolean(ds.isFriend(cwId)); } catch (_) {}
    }
    return Boolean(st?.friends && st.friends[cwId]);
  }

  function getFriendTokensCount() {
    const st = getState();
    return Math.max(0, Math.floor(Number(st?.friendTokens ?? 0)));
  }

  function checkHasFriendKiosk() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.hasBuiltFriendKiosk === 'function') {
      try { return Boolean(ds.hasBuiltFriendKiosk()); } catch (_) {}
    }
    return Boolean((st?.pads || []).some(p => p && p.buildingId === 'friend_kiosk'));
  }

  function doCraftFriendToken(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false, reason: 'no_state' };

    if (typeof ds.craftFriendToken === 'function') {
      const res = ds.craftFriendToken();
      if (res && res.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, '+1 🤝同心信物!', '#fde047', 'celebrate');
      }
      return res || { ok: false };
    }

    if (!checkHasFriendKiosk()) {
      return { ok: false, reason: 'need_building', message: '需要先在东门小院空石台花 2🪵木头 + 2🍃新鲜叶子 盖一座【💌 同心信物小铺】才能兑换哟！' };
    }
    if ((st.mats?.wood || 0) < 1 || (st.mats?.leaf || 0) < 1 || (st.points || 0) < 25) {
      return { ok: false, reason: 'insufficient', message: '材料还差一点点：兑换 1 枚【🤝 同心信物】需要 1🪵木头 + 1🍃新鲜叶子 + 25✨积分！' };
    }
    ds.updateMats({ wood: -1, leaf: -1 });
    ds.addPoints(-25, 'store_redeem');
    st.friendTokens = getFriendTokensCount() + 1;
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, '+1 🤝同心信物!', '#fde047', 'celebrate');
    ds.setLiveLog(`🤝 兑换成功！拿到 1 枚【同心信物】（当前共 ${st.friendTokens} 枚），回大厅鼠标直接点击同事即可加好友！`);
    return { ok: true, friendTokens: st.friendTokens };
  }

  function doRequestAddFriend(cwId, entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const profile = getCoworkerProfileSafe(cwId, entity);
    if (typeof ds.requestAddFriend === 'function') {
      const res = ds.requestAddFriend(cwId, profile);
      if (res && res.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, `💛 与 ${profile.alias} 结为专属好友!`, '#fbbf24', 'celebrate');
      }
      return res || { ok: false };
    }

    if (checkIsFriend(cwId)) return { ok: true, already: true };
    if (!st.friends || typeof st.friends !== 'object') st.friends = {};
    if (!st.friendChats || typeof st.friendChats !== 'object') st.friendChats = {};
    st.friends[cwId] = {
      id: cwId,
      alias: profile.alias,
      deskCode: profile.deskCode,
      dept: profile.dept,
      deptShort: profile.deptShort,
      addedAt: Date.now(),
    };
    if (!Array.isArray(st.friendChats[cwId]) || st.friendChats[cwId].length === 0) {
      st.friendChats[cwId] = [
        {
          from: 'friend',
          text: `嗨！很高兴认识你🤝！我是【${profile.dept}】的${profile.alias}，以后在工区看到我头顶的小黄心（只有你能看见哈），随时过来找我打字摸鱼聊天！`,
          ts: '刚刚',
        },
      ];
    }
    markDailyStep('work');
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, `💛 与 ${profile.alias} 成为好友!`, '#fbbf24', 'celebrate');
    ds.emit('friend:added', { cwId, profile, x: entity?.x, y: entity?.y });
    ds.setLiveLog(`💛 好友申请通过！你与【${profile.deptShort} · ${profile.alias}】结为专属好友（头顶标识与部门仅你可见）！`);
    return { ok: true, profile };
  }

  function getFriendMessages(cwId, entity) {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getFriendChat === 'function') {
      try {
        const list = ds.getFriendChat(cwId);
        if (Array.isArray(list)) return list;
      } catch (_) {}
    }
    const profile = getCoworkerProfileSafe(cwId, entity);
    if (st && st.friendChats && Array.isArray(st.friendChats[cwId]) && st.friendChats[cwId].length > 0) {
      return st.friendChats[cwId];
    }
    return [
      {
        from: 'friend',
        text: `嗨！我是【${profile.dept}】的${profile.alias}，随时打字跟我聊聊天呀～`,
        ts: '刚刚',
      },
    ];
  }

  function generateFallbackFriendReply(profile, userText) {
    const t = String(userText || '');
    const deptShort = profile?.deptShort || '咱们组';
    const deptFull = profile?.dept || '跨国协作组';
    if (/茶|咖啡|拉茶|奶茶|咖椰|吐司|拿铁|下午茶/.test(t)) {
      return `走起走起🧋！刚好去右上角林叔茶水间点两杯少甜冰拉茶配咖椰吐司，我们【${deptShort}】下午就靠这口提神啦！`;
    }
    if (/吃|饭|饿|午饭|晚饭|鸡饭|肉骨茶|食堂|夜宵/.test(t)) {
      return `哈哈说到吃我就不困了🍗！中午去楼下整盘海南鸡饭加冰薏米水咋样？吃完散步回工位元气满满！`;
    }
    if (/衣|穿|裙|外套|卫衣|汉服|好看|帅|美|潮搭|随身衣橱|新换/.test(t)) {
      return `哇塞你今天这身新衣服绝了👗✨！配色超显精神，待会点自己小人打开随身衣橱，拉我一起拍张【四大实景旅拍拍立得】留念呀！`;
    }
    if (/下班|溜|准点|收工|回家|收尾/.test(t)) {
      return `必须痛快收尾✨！手头最后两行调通，发张异步拍板卡同步进展咱们就去吹海风喝拉茶！`;
    }
    if (/代码|接口|联调|发版|上线|报错|查问题|测试|排期/.test(t)) {
      return `别慌别慌💻！我们【${deptShort}】刚整理了 3 套救急秘籍放在跨部门展台秘籍机里，有需要联调开绿灯随时喊我！`;
    }
    if (/开会|拉会|周报|纪要|忙|累|困|头疼/.test(t)) {
      return `抱抱老朋友☕！长会直接甩一张 15 分钟三行拍板纪要卡过去，别硬扛，去海岬树洞听听海浪喘口气～`;
    }
    if (/新加坡|天气|下雨|暴雨|公假|签证|狮城|防晒/.test(t)) {
      return `狮城午后阵雨说来就来🌦️，包里记得常备晴雨伞和薄外套！碰上连休公假咱们还能约着去东海岸骑车！`;
    }
    if (/展台|采风|串门|看门鹅|木头|叶子|大树|集章|护照/.test(t)) {
      return `哈哈去六大邻部展台串门采风记得顺手盖满【🛂 6/6 采风集章护照】领星光与紫水晶礼盒，还能复用各组好作品🦢！`;
    }
    if (/周末|休假|年假|放假|旅游|躺平/.test(t)) {
      return `太棒啦🏖️！休假前在 D-08 工位 30 秒生成一张清爽代班交接单，早安打卡周末休假也绝不断签，安心去玩！`;
    }
    if (/棒|厉害|牛|赞|谢谢|感谢|靠谱|加油/.test(t)) {
      return `嘿嘿被老朋友夸得心里暖洋洋的💛！跟靠谱搭子一块干活就是舒心，咱们继续互相打掩护！`;
    }
    if (/早|晚安|你好|嗨|哈喽|在吗|hi|hello/i.test(t)) {
      return `嗨老朋友💛！今天同步团队IM状态开启元气一天了吗？在【${deptFull}】随时给你留着热茶，常来聊！`;
    }
    return `收到啦～跟老朋友畅聊几句浑身轻松✨！咱们【${deptShort}】随时给你留着少甜冰拉茶，忙完这波准点收工！`;
  }

  function doSendFriendMessage(cwId, rawText, entity, onUpdated) {
    const ds = getDS();
    const st = getState();
    const clean = String(rawText || '').trim();
    if (!clean || !ds || !st) return false;

    markDailyStep('work');
    playSfx('type');

    const profile = getCoworkerProfileSafe(cwId, entity);

    // v33.0: Prefer live AI coworker persona dialogue when DioramaAI.chatWithPersona is available
    if (global.DioramaAI && typeof global.DioramaAI.chatWithPersona === 'function') {
      // IMPORTANT: `ds.getFriendChat(cwId)` returns a cloned copy under normalized `cw_${idx}`, so mutate backing store directly!
      const backing = (ds.raw && typeof ds.raw === 'object') ? ds.raw : st;
      const chatKey = (profile && profile.id)
        ? String(profile.id)
        : (Number.isInteger(profile && profile.idx) ? `cw_${profile.idx}` : String(cwId));
      if (!backing.friendChats || typeof backing.friendChats !== 'object') backing.friendChats = {};
      if (!Array.isArray(backing.friendChats[chatKey]) || backing.friendChats[chatKey].length === 0) {
        backing.friendChats[chatKey] = getFriendMessages(cwId, entity).map(m => ({ ...m }));
      }
      const chatArr = backing.friendChats[chatKey];
      const historySnap = chatArr.filter(m => m && !m._pendingAi).slice(-8);
      chatArr.push({ from: 'me', text: clean, ts: '刚刚' });
      const pendingMsg = { from: 'friend', text: '✦ 正在思考回复…', ts: '刚刚', _pendingAi: true };
      chatArr.push(pendingMsg);
      try { ds.saveNow?.(); } catch (_) {}
      try { ds.emit?.('friend:chatUpdated', { cwId: chatKey }); } catch (_) {}
      if (typeof onUpdated === 'function') onUpdated();

      (async () => {
        let replyText = '';
        try {
          const res = await global.DioramaAI.chatWithPersona({
            npcId: chatKey,
            npcName: profile.alias || '邻座搭子',
            personaPrompt: `你是绿洲工区【${profile.dept}】的同事搭子「${profile.alias}」（工位 ${profile.deskCode}），性格热情松弛、懂AI研发提效也爱聊美食下午茶与准点下班，正在工位与好友轻松聊天。`,
            userText: clean,
            lang: getRpgLang(),
            history: historySnap,
          });
          if (res && res.reply) replyText = res.reply;
        } catch (_) {}
        if (!replyText) {
          replyText = generateFallbackFriendReply(profile, clean);
        }
        const liveArr = (backing.friendChats && Array.isArray(backing.friendChats[chatKey])) ? backing.friendChats[chatKey] : chatArr;
        const idx = liveArr.indexOf(pendingMsg);
        if (idx >= 0) {
          liveArr.splice(idx, 1, { from: 'friend', text: replyText, ts: '刚刚' });
        } else {
          liveArr.push({ from: 'friend', text: replyText, ts: '刚刚' });
        }
        try { ds.saveNow?.(); } catch (_) {}
        playSfx('water');
        try { ds.emit?.('friend:reply', { cwId: chatKey, text: replyText }); } catch (_) {}
        if (typeof onUpdated === 'function') onUpdated();
      })();
      return true;
    }

    if (typeof ds.sendFriendChatMessage === 'function') {
      ds.sendFriendChatMessage(cwId, clean);
      setTimeout(() => {
        playSfx('water');
        if (typeof onUpdated === 'function') onUpdated();
      }, 540);
      return true;
    }

    if (!st.friendChats || typeof st.friendChats !== 'object') st.friendChats = {};
    if (!Array.isArray(st.friendChats[cwId])) st.friendChats[cwId] = getFriendMessages(cwId, entity).slice();
    st.friendChats[cwId].push({ from: 'me', text: clean, ts: '刚刚' });

    setTimeout(() => {
      st.friendChats[cwId].push({
        from: 'friend',
        text: generateFallbackFriendReply(profile, clean),
        ts: '刚刚',
      });
      playSfx('water');
      if (typeof onUpdated === 'function') onUpdated();
    }, 450);
    return true;
  }

  // --------------------------------------------------------------------------
  // 2B. V4.0 WARDROBE (108 OUTFITS) & 6-DEPARTMENT GARDEN ARCHIPELAGO ADAPTERS
  // --------------------------------------------------------------------------
  const WARDROBE_SERIES_META = [
    { idx: 1, key: 'casual',  icon: '👕', title: '大厂日常与潮牌',     range: '#001~#018', desc: '绿洲萌熊蓝连帽卫衣、极客冲锋衣、白领摩卡西装、松弛卫衣套装' },
    { idx: 2, key: 'hanfu',   icon: '🪭', title: '国风锦绣与古韵',     range: '#019~#036', desc: '青玉流云汉服、锦鲤贺岁唐装、水墨竹叶书生袍、江湖侠客披风' },
    { idx: 3, key: 'nanyang', icon: '🌴', title: '新加坡与南洋度假',   range: '#037~#054', desc: '鱼尾狮海风花衬衫、娘惹刺绣礼服、南洋咖椰围裙、圣淘沙冲浪装' },
    { idx: 4, key: 'fantasy', icon: '🚀', title: '奇幻星辰与机甲科幻', range: '#055~#072', desc: '星辰守望法师袍、霓虹机甲风衣、森林精灵斗篷、深空宇航服' },
    { idx: 5, key: 'quirky',  icon: '🦢', title: '搞怪摸鱼与萌宠玩偶', range: '#073~#090', desc: '大白鹅充气玩偶服、霸王茶姬奶茶杯装、咸鱼睡袋、恐龙连体衣' },
    { idx: 6, key: 'legend',  icon: '👑', title: '传说荣誉高定',       range: '#091~#108', desc: '世界树金叶神使礼服、海角灯塔星冕披风、全勤锦鲤金冠礼服' },
  ];

  const FALLBACK_SAMPLE_OUTFITS = [
    { id: 'outfit_001', code: '#001', name: '绿洲萌熊蓝连帽卫衣',   category: 'casual',  color: '#38bdf8' },
    { id: 'outfit_005', code: '#005', name: '设计师贝雷针织衫', category: 'casual',  color: '#f59e0b' },
    { id: 'outfit_019', code: '#019', name: '青玉流云汉服',     category: 'hanfu',   color: '#34d399' },
    { id: 'outfit_020', code: '#020', name: '锦鲤贺岁唐装',     category: 'hanfu',   color: '#fb7185' },
    { id: 'outfit_037', code: '#037', name: '鱼尾狮海风花衬衫', category: 'nanyang', color: '#22d3ee' },
    { id: 'outfit_039', code: '#039', name: '南洋咖椰大师围裙', category: 'nanyang', color: '#d97706' },
    { id: 'outfit_055', code: '#055', name: '星辰守望大法师袍', category: 'fantasy', color: '#a78bfa' },
    { id: 'outfit_073', code: '#073', name: '大白鹅充气玩偶服', category: 'quirky',  color: '#fde047' },
  ];

  function getWardrobeApi() {
    return global.DioramaWardrobe || null;
  }

  function getWardrobeSummarySafe() {
    const dw = getWardrobeApi();
    const st = getState();
    const wState = st?.wardrobe || {};
    let equippedName = '绿洲萌熊蓝连帽卫衣';
    let equippedCode = '#001';
    let unlockedCount = 68;
    let totalCount = 108;
    let themeTitle = '南洋海风穿搭日';
    let themeBonus = 35;
    let bonusClaimed = false;

    if (dw) {
      try {
        const eq = typeof dw.getEquippedOutfit === 'function' ? dw.getEquippedOutfit() : null;
        if (eq) {
          equippedName = eq.name || eq.title || equippedName;
          equippedCode = eq.code || (eq.num ? `#${String(eq.num).padStart(3, '0')}` : equippedCode);
        }
        if (Array.isArray(dw.OUTFIT_CATALOG)) totalCount = dw.OUTFIT_CATALOG.length || 108;
        const th = typeof dw.getDailyTheme === 'function' ? dw.getDailyTheme() : null;
        if (th) {
          themeTitle = th.title || th.name || themeTitle;
          themeBonus = Number(th.bonus || 35);
          bonusClaimed = Boolean(th.claimed);
        }
      } catch (_) {}
    }

    if (Array.isArray(wState.unlockedOutfits) && wState.unlockedOutfits.length > 0) {
      unlockedCount = wState.unlockedOutfits.length;
    } else if (wState.unlockedOutfits && typeof wState.unlockedOutfits === 'object') {
      const kLen = Object.keys(wState.unlockedOutfits).length;
      if (kLen > 0) unlockedCount = kLen;
    }

    if (wState.equippedName) equippedName = wState.equippedName;
    if (wState.dailyTheme?.title) themeTitle = wState.dailyTheme.title;

    return {
      equippedId: wState.equippedOutfitId || 'outfit_001',
      equippedCode,
      equippedName,
      unlockedCount,
      totalCount,
      themeTitle,
      themeBonus,
      bonusClaimed,
    };
  }

  function getCoworkerOutfitSafe(cwId, profile) {
    const dw = getWardrobeApi();
    if (dw && typeof dw.getCoworkerOutfit === 'function') {
      try {
        const o = dw.getCoworkerOutfit(cwId);
        if (o && (o.name || o.title)) {
          return {
            id: o.id || 'outfit_001',
            code: o.code || '',
            name: o.name || o.title,
          };
        }
      } catch (_) {}
    }
    if (profile && profile.outfitName) {
      return { id: profile.outfitId || 'outfit_001', code: '', name: profile.outfitName };
    }
    const pick = FALLBACK_SAMPLE_OUTFITS[hashStr(cwId) % FALLBACK_SAMPLE_OUTFITS.length];
    return { id: pick.id, code: pick.code, name: pick.name };
  }

  // 三角色与大厅四色在线状态配置（100% 自然人话）
  const PIZZA_ROLE_OPTIONS = [
    { id: 'BizDriver',   coreId: 'biz_driver',   legacyRole: 'Business Driver', icon: '🧭', label: 'BizDriver · 商业定规矩', desc: '定好业务目标与底价红线，守住关键验收规矩' },
    { id: 'ProdBuilder', coreId: 'prod_builder', legacyRole: 'Product Builder', icon: '🚀', label: 'ProdBuilder · 产品做体验', desc: '把功能跑顺，遇到卡顿报错做好贴心兜底提示' },
    { id: 'Architect',   coreId: 'architect',    legacyRole: 'Architect',       icon: '🏗️', label: 'Architect · 架构守安检',  desc: '搭好格式安检门与隐私打码锁，把漏洞挡在上线前' },
  ];

  const RULIU_STATUS_OPTIONS = [
    { id: 'focus',   presence: 'online', icon: '🟢', label: '🟢 专注干活中', short: '🟢 专注干活中' },
    { id: 'collab',  presence: 'online', icon: '🟡', label: '🟡 随时可聊',   short: '🟡 随时可聊' },
    { id: 'ai_pair', presence: 'dnd',    icon: '🟣', label: '🟣 AI结对中',   short: '🟣 AI结对中' },
    { id: 'break',   presence: 'kopi_o', icon: '🔵', label: '🔵 喝茶休息中', short: '🔵 喝茶休息中' },
  ];

  function resolveCoworkerStatusLabelSafe(cw, entity) {
    const raw = cw?.infoflowStatus || cw?.statusId || cw?.ruliuStatus || cw?.presence || entity?.infoflowStatus || entity?.status || 'collab';
    const norm = normalizeRuliuKey(raw);
    const matched = RULIU_STATUS_OPTIONS.find(o => o.id === norm) || RULIU_STATUS_OPTIONS[1];
    return matched.label;
  }

  function normalizePizzaRoleKey(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'architect' || s.includes('架构')) return 'Architect';
    if (s === 'bizdriver' || s === 'biz_driver' || s === 'business driver' || s.includes('业务') || s.includes('商业') || s.includes('biz')) return 'BizDriver';
    return 'ProdBuilder';
  }

  function getPizzaRoleSafe() {
    const ds = getDS();
    const st = getState();
    let raw = null;
    let maturityLv = '';
    if (ds && typeof ds.getPizzaRoleInfo === 'function') {
      try {
        const info = ds.getPizzaRoleInfo();
        if (info && typeof info === 'object') {
          raw = info.id || info.roleId || info.shortZh || info.legacyRole;
          maturityLv = info.maturity?.level || info.level || '';
        }
      } catch (_) {}
    }
    if (!raw && ds && typeof ds.getPizzaRole === 'function') {
      try {
        const r = ds.getPizzaRole();
        raw = typeof r === 'object' && r ? (r.id || r.role || r.key) : r;
        if (typeof r === 'object' && r && r.level) maturityLv = r.level;
      } catch (_) {}
    }
    if (!raw && st) {
      raw = st.pizzaRole || st.myPizzaRole || st.myRole;
    }
    const id = normalizePizzaRoleKey(raw);
    const base = PIZZA_ROLE_OPTIONS.find(o => o.id === id) || PIZZA_ROLE_OPTIONS[1];
    const tierInfo = getOasisTierSafe();
    const growthBadge = tierInfo.tierBadge || resolveGrowthBadgeLabel(maturityLv || st?.pizzaGrowthBadge || st?.pizzaLevel || 'explorer', 0);
    return Object.assign({}, base, {
      level: growthBadge,
      growthBadge,
      tierBadge: growthBadge,
      tierNum: tierInfo.tierNum,
      badge: `${base.icon}${base.id}`,
    });
  }

  function setPizzaRoleSafe(roleId, entity) {
    const ds = getDS();
    const st = getState();
    const picked = PIZZA_ROLE_OPTIONS.find(o => o.id === normalizePizzaRoleKey(roleId)) || PIZZA_ROLE_OPTIONS[1];
    if (ds && typeof ds.setPizzaRole === 'function') {
      try { ds.setPizzaRole(picked.coreId || picked.id); } catch (_) {}
    } else if (ds && typeof ds.setMyRole === 'function') {
      try { ds.setMyRole(picked.id); } catch (_) {}
    }
    if (st) {
      st.pizzaRole = picked.coreId || picked.id;
      st.myRole = picked.legacyRole;
    }
    if (ds && typeof ds.emit === 'function') {
      ds.emit('role:changed', { pizzaRole: picked.id, role: picked.legacyRole });
      ds.emit('player:updated', { pizzaRole: picked.id, role: picked.legacyRole });
    }
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, `🍕 Pizza角色切换：${picked.icon}${picked.id}!`, '#fbbf24', 'celebrate');
    notifyWhisper(`🍕 已切换 New Pizza 团队角色为【${picked.icon} ${picked.label}】！`);
    return getPizzaRoleSafe();
  }

  function normalizeRuliuKey(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'collab' || s.includes('协作')) return 'collab';
    if (s === 'ai_pair' || s === 'dnd' || s.includes('结对') || s.includes('勿扰')) return 'ai_pair';
    if (s === 'break' || s === 'kopi_o' || s === 'idle' || s.includes('茶') || s.includes('憩')) return 'break';
    return 'focus';
  }

  function getRuliuStatusSafe() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getInfoflowStatusInfo === 'function') {
      try {
        const info = ds.getInfoflowStatusInfo();
        if (info && info.id) {
          const matched = RULIU_STATUS_OPTIONS.find(o => o.id === info.id);
          if (matched) return matched;
        }
      } catch (_) {}
    }
    const raw = st?.infoflowStatus || st?.ruliuStatus || st?.myPresence || 'focus';
    const norm = normalizeRuliuKey(raw);
    return RULIU_STATUS_OPTIONS.find(o => o.id === norm) || RULIU_STATUS_OPTIONS[0];
  }

  function setRuliuStatusSafe(statusId, entity) {
    const ds = getDS();
    const st = getState();
    const norm = normalizeRuliuKey(statusId);
    const picked = RULIU_STATUS_OPTIONS.find(o => o.id === norm) || RULIU_STATUS_OPTIONS[0];
    if (ds && typeof ds.setInfoflowStatus === 'function') {
      try { ds.setInfoflowStatus(picked.id); } catch (_) {}
    } else if (ds && typeof ds.setRuliuStatus === 'function') {
      try { ds.setRuliuStatus(picked.id); } catch (_) {}
    } else if (ds && typeof ds.setMyPresence === 'function') {
      try { ds.setMyPresence(picked.presence); } catch (_) {}
    }
    if (st) {
      st.infoflowStatus = picked.id;
      st.myPresence = picked.presence;
      st.ruliuStatus = picked.id;
    }
    if (ds && typeof ds.emit === 'function') {
      ds.emit('presence:changed', { presence: picked.presence, infoflowStatus: picked.id, ruliuStatus: picked.id });
    }
    playSfx('choice');
    emitVfxBurst(entity?.x, entity?.y, `${picked.label}`, '#34d399');
    return picked;
  }

  // 野生 AI「1分钱礼包」翻车救急三角色大白话招式
  const WILD_AI_CANONICAL_SHIELDS = [
    {
      roleKey: 'BizDriver',
      coreRole: 'biz_driver',
      icon: '🧭',
      title: '🧭 商业定规矩：【设好最低底价红线】',
      desc: '立下死规矩：大促礼包最低不准破 8 折，算出「1分钱」这种离谱低价当场拦下不准发！',
      color: '#fbbf24',
    },
    {
      roleKey: 'ProdBuilder',
      coreRole: 'prod_builder',
      icon: '🚀',
      title: '🚀 产品做兜底提示：【卡顿时改说“正在核价”】',
      desc: '做好兜底防错：网络一卡或查不到价格时，先礼貌提示顾客「正在核实最新优惠价」，绝不瞎编数字！',
      color: '#38bdf8',
    },
    {
      roleKey: 'Architect',
      coreRole: 'architect',
      icon: '🏗️',
      title: '🏗️ 架构加拦截检查：【核对格式，异常秒切标准价】',
      desc: '加一道格式安检门：发出去前自动比对官方价目表，一旦数字对不上号秒切标准原价并记入错题本！',
      color: '#c084fc',
    },
  ];

  function ensureLocalPizzaSquadState() {
    const st = getState();
    if (!st) return { members: [], bossTamedDate: '', brokenRoles: {} };
    if (!st.pizzaSquad || typeof st.pizzaSquad !== 'object') {
      st.pizzaSquad = { members: [], bossTamedDate: '', brokenRoles: {} };
    }
    if (!Array.isArray(st.pizzaSquad.members)) st.pizzaSquad.members = [];
    if (!st.pizzaSquad.brokenRoles || typeof st.pizzaSquad.brokenRoles !== 'object') st.pizzaSquad.brokenRoles = {};
    return st.pizzaSquad;
  }

  function getPizzaSquadSnapshotSafe() {
    const ds = getDS();
    const st = getState();
    const myPizza = getPizzaRoleSafe();
    const todayKey = getSgtTodayInfoSafe().ymd;

    let raw = null;
    if (ds && typeof ds.getPizzaSquad === 'function') {
      try { raw = ds.getPizzaSquad(); } catch (_) {}
    }

    const localSq = ensureLocalPizzaSquadState();
    const rawMembers = Array.isArray(raw?.members)
      ? raw.members
      : Array.isArray(raw?.teammates)
        ? raw.teammates
        : Array.isArray(raw?.squad)
          ? raw.squad
          : Array.isArray(raw?.roster)
            ? raw.roster
            : localSq.members;

    const members = rawMembers
      .filter(Boolean)
      .map((m, i) => {
        if (typeof m === 'number' || typeof m === 'string') {
          const prof = getCoworkerProfileSafe(typeof m === 'number' ? `cw_${m}` : m, null);
          return {
            idx: prof.idx,
            cwId: prof.id,
            alias: prof.alias,
            anonName: prof.anonName,
            roleKey: prof.pizzaRole,
            level: prof.pizzaLevel,
            badge: prof.pizzaBadge,
          };
        }
        const mIdx = Number.isFinite(Number(m.idx ?? m.cwIdx)) ? Number(m.idx ?? m.cwIdx) : i;
        const pMeta = resolveCoworkerPizzaMeta(m.pizzaRole || m.role || m.roleId || m.shortZh, mIdx, m.pizzaLevel || m.level);
        return {
          idx: mIdx,
          cwId: m.cwId || m.id || `cw_${mIdx}`,
          alias: m.alias || m.displayName || m.name || m.anonName || `搭子#${mIdx + 1}`,
          anonName: m.anonName || m.name || `搭子#${mIdx + 1}`,
          roleKey: pMeta.roleId,
          level: pMeta.growthBadge,
          growthBadge: pMeta.growthBadge,
          badge: stripLegacyLevelFromBadge(m.pizzaBadge || m.roleBadge || m.badge, pMeta.badge),
        };
      });

    const coveredSet = new Set([myPizza.id]);
    members.forEach(m => coveredSet.add(m.roleKey));
    if (Array.isArray(raw?.coveredRoles)) {
      raw.coveredRoles.forEach(r => coveredSet.add(normalizePizzaRoleKey(r)));
    }
    const isBalanced = Boolean(
      raw?.isBalanced ||
      raw?.balanced ||
      raw?.hasAllThreeRoles ||
      raw?.readyForRaid ||
      (coveredSet.has('BizDriver') && coveredSet.has('ProdBuilder') && coveredSet.has('Architect'))
    );

    const bossQuest = raw?.bossQuest || raw?.wildAiBoss || raw?.boss || {};
    const rawShields = bossQuest.shields || raw?.shields || null;
    const localTamedToday = localSq.bossTamedDate === todayKey;
    const bossTamed = Boolean(
      bossQuest.tamed ||
      bossQuest.defeated ||
      bossQuest.completed ||
      bossQuest.cleared ||
      bossQuest.clearedToday ||
      raw?.bossTamed ||
      raw?.bossDefeated ||
      localTamedToday
    );

    const shields = WILD_AI_CANONICAL_SHIELDS.map((canon, idx) => {
      let matchedRaw = null;
      if (Array.isArray(rawShields)) {
        matchedRaw = rawShields.find(s => s && normalizePizzaRoleKey(s.role || s.roleId || s.id || s.key) === canon.roleKey) || rawShields[idx] || null;
      } else if (rawShields && typeof rawShields === 'object') {
        matchedRaw = rawShields[canon.coreRole] || rawShields[canon.roleKey] || rawShields[canon.roleKey.toLowerCase()] || null;
      }
      const broken = Boolean(
        bossTamed ||
        localSq.brokenRoles?.[canon.roleKey] === todayKey ||
        (typeof matchedRaw === 'boolean' ? !matchedRaw : (
          matchedRaw?.broken ||
          matchedRaw?.shattered ||
          matchedRaw?.cleared ||
          matchedRaw?.done ||
          matchedRaw?.cracked ||
          (matchedRaw && matchedRaw.hp === 0) ||
          (matchedRaw && matchedRaw.active === false)
        ))
      );
      return {
        roleKey: canon.roleKey,
        coreRole: canon.coreRole,
        icon: canon.icon,
        title: canon.title,
        desc: canon.desc,
        color: canon.color,
        broken,
        coveredByMember: myPizza.id === canon.roleKey
          ? `我 (${myPizza.badge})`
          : (members.find(m => m.roleKey === canon.roleKey)?.alias || ''),
      };
    });

    const allBroken = shields.every(s => s.broken);
    return {
      myPizza,
      members,
      coveredSet,
      isBalanced,
      tamed: Boolean(bossTamed || allBroken),
      bossQuest,
      shields,
    };
  }

  function isCoworkerInSquadSafe(cwIdx, cwId) {
    const snap = getPizzaSquadSnapshotSafe();
    return snap.members.some(m => Number(m.idx) === Number(cwIdx) || (cwId && String(m.cwId) === String(cwId)));
  }

  function recruitCoworkerToSquadSafe(cwIdx, cwId, profile, entity) {
    const ds = getDS();
    const cleanIdx = Number.isFinite(Number(cwIdx)) ? Number(cwIdx) : 0;
    if (ds && typeof ds.recruitPizzaSquadMember === 'function') {
      const r = ds.recruitPizzaSquadMember(cleanIdx);
      playSfx('coin');
      emitVfxBurst(entity?.x, entity?.y, `🍕 ${profile?.alias || '队友'} 加入异步小队!`, '#fbbf24', 'celebrate');
      return {
        ok: Boolean(r?.ok !== false),
        already: Boolean(r?.already),
        message: safeText(
          r?.message,
          `🍕 已邀请【${profile?.alias || profile?.anonName || '同事'} · ${profile?.pizzaBadge || ''}】加入你的 Pizza 异步小队！集齐三大角色去【🍕 披萨共创厨房】合力烘焙巨型披萨吧！`
        ),
      };
    }

    const localSq = ensureLocalPizzaSquadState();
    const exists = localSq.members.some(m => Number(m.idx) === cleanIdx || (cwId && m.cwId === cwId));
    if (!exists) {
      if (localSq.members.length >= 4) localSq.members.shift();
      localSq.members.push({
        idx: cleanIdx,
        cwId: cwId || `cw_${cleanIdx}`,
        alias: profile?.alias || '异步队友',
        anonName: profile?.anonName || '异步队友',
        role: profile?.pizzaRole || 'ProdBuilder',
        growthBadge: profile?.growthBadge || '🌟巧匠徽章',
        pizzaBadge: stripLegacyLevelFromBadge(profile?.pizzaBadge, '🚀ProdBuilder'),
      });
    }
    ds?.emit?.('squad:updated', { members: localSq.members });
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, `🍕 ${profile?.alias || '队友'} 加入 Pizza 小队!`, '#fbbf24', 'celebrate');
    const msg = exists
      ? `🍕【${profile?.alias || profile?.anonName}（${profile?.pizzaBadge}）】已经在你的 Pizza 异步小队里待命啦！`
      : `🍕 组队成功！【${profile?.alias || profile?.anonName}（${profile?.pizzaBadge}）】已加入你的 Pizza 异步小队，快去【🍕 披萨共创厨房】分工揉面、撒料、烘烤吧！`;
    notifyWhisper(msg);
    return { ok: true, already: exists, message: msg };
  }

  function autoAssembleSquadSafe(entity) {
    const ds = getDS();
    if (ds && typeof ds.autoAssembleBalancedSquad === 'function') {
      const r = ds.autoAssembleBalancedSquad();
      playSfx('coin');
      emitVfxBurst(entity?.x, entity?.y, '🍕 三大角色互补异步小队集结完毕!', '#fde047', 'celebrate');
      return {
        ok: Boolean(r?.ok !== false),
        message: safeText(
          r?.message,
          '🍕 一键集结完成！【🧭BizDriver + 🚀ProdBuilder + 🏗️Architect】三大角色互补异步小队全员就位，去【🍕 披萨共创厨房】开启团队烘焙协作吧！'
        ),
      };
    }

    const myRole = getPizzaRoleSafe().id;
    const neededRoles = ['BizDriver', 'ProdBuilder', 'Architect'].filter(r => r !== myRole);
    const fallbackCandidates = [
      { idx: 1, cwId: 'cw_1', alias: '小橘', anonName: '匿名三花猫 #512', role: 'BizDriver', growthBadge: '🌟巧匠徽章', pizzaBadge: '🧭BizDriver' },
      { idx: 2, cwId: 'cw_2', alias: '旺财', anonName: '匿名柴犬 #607', role: 'ProdBuilder', growthBadge: '🌟巧匠徽章', pizzaBadge: '🚀ProdBuilder' },
      { idx: 0, cwId: 'cw_0', alias: '阿呆', anonName: '匿名水豚 #089', role: 'Architect', growthBadge: '🏅共创宗师徽章', pizzaBadge: '🏗️Architect' },
    ];
    const localSq = ensureLocalPizzaSquadState();
    neededRoles.forEach(nr => {
      if (!localSq.members.some(m => normalizePizzaRoleKey(m.role) === nr)) {
        const pick = fallbackCandidates.find(c => c.role === nr);
        if (pick) localSq.members.push(Object.assign({}, pick));
      }
    });
    ds?.emit?.('squad:updated', { members: localSq.members, autoAssembled: true });
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, '🍕 互补异步小队集结完毕!', '#fde047', 'celebrate');
    const msg = '🍕 一键集结完成！【🧭BizDriver + 🚀ProdBuilder + 🏗️Architect】三大互补角色异步队友已就位！';
    notifyWhisper(msg);
    return { ok: true, message: msg };
  }

  function strikeWildAiBossSafe(entity, opts = { assistAll: true, forceComplete: true }) {
    const ds = getDS();
    const st = getState();
    const todayKey = getSgtTodayInfoSafe().ymd;
    const snapBefore = getPizzaSquadSnapshotSafe();

    if (!snapBefore.isBalanced && opts?.assistAll) {
      autoAssembleSquadSafe(entity);
    }

    const fixNoteText = String(opts?.fixNote || opts?.skillFix || '').trim();
    const mergedOpts = Object.assign({}, opts, fixNoteText ? { fixNote: fixNoteText, skillFix: fixNoteText } : {});

    if (ds && typeof ds.strikeWildAiBoss === 'function') {
      let r = ds.strikeWildAiBoss(mergedOpts);
      if (r && r.ok === false && opts?.assistAll && typeof ds.autoAssembleBalancedSquad === 'function') {
        try {
          ds.autoAssembleBalancedSquad();
          r = ds.strikeWildAiBoss(mergedOpts);
        } catch (_) {}
      }
      const localSq = ensureLocalPizzaSquadState();
      localSq.bossTamedDate = todayKey;
      localSq.brokenRoles = { BizDriver: todayKey, ProdBuilder: todayKey, Architect: todayKey };
      playSfx('coin');
      emitVfxBurst(entity?.x, entity?.y, '🎉 救场成功！✨+80 积分 + 💎紫水晶×1!', '#fde047', 'celebrate');
      const victoryText = '🎉 救场成功！「1分钱礼包」漏洞已稳稳堵住 · 小队双倍奖励 ✨+80 积分 + 💎紫水晶×1';
      notifyWhisper(victoryText);
      return {
        ok: Boolean(r?.ok !== false),
        already: Boolean(r?.already || r?.alreadyTamed),
        raw: r,
        victoryBanner: victoryText,
        message: safeText(r?.message, victoryText),
      };
    }

    const localSq = ensureLocalPizzaSquadState();
    const alreadyToday = localSq.bossTamedDate === todayKey;
    localSq.bossTamedDate = todayKey;
    localSq.brokenRoles = { BizDriver: todayKey, ProdBuilder: todayKey, Architect: todayKey };
    if (!alreadyToday && ds && st) {
      ds.addPoints?.(80, 'wild_ai_boss');
      ds.updateMats?.({ amber: 1 });
      if (typeof ds.recordClimateValueAction === 'function') {
        try { ds.recordClimateValueAction('ai_boss_tamed', { points: 80, amber: 1, silent: true }); } catch (_) {}
      }
    }
    markDailyStep('work');
    ds?.emit?.('boss:tamed', { points: alreadyToday ? 0 : 80, mats: alreadyToday ? {} : { amber: 1 } });
    playSfx('coin');
    emitVfxBurst(entity?.x, entity?.y, '🎉 救场成功！✨+80 积分 + 💎紫水晶×1!', '#fde047', 'celebrate');
    const victoryText = '🎉 救场成功！「1分钱礼包」漏洞已稳稳堵住 · 小队双倍奖励 ✨+80 积分 + 💎紫水晶×1';
    ds?.setLiveLog?.(victoryText);
    return {
      ok: true,
      already: alreadyToday,
      victoryBanner: victoryText,
      message: victoryText,
    };
  }

  // 6 Distinct Named Department Gardens (`#118` / `#123` / `#124` — 100% Plain-Spoken!)
  const SIX_NEIGHBOR_DEPTS = [
    {
      id: 'dept_search',
      flag: '🔎',
      deptName: '搜索架构组',
      shortLabel: '🔎 搜索架构',
      gardenName: '琥珀金柑园',
      mood: 'amber',
      vitality: 91,
      gooseName: '毫秒必争',
      gooseLine: '「嘎嘎——！！敢打我们【搜索架构组·琥珀金柑园】的主意？本看门鹅『毫秒必争』眨眼不到两毫秒就拧住你裤腿！想顺木头金柑叶可得小心咯！」',
      specialtyItem: 'wood',
      specialtyQty: 2,
      specialtyDesc: '灵木与金柑叶',
      topPromptTitle: '慢接口 30 秒定位瓶颈秘籍',
      topPromptBody: '请帮我排查这段后台接口慢查询记录，按「排队锁等待 / 缓存没命中 / 重复查表」列出最可能的前3个原因，并给出不中断线上服务的改动写法：',
      playbooks: [
        { id: 'pb_search_1', scene: '接口变慢救急', title: '慢接口 30 秒定位瓶颈秘籍', body: '请帮我排查这段后台接口慢查询记录，按「排队锁等待 / 缓存没命中 / 重复查表」列出最可能的前3个原因，并给出不中断线上服务的改动写法：' },
        { id: 'pb_search_2', scene: '发版稳妥上线', title: '大流量上线灰度放量核对单', body: '请为这次核心服务发版生成「1%→10%→50%→全量」四步观察清单，标明每一步重点盯哪两项报警指标，以及出问题 10 秒切回旧版的步骤：' },
        { id: 'pb_search_3', scene: '半夜报警瘦身', title: '内存暴涨与日志刷屏急救词', body: '请分析以下服务运行堆栈摘要，帮我揪出没及时释放的大数组与死循环打印日志位置，并给出加限流保护的干净补丁：' },
      ],
      notes: [
        '阿哲（搜索架构组）：金柑熟透啦，欢迎各组小伙伴来串门采风、作品展台复用并领星光哈！',
        '小陈（搜索架构组）：昨晚把响应耗时又压低了一截，今天全组轻松收尾去吃鸡饭！',
      ],
    },
    {
      id: 'dept_agent',
      flag: '🤖',
      deptName: '新加坡智能体组',
      shortLabel: '🤖 新加坡智能体',
      gardenName: '南洋兰花晶露园',
      mood: 'cyan',
      vitality: 89,
      gooseName: '提问词纠察长',
      gooseLine: '「嘎——！！欢迎踏入【新加坡智能体组·南洋兰花晶露园】！本看门鹅『提问词纠察长』早就预判了你想摸早晨露水的小动作，除非喝了替身药水隐身过来！」',
      specialtyItem: 'dew',
      specialtyQty: 2,
      specialtyDesc: '南洋早晨露水',
      topPromptTitle: '中英双语复杂诉求拆步骤秘籍',
      topPromptBody: '请把下面这段夹杂中英文口语的客户需求，拆解成一步步能直接打勾核对的执行小清单，并标出最容易漏掉的边界情况：',
      playbooks: [
        { id: 'pb_agent_1', scene: '跨国需求拆单', title: '中英双语复杂诉求拆步骤秘籍', body: '请把下面这段夹杂中英文口语的客户需求，拆解成一步步能直接打勾核对的执行小清单，并标出最容易漏掉的边界情况：' },
        { id: 'pb_agent_2', scene: '长记录一键提纯', title: '百条群聊纪要 5 句结论提取器', body: '请从以下跨国项目群聊记录里，提取出「已拍板定下的事、谁负责哪块、哪天交活、还卡在哪儿」4 条干净结论，过滤闲聊客套话：' },
        { id: 'pb_agent_3', scene: '外部超时兜底', title: '接口超时温柔安抚与备选方案卡', body: '当第三方服务偶尔超时未返回时，请帮我写一段中英双语的礼貌提示语：既不生硬报错甩锅，又清晰引导用户点重试或先存草稿：' },
      ],
      notes: [
        'Mei Ling（新加坡智能体组）：兰花刚浇过冰水，花瓣上的晨露超清凉！',
        '阿泽（新加坡智能体组）：点子机里刚补齐了我们组压箱底的 3 套实战秘籍，欢迎抄回工位星标夹～',
      ],
    },
    {
      id: 'dept_growth',
      flag: '📈',
      deptName: '商业化增长组',
      shortLabel: '📈 商业化增长',
      gardenName: '霞光蜜桃果园',
      mood: 'rose',
      vitality: 87,
      gooseName: '算盘守门员',
      gooseLine: '「嘎嘎！！这里是【商业化增长组·霞光蜜桃果园】！每一片新鲜果叶都是本鹅『算盘守门员』一颗颗数清楚的，想顺零头先看你手速够不够快！」',
      specialtyItem: 'leaf',
      specialtyQty: 2,
      specialtyDesc: '霞光新鲜果叶',
      topPromptTitle: '东南亚节庆接地气卖点标题秘籍',
      topPromptBody: '请结合新马地区日常聊天习惯，给这个新功能写出 5 条像朋友安利一样自然、不喊生硬口号的短标题与配图画面描述：',
      playbooks: [
        { id: 'pb_growth_1', scene: '节庆活动起标题', title: '东南亚节庆接地气卖点标题秘籍', body: '请结合新马地区日常聊天习惯，给这个新功能写出 5 条像朋友安利一样自然、不喊生硬口号的短标题与配图画面描述：' },
        { id: 'pb_growth_2', scene: '新手引导瘦身', title: '新功能三步上手大白话改写器', body: '请把下面这段拗口的功能说明书，改写成新用户点开页面 3 秒就能看懂的「第1步点哪→第2步填啥→第3步拿啥好处」清爽引导语：' },
        { id: 'pb_growth_3', scene: '活动收官总结', title: '三分钟写完活动亮点与省钱复盘卡', body: '请根据以下活动数据，整理出「最受欢迎的3个亮点动作、下次能直接省掉的2个低效环节、下回可直接复用的经验」清爽简报：' },
      ],
      notes: [
        '欣怡（商业化增长组）：活动刚圆满收官，院里蜜桃大丰收啦！',
        '凯文（商业化增长组）：我们组 3 套标题与引导秘籍全公开啦，抄走双方都涨分！',
      ],
    },
    {
      id: 'dept_multimodal',
      flag: '🧠',
      deptName: '多模态大模型组',
      shortLabel: '🧠 多模态模型',
      gardenName: '星云蓝莓灵草园',
      mood: 'violet',
      vitality: 93,
      gooseName: '千里眼护卫',
      gooseLine: '「嘎嘎嘎！！踏进【多模态大模型组·星云蓝莓灵草园】还不报上名来？本鹅『千里眼护卫』连夜里草叶晃一下都看得清清楚楚！」',
      specialtyItem: 'amber',
      specialtyQty: 1,
      specialtyDesc: '星云紫晶与蓝莓露',
      topPromptTitle: '设计图与实机画面一键找茬秘籍',
      topPromptBody: '请仔细对比这两张页面截图，帮我找出圆角大小、按钮间距、字号对齐和颜色深浅不一致的地方，直接列成好改的核对表：',
      playbooks: [
        { id: 'pb_mm_1', scene: '界面走查比对', title: '设计图与实机画面一键找茬秘籍', body: '请仔细对比这两张页面截图，帮我找出圆角大小、按钮间距、字号对齐和颜色深浅不一致的地方，直接列成好改的核对表：' },
        { id: 'pb_mm_2', scene: '周三演示脚本', title: '一分钟演示视频分镜快写秘籍', body: '请帮我为这个新功能写一份 60 秒演示解说词：前10秒点出打工人真实痛点，中间35秒展示三步丝滑操作，最后15秒收尾亮点：' },
        { id: 'pb_mm_3', scene: '多语言防撑破', title: '海外多语言长词防撑破排版检查单', body: '请检查以下按钮与卡片文案在翻译成英文、马来文变长 40% 后，哪些地方容易换行错位或溢出边框，并给出精简短词替代写法：' },
      ],
      notes: [
        '果果（多模态大模型组）：星云蓝莓傍晚会泛柔和紫光，站在桥边看超解压！',
        '大鹏（多模态大模型组）：模型训练顺利跑完，今晚约好一起去吃肉骨茶！',
      ],
    },
    {
      id: 'dept_sg_local',
      flag: '🇸🇬',
      deptName: '狮城本地化合规组',
      shortLabel: '🇸🇬 狮城本地化',
      gardenName: '斑兰椰林茶园',
      mood: 'emerald',
      vitality: 95,
      gooseName: '展台迎宾鹅',
      gooseLine: '「嘎！！欢迎来到【狮城本地化合规组·斑兰椰林茶园】！欢迎串门采风、在作品展台一键复用多语种秘籍并领星光礼包！」',
      specialtyItem: 'dew',
      specialtyQty: 2,
      specialtyDesc: '清香斑兰茶露',
      topPromptTitle: '出海界面地道表达去翻译腔秘籍',
      topPromptBody: '请帮我检查这段面向新加坡用户的界面提示语，标出读起来生硬拗口的翻译腔词汇，并改成当地人一看就懂的自然说法：',
      playbooks: [
        { id: 'pb_sg_1', scene: '去生硬翻译腔', title: '出海界面地道表达去翻译腔秘籍', body: '请帮我检查这段面向新加坡用户的界面提示语，标出读起来生硬拗口的翻译腔词汇，并改成当地人一看就懂的自然说法：' },
        { id: 'pb_sg_2', scene: '安心授权说明', title: '收集信息最小化暖心提示语模板', body: '请用真诚透明的大白话帮我写一段权限申请说明：讲清楚为什么只申请这一项必要信息、绝不作他用，让用户看得安心放心：' },
        { id: 'pb_sg_3', scene: '外包礼貌催办', title: '新加坡合作方双语礼貌催进度信', body: '请帮我写一封发给新加坡本地供应商的中英双语跟进邮件：语气礼貌得体不伤和气，同时明确请对方在本周四下午五点前反馈进度：' },
      ],
      notes: [
        'Wei Jie（狮城本地化合规组）：茶亭里刚烤好斑兰绿蛋糕，来串门采风的同事随便尝！',
        '敏敏（狮城本地化合规组）：展台刚上架了三套本地化高频提问词，欢迎一键复用领星光～',
      ],
    },
    {
      id: 'dept_infra',
      flag: '🛡️',
      deptName: '跨国云原生基建组',
      shortLabel: '🛡️ 云原生基建',
      gardenName: '苍翠灵木松园',
      mood: 'emerald',
      vitality: 90,
      gooseName: '零故障大侠',
      gooseLine: '「嘎——！！这里是【跨国云原生基建组·苍翠灵木松园】！本鹅『零故障大侠』站岗九百天从不打盹，想顺百年木头？先喝瓶摸鱼替身药水再来挑战吧！」',
      specialtyItem: 'wood',
      specialtyQty: 2,
      specialtyDesc: '高山百年木头',
      topPromptTitle: '五分钟清爽故障复盘改进单秘籍',
      topPromptBody: '请根据下面这段处理时间线，帮我整理一份对事不对人、简明扼要的三栏复盘卡：「发生了啥、怎么快速止损、加哪条自动防呆检查」：',
      playbooks: [
        { id: 'pb_infra_1', scene: '清爽复盘免甩锅', title: '五分钟清爽故障复盘改进单秘籍', body: '请根据下面这段处理时间线，帮我整理一份对事不对人、简明扼要的三栏复盘卡：「发生了啥、怎么快速止损、加哪条自动防呆检查」：' },
        { id: 'pb_infra_2', scene: '跨海网络抖动', title: '跨国专线卡顿三板斧排查清单', body: '当北京与新加坡跨海调用突然变慢时，请按「机房出口拥塞 / 域名解析绕路 / 连接池耗尽」给出 3 条一行命令就能跑的速查步骤：' },
        { id: 'pb_infra_3', scene: '测试机省电费', title: '闲置测试机器周末休眠认领通知', body: '请根据以下连续 72 小时零访问的测试环境名单，生成一条温和幽默的群认领通知：无人认领将在周五晚自动休眠省成本，周一随时一键唤醒：' },
      ],
      notes: [
        '老周（跨国云原生基建组）：高山松树长得壮，盖工坊缺木头的同学欢迎白天来逛！',
        '阿凯（跨国云原生基建组）：跨海机房稳稳当当，欢迎各部门朋友来松林乘凉！',
      ],
    },
  ];

  const EIGHTEEN_DEPT_PLAYBOOKS = SIX_NEIGHBOR_DEPTS.reduce((acc, d) => {
    (d.playbooks || []).forEach((pb, i) => {
      acc.push(Object.assign({}, pb, {
        deptId: d.id,
        deptName: d.deptName,
        gardenName: d.gardenName,
        flag: d.flag,
        orderInDept: i + 1,
      }));
    });
    return acc;
  }, []);

  function getCopiedPlaybooksMap() {
    const st = getState();
    if (!st) return {};
    if (!st.copiedPlaybookIds || typeof st.copiedPlaybookIds !== 'object') {
      st.copiedPlaybookIds = {};
    }
    return st.copiedPlaybookIds;
  }

  function toEconPlaybookAlias(pbId) {
    return String(pbId || '')
      .replace(/^pb_mm_([123])$/, 'pb_multimodal_$1')
      .replace(/^pb_sg_([123])$/, 'pb_sg_local_$1');
  }

  function isPlaybookCopiedSafe(pbId) {
    if (!pbId) return false;
    if (global.DioramaEconomy && typeof global.DioramaEconomy.isPlaybookCopied === 'function') {
      try {
        if (global.DioramaEconomy.isPlaybookCopied(pbId)) return true;
      } catch (_) {}
    }
    const aliasId = toEconPlaybookAlias(pbId);
    const deptKey = aliasId.replace(/^pb_/, 'pb_dept_');
    const cp = getCopiedPlaybooksMap();
    if (Array.isArray(cp)) return cp.includes(pbId) || cp.includes(aliasId) || cp.includes(deptKey);
    return Boolean(cp && (cp[pbId] || cp[aliasId] || cp[deptKey]));
  }

  function getDeptHonorStatusSafe(deptId) {
    const ds = getDS();
    const st = getState();
    const dId = String(deptId || 'dept_agent');
    const deptPbs = EIGHTEEN_DEPT_PLAYBOOKS.filter(p => p.deptId === dId);
    const copiedInDept = deptPbs.filter(p => isPlaybookCopiedSafe(p.id)).length;
    const totalInDept = deptPbs.length || 3;
    const honoredMap = st && st.honoredGardenDepts;
    let honored = false;
    if (ds && typeof ds.isDeptHonored === 'function') {
      honored = Boolean(ds.isDeptHonored(dId));
    } else if (Array.isArray(honoredMap)) {
      honored = honoredMap.includes(dId);
    } else if (honoredMap && typeof honoredMap === 'object' && honoredMap[dId]) {
      const hv = honoredMap[dId];
      honored = typeof hv === 'object' ? Boolean(hv.claimed) : Boolean(hv);
    }
    return {
      deptId: dId,
      copiedInDept,
      totalInDept,
      allCopied: copiedInDept >= totalInDept,
      honored,
      canClaim: copiedInDept >= totalInDept && !honored,
    };
  }

  function claimDeptHonorGiftSafe(deptId, entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };
    const meta = SIX_NEIGHBOR_DEPTS.find(d => d.id === deptId) || getActiveNeighborDeptMeta(entity);
    const status = getDeptHonorStatusSafe(meta.id);
    if (!status.allCopied) {
      return {
        ok: false,
        reason: 'incomplete',
        message: `📚 先收齐【${meta.deptName}】全部 3/3 套镇园秘籍（当前 ${status.copiedInDept}/3），就能找看门鹅『${meta.gooseName}』领荣誉园友谢礼啦！`,
      };
    }
    if (status.honored) {
      return {
        ok: false,
        already: true,
        message: `🎖️ 你已经是【${meta.deptName}】认证的荣誉园友啦（+25✨ 与稀有谢礼已领过）！`,
      };
    }
    if (global.DioramaEconomy && typeof global.DioramaEconomy.claimDeptHonorGift === 'function') {
      const r = global.DioramaEconomy.claimDeptHonorGift(meta.id);
      if (r && r.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.62, entity?.y ?? 0.35, `🎖️ 荣誉园友谢礼 +25✨!`, '#fde047', 'celebrate');
      }
      return r || { ok: true };
    }
    if (typeof ds.claimDeptHonorGift === 'function') {
      const r = ds.claimDeptHonorGift(meta.id, { skipRequirement: true });
      if (r && r.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.62, entity?.y ?? 0.35, `🎖️ 荣誉园友谢礼 +25✨!`, '#fde047', 'celebrate');
      }
      return r || { ok: true };
    }
    if (!st.honoredGardenDepts || typeof st.honoredGardenDepts !== 'object') st.honoredGardenDepts = {};
    st.honoredGardenDepts[meta.id] = { claimed: true };
    ds.addPoints(25, 'honor_garden');
    ds.updateMats({ crystal: 1 });
    ds.emit('neighbor:honorGiftClaimed', { deptId: meta.id, deptName: meta.deptName });
    ds.setLiveLog(`🎖️ 集齐【${meta.deptName}】3/3 秘籍！看门鹅『${meta.gooseName}』授予你荣誉园友谢礼（+25✨ + 💎紫水晶×1）！`);
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.62, entity?.y ?? 0.35, `🎖️ 荣誉园友 +25✨ +1💎!`, '#fde047', 'celebrate');
    return {
      ok: true,
      rewardPts: 25,
      message: `🎖️ 嘎嘎🎉！看门鹅『${meta.gooseName}』郑重向你敬礼：恭喜集齐【${meta.deptName}】全部 3/3 套秘籍，送上荣誉园友谢礼（+25✨ 积分 + 💎紫水晶×1）！`,
    };
  }

  function copyDeptPlaybookSafe(pbOrId, entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    const pb = typeof pbOrId === 'string'
      ? (EIGHTEEN_DEPT_PLAYBOOKS.find(x => x.id === pbOrId || toEconPlaybookAlias(x.id) === pbOrId) || EIGHTEEN_DEPT_PLAYBOOKS[0])
      : pbOrId;
    if (!pb) return { ok: false };

    const copiedMap = getCopiedPlaybooksMap();
    const alreadyCopied = isPlaybookCopiedSafe(pb.id);

    safeCopyText(pb.body);

    // Sync into player's Personal Desk Starred Prompts library!
    if (global.DioramaBiz && typeof global.DioramaBiz.savePersonalTemplate === 'function') {
      try {
        global.DioramaBiz.savePersonalTemplate({
          id: pb.id,
          title: `${pb.flag} [${pb.deptName}] ${pb.title}`,
          prompt: pb.body,
          starred: true,
        });
      } catch (_) {}
    }
    if (typeof ds.togglePromptStar === 'function') {
      try {
        const starArr = Array.isArray(st.starredPromptIds) ? st.starredPromptIds : [];
        if (!starArr.includes(pb.id)) ds.togglePromptStar(pb.id);
      } catch (_) {}
    }

    if (alreadyCopied) {
      playSfx('type');
      return {
        ok: true,
        alreadyCopied: true,
        rewardPts: 0,
        playbook: pb,
        message: `📋 已再次将《${pb.title}》复制进剪贴板（首次抄回星标夹的 +15✨ 奖励已领过啦）！`,
      };
    }

    const coreDeptKey = `pb_${pb.deptId}_${pb.orderInDept || 1}`;
    if (Array.isArray(copiedMap)) {
      if (!copiedMap.includes(pb.id)) copiedMap.push(pb.id);
      const aliasId = toEconPlaybookAlias(pb.id);
      if (aliasId && !copiedMap.includes(aliasId)) copiedMap.push(aliasId);
      if (!copiedMap.includes(coreDeptKey)) copiedMap.push(coreDeptKey);
    } else {
      copiedMap[pb.id] = true;
      copiedMap[toEconPlaybookAlias(pb.id)] = true;
      copiedMap[coreDeptKey] = true;
    }
    ds.addPoints(15, 'neighbor_prompt');
    if (typeof ds.addDeptCoopProgress === 'function') {
      try { ds.addDeptCoopProgress(12, pb.deptId, 'playbook'); } catch (_) {}
    }
    ds.setLiveLog(`⭐ 已从【${pb.deptName}】抄回镇园秘籍《${pb.title}》收入 D-08 星标夹（+15✨）！`);
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.635, entity?.y ?? 0.295, `⭐ 秘籍入星标夹 +15✨!`, '#fde68a');
    return {
      ok: true,
      alreadyCopied: false,
      rewardPts: 15,
      playbook: pb,
      message: `⭐ 叮！已将【${pb.deptName}】镇园秘籍《${pb.title}》复制并收入你 D-08 工位的星标夹（首抄 +15✨，原作者也收到感谢红包）！`,
    };
  }

  function getActiveWorkshopDeptSafe(entity) {
    const ds = getDS();
    const st = getState();
    if (entity?.deptId) return String(entity.deptId);
    if (ds && typeof ds.getActiveWorkshopDept === 'function') {
      try {
        const w = ds.getActiveWorkshopDept();
        if (typeof w === 'string' && w) return w;
        if (w && typeof w === 'object' && w.id) return String(w.id);
      } catch (_) {}
    }
    if (st && typeof st.activeWorkshopDeptId === 'string' && st.activeWorkshopDeptId) {
      return st.activeWorkshopDeptId;
    }
    return 'home';
  }

  function getActiveNeighborDeptMeta(entity) {
    const ds = getDS();
    const st = getState();
    const wsDept = getActiveWorkshopDeptSafe(entity);
    const rawId = String(
      entity?.deptId ||
      entity?.neighborDeptId ||
      (wsDept && wsDept !== 'home' ? wsDept : '') ||
      st?.activeNeighborDeptId ||
      (ds && typeof ds.getActiveNeighborDept === 'function' && ds.getActiveNeighborDept()?.id) ||
      'dept_agent'
    );
    const idx = SIX_NEIGHBOR_DEPTS.findIndex(d => d.id === rawId);
    const base = SIX_NEIGHBOR_DEPTS[idx >= 0 ? idx : 1];
    const fromState = (ds && typeof ds.getNeighborDeptById === 'function' && ds.getNeighborDeptById(base.id))
      || (Array.isArray(st?.neighborDepts) && st.neighborDepts.find(d => d.id === base.id))
      || null;
    const customNotes = st?.neighborBoardNotes?.[base.id] || [];
    return Object.assign({}, base, {
      index: idx >= 0 ? idx : 1,
      vitality: Number(fromState?.vitality || fromState?.health || base.vitality),
      allNotes: base.notes.concat(Array.isArray(customNotes) ? customNotes : []),
    });
  }

  function recordGardenDeptVisitSafe(deptId) {
    const ds = getDS();
    const st = getState();
    const target = SIX_NEIGHBOR_DEPTS.find(d => d.id === deptId) || SIX_NEIGHBOR_DEPTS[0];
    if (ds && typeof ds.recordGardenDeptVisit === 'function') {
      try { ds.recordGardenDeptVisit(target.id); } catch (_) {}
    } else if (st) {
      if (Array.isArray(st.visitedGardenDepts)) {
        if (!st.visitedGardenDepts.includes(target.id)) st.visitedGardenDepts.push(target.id);
      } else {
        if (!st.visitedGardenDepts || typeof st.visitedGardenDepts !== 'object') st.visitedGardenDepts = {};
        st.visitedGardenDepts[target.id] = true;
      }
    }
    return target.id;
  }

  function getGardenPassportSafe() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getGardenPassportProgress === 'function') {
      try {
        const p = ds.getGardenPassportProgress();
        if (p && typeof p === 'object') {
          const vSet = new Set();
          if (Array.isArray(p.visitedDepts)) p.visitedDepts.forEach(k => vSet.add(k));
          if (Array.isArray(p.visitedIds)) p.visitedIds.forEach(k => vSet.add(k));
          if (Array.isArray(p.stamps)) p.stamps.filter(x => x?.visited).forEach(x => vSet.add(x.deptId || x.id));
          if (p.visitedMap && typeof p.visitedMap === 'object') {
            Object.keys(p.visitedMap).forEach(k => { if (p.visitedMap[k]) vSet.add(k); });
          }
          const visitedCount = Number.isFinite(Number(p.visitedCount)) ? Number(p.visitedCount) : vSet.size;
          const claimed = Boolean(p.claimed ?? p.rewardClaimed ?? st?.gardenPassportClaimed);
          const canClaim = Boolean(p.canClaim ?? (visitedCount >= 6 && !claimed));
          return { visitedCount, total: 6, visitedSet: vSet, claimed, canClaim };
        }
      } catch (_) {}
    }
    const vSet = new Set();
    const raw = st?.visitedGardenDepts;
    if (Array.isArray(raw)) raw.forEach(k => vSet.add(k));
    else if (raw && typeof raw === 'object') Object.keys(raw).forEach(k => { if (raw[k]) vSet.add(k); });
    const visitedCount = SIX_NEIGHBOR_DEPTS.filter(d => vSet.has(d.id)).length;
    const claimed = Boolean(st?.gardenPassportClaimed);
    return { visitedCount, total: 6, visitedSet: vSet, claimed, canClaim: visitedCount >= 6 && !claimed };
  }

  function claimGardenPassportSafe(entity) {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.claimGardenPassportReward === 'function') {
      const r = ds.claimGardenPassportReward();
      if (r && r.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.5, '🛂 串门外交官 +40✨ +1💎!', '#fde047', 'celebrate');
      }
      return {
        ok: Boolean(r?.ok),
        message: safeText(r?.message, r?.ok
          ? '🛂 恭喜集齐 6/6 部门串门印章！入手【串门外交官礼盒】：✨+40积分 + 💎紫水晶×1！'
          : '🛂 串门外交官礼盒已领过或尚未集齐 6 个部门印章哟～'),
      };
    }
    const prog = getGardenPassportSafe();
    if (prog.claimed) return { ok: false, message: '🛂 串门外交官礼盒已经领过啦，快去别的Skill 基地串门玩吧～' };
    if (prog.visitedCount < 6) return { ok: false, message: `🛂 当前已盖章 ${prog.visitedCount}/6 个部门，去剩下的部门 Skill 基地踩一脚就能领礼盒啦！` };
    if (st) st.gardenPassportClaimed = true;
    ds?.addPoints?.(40, 'challenge');
    ds?.updateMats?.({ amber: 1 });
    ds?.emit?.('neighbor:passportClaimed', { points: 40, mats: { amber: 1 } });
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.5, '🛂 串门外交官 +40✨ +1💎!', '#fde047', 'celebrate');
    return { ok: true, message: '🛂 恭喜集齐 6/6 部门串门印章！入手【串门外交官礼盒】：✨+40积分 + 💎紫水晶×1！' };
  }

  function setWorkshopDeptSafe(deptId, opts = {}) {
    const ds = getDS();
    const st = getState();
    const raw = String(deptId || 'home').trim();
    const isHome = !raw || raw === 'home' || raw === 'self' || raw === 'my_dept';

    if (isHome) {
      if (st) st.activeWorkshopDeptId = 'home';
      if (ds && typeof ds.setActiveWorkshopDept === 'function') {
        try { ds.setActiveWorkshopDept('home'); } catch (_) {}
      }
      if (st && st.currentMap !== 'workshop') {
        if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
          global.DioramaEngine.switchScene('workshop', { x: 0.74, y: 0.295, viaPortal: true });
        } else if (ds && typeof ds.switchMap === 'function') {
          ds.switchMap('workshop', { spawn: { x: 0.74, y: 0.295 }, viaPortal: true });
        }
      }
      if (ds && typeof ds.emit === 'function') {
        ds.emit('workshop:deptChanged', { deptId: 'home', isHome: true });
      }
      if (!opts.silent) {
        playSfx('portal');
        if (ds && typeof ds.setLiveLog === 'function') {
          ds.setLiveLog('🏠 已走南门回到【本部门 Skill 基地】！');
        }
      }
      return { id: 'home', isHome: true, deptName: '本部门 Skill 基地', gardenName: '本部门 Skill 基地', flag: '🏠' };
    }

    const target = SIX_NEIGHBOR_DEPTS.find(d => d.id === raw) || SIX_NEIGHBOR_DEPTS[0];
    if (st) {
      st.activeNeighborDeptId = target.id;
    }
    recordGardenDeptVisitSafe(target.id);
    if (ds && typeof ds.setActiveNeighborDept === 'function') {
      try { ds.setActiveNeighborDept(target.id); } catch (_) {}
    } else if (ds && typeof ds.switchNeighborDept === 'function') {
      try { ds.switchNeighborDept(target.id); } catch (_) {}
    }
    if (global.DioramaEngine && typeof global.DioramaEngine.switchNeighborDept === 'function') {
      try { global.DioramaEngine.switchNeighborDept(target.id); } catch (_) {}
    }
    if (st && st.currentMap !== 'neighbor' && !opts.stayOnCurrentMap) {
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        global.DioramaEngine.switchScene('neighbor', { x: 0.245, y: 0.73, viaPortal: true });
      } else if (ds && typeof ds.switchMap === 'function') {
        ds.switchMap('neighbor', { spawn: { x: 0.245, y: 0.73 }, viaPortal: true });
      }
    }
    if (ds && typeof ds.emit === 'function') {
      ds.emit('neighbor:deptChanged', { deptId: target.id, dept: target, viaBridge: Boolean(opts.viaBridge) });
    }
    if (!opts.silent) {
      playSfx('portal');
      if (ds && typeof ds.setLiveLog === 'function') {
        ds.setLiveLog(`🚩 已来到【${target.deptName}】的「${target.gardenName}」（镇园看门鹅：${target.gooseName}）！`);
      }
    }
    return target;
  }

  function switchNeighborDeptSafe(deptId, viaBridge = false) {
    if (!deptId || deptId === 'home') {
      return setWorkshopDeptSafe('home', { viaBridge });
    }
    return setWorkshopDeptSafe(deptId, { viaBridge, stayOnCurrentMap: getState()?.currentMap === 'neighbor' });
  }

  function cycleNeighborDept(delta) {
    const cur = getActiveNeighborDeptMeta(null);
    const nextIdx = (cur.index + delta + SIX_NEIGHBOR_DEPTS.length) % SIX_NEIGHBOR_DEPTS.length;
    return switchNeighborDeptSafe(SIX_NEIGHBOR_DEPTS[nextIdx].id, true);
  }

  function renderDeptQuickSwitcherHtml(activeDeptId) {
    const passport = getGardenPassportSafe();
    const cur = SIX_NEIGHBOR_DEPTS.find(d => d.id === activeDeptId) || SIX_NEIGHBOR_DEPTS[0];
    return `
      <div class="rpg-dept-pill-bar" style="justify-content:space-between">
        <span style="font-size:11.5px;color:#fde68a;font-weight:700">
          ${cur.flag} 当前花园：【${esc(cur.deptName)} · ${esc(cur.gardenName)}】 · 🛂 集章 ${passport.visitedCount}/6
        </span>
        <span style="font-size:11px;color:#94a3b8">
          🚶 走左右石桥逛相邻部门 · 走南门回自家基地
        </span>
      </div>
    `;
  }

  // --------------------------------------------------------------------------
  // 3. SMOOTH COZY 2.5D PORTRAIT RESOLVER + ANTI-ALIASED VECTOR ILLUSTRATIONS
  // --------------------------------------------------------------------------
  function wrapSmoothCozySvg(uid, bgTop, bgBot, glowCol, innerSvg) {
    return (
      `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" class="rpg-cozy-svg">` +
      `<defs>` +
      `<linearGradient id="cbg_${uid}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0%" stop-color="${bgTop}"/><stop offset="100%" stop-color="${bgBot}"/>` +
      `</linearGradient>` +
      `<radialGradient id="cgl_${uid}" cx="50%" cy="48%" r="54%">` +
      `<stop offset="0%" stop-color="${glowCol}" stop-opacity="0.46"/><stop offset="100%" stop-color="${glowCol}" stop-opacity="0"/>` +
      `</radialGradient>` +
      `</defs>` +
      `<rect width="120" height="120" rx="22" fill="url(#cbg_${uid})"/>` +
      `<circle cx="60" cy="58" r="52" fill="url(#cgl_${uid})"/>` +
      innerSvg +
      `</svg>`
    );
  }

  const SMOOTH_COZY_SVGS = {
    'svg:pet': wrapSmoothCozySvg('pet', '#3a2414', '#1f130a', '#fbbf24',
      `<ellipse cx="34" cy="34" rx="13" ry="20" transform="rotate(-18 34 34)" fill="#f59e0b"/>` +
      `<ellipse cx="34" cy="36" rx="7" ry="12" transform="rotate(-18 34 36)" fill="#fda4af"/>` +
      `<ellipse cx="86" cy="34" rx="13" ry="20" transform="rotate(18 86 34)" fill="#f59e0b"/>` +
      `<ellipse cx="86" cy="36" rx="7" ry="12" transform="rotate(18 86 36)" fill="#fda4af"/>` +
      `<ellipse cx="60" cy="64" rx="34" ry="30" fill="#fbbf24"/>` +
      `<path d="M54 36 Q60 62 66 36 Z" fill="#fffbeb"/>` +
      `<ellipse cx="60" cy="74" rx="22" ry="17" fill="#fffbeb"/>` +
      `<circle cx="46" cy="59" r="5.2" fill="#1e1b18"/><circle cx="44.2" cy="57.2" r="1.8" fill="#ffffff"/>` +
      `<circle cx="74" cy="59" r="5.2" fill="#1e1b18"/><circle cx="72.2" cy="57.2" r="1.8" fill="#ffffff"/>` +
      `<ellipse cx="60" cy="68" rx="5.5" ry="4" fill="#1e1b18"/>` +
      `<path d="M52 75 Q60 82 68 75" fill="none" stroke="#1e1b18" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M56 78 Q60 87 64 78 Z" fill="#fb7185"/>` +
      `<rect x="35" y="90" width="50" height="10" rx="5" fill="#ef4444"/>` +
      `<circle cx="60" cy="98" r="5.5" fill="#fde047"/>`
    ),
    'svg:holo': wrapSmoothCozySvg('holo', '#0c243d', '#071526', '#38bdf8',
      `<ellipse cx="60" cy="96" rx="34" ry="9" fill="#1e293b"/>` +
      `<rect x="34" y="86" width="52" height="11" rx="5.5" fill="#334155" stroke="#fbbf24" stroke-width="1.6"/>` +
      `<ellipse cx="60" cy="84" rx="22" ry="5.5" fill="#7dd3fc" opacity="0.65"/>` +
      `<path d="M60 22 C80 34 84 58 60 76 C36 58 40 34 60 22 Z" fill="#38bdf8" opacity="0.88"/>` +
      `<path d="M60 28 C72 38 74 55 60 69 C46 55 48 38 60 28 Z" fill="#e0f2fe"/>` +
      `<circle cx="34" cy="38" r="3" fill="#bae6fd"/><circle cx="87" cy="44" r="2.5" fill="#fde047"/><circle cx="44" cy="24" r="2.2" fill="#7dd3fc"/>`
    ),
    'svg:prism': wrapSmoothCozySvg('prism', '#241342', '#120924', '#c084fc',
      `<ellipse cx="60" cy="97" rx="30" ry="8" fill="#451a03"/>` +
      `<path d="M40 96 Q46 80 60 80 Q74 80 80 96 Z" fill="#d97706"/>` +
      `<circle cx="60" cy="54" r="29" fill="#7c3aed" opacity="0.85"/>` +
      `<circle cx="56" cy="49" r="22" fill="#c4b5fd" opacity="0.65"/>` +
      `<ellipse cx="49" cy="40" rx="9" ry="5.5" transform="rotate(-28 49 40)" fill="#ffffff" opacity="0.78"/>` +
      `<circle cx="66" cy="60" r="4" fill="#5eead4"/><circle cx="30" cy="34" r="2.6" fill="#fde68a"/><circle cx="90" cy="38" r="3" fill="#67e8f9"/>`
    ),
    'svg:gift': wrapSmoothCozySvg('gift', '#3b1c16', '#210e0b', '#fbbf24',
      `<rect x="26" y="48" width="68" height="48" rx="11" fill="#f43f5e"/>` +
      `<rect x="22" y="38" width="76" height="17" rx="8.5" fill="#fb7185"/>` +
      `<rect x="53" y="38" width="14" height="58" rx="4" fill="#fde047"/>` +
      `<rect x="26" y="64" width="68" height="11" rx="3" fill="#fde047"/>` +
      `<ellipse cx="47" cy="31" rx="13" ry="8" transform="rotate(-20 47 31)" fill="none" stroke="#fde047" stroke-width="5"/>` +
      `<ellipse cx="73" cy="31" rx="13" ry="8" transform="rotate(20 73 31)" fill="none" stroke="#fde047" stroke-width="5"/>` +
      `<circle cx="60" cy="36" r="6" fill="#fef08a"/>`
    ),
    'svg:mirror': wrapSmoothCozySvg('mirror', '#361938', '#1b0d21', '#f472b6',
      `<ellipse cx="60" cy="100" rx="36" ry="8" fill="#78350f"/>` +
      `<ellipse cx="60" cy="97" rx="30" ry="5.5" fill="#fde68a" opacity="0.7"/>` +
      `<rect x="33" y="20" width="54" height="74" rx="27" fill="#f59e0b"/>` +
      `<rect x="38" y="25" width="44" height="64" rx="22" fill="#fdf2f8"/>` +
      `<ellipse cx="60" cy="57" rx="19" ry="29" fill="#fbcfe8" opacity="0.65"/>` +
      `<path d="M47 36 L67 78" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.8"/>` +
      `<path d="M56 32 L72 66" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>` +
      `<circle cx="25" cy="34" r="3" fill="#fde047"/><circle cx="94" cy="40" r="3.4" fill="#f9a8d4"/><circle cx="60" cy="14" r="3.5" fill="#fde68a"/>`
    ),
    'svg:stylist': wrapSmoothCozySvg('stylist', '#3f1d38', '#221020', '#f472b6',
      `<path d="M28 40 C32 18 88 18 92 40 C74 44 46 44 28 40 Z" fill="#ec4899"/>` +
      `<circle cx="60" cy="21" r="4.5" fill="#fde047"/>` +
      `<circle cx="60" cy="60" r="25" fill="#fde68a"/>` +
      `<ellipse cx="42" cy="46" rx="9" ry="7" fill="#f59e0b"/><ellipse cx="78" cy="46" rx="9" ry="7" fill="#f59e0b"/>` +
      `<circle cx="50" cy="58" r="4.2" fill="#291d18"/><circle cx="48.6" cy="56.6" r="1.5" fill="#ffffff"/>` +
      `<circle cx="70" cy="58" r="4.2" fill="#291d18"/><circle cx="68.6" cy="56.6" r="1.5" fill="#ffffff"/>` +
      `<ellipse cx="43" cy="65" rx="4.8" ry="2.8" fill="#fda4af" opacity="0.75"/><ellipse cx="77" cy="65" rx="4.8" ry="2.8" fill="#fda4af" opacity="0.75"/>` +
      `<path d="M54 67 Q60 73 66 67" fill="none" stroke="#291d18" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M34 98 Q40 79 60 79 Q80 79 86 98 Z" fill="#a855f7"/>` +
      `<path d="M50 82 L60 90 L70 82" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
    ),
    'svg:rack': wrapSmoothCozySvg('rack', '#352218', '#1c120c', '#fbbf24',
      `<rect x="22" y="30" width="76" height="6" rx="3" fill="#d97706"/>` +
      `<rect x="26" y="30" width="6" height="66" rx="3" fill="#92400e"/>` +
      `<rect x="88" y="30" width="6" height="66" rx="3" fill="#92400e"/>` +
      `<rect x="18" y="92" width="84" height="7" rx="3.5" fill="#78350f"/>` +
      `<rect x="36" y="42" width="18" height="38" rx="7" fill="#38bdf8"/>` +
      `<rect x="53" y="42" width="18" height="42" rx="8" fill="#fb7185"/>` +
      `<rect x="70" y="42" width="16" height="36" rx="7" fill="#34d399"/>`
    ),
    'svg:signpost': wrapSmoothCozySvg('signpost', '#193529', '#0d1f18', '#34d399',
      `<ellipse cx="60" cy="99" rx="30" ry="7" fill="#14532d"/>` +
      `<rect x="55" y="22" width="10" height="77" rx="5" fill="#92400e"/>` +
      `<path d="M 24 32 H 86 L 96 42 L 86 52 H 24 A 6 6 0 0 1 18 46 V 38 A 6 6 0 0 1 24 32 Z" fill="#f59e0b"/>` +
      `<path d="M 96 58 H 34 L 24 68 L 34 78 H 96 A 6 6 0 0 0 102 72 V 64 A 6 6 0 0 0 96 58 Z" fill="#10b981"/>` +
      `<circle cx="60" cy="20" r="5.5" fill="#fde047"/>`
    ),
    'svg:elder': wrapSmoothCozySvg('elder', '#1E3A2F', '#0F241C', '#FBBF24',
      `<path d="M22 104 Q30 74 60 74 Q90 74 98 104 Z" fill="#0F766E" stroke="#FDE68A" stroke-width="2.2"/>` +
      `<path d="M26 62 C26 24 94 24 94 62 C94 76 86 84 60 84 C34 84 26 76 26 62 Z" fill="#115E59" stroke="#FDE68A" stroke-width="2.2"/>` +
      `<circle cx="60" cy="58" r="21" fill="#FDE68A"/>` +
      `<ellipse cx="47" cy="61" rx="4.2" ry="2.6" fill="#FDA4AF" opacity="0.82"/>` +
      `<ellipse cx="73" cy="61" rx="4.2" ry="2.6" fill="#FDA4AF" opacity="0.82"/>` +
      `<circle cx="51" cy="55" r="6.2" fill="#FFFBEB" fill-opacity="0.35" stroke="#D97706" stroke-width="2.2"/>` +
      `<circle cx="69" cy="55" r="6.2" fill="#FFFBEB" fill-opacity="0.35" stroke="#D97706" stroke-width="2.2"/>` +
      `<line x1="57.2" y1="55" x2="62.8" y2="55" stroke="#D97706" stroke-width="2.2"/>` +
      `<path d="M48 54.5 Q51 52 54 54.5" fill="none" stroke="#1E1B18" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M66 54.5 Q69 52 72 54.5" fill="none" stroke="#1E1B18" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M44 48 Q51 45 56 48" fill="none" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M64 48 Q69 45 76 48" fill="none" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M39 65 Q60 62 81 65 Q83 88 60 98 Q37 88 39 65 Z" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>` +
      `<path d="M53 69 Q60 74 67 69" fill="none" stroke="#92400E" stroke-width="2.2" stroke-linecap="round"/>` +
      `<circle cx="94" cy="84" r="8" fill="#FEF08A" opacity="0.92"/><circle cx="94" cy="84" r="4" fill="#F59E0B"/>`
    ),
    'svg:wild_ai': wrapSmoothCozySvg('wildai', '#250f3d', '#0f0820', '#c084fc',
      `<ellipse cx="60" cy="98" rx="34" ry="8" fill="#1e1b4b"/>` +
      `<rect x="26" y="28" width="68" height="54" rx="16" fill="#4c1d95" stroke="#38bdf8" stroke-width="2.6"/>` +
      `<rect x="33" y="36" width="54" height="34" rx="10" fill="#0f172a"/>` +
      `<rect x="41" y="45" width="12" height="12" rx="3" fill="#f43f5e"/><rect x="67" y="45" width="12" height="12" rx="3" fill="#22d3ee"/>` +
      `<path d="M44 63 L52 59 L60 64 L68 59 L76 63" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M60 14 L60 28" stroke="#f472b6" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="12" r="5" fill="#fde047"/>` +
      `<rect x="18" y="46" width="10" height="5" rx="2" fill="#22d3ee" opacity="0.85"/><rect x="92" y="54" width="12" height="5" rx="2" fill="#fb7185" opacity="0.85"/>`
    ),
  };

  // Map portrait keys to smooth hand-drawn Bust Portraits (`sprites/portrait_*.webp`) with soft vector fallbacks
  const BP_HOODED_ELDER_SPRITE = 'sprites/npcs/npc_bp_hooded_elder.png?v=33.0';
  const BUST_PORTRAIT_MAP = {
    'svg:pet':                                        { src: 'sprites/portrait_pet.webp',      fallbackSvgKey: 'svg:pet',     emoji: '🐶' },
    'svg:elder':                                      { src: BP_HOODED_ELDER_SPRITE,          fallbackSvgKey: 'svg:elder',   emoji: '🧙‍♂️', containSprite: true },
    'sprites/npcs/npc_bp_hooded_elder.png':           { src: BP_HOODED_ELDER_SPRITE,          fallbackSvgKey: 'svg:elder',   emoji: '🧙‍♂️', containSprite: true },
    'sprites/npcs/npc_bp_hooded_elder.png?v=33.0':    { src: BP_HOODED_ELDER_SPRITE,          fallbackSvgKey: 'svg:elder',   emoji: '🧙‍♂️', containSprite: true },
    'npc_bp_hooded_elder.png':                        { src: BP_HOODED_ELDER_SPRITE,          fallbackSvgKey: 'svg:elder',   emoji: '🧙‍♂️', containSprite: true },
    'sprites/portrait_elder.webp':                    { src: BP_HOODED_ELDER_SPRITE,          fallbackSvgKey: 'svg:elder',   emoji: '🧙‍♂️', containSprite: true },
    'svg:broker':                     { src: 'sprites/portrait_broker.webp',   fallbackSprite: 'sprites/char_cat.webp',   emoji: '🏮' },
    'svg:merchant':                   { src: 'sprites/portrait_merchant.webp', fallbackBust: 'sprites/portrait_broker.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🐪' },
    'sprites/portrait_merchant.webp': { src: 'sprites/portrait_merchant.webp', fallbackBust: 'sprites/portrait_broker.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🐪' },
    'portrait_merchant.webp':         { src: 'sprites/portrait_merchant.webp', fallbackBust: 'sprites/portrait_broker.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🐪' },
    'svg:curator':                    { src: 'sprites/portrait_curator.webp',  fallbackBust: 'sprites/portrait_butler.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🦊' },
    'sprites/portrait_curator.webp':  { src: 'sprites/portrait_curator.webp',  fallbackBust: 'sprites/portrait_butler.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🦊' },
    'portrait_curator.webp':          { src: 'sprites/portrait_curator.webp',  fallbackBust: 'sprites/portrait_butler.webp', fallbackSprite: 'sprites/char_cat.webp', emoji: '🦊' },
    'svg:barista':                    { src: 'sprites/portrait_barista.webp',  fallbackSprite: 'sprites/char_shiba.webp', emoji: '🧋' },
    'svg:artisan':                    { src: 'sprites/portrait_artisan.webp',  fallbackSprite: 'sprites/char_redpanda.webp', emoji: '🛠️' },
    'svg:otter':                      { src: 'sprites/portrait_otter.webp',    fallbackSprite: 'sprites/char_otter.webp', emoji: '🦦' },
    'svg:tree':                       { src: 'sprites/portrait_treesoul.webp', fallbackSprite: 'sprites/tree_thriving.webp', emoji: '🌳' },
    'svg:goose':                      { src: 'sprites/portrait_goose.webp',    fallbackSprite: 'sprites/prop_goose.webp', emoji: '🦢' },
    'svg:stylist':                    { src: 'sprites/portrait_stylist.webp',  fallbackSvgKey: 'svg:stylist', emoji: '👗' },
    'svg:butler':                     { src: 'sprites/portrait_butler.webp',   fallbackSprite: 'sprites/char_shiba.webp', emoji: '👑' },
  };

  function resolvePortraitHtml(portrait, fallbackEmoji = '✨') {
    if (!portrait) {
      return `<div class="rpg-portrait-emoji">${esc(fallbackEmoji)}</div>`;
    }
    const p = String(portrait).trim();

    if (BUST_PORTRAIT_MAP[p]) {
      const m = BUST_PORTRAIT_MAP[p];
      const imgCls = m.containSprite ? 'rpg-portrait-img is-elder-sprite' : 'rpg-portrait-img is-bust';
      let fb;
      if (m.fallbackBust && m.fallbackSprite) {
        fb = `if(!this.dataset.fb1){this.dataset.fb1='1';this.src='${esc(m.fallbackBust)}';}else{this.onerror=null;this.classList.remove('is-bust');this.src='${esc(m.fallbackSprite)}';}`;
      } else if (m.fallbackSprite) {
        fb = `this.onerror=null;this.classList.remove('is-bust');this.src='${esc(m.fallbackSprite)}';`;
      } else if (m.fallbackSvgKey && SMOOTH_COZY_SVGS[m.fallbackSvgKey]) {
        fb = `this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';`;
        return `<img src="${esc(m.src)}" alt="" class="${imgCls}" onerror="${fb}" /><div style="display:none;width:100%;height:100%">${SMOOTH_COZY_SVGS[m.fallbackSvgKey]}</div>`;
      } else {
        fb = `this.style.display='none';this.parentNode.insertAdjacentHTML('beforeend','<div class=\\'rpg-portrait-emoji\\'>${esc(m.emoji)}</div>');`;
      }
      return `<img src="${esc(m.src)}" alt="" class="${imgCls}" onerror="${fb}" />`;
    }

    if (SMOOTH_COZY_SVGS[p]) {
      return SMOOTH_COZY_SVGS[p];
    }
    if (p.startsWith('<svg')) {
      return p;
    }
    if (p.length <= 4 && !p.includes('.') && !p.includes('/')) {
      return `<div class="rpg-portrait-emoji">${esc(p)}</div>`;
    }

    let src = p;
    if (!src.includes('/') && !src.endsWith('.webp') && !src.endsWith('.png')) {
      src = `sprites/${src}.webp`;
    } else if (!src.includes('/') && (src.endsWith('.webp') || src.endsWith('.png'))) {
      src = `sprites/${src}`;
    }
    const isBust = src.includes('portrait_');
    return `<img src="${esc(src)}" alt="" class="rpg-portrait-img ${isBust ? 'is-bust' : ''}" onerror="this.style.display='none';this.parentNode.insertAdjacentHTML('beforeend','<div class=\\'rpg-portrait-emoji\\'>${esc(fallbackEmoji)}</div>')" />`;
  }

  // --------------------------------------------------------------------------
  // 4. CALM AAA OBSIDIAN MODAL & COZY RPG DIALOGUE STYLES (PURE OPAQUE SURFACE)
  // --------------------------------------------------------------------------
  const MOOD_THEMES = {
    emerald: { accent: '#34d399', border: 'rgba(52, 211, 153, 0.36)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(16, 185, 129, 0.14)', bg: 'rgba(15, 23, 42, 0.96)' },
    gold:    { accent: '#fbbf24', border: 'rgba(251, 191, 36, 0.36)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(245, 158, 11, 0.14)', bg: 'rgba(15, 23, 42, 0.96)' },
    amber:   { accent: '#f59e0b', border: 'rgba(245, 158, 11, 0.36)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(217, 119, 6, 0.14)',  bg: 'rgba(15, 23, 42, 0.96)' },
    cyan:    { accent: '#38bdf8', border: 'rgba(56, 189, 248, 0.34)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(14, 165, 233, 0.14)', bg: 'rgba(15, 23, 42, 0.96)' },
    violet:  { accent: '#a78bfa', border: 'rgba(167, 139, 250, 0.34)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(139, 92, 246, 0.14)', bg: 'rgba(15, 23, 42, 0.96)' },
    rose:    { accent: '#fb7185', border: 'rgba(251, 113, 133, 0.34)', plaqueBg: 'rgba(15, 23, 42, 0.98)', glow: 'rgba(244, 63, 94, 0.14)',  bg: 'rgba(15, 23, 42, 0.96)' },
  };

  function ensureStylesAndDom() {
    if (typeof document === 'undefined') return null;
    if (!document.getElementById('oasis-rpg-dialogue-css')) {
      const style = document.createElement('style');
      style.id = 'oasis-rpg-dialogue-css';
      style.textContent = `
        #oasis-rpg-vignette {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 90;
          opacity: 0;
          transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1);
          background:
            radial-gradient(ellipse 88% 80% at 50% 42%, rgba(30, 27, 24, 0.08) 48%, rgba(30, 27, 24, 0.42) 100%),
            linear-gradient(180deg, rgba(30, 27, 24, 0) 56%, rgba(30, 27, 24, 0.40) 100%);
        }
        #oasis-rpg-vignette.open { opacity: 1; }

        #oasis-rpg-root {
          --rpg-accent: #D97706;
          --rpg-border: #1E1B18;
          --rpg-plaque: #F4E4C1;
          --rpg-glow: rgba(245, 158, 11, 0.18);
          --rpg-bg: #FFF8EA;
          position: fixed;
          left: 50%;
          bottom: 52px;
          box-sizing: border-box;
          transform: translate(-50%, 18px) scale(0.985);
          width: min(940px, calc(100vw - 28px));
          max-height: min(78vh, 650px, calc(100vh - 102px));
          z-index: 100;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          flex-direction: column;
        }
        #oasis-rpg-root.open {
          opacity: 1;
          pointer-events: auto;
          transform: translate(-50%, 0) scale(1);
        }
        #oasis-rpg-root.is-panel-mode {
          width: min(980px, 94vw);
          max-height: min(80vh, calc(100vh - 96px));
        }

        /* v31.0 Warm Storybook Parchment + Bold Ink Border Shell */
        #oasis-rpg-box,
        .rpg-crystal-frame,
        .rpg-dialogue-card {
          position: relative;
          box-sizing: border-box;
          background: #FFF8EA;
          color: #1E1B18;
          border: 3px solid #1E1B18;
          border-radius: 20px;
          box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);
          padding: 18px 18px 14px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-height: 100%;
          min-height: 0;
        }

        .rpg-corner {
          display: none;
        }

        /* Warm Storybook NPC Dialogue Nameplate */
        .rpg-nameplate-bar {
          position: absolute;
          top: -17px;
          left: 18px;
          right: 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: nowrap;
          gap: 10px;
          pointer-events: none;
        }
        .rpg-speaker-plaque {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          flex-wrap: nowrap;
          flex: 0 1 auto;
          gap: 8px;
          max-width: calc(100% - 220px);
          min-width: 0;
          box-sizing: border-box;
          overflow: hidden;
          padding: 4px 14px;
          background: #F4E4C1;
          border: 2.5px solid #1E1B18;
          border-radius: 999px;
          box-shadow: 0 3px 0 #1E1B18;
        }
        .rpg-header-avatar {
          display: none;
          width: 32px;
          height: 32px;
          min-width: 32px;
          border-radius: 999px;
          overflow: hidden;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: #FFF8EA;
          border: 2px solid #1E1B18;
        }
        .rpg-header-avatar .rpg-portrait-img,
        .rpg-header-avatar .rpg-portrait-img.is-bust,
        .rpg-header-avatar .rpg-cozy-svg {
          width: 100%;
          height: 100%;
          object-fit: cover;
          animation: none;
          filter: none;
          display: block;
        }
        .rpg-header-avatar .rpg-portrait-emoji {
          font-size: 16px;
          line-height: 1;
          animation: none;
        }
        .rpg-speaker-name {
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 0.01em;
          color: #1E1B18;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex-shrink: 1;
          min-width: 0;
        }
        .rpg-speaker-badge {
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.01em;
          padding: 2px 10px;
          border-radius: 999px;
          background: #FFF8EA;
          color: #574B3F;
          border: 1.5px solid #2A231D;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 0 1 auto;
          min-width: 0;
          max-width: 220px;
          box-sizing: border-box;
        }
        .rpg-top-controls {
          pointer-events: auto;
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
          white-space: nowrap;
          gap: 6px;
        }
        .rpg-key-hint {
          font-size: 11px;
          font-weight: 700;
          color: #574B3F;
          background: #FAF1DE;
          border: 2px solid #1E1B18;
          padding: 2.5px 10px;
          border-radius: 999px;
          white-space: nowrap;
          flex-shrink: 0;
          box-shadow: 0 2px 0 #1E1B18;
        }
        .rpg-key-hint kbd {
          font-family: ui-rounded, system-ui, -apple-system, sans-serif;
          font-size: 10.5px;
          color: #1E1B18;
          font-weight: 800;
        }
        .rpg-header-nav-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 30px;
          padding: 0 12px;
          border-radius: 999px;
          border: 2px solid #1E1B18;
          background: #FAF1DE;
          color: #1E1B18;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          box-shadow: 0 2px 0 #1E1B18;
          transition: transform 0.12s ease, background-color 0.12s ease;
        }
        .rpg-header-nav-btn:hover {
          background: #FDE68A;
          transform: translateY(-1px);
        }
        .rpg-close-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 30px;
          border: 2px solid #1E1B18;
          background: #FFFFFF;
          color: #1E1B18;
          font-size: 12px;
          font-weight: 800;
          padding: 0 12px;
          border-radius: 999px;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          box-shadow: 0 2px 0 #1E1B18;
          transition: transform 0.12s ease, background-color 0.12s ease;
        }
        .rpg-close-pill:hover {
          background: #FEE2E2;
          color: #991B1B;
          transform: translateY(-1px);
        }

        /* ====================================================================
           WARM STORYBOOK PANEL HEADER MODE (is-panel-mode / panel-mode)
           ==================================================================== */
        #oasis-rpg-box.is-panel-mode,
        .rpg-dialogue-card.is-panel-mode,
        .rpg-dialogue-card.panel-mode {
          padding: 0;
          gap: 0;
          background: #FFF8EA;
          color: #1E1B18;
          border: 3px solid #1E1B18;
          border-radius: 20px;
          box-shadow: 0 8px 0 #1E1B18, 0 18px 40px rgba(30, 27, 24, 0.28);
          overflow: hidden;
        }
        #oasis-rpg-box.is-panel-mode .rpg-nameplate-bar,
        .rpg-dialogue-card.is-panel-mode .rpg-nameplate-bar {
          position: static;
          top: auto;
          left: auto;
          right: auto;
          height: 50px;
          min-height: 50px;
          flex-shrink: 0;
          padding: 0 16px;
          background: #F4E4C1;
          border-bottom: 2px solid #1E1B18;
          pointer-events: auto;
          gap: 10px;
        }
        #oasis-rpg-box.is-panel-mode .rpg-speaker-plaque,
        .rpg-dialogue-card.is-panel-mode .rpg-speaker-plaque {
          padding: 0;
          background: transparent;
          border: none;
          border-radius: 0;
          box-shadow: none;
          max-width: none;
          flex: 1 1 auto;
          min-width: 0;
          gap: 10px;
        }
        #oasis-rpg-box.is-panel-mode .rpg-header-avatar,
        .rpg-dialogue-card.is-panel-mode .rpg-header-avatar {
          display: inline-flex;
        }
        #oasis-rpg-box.is-panel-mode .rpg-speaker-name,
        .rpg-dialogue-card.is-panel-mode .rpg-speaker-name {
          font-size: 16px;
          font-weight: 900;
          color: #1E1B18;
          text-shadow: none;
        }
        #oasis-rpg-box.is-panel-mode .rpg-speaker-badge,
        .rpg-dialogue-card.is-panel-mode .rpg-speaker-badge {
          background: #FFF8EA;
          color: #574B3F;
          border: 1.5px solid #2A231D;
          font-size: 11.5px;
          font-weight: 700;
          padding: 2px 10px;
          max-width: 220px;
          flex-shrink: 0;
        }
        #oasis-rpg-box.is-panel-mode .rpg-key-hint,
        .rpg-dialogue-card.is-panel-mode .rpg-key-hint {
          display: none;
        }
        #oasis-rpg-box.is-panel-mode .rpg-narrative-row,
        .rpg-dialogue-card.is-panel-mode .rpg-narrative-row,
        #oasis-rpg-box.is-panel-mode .rpg-speech-text,
        #oasis-rpg-box.is-panel-mode .rpg-speech-box {
          display: none;
        }
        #oasis-rpg-box.is-panel-mode .rpg-embedded-slot,
        .rpg-dialogue-card.is-panel-mode .rpg-embedded-slot {
          border-top: none;
          padding: 0;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }
        #oasis-rpg-box.is-panel-mode .rpg-slot-host,
        .rpg-dialogue-card.is-panel-mode .rpg-slot-host {
          padding: 14px 18px 18px;
          max-height: calc(min(80vh, calc(100vh - 90px)) - 52px);
          overflow-y: auto;
          overflow-x: hidden;
        }
        #oasis-rpg-root.oasis-rpg-wide-board {
          bottom: 54px !important;
          width: min(980px, 94vw) !important;
          max-width: 980px !important;
          max-height: calc(100vh - 104px) !important;
        }
        #oasis-rpg-box.oasis-rpg-wide-board {
          width: 100% !important;
          max-width: 980px !important;
          max-height: calc(100vh - 104px) !important;
        }
        #oasis-rpg-box.oasis-rpg-wide-board .rpg-narrative-row,
        #oasis-rpg-box.oasis-rpg-wide-board .rpg-speech-text,
        #oasis-rpg-box.oasis-rpg-wide-board .rpg-speech-box {
          display: none !important;
        }
        #oasis-rpg-box.oasis-rpg-wide-board .rpg-slot-host {
          padding: 14px 18px 16px !important;
          max-height: calc(100vh - 160px) !important;
          overflow-y: auto !important;
        }

        /* Warm Cozy NPC Dialogue Body */
        .rpg-narrative-row {
          display: flex;
          align-items: stretch;
          gap: 14px;
          min-height: 82px;
          flex-shrink: 0;
        }
        .rpg-portrait-box {
          width: 80px;
          height: 80px;
          flex-shrink: 0;
          border-radius: 16px;
          background: #F4E4C1;
          border: 2.5px solid #1E1B18;
          box-shadow: 0 3px 0 #1E1B18;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          position: relative;
        }
        .rpg-portrait-img {
          width: 68px;
          height: 68px;
          object-fit: contain;
          image-rendering: auto;
          animation: rpgPortraitBob 3.2s ease-in-out infinite;
        }
        .rpg-portrait-img.is-bust {
          width: 100%;
          height: 100%;
          object-fit: cover;
          image-rendering: auto;
          animation: none;
        }
        .rpg-portrait-img.is-elder-sprite {
          width: 94%;
          height: 94%;
          object-fit: contain;
          background: radial-gradient(circle at 50% 42%, #FEF3C7 0%, #D1FAE5 68%, #A7F3D0 100%);
          border-radius: 12px;
          image-rendering: auto;
          animation: none;
        }
        #oasis-rpg-box.has-ai-chat-dock.is-panel-mode .rpg-slot-host,
        .rpg-dialogue-card.has-ai-chat-dock.is-panel-mode .rpg-slot-host {
          max-height: calc(min(82vh, calc(100vh - 82px)) - 196px);
        }
        .rpg-ai-chat-dock {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 9px 16px 12px;
          background: #FAF1DE;
          border-top: 2px dashed rgba(30, 27, 24, 0.28);
          flex-shrink: 0;
        }
        .rpg-ai-chat-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 6px;
        }
        .rpg-ai-chat-title {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          font-weight: 900;
          color: #1E1B18;
        }
        .rpg-ai-online-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 1.5px 8px;
          border-radius: 999px;
          background: #DCFCE7;
          border: 1.5px solid #166534;
          color: #14532D;
          font-size: 10.5px;
          font-weight: 900;
        }
        .rpg-ai-chips {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 5px;
        }
        .rpg-ai-qchip {
          appearance: none;
          border: 1.5px solid #1E1B18;
          border-radius: 999px;
          padding: 2px 9px;
          font-size: 11px;
          font-weight: 800;
          background: #FFFDF7;
          color: #44403C;
          cursor: pointer;
          box-shadow: 0 1.5px 0 #1E1B18;
        }
        .rpg-ai-qchip:hover {
          background: #FDE68A;
          color: #1E1B18;
        }
        .rpg-ai-thread {
          display: flex;
          flex-direction: column;
          gap: 6px;
          max-height: 158px;
          overflow-y: auto;
          padding: 7px 10px;
          border-radius: 11px;
          background: #FFFDF7;
          border: 1.8px solid #1E1B18;
        }
        .rpg-ai-msg-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 6px;
        }
        .rpg-ai-act-btn {
          appearance: none;
          border: 1.8px solid #1E1B18;
          border-radius: 999px;
          padding: 3px 11px;
          font-size: 11.5px;
          font-weight: 900;
          cursor: pointer;
          background: #FDE047;
          color: #1E1B18;
          box-shadow: 0 1.5px 0 #1E1B18;
          transition: transform 0.08s ease, background 0.12s ease;
        }
        .rpg-ai-act-btn:hover {
          transform: translateY(-1px);
          background: #FACC15;
        }
        .rpg-ai-act-btn.nav {
          background: #DCFCE7;
          color: #14532D;
          border-color: #166534;
        }
        .rpg-ai-act-btn.studio {
          background: #EDE9FE;
          color: #4C1D95;
          border-color: #5B21B6;
        }
        .rpg-ai-act-btn.accel {
          background: #FEF08A;
          color: #713F12;
        }
        .rpg-ai-act-btn.equip {
          background: #DBEAFE;
          color: #1E3A8A;
        }
        .rpg-ai-act-btn.pet {
          background: #DCFCE7;
          color: #065F46;
        }
        .rpg-ai-msg {
          font-size: 12.5px;
          line-height: 1.48;
          padding: 4px 8px;
          border-radius: 9px;
          word-break: break-word;
        }
        .rpg-ai-msg.user {
          align-self: flex-end;
          background: #FEF08A;
          border: 1.5px solid #1E1B18;
          color: #1E1B18;
          font-weight: 700;
          max-width: 86%;
        }
        .rpg-ai-msg.npc {
          align-self: flex-start;
          background: #ECFDF5;
          border: 1.5px solid #0F766E;
          color: #134E4A;
          font-weight: 700;
          max-width: 92%;
        }
        .rpg-ai-msg.blocked {
          align-self: flex-start;
          background: #FEE2E2;
          border: 1.5px solid #991B1B;
          color: #7F1D1D;
          font-weight: 800;
          max-width: 92%;
        }
        .rpg-ai-bar {
          display: flex;
          align-items: center;
          gap: 7px;
        }
        .rpg-ai-inp {
          flex: 1;
          min-width: 0;
          height: 33px;
          padding: 0 11px;
          border-radius: 10px;
          border: 2px solid #1E1B18;
          background: #FFFDF7;
          color: #1E1B18;
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          box-sizing: border-box;
        }
        .rpg-ai-inp:focus {
          outline: none;
          background: #FFFFFF;
          box-shadow: 0 0 0 2px #F59E0B;
        }
        .rpg-ai-send {
          appearance: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 33px;
          padding: 0 13px;
          border-radius: 10px;
          border: 2px solid #1E1B18;
          background: #FDE047;
          color: #1E1B18;
          font-size: 12.5px;
          font-weight: 900;
          line-height: 1;
          cursor: pointer;
          box-shadow: 0 2px 0 #1E1B18;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .rpg-ai-send:disabled {
          opacity: 0.65;
          cursor: wait;
        }
        .rpg-cozy-svg {
          width: 100%;
          height: 100%;
          display: block;
          animation: rpgPortraitBob 3.2s ease-in-out infinite;
        }
        .rpg-portrait-emoji {
          font-size: 36px;
          line-height: 1;
          animation: rpgPortraitBob 2.8s ease-in-out infinite;
        }
        @keyframes rpgPortraitBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2px); }
        }

        .rpg-speech-col {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 9px;
        }
        .rpg-speech-text,
        .rpg-speech-box {
          font-size: 15px;
          font-weight: 600;
          line-height: 1.6;
          color: #1E1B18;
          letter-spacing: 0.01em;
          cursor: pointer;
          padding: 4px 4px 0 0;
          min-height: 38px;
        }
        .rpg-next-caret {
          display: inline-block;
          margin-left: 6px;
          color: #D97706;
          font-size: 11px;
          animation: rpgCaretBounce 0.75s ease-in-out infinite;
        }
        @keyframes rpgCaretBounce {
          0%, 100% { transform: translateY(0); opacity: 0.95; }
          50% { transform: translateY(3px); opacity: 0.45; }
        }

        .rpg-choices-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .rpg-choice-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6.5px 13px;
          border-radius: 12px;
          background: #FAF1DE;
          border: 2px solid #1E1B18;
          box-shadow: 0 3px 0 #1E1B18;
          color: #1E1B18;
          font-size: 13.5px;
          font-weight: 800;
          letter-spacing: 0.01em;
          cursor: pointer;
          transition: background-color 0.14s ease, transform 0.12s ease, box-shadow 0.12s ease;
          text-align: left;
          max-width: 100%;
        }
        .rpg-choice-btn:hover,
        .rpg-choice-btn.active-choice {
          background: #FDE68A;
          color: #1E1B18;
          transform: translateY(-1px);
          box-shadow: 0 4px 0 #1E1B18;
        }
        .rpg-choice-btn:active {
          transform: translateY(2px);
          box-shadow: 0 1px 0 #1E1B18;
        }
        .rpg-choice-btn.variant-magic {
          background: #EDE9FE;
          border-color: #1E1B18;
          color: #3B0764;
        }
        .rpg-choice-btn.variant-magic:hover {
          background: #DDD6FE;
        }
        .rpg-choice-btn.variant-emerald {
          background: #16A34A;
          border-color: #1E1B18;
          color: #FFFFFF;
        }
        .rpg-choice-btn.variant-emerald:hover {
          background: #15803D;
          color: #FFFFFF;
        }
        .rpg-choice-btn.variant-amber {
          background: #F59E0B;
          border-color: #1E1B18;
          color: #1E1B18;
        }
        .rpg-choice-btn.variant-amber:hover {
          background: #D97706;
          color: #FFFFFF;
        }
        .rpg-choice-btn.variant-leave {
          background: #FFFFFF;
          border-color: #2A231D;
          color: #574B3F;
        }
        .rpg-choice-key {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 20px;
          padding: 0 5px;
          border-radius: 999px;
          background: #1E1B18;
          border: 1px solid #1E1B18;
          color: #FFF8EA;
          font-family: ui-rounded, system-ui, -apple-system, sans-serif;
          font-size: 10.5px;
          font-weight: 800;
          flex-shrink: 0;
        }
        .rpg-choice-sub {
          font-size: 11px;
          font-weight: 700;
          color: #574B3F;
        }
        .rpg-choice-btn.variant-emerald .rpg-choice-sub {
          color: #DCFCE7;
        }

        .rpg-embedded-slot {
          display: none;
          box-sizing: border-box;
          border-top: 2px solid #1E1B18;
          padding-top: 10px;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;
        }
        .rpg-embedded-slot.visible {
          display: flex;
          flex-direction: column;
        }
        .rpg-slot-host {
          width: 100%;
          display: block;
          min-width: 0;
          min-height: 0;
          box-sizing: border-box;
          padding: 14px 18px 18px;
          max-height: calc(min(80vh, calc(100vh - 90px)) - 52px);
          overflow-y: auto;
          overflow-x: hidden;
          overscroll-behavior: contain;
          scrollbar-width: thin;
          scrollbar-color: rgba(42, 35, 29, 0.34) transparent;
        }
        .rpg-slot-host::-webkit-scrollbar,
        .rpg-choices-grid::-webkit-scrollbar { width: 6px; height: 6px; }
        .rpg-slot-host::-webkit-scrollbar-track,
        .rpg-choices-grid::-webkit-scrollbar-track { background: transparent; }
        .rpg-slot-host::-webkit-scrollbar-thumb,
        .rpg-choices-grid::-webkit-scrollbar-thumb { background: rgba(42, 35, 29, 0.32); border-radius: 99px; }
        .rpg-slot-host::-webkit-scrollbar-thumb:hover,
        .rpg-choices-grid::-webkit-scrollbar-thumb:hover { background: rgba(42, 35, 29, 0.56); }

        /* Warm Storybook Internal Panel Primitives */
        .rpg-mini-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
          gap: 10px;
        }
        .rpg-slot-card {
          background: #FFFFFF;
          border: 2px solid #2A231D;
          border-radius: 14px;
          padding: 12px 14px;
          color: #1E1B18;
          box-shadow: 0 3px 0 rgba(30, 27, 24, 0.12);
        }
        .rpg-slot-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .rpg-fortune-slip {
          background: #FEF3C7;
          border: 2px solid #1E1B18;
          border-radius: 14px;
          padding: 12px 14px;
          color: #1E1B18;
          box-shadow: 0 3px 0 #1E1B18;
        }
        .rpg-note-preview {
          margin: 8px 0 0;
          padding: 10px 12px;
          background: #ECFDF5;
          border: 2px solid #166534;
          border-radius: 12px;
          color: #14532D;
          font-size: 12.5px;
          line-height: 1.54;
        }
        .rpg-friend-banner {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          padding: 10px 12px;
          border-radius: 12px;
          background: #F5EBD6;
          border: 2px solid #2A231D;
          color: #1E1B18;
          font-size: 12.5px;
          margin-bottom: 8px;
        }
        .rpg-friend-chat-box {
          background: #FFFFFF;
          border: 2px solid #2A231D;
          border-radius: 12px;
          padding: 10px 12px;
          max-height: 175px;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .rpg-fmsg {
          padding: 7px 11px;
          font-size: 13px;
          line-height: 1.48;
          max-width: 88%;
          word-break: break-word;
        }
        .rpg-fmsg.them {
          align-self: flex-start;
          border-radius: 12px 12px 12px 4px;
          background: #F5EBD6;
          border: 1.5px solid #2A231D;
          color: #1E1B18;
        }
        .rpg-fmsg.me {
          align-self: flex-end;
          border-radius: 12px 12px 4px 12px;
          background: #DCFCE7;
          border: 1.5px solid #166534;
          color: #14532D;
        }
        .rpg-chip-row {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          margin: 7px 0;
        }
        .rpg-topic-chip {
          border: 2px solid #2A231D;
          background: #FAF1DE;
          color: #1E1B18;
          font-size: 11.5px;
          font-weight: 700;
          padding: 4px 11px;
          border-radius: 999px;
          cursor: pointer;
          box-shadow: 0 2px 0 #1E1B18;
          transition: background-color 0.14s ease, transform 0.12s ease;
        }
        .rpg-topic-chip:hover {
          background: #FDE68A;
          transform: translateY(-1px);
        }

        /* Warm Parchment Segmented Tab Bar */
        .rpg-dept-pill-bar {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 10px;
          padding: 7px 10px;
          border-radius: 14px;
          background: #F5EBD6;
          border: 2px solid #2A231D;
        }
        .rpg-dept-pill {
          border: 2px solid #1E1B18;
          background: #FAF1DE;
          color: #1E1B18;
          font-size: 12px;
          font-weight: 800;
          padding: 4.5px 12px;
          border-radius: 999px;
          cursor: pointer;
          box-shadow: 0 2px 0 #1E1B18;
          transition: background-color 0.14s ease, transform 0.12s ease;
        }
        .rpg-dept-pill:hover {
          background: #FDE68A;
          transform: translateY(-1px);
        }
        .rpg-dept-pill.active {
          background: #1E1B18;
          border-color: #1E1B18;
          color: #FFF8EA;
          box-shadow: 0 2px 0 #574B3F;
        }

        .rpg-imprint-banner {
          padding: 9px 12px;
          border-radius: 12px;
          background: #F5EBD6;
          border: 2px solid #2A231D;
          color: #1E1B18;
          font-size: 12.5px;
          line-height: 1.5;
          margin-bottom: 10px;
        }
        .rpg-iagent-log-card {
          padding: 10px 12px;
          border-radius: 12px;
          background: #FFFFFF;
          border: 2px solid #2A231D;
          color: #1E1B18;
          margin-bottom: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }
        .rpg-iagent-trace {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          color: #1E1B18;
          background: #F5EBD6;
          border: 1.5px solid #2A231D;
          border-radius: 7px;
          padding: 2px 7px;
          line-height: 1.4;
          white-space: nowrap;
        }
        .rpg-skill-fix-box {
          padding: 10px 12px;
          border-radius: 12px;
          background: #FFFFFF;
          border: 2px solid #2A231D;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .rpg-boss-shield-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 10px;
        }
        .rpg-boss-shield {
          position: relative;
          background: #FFFFFF;
          border: 2px solid #2A231D;
          border-radius: 12px;
          padding: 11px 12px;
          transition: transform 0.22s ease, border-color 0.22s ease, background-color 0.22s ease;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 6px;
        }
        .rpg-boss-shield.shattering {
          animation: rpgShieldShatter 0.52s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .rpg-boss-shield.shattered {
          background: #DCFCE7;
          border-color: #16A34A;
        }
        @keyframes rpgShieldShatter {
          0%   { transform: scale(1); }
          25%  { transform: scale(1.03); border-color: #D97706; }
          55%  { transform: scale(0.98); border-color: #16A34A; }
          100% { transform: scale(1); }
        }
        .rpg-victory-banner {
          padding: 9px 12px;
          border-radius: 12px;
          background: #DCFCE7;
          border: 2px solid #16A34A;
          color: #14532D;
          font-size: 13px;
          font-weight: 800;
          text-align: center;
          margin-bottom: 10px;
        }

        /* Warm Parchment Readability Guard for legacy inline light colors inside RPG slot */
        #oasis-rpg-box [style*="color:#fde68a"],
        #oasis-rpg-box [style*="color:#fef08a"],
        #oasis-rpg-box [style*="color:#fef3c7"],
        #oasis-rpg-box [style*="color:#fde047"] { color: #92400E !important; }
        #oasis-rpg-box [style*="color:#a7f3d0"],
        #oasis-rpg-box [style*="color:#6ee7b7"] { color: #166534 !important; }
        #oasis-rpg-box [style*="color:#bae6fd"],
        #oasis-rpg-box [style*="color:#7dd3fc"] { color: #0369A1 !important; }
        #oasis-rpg-box [style*="color:#f8fafc"],
        #oasis-rpg-box [style*="color:#f1f5f9"],
        #oasis-rpg-box [style*="color:#e2e8f0"] { color: #1E1B18 !important; }
        #oasis-rpg-box [style*="color:#cbd5e1"],
        #oasis-rpg-box [style*="color:#94a3b8"] { color: #574B3F !important; }
        #oasis-rpg-box [data-econ-starlight-live="1"] {
          background: #FDE68A !important;
          border: 2px solid #1E1B18 !important;
          color: #1E1B18 !important;
          box-shadow: 0 2px 0 #1E1B18;
        }
        #oasis-rpg-box .rpg-slot-card[style*="background:rgba(8,48,36"] {
          background: #DCFCE7 !important;
          border-color: #16A34A !important;
        }
        #oasis-rpg-box .rpg-slot-card[style*="background:linear-gradient(135deg,rgba(92,52,18"] {
          background: #FEF3C7 !important;
          border-color: #D97706 !important;
        }

        /* Short-Height & Split-Screen Adaptive Guard (1080×680 / 1280×720 — strict minClr >= 25.0px!) */
        @media (max-height: 780px) {
          #oasis-rpg-root {
            bottom: 10px;
            width: min(920px, calc(100vw - 24px));
            max-height: min(76vh, calc(100vh - 82px));
          }
          #oasis-rpg-box,
          .rpg-crystal-frame,
          .rpg-dialogue-card {
            padding: 15px 15px 10px;
            gap: 7px;
            border-radius: 16px;
          }
          #oasis-rpg-box.is-panel-mode,
          .rpg-dialogue-card.is-panel-mode {
            padding: 0;
            gap: 0;
          }
          .rpg-nameplate-bar {
            top: -13px;
            left: 16px;
            right: 16px;
          }
          .rpg-narrative-row {
            min-height: 62px;
            gap: 11px;
          }
          .rpg-portrait-box {
            width: 62px;
            height: 62px;
            border-radius: 14px;
          }
          .rpg-portrait-img {
            width: 54px;
            height: 54px;
          }
          .rpg-speech-col {
            gap: 6px;
          }
          .rpg-speech-text,
          .rpg-speech-box {
            font-size: 13.5px;
            line-height: 1.46;
            min-height: 22px;
          }
          .rpg-choices-grid {
            gap: 5px;
            max-height: 88px;
            overflow-y: auto;
            padding-right: 3px;
          }
          .rpg-choice-btn {
            padding: 4px 10px;
            font-size: 12px;
            border-radius: 10px;
          }
          .rpg-friend-chat-box {
            max-height: 126px;
          }
          #oasis-rpg-box.is-panel-mode .rpg-slot-host,
          .rpg-dialogue-card.is-panel-mode .rpg-slot-host {
            padding: 12px 16px 16px;
            max-height: calc(min(76vh, calc(100vh - 82px)) - 46px);
          }
          #oasis-rpg-root.oasis-rpg-wide-board {
            bottom: 58px !important;
            width: min(980px, 95vw) !important;
            max-width: 980px !important;
            max-height: calc(100vh - 116px) !important;
          }
          #oasis-rpg-box.oasis-rpg-wide-board {
            max-height: calc(100vh - 116px) !important;
          }
          #oasis-rpg-box.oasis-rpg-wide-board .rpg-slot-host {
            max-height: calc(100vh - 164px) !important;
            overflow-y: auto !important;
          }
        }

        @media (max-width: 820px) {
          .rpg-key-hint { display: none; }
          .rpg-speaker-plaque { max-width: calc(100% - 120px); }
          .rpg-portrait-box { width: 60px; height: 60px; border-radius: 13px; }
          .rpg-boss-shield-grid { grid-template-columns: minmax(0, 1fr); }
          #oasis-rpg-root { bottom: 46px; width: calc(100vw - 16px); max-height: calc(100vh - 96px); }
        }
      `;
      document.head.appendChild(style);
    }

    let vignette = document.getElementById('oasis-rpg-vignette');
    if (!vignette) {
      vignette = document.createElement('div');
      vignette.id = 'oasis-rpg-vignette';
      document.body.appendChild(vignette);
    }

    let root = document.getElementById('oasis-rpg-root');
    if (!root) {
      root = document.createElement('section');
      root.id = 'oasis-rpg-root';
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'false');
      root.setAttribute('aria-label', '绿洲互动对话');
      root.innerHTML = `
        <div class="rpg-crystal-frame rpg-dialogue-card" id="oasis-rpg-box">
          <span class="rpg-corner tl"></span>
          <span class="rpg-corner tr"></span>
          <span class="rpg-corner bl"></span>
          <span class="rpg-corner br"></span>

          <div class="rpg-nameplate-bar" id="oasis-rpg-header">
            <div class="rpg-speaker-plaque">
              <div class="rpg-header-avatar" id="oasis-rpg-header-avatar" aria-hidden="true"></div>
              <span class="rpg-speaker-name" id="oasis-rpg-speaker">绿洲伙伴</span>
              <span class="rpg-speaker-badge" id="oasis-rpg-badge" style="display:none"></span>
            </div>
            <div class="rpg-top-controls" id="oasis-rpg-top-controls">
              <span class="rpg-key-hint"><kbd>1-9</kbd> 选话 · <kbd>Space</kbd> 速读 · <kbd>Esc</kbd> 走开</span>
              <button type="button" class="rpg-header-nav-btn" id="oasis-rpg-header-action" style="display:none"></button>
              <button type="button" class="rpg-close-pill" id="oasis-rpg-close-btn">先走一步 [Esc]</button>
            </div>
          </div>

          <div class="rpg-narrative-row" id="oasis-rpg-narrative-row">
            <div class="rpg-portrait-box" id="oasis-rpg-portrait"></div>
            <div class="rpg-speech-col">
              <div class="rpg-speech-text rpg-speech-box" id="oasis-rpg-speech" title="点一下或按空格马上显示整句话"></div>
              <div class="rpg-choices-grid" id="oasis-rpg-choices"></div>
            </div>
          </div>

          <div class="rpg-embedded-slot" id="oasis-rpg-slot"></div>
          <div class="rpg-ai-chat-dock" id="oasis-rpg-ai-chat-dock" style="display:none"></div>
        </div>
      `;
      document.body.appendChild(root);

      if (typeof root.querySelector === 'function') {
        const closeBtn = root.querySelector('#oasis-rpg-close-btn');
        if (closeBtn) closeBtn.addEventListener('click', () => close('button'));

        const headerActionBtn = root.querySelector('#oasis-rpg-header-action');
        if (headerActionBtn) {
          headerActionBtn.addEventListener('click', () => {
            if (typeof activeHeaderAction === 'function') {
              playSfx('choice');
              const res = activeHeaderAction(publicApi);
              if (res === 'close') close('header_action');
            }
          });
        }

        const speechEl = root.querySelector('#oasis-rpg-speech');
        if (speechEl) speechEl.addEventListener('click', () => advanceOrFinishLine());

        // Bubble-phase keyboard shield: runs AFTER child <input>/<textarea> Enter-to-send handlers
        // while keeping typing/IME keys from leaking out to window game hotkeys (WASD/E/C/H/P/B).
        root.addEventListener('keydown', (e) => {
          if (isOpen() && (isInputFocused() || isEditableDomTarget(e.target) || e.isComposing || e.keyCode === 229)) {
            e.stopPropagation();
          }
        });
        root.addEventListener('keypress', (e) => {
          if (isOpen() && (isInputFocused() || isEditableDomTarget(e.target) || e.isComposing)) {
            e.stopPropagation();
          }
        });
      }
    }

    return { vignette, root };
  }

  // --------------------------------------------------------------------------
  // 5. DIALOGUE ENGINE CORE, TYPEWRITER & WALK-AWAY CLOSE
  // --------------------------------------------------------------------------
  let activeSpec = null;
  let activeEntity = null;
  let openedAtMs = 0;
  let lineQueue = [];
  let lineIndex = 0;
  let fullCurrentLine = '';
  let typedLength = 0;
  let typingTimer = null;
  let activeChoices = [];
  let activeHeaderAction = null;
  let panelModeActive = false;

  function isPanelModeActive() {
    return Boolean(panelModeActive);
  }

  function sanitizePanelBadge(raw, isPanel) {
    const clean = safeText(raw, '').trim();
    if (!clean) return '';
    if (!isPanel) {
      return clean.length > 36 ? `${clean.slice(0, 34)}…` : clean;
    }
    // Enforce strictly at most 1 concise pill in panel mode (NO 5-part pipe/dot strings!)
    const parts = clean.split(/\s*(?:·|\||•|｜)\s*/).map(s => s.trim()).filter(Boolean);
    const primary = parts[0] || clean;
    return primary.length > 24 ? `${primary.slice(0, 22)}…` : primary;
  }

  function resolveHeaderAction(spec) {
    if (!spec || spec.headerAction === false || spec.headerAction === null) return null;
    if (spec.headerAction && spec.headerAction.label && typeof spec.headerAction.action === 'function') {
      return spec.headerAction;
    }
    const list = Array.isArray(spec.choices) ? spec.choices : [];
    const navChoice = list.find(c =>
      c && !c.isLeave && typeof c.action === 'function' &&
      /回大厅|回办公大厅|回本部门|离开/.test(String(c.label || ''))
    );
    if (!navChoice) return null;
    const rawLbl = String(navChoice.label || '').trim();
    const shortLbl = /回办公大厅|回大厅/.test(rawLbl)
      ? '🚪 回大厅'
      : (/回本部门/.test(rawLbl) ? '🏠 回本部门' : (rawLbl.length > 10 ? rawLbl.slice(0, 10) : rawLbl));
    return { label: shortLbl, action: navChoice.action };
  }

  function applyPanelModeState(isPanel, spec) {
    panelModeActive = Boolean(isPanel);
    const effSpec = spec || activeSpec;
    const specIdLow = String(effSpec?.id || '').trim().toLowerCase();
    const isWideBoard = panelModeActive && Boolean(
      effSpec?.wideBoard ||
      specIdLow === 'world_tree' ||
      specIdLow === 'sunlight_board' ||
      specIdLow === 'sanctuary_leader_board' ||
      specIdLow === 'leader_board'
    );
    const rootEl = document.getElementById('oasis-rpg-root');
    const boxEl = document.getElementById('oasis-rpg-box');
    if (rootEl) {
      rootEl.classList.toggle('has-station-slot', panelModeActive);
      rootEl.classList.toggle('is-panel-mode', panelModeActive);
      rootEl.classList.toggle('oasis-rpg-wide-board', isWideBoard);
    }
    if (boxEl) {
      boxEl.classList.toggle('is-panel-mode', panelModeActive);
      boxEl.classList.toggle('panel-mode', panelModeActive);
      boxEl.classList.toggle('oasis-rpg-wide-board', isWideBoard);
    }

    const closeBtnEl = document.getElementById('oasis-rpg-close-btn');
    if (closeBtnEl) {
      closeBtnEl.textContent = panelModeActive
        ? 'Esc 关闭 ✕'
        : String(spec?.closeLabel || activeSpec?.closeLabel || '先走一步 [Esc]');
    }

    const navBtnEl = document.getElementById('oasis-rpg-header-action');
    const resolvedAction = panelModeActive ? resolveHeaderAction(spec || activeSpec) : null;
    activeHeaderAction = resolvedAction ? resolvedAction.action : null;
    if (navBtnEl) {
      if (resolvedAction) {
        navBtnEl.textContent = String(resolvedAction.label);
        navBtnEl.style.display = 'inline-flex';
      } else {
        navBtnEl.textContent = '';
        navBtnEl.style.display = 'none';
      }
    }
  }

  function setDialogueBadgeText(rawBadge, isPanel = panelModeActive) {
    const bEl = document.getElementById('oasis-rpg-badge');
    if (!bEl) return;
    const text = sanitizePanelBadge(rawBadge, isPanel);
    bEl.textContent = text;
    bEl.style.display = text ? 'inline-flex' : 'none';
  }

  function setDialoguePortraitHtml(portrait, fallbackEmoji = '💬') {
    const html = resolvePortraitHtml(portrait, fallbackEmoji);
    const pEl = document.getElementById('oasis-rpg-portrait');
    if (pEl) pEl.innerHTML = html;
    const hAv = document.getElementById('oasis-rpg-header-avatar');
    if (hAv) hAv.innerHTML = html;
  }

  function stopTypewriter() {
    if (typingTimer) {
      clearInterval(typingTimer);
      typingTimer = null;
    }
  }

  function renderSpeechDom(isDone) {
    const speechEl = document.getElementById('oasis-rpg-speech');
    if (!speechEl) return;
    const slice = isDone ? fullCurrentLine : fullCurrentLine.slice(0, typedLength);
    const hasMorePages = lineIndex < lineQueue.length - 1;
    const caret = isDone
      ? (hasMorePages ? '<span class="rpg-next-caret">▼ 下一句</span>' : '<span class="rpg-next-caret">✦</span>')
      : '<span class="rpg-next-caret">▌</span>';
    speechEl.innerHTML = `${esc(slice)}${caret}`;
  }

  function startTypingLine(text) {
    stopTypewriter();
    fullCurrentLine = safeText(text, '');
    typedLength = 0;
    if (!fullCurrentLine.length) {
      renderSpeechDom(true);
      return;
    }
    renderSpeechDom(false);
    let blipStep = 0;
    typingTimer = setInterval(() => {
      typedLength = Math.min(fullCurrentLine.length, typedLength + 2);
      blipStep += 1;
      if (blipStep % 3 === 1) playSfx('type');
      if (typedLength >= fullCurrentLine.length) {
        stopTypewriter();
        renderSpeechDom(true);
      } else {
        renderSpeechDom(false);
      }
    }, 18);
  }

  function advanceOrFinishLine() {
    if (!isOpen()) return false;
    if (typingTimer) {
      stopTypewriter();
      typedLength = fullCurrentLine.length;
      renderSpeechDom(true);
      return true;
    }
    if (lineIndex < lineQueue.length - 1) {
      lineIndex += 1;
      startTypingLine(lineQueue[lineIndex]);
      return true;
    }
    return false;
  }

  function applyMoodTheme(mood) {
    const dom = ensureStylesAndDom();
    if (!dom) return;
    const theme = MOOD_THEMES[mood] || MOOD_THEMES.gold;
    dom.root.style.setProperty('--rpg-accent', theme.accent);
    dom.root.style.setProperty('--rpg-border', theme.border);
    dom.root.style.setProperty('--rpg-plaque', theme.plaqueBg);
    dom.root.style.setProperty('--rpg-glow', theme.glow);
    dom.root.style.setProperty('--rpg-bg', theme.bg);
  }

  function renderChoices(choicesInput, hideDefaultLeave) {
    const box = document.getElementById('oasis-rpg-choices');
    if (!box) return;
    const list = Array.isArray(choicesInput) ? choicesInput.slice() : [];
    const hasLeave = list.some(c => c && (c.variant === 'leave' || c.isLeave));
    if (!hideDefaultLeave && !hasLeave) {
      const uiL = RPG_TREE_I18N[getRpgLang()] || RPG_TREE_I18N.zh;
      list.push({
        key: 'Esc',
        label: uiL.leaveDefault,
        variant: 'leave',
        isLeave: true,
        action: () => close('leave_choice'),
      });
    }

    let autoNum = 1;
    const usedKeys = new Set();
    activeChoices = list.map(c => {
      const copy = Object.assign({}, c);
      if (!copy.key || (!copy.isLeave && usedKeys.has(String(copy.key)))) {
        while (usedKeys.has(String(autoNum))) autoNum++;
        copy.key = copy.isLeave ? 'Esc' : String(autoNum++);
      } else if (/^\d+$/.test(String(copy.key))) {
        autoNum = Math.max(autoNum, Number(copy.key) + 1);
      }
      usedKeys.add(String(copy.key));
      return copy;
    });

    box.innerHTML = activeChoices.map((c, idx) => {
      const vCls = c.variant ? `variant-${esc(c.variant)}` : '';
      const sub = c.sublabel ? ` <span class="rpg-choice-sub">(${esc(trRpgRuntime(c.sublabel))})</span>` : '';
      return `
        <button type="button" class="rpg-choice-btn ${vCls}" data-choice-idx="${idx}">
          <span class="rpg-choice-key">${esc(c.key)}</span>
          <span>${esc(trRpgRuntime(c.label))}${sub}</span>
        </button>
      `;
    }).join('');

    box.querySelectorAll('.rpg-choice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-choice-idx'));
        triggerChoiceByIndex(idx);
      });
    });
  }

  function triggerChoiceByIndex(idx) {
    const ch = activeChoices[idx];
    if (!ch) return;
    playSfx(ch.isLeave ? 'choice' : 'coin');
    if (typeof ch.action === 'function') {
      const res = ch.action(publicApi);
      if (res === 'close') close('choice_action');
    } else if (ch.isLeave) {
      close('leave_choice');
    }
  }

  // Physical DOM Slot Isolation (#GM-01): Every mount creates a fresh `.rpg-slot-host`
  // and detaches previous hosts (`el.isConnected === false`, `dataset.mountOwner = 'detached'`)
  // so background timers/events from earlier NPC modules can NEVER overwrite a newer dialogue!
  let slotMountGeneration = 0;

  function detachSlotHosts(slotEl) {
    slotMountGeneration += 1;
    if (!slotEl) return;
    const subNodes = slotEl.querySelectorAll('*');
    for (let i = 0; i < subNodes.length; i++) {
      if (subNodes[i].dataset) {
        subNodes[i].dataset.mountOwner = 'detached';
        subNodes[i].dataset.rpgDetached = '1';
      }
    }
    while (slotEl.firstChild) {
      const child = slotEl.firstChild;
      if (child.dataset) {
        child.dataset.mountOwner = 'detached';
        child.dataset.rpgDetached = '1';
      }
      slotEl.removeChild(child);
    }
    slotEl.innerHTML = '';
  }

  function updatePanel(customPanelHtml, mountCallback) {
    ensureStylesAndDom();
    const slotEl = document.getElementById('oasis-rpg-slot');
    if (!slotEl) return;

    detachSlotHosts(slotEl);

    const hasHtml = customPanelHtml !== undefined && customPanelHtml !== null && customPanelHtml !== false;
    const hasMount = typeof mountCallback === 'function';
    const nextIsPanel = Boolean(hasHtml || hasMount);
    applyPanelModeState(nextIsPanel, activeSpec);

    if (!nextIsPanel) {
      slotEl.classList.remove('visible');
      return;
    }

    stopTypewriter();
    slotEl.classList.add('visible');
    const hostEl = document.createElement('div');
    hostEl.className = 'rpg-slot-host';
    hostEl.dataset.rpgMountGen = String(slotMountGeneration);
    if (hasHtml) {
      hostEl.innerHTML = typeof customPanelHtml === 'function' ? customPanelHtml(publicApi) : String(customPanelHtml);
    }
    slotEl.appendChild(hostEl);

    if (hasMount) {
      try {
        mountCallback(hostEl, publicApi);
      } catch (err) {
        console.warn('[OasisDialogue] mountCallback error:', err);
      }
    }
  }

  function say(lines, choices, patchSpec = {}) {
    ensureStylesAndDom();
    if (patchSpec.mood) applyMoodTheme(patchSpec.mood);
    if (patchSpec.speaker) {
      const spEl = document.getElementById('oasis-rpg-speaker');
      if (spEl) spEl.textContent = String(patchSpec.speaker);
    }
    if (patchSpec.headerAction !== undefined && activeSpec) {
      activeSpec.headerAction = patchSpec.headerAction;
    }
    if (patchSpec.customPanelHtml !== undefined || patchSpec.mountCallback !== undefined) {
      updatePanel(patchSpec.customPanelHtml, patchSpec.mountCallback);
    }
    if (patchSpec.titleBadge !== undefined) {
      setDialogueBadgeText(patchSpec.titleBadge, panelModeActive);
    }
    if (patchSpec.portrait) {
      setDialoguePortraitHtml(patchSpec.portrait, patchSpec.fallbackEmoji || activeSpec?.fallbackEmoji || '💬');
    }

    const arr = Array.isArray(lines)
      ? lines.map(item => safeText(item, '')).filter(Boolean)
      : [safeText(lines, '')].filter(Boolean);
    lineQueue = arr.length ? arr : ['……'];
    lineIndex = 0;

    if (panelModeActive) {
      stopTypewriter();
      fullCurrentLine = safeText(lineQueue[0], '');
      typedLength = fullCurrentLine.length;
      renderSpeechDom(true);
      if (fullCurrentLine) notifyWhisper(fullCurrentLine);
    } else {
      startTypingLine(lineQueue[0]);
    }

    if (choices !== undefined) {
      renderChoices(choices, Boolean(patchSpec.hideDefaultLeave ?? activeSpec?.hideDefaultLeave ?? panelModeActive));
    }
  }

  // =========================================================================
  // v33.0 Universal NPC Live AI Chat Dock (`💬 与 TA 自由对话（AI 实时在线）`)
  // Covers: 小绿 (xiaodu), 老墨 (merchant), 可可 (coco), 鲁班 (luban),
  //         维克多 (gallery_curator), 看门大鹅 (neighbor_goose), 工位同事, 自制灵宠
  // =========================================================================
  const npcAiChatHistories = new Map();
  let isNpcAiComposing = false;
  let npcAiDockBusy = false;

  function resolveNpcAiDockMeta(spec, entity) {
    if (!spec || spec.disableAiChatDock) return null;
    const rawId = String(spec.id || entity?.id || '').trim().toLowerCase();
    const rawKind = String(entity?.kind || entity?.type || entity?.npcType || '').trim().toLowerCase();
    const speaker = String(spec.speaker || '').trim();

    // Skip World Tree / BP Whisper wall / Admin / Daily Checkin / Shortcuts
    if (
      rawId === 'world_tree' || rawId === 'bp_healing_temple' ||
      rawId === 'sanctuary_leader_board' || rawId === 'leader_board' ||
      rawId === 'astral_prism' || rawId === 'daily_box' || rawId === 'daily_goals' ||
      rawId === 'achievements' || rawId === 'holo_console' || rawId === 'friends_directory' ||
      rawId === 'self_avatar' || rawId === 'my_desk'
    ) {
      return null;
    }

    // If Coworker Friend Mode B already mounted #rpg-friend-chat-inp inside #oasis-rpg-slot, avoid duplicate bar
    if (typeof document !== 'undefined' && document.getElementById('rpg-friend-chat-inp')) {
      return null;
    }

    const lang = getRpgLang();
    const trDock = (zh, en, ja) => (lang === 'en' ? en : (lang === 'ja' ? ja : zh));

    // 1. 小绿 (`xiaodu` / `pet_guide`)
    if (rawId === 'pet_guide' || rawKind === 'xiaodu' || rawKind === 'pet_guide' || speaker.includes('小绿')) {
      return {
        key: 'xiaodu',
        npcId: 'xiaodu',
        npcName: trDock('小绿', 'Xiaodu', 'シャオドゥ'),
        personaPrompt: '你是绿洲工区大厅向导柯基犬「小绿」，热情摇尾巴、俏皮贴心，熟悉四大国家工区、星光抽卡大厅（直抽东方瑞兽/治愈萌兽/星灵奇幻/赛博机甲多品类SSR灵宠与限定华服）、星光商店（兑换实物好礼与宠物自制券）、四国后花园匿名朋友圈与唱片机、世界树匿名BP对话、以及按 BizDriver/Architect/ProdBuilder 三大角色×四国主题分区的匿名 Skill 菜园广场。',
        quickChips: [
          trDock('🌱 你能带我去我的菜园吗？', '🌱 Take me to my garden?', '🌱 マイ菜園へ連れて行って！'),
          trDock('🕶️ 我想做个终结者', '🕶️ Make me a Terminator', '🕶️ ターミネーターを作って'),
          trDock('🎰 星光抽卡大厅在哪？', '🎰 Where is Gacha Hall?', '🎰 ガチャ聖殿はどこ？'),
        ],
      };
    }

    // 2. 老墨 (`merchant` / `wandering_merchant`)
    if (rawId === 'wandering_merchant' || rawKind === 'merchant' || rawKind === 'wandering_merchant' || rawKind === 'bazaar_merchant' || speaker.includes('老墨')) {
      return {
        key: 'merchant',
        npcId: 'merchant',
        npcName: trDock('掌柜老墨', 'Boss Mo', '店主モウ'),
        personaPrompt: '你是游走商人「老墨」，牵着骆驼联通 BizDriver / Architect / ProdBuilder 三大匿名角色 × 四国主题 Skill 菜园，豪爽幽默、精通AI实战工具鉴定、防呆兜底与跨区建材互换。',
        quickChips: [
          trDock('📦 什么样的Skill最抢手？', '📦 Best Skill tips?', '📦 人気のスキルは？'),
          trDock('💎 怎么攒紫水晶最快？', '💎 Fast amethyst tips?', '💎 紫水晶の集め方は？'),
          trDock('🐪 讲个跨部门串门趣闻', '🐪 Fun caravan story!', '🐪 部門巡りの面白い話！'),
        ],
      };
    }

    // 3. 可可 (`coco` / `wardrobe_stylist`)
    if (rawId === 'wardrobe_stylist' || rawKind === 'coco' || rawKind === 'wardrobe_stylist' || rawKind === 'stylist' || speaker.includes('可可')) {
      return {
        key: 'coco',
        npcId: 'coco',
        npcName: trDock('穿搭主理人·可可', 'Stylist Coco', 'スタイリスト・ココ'),
        personaPrompt: '你是绿洲穿搭主理人兔子设计师「可可」，甜美俏皮、审美在线，熟悉108套日常潮服与星光心愿馆的4套5★高定礼服（晨曦天鹅绒·流光羽翼礼服、极夜星河·织金披风礼装、云海青莲·御剑雅韵礼装、极光流影·轻机能套装）以及十二生肖萌系形象。',
        quickChips: [
          trDock('👑 哪套SSR传说装最拉风？', '👑 Flashiest SSR outfit?', '👑 一番人気のSSR衣装は？'),
          trDock('🎨 推荐一套今日好运穿搭', '🎨 Lucky outfit today?', '🎨 今日のラッキーコーデは？'),
        ],
      };
    }

    // 4. 鲁班 (`luban` / `workshop_carpenter`)
    if (rawId === 'workshop_carpenter' || rawKind === 'luban' || rawKind === 'carpenter' || speaker.includes('鲁班')) {
      return {
        key: 'luban',
        npcId: 'luban',
        npcName: trDock('匠师鲁班', 'Master Luban', '棟梁ルバン'),
        personaPrompt: '你是水獭匠师管家「鲁班」，踏实热心、精于计算，负责本部门Skill基地工坊建造升级、木头绿叶调配与灵宠护园防线规划。',
        quickChips: [
          trDock('📐 新手优先升级哪座工坊？', '📐 Which workshop first?', '📐 どの工房から建てる？'),
          trDock('🛡️ 怎么防隔壁来偷Skill？', '🛡️ Guard Skill plots?', '🛡️ スキル畑を守るコツは？'),
        ],
      };
    }

    // 5. 维克多 (`gallery_curator` / `gallery_frame`)
    if (rawId === 'gallery_curator' || rawId === 'gallery_frame' || rawKind === 'gallery_curator' || rawKind === 'curator' || speaker.includes('维克多')) {
      return {
        key: 'gallery_curator',
        npcId: 'gallery_curator',
        npcName: trDock('鉴赏官·维克多', 'Curator Victor', '案内員ビクター'),
        personaPrompt: '你是GBU Top Skill殿堂的银狐首席鉴赏官「维克多」，戴着单片眼镜，优雅睿智而幽默，负责策展技术架构馆、产品创造馆与业务增长馆三大拱门展厅的顶尖实战Skill。',
        quickChips: [
          trDock('🏛️ 三大拱门展馆怎么逛？', '🏛️ Tour the 3 wings?', '🏛️ 3つの展示館の見どころは？'),
          trDock('🏆 什么样的作品能上Top榜？', '🏆 How to rank Top 1?', '🏆 トップ入りの秘訣は？'),
        ],
      };
    }

    // 6. 看门大鹅 (`neighbor_goose` / `neighbor_*` / `goose`)
    if (
      rawKind === 'neighbor_goose' || rawKind === 'goose' || rawKind === 'neighbor_plot' ||
      (rawId.startsWith('neighbor_') && rawId !== 'neighbor_signpost' && !rawId.startsWith('neighbor_distiller') && rawId !== 'neighbor_note_board') ||
      speaker.includes('迎宾鹅') || speaker.includes('看门鹅') || speaker.includes('大鹅')
    ) {
      const deptMeta = getActiveNeighborDeptMeta(entity || {});
      const gName = deptMeta?.gooseName || '毫秒必争';
      return {
        key: 'neighbor_goose_' + (deptMeta?.id || 'default'),
        npcId: 'neighbor_goose',
        npcName: trDock(`看门大鹅·${gName}`, `Guardian Goose · ${gName}`, `番ガチョウ・${gName}`),
        personaPrompt: `你是【${deptMeta?.deptName || '兄弟部门'}】Skill基地的傲娇看门大白鹅「${gName}」，爱伸长脖子嘎嘎叫护菜，刀子嘴豆腐心，熟悉守园灵宠「警戒/溜达/打盹💤」巡逻规律与灵宠遭遇战切磋规则（打输掉8星光，3级C也能逆袭1级SR）。`,
        quickChips: [
          trDock('🦢 大鹅别啄我，来串门哒！', '🦢 Friendly visit, no honk!', '🦢 遊びに来ただけだよ！'),
          trDock('💤 守园灵宠什么时候打盹？', '💤 When does pet nap?', '💤 守護霊寵はいつ居眠りする？'),
        ],
      };
    }

    // 7. 自制灵宠 (`custom_ai_pet` / `alchemy_anvil`)
    if (
      rawId === 'custom_ai_pet_forge' || rawId === 'alchemy_anvil' ||
      rawKind === 'custom_ai_pet' || rawKind === 'ai_pet' || rawKind === 'forged_pet' || rawKind.startsWith('custom_pet')
    ) {
      const curPet = getState()?.customAiPet || null;
      const petName = (curPet && curPet.name) ? curPet.name : trDock('星芒灵宠', 'Astral Pet', '星芒霊寵');
      const petRarity = (curPet && curPet.rarity) || 'C';
      const petSkill = (curPet && curPet.skillName) || '护园星闪';
      return {
        key: 'custom_pet_' + ((curPet && curPet.id) || 'forge'),
        npcId: (curPet && curPet.id) || 'custom_pet',
        npcName: trDock(`灵宠·${petName}`, `Pet · ${petName}`, `霊寵・${petName}`),
        personaPrompt: (curPet && curPet.personaPrompt)
          ? curPet.personaPrompt
          : `你是主人亲手锻造的专属守护灵宠「${petName}」（稀有度 ${petRarity}，招牌技能：${petSkill}），忠诚机敏、元气满满，既能看守本部门Skill基地，也能去隔壁基地参加灵宠切磋战斗。`,
        quickChips: [
          trDock('⚡ 露一手你的招牌绝招！', '⚡ Show your signature skill!', '⚡ 必殺スキルを見せて！'),
          trDock('⚔️ 去隔壁偷菜打得过吗？', '⚔️ Ready for pet battle?', '⚔️ 隣部門との対決はいける？'),
        ],
      };
    }

    // 8. 工位同事 (`coworker` — Stranger Mode A)
    if (rawKind === 'coworker' || rawKind === 'colleague' || rawId.startsWith('cw_') || rawKind.startsWith('desk_')) {
      const cwId = resolveCwId(entity || rawId);
      const profile = getCoworkerProfileSafe(cwId, entity);
      return {
        key: 'coworker_' + cwId,
        npcId: cwId,
        npcName: profile.anonName || profile.alias || trDock('工位同事', 'Desk Colleague', '同僚メンバー'),
        personaPrompt: `你是绿洲工区坐在工位 ${profile.deskCode} 的同事「${profile.anonName || profile.alias}」（角色：${profile.pizzaBadge}），松弛友善、懂梗接地气，喜欢分享AI提效小妙招、下午茶冰美式拉茶与准点下班心得。`,
        quickChips: [
          trDock('🧋 下午点杯冰美式还是拉茶？', '🧋 Iced Americano or Teh-C?', '🧋 午後はコーヒーそれともラテ？'),
          trDock('💻 今天手头活儿顺畅吗？', '💻 How is your sprint going?', '💻 今日の進捗はどう？'),
        ],
      };
    }

    // Bonus NPCs (`kopitiam_bar` / `palace_mall`)
    if (rawId === 'kopitiam_bar' || rawKind === 'kopitiam_bar' || rawKind === 'barista') {
      return {
        key: 'kopitiam_uncle',
        npcId: 'kopitiam_barista',
        npcName: trDock('茶水间·林叔', 'Uncle Lim', 'カフェ・リンおじさん'),
        personaPrompt: '你是绿洲南洋茶水间的拉茶大师「林叔」，慈祥爽朗，擅长冲泡少甜冰拉茶、冰美式与烤咖椰吐司，最关心大家有没有好好休息。',
        quickChips: [
          trDock('🧋 来杯招牌少甜冰拉茶！', '🧋 One less-sweet Teh-C!', '🧋 甘さ控えめアイスラテお願い！'),
        ],
      };
    }

    return null;
  }

  let pendingAiAutoNavTimer = null;
  let activeDockOrderUpdateHandler = null;

  function clearPendingAiAutoNavTimer() {
    if (pendingAiAutoNavTimer) {
      clearTimeout(pendingAiAutoNavTimer);
      pendingAiAutoNavTimer = null;
    }
  }

  function executeSmartGuideNavigation(navSpec) {
    if (!navSpec || typeof navSpec !== 'object') return false;
    clearPendingAiAutoNavTimer();

    try {
      if (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.isActive === 'function' && global.OasisGoldenGuide.isActive()) {
        if (typeof global.OasisGoldenGuide.skip === 'function') global.OasisGoldenGuide.skip();
      }
    } catch (_) {}

    close('ai_guide_nav');
    playSfx('portal');

    // 1. UI Modal targets (backpack / pet_hub / wardrobe)
    if (navSpec.openModal === 'backpack') {
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openBackpack === 'function') {
        global.OasisBackpackUI.openBackpack();
        return true;
      }
      if (global.DioramaUI && typeof global.DioramaUI.openBackpack === 'function') {
        global.DioramaUI.openBackpack();
        return true;
      }
    } else if (navSpec.openModal === 'pet_hub') {
      if (global.OasisBackpackUI && typeof global.OasisBackpackUI.openPetHub === 'function') {
        global.OasisBackpackUI.openPetHub();
        return true;
      }
      if (global.OasisModules?.PetGardenAI && typeof global.OasisModules.PetGardenAI.openPetDashboard === 'function') {
        global.OasisModules.PetGardenAI.openPetDashboard();
        return true;
      }
      const studio = global.OasisAiCharStudio || global.OasisModules?.AiCharStudio;
      if (studio && typeof studio.openModal === 'function') {
        studio.openModal();
        return true;
      }
    } else if (navSpec.openModal === 'wardrobe') {
      if (global.DioramaUI && typeof global.DioramaUI.openInstantWardrobe === 'function') {
        global.DioramaUI.openInstantWardrobe();
        return true;
      }
      if (global.DioramaWorkbench && typeof global.DioramaWorkbench.openInstantWardrobeOverlay === 'function') {
        global.DioramaWorkbench.openInstantWardrobeOverlay();
        return true;
      }
      if (typeof openSelfAvatarWardrobe === 'function') {
        openSelfAvatarWardrobe(null);
        return true;
      }
    }

    // 2. Switch country wing if specified (e.g. "带我去后花园看五条悟" -> wing: 'jp')
    if (navSpec.wing) {
      try { global.DioramaState?.setCountryWing?.(navSpec.wing); } catch (_) {}
      try { global.DioramaScene?.setCountryWing?.(navSpec.wing); } catch (_) {}
      try { global.DioramaEngine?.setCountryWing?.(navSpec.wing); } catch (_) {}
    }

    // 3. Map teleportation
    const targetMap = String(navSpec.targetMap || '').trim();
    if (!targetMap) return false;
    const privateMode = Boolean(navSpec.privateMode);

    if (targetMap === 'sanctuary' && privateMode) {
      try {
        treeWallRuntime.privateMode = true;
        syncSanctuaryPrivacyVisual(true);
      } catch (_) {}
    }

    if (global.DioramaUI && typeof global.DioramaUI.quickTeleport === 'function') {
      global.DioramaUI.quickTeleport(targetMap, { privateMode });
    } else if (global.DioramaScene && typeof global.DioramaScene.switchMap === 'function') {
      global.DioramaScene.switchMap(targetMap, { privateMode, viaPortal: true });
    } else if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene(targetMap, undefined, { privateMode, viaPortal: true });
    } else {
      const ds = getDS();
      if (ds && typeof ds.switchMap === 'function') {
        ds.switchMap(targetMap, { privateMode, viaPortal: true });
      }
    }

    if (navSpec.destLabel) {
      notifyWhisper(`✨ 已带你直达【${navSpec.destLabel}】！`);
    }
    return true;
  }

  function teardownNpcAiChatDock(reason) {
    isNpcAiComposing = false;
    npcAiDockBusy = false;
    if (reason !== 'ai_guide_nav') {
      clearPendingAiAutoNavTimer();
    }
    if (activeDockOrderUpdateHandler && typeof global.removeEventListener === 'function') {
      try { global.removeEventListener('oasis:char-orders-updated', activeDockOrderUpdateHandler); } catch (_) {}
      activeDockOrderUpdateHandler = null;
    }
    if (typeof document === 'undefined') return;
    const dockEl = document.getElementById('oasis-rpg-ai-chat-dock');
    const boxEl = document.getElementById('oasis-rpg-box');
    if (dockEl) {
      dockEl.style.display = 'none';
      dockEl.innerHTML = '';
    }
    if (boxEl) {
      boxEl.classList.remove('has-ai-chat-dock');
    }
  }

  function mountOrHideNpcAiChatDock(spec, entity) {
    if (typeof document === 'undefined') return;
    const dockEl = document.getElementById('oasis-rpg-ai-chat-dock');
    const boxEl = document.getElementById('oasis-rpg-box');
    if (!dockEl || !boxEl) return;

    const meta = resolveNpcAiDockMeta(spec, entity);
    if (!meta) {
      teardownNpcAiChatDock('non_npc');
      return;
    }

    isNpcAiComposing = false;
    npcAiDockBusy = false;

    if (activeDockOrderUpdateHandler && typeof global.removeEventListener === 'function') {
      try { global.removeEventListener('oasis:char-orders-updated', activeDockOrderUpdateHandler); } catch (_) {}
      activeDockOrderUpdateHandler = null;
    }

    const lang = getRpgLang();
    const headerTitle = lang === 'en'
      ? `💬 Free Chat with ${meta.npcName} (Live AI Online)`
      : (lang === 'ja'
        ? `💬 ${meta.npcName}と自由チャット（AIリアルタイム応答）`
        : `💬 与「${meta.npcName}」自由对话（AI 实时在线）`);
    const onlineBadge = lang === 'en' ? '🟢 AI Online' : (lang === 'ja' ? '🟢 AIオンライン' : '🟢 AI 实时在线');
    const placeholderTxt = lang === 'en'
      ? `Ask ${meta.npcName} to lead you anywhere or "Make me a Terminator"...`
      : (lang === 'ja'
        ? `${meta.npcName}に案内やキャラ制作を頼んでみよう…（Enterで送信）`
        : `可让 ${meta.npcName} 带路（如「带我去我的菜园」）或实时捏角色（如「我想做个终结者」）…`);
    const sendLabel = lang === 'en' ? '✨ Send' : (lang === 'ja' ? '✨ 送信' : '✨ 发送');

    if (!npcAiChatHistories.has(meta.key)) {
      npcAiChatHistories.set(meta.key, []);
    }

    const getHistory = () => npcAiChatHistories.get(meta.key) || [];
    const getCharStudio = () => global.OasisAiCharStudio || (global.OasisModules && global.OasisModules.AiCharStudio) || null;

    const renderThreadInPlace = () => {
      const threadEl = dockEl.querySelector('#oasis-rpg-ai-chat-thread');
      if (!threadEl) return;
      const list = getHistory();
      if (!list.length) {
        threadEl.style.display = 'none';
        threadEl.innerHTML = '';
        return;
      }
      threadEl.style.display = 'flex';
      const studio = getCharStudio();
      threadEl.innerHTML = list.map(item => {
        const cls = item.blocked ? 'blocked' : (item.role === 'user' ? 'user' : 'npc');
        const speakerPrefix = item.role === 'user'
          ? (lang === 'en' ? 'Me: ' : (lang === 'ja' ? '自分：' : '我：'))
          : `${meta.npcName}：`;

        let extraHtml = '';
        if (item.commissionOrderId && studio && typeof studio.renderInlineOrderCardHtml === 'function') {
          extraHtml += studio.renderInlineOrderCardHtml(item.commissionOrderId);
        } else if (item.commissionOrderId) {
          extraHtml += `
            <div class="rpg-ai-msg-actions">
              <button type="button" class="rpg-ai-act-btn studio" data-rpg-char-view="${esc(item.commissionOrderId)}">🦊 查看 1h 锻造进度</button>
              <button type="button" class="rpg-ai-act-btn accel" data-rpg-char-accel="${esc(item.commissionOrderId)}">⚡ 星光加速立即出炉</button>
            </div>
          `;
        }
        if (item.navAction && item.navAction.destLabel) {
          const goBtnLabel = lang === 'en'
            ? `🚀 Go Now: ${item.navAction.destLabel}`
            : (lang === 'ja' ? `🚀 今すぐ移動：${item.navAction.destLabel}` : `🚀 立即前往：${item.navAction.destLabel}`);
          extraHtml += `
            <div class="rpg-ai-msg-actions">
              <button type="button" class="rpg-ai-act-btn nav"
                data-rpg-nav-map="${esc(item.navAction.targetMap || '')}"
                data-rpg-nav-wing="${esc(item.navAction.wing || '')}"
                data-rpg-nav-private="${item.navAction.privateMode ? '1' : ''}"
                data-rpg-nav-modal="${esc(item.navAction.openModal || '')}"
                data-rpg-nav-label="${esc(item.navAction.destLabel)}"
              >${esc(goBtnLabel)}</button>
            </div>
          `;
        }
        return `<div class="rpg-ai-msg ${cls}"><b>${esc(speakerPrefix)}</b>${esc(item.text)}${extraHtml}</div>`;
      }).join('');
      threadEl.scrollTop = threadEl.scrollHeight;
    };

    const chipsHtml = (meta.quickChips || []).map(ch => (
      `<button type="button" class="rpg-ai-qchip" data-rpg-ai-chip="${esc(ch)}">${esc(ch)}</button>`
    )).join('');

    dockEl.innerHTML = `
      <div class="rpg-ai-dock-inner" style="display:flex;flex-direction:column;gap:6px;width:100%">
        <div class="rpg-ai-chat-head">
          <span class="rpg-ai-chat-title">
            <span>${esc(headerTitle)}</span>
            <span class="rpg-ai-online-pill">${esc(onlineBadge)}</span>
          </span>
          <div class="rpg-ai-chips">${chipsHtml}</div>
        </div>
        <div class="rpg-ai-thread" id="oasis-rpg-ai-chat-thread" style="display:none"></div>
        <div class="rpg-ai-bar">
          <input type="text" class="rpg-ai-inp" id="oasis-rpg-ai-chat-input" maxlength="260" autocomplete="off" placeholder="${esc(placeholderTxt)}" />
          <button type="button" class="rpg-ai-send" id="oasis-rpg-ai-chat-send">${esc(sendLabel)}</button>
        </div>
      </div>
    `;
    dockEl.style.display = 'flex';
    boxEl.classList.add('has-ai-chat-dock');
    renderThreadInPlace();

    if (typeof global.addEventListener === 'function') {
      activeDockOrderUpdateHandler = () => {
        if (dockEl.isConnected) renderThreadInPlace();
      };
      global.addEventListener('oasis:char-orders-updated', activeDockOrderUpdateHandler);
    }

    const innerWrap = dockEl.querySelector('.rpg-ai-dock-inner');
    const inpEl = dockEl.querySelector('#oasis-rpg-ai-chat-input');
    const sendBtnEl = dockEl.querySelector('#oasis-rpg-ai-chat-send');

    const handleSend = async (overrideText) => {
      if (npcAiDockBusy || isNpcAiComposing) return;
      const liveMeta = resolveNpcAiDockMeta(activeSpec || spec, activeEntity || entity) || meta;
      const rawVal = overrideText !== undefined ? overrideText : (inpEl ? inpEl.value : '');
      const cleanTxt = String(rawVal || '').trim();
      if (!cleanTxt) return;
      if (overrideText === undefined && inpEl) inpEl.value = '';

      const curLang = getRpgLang();
      const hist = getHistory();
      const priorTurns = hist.filter(m => !m.pending && !m.blocked).slice(-8);
      hist.push({ role: 'user', text: cleanTxt });
      const thinkingItem = {
        role: 'assistant',
        text: curLang === 'en' ? '✦ Thinking...' : (curLang === 'ja' ? '✦ 考え中…' : '✦ 思考中…'),
        pending: true,
      };
      hist.push(thinkingItem);
      npcAiDockBusy = true;
      if (sendBtnEl) sendBtnEl.disabled = true;
      playSfx('type');
      renderThreadInPlace();

      let replyText = '';
      let isBlocked = false;
      let commissionOrderId = '';
      let navAction = null;

      try {
        const studio = getCharStudio();
        const commReq = (studio && typeof studio.detectCommissionRequest === 'function')
          ? studio.detectCommissionRequest(cleanTxt)
          : null;

        // 1. Real-Time 1-Hour Character/Pet Commission via gpt-6.2-sol!
        if (commReq && commReq.matched && studio && typeof studio.startCommission === 'function') {
          const order = await studio.startCommission(cleanTxt, { sourceNpc: liveMeta.npcId });
          commissionOrderId = order.id;
          replyText = curLang === 'en'
            ? `Commission accepted✨! Calling gpt-6.2-sol to craft your bespoke [${order.targetName}] right now (01:00:00 timer)! Check [🦊 Pets] anytime or click Accelerate below!`
            : (curLang === 'ja'
              ? `依頼を受け付けたよ✨！gpt-6.2-solで専用キャラ【${order.targetName}】をリアルタイム制作中（工期 01:00:00）！下のボタンで進捗確認・即時完成もできるよ！`
              : `收到委托啦✨！已调用 gpt-6.2-sol 为你实时绘制专属形象【${order.targetName}】，精雕工期 01:00:00！点击下方或右上角【🦊 灵宠】可随时查看实时进度，也可一键星光加速立即出炉体验哦！`);
        } else if (global.DioramaAI && typeof global.DioramaAI.resolveSmartGuideIntent === 'function') {
          // 2. Smart Xiaodu / NPC Map & Feature Navigation (with multi-turn context memory!)
          const navRes = await global.DioramaAI.resolveSmartGuideIntent({
            userText: cleanTxt,
            history: priorTurns,
            npcId: liveMeta.npcId,
            npcName: liveMeta.npcName,
            lang: curLang,
          });
          if (navRes && navRes.matched) {
            replyText = navRes.reply;
            navAction = {
              targetMap: navRes.targetMap || '',
              wing: navRes.wing || '',
              privateMode: Boolean(navRes.privateMode),
              openModal: navRes.openModal || '',
              destLabel: navRes.destLabel || '',
              shouldGoNow: Boolean(navRes.shouldGoNow || navRes.autoNavigate),
            };
          }
        }

        // 3. Standard in-character live AI chat via gpt-6.2-sol
        if (!replyText && global.DioramaAI && typeof global.DioramaAI.chatWithPersona === 'function') {
          const aiRes = await global.DioramaAI.chatWithPersona({
            npcId: liveMeta.npcId,
            npcName: liveMeta.npcName,
            personaPrompt: liveMeta.personaPrompt,
            userText: cleanTxt,
            lang: curLang,
            history: priorTurns,
          });
          if (aiRes && aiRes.reply) {
            replyText = aiRes.reply;
            isBlocked = Boolean(aiRes.blocked);
          }
        }
      } catch (_) {}

      if (!replyText) {
        replyText = curLang === 'en'
          ? `"Haha, great point! Let's keep exploring Oasis together!"`
          : (curLang === 'ja' ? `「いいね！今日もオアシスを一緒に楽しもう✨」` : `「哈哈说得好！今天在绿洲逛得开心最重要，随时找我聊✨！」`);
      }

      const idx = hist.indexOf(thinkingItem);
      const finalMsg = {
        role: 'assistant',
        text: replyText,
        blocked: isBlocked,
        commissionOrderId: commissionOrderId || undefined,
        navAction: navAction || undefined,
      };
      if (idx >= 0) hist.splice(idx, 1, finalMsg);
      else hist.push(finalMsg);
      if (hist.length > 24) hist.splice(0, hist.length - 24);

      npcAiDockBusy = false;
      if (sendBtnEl) sendBtnEl.disabled = false;
      playSfx(isBlocked ? 'choice' : (commissionOrderId ? 'coin' : 'water'));
      renderThreadInPlace();

      // If non-panel mode (e.g. Xiaodu), also speak the reply in the main speech bubble!
      if (!panelModeActive && !isBlocked && isOpen()) {
        stopTypewriter();
        fullCurrentLine = replyText;
        typedLength = fullCurrentLine.length;
        renderSpeechDom(true);
      }

      // Auto-navigate after 850ms so user reads Xiaodu's enthusiastic confirmation first!
      if (navAction && navAction.shouldGoNow && !isBlocked) {
        clearPendingAiAutoNavTimer();
        pendingAiAutoNavTimer = setTimeout(() => {
          pendingAiAutoNavTimer = null;
          executeSmartGuideNavigation(navAction);
        }, 850);
        if (pendingAiAutoNavTimer && typeof pendingAiAutoNavTimer.unref === 'function') {
          pendingAiAutoNavTimer.unref();
        }
      } else if (inpEl && dockEl.isConnected) {
        try { inpEl.focus(); } catch (_) {}
      }
    };

    const isEnterKey = ev => (ev.key === 'Enter' || ev.code === 'NumpadEnter' || ev.keyCode === 13) && !ev.shiftKey;

    if (innerWrap) {
      innerWrap.addEventListener('pointerdown', ev => ev.stopPropagation());
      innerWrap.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.target === inpEl && isEnterKey(ev) && !ev.isComposing && ev.keyCode !== 229 && !isNpcAiComposing) {
          ev.preventDefault();
          handleSend();
        } else if (ev.key === 'Escape' && !ev.isComposing && ev.keyCode !== 229 && !isNpcAiComposing) {
          ev.preventDefault();
          if (inpEl && document.activeElement === inpEl) inpEl.blur();
          else close('esc_ai_dock');
        }
      });
      innerWrap.addEventListener('keyup', ev => ev.stopPropagation());
      innerWrap.addEventListener('keypress', ev => ev.stopPropagation());

      // Delegate interactive action pills inside `.rpg-ai-msg.npc`!
      innerWrap.addEventListener('click', async ev => {
        const navBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rpg-nav-map],[data-rpg-nav-modal]') : null;
        if (navBtn) {
          ev.preventDefault();
          executeSmartGuideNavigation({
            targetMap: navBtn.getAttribute('data-rpg-nav-map') || '',
            wing: navBtn.getAttribute('data-rpg-nav-wing') || '',
            privateMode: navBtn.getAttribute('data-rpg-nav-private') === '1',
            openModal: navBtn.getAttribute('data-rpg-nav-modal') || '',
            destLabel: navBtn.getAttribute('data-rpg-nav-label') || '',
          });
          return;
        }
        const studio = getCharStudio();
        if (!studio) return;

        const viewBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rpg-char-view]') : null;
        if (viewBtn) {
          ev.preventDefault();
          studio.openModal(viewBtn.getAttribute('data-rpg-char-view'));
          return;
        }
        const accelBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rpg-char-accel]') : null;
        if (accelBtn) {
          ev.preventDefault();
          const oid = accelBtn.getAttribute('data-rpg-char-accel');
          accelBtn.disabled = true;
          accelBtn.textContent = '⚡ 正在融合出炉…';
          await studio.accelerateOrderNow(oid);
          playSfx('coin');
          renderThreadInPlace();
          return;
        }
        const equipBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rpg-char-equip]') : null;
        if (equipBtn) {
          ev.preventDefault();
          studio.claimAndEquipAsAvatar(equipBtn.getAttribute('data-rpg-char-equip'));
          playSfx('coin');
          renderThreadInPlace();
          return;
        }
        const petBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rpg-char-pet]') : null;
        if (petBtn) {
          ev.preventDefault();
          studio.claimAndDeployAsPet(petBtn.getAttribute('data-rpg-char-pet'));
          playSfx('coin');
          renderThreadInPlace();
        }
      });
    }

    if (inpEl) {
      inpEl.addEventListener('compositionstart', () => { isNpcAiComposing = true; });
      inpEl.addEventListener('compositionend', () => { isNpcAiComposing = false; });
      inpEl.addEventListener('blur', () => { isNpcAiComposing = false; });
      inpEl.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (isEnterKey(ev) && !ev.isComposing && ev.keyCode !== 229 && !isNpcAiComposing) {
          ev.preventDefault();
          handleSend();
        } else if (ev.key === 'Escape' && !ev.isComposing && ev.keyCode !== 229 && !isNpcAiComposing) {
          ev.preventDefault();
          inpEl.blur();
        }
      });
      inpEl.addEventListener('keyup', ev => ev.stopPropagation());
      inpEl.addEventListener('keypress', ev => ev.stopPropagation());
    }
    if (sendBtnEl) {
      sendBtnEl.addEventListener('click', () => handleSend());
    }
    dockEl.querySelectorAll('[data-rpg-ai-chip]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-rpg-ai-chip');
        if (q) handleSend(q);
      });
    });
  }

  function open(spec = {}) {
    const dom = ensureStylesAndDom();
    if (!dom) return false;
    if (global.DioramaUI && typeof global.DioramaUI.closeCloudvers === 'function') {
      try { global.DioramaUI.closeCloudvers(); } catch (_) {}
    }
    if (global.OasisModules?.PetGardenAI && typeof global.OasisModules.PetGardenAI.closePetDashboard === 'function') {
      try { global.OasisModules.PetGardenAI.closePetDashboard(); } catch (_) {}
    } else if (typeof document !== 'undefined') {
      const dashEl = document.getElementById('oasis-pet-dashboard-modal');
      if (dashEl && dashEl.parentNode) dashEl.parentNode.removeChild(dashEl);
    }

    // Tear down any previous dialogue's listeners before replacing activeSpec (#GM-01)
    if (activeSpec && typeof activeSpec.onClose === 'function') {
      try { activeSpec.onClose('replaced'); } catch (_) {}
    }

    activeSpec = Object.assign({}, spec);
    activeEntity = spec.entity || (spec.anchorWorldPos ? {
      x: spec.anchorWorldPos.x,
      y: spec.anchorWorldPos.y,
      interactionRadius: spec.anchorWorldPos.radius || spec.interactionRadius || 0.095,
    } : null);
    openedAtMs = Date.now();

    const isPanel = Boolean(spec.customPanelHtml || spec.mountCallback);

    applyMoodTheme(spec.mood || 'gold');
    applyPanelModeState(isPanel, spec);

    const spEl = document.getElementById('oasis-rpg-speaker');
    if (spEl) spEl.textContent = trRpgRuntime(String(spec.speaker || '绿洲伙伴'));

    const badgeText = trRpgRuntime(spec.titleBadge ?? spec.badge ?? '');
    setDialogueBadgeText(badgeText, isPanel);
    setDialoguePortraitHtml(spec.portrait, spec.fallbackEmoji || '💬');

    const arr = Array.isArray(spec.lines)
      ? spec.lines.filter(Boolean).map(l => trRpgRuntime(l))
      : [trRpgRuntime(String(spec.lines || spec.text || '嗨，今天过得怎么样？'))];
    lineQueue = arr.length ? arr : ['嗨，今天过得怎么样？'];
    lineIndex = 0;
    if (isPanel) {
      stopTypewriter();
      fullCurrentLine = safeText(lineQueue[0], '');
      typedLength = fullCurrentLine.length;
      renderSpeechDom(true);
    } else {
      startTypingLine(lineQueue[0]);
    }

    renderChoices(
      spec.choices || [],
      Boolean(spec.hideDefaultLeave || isPanel)
    );
    updatePanel(spec.customPanelHtml, spec.mountCallback);
    mountOrHideNpcAiChatDock(spec, activeEntity);

    dom.vignette.classList.add('open');
    dom.root.classList.add('open');
    document.body.classList.add('dialogue-open');
    playSfx('dialogue_open');

    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      ds.emit('dialogue:opened', { id: spec.id || activeEntity?.id || 'custom', speaker: spec.speaker });
    }
    return true;
  }

  function close(reason = 'manual') {
    stopTypewriter();
    const vignette = document.getElementById('oasis-rpg-vignette');
    const root = document.getElementById('oasis-rpg-root');
    const wasOpen = Boolean(root && root.classList.contains('open'));

    if (vignette) vignette.classList.remove('open');
    if (root) root.classList.remove('open');
    applyWorldTreeBoardRimFx('');
    applyPanelModeState(false, null);
    if (typeof document !== 'undefined') {
      document.body.classList.remove('dialogue-open');
      if (isInputFocused() && document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
    }

    const prevSpec = activeSpec;
    activeSpec = null;
    activeEntity = null;
    activeChoices = [];
    activeHeaderAction = null;

    const slotEl = document.getElementById('oasis-rpg-slot');
    if (slotEl) {
      detachSlotHosts(slotEl);
      slotEl.classList.remove('visible');
    }
    teardownNpcAiChatDock(reason);

    if (wasOpen) {
      if (prevSpec && typeof prevSpec.onClose === 'function') {
        try { prevSpec.onClose(reason); } catch (_) {}
      }
      const ds = getDS();
      if (ds && typeof ds.emit === 'function') {
        ds.emit('dialogue:closed', { reason });
      }
    }
    return wasOpen;
  }

  function isOpen() {
    const root = document.getElementById('oasis-rpg-root');
    return Boolean(root && root.classList.contains('open'));
  }

  function isEditableDomTarget(el) {
    if (!el) return false;
    const tag = String(el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
  }

  function isInputFocused() {
    if (typeof document === 'undefined') return false;
    return isEditableDomTarget(document.activeElement);
  }

  function onPlayerMoved(distOrX, maybeY) {
    if (!isOpen()) return;
    if (Date.now() - openedAtMs < 380) return;
    if (activeSpec?.disableWalkClose) return;

    let dist = null;
    if (typeof distOrX === 'number' && maybeY === undefined) {
      dist = distOrX;
    } else if (typeof distOrX === 'number' && typeof maybeY === 'number' && activeEntity && Number.isFinite(activeEntity.x)) {
      dist = Math.hypot(distOrX - activeEntity.x, maybeY - activeEntity.y);
    } else if (distOrX && typeof distOrX === 'object' && Number.isFinite(distOrX.x) && activeEntity && Number.isFinite(activeEntity.x)) {
      dist = Math.hypot(distOrX.x - activeEntity.x, distOrX.y - activeEntity.y);
    }

    if (!Number.isFinite(dist)) return;

    const baseRadius = Number(activeSpec?.interactionRadius || activeEntity?.interactionRadius || (dist > 2.2 ? 115 : 0.095));
    if (dist > 2.2) {
      const pxThreshold = (baseRadius <= 2.2 ? baseRadius * 1376 : baseRadius) * 1.42;
      if (dist > Math.max(128, pxThreshold)) close('walked_away');
    } else {
      const normRadius = baseRadius > 2.2 ? baseRadius / 1376 : baseRadius;
      if (dist > Math.max(0.118, normRadius * 1.45)) close('walked_away');
    }
  }

  // --------------------------------------------------------------------------
  // 6. V3.5 WARM PLAIN-SPOKEN NPC DIALOGUES (XIAODU + FRIENDSHIP + DAILY BOX)
  // --------------------------------------------------------------------------

  // === v9.0 🎬 小绿 45 秒七大世界全景导览 (`startGrandWorldTour` · 随时按键/点地 0ms 自由接管) ===
  let fallbackTourState = null;

  function stopFallbackGrandTour(reason = 'manual_takeover') {
    if (!fallbackTourState) return false;
    const cur = fallbackTourState;
    fallbackTourState = null;
    if (cur.timer) clearTimeout(cur.timer);
    if (cur.cleanup) cur.cleanup();
    const ds = getDS();
    ds?.emit('tour:stopped', { reason });
    return true;
  }

  function triggerGrandWorldTour(entity, opts = {}) {
    close('start_grand_tour');
    playSfx('portal');

    if (global.DioramaEngine && typeof global.DioramaEngine.startGrandWorldTour === 'function') {
      return global.DioramaEngine.startGrandWorldTour(opts);
    }

    stopFallbackGrandTour('restart');
    const ds = getDS();
    const stops = [
      { mapId: 'studio', x: 0.36, y: 0.56, caption: '🎬 第 1 站【🏢 办公大厅 D-08】：同步状态开启元气一天、点自己随身换 108 套新衣与萌宠形象，还能组队为「1分钱礼包」救场！' },
      { mapId: 'sanctuary', x: 0.50, y: 0.45, caption: '🎬 第 2 站【🌳 北门·水镜世界树】：匿名发声与「+1 我也卡在这」共鸣墙，14 天阳光回信木牌公开透明！' },
      { mapId: 'gallery', x: 0.50, y: 0.50, caption: '🎬 第 3 站【🏛️ 东北门·知识画廊】：银狐首席鉴赏官维克多策展三大角色实用好招数，一键临摹入星标夹！' },
      { mapId: 'workshop', x: 0.50, y: 0.52, caption: '🎬 第 4 站【🏡 东门·部门 Skill 基地】：盖工坊、把作品种进田地、领养灵宠，穿过右上花拱门还能步行去 6 大兄弟部门花园串门！' },
      { mapId: 'palace', x: 0.50, y: 0.50, caption: '🎬 第 5 站【👑 南门·皇家星光珍宝殿】：每日攒积分直兑咖啡茶饮与市场品牌周边礼遇（匿名核销码 ANON-OASIS-XXXX 直兑）！' },
      { mapId: 'lighthouse', x: 0.50, y: 0.48, caption: '🎬 第 6 站【🗼 西门·海边匿名灯塔】：围炉听守塔老爷爷讲温暖海风故事，1对1匿名给真人 HRBP 说句悄悄话！' },
      { mapId: 'studio', x: 0.50, y: 0.52, caption: '🎉 小绿 45 秒六大地图全景导览圆满收官！欢迎自由漫步绿洲～' },
    ];

    let idx = 0;
    const stepDurationMs = Number(opts.stepMs) > 0 ? Number(opts.stepMs) : 6500;
    const onTakeoverKey = (ev) => {
      if (/^(w|a|s|d|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Escape| )$/i.test(ev.key)) {
        stopFallbackGrandTour('key_takeover');
        notifyWhisper('🐾 已丝滑接管行动！小绿乖巧跟在你身边摇尾巴～');
      }
    };
    const onTakeoverPointer = (ev) => {
      const t = ev.target;
      if (t && t.closest && t.closest('#hud-capsule, #bag-popover')) return;
      stopFallbackGrandTour('pointer_takeover');
      notifyWhisper('🐾 已丝滑接管寻路！想去哪儿点地面就行～');
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', onTakeoverKey, true);
      window.addEventListener('pointerdown', onTakeoverPointer, true);
    }
    const stateObj = {
      timer: null,
      cleanup: () => {
        if (typeof window !== 'undefined') {
          window.removeEventListener('keydown', onTakeoverKey, true);
          window.removeEventListener('pointerdown', onTakeoverPointer, true);
        }
      },
    };
    fallbackTourState = stateObj;
    ds?.emit('tour:started', { totalSteps: stops.length });

    const runStep = () => {
      if (fallbackTourState !== stateObj) return;
      const stop = stops[idx];
      if (!stop) {
        stopFallbackGrandTour('completed');
        ds?.emit('tour:completed', { totalSteps: stops.length });
        return;
      }
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        if (getState()?.currentMap !== stop.mapId) global.DioramaEngine.switchScene(stop.mapId);
      } else if (ds && typeof ds.switchMap === 'function' && getState()?.currentMap !== stop.mapId) {
        ds.switchMap(stop.mapId);
      }
      notifyWhisper(stop.caption);
      emitVfxBurst(stop.x, stop.y, '🐶✨ 小绿全景导览中', '#fde047', 'tour');
      ds?.emit('tour:step', {
        stepIndex: idx,
        totalSteps: stops.length,
        mapId: stop.mapId,
        caption: stop.caption,
        targetX: stop.x,
        targetY: stop.y,
      });
      idx += 1;
      if (idx < stops.length) {
        stateObj.timer = setTimeout(runStep, stepDurationMs);
      } else {
        stateObj.timer = setTimeout(() => {
          if (fallbackTourState === stateObj) {
            stopFallbackGrandTour('completed');
            ds?.emit('tour:completed', { totalSteps: stops.length });
          }
        }, 1200);
      }
    };

    setTimeout(runStep, 40);
    return { ok: true, fallback: true };
  }

  // === NEW NPC: 🐶 大厅向导·小绿 (Genshin-Inspired Beginner Guide, Handbook & 11-Farm Map) ===
  function openPetGuideDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    if (typeof ds.markPetGreeted === 'function') {
      try { ds.markPetGreeted(); } catch (_) {}
    }

    const guideMod = (global.OasisModules && (global.OasisModules.XiaoduGuide || global.OasisModules.CozyOnboarding)) ||
      global.XiaoduGuide || global.CozyOnboarding || null;
    const guideSt = (guideMod && typeof guideMod.getStatus === 'function') ? guideMod.getStatus() : null;
    const doneCnt = guideSt ? Number(guideSt.doneCount || 0) : 0;
    const desksArr = Array.isArray(ds.STUDIO_DESKS) ? ds.STUDIO_DESKS : [];
    const desk = desksArr[st.deskIndex] || desksArr[0] || { x: 0.35, y: 0.55, code: st.deskCode };

    const patReactions = [
      '「汪呜～好舒服呀！小绿把尾巴摇成小螺旋桨，顺手叼给你 ✦10 星光零花钱！」',
      '「汪汪！蹭蹭你的手心～累了随时来大厅摸摸我，送你 ✦10 星光加满好心情！」',
      '「嗷呜～耳朵都开心得飞机耳啦！这 ✦10 星光快揣兜里去礼遇店换杯冰奶茶吧～」',
    ];

    open({
      id: 'pet_guide',
      entity,
      mood: 'amber',
      speaker: '🐶 大厅向导 · 小绿',
      titleBadge: `新手见闻 ${doneCnt}/5 · 角色田园导览`,
      portrait: 'svg:pet',
      lines: [
        '「汪！我是大厅向导小绿，哪儿不懂尽管问我！第一次来可以让我用地面金光一步步带你玩（5步拿满 ✦200 星光），也能直接前往《🌾 Skill 菜园广场》按 BizDriver / Architect / ProdBuilder 三大角色逛四国匿名田园～」',
      ],
      choices: [
        {
          key: '1',
          label: '🐾 继续带我做新手指引（地面金光领路）',
          variant: 'amber',
          action: () => {
            close('xiaodu_resume_tracker');
            if (guideMod && typeof guideMod.resumeOrOpenTracker === 'function') {
              guideMod.resumeOrOpenTracker({ activateTrail: true });
            }
          },
        },
        {
          key: '2',
          label: '📖 打开《小绿见闻录》（看新手奖励 & 玩法大白话）',
          variant: 'emerald',
          action: () => {
            close('xiaodu_open_quests');
            if (guideMod && typeof guideMod.openHandbookModal === 'function') {
              guideMod.openHandbookModal('quests');
            }
          },
        },
        {
          key: '3',
          label: '🌾 前往《Skill 菜园广场》（BizDriver / Architect / ProdBuilder × 4国田园）',
          variant: 'magic',
          action: () => {
            close('xiaodu_open_skill_plaza');
            if (global.DioramaScene && typeof global.DioramaScene.switchScene === 'function') {
              global.DioramaScene.switchScene('skill_plaza', null, { viaPortal: true, force: true });
            } else if (guideMod && typeof guideMod.openHandbookModal === 'function') {
              guideMod.openHandbookModal('map');
            }
          },
        },
        {
          key: '4',
          label: '🦴 摸摸小绿狗头 (+10✨)',
          variant: 'amber',
          action: () => {
            if (typeof ds.addPoints === 'function') {
              ds.addPoints(10, 'pet_xiaodu_pat');
            }
            playSfx('coin');
            emitVfxBurst(entity?.x ?? 0.50, entity?.y ?? 0.58, '🦴 汪汪！+10✨', '#fde047', 'celebrate');
            const pickLine = patReactions[Math.floor(Math.random() * patReactions.length)];
            notifyWhisper('🐶 你摸了摸小绿毛茸茸的脑袋，小绿开心转圈送你 +10✨ 星光！');
            say(pickLine);
          },
        },
        {
          key: '5',
          label: '❓ 三分钟玩懂绿洲（5句大白话问答）',
          action: () => {
            close('xiaodu_open_faq');
            if (guideMod && typeof guideMod.openHandbookModal === 'function') {
              guideMod.openHandbookModal('faq');
            }
          },
        },
        {
          key: '6',
          label: `🪑 带我回专属工位 ${st.deskCode}`,
          action: () => {
            leadWithXiaodu(
              'my_desk',
              { x: desk.x, y: Math.min(0.89, desk.y + 0.02) },
              `🐶 小绿摇着尾巴在前面带路啦：「汪！跟我来，这就是你的固定工位【${st.deskCode}】～」`
            );
          },
        },
      ],
    });
  }

  // === NEW LOOP: ☀️ 今日早安元气打卡 & 📅 今日 3 分钟小目标 ===
  function getMorningCheckinInfoSafe() {
    const ds = getDS();
    const st = getState();
    if (ds && typeof ds.getMorningCheckinProgress === 'function') {
      try {
        const p = ds.getMorningCheckinProgress();
        if (p && typeof p === 'object') {
          const rawTotal = Number(p.totalDays ?? p.totalMorningCheckins ?? p.totalCheckins ?? p.count ?? st?.totalMorningCheckins ?? 0);
          const totalDays = Number.isFinite(rawTotal) ? Math.max(0, Math.floor(rawTotal)) : 1;
          const nextTarget = Number(p.nextMilestone?.days ?? p.nextMilestoneDay ?? p.nextTarget ?? 3);
          const nextGift = safeText(
            p.nextMilestone?.rewardSummary ?? p.nextMilestone?.title ?? p.nextMilestoneReward ?? p.nextMilestone?.rewardZh ?? p.nextGiftZh,
            '暖心建材与积分礼包'
          );
          return {
            totalDays,
            nextTarget,
            nextGift,
            badgeZh: `☀️ 累计早安打卡第 ${totalDays} 天（周末休假不断签）`,
          };
        }
      } catch (_) {}
    }
    const fallbackDays = Math.max(1, Number(st?.totalMorningCheckins || getDailyProgressInfo()?.streak || 1));
    const milestones = [1, 3, 5, 7];
    const nextTarget = milestones.find(d => d > fallbackDays) || 7;
    return {
      totalDays: fallbackDays,
      nextTarget,
      nextGift: '暖心建材与积分好礼',
      badgeZh: `☀️ 累计早安打卡第 ${fallbackDays} 天（周末休假不断签）`,
    };
  }

  function openDailyGoalsDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const desksArr = Array.isArray(ds.STUDIO_DESKS) ? ds.STUDIO_DESKS : [];
    const desk = desksArr[st.deskIndex] || desksArr[0] || { x: 0.35, y: 0.55 };

    const mountDaily = (slotEl) => {
      const info = getDailyProgressInfo();
      slotEl.innerHTML = `
        ${info.fortune ? `
          <div class="rpg-fortune-slip" style="margin-bottom:8px">
            <div class="rpg-slot-row">
              <b>🌟 今日早安灵感卡：${esc(info.fortune.rank || info.fortune.title || '灵感满满卡')}</b>
              <span class="tag amber">早安礼已领：${esc(info.lastRewardText || '好礼入袋')}</span>
            </div>
            <div style="font-size:11.5px;margin-top:4px;color:#fde68a">${esc(info.fortune.good)}</div>
            <div style="font-size:11px;color:#fca5a5">${esc(info.fortune.bad)}</div>
          </div>
        ` : ''}
        <div class="rpg-slot-card">
          <div class="rpg-slot-row" style="margin-bottom:6px">
            <b>📅 今日 3 分钟摸鱼小目标（已完成 ${info.doneCount}/3 · 已连签 ${info.streak} 天）</b>
            ${info.doneCount >= 3 && !info.bonusClaimed
              ? `<button type="button" class="btn sm amber" id="rpg-claim-daily-bonus">🎆 放礼花领 +60✨ 打卡津贴</button>`
              : info.bonusClaimed
                ? `<span class="tag emerald">✅ 今日 +60✨ 津贴已领</span>`
                : `<span class="tag blue">再完成 ${3 - info.doneCount} 件立领 +60✨</span>`}
          </div>
          <div class="order-list">
            ${info.items.map(it => `
              <div class="order-row">
                <span>${it.done ? '✅' : '⬜'} <b>${esc(it.label)}</b></span>
                ${!it.done ? `<button type="button" class="btn xs primary" data-go-daily="${esc(it.target)}">🐾 让小绿带我去</button>` : `<span class="tag emerald">已搞定</span>`}
              </div>
            `).join('')}
          </div>
        </div>
      `;

      const claimBtn = slotEl.querySelector('#rpg-claim-daily-bonus');
      if (claimBtn) {
        claimBtn.addEventListener('click', () => {
          triggerClaimDailyGrandBonus(entity);
          mountDaily(slotEl);
          say('「🎆 啪嗒——金色礼花满天飞！+60✨ 每日打卡津贴和 1 颗紫水晶已经塞进你兜里啦，快去茶水间看看能换啥好吃的！」');
        });
      }

      slotEl.querySelectorAll('[data-go-daily]').forEach(btn => {
        btn.addEventListener('click', () => {
          const rawTgt = String(btn.getAttribute('data-go-daily') || 'workshop');
          if (rawTgt === 'wardrobe' || rawTgt === 'self_avatar') {
            openSelfAvatarWardrobe(entity);
            return;
          }
          const safeMap = rawTgt === 'my_desk'
            ? 'studio'
            : rawTgt === 'bazaar'
              ? 'workshop'
              : rawTgt === 'gallery'
                ? 'gallery'
                : rawTgt;
          if (st.currentMap !== 'studio') {
            teleportToMapSafe(safeMap);
            return;
          }
          const coords = rawTgt === 'my_desk'
            ? { x: desk.x, y: Math.min(0.89, desk.y + 0.02) }
            : safeMap === 'sanctuary'
              ? { x: 0.500, y: 0.175 }
              : safeMap === 'gallery'
                ? { x: 0.855, y: 0.215 }
                : { x: 0.925, y: 0.515 };
          leadWithXiaodu(rawTgt === 'my_desk' ? 'my_desk' : safeMap, coords, '🐶 小绿摇着尾巴在前面给你带路啦！');
        });
      });
    };

    const info = getDailyProgressInfo();
    open({
      id: 'daily_goals',
      entity,
      disableWalkClose: !entity,
      mood: 'gold',
      speaker: '📅 今日小目标',
      titleBadge: `进度 ${info.doneCount}/3`,
      portrait: 'svg:pet',
      headerAction: null,
      lines: [
        info.doneCount >= 3
          ? '「今天 3 件小事全搞定啦，快领 +60✨ 打卡津贴吧！」'
          : '「每天顺手完成这 3 件轻松小事，就能领 +60✨ 积分津贴。」',
      ],
      mountCallback: mountDaily,
    });
  }

  // v21.0 Morning Blindbox (`openDailyBoxDialogue` · Warm Zero-Stress Morning Lucky Gift + Infoflow Status Sync · STRICTLY ZERO Quiz Exams!)
  function openDailyBoxDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const res = triggerUnboxMorningGift(entity);
    const fortune = res?.fortune || DAILY_FORTUNES[0];
    const rewardText = safeText(res?.rewardText, '🪵木头×2 + 🍃绿叶×2 + ✨25积分');
    const checkinInfo = getMorningCheckinInfoSafe();

    const mountBlindboxPanel = (slotEl) => {
      const renderBoxContent = () => {
        const curRuliu = getRuliuStatusSafe();
        const curPizza = getPizzaRoleSafe();
        slotEl.innerHTML = `
          <div class="rpg-fortune-slip" style="margin-bottom:10px">
            <div class="rpg-slot-row" style="flex-wrap:wrap;gap:6px">
              <b>${esc(fortune.rank)}</b>
              <span class="tag emerald">🎁 ${esc(rewardText)}</span>
            </div>
            <div style="margin-top:6px;font-size:12px;color:#e2e8f0">${esc(fortune.good)}</div>
            <div style="margin-top:3px;font-size:11.5px;color:#94a3b8">${esc(fortune.bad)}</div>
          </div>
          <div class="rpg-slot-card">
            <div class="rpg-slot-row" style="margin-bottom:8px">
              <b>💬 团队IM正向在线状态</b>
              <span class="tag">${esc(curPizza.badge)}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${RULIU_STATUS_OPTIONS.map(opt => `
                <button type="button" class="rpg-dept-pill ${curRuliu.id === opt.id ? 'active' : ''}" data-box-ruliu="${esc(opt.id)}">
                  ${esc(opt.label)}
                </button>
              `).join('')}
            </div>
          </div>
        `;

        slotEl.querySelectorAll('[data-box-ruliu]').forEach(btn => {
          btn.addEventListener('click', () => {
            const picked = setRuliuStatusSafe(btn.getAttribute('data-box-ruliu'), entity);
            renderBoxContent();
            say(`☀️ 团队IM状态已同步：【${picked.label}】`);
          });
        });
      };
      renderBoxContent();
    };

    open({
      id: 'daily_box',
      entity,
      mood: 'gold',
      speaker: `☀️ 早安元气打卡 · ${st.deskCode}`,
      titleBadge: `累计 ${checkinInfo.totalDays} 天`,
      portrait: 'svg:otter',
      headerAction: {
        label: '🪑 打开工位台',
        action: () => openMyDeskDialogue(entity),
      },
      lines: [
        res?.already
          ? `「今天早安元气礼已领过啦（累计 ${checkinInfo.totalDays} 天，周末休假不断签）。」`
          : `「早安开工！已领开门红好礼：${rewardText}。」`,
      ],
      mountCallback: mountBlindboxPanel,
    });
  }

  // === MAP 1: `studio` (36-Desk Hall — Permanent Personal Desk + Personal Workbench v5.0) ===
  function mountPersonalDeskWorkbench(slotEl, initialTab = 'todo') {
    const ds = getDS();
    const st = getState();
    if (!slotEl || !st) return;

    if (global.DioramaBiz && typeof global.DioramaBiz.renderPersonalDeskPanel === 'function') {
      global.DioramaBiz.renderPersonalDeskPanel(slotEl, {
        tab: initialTab,
        subMode: initialTab === 'handoff' ? 'handoff' : undefined,
        showHandoff: initialTab === 'handoff',
        deskCode: st.deskCode,
      });
      return;
    }

    // Resilient built-in 4-tab fallback workbench when `DioramaBiz.renderPersonalDeskPanel` is still loading
    if (!Array.isArray(st.deskTodos) || st.deskTodos.length === 0) {
      st.deskTodos = [
        { id: 'td_1', text: '把接口联调自测跑通并提交代码', done: true },
        { id: 'td_2', text: '跟新加坡同事确认下周上线时间表', done: false },
      ];
    }
    let curTab = initialTab || 'todo';
    let maskInput = '客户张先生 13812345678 准证 S1234567A 邮箱 zhang@example.com 内网 10.24.18.9 报错啦';
    let replyInput = '今晚十点的临时会改成发文档对齐吧，我明早第一时间处理';

    const scrubSensitive = (raw) => {
      let count = 0;
      const bump = () => { count++; };
      const cleaned = String(raw || '')
        .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, () => { bump(); return 'Bearer [令牌***]'; })
        .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|AKIA[0-9A-Z]{12,}|bce-v3\/[A-Za-z0-9/_-]+)\b/g, () => { bump(); return '[密钥***]'; })
        .replace(/\b[a-z0-9.-]+\.corp-internal\.example\b/gi, () => { bump(); return '[内网域名***]'; })
        .replace(/\b1[3-9]\d{9}\b/g, () => { bump(); return '[手机号***]'; })
        .replace(/\b[STFGM]\d{7}[A-Z]\b/gi, () => { bump(); return '[准证号***]'; })
        .replace(/\b[EK]\d{7}[A-Z]?\b/g, () => { bump(); return '[护照号***]'; })
        .replace(/\b\d{16,19}\b/g, () => { bump(); return '[卡号***]'; })
        .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, () => { bump(); return '[邮箱***]'; })
        .replace(/\b(?:10|172\.(?:1[6-9]|2\d|3[01])|192\.168)(?:\.\d{1,3}){2,3}\b/g, () => { bump(); return '[内网地址***]'; })
        .replace(/(password|passwd|secret|token|apikey)\s*[:=]\s*\S+/gi, (_, k) => { bump(); return `${k}=***`; });
      return { cleaned, count };
    };

    const buildBilingualReplyFb = (txt) => {
      const s = String(txt || '').trim();
      if (/公假|假期|休假|年假|打扰/.test(s)) {
        return {
          cn: `哈喽～看到新加坡这边正值法定公假，完全不用急着回消息哈！祝假期愉快，等你收假回来咱们再异步对齐「${s}」就好～`,
          en: `Hi! Noticed it's a public holiday in SG — please enjoy your break with zero rush to reply! Let's sync up on "${s}" once you're back.`,
        };
      }
      if (/插单|加塞|排期|顺延|下周/.test(s)) {
        return {
          cn: `收到！为了稳住本周核心发版质量，咱们把「${s}」顺延排进下周二迭代第一时间推进，今晚先在文档里锁好范围哈，感谢理解！`,
          en: `Got it! To safeguard this week's core release stability, let's slot "${s}" into Tuesday's sprint as top priority and lock scope on the doc first.`,
        };
      }
      if (/复现|偶发|报错|环境|日志/.test(s)) {
        return {
          cn: `收到反馈！关于「${s}」，辛苦顺手贴一下测试环境复现步骤和打码后的请求编号，我们这边拿到后马上定位根因并同步进展！`,
          en: `Thanks for flagging "${s}"! Could you share the staging repro steps and masked request ID? We'll pinpoint the root cause right away.`,
        };
      }
      return {
        cn: `哈喽～收到你的消息啦！关于「${s}」，咱们先把关键结论同步在共享文档里异步拍板，我明早第一时间跟进落地哈，感谢配合！`,
        en: `Hi there! Regarding "${s}", let's align asynchronously on the shared doc tonight so nothing slips, and I'll follow through first thing tomorrow!`,
      };
    };

    const renderFb = () => {
      const isCareTab = curTab === 'care' || curTab === 'reply' || curTab === 'handoff';
      const tabBar = `
        <div class="rpg-dept-pill-bar" style="margin-bottom:7px">
          <button type="button" class="rpg-dept-pill ${curTab === 'todo' ? 'active' : ''}" data-dtab="todo">📝 待办&amp;周报</button>
          <button type="button" class="rpg-dept-pill ${curTab === 'mask' ? 'active' : ''}" data-dtab="mask">🧹 隐私打码</button>
          <button type="button" class="rpg-dept-pill ${isCareTab ? 'active' : ''}" data-dtab="care">🧪 替身&amp;短会</button>
        </div>
      `;

      if (curTab === 'mask') {
        const { cleaned, count } = scrubSensitive(maskInput);
        slotEl.innerHTML = `
          ${tabBar}
          <div class="rpg-slot-card">
            <div class="rpg-slot-row" style="margin-bottom:5px">
              <b>🧹 发群前敏感信息自动打码（已帮你挡住 <span id="rpg-mask-cnt" style="color:#B45309">${count}</span> 处敏感信息）</b>
              <button type="button" class="btn xs amber" id="rpg-mask-copy">📋 复制干净文本</button>
            </div>
            <input type="text" class="inp" id="rpg-mask-inp" value="${esc(maskInput)}" placeholder="粘贴带手机号、邮箱、准证号或内网地址的文本..." />
            <div class="sec-sub" id="rpg-mask-out" style="margin-top:5px;color:#166534;font-weight:700">✨ 打码结果：${esc(cleaned)}</div>
          </div>
        `;
        const inp = slotEl.querySelector('#rpg-mask-inp');
        const out = slotEl.querySelector('#rpg-mask-out');
        const cnt = slotEl.querySelector('#rpg-mask-cnt');
        if (inp) {
          inp.addEventListener('input', () => {
            maskInput = inp.value;
            const r = scrubSensitive(maskInput);
            if (cnt) cnt.textContent = String(r.count);
            if (out) out.textContent = `✨ 打码结果：${r.cleaned}`;
          });
        }
        const cp = slotEl.querySelector('#rpg-mask-copy');
        if (cp) {
          cp.addEventListener('click', () => {
            const r = scrubSensitive(maskInput);
            safeCopyText(r.cleaned);
            playSfx('coin');
            say(`🧹 已帮你挡住 ${r.count} 处敏感字眼并复制进剪贴板，放心发群！`);
          });
        }
      } else if (isCareTab) {
        const pair = buildBilingualReplyFb(replyInput);
        slotEl.innerHTML = `
          ${tabBar}
          <div class="rpg-slot-card" style="margin-bottom:6px">
            <div class="rpg-slot-row">
              <b>🧪 摸鱼替身药水（余 ×${Number(st.potions || 0)}）</b>
              <button type="button" class="btn xs primary" id="rpg-fb-decoy">
                ${st.astral ? '👻 替身掩护中（点此收回）' : '🧪 留替身坐工位敲键盘'}
              </button>
            </div>
          </div>
          <div class="rpg-slot-card">
            <div class="rpg-slot-row" style="margin-bottom:4px">
              <b>⏱️ 15分钟短会三行拍板卡 &amp; 跨时区回话</b>
              <button type="button" class="btn xs amber" id="rpg-reply-copy">📋 复制拍板卡</button>
            </div>
            <div class="rpg-chip-row" style="margin-top:0">
              <button type="button" class="rpg-topic-chip" data-rpreset="今晚十点夜会取消，改发三行拍板卡对齐结论">🌙 取消夜会改发拍板卡</button>
              <button type="button" class="rpg-topic-chip" data-rpreset="临时插单先排到下周二，稳住本周核心发版">🙋 婉拒插单排下周</button>
            </div>
            <input type="text" class="inp" id="rpg-reply-inp" value="${esc(replyInput)}" style="margin:4px 0" />
            <div class="sec-sub" style="color:#166534;font-weight:700">${esc(pair.cn)}</div>
          </div>
        `;
        const dBtn = slotEl.querySelector('#rpg-fb-decoy');
        if (dBtn) {
          dBtn.addEventListener('click', () => {
            if (st.astral) {
              ds?.endAstral?.({ returnToDecoy: false });
            } else {
              ds?.useDecoyPotion?.({ snapToDesk: true, pose: '对着电脑专心敲键盘' });
            }
            renderFb();
          });
        }
        const rinp = slotEl.querySelector('#rpg-reply-inp');
        if (rinp) rinp.addEventListener('change', () => { replyInput = rinp.value; renderFb(); });
        const rcp = slotEl.querySelector('#rpg-reply-copy');
        if (rcp) {
          rcp.addEventListener('click', () => {
            safeCopyText(`${pair.cn}\n${pair.en}`);
            playSfx('coin');
            say('📋 短会拍板卡已复制进剪贴板，发群对齐准点下班！');
          });
        }
        slotEl.querySelectorAll('[data-rpreset]').forEach(b => {
          b.addEventListener('click', () => {
            replyInput = b.getAttribute('data-rpreset');
            renderFb();
          });
        });
      } else {
        const doneTodos = (st.deskTodos || []).filter(t => t.done);
        slotEl.innerHTML = `
          ${tabBar}
          <div class="rpg-slot-card">
            <div class="rpg-slot-row" style="margin-bottom:5px">
              <b>📝 今日待办 &amp; 周报（已完成 ${doneTodos.length}/${st.deskTodos.length}）</b>
              <div style="display:flex;gap:5px">
                <button type="button" class="btn xs amber" id="rpg-todo-summary">📋 生成小结 (+15✨)</button>
                <button type="button" class="btn xs primary" id="rpg-todo-weekly">📑 一键周报 (+25✨)</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;margin-bottom:6px">
              ${st.deskTodos.map((t, idx) => `
                <label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer">
                  <input type="checkbox" data-todo-idx="${idx}" ${t.done ? 'checked' : ''} style="width:16px;height:16px;accent-color:#16A34A;cursor:pointer" />
                  <span style="${t.done ? 'text-decoration:line-through;color:#574B3F' : 'color:#1E1B18;font-weight:700'}">${esc(t.text)}</span>
                </label>
              `).join('')}
            </div>
            <div style="display:flex;gap:6px">
              <input type="text" class="inp" id="rpg-todo-add-inp" style="flex:1" maxlength="100" placeholder="随手记一条今日待办小事，回车添加..." />
              <button type="button" class="btn xs primary" id="rpg-todo-add-btn">➕ 记一笔</button>
            </div>
          </div>
        `;
        slotEl.querySelectorAll('[data-todo-idx]').forEach(cb => {
          cb.addEventListener('change', () => {
            const i = Number(cb.getAttribute('data-todo-idx'));
            if (st.deskTodos[i]) st.deskTodos[i].done = cb.checked;
            renderFb();
          });
        });
        const addInp = slotEl.querySelector('#rpg-todo-add-inp');
        const addBtn = slotEl.querySelector('#rpg-todo-add-btn');
        const doAdd = () => {
          const v = String(addInp?.value || '').trim();
          if (!v) return;
          st.deskTodos.push({ id: `td_${Date.now()}`, text: v, done: false });
          renderFb();
        };
        if (addBtn) addBtn.addEventListener('click', doAdd);
        if (addInp) addInp.addEventListener('keydown', ev => {
          if ((ev.key === 'Enter' || ev.code === 'NumpadEnter') && !ev.isComposing && ev.keyCode !== 229) {
            ev.preventDefault();
            ev.stopPropagation();
            doAdd();
          }
        });
        const sumBtn = slotEl.querySelector('#rpg-todo-summary');
        if (sumBtn) {
          sumBtn.addEventListener('click', () => {
            const summary = `【今日工作完成小结】已完成：${st.deskTodos.filter(x => x.done).map(x => x.text).join('；') || '核心任务稳步推进'}｜明日计划：${st.deskTodos.filter(x => !x.done).map(x => x.text).join('；') || '按排期推进联调'}`;
            safeCopyText(summary);
            if (!st._deskSummaryRewarded) {
              st._deskSummaryRewarded = true;
              ds?.addPoints(15, 'challenge');
            }
            playSfx('coin');
            say(`📋 今日小结已复制好啦：${summary}`);
          });
        }
        const wkBtn = slotEl.querySelector('#rpg-todo-weekly');
        if (wkBtn) {
          wkBtn.addEventListener('click', () => {
            const wk = `【本周工作简报】本周完成：${st.deskTodos.map(x => x.text).join('；')}｜下周重点：持续推进核心功能体验打磨与跨组联调。`;
            safeCopyText(wk);
            playSfx('coin');
            say(`📑 本周简报已一键拼好并复制进剪贴板啦！`);
          });
        }
      }

      slotEl.querySelectorAll('[data-dtab]').forEach(btn => {
        btn.addEventListener('click', () => {
          curTab = btn.getAttribute('data-dtab');
          renderFb();
        });
      });
    };
    renderFb();
  }

  function openMyDeskDialogue(entity, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const initialDeskTab = extraOpts.tab || entity?.tab || 'todo';

    const renderDeskSpec = (customLine, tabOverride = initialDeskTab) => {
      const daily = getDailyProgressInfo();
      const isSeated = Boolean(st.seatedAtDesk && !st.astral);
      const curStatus = getRuliuStatusSafe();
      const tierInfo = getOasisTierSafe();
      const seatStatusNote = isSeated
        ? '你正稳坐转椅忙活，下面三张随身卡可随时记待办写周报、隐私打码、开替身或写短会拍板卡～'
        : '转椅正空着等你落座，下面直接就能用「待办&周报 / 隐私打码 / 替身&短会」三张省心卡～';
      const astralNote = st.astral
        ? `（👻 隐身剩 ${Math.floor(st.astralSec)} 秒，假替身正在【${st.decoy?.deskCode || st.deskCode}】打掩护）`
        : '';

      const choices = [];
      let keySeq = 0;
      const nextKey = () => String(++keySeq);

      if (!st.astral) {
        choices.push(
          isSeated
            ? {
                key: nextKey(),
                label: '🚶 起身溜达',
                variant: 'amber',
                action: () => {
                  if (typeof ds.standFromMyDesk === 'function') {
                    ds.standFromMyDesk();
                  } else {
                    st.seatedAtDesk = false;
                    ds.emit('desk:stood', { deskCode: st.deskCode });
                  }
                  emitVfxBurst(entity?.x, entity?.y, '🚶 起身活动筋骨啦', '#fbbf24');
                  close('stood_up');
                },
              }
            : {
                key: nextKey(),
                label: '🪑 坐回工位',
                variant: 'emerald',
                action: () => {
                  if (global.DioramaEngine && typeof global.DioramaEngine.goSitAtMyDesk === 'function') {
                    close('go_sit');
                    global.DioramaEngine.goSitAtMyDesk();
                    return;
                  }
                  if (typeof ds.sitAtMyDesk === 'function') {
                    ds.sitAtMyDesk();
                  } else {
                    st.seatedAtDesk = true;
                    ds.emit('desk:seated', { deskCode: st.deskCode });
                  }
                  emitVfxBurst(entity?.x, entity?.y, `🪑 已坐回专属工位 ${st.deskCode}`, '#34d399');
                  renderDeskSpec(`🪑 咔哒！你稳稳坐进了专属工位【${st.deskCode}】的转椅上！`);
                },
              }
        );
      }

      if (!daily.boxOpened) {
        const ck = getMorningCheckinInfoSafe();
        choices.push({
          key: nextKey(),
          label: '☀️ 同步状态领元气礼',
          sublabel: `第${ck.totalDays}天`,
          variant: 'amber',
          action: () => openDailyBoxDialogue(entity),
        });
      }

      choices.push({
        key: nextKey(),
        label: '👗 随身换装&可爱形象',
        variant: 'amber',
        action: () => openSelfAvatarWardrobe(entity),
      });

      const checkinBanner = getMorningCheckinInfoSafe();
      const pizzaMeta = getPizzaRoleSafe();
      open({
        id: 'my_desk',
        entity,
        mood: st.astral ? 'cyan' : 'emerald',
        speaker: `🪑 专属工位 · ${st.deskCode}`,
        titleBadge: `${tierInfo.tierBadge}`,
        portrait: st.astral ? 'sprites/char_ghost.webp' : 'svg:otter',
        headerAction: {
          label: '🎲 随机形象',
          action: () => {
            const sp = randomizeAvatarSpeciesSafe(entity);
            const cleanSpName = String(sp.name || sp.label || '小水獭').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D\s]+/u, '').trim();
            say(`🐾 噗噜变身！已随机切换为可爱【${sp.icon || '🐾'} ${cleanSpName}】本体形象！`);
          },
        },
        lines: [
          customLine || `这里是你的专属工位【${st.deskCode}】（当前状态：${curStatus.label}）：随手记 3 件小事下班一键出周报，发 AI 前先打码防泄密，离开座位还能留替身～`,
        ],
        mountCallback: (slotEl) => mountPersonalDeskWorkbench(slotEl, tabOverride),
        choices: [],
      });
    };

    renderDeskSpec();
  }

  function triggerSummonFriendToast(cwId, profile, entity) {
    const ds = getDS();
    const st = getState();
    const alias = profile?.alias || entity?.name || '好友';
    close('summon_friend_toast');
    if (st && st.currentMap !== 'studio') {
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        global.DioramaEngine.switchScene('studio');
      } else if (ds && typeof ds.switchMap === 'function') {
        ds.switchMap('studio');
      }
    }
    if (global.DioramaEngine && typeof global.DioramaEngine.summonFriendToast === 'function') {
      const r = global.DioramaEngine.summonFriendToast(cwId);
      playSfx('coin');
      return r || { ok: true };
    }
    playSfx('coin');
    const px = st?.playerPos?.x ?? entity?.x ?? 0.5;
    const py = st?.playerPos?.y ?? entity?.y ?? 0.55;
    ds?.emit('friend:toastClink', { friendId: cwId, alias, x: px, y: py });
    emitVfxBurst(px, py, `🧋 与 ${alias} 碰杯喝冰拉茶!`, '#fbbf24', 'celebrate');
    notifyWhisper(`🧋 叮！好友【${alias}】端着少甜冰拉茶小跑到你身边碰了个杯：「干完这波准点下班！」`);
    return { ok: true, fallback: true };
  }

  function openCoworkerDialogue(entity, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;
    try { global.OasisHudUnlock?.unlock?.('friends', '💛 好友'); } catch (_) {}

    const cw = entity?.coworker || {};
    const cwId = resolveCwId(entity);
    const profile = getCoworkerProfileSafe(cwId, entity);
    const sprite = entity?.sprite || cw.sprite || 'char_capybara';
    const deskCode = profile.deskCode || entity?.deskCode || cw.deskCode || 'D-12';
    const rawName = profile.anonName || entity?.name || cw.name || '邻座小伙伴';
    const speakerTitle = String(rawName).includes(deskCode) ? rawName : `${rawName} (${deskCode})`;

    const portraitBySprite = {
      char_otter: 'svg:otter',
      seat_otter: 'svg:otter',
      char_shiba: 'svg:barista',
      seat_shiba: 'svg:barista',
      char_redpanda: 'svg:artisan',
      seat_redpanda: 'svg:artisan',
      char_cat: 'svg:broker',
      seat_cat: 'svg:broker',
    };
    const portrait = profile.portrait || portraitBySprite[sprite] || sprite;
    const isFriend = checkIsFriend(cwId);
    const cwOutfit = getCoworkerOutfitSafe(cwId, profile);
    const cwPizzaBadge = stripLegacyLevelFromBadge(profile.pizzaBadge, '🚀ProdBuilder');
    const cwGrowthBadge = profile.growthBadge || '🌟 2阶·巧匠';
    const cwStatusLabel = resolveCoworkerStatusLabelSafe(cw, entity);

    const mountMiniOutfitPreview = (slotEl) => {
      const cvs = slotEl.querySelector('#rpg-cw-outfit-cvs');
      const dw = getWardrobeApi();
      if (!cvs) return;
      if (dw && typeof dw.renderAvatarPreviewCanvas === 'function') {
        try {
          dw.renderAvatarPreviewCanvas(cvs, { coworkerId: cwId, outfitId: cwOutfit.id }, 0);
          cvs.style.width = '36px';
          cvs.style.height = '42px';
          cvs.style.display = 'block';
          return;
        } catch (_) {}
      }
      cvs.style.display = 'none';
    };

    const handleRecruitCw = () => {
      const res = recruitCoworkerToSquadSafe(profile.idx, cwId, profile, entity);
      openCoworkerDialogue(entity, extraOpts);
      if (res?.message) say(`「${res.message}」`);
    };

    // === MODE B: ALREADY EXCLUSIVE FRIEND -> DEPT REVEALED + PIZZA BADGE + SQUAD RECRUIT + 1-ON-1 CHAT ===
    if (isFriend) {
      let unsubChat = null;

      const mountFriendChat = (slotEl) => {
        const inSquad = isCoworkerInSquadSafe(profile.idx, cwId);
        const renderMessagesOnly = () => {
          const scrollBox = slotEl.querySelector('#rpg-friend-chat-scroll');
          if (!scrollBox) return;
          const msgs = getFriendMessages(cwId, entity);
          scrollBox.innerHTML = msgs.map(m => {
            const isMe = m.from === 'me' || m.sender === 'me';
            return `<div class="rpg-fmsg ${isMe ? 'me' : 'them'}"><b>${isMe ? '我' : esc(profile.alias)}：</b>${esc(m.text)}</div>`;
          }).join('');
          scrollBox.scrollTop = scrollBox.scrollHeight;
        };

        slotEl.innerHTML = `
          <div class="rpg-friend-banner">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <canvas id="rpg-cw-outfit-cvs" width="84" height="84" style="width:38px;height:38px;border-radius:11px;background:rgba(0,0,0,0.28);display:none"></canvas>
              <span class="tag amber">🍕 ${esc(cwPizzaBadge)}</span>
              <span class="tag emerald">${esc(cwGrowthBadge)}</span>
              <span class="tag">${esc(cwStatusLabel)}</span>
              <span>🏢 <b>${esc(profile.dept)}</b> · 👗 <b>${esc(cwOutfit.name)}</b></span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              ${inSquad
                ? `<span class="tag emerald">✅ 已在我的 Pizza 小队</span>`
                : `<button type="button" class="btn xs amber" id="rpg-cw-recruit-btn">🍕 邀请加入我的 Pizza 小队</button>`}
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin:2px 0">
            <span style="font-size:12px;font-weight:900;color:#1E1B18">💬 与 TA 自由对话（AI 实时在线）</span>
            <span class="rpg-ai-online-pill">🟢 AI Gateway 实时响应</span>
          </div>
          <div class="rpg-friend-chat-box" id="rpg-friend-chat-scroll"></div>
          <div class="rpg-chip-row" aria-label="好友快捷话题气泡">
            <button type="button" class="rpg-topic-chip" data-fchip="中午去喝拉茶吗？" data-fchat-quick="tea">🧋 中午去喝拉茶吗？</button>
            <button type="button" class="rpg-topic-chip" data-fchip="快看我新换的衣服！" data-fchat-quick="outfit">👗 快看我新换的衣服！</button>
            <button type="button" class="rpg-topic-chip" data-fchip="今晚准点下班溜！" data-fchat-quick="offwork">🌙 今晚准点下班溜！</button>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <input type="text" class="inp" id="rpg-friend-chat-inp" style="flex:1" maxlength="240" autocomplete="off"
              placeholder="自由打字跟 ${esc(profile.alias)} 畅聊（支持中文输入法，回车或点发送）..." />
            <button type="button" class="btn sm primary" id="rpg-friend-chat-send">✨ 发送</button>
          </div>
        `;

        mountMiniOutfitPreview(slotEl);
        renderMessagesOnly();

        const recBtn = slotEl.querySelector('#rpg-cw-recruit-btn');
        if (recBtn) recBtn.addEventListener('click', handleRecruitCw);

        const inp = slotEl.querySelector('#rpg-friend-chat-inp');
        const sendBtn = slotEl.querySelector('#rpg-friend-chat-send');
        let friendImeComposing = false;

        const submitMsg = (txtOverride) => {
          if (friendImeComposing && txtOverride === undefined) return;
          const val = txtOverride !== undefined ? txtOverride : (inp ? inp.value : '');
          const trimmed = String(val || '').trim();
          if (!trimmed) return;
          if (txtOverride === undefined && inp) inp.value = '';
          doSendFriendMessage(cwId, trimmed, entity, () => {
            if (isOpen()) renderMessagesOnly();
          });
          renderMessagesOnly();
          if (inp) inp.focus();
        };

        if (sendBtn) sendBtn.addEventListener('click', () => submitMsg());
        if (inp) {
          inp.addEventListener('compositionstart', () => { friendImeComposing = true; });
          inp.addEventListener('compositionend', () => { friendImeComposing = false; });
          inp.addEventListener('blur', () => { friendImeComposing = false; });
          inp.addEventListener('keydown', ev => {
            ev.stopPropagation();
            if ((ev.key === 'Enter' || ev.code === 'NumpadEnter' || ev.keyCode === 13) && !ev.shiftKey && !ev.isComposing && ev.keyCode !== 229 && !friendImeComposing) {
              ev.preventDefault();
              submitMsg();
            } else if (ev.key === 'Escape' && !ev.isComposing && ev.keyCode !== 229 && !friendImeComposing) {
              ev.preventDefault();
              inp.blur();
            }
          });
          inp.addEventListener('keyup', ev => ev.stopPropagation());
          inp.addEventListener('keypress', ev => ev.stopPropagation());
          if (extraOpts.autoFocusInput) {
            setTimeout(() => { try { inp.focus(); } catch (_) {} }, 60);
          }
        }

        slotEl.querySelectorAll('[data-fchip]').forEach(chip => {
          chip.addEventListener('click', () => {
            submitMsg(chip.getAttribute('data-fchip'));
          });
        });

        if (ds && typeof ds.on === 'function') {
          const off1 = ds.on('friend:chat', renderMessagesOnly);
          const off2 = ds.on('friend:reply', renderMessagesOnly);
          const off3 = ds.on('friend:chatUpdated', renderMessagesOnly);
          const off4 = ds.on('friend:replyReceived', renderMessagesOnly);
          const off5 = ds.on('friend:teaGifted', renderMessagesOnly);
          const off6 = ds.on('state:changed', renderMessagesOnly);
          const off7 = ds.on('friend:chatSent', renderMessagesOnly);
          const off8 = ds.on('friend:messageReplied', renderMessagesOnly);
          unsubChat = () => { off1(); off2(); off3(); off4(); off5(); off6(); off7(); off8(); };
        }
      };

      const todayKey = getSgtTodayInfoSafe().ymd;
      const alreadyGiftedTea = Boolean(
        profile.giftedTeaToday ||
        (st.friendTeaGifted && typeof st.friendTeaGifted === 'object' && st.friendTeaGifted[cwId] === todayKey) ||
        (st.friends && typeof st.friends === 'object' && st.friends[cwId] && st.friends[cwId].lastTeaDate === todayKey)
      );
      const inSquadNow = isCoworkerInSquadSafe(profile.idx, cwId);

      open({
        id: entity?.id || cwId,
        entity,
        disableWalkClose: Boolean(extraOpts.remoteChat),
        mood: 'gold',
        speaker: `💛 好友 · ${profile.alias} (${deskCode})`,
        titleBadge: `${cwPizzaBadge} · ${cwStatusLabel} · 💛 专属好友`,
        portrait,
        lines: [
          extraOpts.justAdded
            ? `🎉 好友申请秒通过！【${profile.dept}】的 ${profile.alias}（${cwPizzaBadge}）笑着点点头：「太开心认识你啦！随时找我聊天或组队共创！」`
            : `「嗨老朋友！我是【${profile.dept}】的 ${profile.alias}（${cwPizzaBadge}）～随时打字畅聊，或邀我进你的 Pizza 异步小队一起共创！」`,
        ],
        mountCallback: mountFriendChat,
        onClose: () => { if (unsubChat) unsubChat(); },
        choices: [
          ...(!inSquadNow ? [{
            key: '1',
            label: '🍕 邀请加入我的 Pizza 异步小队',
            variant: 'amber',
            action: () => handleRecruitCw(),
          }] : []),
          {
            key: '2',
            label: '👗 试穿同款',
            sublabel: cwOutfit.name,
            variant: 'magic',
            action: () => {
              const dw = getWardrobeApi();
              let okRes = null;
              if (dw && typeof dw.tryCoworkerOutfit === 'function') {
                okRes = dw.tryCoworkerOutfit(cwId);
              } else if (dw && typeof dw.equipOutfit === 'function') {
                okRes = dw.equipOutfit(cwOutfit.id);
              } else if (typeof ds.equipOutfit === 'function') {
                okRes = ds.equipOutfit(cwOutfit.id);
              } else {
                if (!st.wardrobe) st.wardrobe = {};
                st.wardrobe.equippedOutfitId = cwOutfit.id;
                st.wardrobe.equippedName = cwOutfit.name;
                ds.emit('wardrobe:changed', { outfitId: cwOutfit.id, name: cwOutfit.name });
                okRes = { ok: true, name: cwOutfit.name };
              }
              playSfx('dress');
              if (okRes && okRes.ok === false && okRes.message) {
                say(safeText(okRes.message, '先解锁这件新衣就能试穿啦～'));
                return;
              }
              const wornName = okRes?.outfit?.name || okRes?.name || cwOutfit.name;
              emitVfxBurst(entity?.x, entity?.y, `👗 已换上同款【${wornName}】!`, '#f472b6', 'celebrate');
              say(`「哇！！你穿上跟我同款的【${wornName}】超精神呀✨！咱们今天穿搭子装一起准点下班！」`);
            },
          },
          {
            key: '3',
            label: alreadyGiftedTea ? '🧋 今日已请茶' : '🧋 请喝拉茶',
            variant: 'emerald',
            action: () => {
              if (typeof ds.giftTeaToFriend === 'function') {
                const res = ds.giftTeaToFriend(cwId);
                if (res && res.ok) {
                  playSfx('coin');
                  emitVfxBurst(entity?.x, entity?.y, `🧋 请 ${profile.alias} 喝拉茶 · 收暖心回礼!`, '#34d399', 'celebrate');
                  say(res.message || `「🧋 哇是热乎乎的少甜南洋拉茶！太懂我啦，回赠你一份小礼物，今天干活更有劲了！」`);
                } else {
                  say(res?.message || `「🧋 今天你已经请 ${profile.alias} 喝过拉茶啦，明天再来碰杯吧～」`);
                }
                return;
              }
              if (!st.friendTeaGifted || typeof st.friendTeaGifted !== 'object') st.friendTeaGifted = {};
              if (st.friendTeaGifted[cwId] === todayKey) {
                say(`「🧋 今天已经请 ${profile.alias} 喝过热拉茶啦，明天再来碰杯收暖心回礼吧～」`);
                return;
              }
              st.friendTeaGifted[cwId] = todayKey;
              ds.addPoints(12, 'challenge');
              ds.updateMats({ leaf: 1 });
              if (!st.friendChats) st.friendChats = {};
              if (!Array.isArray(st.friendChats[cwId])) st.friendChats[cwId] = [];
              st.friendChats[cwId].push({
                from: 'them',
                text: `🧋 收到你的少甜热拉茶啦！回赠你 🍃新鲜绿叶×1 和 +12✨ 下午茶红包，干完活一起准点溜！`,
                ts: '刚刚',
              });
              ds.emit('friend:teaGifted', { cwId, profile, x: entity?.x, y: entity?.y });
              playSfx('coin');
              emitVfxBurst(entity?.x, entity?.y, `🧋 请 ${profile.alias} 喝拉茶 +12✨ +1🍃`, '#34d399', 'celebrate');
              openCoworkerDialogue(entity, { autoFocusInput: true, remoteChat: extraOpts.remoteChat });
              say(`「🧋 ${profile.alias} 开心地喝了一大口热拉茶，顺手塞给你 🍃新鲜绿叶×1 和 +12✨ 暖心回礼！」`);
            },
          },
          {
            key: '4',
            label: '🥂 喊来碰杯',
            variant: 'emerald',
            action: () => triggerSummonFriendToast(cwId, profile, entity),
          },
          {
            key: '5',
            label: '📸 双人合拍',
            variant: 'amber',
            action: () => triggerLookbookSnapshot(entity, { partnerId: cwId }),
          },
        ],
      });
      return;
    }

    // === MODE A: NOT YET FRIEND -> INFO CARD + PIZZA BADGE + SQUAD RECRUIT + 1-CLICK ADD FRIEND ===
    const banterPool = [
      '「嘿嘿，刚在工位点了一下【待办&周报】甩进群里，今晚九点的跨国长会直接改文字对齐，准点下班吃海南鸡饭！」',
      '「你去【🏛️ 东北门·知识画廊】逛过了吗？银狐鉴赏官维克多展出了三大角色压箱底的兜底防错实战秘籍，抄回工位超省心！」',
      '「遇到跨部门协作卡点时，点下面一键邀我进你的 Pizza 异步小队，三角色互补分享实战秘籍超轻松！」',
      '「嘘……我刚在东门基地把好用的小工具种进了空木框田地，顺畅攒够经验升阶啦！」',
    ];
    const astralLine = `（👻 噗嗤……这位同事正扭头瞅着【${st.decoy?.deskCode || st.deskCode}】座位上埋头狂敲键盘的那个「假你」，压根没发现隐身的真你正飘在旁边！）`;
    const pickedBanter = st.astral ? astralLine : banterPool[Math.abs(deskCode.charCodeAt(deskCode.length - 1) || 0) % banterPool.length];

    const mountStrangerCard = (slotEl) => {
      const inSquad = isCoworkerInSquadSafe(profile.idx, cwId);
      slotEl.innerHTML = `
        <div class="rpg-slot-card">
          <div class="rpg-slot-row">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <canvas id="rpg-cw-outfit-cvs" width="84" height="84" style="width:36px;height:36px;border-radius:10px;background:rgba(0,0,0,0.28);display:none"></canvas>
              <b>🪪 ${esc(speakerTitle)}</b>
              <span class="tag amber">🍕 ${esc(cwPizzaBadge)}</span>
              <span class="tag emerald">${esc(cwGrowthBadge)}</span>
              <span class="tag">${esc(cwStatusLabel)}</span>
            </div>
            <span class="tag">👗 今日穿搭：${esc(cwOutfit.name)}</span>
          </div>
          <div class="sec-sub" style="margin:4px 0">💬 当前状态：${esc(cwStatusLabel)} · ${esc(profile.signature)}</div>
          <div class="rpg-slot-row" style="margin-top:6px">
            <span>🏢 所属部门：<b style="color:#fde68a">🔒 结为好友后仅你可见</b></span>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${inSquad
                ? `<span class="tag emerald">✅ 已在我的 Pizza 小队</span>`
                : `<button type="button" class="btn sm amber" id="rpg-stranger-recruit-btn">🍕 邀请加入我的 Pizza 异步小队</button>`}
              <button type="button" class="btn sm primary" id="rpg-add-friend-btn">💛 一键加好友</button>
            </div>
          </div>
        </div>
      `;
      mountMiniOutfitPreview(slotEl);
      const recBtn = slotEl.querySelector('#rpg-stranger-recruit-btn');
      if (recBtn) recBtn.addEventListener('click', handleRecruitCw);
      const addBtn = slotEl.querySelector('#rpg-add-friend-btn');
      if (addBtn) {
        addBtn.addEventListener('click', () => {
          const res = doRequestAddFriend(cwId, entity);
          if (res && res.ok) {
            openCoworkerDialogue(entity, { justAdded: true, autoFocusInput: true });
          }
        });
      }
    };

    const strangerInSquad = isCoworkerInSquadSafe(profile.idx, cwId);

    open({
      id: entity?.id || cwId,
      entity,
      mood: st.astral ? 'cyan' : 'amber',
      speaker: speakerTitle,
      titleBadge: `${cwPizzaBadge} · ${cwStatusLabel} · 🏢部门加好友可见`,
      portrait,
      lines: [pickedBanter],
      mountCallback: mountStrangerCard,
      choices: [
        ...(!strangerInSquad ? [{
          key: '1',
          label: '🍕 邀请加入我的 Pizza 异步小队',
          variant: 'amber',
          action: () => handleRecruitCw(),
        }] : []),
        {
          key: '2',
          label: '👗 试穿同款',
          sublabel: cwOutfit.name,
          variant: 'magic',
          action: () => {
            const dw = getWardrobeApi();
            let okRes = null;
            if (dw && typeof dw.tryCoworkerOutfit === 'function') okRes = dw.tryCoworkerOutfit(cwId);
            else if (dw && typeof dw.equipOutfit === 'function') okRes = dw.equipOutfit(cwOutfit.id);
            else if (typeof ds.equipOutfit === 'function') okRes = ds.equipOutfit(cwOutfit.id);
            playSfx('coin');
            const wornName = okRes?.outfit?.name || okRes?.name || cwOutfit.name;
            emitVfxBurst(entity?.x, entity?.y, `👗 试穿同款【${wornName}】!`, '#f472b6', 'celebrate');
            say(`「✨ 眼光真棒！这身【${wornName}】穿在你身上超合衬！」`);
          },
        },
        {
          key: '3',
          label: st.dailyStrangerTeaDate === getSgtTodayInfoSafe().ymd ? '🧋 再送杯暖心拉茶' : '🧋 放杯热拉茶 (+5✨)',
          variant: 'emerald',
          action: () => {
            const todayKey = getSgtTodayInfoSafe().ymd;
            const firstToday = st.dailyStrangerTeaDate !== todayKey;
            ds.batch(s => {
              s.factors.crossFlow = Math.min(100, (s.factors.crossFlow || 76) + 2);
              if (firstToday) s.dailyStrangerTeaDate = todayKey;
            });
            if (firstToday) {
              ds.addPoints(5, 'challenge');
              emitVfxBurst(entity?.x, entity?.y, '🧋 今日暖心请茶 +5✨', '#34d399');
              say('「哇！谁在我手边放了杯少甜热拉茶？太救命啦（今日首杯暖心礼 +5✨ 已入账），祝好心人写代码零报错！」');
            } else {
              emitVfxBurst(entity?.x, entity?.y, '🧋 暖心拉茶送达~', '#6ee7b7');
              say('「嘿嘿，桌角这杯热拉茶真香！谢谢你的心意，今天一起准点六点半下班哈！」');
            }
          },
        },
      ],
    });
  }

  function openFriendChatById(cwId) {
    const rawStr = String(cwId || '').trim();
    if (rawStr.startsWith('live_') || rawStr.startsWith('peer_')) {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.openLivePeerInteractModal === 'function') {
        close('open_live_peer_chat');
        return coop.openLivePeerInteractModal(rawStr.replace(/^live_/, ''));
      }
    }
    const p = getCoworkerProfileSafe(cwId, null);
    let targetEntity = null;
    if (global.DioramaEngine && typeof global.DioramaEngine.getCoworkers === 'function') {
      const list = global.DioramaEngine.getCoworkers() || [];
      const found = list.find(c => c.id === cwId || c.id === p.id || c.deskCode === cwId || c.deskCode === p.deskCode);
      if (found) {
        targetEntity = {
          id: found.id,
          kind: 'coworker',
          mapId: 'studio',
          deskCode: found.deskCode,
          name: found.name,
          sprite: found.seatSprite || found.sprite,
          x: found.x,
          y: found.y,
          coworker: found,
        };
      }
    }
    if (!targetEntity) {
      targetEntity = { id: p.id || cwId, kind: 'coworker', deskCode: p.deskCode, name: p.anonName };
    }
    openCoworkerDialogue(targetEntity, { autoFocusInput: true, remoteChat: true });
    return true;
  }

  function openFriendsDirectoryDialogue(extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    const coop = global.OasisModules && global.OasisModules.LiveCoop;

    const mountFriendsModal = (slotEl) => {
      const renderRoster = () => {
        if (!slotEl) return;
        const liveHtml = (coop && typeof coop.renderLiveFriendsSectionHtml === 'function')
          ? coop.renderLiveFriendsSectionHtml()
          : '';
        const npcFriends = typeof ds.getFriendsList === 'function' ? ds.getFriendsList() : [];
        const npcHtml = npcFriends.length === 0
          ? `<div style="font-size:11.5px;color:#574B3F;padding:6px 4px;font-weight:700">在办公大厅鼠标直接点击常驻伙伴，即可一键加好友～</div>`
          : npcFriends.map(f => {
              const safeCw = esc(f.cwId || '');
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:11px;background:rgba(15,23,42,0.92);border:1px solid rgba(251,191,36,0.34)">
                  <div style="min-width:0;flex:1">
                    <b style="font-size:12.5px;color:#fde047">💛 ${esc(f.alias)}</b>
                    <span class="tag amber" style="margin-left:5px">🪑 ${esc(f.deskCode)}</span>
                    <div style="font-size:11px;color:#bae6fd;margin-top:2px">${esc(f.trueDept || f.dept || '')}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-shrink:0">
                    <button type="button" class="btn xs emerald" data-npc-chat="${safeCw}">💬 私聊</button>
                  </div>
                </div>
              `;
            }).join('');

        slotEl.innerHTML = `
          ${liveHtml}
          <div style="padding:10px 12px;border-radius:15px;background:rgba(10,16,30,0.94);border:1px solid rgba(251,191,36,0.32)">
            <div style="font-size:12px;font-weight:800;color:#fde68a;margin-bottom:6px">🏢 工区常驻伙伴 (${npcFriends.length})</div>
            <div style="display:grid;gap:5px;max-height:150px;overflow-y:auto">${npcHtml}</div>
          </div>
        `;
        slotEl.querySelectorAll('[data-npc-chat]').forEach(btn => {
          btn.addEventListener('click', () => {
            openFriendChatById(btn.getAttribute('data-npc-chat'));
          });
        });
      };
      renderRoster();
    };

    return open({
      id: 'friends_directory_modal',
      entity: extraOpts.entity || { id: 'friends_directory', kind: 'friends_directory' },
      disableWalkClose: true,
      hideDefaultLeave: true,
      closeLabel: '收起 Esc ×',
      mood: 'amber',
      speaker: '💛 实时联机队友 & 专属好友名录',
      titleBadge: `🟢 在线队友一键互加 · 实时悄悄话`,
      portrait: 'svg:pet',
      lines: ['「✨ 同屏在线队友无需信物即可一键互加好友、挥手打招呼、请喝冰拉茶与实时打字聊天！」'],
      mountCallback: mountFriendsModal,
      choices: [
        {
          key: 'Esc',
          label: '收起 Esc ×',
          variant: 'emerald',
          isLeave: true,
          action: () => close('friends_directory_close'),
        },
      ],
    });
  }

  function makeAnonOasisCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let tail = '';
    for (let i = 0; i < 4; i++) tail += chars[Math.floor(Math.random() * chars.length)];
    return `ANON-OASIS-${tail}`;
  }

  const FEATURED_VOUCHER_FALLBACKS = [
    { id: 'g_grab', icon: '🎟️', name: '绿洲限定贴纸包 / 能量零食礼券', originalCost: 880, discountedCost: 850, discount: 30 },
    { id: 'g_desk_mat', icon: '🖱️', name: '绿洲定制大号护腕桌垫', originalCost: 1680, discountedCost: 1650, discount: 30 },
    { id: 'g_tumbler', icon: '🥤', name: '绿洲萌熊双层不锈钢保温随行杯', originalCost: 2280, discountedCost: 2250, discount: 30 },
    { id: 'g_yakun', icon: '🎁', name: '定制主题周边礼盒', originalCost: 3600, discountedCost: 3570, discount: 30 },
  ];

  const STARLIGHT_TIER_META = [
    { key: 'all',       label: '🌟 全部实物好礼' },
    { key: 'daily',     label: '🎁 实物轻享' },
    { key: 'monthly',   label: '🐻 品牌周边' },
    { key: 'half_year', label: '🎧 数码办公礼' },
    { key: 'yearly',    label: '🏆 季度重磅好礼' },
  ];

  const REBALANCED_RPG_STORE_FLOORS = {
    g_grab: 880,
    g_flex_late: 880,
    g_desk_mat: 1680,
    g_tumbler: 2280,
    g_yakun: 3600,
    g_bear: 4200,
    g_spa: 5800,
    g_xm6: 8800,
    g_dji_pocket4: 8800,
    g_herman_miller: 9800,
    g_nordic_trip: 10800,
    g_swiss_trip: 12800,
  };

  const STARLIGHT_FALLBACK_GOODS = [
    { id: 'g_grab',      tier: 'daily',     tierLabel: '🎁 实物轻享', icon: '🎟️', name: '绿洲限定贴纸包 / 能量零食礼券', cost: 880,  desc: '稳扎稳打参与约 3–4 周即可兑换限定贴纸包或办公能量零食礼盒。' },
    { id: 'g_desk_mat',  tier: 'daily',     tierLabel: '🎁 实物轻享', icon: '🖱️', name: '绿洲定制大号护腕桌垫', cost: 1680, desc: '防滑包边绘本风大号桌垫，线下凭唯一兑换码找行政/BP 领奖，不问姓名工号。' },
    { id: 'g_tumbler',   tier: 'monthly',   tierLabel: '🐻 品牌周边', icon: '🥤', name: '绿洲萌熊双层不锈钢保温随行杯', cost: 2280, desc: '316不锈钢长效保温随行杯，坚持参与约 2 个月可凭唯一兑换码找行政/BP 领实物。' },
    { id: 'g_yakun',     tier: 'monthly',   tierLabel: '🐻 品牌周边', icon: '🎁', name: '定制主题周边礼盒', cost: 3600, desc: '高颜值定制主题周边礼盒，凭唯一兑换码 OASIS-XXXX-XXXX 找行政/BP 领奖。' },
    { id: 'g_spa',       tier: 'half_year', tierLabel: '🎒 数码办公礼', icon: '🎒', name: '品牌联名机能双肩包 / 卫衣礼盒', cost: 5800, desc: '通勤电脑双肩包或重磅卫衣礼盒，唯一兑换码直兑。' },
    { id: 'g_xm6',       tier: 'half_year', tierLabel: '⌨️ 数码办公礼', icon: '⌨️', name: '客制化静音机械键盘', cost: 8800, desc: '办公人气静音机械键盘，凭码找行政/BP 领实物。' },
    { id: 'g_dji_pocket4', tier: 'half_year', tierLabel: '🎧 数码办公礼', icon: '🎧', name: '旗舰主动降噪头戴耳机', cost: 8800, desc: '开放工区一键开启静谧专注结界，唯一兑换码直兑。' },
    { id: 'g_swiss_trip', tier: 'annual',  tierLabel: '🏆 季度重磅好礼', icon: '🎉', name: '高额星享礼卡 / 团队欢聚基金券', cost: 12800, desc: '季度共创重磅好礼，唯一兑换码直兑！' },
  ];

  function normalizeStoreGoodItem(g, featured) {
    if (!g || typeof g !== 'object') return null;
    const id = safeText(g.id || g.goodId, 'g_item');
    const icon = safeText(g.icon || g.emoji, '🎁');
    const name = safeText(g.name || g.title, '星光福利好礼');
    const desc = safeText(g.desc || g.summary || g.subtitle, '');
    const floorCost = REBALANCED_RPG_STORE_FLOORS[id] || 0;
    const rawCost = Math.max(floorCost, Math.max(0, Math.floor(Number(g.cost ?? g.points ?? g.price ?? 0) || 0)));
    const isFeatured = Boolean(featured && (id === featured.id || g.isFeatured || g.featured));
    const effCost = Math.max(floorCost > 0 ? floorCost - 30 : 0, isFeatured
      ? Math.max(1, Math.floor(Number(featured.discountedCost ?? rawCost) || rawCost))
      : Math.max(0, Math.floor(Number(g.finalCost ?? g.discountedCost ?? rawCost) || 0)));
    const origCost = isFeatured
      ? Math.max(effCost, Math.floor(Number(featured.originalCost ?? g.originalCost ?? (effCost + (featured.discount || 30))) || 0))
      : Math.max(0, Math.floor(Number(g.originalCost ?? 0) || 0));
    const reqDays = Math.max(0, Math.floor(Number(
      g.minCheckins ?? g.requiredCheckins ?? g.reqCheckins ?? g.checkinDays ??
      g.requiredDays ?? g.minDays ?? g.unlockDays ?? g.milestoneDays ?? g.targetDays ?? g.streakReq ?? 0
    ) || 0));

    const rawTier = String(g.tier ?? g.tierKey ?? g.category ?? g.cycle ?? g.period ?? '').toLowerCase();
    let tierKey = 'daily';
    if (
      rawTier === 'yearly' || rawTier === 'annual' || rawTier === 'year' || rawTier === '365d' ||
      rawTier === 'tier4' || rawTier === '4' || reqDays >= 300 || /典藏|全家桶|年度|旗舰礼盒/i.test(name)
    ) {
      tierKey = 'yearly';
    } else if (
      rawTier === 'half_year' || rawTier === 'halfyear' || rawTier === 'semiannual' || rawTier === 'semi_annual' ||
      rawTier === '180d' || rawTier === '6m' || rawTier === 'tier3' || rawTier === '3' ||
      (reqDays >= 120 && reqDays < 300) || /降噪耳机|无线耳机|数码办公|半年/i.test(name)
    ) {
      tierKey = 'half_year';
    } else if (
      rawTier === 'monthly' || rawTier === 'month' || rawTier === '30d' ||
      rawTier === 'tier2' || rawTier === '2' ||
      (reqDays >= 14 && reqDays < 120) || /键盘|耳机|降噪/i.test(name) || (effCost >= 450 && effCost < 1500)
    ) {
      tierKey = 'monthly';
    }

    const defaultLabels = {
      daily: '☕ 日常茶饮',
      monthly: '🎁 市场品牌周边',
      half_year: '🎧 数码办公礼',
      yearly: '🏆 品牌典藏礼盒',
    };
    const tierLabel = safeText(
      g.tierLabel || g.tierName || g.tierBadge || g.categoryLabel || g.cycleLabel || g.periodLabel || g.badge,
      defaultLabels[tierKey]
    );
    const stockNote = safeText(g.stockLabel || g.limitLabel || g.limitText || g.tag, '');
    const isGrand = Boolean(g.isGrand || g.grandPrize || g.highlight || tierKey === 'half_year' || tierKey === 'yearly');

    return {
      id,
      icon,
      name,
      desc,
      effCost,
      origCost,
      isFeatured,
      reqDays,
      tierKey,
      tierLabel,
      stockNote,
      isGrand,
    };
  }

  function getTodayFeaturedVoucherSafe() {
    if (global.DioramaEconomy && typeof global.DioramaEconomy.getTodayFeaturedVoucher === 'function') {
      try {
        const fv = global.DioramaEconomy.getTodayFeaturedVoucher();
        if (fv && typeof fv === 'object') {
          const nm = safeText(fv.name || fv.title, '霸王茶姬鲜奶茶券');
          const disc = Number(fv.subsidy ?? fv.discount ?? fv.discountPts ?? 30);
          const curCost = Number(fv.finalCost ?? fv.discountedCost ?? fv.specialCost ?? fv.cost ?? 60);
          const origCost = Number(fv.originalCost ?? (curCost + disc));
          return {
            id: fv.id || fv.goodId || 'g_featured',
            icon: fv.icon || '🌟',
            name: nm,
            discount: disc,
            discountedCost: curCost,
            originalCost: origCost,
          };
        }
      } catch (_) {}
    }
    const seed = getSgtTodayInfoSafe().daySeed;
    return FEATURED_VOUCHER_FALLBACKS[seed % FEATURED_VOUCHER_FALLBACKS.length];
  }

  function openKopitiamBarDialogue(entity, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    let activeStoreTab = extraOpts.tab || 'goods';
    let activeTierFilter = extraOpts.tier || 'all';
    let unsubStore = null;

    const buildKopitiamBadgeText = () => {
      const f = getTodayFeaturedVoucherSafe();
      const wCount = ((typeof ds.getVoucherWallet === 'function' ? ds.getVoucherWallet() : st.voucherWallet) || []).length;
      return `🌟四档好礼 · 立减${f.discount}✨ · 余额${Math.floor(st.points || 0)}✨ · 🎫×${wCount}`;
    };

    const syncKopitiamBadge = () => {
      if (!isOpen() || activeSpec?.id !== 'kopitiam_bar') return;
      const bEl = document.getElementById('oasis-rpg-badge');
      if (bEl) bEl.textContent = buildKopitiamBadgeText();
    };

    const mountStore = (slotEl, tabOverride) => {
      if (tabOverride) activeStoreTab = tabOverride;

      const quickRedeemDailyGood = (goodId, labelZh, costPts) => {
        if (global.DioramaEconomy && typeof global.DioramaEconomy.redeemStore === 'function') {
          const r = global.DioramaEconomy.redeemStore(goodId);
          syncKopitiamBadge();
          mountStore(slotEl, activeStoreTab);
          if (r && r.message) say(safeText(r.message));
          return;
        }
        if (typeof ds.redeemStoreGood === 'function') {
          const r = ds.redeemStoreGood(goodId);
          syncKopitiamBadge();
          mountStore(slotEl, activeStoreTab);
          if (r && r.message) say(safeText(r.message));
          return;
        }
        if ((st.points || 0) < costPts) {
          say(`「💡 差一点点星光就能换【${labelZh}】啦（需 ${costPts}✨，当前 ${Math.floor(st.points || 0)}✨），完成今日元气小目标或收一波工坊就能秒兑！」`);
          return;
        }
        ds.addPoints(-costPts, 'store_redeem');
        const code = makeAnonOasisCode();
        if (!Array.isArray(st.voucherWallet)) st.voucherWallet = [];
        st.voucherWallet.unshift({
          id: `vw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          goodId,
          icon: '🧋',
          name: labelZh,
          tierLabel: '🎁 市场品牌周边礼遇 · 匿名核销码直兑',
          code,
          used: false,
          ts: '刚刚',
        });
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, `🧋 ${labelZh} 秒兑成功!`, '#fbbf24', 'celebrate');
        syncKopitiamBadge();
        mountStore(slotEl, activeStoreTab);
        say(`「🧋 一键出餐！【${labelZh}】（匿名核销码：${code}）已收进你的福利卡包！」`);
      };

      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderStorePanel === 'function') {
        const featQuick = getTodayFeaturedVoucherSafe();
        slotEl.innerHTML = `
          <div class="rpg-dept-pill-bar" style="justify-content:space-between;border-color:rgba(251,191,36,0.52);background:rgba(46,28,12,0.72)">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <span style="font-size:11px;color:#fde68a;font-weight:800">⚡ 大厅吧台匿名秒兑（补贴 -${featQuick.discount}✨ · ANON-OASIS-XXXX）：</span>
              <button type="button" class="rpg-dept-pill active" data-quick-bar-id="${esc(featQuick.id)}" data-quick-bar-name="${esc(featQuick.name)}" data-quick-bar-cost="${featQuick.discountedCost}">
                ${esc(featQuick.icon)} 今日补贴·${esc(featQuick.name)} (${featQuick.discountedCost}✨)
              </button>
              <button type="button" class="rpg-dept-pill" data-quick-bar-id="g_grab" data-quick-bar-name="绿洲限定贴纸包 / 能量零食礼券" data-quick-bar-cost="880">🎟️ 限定贴纸礼券 (880✨)</button>
              <button type="button" class="rpg-dept-pill" data-quick-bar-id="g_desk_mat" data-quick-bar-name="绿洲定制大号护腕桌垫" data-quick-bar-cost="1680">🖱️ 定制桌垫 (1,680✨)</button>
              <button type="button" class="rpg-dept-pill" data-quick-bar-id="g_tumbler" data-quick-bar-name="绿洲萌熊双层不锈钢保温随行杯" data-quick-bar-cost="2280">🥤 保温随行杯 (2,280✨)</button>
            </div>
            <button type="button" class="btn xs amber" id="rpg-bar-go-palace">👑 南门·市场品牌周边礼遇</button>
          </div>
          <div id="rpg-kopitiam-econ-subhost"></div>
        `;
        slotEl.querySelectorAll('[data-quick-bar-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            quickRedeemDailyGood(
              btn.getAttribute('data-quick-bar-id'),
              btn.getAttribute('data-quick-bar-name'),
              Number(btn.getAttribute('data-quick-bar-cost')) || 60
            );
          });
        });
        const pBtn = slotEl.querySelector('#rpg-bar-go-palace');
        if (pBtn) pBtn.addEventListener('click', () => teleportToMapSafe('palace'));

        const subHost = slotEl.querySelector('#rpg-kopitiam-econ-subhost');
        const econTab = (!activeStoreTab || activeStoreTab === 'shop') ? 'goods' : activeStoreTab;
        global.DioramaEconomy.renderStorePanel(subHost || slotEl, {
          tab: econTab,
          subTab: econTab,
          tier: activeTierFilter !== 'all' ? activeTierFilter : undefined,
        });
        return;
      }

      const renderFallbackStore = () => {
        const vouchers = (typeof ds.getVoucherWallet === 'function' ? ds.getVoucherWallet() : st.voucherWallet) || [];
        const isWalletView = activeStoreTab === 'wallet' || activeStoreTab === 'vouchers';

        if (isWalletView) {
          slotEl.innerHTML = `
            <div class="rpg-dept-pill-bar">
              <button type="button" class="rpg-dept-pill" data-stab="goods">🌟 星光福利柜台</button>
              <button type="button" class="rpg-dept-pill active" data-stab="wallet">🎫 我的福利卡包 (${vouchers.length})</button>
            </div>
            ${vouchers.length === 0
              ? `<div class="rpg-slot-card"><div class="sec-sub">🎫 卡包里还没有兑换券呢！切回【🌟 星光福利柜台】，咖啡茶饮与市场品牌周边礼遇均可凭匿名核销码 (ANON-OASIS-XXXX) 直兑～</div></div>`
              : `<div class="rpg-mini-grid">${vouchers.map(v => `
                  <div class="rpg-slot-card">
                    <div class="rpg-slot-row">
                      <b>${esc(v.icon || '🎫')} ${esc(v.name || v.title || '福利兑换券')}</b>
                      <span class="tag ${v.used ? '' : 'emerald'}">${v.used ? '✅ 已核销' : '🟢 待使用'}</span>
                    </div>
                    ${v.tierLabel ? `<div class="sec-sub" style="margin-top:2px;color:#fde68a">${esc(v.tierLabel)}</div>` : ''}
                    <div class="sec-sub" style="margin:4px 0">匿名核销码：<b>${esc(v.code || makeAnonOasisCode())}</b></div>
                    <div style="display:flex;gap:6px">
                      <button type="button" class="btn xs primary" data-vcopy="${esc(v.code || '')}">📋 复制券码</button>
                      ${!v.used ? `<button type="button" class="btn xs amber" data-vuse="${esc(v.id || '')}">✅ 标记已核销</button>` : ''}
                    </div>
                  </div>
                `).join('')}</div>`}
          `;
          slotEl.querySelectorAll('[data-stab]').forEach(b => b.addEventListener('click', () => {
            activeStoreTab = b.getAttribute('data-stab');
            renderFallbackStore();
          }));
          slotEl.querySelectorAll('[data-vcopy]').forEach(b => b.addEventListener('click', () => {
            safeCopyText(b.getAttribute('data-vcopy'));
            playSfx('coin');
            say('🎫 福利核销码已复制好啦，凭码即可直接兑换核销！');
          }));
          slotEl.querySelectorAll('[data-vuse]').forEach(b => b.addEventListener('click', () => {
            const vid = b.getAttribute('data-vuse');
            if (typeof ds.markVoucherUsed === 'function') ds.markVoucherUsed(vid);
            else {
              const foundV = vouchers.find(x => String(x.id) === String(vid));
              if (foundV) foundV.used = true;
            }
            renderFallbackStore();
          }));
          return;
        }

        const featNow = getTodayFeaturedVoucherSafe();
        const rawSourceGoods = (Array.isArray(ds.STORE_GOODS) && ds.STORE_GOODS.length > 0)
          ? ds.STORE_GOODS
          : STARLIGHT_FALLBACK_GOODS;
        const normalizedGoods = rawSourceGoods
          .map(g => normalizeStoreGoodItem(g, featNow))
          .filter(Boolean);
        const visibleGoods = activeTierFilter === 'all'
          ? normalizedGoods
          : normalizedGoods.filter(item => item.tierKey === activeTierFilter);
        const shownList = visibleGoods.length > 0 ? visibleGoods : normalizedGoods;
        const checkinDays = getMorningCheckinInfoSafe().totalDays;
        const curPts = Math.floor(st.points || 0);

        slotEl.innerHTML = `
          <div class="rpg-dept-pill-bar">
            <button type="button" class="rpg-dept-pill active" data-stab="goods">🌟 星光福利柜台</button>
            <button type="button" class="rpg-dept-pill" data-stab="wallet">🎫 我的福利卡包 (${vouchers.length})</button>
            <span style="width:1px;height:14px;background:rgba(251,191,36,0.28);margin:0 2px"></span>
            ${STARLIGHT_TIER_META.map(tm => `
              <button type="button" class="rpg-dept-pill ${activeTierFilter === tm.key ? 'active' : ''}" data-stier="${esc(tm.key)}">
                ${esc(tm.label)}
              </button>
            `).join('')}
            <span data-econ-starlight-live="1" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#3b2606;border:1px solid #f59e0b;color:#fef08a;font-size:11.5px;font-weight:800;white-space:nowrap">✦ 当前星光：${curPts} ✨</span>
          </div>
          <div class="rpg-mini-grid">
            ${shownList.map(item => {
              const daysMet = item.reqDays <= 0 || checkinDays >= item.reqDays;
              const ptsMet = curPts >= item.effCost;
              const canRedeem = daysMet && ptsMet;
              const cardStyle = item.isGrand
                ? 'border-color:rgba(253,224,71,0.68);background:linear-gradient(135deg,rgba(78,46,16,0.52) 0%,rgba(18,24,38,0.95) 100%)'
                : '';
              const btnLabel = !daysMet
                ? `☀️ 需打卡 ${item.reqDays} 天 (差${item.reqDays - checkinDays}天)`
                : !ptsMet
                  ? `差 ${Math.max(1, item.effCost - curPts)}✨ 积分`
                  : `✨ 立即兑换 (${item.effCost}✨)`;
              return `
                <div class="rpg-slot-card" style="${cardStyle}">
                  <div class="rpg-slot-row">
                    <b>${esc(item.icon)} ${esc(item.name)}</b>
                    <span class="tag amber">${item.effCost} ✨${item.origCost > item.effCost ? ` · 原${item.origCost}✨` : ''}</span>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">
                    <span class="tag ${item.isGrand ? 'amber' : 'blue'}">${esc(item.tierLabel)}</span>
                    ${item.isFeatured ? `<span class="tag emerald">🌟 今日补贴立减${featNow.discount}✨</span>` : ''}
                    ${item.reqDays > 0 ? `<span class="tag ${daysMet ? 'emerald' : 'violet'}">☀️ 打卡 ${checkinDays}/${item.reqDays} 天</span>` : ''}
                    ${item.stockNote ? `<span class="tag">${esc(item.stockNote)}</span>` : ''}
                  </div>
                  <div class="sec-sub" style="margin:5px 0 7px">${esc(item.desc)}</div>
                  <button type="button" class="btn sm ${canRedeem ? (item.isGrand ? 'amber' : 'primary') : ''}" data-redeem-id="${esc(item.id)}">
                    ${esc(btnLabel)}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `;

        slotEl.querySelectorAll('[data-stab]').forEach(b => b.addEventListener('click', () => {
          activeStoreTab = b.getAttribute('data-stab');
          renderFallbackStore();
        }));
        slotEl.querySelectorAll('[data-stier]').forEach(b => b.addEventListener('click', () => {
          activeTierFilter = b.getAttribute('data-stier') || 'all';
          renderFallbackStore();
        }));
        slotEl.querySelectorAll('[data-redeem-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            const gid = btn.getAttribute('data-redeem-id');
            if (global.DioramaEconomy && typeof global.DioramaEconomy.redeemStore === 'function') {
              global.DioramaEconomy.redeemStore(gid);
            } else if (typeof ds.redeemStoreGood === 'function') {
              ds.redeemStoreGood(gid);
            } else {
              const picked = normalizedGoods.find(x => x.id === gid);
              if (!picked) return;
              if (picked.reqDays > 0 && checkinDays < picked.reqDays) {
                say(`「☀️ 这份大奖需要累计早安打卡满 ${picked.reqDays} 天（当前 ${checkinDays} 天，周末休假不断签），坚持打卡很快就能抱回家啦！」`);
                return;
              }
              if ((st.points || 0) < picked.effCost) {
                const nowPts = Math.floor(st.points || 0);
                const lack = Math.max(1, picked.effCost - nowPts);
                const warnMsg = `⚠️ 星光还差 ${lack} ✨（当前 ${nowPts}✨ / 需要 ${picked.effCost}✨），去东门基地收波星光或传作品再来换吧！`;
                playSfx('error');
                say(warnMsg);
                notifyWhisper(warnMsg);
                return;
              }
              ds.addPoints(-picked.effCost, 'store_redeem');
              const code = makeAnonOasisCode();
              if (gid === 'g_potion') {
                st.potions = (st.potions || 0) + 1;
              } else if (gid === 'g_boost') {
                const bonus = Math.max(24, (typeof ds.calcHourlyRate === 'function' ? ds.calcHourlyRate() : 12) * 2);
                ds.addPoints(bonus, 'store_boost');
              } else {
                if (!Array.isArray(st.voucherWallet)) st.voucherWallet = [];
                st.voucherWallet.unshift({
                  id: `vw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  goodId: picked.id,
                  icon: picked.icon,
                  name: picked.name,
                  tierLabel: picked.tierLabel,
                  code,
                  used: false,
                  ts: '刚刚',
                });
              }
              ds.setLiveLog(`🎁 兑换成功【${picked.name}】！核销码：${code}`);
              emitVfxBurst(entity?.x, entity?.y, `🎁 ${picked.icon} 到手啦!`, '#fbbf24', 'celebrate');
              playSfx('coin');
              say(`「🎁 恭喜拿下【${picked.icon} ${picked.name}】！专属核销凭证（${code}）已收进你的【🎫 福利卡包】啦！」`);
            }
            syncKopitiamBadge();
            renderFallbackStore();
          });
        });
      };
      renderFallbackStore();
    };

    const featured = getTodayFeaturedVoucherSafe();
    const mutedNow = isMutedSafe();

    if (ds && typeof ds.on === 'function') {
      const off1 = ds.on('state:changed', syncKopitiamBadge);
      const off2 = ds.on('store:redeemed', syncKopitiamBadge);
      unsubStore = () => { off1(); off2(); };
    }

    open({
      id: 'kopitiam_bar',
      entity,
      mood: 'amber',
      speaker: '🧋 星光福利社 · 茶水间阿林叔',
      titleBadge: buildKopitiamBadgeText(),
      portrait: 'svg:barista',
      lines: [
        `「靓仔来啦！阿林叔的【星光福利社】主打咖啡茶饮与市场品牌周边礼遇：现磨咖啡、霸王茶姬（今日补贴【${featured.icon}${featured.name}】立减${featured.discount}✨仅${featured.discountedCost}✨）、定制卫衣、机械键盘与降噪耳机均可纯用 ✨星光积分换取匿名核销码（ANON-OASIS-XXXX）直兑，快挑吧！」`,
      ],
      mountCallback: (el) => mountStore(el, activeStoreTab),
      onClose: () => { if (unsubStore) unsubStore(); },
      choices: [
        {
          key: '1',
          label: '👑 去南门【皇家星光珍宝殿】',
          variant: 'amber',
          action: () => {
            close('enter_royal_palace');
            if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
              global.DioramaEngine.switchScene('palace', { viaPortal: true });
            } else if (ds && typeof ds.switchMap === 'function') {
              ds.switchMap('palace');
            }
          },
        },
        {
          key: '2',
          label: (!mutedNow && st.soundOn !== false) ? '🔇 安心静音' : '🔊 开启音效',
          variant: 'emerald',
          action: () => {
            if (typeof ds.toggleAudioMuted === 'function') {
              ds.toggleAudioMuted();
            } else {
              st.audioMuted = !Boolean(st.audioMuted);
            }
            if (!isMutedSafe() && !st.soundOn) {
              if (global.DioramaUI && typeof global.DioramaUI.toggleSound === 'function') global.DioramaUI.toggleSound();
              else st.soundOn = true;
            }
            const nowMuted = isMutedSafe();
            openKopitiamBarDialogue(entity, { tab: activeStoreTab, tier: activeTierFilter });
            say(nowMuted
              ? '「🔇 已切入安心静音模式！开放工区逛福利社绝对零发声，随时可切回音效～」'
              : '「🔊 叮～轻柔的茶水间手冲声与八音盒音效打开啦！」');
          },
        },
      ],
    });
  }

  // === MAP 8: `palace` (👑 皇家星光珍宝殿 · 四档高定心愿福利商城) ===
  function openPalaceMallDialogue(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const initTab = extraOpts.tab || entity?.storeTab || 'goods';
    const initTier = extraOpts.tier || entity?.storeTier || 'all';
    const pinGoalId = extraOpts.pinGoalId || entity?.pinGoalId || null;

    if (pinGoalId && typeof ds.setPinnedStoreGoal === 'function') {
      try { ds.setPinnedStoreGoal(pinGoalId, { silent: true }); } catch (_) {}
    }

    const eid = String(entity?.id || 'palace_concierge');
    const pLang = RPG_TREE_I18N[getRpgLang()] || RPG_TREE_I18N.zh;
    let speakerTitle = pLang.palaceSpeaker;
    let greetingLine = pLang.palaceGreeting;
    if (eid === 'palace_pocket4_vault') {
      speakerTitle = '🎧 数码办公实物展柜 · 星光兑换';
      greetingLine = '「这里陈列着人气数码办公实物好礼——旗舰降噪耳机（8,800✨）与静音机械键盘（8,800✨）！用星光即可生成 OASIS-XXXX-XXXX 唯一兑换码，线下找行政/BP 领奖，全程不问姓名工号！」';
    } else if (eid === 'palace_swiss_vault') {
      speakerTitle = '🏆 季度重磅实物展柜 · 星光兑换';
      greetingLine = '「这里是品牌旗舰实物好礼展柜，兑换后生成唯一 OASIS 兑换码，线下凭码领奖无隐私负担！」';
    } else if (eid === 'palace_monthly_vault') {
      speakerTitle = '🎁 品牌限定实物展柜 · 星光兑换';
      greetingLine = '「这里有定制桌垫（1,680✨）、绿洲萌熊双层保温随行杯（2,280✨）、定制周边礼盒（3,600✨）等实物好礼，凭 OASIS 唯一兑换码找行政/BP 领实物！」';
    } else if (eid === 'palace_voucher_vault') {
      speakerTitle = '🎟️ 我的兑换码 · 星光兑换';
      greetingLine = '「这里妥善保存着你已兑换的所有 OASIS-XXXX-XXXX 唯一兑换码，随时一键复制，线下凭码找行政/BP 领奖，全程不问姓名工号！」';
    }

    const buildPalaceBadge = () => {
      const curPts = Math.floor(st.points || 0).toLocaleString();
      const chk = getMorningCheckinInfoSafe().totalDays;
      return `✨星光余额 ${curPts} · ☀️累计打卡 ${chk}天 · 零扣建材`;
    };

    let unsubPalace = null;
    if (ds && typeof ds.on === 'function') {
      const syncB = () => {
        if (!isOpen() || activeSpec?.id !== eid) return;
        const bEl = document.getElementById('oasis-rpg-badge');
        if (bEl) bEl.textContent = buildPalaceBadge();
      };
      const o1 = ds.on('state:changed', syncB);
      const o2 = ds.on('economy:redeemed', syncB);
      unsubPalace = () => { o1(); o2(); };
    }

    open({
      id: eid,
      entity,
      mood: 'gold',
      speaker: speakerTitle,
      titleBadge: buildPalaceBadge(),
      portrait: 'svg:butler',
      lines: [greetingLine],
      mountCallback: (slotEl) => {
        if (global.DioramaEconomy && typeof global.DioramaEconomy.renderStorePanel === 'function') {
          global.DioramaEconomy.renderStorePanel(slotEl, { tab: initTab, tier: initTier });
        } else {
          openKopitiamBarDialogue(entity, { tab: initTab, tier: initTier });
        }
      },
      onClose: () => { if (unsubPalace) unsubPalace(); },
      choices: st.currentMap === 'palace' ? [
        {
          key: '1',
          label: pLang.palaceLeave,
          variant: 'emerald',
          action: () => {
            close('leave_palace');
            if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
              global.DioramaEngine.switchScene('studio', { x: 0.500, y: 0.785 });
            } else if (ds && typeof ds.switchMap === 'function') {
              ds.switchMap('studio', { x: 0.500, y: 0.785, viaPortal: true });
            }
          },
        },
      ] : [],
    });
  }

  // === v6.0 12-Badge Oasis Growth Album (`🏅 我的绿洲成长徽章册`) ===
  function getAchievementsBundleSafe() {
    const ds = getDS();
    const st = getState() || {};

    if (ds && typeof ds.getAchievements === 'function') {
      try {
        const raw = ds.getAchievements();
        const rawList = Array.isArray(raw) ? raw : (raw?.list || raw?.badges || raw?.items || null);
        if (Array.isArray(rawList) && rawList.length > 0) {
          const normalized = rawList.map((b, i) => ({
            id: b.id || `ach_${i + 1}`,
            icon: b.icon || '🏅',
            title: b.title || b.name || `绿洲徽章 #${i + 1}`,
            desc: b.desc || b.condition || b.hint || '在绿洲日常漫游互动即可自动点亮',
            unlocked: Boolean(b.unlocked || b.achieved || b.done),
            progressText: b.progressText || b.progressLabel || (b.unlocked ? '已点亮' : (b.progress !== undefined && b.target !== undefined ? `${b.progress}/${b.target}` : '待解锁')),
            rewardPts: Number(b.rewardPts || b.reward || 20),
          }));
          const unlockedCount = normalized.filter(x => x.unlocked).length;
          return { list: normalized, unlockedCount, totalCount: normalized.length };
        }
      } catch (_) {}
    }

    const friendCount = st.friends ? Object.keys(st.friends).filter(k => st.friends[k]).length : 0;
    const builtCount = Array.isArray(st.pads) ? st.pads.filter(p => p && p.buildingId).length : 0;
    const hasKiosk = checkHasFriendKiosk();
    const daily = getDailyProgressInfo();
    const wInfo = getWardrobeSummarySafe();
    const hasTea = Boolean(
      (st.friendTeaGifts && Object.keys(st.friendTeaGifts).length > 0) ||
      (st.friendTeaGifted && Object.keys(st.friendTeaGifted).length > 0)
    );
    const hasSnapshot = Boolean(st.wardrobe?.snapshotCount > 0 || st.wardrobe?.lastSnapshotDate || st._lastSnapshotDate);

    const fallbackDefs = [
      { id: 'ach_tree',       icon: '🌱', title: '初探大树',     desc: '第一次走进北门水镜庭院看望咱组大树',               unlocked: Boolean(st.sanctuaryRevealed) },
      { id: 'ach_blindbox',   icon: '☀️', title: '元气开工王',   desc: '在固定工位一键同步今日团队IM状态开启元气一天',         unlocked: Boolean(daily.boxOpened) },
      { id: 'ach_wardrobe',   icon: '👗', title: '百变穿搭客',   desc: '点自己小人打开随身衣橱换新衣或切换 Pizza 角色',     unlocked: wInfo.equippedId !== 'outfit_001' || wInfo.unlockedCount > 68 },
      { id: 'ach_polaroid',   icon: '📸', title: '拍立得星探',   desc: '在随身衣橱拍下第一张今日穿搭拍立得画报卡',         unlocked: hasSnapshot },
      { id: 'ach_kiosk',      icon: '💌', title: '筑铺交友家',   desc: '在东门部门基地亲手盖起一座【同心茶叙小铺】',       unlocked: hasKiosk },
      { id: 'ach_friend',     icon: '💛', title: '知心老友',     desc: '在大厅一键结交第 1 位专属工位好友',                 unlocked: friendCount >= 1, progressText: `${friendCount}/1` },
      { id: 'ach_tea',        icon: '🧋', title: '南洋请茶王',   desc: '请专属好友喝一杯热腾腾的少甜南洋拉茶',             unlocked: hasTea },
      { id: 'ach_gardens',    icon: '🌈', title: '部门串门侠',   desc: '在东门基地串门逛 11 部门兄弟 Skill 基地或集章',           unlocked: Boolean(st.activeNeighborDeptId && st.activeNeighborDeptId !== 'dept_agent') || Boolean(st.deptCoopBasket?.progress > 0) },
      { id: 'ach_ontime',     icon: '💻', title: '准点下班达人', desc: '在 D-08 随身效率台记待办或一键生成下班小结',       unlocked: Boolean(st.deskSummaryRewardDate || st._deskSummaryRewarded) },
      { id: 'ach_builder',    icon: '🏡', title: '巧手鲁班',     desc: '在东门部门基地拥有 3 座及以上产积分小工坊',       unlocked: builtCount >= 3, progressText: `${Math.min(3, builtCount)}/3` },
      { id: 'ach_bazaar',     icon: '🐪', title: '丝路淘金客',   desc: '找东门基地游走商人老墨传 AI 秘籍或互换建材',       unlocked: Boolean((st.tradeReceipts && st.tradeReceipts.length > 0)) },
      { id: 'ach_lighthouse', icon: '🔮', title: '灯塔守心人',   desc: '去西门海边灯塔找老爷爷聊心事熬出悄悄话药水',       unlocked: Number(st.secretElixirs || 0) > 0 },
    ];

    const list = fallbackDefs.map(b => ({
      id: b.id,
      icon: b.icon,
      title: b.title,
      desc: b.desc,
      unlocked: b.unlocked,
      progressText: b.unlocked ? '已点亮' : (b.progressText || '待解锁'),
      rewardPts: 20,
    }));
    return { list, unlockedCount: list.filter(x => x.unlocked).length, totalCount: list.length };
  }

  // v21.0 Center Holo Console (`openHoloConsoleDialogue` · Sleek 6-Map AI-Native Oasis Overview & Executive Pitch Deck Launcher · ZERO Self-Test Exam Cabin!)
  function openHoloConsoleDialogue(entity, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    let activeHoloTab = extraOpts.tab || entity?.tab || 'overview';
    let unsubHolo = null;

    const mountHoloPanel = (slotEl, tabOverride) => {
      if (tabOverride) activeHoloTab = tabOverride;

      const render = () => {
        const ach = getAchievementsBundleSafe();
        const shield = ds.getSgShieldStatus();
        const myPizza = getPizzaRoleSafe();
        const curMap = st.currentMap || 'studio';

        const tabBarHtml = `
          <div class="rpg-dept-pill-bar">
            <button type="button" class="rpg-dept-pill ${activeHoloTab === 'overview' ? 'active' : ''}" data-htab="overview">
              🌐 六大地图总览 &amp; 高管简报
            </button>
            <button type="button" class="rpg-dept-pill ${activeHoloTab === 'badges' ? 'active' : ''}" data-htab="badges">
              🏅 绿洲成长徽章册 (${ach.unlockedCount}/${ach.totalCount})
            </button>
            <button type="button" class="rpg-dept-pill ${activeHoloTab === 'weather' ? 'active' : ''}" data-htab="weather">
              🌤️ 本部门世界树三态预览
            </button>
          </div>
        `;

        if (activeHoloTab === 'overview') {
          const tierInfo = getOasisTierSafe();
          slotEl.innerHTML = `
            ${tabBarHtml}
            <div class="rpg-imprint-banner" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <span>🧭 <b>绿洲七景联动 · 自然阶梯成长</b>：当前角色 <b>${esc(myPizza.badge)}</b> · 成长等阶 <b>${esc(tierInfo.tierBadge)}</b>（进度 ${tierInfo.pct}%）—— 上传作品或互动共鸣即可自然升阶！</span>
              <div style="display:inline-flex;gap:6px;flex-wrap:wrap">
                <a href="admin.html" target="_blank" rel="noopener" class="btn xs emerald">📊 管理后台 (admin.html)</a>
                <a href="pitch.html" target="_blank" rel="noopener" class="btn xs amber">📽️ 汇报简报 (pitch.html)</a>
              </div>
            </div>
            <div class="rpg-mini-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
              ${SIX_CARDINAL_MAPS.map(m => {
                const isHere = curMap === m.id;
                return `
                  <div class="rpg-slot-card" style="${isHere ? 'border-color:rgba(52,211,153,0.78);background:rgba(8,48,36,0.55)' : ''}">
                    <div class="rpg-slot-row">
                      <b>${esc(m.shortLabel)}</b>
                      <button type="button" class="btn xs ${isHere ? 'emerald' : 'amber'}" data-holo-teleport="${esc(m.id)}">
                        ${isHere ? '📍 当前所在' : '✨ 一键直达'}
                      </button>
                    </div>
                    <div class="sec-sub" style="margin-top:3px">${esc(m.desc)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          `;

          slotEl.querySelectorAll('[data-holo-teleport]').forEach(btn => {
            btn.addEventListener('click', () => {
              const mapId = btn.getAttribute('data-holo-teleport');
              teleportToMapSafe(mapId);
            });
          });
        } else if (activeHoloTab === 'weather') {
          const revealedNote = st.sanctuaryRevealed
            ? `当前本部门世界树状态：<b>${esc(ds.getVisibleTreeSummary().tagZh)}</b>（仅本部门成员可见）`
            : `<span style="color:#fde68a">🔒 小提示：点下面按钮可体验世界树三态变化，点底部传送栏【🌳 世界树】即可亲眼查看！</span>`;

          slotEl.innerHTML = `
            ${tabBarHtml}
            <div class="rule-banner">
              🔒 部门权限隔离 · 仅本部门成员可见 · 零工号零手机号<br/>
              ${revealedNote}
            </div>
            <div class="rpg-slot-card">
              <div class="sec-title">
                <span>🎛️ 演示体验开关 · 一键预览本部门世界树三种真实状态</span>
                <a href="admin.html" target="_blank" rel="noopener" class="btn xs emerald">📊 打开管理后台 (admin.html)</a>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
                <button type="button" class="btn xs emerald" data-sim-mode="thriving">🌳 绿意盎然（正向建议充沛）</button>
                <button type="button" class="btn xs amber" data-sim-mode="withered">🍂 枝叶微枯（痛点占比偏高）</button>
                <button type="button" class="btn xs blue" data-sim-mode="petrified">❄️ 静默结冰（近期互动偏少）</button>
              </div>
            </div>
          `;
          slotEl.querySelectorAll('[data-sim-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
              const m = btn.getAttribute('data-sim-mode');
              ds.setTreeMode(m, { broadcast: true });
              playSfx('astral');
              say('✨ 本部门世界树状态已切换并实时同步全员！点击底部【🌳 世界树】传送即可查看实时共鸣墙与大树特效！');
              render();
            });
          });
        } else {
          slotEl.innerHTML = `
            ${tabBarHtml}
            <div class="rpg-mini-grid" style="grid-template-columns:repeat(auto-fit,minmax(195px,1fr))">
              ${ach.list.map(b => `
                <div class="rpg-slot-card" style="${b.unlocked ? 'border-color:rgba(251,191,36,0.72);background:linear-gradient(135deg,rgba(92,52,18,0.46) 0%,rgba(24,20,16,0.92) 100%)' : 'opacity:0.86'}">
                  <div class="rpg-slot-row">
                    <b>${esc(b.icon)} ${esc(b.title)}</b>
                    <span class="tag ${b.unlocked ? 'amber' : ''}">${b.unlocked ? `✨ 已点亮 +${b.rewardPts}✨` : `🔒 ${esc(b.progressText)}`}</span>
                  </div>
                  <div class="sec-sub" style="margin-top:4px">${esc(b.desc)}</div>
                </div>
              `).join('')}
            </div>
          `;
        }

        slotEl.querySelectorAll('[data-htab]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeHoloTab = btn.getAttribute('data-htab');
            render();
          });
        });
      };

      render();
      if (ds && typeof ds.on === 'function') {
        const off1 = ds.on('achievement:unlocked', render);
        const off2 = ds.on('state:changed', render);
        unsubHolo = () => { off1(); off2(); };
      }
    };

    const achNow = getAchievementsBundleSafe();

    open({
      id: 'holo_console',
      entity,
      disableWalkClose: !Number.isFinite(entity?.x) || Boolean(extraOpts.remoteOpen),
      mood: activeHoloTab === 'badges' ? 'gold' : 'cyan',
      speaker: `💎 中央六大地图传送台 · 🏅(${achNow.unlockedCount}/${achNow.totalCount})`,
      titleBadge: `六图一键直达 · 高管简报启动器 · 自然升阶成长`,
      portrait: 'svg:holo',
      lines: [
        `「叮✨～欢迎来到大厅中央传送台！支持直达六大主地图（🏢大厅 / 🌳北门世界树 / 🏛️东北知识画廊 / 🏡东门部门 Skill 基地 / 👑南门皇家珍宝殿 / 🗼西门海边灯塔），或翻开高管汇报简报与成长徽章册！」`,
      ],
      mountCallback: (el) => mountHoloPanel(el, activeHoloTab),
      onClose: () => { if (unsubHolo) unsubHolo(); },
      choices: [
        {
          key: '1',
          label: '📽️ 打开高管汇报简报',
          variant: 'amber',
          action: () => {
            global.open('pitch.html', '_blank', 'noopener');
            say('✨ 已在新标签页为你翻开高管项目汇报简报 (pitch.html)！');
          },
        },
        {
          key: '2',
          label: '🏛️ 直达东北知识画廊',
          variant: 'magic',
          action: () => teleportToMapSafe('gallery'),
        },
        {
          key: '3',
          label: '🎬 45秒六图导览',
          variant: 'emerald',
          action: () => triggerGrandWorldTour(entity),
        },
      ],
    });
  }

  function openAchievementsDialogue(opts = {}) {
    return openHoloConsoleDialogue(
      { id: 'holo_console', kind: 'holo_console' },
      Object.assign({ tab: 'badges', remoteOpen: true }, opts)
    );
  }

  // === MAP 2: `sanctuary` (Our Team's Giant World Tree & Boss Reply Board — 100% Plain Words!) ===
  function sanitizeAndRewriteTreeVoiceSafe(rawText) {
    if (global.DioramaHRBP && typeof global.DioramaHRBP.sanitizeAndRewriteTreeVoice === 'function') {
      try {
        const res = global.DioramaHRBP.sanitizeAndRewriteTreeVoice(rawText);
        if (typeof res === 'string' && res.trim()) return res.replace(/<[^>]*>?/g, '').trim();
        if (res && typeof res === 'object') {
          const picked = safeText(res.rewritten || res.polished || res.cleanText || res.text || res.summary, '');
          if (picked) return picked.replace(/<[^>]*>?/g, '').trim();
        }
      } catch (_) {}
    }
    let s = String(rawText || '').trim();
    if (!s) s = '发版前测试环境排队太久啦，而且晚上九点半后经常突然拉会，能不能改成发免开会拍板卡呀？';
    s = s
      .replace(/<[^>]*>?/g, '')
      .replace(/(?:我是|我叫|本人是?)[^，。！？,\n]{0,14}?的\s*[\u4e00-\u9fa5]{2,4}/g, '')
      .replace(/(?:我是|我叫|名字是?|工位\s*的?|组里\s*的?)\s*[\u4e00-\u9fa5]{2,4}/g, '')
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '【邮箱已隐去】')
      .replace(/\+?\d[\d\s-]{6,14}\d/g, '【号码已隐去】')
      .replace(/[STFG]\d{7}[A-Z]/gi, '【证件号已隐去】')
      .replace(/\b[A-Z]-\d{1,3}\b/gi, '某工位')
      .replace(/#\d{2,5}\b/g, '某编号')
      .replace(/\b\d{1,2}:\d{2}\b/g, '某时段')
      .replace(/\d{1,2}月\d{1,2}[日号]/g, '近期')
      .replace(/(?:老|小)[王李张刘陈杨赵黄周吴徐孙胡朱高林何郭马罗]|(?:王|李|张|刘|陈|杨|赵|黄|周|吴)(?:哥|姐|总|工|老师|主管|经理)/g, '某同事')
      .replace(/我觉得|说实话|烦死了|吐了|气死我了|太离谱了|咱们组|老实讲|真的服了|崩溃了|救命/g, '')
      .replace(/^[，,、。\s]+/, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!s) s = '希望能进一步理顺日常协作排期，减少晚间临时拉会';
    return `🌿 团队温和共建小建议：${s}（已自动隐去工位、联系方式与个人口头禅，凑满 7 人同感且不足 7 人小团队向上合并后汇总同步）`;
  }

  function triggerCelebrateTreeTeaParty(entity) {
    const ds = getDS();
    const st = getState();
    close('start_tree_tea_party');
    if (st && st.currentMap !== 'sanctuary') {
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        global.DioramaEngine.switchScene('sanctuary');
      } else if (ds && typeof ds.switchMap === 'function') {
        ds.switchMap('sanctuary');
      }
    }
    if (global.DioramaEngine && typeof global.DioramaEngine.celebrateTreeTeaParty === 'function') {
      const r = global.DioramaEngine.celebrateTreeTeaParty();
      playSfx('coin');
      return r || { ok: true };
    }
    playSfx('coin');
    const tx = entity?.x ?? 0.5;
    const ty = entity?.y ?? 0.44;
    ds?.emit('sanctuary:teaParty', { x: tx, y: ty });
    emitVfxBurst(tx, ty, '🍵 树下全组茶话会花雨庆典!', '#fde047', 'celebrate');
    notifyWhisper('🍵 沙沙～水镜大树洒下漫天暖金银杏与粉樱花雨，领路小犬小绿正围着树根欢快转圈伴舞呢！');
    return { ok: true, fallback: true };
  }

  // ==========================================================================
  // v26.5 WORLD TREE LIVE COMMUNITY WALL, 2-TIER AI GUARDRAIL & ☀️ SUNLIGHT BOARD
  // ==========================================================================
  const TREE_WALL_LOCAL_KEY = 'OASIS_TREE_WALL_LOCAL_V26';
  const LEADER_VOTES_LOCAL_KEY = 'OASIS_LEADER_REPLY_VOTES_V26';

  const TREE_CATEGORY_PILLS = Object.freeze([
    Object.freeze({ id: 'all',        postVal: 'AI First 实践', label: '全部',             short: '全部' }),
    Object.freeze({ id: 'ai_first',   postVal: 'AI First 实践', label: '🚀 AI First 实践', short: 'AI First 实践' }),
    Object.freeze({ id: 'cross_dept', postVal: '跨部门协作',     label: '🤝 跨部门协作',   short: '跨部门协作' }),
    Object.freeze({ id: 'tools',      postVal: '工具与提效',     label: '🛠️ 工具与提效',   short: '工具与提效' }),
    Object.freeze({ id: 'morale',     postVal: '团队士气',       label: '💛 团队士气',     short: '团队士气' }),
  ]);

  // v30.0 Strict Mention Policy: ONLY `不@特定人` and `@组织HRBP` (NO @manager, NO custom @!)
  const TREE_MENTION_TARGETS = Object.freeze([
    Object.freeze({ id: '',         label: '不@特定人' }),
    Object.freeze({ id: '组织HRBP', label: '@组织HRBP' }),
  ]);

  const TREE_THREE_STATES_UI = Object.freeze({
    thriving:  Object.freeze({ key: 'thriving',  icon: '🌳', badge: '🌳 绿意盎然', cls: 'emerald', color: '#10b981', bg: 'rgba(6, 95, 70, 0.88)',   border: 'rgba(52, 211, 153, 0.85)', desc: '本部门正向建设建议充沛，大家发言与互助共鸣活跃' }),
    withered:  Object.freeze({ key: 'withered',  icon: '🔥', badge: '🔥 焦枯灰烬', cls: 'amber',   color: '#ea580c', bg: 'rgba(154, 52, 18, 0.92)', border: 'rgba(251, 146, 60, 0.88)', desc: '当前处于焦枯余烬状态，近期痛点反馈偏集中，快留句心声为大树降温焕新' }),
    petrified: Object.freeze({ key: 'petrified', icon: '❄️', badge: '❄️ 冰封冻结', cls: 'blue',    color: '#0284c7', bg: 'rgba(3, 105, 161, 0.92)',  border: 'rgba(125, 211, 252, 0.90)', desc: '当前处于冰封雪域状态，留句温暖心声或点个共鸣即可破冰暖化大树' }),
  });

  function resolveLiveSanctuaryVisualMode(fallbackMode) {
    try {
      const ov = global.__oasisTreeVisualOverride;
      if (typeof ov === 'string' && ov.trim() && ov.trim().toLowerCase() !== 'auto') {
        return ov.trim().toLowerCase();
      }
      if (typeof global.getOasisTreeVisualState === 'function') {
        const v = global.getOasisTreeVisualState();
        if (v) return String(v).trim().toLowerCase();
      }
      if (global.DioramaScene && typeof global.DioramaScene.getTreeVisualState === 'function') {
        const v2 = global.DioramaScene.getTreeVisualState();
        if (v2) return String(v2).trim().toLowerCase();
      }
    } catch (_) {}
    return String(fallbackMode || '').trim().toLowerCase();
  }

  function resolveTree3StateMeta(rawMode, opts = {}) {
    const eff = opts && opts.ignoreVisualOverride
      ? String(rawMode || '').trim().toLowerCase()
      : resolveLiveSanctuaryVisualMode(rawMode);
    if (eff === 'withered' || eff === 'wilted' || eff === 'ash' || eff === 'burning' || eff === 'overtime' || eff === 'foggy' || eff === 'composite') {
      return TREE_THREE_STATES_UI.withered;
    }
    if (eff === 'petrified' || eff === 'frozen' || eff === 'ice' || eff === 'dormant') {
      return TREE_THREE_STATES_UI.petrified;
    }
    return TREE_THREE_STATES_UI.thriving;
  }

  function applyWorldTreeBoardRimFx(fxMode) {
    if (typeof document === 'undefined') return;
    const box = document.getElementById('oasis-rpg-box');
    if (!box) return;
    ensureTreeWallStyles();
    const clean = String(fxMode || '').trim().toLowerCase();
    let rim = document.getElementById('oasis-rpg-tree-fx-rim');
    if (!clean || (clean !== 'withered' && clean !== 'petrified')) {
      box.removeAttribute('data-tree-fx');
      if (rim && rim.parentNode) rim.parentNode.removeChild(rim);
      return;
    }
    box.setAttribute('data-tree-fx', clean);
    if (!rim) {
      rim = document.createElement('div');
      rim.id = 'oasis-rpg-tree-fx-rim';
      rim.setAttribute('aria-hidden', 'true');
      box.appendChild(rim);
    }
    if (rim.getAttribute('data-built-fx') === clean) return;
    rim.setAttribute('data-built-fx', clean);

    if (clean === 'withered') {
      const embers = Array.from({ length: 16 }, (_, i) => {
        const leftPct = (4 + (i * 6.1) % 92).toFixed(1);
        const dur = (2.1 + (i % 5) * 0.42).toFixed(2);
        const delay = ((i * 0.23) % 2.2).toFixed(2);
        const sz = 5 + (i % 4) * 2;
        const sideCls = i % 4 === 0 ? 'is-side-left' : (i % 4 === 3 ? 'is-side-right' : '');
        return `<span class="tw-fx-ember ${sideCls}" style="--fx-left:${leftPct}%;--fx-dur:${dur}s;--fx-delay:-${delay}s;--fx-sz:${sz}px;"></span>`;
      }).join('');
      const tongues = Array.from({ length: 18 }, (_, i) => {
        const leftPct = (2 + i * 5.4).toFixed(1);
        const dur = (1.15 + (i % 4) * 0.24).toFixed(2);
        const delay = ((i * 0.17) % 1.4).toFixed(2);
        return `<span class="tw-fx-flame-tongue" style="left:${leftPct}%;animation-duration:${dur}s;animation-delay:-${delay}s;"></span>`;
      }).join('');
      rim.innerHTML = `
        <div class="tw-fx-scorched-vignette"></div>
        <div class="tw-fx-flame-bed">${tongues}</div>
        <div class="tw-fx-ember-layer">${embers}</div>
      `;
    } else if (clean === 'petrified') {
      const glyphs = ['❄', '❅', '❆', '✦'];
      const flakes = Array.from({ length: 16 }, (_, i) => {
        const leftPct = (3 + (i * 6.2) % 94).toFixed(1);
        const dur = (3.2 + (i % 5) * 0.55).toFixed(2);
        const delay = ((i * 0.31) % 3.4).toFixed(2);
        const sz = 12 + (i % 4) * 3;
        const g = glyphs[i % glyphs.length];
        return `<span class="tw-fx-snowflake" style="left:${leftPct}%;font-size:${sz}px;animation-duration:${dur}s;animation-delay:-${delay}s;">${g}</span>`;
      }).join('');
      const icicles = Array.from({ length: 14 }, (_, i) => {
        const leftPct = (4 + i * 6.8).toFixed(1);
        const h = 12 + (i % 4) * 5;
        return `<span class="tw-fx-icicle" style="left:${leftPct}%;height:${h}px;"></span>`;
      }).join('');
      rim.innerHTML = `
        <div class="tw-fx-frost-vignette"></div>
        <div class="tw-fx-icicle-bar">${icicles}</div>
        <div class="tw-fx-snow-layer">${flakes}</div>
      `;
    }
  }

  function resolveMyLivePeerId() {
    try {
      const pid = global.OasisModules?.LiveCoop?.getMyPeerId?.();
      if (typeof pid === 'string' && pid.trim()) return pid.trim();
    } catch (_) {}
    const st = getState();
    return String(st?.anonId || 'anon_local').trim();
  }

  function resolveMyTreeDeptId() {
    const ds = getDS();
    const st = getState();
    let raw = '';
    try {
      if (ds && typeof ds.getMyDeptId === 'function') raw = String(ds.getMyDeptId() || '').trim();
    } catch (_) {}
    if (!raw && st && typeof st.myDeptId === 'string') raw = st.myDeptId.trim();
    if (!raw || raw === 'home' || raw === 'default' || raw === 'pilot') return 'dept_agent';
    return raw;
  }

  function scrubLegacyRoleParens(rawTarget) {
    const s = String(rawTarget || '').trim();
    if (!s) return '';
    const cleaned = s
      .replace(/^\s*@/, '')
      .replace(/\([^()]{1,8}\)/g, '')
      .replace(/（[^（）]{1,8}）/g, '')
      .trim();
    if (/^[\u4e00-\u9fa5A-Za-z0-9]{1,8}负责人$/.test(cleaned)) {
      return '';
    }
    return cleaned
      .replace(/[\u4e00-\u9fa5A-Za-z0-9]{1,8}负责人/g, '部门统筹团队')
      .trim();
  }

  function parseInlineTreeMention(rawText) {
    const s = String(rawText || '');
    if (!s) return '';
    const m = s.match(/(?:^|[\s，,。！!？?：:；;（(])@([^\s@，,。！!？?：:；;、()（）.]{1,16})/);
    if (!m || !m[1]) return '';
    const clean = m[1].trim();
    if (!clean || clean === '不@特定人' || clean === 'none' || clean === 'all') return '';
    return `@${clean}`;
  }

  function formatFriendlyTreeTime(val, fallbackTs) {
    if (val !== null && val !== undefined && val !== '') {
      if (typeof val === 'number' && Number.isFinite(val)) {
        const sec = val > 1e11 ? val / 1000 : val;
        if (sec <= 0) return '近期';
        const diff = Math.max(0, Date.now() / 1000 - sec);
        if (diff < 60) return '刚刚';
        if (diff < 3600) return `${Math.max(1, Math.floor(diff / 60))}分钟前`;
        if (diff < 86400) return `${Math.max(1, Math.floor(diff / 3600))}小时前`;
        if (diff < 7 * 86400) return `${Math.max(1, Math.floor(diff / 86400))}天前`;
        const sgt = new Date((sec + 8 * 3600) * 1000);
        const mm = String(sgt.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(sgt.getUTCDate()).padStart(2, '0');
        const hh = String(sgt.getUTCHours()).padStart(2, '0');
        const mi = String(sgt.getUTCMinutes()).padStart(2, '0');
        return `${mm}-${dd} ${hh}:${mi}`;
      }
      const str = String(val).trim();
      if (/^\d{9,}(\.\d+)?$/.test(str)) {
        return formatFriendlyTreeTime(Number(str), null);
      }
      if (str) return str;
    }
    if (fallbackTs !== null && fallbackTs !== undefined && fallbackTs !== '') {
      return formatFriendlyTreeTime(fallbackTs, null);
    }
    return '刚刚';
  }

  function matchPostCategoryFilter(rawCat, filterId) {
    if (!filterId || filterId === 'all') return true;
    const s = String(rawCat || '').trim().toLowerCase();
    if (filterId === 'ai_first') return s === 'ai_first' || /ai[\s_-]*first|智能体|agent|大模型|模型|实践|配额/i.test(s);
    if (filterId === 'cross_dept') return s === 'cross_dept' || /cross|跨部门|跨组|协作|协同|接口|排期|联调/i.test(s);
    if (filterId === 'tools') return s === 'tools' || /tool|工具|提效|测试|环境|效能|工程|流程|网关|skill/i.test(s);
    if (filterId === 'morale') return s === 'morale' || /morale|士气|心气|信心|风气|氛围|激励|认可|成长|关怀/i.test(s);
    return true;
  }

  function formatPostCategoryBadge(rawCat) {
    const s = String(rawCat || '').trim();
    if (!s) return '🛠️ 工具与提效';
    if (/^[🚀🤝🛠️💛📢🌟]/.test(s)) return s;
    if (/ai[\s_-]*first|智能体|agent|大模型|配额/i.test(s)) return `🚀 ${s === 'ai_first' ? 'AI First 实践' : s}`;
    if (/cross|跨部门|跨组|协作|排期|联调/i.test(s)) return `🤝 ${s === 'cross_dept' ? '跨部门协作' : s}`;
    if (/morale|士气|心气|成长|激励|氛围/i.test(s)) return `💛 ${s === 'morale' ? '团队士气' : s}`;
    return `🛠️ ${s === 'tools' ? '工具与提效' : s}`;
  }

  // --------------------------------------------------------------------------
  // Strict 2-Tier AI Speech Guardrail & Natural Colleague Rewrite Engine
  // --------------------------------------------------------------------------
  const LOCAL_INAPPROPRIATE_CN_RE = /(?:傻逼|煞笔|傻叉|傻[xXbB]|蠢货|蠢猪|笨蛋|白痴|弱智|智障|脑残|神经病|有病吧|疯子|垃圾公司|垃圾领导|狗领导|破公司|烂公司|垃圾|废物|饭桶|滚蛋|滚开|滚出|去死吧|去死|去他妈|去你妈|他妈的|他妈|妈的|卧槽|我操|操你|草泥马|草台班子滚|日你|狗屎|狗屁|放屁|混蛋|王八|贱人|犯贱|恶心透顶|恶心|去你的|坑爹|烂透|瞎指挥|画大饼|压榨|剥削|全员摆烂|摆烂|混吃等死|屁事不决|屁事|烦死了|烦死|气死了|气死|受够了|什么破|真烂|太烂了|纯属作秀骗人|纯属作秀|骗人|(?:^|[\s，,。！!？?])(?:操|滚)(?:$|[\s，,。！!？?吧呀啊]))/gi;
  const LOCAL_INAPPROPRIATE_EN_RE = /(?:^|[^A-Za-z0-9])(sb|tmd|nmb|cnm|nmsl|mlgb|woc|wtf|stfu|fuck|fucking|fck|shit|bullshit|bitch|asshole|idiot|stupid|moron|trash|garbage)(?![A-Za-z0-9])/gi;
  const LOCAL_WORKPLACE_TOPIC_RE = /(?:审批|流程|接口|联调|排期|会议|开会|拉会|周会|例会|站会|配额|额度|token|api|权限|测试|环境|沙箱|白名单|文档|周报|填表|汇报|需求|改稿|插单|加班|值班|上线|发版|部署|脚本|工具|系统|网络|服务器|网关|商户号|报销|工单|评测|模型|代码|评审|跨部门|跨组|协作|上下游|方案|排班|设备|电脑|账号|延时|延迟|超时|限流|卡顿)/i;
  const LOCAL_FILLER_STRIP_RE = /(?:真是|真的|真|太|好|很|纯属|纯|简直|完全|就是|你们|他们|她们|咱们|我们|你|他|她|我|这|那|个|些|种|什么|怎么|这么|那么|为什么|到底|简直是|一点|毫无|没有任何|屁|破|烂|臭|鬼|死|吧|啊|呀|呢|吗|喔|哦|哈|呵|呸|领导|老板|主管|经理|总监|公司|团队|部门|同事|大家|人|家伙|玩意儿|玩意|东西|的|了|得|地)+/gi;

  function detectLocalInappropriateSpeech(rawText) {
    const raw = String(rawText || '').trim();
    if (!raw) return { triggered: false, tier: 'clean' };
    const noMention = raw.replace(/(?:^|[\s，,。！!？?：:；;（(])@[^\s@，,。！!？?：:；;、()（）.]{1,16}/g, ' ');
    LOCAL_INAPPROPRIATE_CN_RE.lastIndex = 0;
    LOCAL_INAPPROPRIATE_EN_RE.lastIndex = 0;
    const hitCn = LOCAL_INAPPROPRIATE_CN_RE.test(noMention);
    LOCAL_INAPPROPRIATE_CN_RE.lastIndex = 0;
    const hitEn = LOCAL_INAPPROPRIATE_EN_RE.test(noMention);
    LOCAL_INAPPROPRIATE_EN_RE.lastIndex = 0;
    if (!hitCn && !hitEn) {
      return { triggered: false, tier: 'clean' };
    }
    let rem = noMention
      .replace(LOCAL_INAPPROPRIATE_CN_RE, ' ')
      .replace(LOCAL_INAPPROPRIATE_EN_RE, ' ')
      .replace(LOCAL_FILLER_STRIP_RE, '')
      .replace(/[\s\d\W_，,。！!？?：:；;、~～…—\-"“”'‘’（）()【】[\]]+/g, '');
    const hasTopic = LOCAL_WORKPLACE_TOPIC_RE.test(noMention);
    if (rem.length < 4 && !hasTopic) {
      return { triggered: true, tier: 'block', remaining: rem };
    }
    return { triggered: true, tier: 'convert', remaining: rem };
  }

  function autoConvertConstructiveZh(rawText, isComment = false) {
    let clean = String(rawText || '').trim();
    if (!clean) return '希望能和大家一起梳理当前流程中的小卡点，让日常协作更顺畅。';
    if (global.DioramaHRBP && typeof global.DioramaHRBP.scrubPiiPlainText === 'function') {
      clean = global.DioramaHRBP.scrubPiiPlainText(clean) || clean;
    }
    const body = clean.replace(/^\s*@[^\s@，,。！!？?：:]{1,16}[\s，,：:]*/, '').trim() || clean;
    const low = body.toLowerCase();
    const durMatch = body.match(/((?:[一二两三四五六七八九十\d]+(?:\.5|半)?\s*(?:个)?(?:天|工作日|小时|钟头|周|星期|分钟))|半天|大半天|好几天)/);
    const durPhrase = durMatch ? durMatch[1].replace(/\s+/g, '') : '';

    if (isComment) {
      if (/审批|流程|权限|白名单|测试号|商户号/.test(low)) {
        return `同感，这块审批和权限流转确实偏慢${durPhrase ? `（有时一等就是${durPhrase}）` : ''}，若能改成自助白名单会省心很多～`;
      }
      if (/开会|拉会|例会|周会|会议/.test(low)) {
        return '确实深有体会，如果能会前先用三行异步卡片对齐重点、缩短例会时长，大家写代码会专注很多！';
      }
      if (/配额|额度|token|api|算力|限流/.test(low)) {
        return '+1，高峰期测试配额确实容易卡住验证节奏，很期待能开通部门公共弹性额度池～';
      }
      if (/接口|联调|跨部门|排期|插单|改稿/.test(low)) {
        return '同感！要是能提前锁定双周排期和接口变更通知，上下游配合起来就顺畅多啦。';
      }
    }

    if (/审批|白名单|商户号|测试号/.test(low) || (/流程/.test(low) && /卡|等|慢|天|申|批/.test(low))) {
      const subj = /商户号|测试号/.test(low) ? '测试商户号与权限审批' : (/权限/.test(low) ? '权限审批流程' : '常规审批流程');
      return `最近${subj}耗时较长${durPhrase ? `（像最近一次约卡了${durPhrase}）` : ''}，比较影响日常推进节奏，希望能简化常规审批环节或开通自助白名单。`;
    }
    if (/开会|拉会|例会|周会|站会/.test(low) || (/会议/.test(low) && /多|烦|长|晚|没结论|不决|浪费/.test(low))) {
      return `近期会议安排偏密且部分讨论较难快速拍板收敛${durPhrase ? `（有时一开就是${durPhrase}）` : ''}，比较切碎整块做事时间，希望能精简常规例会，推行会前异步文档对齐、会后明确行动结论。`;
    }
    if (/额度|配额|token|算力|限流|沙箱/.test(low) || (/api/.test(low) && /限|卡|慢|不够|排队|申请/.test(low))) {
      return `目前模型测试配额与沙箱资源在高峰期比较紧张${durPhrase ? `（申请或排队常要等${durPhrase}）` : ''}，容易卡住原型验证进度，希望能补充部门级共享弹性配额池并简化领用步骤。`;
    }
    if (/接口|联调/.test(low) && /改|变|崩|挂|不通|等|慢|乱|坑/.test(low)) {
      return '近期跨团队联调时偶发接口临时变动或环境不稳定，容易导致返工等待，希望能约定接口变更提前同步机制并补充联调自检日志。';
    }
    if (/插单|排期|改稿|需求天天|临时加|朝令夕改/.test(low)) {
      return '最近迭代中途临时插单或需求变动偏多，容易打乱原有开发与打磨节奏，建议明确双周排期冻结窗口，确需紧急插单时同步对齐顺延置换项。';
    }
    if (/周报|填表|日报|汇报/.test(low) && /重复|烦|多|浪费|折腾/.test(low)) {
      return '目前部分日常进度与统计需要在多处表格重复填报，比较耗费精力，希望能用自动化小工具一键汇总，让大家更聚焦核心业务交付。';
    }
    if (/瞎指挥|画大饼|方向|目标|优先级/.test(low)) {
      return '日常推进中有时感觉阶段目标优先级与取舍背景不够清晰，容易出现反复返工，希望能多同步产品与业务背后的决策逻辑，对齐清晰的验收标准。';
    }
    if (/压榨|剥削|加班|值班|太累|熬夜|负荷/.test(low)) {
      return '近期连续版本攻坚与值守任务较重，大家整体精力消耗偏大，希望能合理评估迭代容量、减少非紧急夜间打扰，帮团队稳住可持续节奏。';
    }

    let soft = body
      .replace(/真他妈垃圾/g, '体验确实不太顺畅')
      .replace(/他妈的|去他妈|去你妈|草泥马|他妈|妈的|卧槽|我操/g, '')
      .replace(/狗屁不通/g, '逻辑尚不够清晰')
      .replace(/狗屁/g, '不合理的')
      .replace(/屁事不决/g, '讨论暂未形成明确结论')
      .replace(/屁事/g, '琐碎事项')
      .replace(/根本没法干活了|根本没法干活|没法干活/g, '影响日常工作推进')
      .replace(/烦死了|烦死|气死我了|气死了|气死/g, '让人比较困扰')
      .replace(/受够了/g, '希望能尽快改善')
      .replace(/恶心透顶|恶心/g, '体验欠佳')
      .replace(/纯属作秀骗人|纯属作秀/g, '期待能真正落地见效')
      .replace(/全员摆烂|摆烂|混吃等死/g, '积极性受影响')
      .replace(/瞎指挥/g, '上下游目标对齐不够充分')
      .replace(/画大饼/g, '目标规划还不够具体落地')
      .replace(/压榨|剥削/g, '负荷偏高')
      .replace(/什么破|这破/g, '目前的')
      .replace(/烂透了|烂透|太烂了|真烂|垃圾/g, '仍有优化空间')
      .replace(LOCAL_INAPPROPRIATE_CN_RE, '')
      .replace(LOCAL_INAPPROPRIATE_EN_RE, ' ')
      .replace(/[！!？?]{2,}/g, '，')
      .replace(/[，,、\s]{2,}/g, '，')
      .replace(/^[，,。！!？?；;：:\s]+|[，,。！!？?；;：:\s]+$/g, '');

    if (!soft || soft.length < 4) {
      return isComment
        ? '希望能一起优化这块协作体验～'
        : '最近在日常推进中遇到一些流程与工具卡点，希望能和团队一起梳理简化，提升协作效率。';
    }
    if (isComment) {
      return /建议|希望|期待|可以|支持|同感/.test(soft) ? `${soft}～` : `确实有同感，${soft}，希望能尽快一起理顺优化～`;
    }
    if (!/建议|希望|期待|不妨|可否|能否/.test(soft)) {
      return `最近在推进中遇到一个小卡点：${soft}，希望能一起梳理优化一下，让日常协作更顺畅。`;
    }
    return /[。～!！]$/.test(soft) ? soft : `${soft}。`;
  }

  function evaluateLocalSpeechGuardrail(rawText, isComment = false) {
    const det = detectLocalInappropriateSpeech(rawText);
    if (!det.triggered) {
      return { blocked: false, autoConverted: false, text: String(rawText || '').trim() };
    }
    if (det.tier === 'block') {
      return {
        blocked: true,
        autoConverted: false,
        guardrailMessage: isComment
          ? '🛡️ 小绿护栏拦截：检测到不当用语或纯情绪攻击，接话未发出。若有具体解决思路或共鸣，请直接描述问题，AI 会帮你温和化表达～'
          : '🛡️ 小绿护栏拦截：检测到不当用语或纯情绪宣泄，未挂上世界树。如果遇到了具体的工具或协作卡点，请直接描述问题，AI 会自动帮你转换为温和得体的改进建议！',
      };
    }
    return {
      blocked: false,
      autoConverted: true,
      convertedText: autoConvertConstructiveZh(rawText, isComment),
      conversionNotice: isComment
        ? '✨ 检测到激烈措辞，小绿护栏已自动温和化转换后发出！'
        : '✨ 检测到激烈措辞，小绿护栏已自动为你温和化转换后挂上世界树！',
    };
  }

  const LOCAL_POSITIVE_SENTIMENT_RE = /(越来越好|肉眼可见.{0,4}(?:变好|提升|进步|变强)|在变好|变好了|越来越棒|氛围.{0,6}(?:好|棒|赞|浓|暖|舒服|不错|积极|给力)|很棒|真棒|太棒|超棒|点赞|夸夸|表扬|感谢|多亏|给力|超默契|很默契|越来越顺|很顺畅|超开心|很开心|好开心|很温暖|进步很大|提升明显|越来越强|看好|继续加油|冲冲冲|赞一个|不错呀|挺不错|好喜欢|超喜欢|nice|great|awesome|amazing|love|thank|getting better|going great|well done)/i;
  const LOCAL_NEGATIVE_PAIN_RE = /(卡点|卡住|卡壳|太慢|好慢|偏慢|烦死|好烦|很烦|烦人|太烂|真烂|垃圾|太累|好累|加班|熬夜|压榨|剥削|坑爹|太坑|难用|难受|崩了|挂了|报错|不够用|排队|插单|瞎指挥|画大饼|吐槽|不满|抱怨|太长|太久|重复填|低效|推诿|扯皮|焦虑|内耗|困难|痛点|缺点|不足|太差|不好用|变差|没法干活|受够|受不了|太难|差评|糟糕|痛苦|混乱|耗时|审批|限流|返工|朝令夕改|扯淡|狗屁|摆烂|作秀|问题|bug|broken|slow|blocked|annoying|hate|bad|worse)/i;

  function detectLocalVoiceSentiment(rawText) {
    const clean = String(rawText || '').trim();
    if (!clean) return 'neutral';
    const hasInappropriate = detectLocalInappropriateSpeech(clean).triggered;
    if (hasInappropriate) return 'venting';
    const hasNeg = LOCAL_NEGATIVE_PAIN_RE.test(clean);
    const hasPos = LOCAL_POSITIVE_SENTIMENT_RE.test(clean);
    if (hasPos && !hasNeg) return 'positive';
    if (hasNeg) return 'venting';
    return 'neutral';
  }

  function localPolishPositiveZh(cleanText) {
    const trimmed = String(cleanText || '').trim().replace(/[。！!～~\s]+$/, '');
    if (!trimmed) return '最近明显感受到团队的协作氛围越来越暖、推进也越来越顺，为一起努力的伙伴们点赞！';
    if (/氛围|越来越好|变好|进步|提升|成长|ai\s*first/i.test(trimmed)) {
      return `最近明显感受到${trimmed}，大家一起探索实践的节奏越来越棒，特别让人备受鼓舞，继续保持呀！`;
    }
    if (/感谢|谢谢|多亏|点赞|夸夸|表扬|默契/.test(trimmed)) {
      return `由衷地想说一句：${trimmed}！有这样靠谱又温暖的伙伴并肩作战，每天干活都更有动力啦～`;
    }
    return `想和大家分享一个很开心的感受：${trimmed}，希望这份好状态一直延续下去，大家一起加油！`;
  }

  function localPolishNeutralZh(cleanText) {
    const trimmed = String(cleanText || '').trim().replace(/[。！!～~\s]+$/, '');
    if (!trimmed) return '分享一点最近的工作观察，欢迎大家一起交流探讨～';
    if (/建议|希望|期待|不妨|可否|能否|想问|请问/.test(trimmed)) {
      return `${trimmed}，期待和大家一起交流看看有没有更好的实践思路～`;
    }
    return `分享一点最近的工作观察：${trimmed}，欢迎感兴趣的同学一起讨论交流～`;
  }

  function localPolishConstructiveText(rawText) {
    let clean = String(rawText || '').trim();
    if (!clean) return { polishedText: '', improvedNote: '' };
    if (global.DioramaHRBP && typeof global.DioramaHRBP.scrubPiiPlainText === 'function') {
      clean = global.DioramaHRBP.scrubPiiPlainText(clean) || clean;
    }
    const guard = detectLocalInappropriateSpeech(clean);
    if (guard.triggered && guard.tier === 'block') {
      return {
        blocked: true,
        polishedText: clean,
        improvedNote: '🛡️ 小绿护栏提示：当前输入暂无具体工作场景内容。请补充想分享的感受、观察或协作建议，AI 即可帮你润色得更自然得体！',
      };
    }
    const sentiment = detectLocalVoiceSentiment(clean);
    if (sentiment === 'positive') {
      return {
        blocked: false,
        sentiment: 'positive',
        polishedText: localPolishPositiveZh(clean),
        improvedNote: '✨ 已保留你的正向心声，润色得更温暖自然（可随时一键还原）',
      };
    }
    if (sentiment === 'neutral') {
      return {
        blocked: false,
        sentiment: 'neutral',
        polishedText: localPolishNeutralZh(clean),
        improvedNote: '✨ 已隐去敏感特征并润色得更自然清晰，完整保留你的原意（可随时一键还原）',
      };
    }
    const polishedText = autoConvertConstructiveZh(clean, false);
    return {
      blocked: false,
      sentiment: 'venting',
      polishedText,
      improvedNote: '✨ 已自动隐去敏感特征并将原话转换为自然温和的改进建议（可随时一键还原）',
    };
  }

  const DEFAULT_FALLBACK_MANAGER_REPLIES = [
    {
      id: 'mr_ai_quota_01',
      category: 'AI工具与配额',
      replyTitle: '部门级多模型网关与测试配额池已扩容上线',
      replyText: '针对大家集中反馈的高并发推理配额排队问题，本周已开通新加坡智能体组共享 API Token 池与自助白名单，申请后 5 分钟自动生效，无需逐级邮件审批。',
      managerRole: '部门统筹团队 & 组织HRBP',
      createdAt: '2天前',
      votes: { hit: 26, mid: 3, miss: 1 },
    },
    {
      id: 'mr_cross_collab_02',
      category: '跨部门协作',
      replyTitle: '推行双周排期冻结窗口 + 跨时区三行异步拍板卡',
      replyText: '已与上下游搜索及商业化团队拉齐双周排期冻结机制；冲刺期新增需求须同步明确置换顺延项，跨时区非紧急事项统一采用团队IM三行拍板卡次日晨间锁结论。',
      managerRole: '绿洲共建组 & 组织HRBP',
      createdAt: '4天前',
      votes: { hit: 22, mid: 4, miss: 1 },
    },
    {
      id: 'mr_team_growth_03',
      category: '团队成长',
      replyTitle: '双周实战 Skill 展台复盘与阶段小胜仗即时激励',
      replyText: '每双周周四设立 30 分钟轻量化 AI First 案例快闪分享，入选部门作品铺的高复用 Skill 作者将获团队下午茶礼遇与公开致谢（全程不挂钩考核，纯粹鼓励共创）。',
      managerRole: '组织HRBP',
      createdAt: '6天前',
      votes: { hit: 19, mid: 2, miss: 0 },
    },
  ];

  const DEFAULT_FALLBACK_TREE_POSTS = [
    {
      postId: 'tp_seed_01',
      category: 'AI First 实践',
      text: '建议把咱们组调通的 iAgent 异常重试护栏封装成公共 Skill 模板放到作品铺，新项目接入直接省掉两天联调时间！',
      resonance: 34,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '组织HRBP',
      polishedUsed: true,
      createdAt: '今天 10:20',
      comments: [
        { id: 'c_101', text: '举双手赞成！上周刚踩过同样的超时坑，有模板太救命了', createdAt: '10:35' },
        { id: 'c_102', text: '我已经把初版上传到作品铺 2 号展台啦，欢迎大家直接复用拍砖～', createdAt: '11:02' },
      ],
    },
    {
      postId: 'tp_seed_02',
      category: '工具与提效',
      text: '新加坡预发测试商户号每次申请都要走三道审批等两天，能不能做成部门内自助领用白名单池？',
      resonance: 29,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '组织HRBP',
      polishedUsed: true,
      createdAt: '昨天',
      comments: [
        { id: 'c_103', text: '+10086，每次发版前等测试号最煎熬，支持白名单自助领！', createdAt: '昨天' },
      ],
    },
    {
      postId: 'tp_seed_03',
      category: '跨部门协作',
      text: '跨产品联调时接口字段偶有临时变更未提前广播，希望能建一个共享 Schema 变更自动提醒群机器人。',
      resonance: 25,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: false,
      createdAt: '2天前',
      comments: [
        { id: 'c_104', text: '可以顺手接进团队IM Webhook，PR 改了协议自动 @ 下游小队！', createdAt: '2天前' },
      ],
    },
    {
      postId: 'tp_seed_04',
      category: '团队士气',
      text: '这周连续攻克了多语种流式延迟硬骨头，大家配合超默契！期盼版本稳稳上线后全组一起喝杯霸王茶姬庆功～',
      resonance: 31,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '组织HRBP',
      polishedUsed: false,
      createdAt: '3天前',
      comments: [
        { id: 'c_105', text: '冲冲冲！伯牙绝弦少冰三分糖先预定一杯哈哈！', createdAt: '3天前' },
      ],
    },
    {
      postId: 'tp_seed_05',
      category: 'AI First 实践',
      text: '用多模态评测脚本自动比对新老版本回答准确率后，回归测试从半天缩短到了 15 分钟，强烈推荐各小队试试。',
      resonance: 22,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: false,
      createdAt: '4天前',
      comments: [],
    },
    {
      postId: 'tp_seed_06',
      category: '跨部门协作',
      text: '建议冲刺周中途设立排期冻结保护，确需紧急插单时同步明确顺延哪一项存量需求，让大家聚焦交付质量。',
      resonance: 27,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: true,
      createdAt: '5天前',
      comments: [{ id: 'c_106', text: '有置换规则大家心里就有底多了，不用多线并行切上下文', createdAt: '5天前' }],
    },
    {
      postId: 'tp_seed_07',
      category: '工具与提效',
      text: '部分周度项目进度需要在两张表格重复填报，若能从团队IM任务卡自动汇总生成周报摘要能省不少手工时间。',
      resonance: 19,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: true,
      createdAt: '6天前',
      comments: [],
    },
    {
      postId: 'tp_seed_08',
      category: '团队士气',
      text: '希望能多同步海外核心产品未来半年的方向取舍背景，让大家做具体模块时更有全局方向感与成就感。',
      resonance: 24,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '组织HRBP',
      polishedUsed: false,
      createdAt: '8天前',
      comments: [{ id: 'c_107', text: '同感！听懂业务大图景后写架构方案也更准', createdAt: '8天前' }],
    },
    {
      postId: 'tp_seed_09',
      category: 'AI First 实践',
      text: '整理了一份东南亚中英马来混合口语意图识别 Badcase 集，脱敏后共享在知识画廊了，需要自测的队友自取。',
      resonance: 18,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: false,
      createdAt: '11天前',
      comments: [],
    },
    {
      postId: 'tp_seed_10',
      category: '工具与提效',
      text: '多环境配置对比经常靠肉眼看 YAML，建议引入一键 Diff 校验小工具防漏配环境变量。',
      resonance: 16,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: false,
      createdAt: '14天前',
      comments: [],
    },
    {
      postId: 'tp_seed_11',
      category: '跨部门协作',
      text: '跨时区评审如果能提前半天发出三行背景与待拍板选项，正式开会 15 分钟就能高效定案！',
      resonance: 21,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '',
      polishedUsed: false,
      createdAt: '18天前',
      comments: [],
    },
    {
      postId: 'tp_seed_12',
      category: '团队士气',
      text: '新同学入职第一周多亏同组搭子手把手带跑通本地环境，咱组互帮互助的氛围真的超赞💛',
      resonance: 28,
      likedByMe: false,
      visibility: 'public',
      mentionTarget: '组织HRBP',
      polishedUsed: false,
      createdAt: '21天前',
      comments: [{ id: 'c_108', text: '欢迎新伙伴！有问题随时在群里喊一声～', createdAt: '21天前' }],
    },
  ];

  const treeWallRuntime = {
    loadedOnce: false,
    loading: false,
    activeTab: 'compose', // 'compose' | 'wall' | 'announce'
    privateMode: false,   // false = public, true = private_bp
    wallScope: 'all',     // Shared across ALL members (`全体人员`) by default!
    deptId: 'all',
    deptName: '全体业务线 · 世界树',
    treeVersion: 0,
    treeState: 'thriving',
    treeStateMeta: null,
    sortMode: 'resonance', // 'resonance' | 'latest'
    categoryFilter: 'all',
    managerRepliesExpanded: false,
    posts: [],
    privateNotes: [],
    managerReplies: [],
    expandedCommentPostIds: {},
    commentDrafts: {},
    commentNotices: {},
    composeCategory: 'AI First 实践',
    composeMention: '',
    customMention: '',
    composeText: '',
    originalBeforePolish: '',
    polishedUsed: false,
    polishNote: '',
    guardrailAlert: '',
    conversionBanner: '',
    announceFlash: '',
    polishing: false,
    submitting: false,
    pollTimer: null,
    sseListener: null,
    pendingSseRefresh: false,
    pendingSseOnDone: null,
  };

  function syncSanctuaryPrivacyVisual(isPrivate) {
    const flag = Boolean(isPrivate);
    try {
      if (global.DioramaScene && typeof global.DioramaScene.setSanctuaryPrivacyMode === 'function') {
        global.DioramaScene.setSanctuaryPrivacyMode(flag);
      }
    } catch (_) {}
    try {
      if (global.DioramaEngine && typeof global.DioramaEngine.setSanctuaryPrivacyMode === 'function') {
        global.DioramaEngine.setSanctuaryPrivacyMode(flag);
      }
    } catch (_) {}
  }

  function getMergedMyPrivateNotes() {
    const store = readLocalTreeStore();
    const localNotes = Array.isArray(store.userPrivateNotes) ? store.userPrivateNotes : [];
    const serverNotes = Array.isArray(treeWallRuntime.privateNotes) ? treeWallRuntime.privateNotes : [];
    const seen = new Set();
    const out = [];
    [...serverNotes, ...localNotes].forEach((n, idx) => {
      if (!n || typeof n !== 'object') return;
      const text = String(n.text || n.content || '').trim();
      if (!text) return;
      const key = String(n.postId || n.ticketCode || n.id || `${text.slice(0, 32)}_${idx}`);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({
        id: key,
        category: String(n.category || '私密心声'),
        text,
        bpReply: String(n.bpReply || n.bp_reply || n.replyText || '').trim(),
        createdAt: formatFriendlyTreeTime(n.createdAt || n.timeAgo, n.createdAtTs),
        createdAtTs: Number(n.createdAtTs || n.created_at || 0),
      });
    });
    return out;
  }

  function readLocalTreeStore() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(TREE_WALL_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (!parsed.myPostIds || typeof parsed.myPostIds !== 'object') parsed.myPostIds = {};
          if (!parsed.myCommentIds || typeof parsed.myCommentIds !== 'object') parsed.myCommentIds = {};
          return parsed;
        }
      }
    } catch (_) {}
    return { userPosts: [], userReplies: [], likes: {}, comments: {}, myPostIds: {}, myCommentIds: {} };
  }

  function writeLocalTreeStore(data) {
    try {
      if (global.localStorage) {
        const safe = (data && typeof data === 'object') ? data : {};
        if (!safe.myPostIds || typeof safe.myPostIds !== 'object') safe.myPostIds = {};
        if (!safe.myCommentIds || typeof safe.myCommentIds !== 'object') safe.myCommentIds = {};
        global.localStorage.setItem(TREE_WALL_LOCAL_KEY, JSON.stringify(safe));
      }
    } catch (_) {}
  }

  function readLeaderReplyVotes() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(LEADER_VOTES_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  function writeLeaderReplyVotes(mapObj) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(LEADER_VOTES_LOCAL_KEY, JSON.stringify(mapObj || {}));
      }
    } catch (_) {}
  }

  async function apiTreeRequest(url, fetchOpts = {}) {
    if (!global.fetch || (global.location && global.location.protocol === 'file:')) return null;
    const lc = global.OasisModules && global.OasisModules.LiveCoop;
    if (lc && typeof lc.canUseBackendApi === 'function' && !lc.canUseBackendApi()) return null;
    const targetUrl = (lc && typeof lc.buildApiUrl === 'function') ? lc.buildApiUrl(url) : url;
    try {
      const res = await global.fetch(targetUrl, Object.assign({ cache: 'no-store' }, fetchOpts));
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  function getMergedManagerReplies() {
    const localStore = readLocalTreeStore();
    const userReplies = Array.isArray(localStore.userReplies) ? localStore.userReplies : [];
    const base = treeWallRuntime.managerReplies.length > 0
      ? treeWallRuntime.managerReplies
      : DEFAULT_FALLBACK_MANAGER_REPLIES;
    const seen = new Set();
    const out = [];
    [...userReplies, ...base].forEach(r => {
      if (!r || typeof r !== 'object') return;
      const id = String(r.id || r.replyTitle || '');
      if (!id || seen.has(id)) return;
      seen.add(id);
      const hitVal = r.votes && typeof r.votes === 'object'
        ? Number(r.votes.hit ?? r.helpfulVotes ?? 18)
        : Number(r.helpfulVotes ?? 18);
      const midVal = r.votes && typeof r.votes === 'object'
        ? Number(r.votes.mid ?? r.neutralVotes ?? 2)
        : Number(r.neutralVotes ?? 2);
      const missVal = r.votes && typeof r.votes === 'object'
        ? Number(r.votes.miss ?? r.unhelpfulVotes ?? 0)
        : Number(r.unhelpfulVotes ?? 0);
      out.push({
        id,
        category: String(r.category || '工具与提效'),
        replyTitle: String(r.replyTitle || r.title || '部门整体改进回应'),
        replyText: String(r.replyText || r.text || r.content || ''),
        managerRole: scrubLegacyRoleParens(r.managerRole || '组织HRBP') || '组织HRBP',
        createdAt: formatFriendlyTreeTime(r.createdAt || r.timeAgo, r.createdAtTs),
        myVote: String(r.myVote || ''),
        votes: { hit: hitVal, mid: midVal, miss: missVal },
      });
    });
    return out;
  }

  function buildFallbackTreePosts() {
    const myPeer = resolveMyLivePeerId();
    const store = readLocalTreeStore();
    const rawUserPosts = Array.isArray(store.userPosts) ? store.userPosts : [];
    const userPosts = [];
    rawUserPosts.forEach(p => {
      if (!p || (p.visibility === 'author_only' && p.authorPeerId !== myPeer)) return;
      const txt = String(p.text || p.content || '').trim();
      if (!txt || txt === '你好' || txt === '呵呵') return;
      const g = evaluateLocalSpeechGuardrail(txt, false);
      if (g.blocked) return;
      userPosts.push(Object.assign({}, p, {
        text: g.autoConverted ? g.convertedText : txt,
        content: g.autoConverted ? g.convertedText : txt,
        autoConverted: Boolean(p.autoConverted || g.autoConverted),
        convertedFromHarsh: Boolean(p.convertedFromHarsh || g.autoConverted),
        mentionTarget: scrubLegacyRoleParens(p.mentionTarget),
      }));
    });
    const likesMap = store.likes || {};
    const commentsMap = store.comments || {};
    const combined = [...userPosts, ...DEFAULT_FALLBACK_TREE_POSTS.map(p => Object.assign({}, p, {
      comments: Array.isArray(p.comments) ? [...p.comments] : [],
    }))];
    const seen = new Set();
    const result = [];
    const nowSec = Date.now() / 1000;
    combined.forEach(p => {
      if (!p || !p.postId || seen.has(p.postId)) return;
      const pText = String(p.text || p.content || '').trim();
      if (!pText) return;
      seen.add(p.postId);
      const liked = likesMap[p.postId] !== undefined ? Boolean(likesMap[p.postId]) : Boolean(p.likedByMe);
      const extraComms = Array.isArray(commentsMap[p.postId]) ? commentsMap[p.postId] : [];
      const baseComms = Array.isArray(p.comments) ? p.comments : [];
      const commSeen = new Set();
      const mergedComms = [];
      [...baseComms, ...extraComms].forEach(c => {
        if (!c) return;
        const cText = String(c.text || c.content || '').trim();
        if (!cText) return;
        const cg = evaluateLocalSpeechGuardrail(cText, true);
        if (cg.blocked) return;
        const cid = String(c.id || cText);
        if (commSeen.has(cid)) return;
        commSeen.add(cid);
        mergedComms.push(Object.assign({}, c, {
          text: cg.autoConverted ? cg.convertedText : cText,
          content: cg.autoConverted ? cg.convertedText : cText,
          createdAt: formatFriendlyTreeTime(c.createdAt || c.timeAgo, c.createdAtTs),
        }));
      });
      const tsSec = p.createdAtTs ? Number(p.createdAtTs) : 0;
      const isRecent = Boolean(p.isJustPosted || (tsSec > 0 && (nowSec - tsSec) < 900) || String(p.createdAt || '') === '刚刚');
      result.push(Object.assign({}, p, {
        text: pText,
        content: pText,
        mentionTarget: scrubLegacyRoleParens(p.mentionTarget),
        createdAt: formatFriendlyTreeTime(p.createdAt || p.timeAgo, p.createdAtTs),
        isJustPosted: isRecent,
        likedByMe: liked,
        resonance: Math.max(0, Number(p.resonance || 0) + (liked && !p.likedByMe ? 1 : 0)),
        comments: mergedComms,
      }));
    });
    if (treeWallRuntime.sortMode === 'latest') {
      return result;
    }
    return result.sort((a, b) => {
      const aPin = a.isJustPosted ? 1 : 0;
      const bPin = b.isJustPosted ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;
      return Number(b.resonance || 0) - Number(a.resonance || 0);
    });
  }

  async function refreshTreeWallData(onDone, opts = {}) {
    if (treeWallRuntime.loading && opts.silentPoll) {
      treeWallRuntime.pendingSseRefresh = true;
      if (typeof onDone === 'function') treeWallRuntime.pendingSseOnDone = onDone;
      return;
    }
    const ds = getDS();
    const st = getState();
    const peerId = resolveMyLivePeerId();
    const activeDeptId = treeWallRuntime.wallScope === 'all' ? 'all' : resolveMyTreeDeptId();
    treeWallRuntime.loading = true;
    treeWallRuntime.pendingSseRefresh = false;
    treeWallRuntime.pendingSseOnDone = null;
    const qs = `deptId=${encodeURIComponent(activeDeptId)}&scope=${encodeURIComponent(treeWallRuntime.wallScope)}&viewerPeerId=${encodeURIComponent(peerId)}&sort=${encodeURIComponent(treeWallRuntime.sortMode)}&category=all&days=60`;
    let data = null;
    let echoData = null;
    try {
      const [wallRes, bpRes] = await Promise.all([
        apiTreeRequest(`/api/oasis/tree_wall?${qs}`),
        apiTreeRequest(`/api/oasis/bp_echo_box?peerId=${encodeURIComponent(peerId)}`),
      ]);
      data = wallRes;
      echoData = bpRes;
    } finally {
      treeWallRuntime.loading = false;
      treeWallRuntime.loadedOnce = true;
    }

    const collectedPrivate = [];
    if (data && data.ok) {
      treeWallRuntime.deptId = String(data.deptId || activeDeptId);
      if (data.deptName || data.deptInfo?.name) {
        treeWallRuntime.deptName = String(data.deptName || data.deptInfo?.name || '新加坡智能体组');
      }
      if (Number.isFinite(Number(data.treeVersion))) {
        treeWallRuntime.treeVersion = Number(data.treeVersion);
      }
      if (data.treeState) {
        treeWallRuntime.treeState = String(data.treeState);
        if (ds && typeof ds.setTreeMode === 'function') {
          ds.setTreeMode(treeWallRuntime.treeState);
        }
      }
      treeWallRuntime.treeStateMeta = data.treeStateMeta || null;
      if (Array.isArray(data.managerReplies) && data.managerReplies.length > 0) {
        treeWallRuntime.managerReplies = data.managerReplies;
      }
      if (Array.isArray(data.posts)) {
        const pubPosts = [];
        data.posts.forEach(p => {
          if (p && (p.visibility === 'private_bp' || p.visibility === 'bp_only')) {
            collectedPrivate.push(p);
          } else if (p) {
            pubPosts.push(p);
          }
        });
        treeWallRuntime.posts = pubPosts;
      }
      if (Array.isArray(data.privatePosts)) collectedPrivate.push(...data.privatePosts);
      if (Array.isArray(data.myPrivateNotes)) collectedPrivate.push(...data.myPrivateNotes);
    } else if (!opts.silentPoll || treeWallRuntime.posts.length === 0) {
      treeWallRuntime.treeState = resolveTree3StateMeta(st?.treeMode || 'thriving').key;
      treeWallRuntime.posts = buildFallbackTreePosts();
      if (treeWallRuntime.managerReplies.length === 0) {
        treeWallRuntime.managerReplies = DEFAULT_FALLBACK_MANAGER_REPLIES;
      }
    }
    if (echoData && echoData.ok) {
      const arr = Array.isArray(echoData.whispers)
        ? echoData.whispers
        : (Array.isArray(echoData.items) ? echoData.items : []);
      arr.forEach(w => {
        if (!w) return;
        collectedPrivate.push({
          id: w.ticketCode || w.id || ('bp_' + Math.random().toString(36).slice(2, 7)),
          category: w.category || '仅BP可见',
          text: w.content || w.text || '',
          bpReply: w.bpReply || w.bp_reply || '',
          createdAt: w.createdAt || w.timeAgo || '刚刚',
          createdAtTs: Number(w.createdAtTs || w.created_at || 0),
        });
      });
    }
    if (collectedPrivate.length > 0) {
      treeWallRuntime.privateNotes = collectedPrivate;
    }
    if (typeof onDone === 'function') onDone();
    if (treeWallRuntime.pendingSseRefresh) {
      const nextCb = typeof treeWallRuntime.pendingSseOnDone === 'function'
        ? treeWallRuntime.pendingSseOnDone
        : onDone;
      treeWallRuntime.pendingSseRefresh = false;
      treeWallRuntime.pendingSseOnDone = null;
      refreshTreeWallData(nextCb, { silentPoll: true });
    }
  }

  function ensureTreeWallStyles() {
    if (typeof document === 'undefined' || document.getElementById('oasis-tree-wall-v26-css')) return;
    const style = document.createElement('style');
    style.id = 'oasis-tree-wall-v26-css';
    style.textContent = `
      .tw-shell { display:flex; flex-direction:column; gap:10px; color:#1E1B18; font-size:13.5px; }
      .tw-shell[data-tree-wall-v26="1"] {
        max-height:calc(100vh - 186px); min-height:0;
      }
      .tw-shell[data-tree-wall-v26="1"] > .tw-banner,
      .tw-shell[data-tree-wall-v26="1"] > .tw-dual-economy-bar,
      .tw-shell[data-tree-wall-v26="1"] > .tw-mgr-strip,
      .tw-shell[data-tree-wall-v26="1"] > .tw-toolbar,
      .tw-shell[data-tree-wall-v26="1"] > .tw-compose-box {
        flex-shrink:0;
      }
      .tw-shell[data-tree-wall-v26="1"] > .tw-mgr-strip {
        max-height:190px; overflow-y:auto;
      }
      .tw-banner {
        display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
        padding:10px 14px; border-radius:14px; background:#F4E4C1; border:2px solid #1E1B18;
        box-shadow:0 3px 0 #1E1B18;
      }
      .tw-dual-economy-bar {
        display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
        padding:7px 12px; border-radius:12px; background:#FEF3C7; border:2px solid #2A231D;
        color:#1E1B18; font-size:12px; font-weight:700; line-height:1.45;
      }
      .tw-state-pill {
        display:inline-flex; align-items:center; gap:4px; padding:2.5px 10px; border-radius:999px;
        font-size:11.5px; font-weight:800; border:2px solid #1E1B18 !important; color:#FFFFFF !important;
      }
      /* === v33.2 World Tree Scorched Fire Rim & Frozen Frost/Snowflake Rim VFX === */
      #oasis-rpg-box[data-tree-fx="withered"] {
        border-color: #9A3412 !important;
        box-shadow:
          0 0 0 3px rgba(249, 115, 22, 0.92),
          0 0 26px rgba(234, 88, 12, 0.85),
          0 0 56px rgba(220, 38, 38, 0.55),
          inset 0 0 26px rgba(234, 88, 12, 0.26) !important;
        animation: twScorchedPulse 2.2s ease-in-out infinite alternate;
      }
      #oasis-rpg-box[data-tree-fx="withered"] #oasis-rpg-header {
        background: linear-gradient(90deg, #431407 0%, #7C2D12 52%, #431407 100%) !important;
        border-bottom-color: #EA580C !important;
      }
      #oasis-rpg-box[data-tree-fx="withered"] #oasis-rpg-speaker {
        color: #FFEDD5 !important;
        text-shadow: 0 1px 4px rgba(0,0,0,0.65);
      }
      #oasis-rpg-box[data-tree-fx="withered"] #oasis-rpg-badge {
        background: linear-gradient(135deg, #DC2626, #EA580C) !important;
        color: #FFFBEB !important;
        border-color: #FDBA74 !important;
        box-shadow: 0 0 10px rgba(249, 115, 22, 0.75) !important;
      }
      #oasis-rpg-box[data-tree-fx="petrified"] {
        border-color: #0369A1 !important;
        box-shadow:
          0 0 0 3px rgba(125, 211, 252, 0.95),
          0 0 28px rgba(56, 189, 248, 0.85),
          0 0 60px rgba(186, 230, 253, 0.55),
          inset 0 0 30px rgba(125, 211, 252, 0.34) !important;
        animation: twFrozenPulse 2.8s ease-in-out infinite alternate;
      }
      #oasis-rpg-box[data-tree-fx="petrified"] #oasis-rpg-header {
        background: linear-gradient(90deg, #0C4A6E 0%, #0369A1 50%, #0C4A6E 100%) !important;
        border-bottom-color: #7DD3FC !important;
      }
      #oasis-rpg-box[data-tree-fx="petrified"] #oasis-rpg-speaker {
        color: #F0F9FF !important;
        text-shadow: 0 1px 4px rgba(3, 105, 161, 0.75);
      }
      #oasis-rpg-box[data-tree-fx="petrified"] #oasis-rpg-badge {
        background: linear-gradient(135deg, #0284C7, #38BDF8) !important;
        color: #FFFFFF !important;
        border-color: #E0F2FE !important;
        box-shadow: 0 0 10px rgba(56, 189, 248, 0.75) !important;
      }
      #oasis-rpg-tree-fx-rim {
        position: absolute;
        inset: 0;
        pointer-events: none;
        border-radius: inherit;
        overflow: hidden;
        z-index: 25;
      }
      .tw-fx-scorched-vignette {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        box-shadow: inset 0 -18px 26px rgba(234, 88, 12, 0.32), inset 0 10px 18px rgba(185, 28, 28, 0.22);
        border: 2px solid rgba(251, 146, 60, 0.65);
      }
      .tw-fx-flame-bed {
        position: absolute;
        left: 0; right: 0; bottom: -4px; height: 22px;
        background: linear-gradient(0deg, rgba(234, 88, 12, 0.46) 0%, rgba(251, 146, 60, 0.18) 60%, transparent 100%);
      }
      .tw-fx-flame-tongue {
        position: absolute;
        bottom: -3px;
        width: 22px;
        height: 18px;
        border-radius: 50% 50% 25% 25%;
        background: radial-gradient(circle at 50% 72%, #FEF08A 0%, #FB923C 52%, rgba(220, 38, 38, 0) 100%);
        filter: blur(0.6px);
        transform-origin: 50% 100%;
        animation: twFlameFlicker 1.3s ease-in-out infinite alternate;
      }
      .tw-fx-ember {
        position: absolute;
        left: var(--fx-left, 50%);
        bottom: 2px;
        width: var(--fx-sz, 6px);
        height: var(--fx-sz, 6px);
        border-radius: 999px;
        background: radial-gradient(circle, #FEF08A 0%, #F97316 58%, rgba(220,38,38,0) 100%);
        box-shadow: 0 0 8px #F97316;
        animation: twEmberRise var(--fx-dur, 2.4s) ease-out infinite;
        animation-delay: var(--fx-delay, 0s);
      }
      .tw-fx-ember.is-side-left { left: 6px; bottom: 18%; }
      .tw-fx-ember.is-side-right { left: calc(100% - 12px); bottom: 22%; }
      .tw-fx-frost-vignette {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        box-shadow:
          inset 0 0 26px rgba(125, 211, 252, 0.42),
          inset 0 0 6px rgba(255, 255, 255, 0.85);
        border: 2.5px solid rgba(186, 230, 253, 0.85);
        background:
          radial-gradient(circle at 0% 0%, rgba(224, 242, 254, 0.52) 0%, transparent 18%),
          radial-gradient(circle at 100% 0%, rgba(224, 242, 254, 0.52) 0%, transparent 18%),
          radial-gradient(circle at 0% 100%, rgba(186, 230, 253, 0.44) 0%, transparent 18%),
          radial-gradient(circle at 100% 100%, rgba(186, 230, 253, 0.44) 0%, transparent 18%);
      }
      .tw-fx-icicle-bar {
        position: absolute;
        top: 0; left: 0; right: 0; height: 22px;
      }
      .tw-fx-icicle {
        position: absolute;
        top: 0;
        width: 9px;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
        background: linear-gradient(180deg, rgba(240, 249, 255, 0.95) 0%, rgba(125, 211, 252, 0.72) 70%, rgba(56, 189, 248, 0.2) 100%);
        filter: drop-shadow(0 2px 4px rgba(56, 189, 248, 0.55));
      }
      .tw-fx-snowflake {
        position: absolute;
        top: -14px;
        color: #F0F9FF;
        text-shadow: 0 0 8px rgba(56, 189, 248, 0.95), 0 0 3px #0284C7;
        opacity: 0.92;
        animation: twSnowDrift 3.6s linear infinite;
      }
      @keyframes twScorchedPulse {
        0% { box-shadow: 0 0 0 3px rgba(249,115,22,0.86), 0 0 22px rgba(234,88,12,0.75), 0 0 48px rgba(220,38,38,0.45), inset 0 0 20px rgba(234,88,12,0.22); }
        100% { box-shadow: 0 0 0 3.5px rgba(251,146,60,0.98), 0 0 34px rgba(249,115,22,0.95), 0 0 68px rgba(220,38,38,0.68), inset 0 0 30px rgba(234,88,12,0.36); }
      }
      @keyframes twFlameFlicker {
        0% { transform: scaleY(0.75) scaleX(0.92) translateY(2px); opacity: 0.74; }
        100% { transform: scaleY(1.28) scaleX(1.08) translateY(-2px); opacity: 0.98; }
      }
      @keyframes twEmberRise {
        0% { transform: translateY(0) translateX(0) scale(1); opacity: 0.95; }
        70% { opacity: 0.78; }
        100% { transform: translateY(-68px) translateX(8px) scale(0.35); opacity: 0; }
      }
      @keyframes twFrozenPulse {
        0% { box-shadow: 0 0 0 3px rgba(125,211,252,0.88), 0 0 24px rgba(56,189,248,0.75), 0 0 52px rgba(186,230,253,0.45), inset 0 0 24px rgba(125,211,252,0.28); }
        100% { box-shadow: 0 0 0 3.5px rgba(224,242,254,0.98), 0 0 36px rgba(56,189,248,0.95), 0 0 70px rgba(186,230,253,0.68), inset 0 0 34px rgba(125,211,252,0.42); }
      }
      @keyframes twSnowDrift {
        0% { transform: translateY(0) translateX(0) rotate(0deg); opacity: 0; }
        15% { opacity: 0.95; }
        85% { opacity: 0.85; }
        100% { transform: translateY(96px) translateX(12px) rotate(140deg); opacity: 0; }
      }
      .tw-scope-switch {
        display:inline-flex; align-items:center; background:#FFF8EA; border:2px solid #1E1B18;
        border-radius:999px; padding:2px; gap:2px;
      }
      .tw-scope-btn {
        padding:3px 10px; border-radius:999px; border:none; background:transparent;
        color:#574B3F; font-size:11.5px; font-weight:800; cursor:pointer; transition:all 0.14s ease;
      }
      .tw-scope-btn.active { background:#1E1B18; color:#FFF8EA; }
      .tw-mgr-strip {
        padding:8px 12px; border-radius:12px; background:#F5EBD6; border:2px solid #2A231D;
      }
      .tw-toolbar {
        display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;
      }
      .tw-pill {
        padding:4px 11px; border-radius:999px; border:2px solid #1E1B18;
        background:#FAF1DE; color:#1E1B18; font-size:12px; font-weight:800; cursor:pointer;
        box-shadow:0 2px 0 #1E1B18;
        transition:background-color 0.14s ease, transform 0.12s ease;
      }
      .tw-pill:hover { background:#FDE68A; transform:translateY(-1px); }
      .tw-pill.active { background:#1E1B18; border-color:#1E1B18; color:#FFF8EA; }
      .tw-pill.sort.active { background:#F59E0B; border-color:#1E1B18; color:#1E1B18; }
      .tw-pill.mention.active { background:#FDE68A; border-color:#1E1B18; color:#1E1B18; }
      .tw-feed {
        flex:1 1 auto; min-height:170px; max-height:clamp(170px, calc(100vh - 385px), 450px); overflow-y:auto;
        display:flex; flex-direction:column; gap:11px; padding-right:6px;
      }
      .tw-sunlight-feed {
        flex:1 1 auto; min-height:170px; max-height:clamp(170px, calc(100vh - 320px), 500px); overflow-y:auto;
        display:flex; flex-direction:column; gap:12px; padding-right:6px;
      }
      .tw-post-card {
        padding:14px 16px; border-radius:14px; background:#FFFFFF; border:2px solid #2A231D;
        box-shadow:0 3px 0 rgba(30,27,24,0.12);
        display:flex; flex-direction:column; gap:8px; color:#1E1B18;
      }
      .tw-sunlight-card {
        padding:16px 18px; border-radius:16px; background:#FFFFFF; border:2.5px solid #1E1B18;
        box-shadow:0 4px 0 #1E1B18;
        display:flex; flex-direction:column; gap:10px; color:#1E1B18;
      }
      .tw-vote-btn {
        display:inline-flex; align-items:center; gap:5px; padding:6px 13px; border-radius:10px;
        border:2px solid #1E1B18; background:#FAF1DE; color:#1E1B18;
        font-size:12.5px; font-weight:800; cursor:pointer; box-shadow:0 2px 0 #1E1B18;
        transition:transform 0.12s ease, background-color 0.14s ease;
      }
      .tw-vote-btn:hover { background:#FDE68A; transform:translateY(-1px); }
      .tw-vote-btn.hit.active  { background:#16A34A; border-color:#1E1B18; color:#FFFFFF; }
      .tw-vote-btn.mid.active  { background:#F59E0B; border-color:#1E1B18; color:#1E1B18; }
      .tw-vote-btn.miss.active { background:#DC2626; border-color:#1E1B18; color:#FFFFFF; }
      .tw-sunlight-pill-btn {
        display:inline-flex; align-items:center; gap:5px; padding:6px 13px; border-radius:999px;
        background:#F59E0B; border:2px solid #1E1B18; color:#1E1B18;
        box-shadow:0 3px 0 #1E1B18;
        font-size:12.5px; font-weight:900; cursor:pointer; white-space:nowrap;
        transition:transform 0.12s ease, background-color 0.14s ease;
      }
      .tw-sunlight-pill-btn:hover { background:#FBBF24; transform:translateY(-1px); }
      .tw-post-card.just-posted {
        border-color:#16A34A; background:#ECFDF5;
      }
      .tw-post-head { display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap; font-size:11.5px; }
      .tw-cat-tag {
        padding:2px 9px; border-radius:999px; background:#E0F2FE; border:1.5px solid #0369A1;
        color:#0C4A6E; font-weight:800; font-size:11px;
      }
      .tw-at-tag {
        padding:2px 9px; border-radius:999px; background:#FEF3C7; border:1.5px solid #B45309;
        color:#78350F; font-weight:800; font-size:11px;
      }
      .tw-conv-tag {
        padding:2px 9px; border-radius:999px; background:#DCFCE7; border:1.5px solid #166534;
        color:#14532D; font-weight:800; font-size:11px;
      }
      .tw-new-tag {
        padding:2px 8px; border-radius:999px; background:#16A34A; border:1.5px solid #1E1B18;
        color:#FFFFFF; font-weight:800; font-size:10.5px;
      }
      .tw-act-btn {
        padding:4px 12px; border-radius:999px; border:2px solid #2A231D;
        background:#FAF1DE; color:#1E1B18; font-size:12px; font-weight:800; cursor:pointer;
        box-shadow:0 2px 0 #1E1B18;
      }
      .tw-act-btn:hover { background:#FDE68A; }
      .tw-act-btn.liked { background:#FEE2E2; border-color:#991B1B; color:#991B1B; }
      .tw-act-btn.comm-open { background:#E0F2FE; border-color:#0369A1; color:#0C4A6E; }
      .tw-act-btn.tw-del-btn {
        margin-left:auto; padding:3px 10px; font-size:11.5px;
        background:#FFF5F5; border-color:rgba(153,27,27,0.55); color:#991B1B;
        box-shadow:0 1.5px 0 rgba(153,27,27,0.45);
      }
      .tw-act-btn.tw-del-btn:hover { background:#FEE2E2; border-color:#991B1B; }
      .tw-comm-del-btn {
        margin-left:6px; padding:1px 6px; border-radius:999px;
        border:1px solid rgba(153,27,27,0.45); background:#FFF5F5; color:#991B1B;
        font-size:10.5px; font-weight:700; cursor:pointer; vertical-align:middle;
        line-height:1.35;
      }
      .tw-comm-del-btn:hover { background:#FEE2E2; border-color:#991B1B; }
      .tw-comments-drawer {
        margin-top:4px; padding:10px 12px; border-radius:12px; background:#F5EBD6; border:2px solid #2A231D;
        display:flex; flex-direction:column; gap:6px;
      }
      .tw-compose-box {
        padding:10px 14px; border-radius:14px; background:#F5EBD6; border:2px solid #1E1B18;
        box-shadow:0 3px 0 #1E1B18;
        display:flex; flex-direction:column; gap:7px;
      }
      .tw-custom-at-inp {
        height:24px; width:155px; padding:0 8px; border-radius:999px;
        border:2px dashed #2A231D; background:#FFFFFF; color:#1E1B18; font-size:11px;
      }
      .tw-custom-at-inp:focus { outline:none; border-style:solid; border-color:#D97706; }
      .tw-guardrail-alert {
        padding:7px 11px; border-radius:10px; background:#FEE2E2; border:2px solid #991B1B;
        color:#7F1D1D; font-size:12px; font-weight:800; line-height:1.45;
      }
      .tw-conversion-banner {
        padding:8px 12px; border-radius:12px; background:#DCFCE7; border:2px solid #166534;
        color:#14532D; font-size:12.5px; font-weight:800; line-height:1.48;
      }
      .tw-mvp-tabs {
        display:flex; align-items:center; gap:8px; flex-wrap:wrap;
        padding-bottom:8px; border-bottom:2.5px dashed rgba(30,27,24,0.22);
      }
      .tw-mvp-tab {
        display:inline-flex; align-items:center; gap:6px; padding:8px 16px; border-radius:13px;
        border:2.5px solid #1E1B18; background:#FAF1DE; color:#1E1B18;
        font-size:13.5px; font-weight:900; cursor:pointer; box-shadow:3px 3px 0 #1E1B18;
        transition:transform 0.12s ease, background-color 0.12s ease;
      }
      .tw-mvp-tab:hover { background:#FDE68A; transform:translateY(-1px); }
      .tw-mvp-tab.active { background:#1E1B18; color:#FFF8EA; box-shadow:3px 3px 0 #D97706; }
      .tw-vis-switch {
        display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;
      }
      @media (max-width:560px) { .tw-vis-switch { grid-template-columns:1fr; } }
      .tw-vis-pill {
        display:flex; flex-direction:column; align-items:flex-start; gap:3px;
        padding:11px 14px; border-radius:15px; border:2.5px solid #1E1B18;
        background:#FAF1DE; color:#1E1B18; cursor:pointer; text-align:left;
        box-shadow:3px 3px 0 #1E1B18; transition:transform 0.12s ease, background-color 0.12s ease;
      }
      .tw-vis-pill:hover { transform:translateY(-1px); }
      .tw-vis-pill.public.active {
        background:#FDE68A; border-width:3px; color:#1E1B18; box-shadow:4px 4px 0 #1E1B18;
      }
      .tw-vis-pill.private.active {
        background:#3730A3; border-width:3px; color:#FFFFFF; box-shadow:4px 4px 0 #1E1B18;
      }
      .tw-vis-pill.private.active .tw-vis-sub { color:#E0E7FF; }
      .tw-vis-sub { font-size:11.5px; font-weight:700; color:#574B3F; }
      .tw-reassure-bar {
        display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;
        padding:8px 12px; border-radius:12px; border:2px solid #1E1B18;
        background:#FEF3C7; color:#1E1B18; font-size:12.5px; font-weight:800;
      }
      .tw-reassure-bar.is-private {
        background:#EEF2FF; border-color:#3730A3; color:#1E1B4B;
      }
      .tw-compose-card {
        display:flex; flex-direction:column; gap:12px; padding:16px 18px; border-radius:18px;
        background:#FFF8EA; border:3px solid #1E1B18; box-shadow:6px 6px 0 #1E1B18;
      }
      .tw-compose-card.is-private {
        background:#F5F3FF; border-color:#312E81; box-shadow:6px 6px 0 #312E81;
      }
      .tw-compose-textarea {
        width:100%; box-sizing:border-box; min-height:112px; padding:12px 14px;
        border-radius:14px; border:2.5px solid #1E1B18; background:#FFFFFF; color:#1E1B18;
        font-size:14.5px; line-height:1.62; font-weight:600; resize:vertical;
        font-family:inherit;
      }
      .tw-compose-textarea:focus { outline:none; border-color:#D97706; background:#FFFDF7; }
      .tw-submit-big {
        padding:11px 22px; border-radius:14px; border:2.5px solid #1E1B18;
        background:#16A34A; color:#FFFFFF; font-size:15px; font-weight:900;
        cursor:pointer; box-shadow:4px 4px 0 #1E1B18;
        transition:transform 0.12s ease, background-color 0.12s ease;
      }
      .tw-submit-big:hover:not(:disabled) { background:#15803D; transform:translateY(-1px); }
      .tw-submit-big.is-private { background:#4338CA; }
      .tw-submit-big.is-private:hover:not(:disabled) { background:#3730A3; }
      .tw-submit-big:disabled { opacity:0.55; cursor:not-allowed; }
      .tw-private-pin-card {
        padding:13px 15px; border-radius:14px; background:#EEF2FF; border:2.5px solid #3730A3;
        box-shadow:4px 4px 0 #312E81; color:#1E1B4B; display:flex; flex-direction:column; gap:7px;
      }
      .tw-private-badge {
        display:inline-flex; align-items:center; gap:4px; padding:2px 9px; border-radius:999px;
        background:#3730A3; color:#FFFFFF; font-size:11px; font-weight:800; border:1.5px solid #1E1B18;
      }
    `;
    document.head.appendChild(style);
  }

  function stopTreeWallPolling() {
    if (treeWallRuntime.pollTimer) {
      clearInterval(treeWallRuntime.pollTimer);
      treeWallRuntime.pollTimer = null;
    }
    if (treeWallRuntime.sseListener && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      try { window.removeEventListener('oasis:tree-updated', treeWallRuntime.sseListener); } catch (_) {}
      treeWallRuntime.sseListener = null;
    }
    treeWallRuntime.pendingSseRefresh = false;
    treeWallRuntime.pendingSseOnDone = null;
  }

  function mountWorldTreeWall(slotEl, opts = {}) {
    if (!slotEl) return;
    ensureTreeWallStyles();
    stopTreeWallPolling();

    const ds = getDS();
    const st = getState();
    if (opts.tab === 'sunlight' || opts.focus === 'sunlight') {
      treeWallRuntime.managerRepliesExpanded = true;
    }
    if (treeWallRuntime.posts.length === 0) {
      treeWallRuntime.posts = buildFallbackTreePosts();
    }

    const getFilteredSortedPosts = () => {
      const nowSec = Date.now() / 1000;
      const list = (Array.isArray(treeWallRuntime.posts) ? treeWallRuntime.posts : []).filter(p => {
        if (!p) return false;
        const txt = String(p.text || p.content || '').trim();
        if (!txt) return false;
        return matchPostCategoryFilter(p.category, treeWallRuntime.categoryFilter);
      });
      if (treeWallRuntime.sortMode === 'latest') {
        return list;
      }
      return list.slice().sort((a, b) => {
        const aRecent = Boolean(a.isJustPosted || (a.createdAtTs && (nowSec - Number(a.createdAtTs)) < 900) || String(a.createdAt || '') === '刚刚') ? 1 : 0;
        const bRecent = Boolean(b.isJustPosted || (b.createdAtTs && (nowSec - Number(b.createdAtTs)) < 900) || String(b.createdAt || '') === '刚刚') ? 1 : 0;
        if (aRecent !== bRecent) return bRecent - aRecent;
        if (aRecent && bRecent) {
          return Number(b.createdAtTs || 0) - Number(a.createdAtTs || 0);
        }
        return Number(b.resonance || 0) - Number(a.resonance || 0);
      });
    };

    const buildFeedCardsHtml = (filteredPosts) => {
      if (!filteredPosts || filteredPosts.length === 0) {
        return `<div style="text-align:center;padding:36px 18px;color:#94a3b8;font-size:13px">该分类下暂无留言，快来挂上第一片真实心声树叶吧 🌱</div>`;
      }
      const nowSec = Date.now() / 1000;
      const ownStore = readLocalTreeStore();
      const myPostIds = ownStore.myPostIds || {};
      const myCommentIds = ownStore.myCommentIds || {};
      return filteredPosts.map((p, idx) => {
        const pid = String(p.postId || p.id || `post_${idx}`);
        const postText = String(p.text || p.content || '').trim();
        const postTime = formatFriendlyTreeTime(p.createdAt || p.timeAgo, p.createdAtTs);
        const comms = (Array.isArray(p.comments) ? p.comments : []).filter(c => c && String(c.text || c.content || '').trim());
        const commOpen = Boolean(treeWallRuntime.expandedCommentPostIds[pid]);
        const rawMention = scrubLegacyRoleParens(p.mentionTarget || '');
        const draftComm = treeWallRuntime.commentDrafts[pid] || '';
        const commNotice = treeWallRuntime.commentNotices[pid] || null;
        const isJustPosted = Boolean(p.isJustPosted || (p.createdAtTs && (nowSec - Number(p.createdAtTs)) < 900) || postTime === '刚刚');
        const isAutoConv = Boolean(p.autoConverted || p.convertedFromHarsh);
        const showDeptBadge = treeWallRuntime.wallScope === 'all' && p.deptName;
        const isMyPost = Boolean(myPostIds[pid] || p.isMine);

        return `
          <div class="tw-post-card ${isJustPosted ? 'just-posted' : ''}" data-tw-post-card="${esc(pid)}" data-tw-idx="${idx + 1}">
            <div class="tw-post-head">
              <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${isJustPosted ? `<span class="tw-new-tag">🌱 刚刚新挂</span>` : ''}
                ${showDeptBadge ? `<span class="tw-cat-tag" style="background:#EDE9FE;border-color:#6D28D9;color:#4C1D95">🏢 ${esc(p.deptName)}</span>` : ''}
                <span class="tw-cat-tag">${esc(formatPostCategoryBadge(p.category))}</span>
                ${rawMention && rawMention !== '不@特定人' && rawMention !== 'none'
                  ? `<span class="tw-at-tag">@${esc(rawMention.replace(/^@/, ''))}</span>`
                  : ''}
                ${isAutoConv
                  ? `<span class="tw-conv-tag">✨ AI温和转换</span>`
                  : (p.polishedUsed ? `<span style="font-size:11px;color:#166534;font-weight:800">✨ AI正向润色</span>` : '')}
              </div>
              <span style="font-size:11.5px;color:#574B3F;font-weight:600">${esc(p.authorAlias || '绿洲树友')} · ${esc(postTime)}</span>
            </div>
            <div style="font-size:14px;line-height:1.62;color:#1E1B18;word-break:break-word">${esc(postText)}</div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:2px;flex-wrap:wrap">
              <button type="button" class="tw-act-btn ${p.likedByMe ? 'liked' : ''}" data-tw-like="${esc(pid)}">
                ❤️ 同感共鸣 (${Number(p.resonance || 0)})
              </button>
              <button type="button" class="tw-act-btn ${commOpen ? 'comm-open' : ''}" data-tw-toggle-comm="${esc(pid)}">
                💬 队友接话 (${comms.length})
              </button>
              ${isMyPost ? `
                <button type="button" class="tw-act-btn tw-del-btn" data-tw-del-post="${esc(pid)}" title="删除你的这条世界树心声">
                  🗑️ 删除
                </button>
              ` : ''}
            </div>
            ${commOpen ? `
              <div class="tw-comments-drawer">
                ${comms.length === 0
                  ? `<div style="font-size:12px;color:#574B3F">还没有队友接话，匿名留一句暖心共鸣或实用支招立得 +5✨！</div>`
                  : comms.map(c => {
                      const commText = String(c.text || c.content || '').trim();
                      const commAlias = String(c.authorAlias || '匿名队友');
                      const commTime = formatFriendlyTreeTime(c.createdAt || c.timeAgo, c.createdAtTs);
                      const cid = String(c.commentId || c.id || '').trim();
                      const isMyComm = Boolean(cid && (myCommentIds[cid] || c.isMine));
                      return `
                        <div style="font-size:12.5px;color:#1E1B18;padding:4px 0;border-bottom:1px dashed rgba(42,35,29,0.20);line-height:1.5">
                          <span style="color:#166534;font-weight:800">💬 ${esc(commAlias)}：</span>${esc(commText)}
                          <span style="color:#574B3F;font-size:11px;margin-left:6px">${esc(commTime)}</span>
                          ${isMyComm ? `<button type="button" class="tw-comm-del-btn" data-tw-del-comm="${esc(cid)}" data-tw-post-id="${esc(pid)}" title="删除你的这条接话">🗑️ 删除</button>` : ''}
                        </div>
                      `;
                    }).join('')}
                ${commNotice ? `
                  <div class="${commNotice.kind === 'alert' ? 'tw-guardrail-alert' : 'tw-conversion-banner'}" style="font-size:11px;padding:4px 8px">
                    ${esc(commNotice.text)}
                  </div>
                ` : ''}
                <div style="display:flex;gap:6px;align-items:center;margin-top:3px">
                  <input type="text" class="inp" data-tw-comm-inp="${esc(pid)}" value="${esc(draftComm)}"
                    placeholder="匿名接话支招或点个同感（不记名，护栏自动温和化，立奖 +5✨）…"
                    style="flex:1;height:29px;padding:0 11px;font-size:12px;border-radius:999px" />
                  <button type="button" class="btn xs emerald" data-tw-comm-send="${esc(pid)}">发送 (+5✨)</button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    };

    const bindFeedCardEvents = (feedEl) => {
      if (!feedEl) return;

      // Like (`POST /api/oasis/tree_like`) — 1 vote per user with in-flight guard so rapid clicking NEVER stacks infinite likes!
      const likeInFlight = new Set();
      feedEl.querySelectorAll('[data-tw-like]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pid = btn.getAttribute('data-tw-like');
          if (!pid || likeInFlight.has(pid)) return;
          const post = treeWallRuntime.posts.find(x => String(x.postId || x.id) === pid);
          if (!post) return;
          likeInFlight.add(pid);
          const prevScroll = feedEl.scrollTop;
          const wasLiked = Boolean(post.likedByMe);
          const desiredLiked = !wasLiked;
          post.likedByMe = desiredLiked;
          post.resonance = Math.max(0, Number(post.resonance || 0) + (desiredLiked ? 1 : -1));
          const store = readLocalTreeStore();
          if (!store.likes) store.likes = {};
          if (!store.likeRewarded) store.likeRewarded = {};
          store.likes[pid] = post.likedByMe;
          let gainedLikePts = 0;
          if (post.likedByMe && !store.likeRewarded[pid]) {
            store.likeRewarded[pid] = true;
            const liveDs = getDS();
            const beforeLikePts = Number(getState()?.points || 0);
            liveDs?.addPoints?.(2, 'tree_like');
            const afterLikePts = Number(getState()?.points ?? beforeLikePts);
            gainedLikePts = Math.max(0, afterLikePts - beforeLikePts);
            try { global.DioramaUI?.syncHud?.(); } catch (_) {}
          }
          writeLocalTreeStore(store);
          playSfx('water');
          if (post.likedByMe) {
            emitVfxBurst(0.5, 0.48, gainedLikePts > 0 ? `❤️ 同感共鸣 +${gainedLikePts}✨!` : '❤️ 同感共鸣 +1!', '#fb7185');
          }
          renderFeedOnly(prevScroll, true);

          try {
            const res = await apiTreeRequest('/api/oasis/tree_like', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ postId: pid, peerId: resolveMyLivePeerId(), desiredLiked }),
            });
            if (res && res.ok) {
              post.resonance = Number(res.resonance ?? post.resonance);
              post.likedByMe = Boolean(res.liked ?? post.likedByMe);
              const s2 = readLocalTreeStore();
              if (!s2.likes) s2.likes = {};
              s2.likes[pid] = post.likedByMe;
              writeLocalTreeStore(s2);
              renderFeedOnly(feedEl.scrollTop, true);
            }
          } finally {
            likeInFlight.delete(pid);
          }
        });
      });

      // Self-Delete Own Post (`POST /api/oasis/tree_post/delete`)
      feedEl.querySelectorAll('[data-tw-del-post]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pid = btn.getAttribute('data-tw-del-post');
          if (!pid) return;
          const prevScroll = feedEl.scrollTop;
          treeWallRuntime.posts = (Array.isArray(treeWallRuntime.posts) ? treeWallRuntime.posts : [])
            .filter(x => String(x?.postId || x?.id || '') !== pid);
          delete treeWallRuntime.expandedCommentPostIds[pid];
          delete treeWallRuntime.commentDrafts[pid];
          delete treeWallRuntime.commentNotices[pid];
          const store = readLocalTreeStore();
          if (Array.isArray(store.userPosts)) {
            store.userPosts = store.userPosts.filter(x => String(x?.postId || x?.id || '') !== pid);
          }
          if (store.myPostIds) delete store.myPostIds[pid];
          if (store.likes) delete store.likes[pid];
          if (store.comments) delete store.comments[pid];
          writeLocalTreeStore(store);
          playSfx('choice');
          notifyWhisper('🗑️ 已删除你的这条世界树心声');
          renderFeedOnly(prevScroll, true);

          await apiTreeRequest('/api/oasis/tree_post/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postId: pid,
              peerId: resolveMyLivePeerId(),
              selfOwned: true,
            }),
          });
        });
      });

      // Self-Delete Own Comment (`POST /api/oasis/tree_comment/delete`)
      feedEl.querySelectorAll('[data-tw-del-comm]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const cid = btn.getAttribute('data-tw-del-comm');
          const pid = btn.getAttribute('data-tw-post-id');
          if (!cid || !pid) return;
          const prevScroll = feedEl.scrollTop;
          const post = (Array.isArray(treeWallRuntime.posts) ? treeWallRuntime.posts : [])
            .find(x => String(x?.postId || x?.id || '') === pid);
          if (post && Array.isArray(post.comments)) {
            post.comments = post.comments.filter(c => c && String(c.commentId || c.id || '') !== cid && String(c.id || '') !== cid);
            post.commentCount = post.comments.length;
          }
          const store = readLocalTreeStore();
          if (store.comments && Array.isArray(store.comments[pid])) {
            store.comments[pid] = store.comments[pid].filter(c => c && String(c.commentId || c.id || '') !== cid && String(c.id || '') !== cid);
          }
          if (store.myCommentIds) delete store.myCommentIds[cid];
          writeLocalTreeStore(store);
          playSfx('choice');
          notifyWhisper('🗑️ 已删除你的这条接话');
          renderFeedOnly(prevScroll, true);

          await apiTreeRequest('/api/oasis/tree_comment/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              postId: pid,
              commentId: cid,
              peerId: resolveMyLivePeerId(),
              selfOwned: true,
            }),
          });
        });
      });

      // Toggle Comments
      feedEl.querySelectorAll('[data-tw-toggle-comm]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pid = btn.getAttribute('data-tw-toggle-comm');
          treeWallRuntime.expandedCommentPostIds[pid] = !treeWallRuntime.expandedCommentPostIds[pid];
          delete treeWallRuntime.commentNotices[pid];
          renderFeedOnly(feedEl.scrollTop, true);
        });
      });

      // Comment Input
      feedEl.querySelectorAll('[data-tw-comm-inp]').forEach(inp => {
        const pid = inp.getAttribute('data-tw-comm-inp');
        inp.addEventListener('input', () => { treeWallRuntime.commentDrafts[pid] = inp.value; });
        inp.addEventListener('keydown', ev => {
          if (ev.key !== 'Escape') ev.stopPropagation();
          if ((ev.key === 'Enter' || ev.code === 'NumpadEnter') && !ev.isComposing && ev.keyCode !== 229) {
            ev.preventDefault();
            const sendBtn = feedEl.querySelector(`[data-tw-comm-send="${pid}"]`);
            if (sendBtn) sendBtn.click();
          }
        });
      });

      // Submit Comment with Strict 2-Tier AI Speech Guardrail (`POST /api/oasis/tree_comment`, +5✨)
      feedEl.querySelectorAll('[data-tw-comm-send]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const pid = btn.getAttribute('data-tw-comm-send');
          const rawTxt = String(treeWallRuntime.commentDrafts[pid] || '').trim();
          if (!rawTxt) return;
          const cleanTxt = (global.DioramaHRBP && typeof global.DioramaHRBP.scrubPiiPlainText === 'function')
            ? (global.DioramaHRBP.scrubPiiPlainText(rawTxt) || rawTxt)
            : rawTxt;
          const prevScroll = feedEl.scrollTop;
          const commentId = 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5);
          btn.disabled = true;

          const res = await apiTreeRequest('/api/oasis/tree_comment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ postId: pid, peerId: resolveMyLivePeerId(), commentId, text: cleanTxt }),
          });
          btn.disabled = false;

          if (res && res.blocked) {
            const msg = String(res.guardrailMessage || '🛡️ 小绿护栏拦截：检测到不当用语或纯情绪攻击，接话未发出。');
            treeWallRuntime.commentNotices[pid] = { kind: 'alert', text: msg };
            notifyWhisper(msg);
            renderFeedOnly(prevScroll, true);
            return;
          }

          const post = treeWallRuntime.posts.find(x => String(x.postId || x.id) === pid);
          let convertedNotice = '';
          if (res && res.ok) {
            treeWallRuntime.commentDrafts[pid] = '';
            const ownStore = readLocalTreeStore();
            ownStore.myCommentIds[commentId] = true;
            const returnedCid = String(res.commentId || res.comment?.commentId || res.comment?.id || '').trim();
            if (returnedCid) ownStore.myCommentIds[returnedCid] = true;
            writeLocalTreeStore(ownStore);
            if (post && Array.isArray(res.comments)) {
              post.comments = res.comments;
            }
            if (res.autoConverted) {
              convertedNotice = String(res.conversionNotice || '✨ 检测到激烈措辞，小绿护栏已自动温和化转换后发出！');
            }
          } else {
            // Static / offline mode 2-tier guardrail
            const localGuard = evaluateLocalSpeechGuardrail(cleanTxt, true);
            if (localGuard.blocked) {
              treeWallRuntime.commentNotices[pid] = { kind: 'alert', text: localGuard.guardrailMessage };
              notifyWhisper(localGuard.guardrailMessage);
              renderFeedOnly(prevScroll, true);
              return;
            }
            const finalCommTxt = localGuard.autoConverted ? localGuard.convertedText : cleanTxt;
            treeWallRuntime.commentDrafts[pid] = '';
            const newComm = {
              id: commentId,
              commentId,
              authorAlias: '绿洲树友',
              isMine: true,
              text: finalCommTxt,
              content: finalCommTxt,
              createdAt: '刚刚',
            };
            if (post) {
              if (!Array.isArray(post.comments)) post.comments = [];
              post.comments.push(newComm);
            }
            const store = readLocalTreeStore();
            if (!store.comments) store.comments = {};
            if (!Array.isArray(store.comments[pid])) store.comments[pid] = [];
            store.comments[pid].push(newComm);
            store.myCommentIds[commentId] = true;
            writeLocalTreeStore(store);
            if (localGuard.autoConverted) {
              convertedNotice = String(localGuard.conversionNotice || '✨ 检测到激烈措辞，小绿护栏已自动温和化转换后发出！');
            }
          }

          const liveDs = getDS();
          const beforePts = Number(getState()?.points || 0);
          liveDs?.addPoints?.(5, 'tree_comment');
          const afterPts = Number(getState()?.points ?? beforePts);
          const gainedPts = Math.max(0, afterPts - beforePts);
          try { global.DioramaUI?.syncHud?.(); } catch (_) {}

          if (convertedNotice) {
            treeWallRuntime.commentNotices[pid] = { kind: 'ok', text: convertedNotice };
            notifyWhisper(gainedPts > 0 ? `${convertedNotice}（+${gainedPts}✨ 星光）` : convertedNotice);
          } else {
            delete treeWallRuntime.commentNotices[pid];
            notifyWhisper(gainedPts > 0
              ? `💬 匿名接话已发出，奖励 +${gainedPts}✨ 星光！`
              : '💬 匿名接话已发出！（今日接话星光已达上限，明天继续～）');
          }

          markDailyStep('tree');
          playSfx('coin');
          emitVfxBurst(
            0.5,
            0.48,
            gainedPts > 0 ? `💬 队友匿名接话 +${gainedPts}✨!` : '💬 队友匿名接话已发出!',
            '#34d399',
            'celebrate'
          );
          renderFeedOnly(prevScroll, true);
        });
      });
    };

    const buildPrivatePinCardsHtml = () => {
      const notes = getMergedMyPrivateNotes();
      if (!notes || notes.length === 0) return '';
      return notes.map(n => `
        <div class="tw-private-pin-card">
          <div class="tw-post-head">
            <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="tw-private-badge">🔒 仅自己和 BP 可见</span>
              <span class="tw-cat-tag" style="background:#FFFFFF;border-color:#3730A3;color:#312E81">${esc(formatPostCategoryBadge(n.category))}</span>
            </div>
            <span style="font-size:11.5px;color:#312E81;font-weight:700">我的私密心声 · ${esc(n.createdAt)}</span>
          </div>
          <div style="font-size:14px;line-height:1.62;color:#1E1B4B;word-break:break-word;font-weight:600">${esc(n.text)}</div>
          ${n.bpReply ? `
            <div style="padding:8px 11px;border-radius:10px;background:#FFFFFF;border:2px solid #3730A3;font-size:12.5px;color:#1E1B18;line-height:1.55">
              <b style="color:#4338CA">💌 BP 专属暖心回音：</b>${esc(n.bpReply)}
            </div>
          ` : `
            <div style="font-size:11.5px;color:#4338CA;font-weight:700">🌙 已直达真人 BP 专属收件箱（绝不公开展示，BP 回复后会直接显示在这里）</div>
          `}
        </div>
      `).join('');
    };

    const renderFeedOnly = (preserveScrollTop = null, forceRebuild = false) => {
      if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') {
        stopTreeWallPolling();
        return;
      }
      if (treeWallRuntime.activeTab !== 'wall') return;
      const feedEl = slotEl.querySelector('#tw-feed-scroll');
      if (!feedEl) return;

      // Never interrupt an active comment input during background silent polling!
      if (!forceRebuild && typeof document !== 'undefined' && document.activeElement) {
        const ae = document.activeElement;
        if (feedEl.contains(ae) && ae.hasAttribute && ae.hasAttribute('data-tw-comm-inp')) {
          return;
        }
      }

      const prevTop = preserveScrollTop !== null ? preserveScrollTop : feedEl.scrollTop;
      if (treeWallRuntime.bpHealingMode) {
        const myPriv = getMergedMyPrivateNotes();
        feedEl.innerHTML = myPriv.length > 0
          ? buildPrivatePinCardsHtml()
          : `<div style="padding:18px;border-radius:14px;background:#FFFFFF;border:2px solid #1E1B18;text-align:center;color:#574B3F;font-weight:700">🌙 还没有私密倾诉记录。点上方「✍️ 继续倾诉」，把心事悄悄告诉我吧～</div>`;
        feedEl.scrollTop = prevTop;
        return;
      }
      const filteredPosts = getFilteredSortedPosts();
      feedEl.innerHTML = buildPrivatePinCardsHtml() + buildFeedCardsHtml(filteredPosts);
      feedEl.scrollTop = prevTop;
      bindFeedCardEvents(feedEl);

      const cntLbl = slotEl.querySelector('#tw-feed-count-lbl');
      if (cntLbl) cntLbl.textContent = `共 ${filteredPosts.length} 条心声`;
      const bEl = typeof document !== 'undefined' ? document.getElementById('oasis-rpg-badge') : null;
      if (bEl) bEl.textContent = resolveTree3StateMeta(st?.treeMode || treeWallRuntime.treeState).badge;
    };

    const renderWall = (preserveScrollTop = null) => {
      if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') {
        stopTreeWallPolling();
        return;
      }
      const curModeMeta = resolveTree3StateMeta(st?.treeMode || treeWallRuntime.treeState);
      const isBpHealing = Boolean(treeWallRuntime.bpHealingMode);
      if (!isBpHealing) {
        setDialogueBadgeText(curModeMeta.badge, true);
        applyWorldTreeBoardRimFx(curModeMeta.key);
      } else {
        applyWorldTreeBoardRimFx('');
      }
      const mgrReplies = getMergedManagerReplies();
      const filteredPosts = getFilteredSortedPosts();
      const myPrivateNotes = getMergedMyPrivateNotes();
      const totalCount = filteredPosts.length;
      const activeTab = (treeWallRuntime.activeTab === 'wall' || treeWallRuntime.activeTab === 'announce')
        ? treeWallRuntime.activeTab
        : 'compose';
      const isPrivate = isBpHealing ? true : Boolean(treeWallRuntime.privateMode);

      const tUi = RPG_TREE_I18N[getRpgLang()] || RPG_TREE_I18N.zh;
      const topTabBarHtml = isBpHealing ? `
        <div class="tw-mvp-tabs" role="tablist" aria-label="${esc(tUi.bpIntroTitle)}">
          <button type="button" class="tw-mvp-tab ${activeTab === 'compose' ? 'active' : ''}" data-tw-main-tab="compose">
            ${esc(tUi.bpTabCompose)}
          </button>
          <button type="button" class="tw-mvp-tab ${activeTab === 'wall' ? 'active' : ''}" data-tw-main-tab="wall">
            ${esc(tUi.bpTabHistory(myPrivateNotes.length))}
          </button>
          <button type="button" class="btn xs emerald" id="tw-btn-switch-tree-mode" style="margin-left:auto">
            ${esc(tUi.switchTreeBtn)}
          </button>
        </div>
      ` : `
        <div class="tw-mvp-tabs" role="tablist" aria-label="World Tree Tabs">
          <button type="button" class="tw-mvp-tab ${activeTab === 'compose' ? 'active' : ''}" data-tw-main-tab="compose">
            ${esc(tUi.tabCompose)}
          </button>
          <button type="button" class="tw-mvp-tab ${activeTab === 'wall' ? 'active' : ''}" data-tw-main-tab="wall">
            ${esc(tUi.tabWall(totalCount + myPrivateNotes.length))}
          </button>
          <button type="button" class="tw-mvp-tab ${activeTab === 'announce' ? 'active' : ''}" data-tw-main-tab="announce">
            ${esc(tUi.tabAnnounce(mgrReplies.length))}
          </button>
          <span class="tw-state-pill" style="margin-left:auto;background:${curModeMeta.bg};border:2px solid #1E1B18;color:#ffffff" title="${esc(trRpgRuntime(curModeMeta.desc))}">
            ${esc(trRpgRuntime(curModeMeta.badge))}
          </span>
        </div>
      `;

      let tabBodyHtml = '';

      if (activeTab === 'compose') {
        const bpElderBadgeImgHtml = `<div style="width:46px;height:46px;border-radius:12px;border:2px solid #1E1B18;background:radial-gradient(circle at 50% 42%,#FEF3C7 0%,#D1FAE5 70%,#A7F3D0 100%);display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden;box-shadow:0 2px 0 #1E1B18">${resolvePortraitHtml(BP_HOODED_ELDER_SPRITE, '🧙‍♂️')}</div>`;
        const bpHealingIntroHtml = isBpHealing ? `
          <div style="padding:11px 14px;border-radius:14px;background:#EEF2FF;border:2.5px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;display:flex;align-items:center;gap:12px">
            ${bpElderBadgeImgHtml}
            <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                <b style="font-size:14px;color:#1E1B4B">${esc(tUi.bpIntroTitle)}</b>
                <span style="padding:2px 10px;border-radius:999px;background:#FFFFFF;border:2px solid #1E1B18;font-size:11.5px;font-weight:900;color:#3730A3">${esc(tUi.bpIntroPill)}</span>
              </div>
              <div style="font-size:12.5px;color:#312E81;line-height:1.58;font-weight:700">
                ${esc(tUi.bpIntroBody)}
              </div>
            </div>
          </div>
        ` : `
            <div class="tw-vis-switch" role="radiogroup" aria-label="Visibility">
              <button type="button" class="tw-vis-pill public ${!isPrivate ? 'active' : ''}" data-tw-vis="public" aria-pressed="${!isPrivate}">
                <b style="font-size:14.5px">${esc(tUi.visPubTitle)}</b>
                <span class="tw-vis-sub">${esc(tUi.visPubSub)}</span>
              </button>
              <button type="button" class="tw-vis-pill private ${isPrivate ? 'active' : ''}" data-tw-vis="private_bp" aria-pressed="${isPrivate}">
                <div style="display:flex;align-items:center;gap:8px">
                  <div style="width:32px;height:32px;border-radius:9px;border:1.8px solid #1E1B18;background:#FEF3C7;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden">${resolvePortraitHtml(BP_HOODED_ELDER_SPRITE, '🧙‍♂️')}</div>
                  <div style="display:flex;flex-direction:column;text-align:left">
                    <b style="font-size:14px">${esc(tUi.visPrivTitle)}</b>
                    <span class="tw-vis-sub">${esc(tUi.visPrivSub)}</span>
                  </div>
                </div>
              </button>
            </div>
        `;

        const bpInlineHistoryHtml = isBpHealing ? `
          <div style="margin-top:6px;padding:10px 12px;border-radius:14px;background:#FAF1DE;border:2px solid #1E1B18;display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
              <b style="font-size:13px;color:#1E1B18">${esc(tUi.bpTabHistory(myPrivateNotes.length))}</b>
              <span style="font-size:11.5px;color:#4338CA;font-weight:800">${esc(tUi.bpIntroPill)}</span>
            </div>
            ${myPrivateNotes.length > 0
              ? `<div style="display:flex;flex-direction:column;gap:8px;max-height:190px;overflow-y:auto;padding-right:2px">${buildPrivatePinCardsHtml()}</div>`
              : `<div style="font-size:12px;color:#574B3F;font-weight:700;padding:4px 2px">🌙 还没有匿名倾诉记录～放心写下你此刻的想法，BP 完全不知道你是谁。</div>`}
          </div>
        ` : '';

        tabBodyHtml = `
          <div class="tw-compose-card ${isPrivate ? 'is-private' : ''}">
            ${bpHealingIntroHtml}

            <div class="tw-reassure-bar ${isPrivate ? 'is-private' : ''}">
              <span>${esc(tUi.reassureLeft)}</span>
              <span style="font-size:11.5px;font-weight:800;color:${isPrivate ? '#4338CA' : '#166534'}">
                ${esc(isBpHealing ? tUi.reassureBp : (isPrivate ? tUi.reassurePriv : tUi.reassurePub))}
              </span>
            </div>

            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:12px;font-weight:900;color:#1E1B18">${esc(tUi.topicLabel)}</span>
              ${TREE_CATEGORY_PILLS.filter(c => c.id !== 'all').map(c => `
                <button type="button" class="tw-pill ${treeWallRuntime.composeCategory === c.postVal ? 'active' : ''}" data-tw-compose-cat="${esc(c.postVal)}" style="padding:4px 11px;font-size:12px">
                  ${esc(trRpgRuntime(c.short))}
                </button>
              `).join('')}
            </div>

            <textarea class="tw-compose-textarea" id="tw-compose-inp" rows="${isBpHealing ? '3' : '4'}"
              placeholder="${esc(isBpHealing ? tUi.phBp : (isPrivate ? tUi.phPriv : tUi.phPub))}">${esc(treeWallRuntime.composeText)}</textarea>

            ${treeWallRuntime.guardrailAlert ? `<div class="tw-guardrail-alert">${esc(treeWallRuntime.guardrailAlert)}</div>` : ''}
            ${!treeWallRuntime.guardrailAlert && (treeWallRuntime.conversionBanner || treeWallRuntime.polishNote)
              ? `<div class="tw-conversion-banner" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <span>${esc(treeWallRuntime.conversionBanner || treeWallRuntime.polishNote)}</span>
                  ${!isBpHealing && treeWallRuntime.conversionBanner ? `<button type="button" class="btn xs emerald" data-tw-main-tab="wall">💬 →</button>` : ''}
                </div>`
              : ''}

            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:4px">
              <div style="display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap">
                <button type="button" class="btn sm blue" id="tw-btn-polish" ${treeWallRuntime.polishing ? 'disabled' : ''} title="${esc(tUi.polishTitle)}">
                  ${esc(treeWallRuntime.polishing ? tUi.polishing : tUi.polishBtn)}
                </button>
                ${treeWallRuntime.originalBeforePolish ? `
                  <button type="button" class="btn sm" id="tw-btn-restore-orig">${esc(tUi.restoreOrig)}</button>
                ` : ''}
              </div>
              <button type="button" class="tw-submit-big ${isPrivate ? 'is-private' : ''}" id="tw-btn-submit-post" ${treeWallRuntime.submitting ? 'disabled' : ''}>
                ${esc(treeWallRuntime.submitting ? tUi.submitting : (isBpHealing ? tUi.submitBp : (isPrivate ? tUi.submitPriv : tUi.submitPub)))}
              </button>
            </div>
            ${bpInlineHistoryHtml}
          </div>
        `;
      } else if (activeTab === 'wall' && isBpHealing) {
        tabBodyHtml = `
          <div style="padding:10px 14px;border-radius:14px;background:#EEF2FF;border:2px solid #1E1B18;font-size:12.5px;color:#312E81;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <span>💌 这里是你和 BP 的一对一私密倾诉记录（共 ${myPrivateNotes.length} 条 · 全员不可见，仅你与 BP 可见）</span>
            <button type="button" class="btn xs violet" data-tw-main-tab="compose">✍️ 继续倾诉</button>
          </div>
          <div class="tw-feed" id="tw-feed-scroll">
            ${myPrivateNotes.length > 0
              ? buildPrivatePinCardsHtml()
              : `<div style="padding:18px;border-radius:14px;background:#FFFFFF;border:2px solid #1E1B18;text-align:center;color:#574B3F;font-weight:700">🌙 还没有私密倾诉记录。点上方「✍️ 继续倾诉」，把心事悄悄告诉我吧～</div>`}
          </div>
        `;
      } else if (activeTab === 'wall') {
        tabBodyHtml = `
          <div class="tw-toolbar">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap" role="tablist" aria-label="留言分类筛选">
              <span class="tw-scope-btn active" style="cursor:default;pointer-events:none;border-radius:999px;padding:4px 10px;">🌍 全体人员共享</span>
              ${TREE_CATEGORY_PILLS.map(c => `
                <button type="button" class="tw-pill ${treeWallRuntime.categoryFilter === c.id ? 'active' : ''}" data-tw-cat="${esc(c.id)}">
                  ${esc(c.label)}
                </button>
              `).join('')}
              <span id="tw-feed-count-lbl" style="font-size:12px;color:#574B3F;font-weight:700;margin-left:2px">共 ${totalCount} 条心声</span>
            </div>
            <div style="display:inline-flex;align-items:center;gap:5px">
              <button type="button" class="tw-pill sort ${treeWallRuntime.sortMode === 'resonance' ? 'active' : ''}" data-tw-sort="resonance">🔥 共鸣优先</button>
              <button type="button" class="tw-pill sort ${treeWallRuntime.sortMode === 'latest' ? 'active' : ''}" data-tw-sort="latest">🕒 最新</button>
            </div>
          </div>

          <div class="tw-feed" id="tw-feed-scroll">
            ${buildPrivatePinCardsHtml()}
            ${buildFeedCardsHtml(filteredPosts)}
          </div>
        `;
      } else {
        const myVotes = readLeaderReplyVotes();
        tabBodyHtml = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 14px;border-radius:12px;background:#FEF3C7;border:2px solid #1E1B18;font-size:12.5px;color:#1E1B18;font-weight:800">
            <span>📢 这里汇总展示全体官方回应与落地进展，欢迎点一下「👍 答到了 / 😐 一般 / 👎 没答到」给出真实反馈！</span>
            <a href="admin.html" target="_blank" rel="noopener" class="btn xs amber" style="text-decoration:none">📊 管理后台 →</a>
          </div>
          ${treeWallRuntime.announceFlash ? `<div class="tw-conversion-banner">${esc(treeWallRuntime.announceFlash)}</div>` : ''}
          <div class="tw-sunlight-feed">
            ${mgrReplies.map(r => {
              const myPick = myVotes[r.id] || (r.myVote === 'helpful' ? 'hit' : (r.myVote === 'neutral' ? 'mid' : (r.myVote === 'unhelpful' ? 'miss' : '')));
              const hit = Number(r.votes?.hit || 18) + (myVotes[r.id] === 'hit' ? 1 : 0);
              const mid = Number(r.votes?.mid || 2) + (myVotes[r.id] === 'mid' ? 1 : 0);
              const miss = Number(r.votes?.miss || 0) + (myVotes[r.id] === 'miss' ? 1 : 0);
              const sum = Math.max(1, hit + mid + miss);
              const hitPct = Math.round((hit / sum) * 100);
              const replyTime = formatFriendlyTreeTime(r.createdAt || r.timeAgo, r.createdAtTs);
              return `
                <div class="tw-sunlight-card">
                  <div class="tw-post-head">
                    <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">
                      <span class="tw-cat-tag">${esc(r.category)}</span>
                      <b style="font-size:15px;color:#1E1B18">${esc(r.replyTitle)}</b>
                    </div>
                    <span style="font-size:12.5px;font-weight:900;color:#166534">🎯 答到了 ${hitPct}%</span>
                  </div>
                  <div style="font-size:14px;color:#1E1B18;line-height:1.65">${esc(r.replyText)}</div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:9px;border-top:2px dashed rgba(42,35,29,0.20)">
                    <div style="display:inline-flex;gap:8px;flex-wrap:wrap">
                      <button type="button" class="tw-vote-btn hit ${myPick === 'hit' ? 'active' : ''}" data-tw-ann-vote="${esc(r.id)}" data-tw-ann-val="hit">👍 答到了 (${hit})</button>
                      <button type="button" class="tw-vote-btn mid ${myPick === 'mid' ? 'active' : ''}" data-tw-ann-vote="${esc(r.id)}" data-tw-ann-val="mid">😐 一般 (${mid})</button>
                      <button type="button" class="tw-vote-btn miss ${myPick === 'miss' ? 'active' : ''}" data-tw-ann-vote="${esc(r.id)}" data-tw-ann-val="miss">👎 没答到 (${miss})</button>
                    </div>
                    <span style="font-size:12px;color:#574B3F;font-weight:700">${esc(r.managerRole)} · ${esc(replyTime)}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      slotEl.innerHTML = `
        <div class="tw-shell" data-tree-wall-v26="1">
          ${topTabBarHtml}
          ${tabBodyHtml}
        </div>
      `;

      // Main 3-Tab Switching (`compose` | `wall` | `announce`)
      slotEl.querySelectorAll('[data-tw-main-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          const nextTab = btn.getAttribute('data-tw-main-tab') || 'compose';
          treeWallRuntime.activeTab = (nextTab === 'wall' || nextTab === 'announce') ? nextTab : 'compose';
          treeWallRuntime.announceFlash = '';
          playSfx('choice');
          renderWall(0);
        });
      });

      // Switch back from Moonlit BP Healing Temple -> World Tree mode
      const switchTreeBtn = slotEl.querySelector('#tw-btn-switch-tree-mode');
      if (switchTreeBtn) {
        switchTreeBtn.addEventListener('click', () => {
          playSfx('choice');
          try { global.setOasisSanctuaryMode?.('tree'); } catch (_) {}
          openWorldTreeDialogue({
            initialTab: 'compose',
            privateMode: false,
            bpHealingMode: false,
            entity: { id: 'world_tree', kind: 'world_tree' },
          });
        });
      }

      // Visibility Switch (`public` vs `private_bp`) -> triggers World Tree dusk privacy ambiance + Wise Hooded Elder portrait!
      slotEl.querySelectorAll('[data-tw-vis]').forEach(btn => {
        btn.addEventListener('click', () => {
          const nextPriv = btn.getAttribute('data-tw-vis') === 'private_bp';
          treeWallRuntime.privateMode = nextPriv;
          syncSanctuaryPrivacyVisual(nextPriv);
          setDialoguePortraitHtml(nextPriv ? BP_HOODED_ELDER_SPRITE : 'svg:tree', nextPriv ? '🧙‍♂️' : '🌳');
          const spEl = typeof document !== 'undefined' ? document.getElementById('oasis-rpg-speaker') : null;
          if (spEl) spEl.textContent = nextPriv ? tUi.speakerPriv : tUi.speakerTree;
          playSfx('choice');
          renderWall(0);
        });
      });

      const feedEl = slotEl.querySelector('#tw-feed-scroll');
      if (feedEl) {
        if (preserveScrollTop !== null) feedEl.scrollTop = preserveScrollTop;
        bindFeedCardEvents(feedEl);
      }

      // Scope Switch (`[🏡 本部门 | 🌍 全绿洲]`)
      slotEl.querySelectorAll('[data-tw-scope]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const nextScope = btn.getAttribute('data-tw-scope') === 'all' ? 'all' : 'dept';
          if (treeWallRuntime.wallScope === nextScope) return;
          treeWallRuntime.wallScope = nextScope;
          renderWall(0);
          await refreshTreeWallData(() => renderWall(0));
        });
      });

      // Category & Sort
      slotEl.querySelectorAll('[data-tw-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-tw-cat') || 'all';
          treeWallRuntime.categoryFilter = cid;
          const matchedPill = TREE_CATEGORY_PILLS.find(c => c.id === cid && c.id !== 'all');
          if (matchedPill) treeWallRuntime.composeCategory = matchedPill.postVal;
          renderWall(0);
        });
      });

      slotEl.querySelectorAll('[data-tw-sort]').forEach(btn => {
        btn.addEventListener('click', async () => {
          const nextSort = btn.getAttribute('data-tw-sort') || 'resonance';
          if (treeWallRuntime.sortMode === nextSort) return;
          treeWallRuntime.sortMode = nextSort;
          renderWall(0);
          await refreshTreeWallData(() => renderWall(0));
        });
      });

      // Department Announcement Feedback (`👍 答到了 / 😐 一般 / 👎 没答到`)
      slotEl.querySelectorAll('[data-tw-ann-vote]').forEach(b => {
        b.addEventListener('click', () => {
          const rid = b.getAttribute('data-tw-ann-vote');
          const val = b.getAttribute('data-tw-ann-val');
          const votes = readLeaderReplyVotes();
          const firstTime = !votes[rid];
          votes[rid] = val;
          writeLeaderReplyVotes(votes);
          apiTreeRequest('/api/oasis/tree_rate_reply', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              replyId: rid,
              peerId: resolveMyLivePeerId(),
              vote: val === 'hit' ? 'helpful' : (val === 'mid' ? 'neutral' : 'unhelpful'),
            }),
          });
          if (firstTime) {
            ds?.addPoints?.(5, 'leader_reply_vote');
            emitVfxBurst(0.68, 0.52, '🗳️ 反馈已记录 +5✨!', '#fde047');
          }
          playSfx('water');
          treeWallRuntime.announceFlash = `✅ 已记录你对该条部门公告的反馈（${val === 'hit' ? '👍 答到了' : (val === 'mid' ? '😐 一般' : '👎 没答到')}）${firstTime ? '，奖励 +5✨ 星光' : ''}！`;
          renderWall(0);
        });
      });

      // Compose Controls
      slotEl.querySelectorAll('[data-tw-compose-cat]').forEach(btn => {
        btn.addEventListener('click', () => {
          treeWallRuntime.composeCategory = btn.getAttribute('data-tw-compose-cat') || 'AI First 实践';
          renderWall(0);
        });
      });

      const compInp = slotEl.querySelector('#tw-compose-inp');
      if (compInp) {
        compInp.addEventListener('input', () => {
          treeWallRuntime.composeText = compInp.value;
          if (treeWallRuntime.guardrailAlert) {
            treeWallRuntime.guardrailAlert = '';
          }
        });
        compInp.addEventListener('keydown', ev => {
          ev.stopPropagation();
          if (ev.key === 'Escape' && !ev.isComposing && ev.keyCode !== 229) {
            compInp.blur();
          }
        });
        compInp.addEventListener('keyup', ev => ev.stopPropagation());
        compInp.addEventListener('keypress', ev => ev.stopPropagation());
      }

      const polishBtn = slotEl.querySelector('#tw-btn-polish');
      if (polishBtn) {
        polishBtn.addEventListener('click', async () => {
          const curTxt = String(treeWallRuntime.composeText || '').trim();
          if (!curTxt) {
            notifyWhisper('💡 先在输入框写一句你的真实想法，再点「✨ 帮我润色」哟～');
            return;
          }
          treeWallRuntime.guardrailAlert = '';
          treeWallRuntime.conversionBanner = '';
          if (!treeWallRuntime.originalBeforePolish) {
            treeWallRuntime.originalBeforePolish = curTxt;
          }
          treeWallRuntime.polishing = true;
          renderWall(0);

          const preGuard = detectLocalInappropriateSpeech(curTxt);
          if (preGuard.triggered && preGuard.tier === 'block') {
            treeWallRuntime.polishing = false;
            treeWallRuntime.originalBeforePolish = '';
            treeWallRuntime.guardrailAlert = '🛡️ 小绿护栏提示：当前输入暂无具体工作场景内容。请补充想分享的感受、观察或协作建议，AI 即可帮你润色！';
            notifyWhisper(treeWallRuntime.guardrailAlert);
            renderWall(0);
            return;
          }

          let res = null;
          // 1. Prefer real LLM polish (`window.DioramaAI.polishWorldTreeVoice`) so Cloud & AI Gateway use live AI!
          if (global.DioramaAI && typeof global.DioramaAI.polishWorldTreeVoice === 'function') {
            try {
              const aiRes = await global.DioramaAI.polishWorldTreeVoice(curTxt, { lang: getLang() });
              if (aiRes && aiRes.ok && aiRes.polishedText) {
                const origSent = detectLocalVoiceSentiment(curTxt);
                // Guardrail: never allow positive praise to be mis-rewritten into a blocker ("小卡点")!
                if (!(origSent === 'positive' && /小卡点|存在卡点|改进建议|梳理优化/.test(aiRes.polishedText))) {
                  res = aiRes;
                }
              }
            } catch (_) {}
          }
          // 2. Fallback to backend `/api/oasis/tree_polish` when running with local/enterprise BFF
          if (!res || !res.ok || !res.polishedText) {
            const apiRes = await apiTreeRequest('/api/oasis/tree_polish', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: curTxt }),
            });
            if (apiRes && (apiRes.blocked || (apiRes.ok && apiRes.polishedText))) {
              res = apiRes;
            }
          }
          treeWallRuntime.polishing = false;
          if (res && res.blocked) {
            treeWallRuntime.originalBeforePolish = '';
            treeWallRuntime.guardrailAlert = String(res.guardrailMessage || '🛡️ 小绿护栏提示：请补充具体的工作感受或协作建议后再润色。');
            notifyWhisper(treeWallRuntime.guardrailAlert);
            renderWall(0);
            return;
          }
          if (res && res.ok && res.polishedText) {
            treeWallRuntime.composeText = String(res.polishedText);
            treeWallRuntime.polishNote = String(res.improvedNote || '✨ 已润色为更自然温暖的表达（可随时一键还原）');
          } else {
            const fb = localPolishConstructiveText(curTxt);
            if (fb.blocked) {
              treeWallRuntime.originalBeforePolish = '';
              treeWallRuntime.guardrailAlert = fb.improvedNote;
              notifyWhisper(fb.improvedNote);
              renderWall(0);
              return;
            }
            treeWallRuntime.composeText = fb.polishedText;
            treeWallRuntime.polishNote = fb.improvedNote;
          }
          treeWallRuntime.polishedUsed = true;
          playSfx('astral');
          renderWall(0);
        });
      }

      const restoreBtn = slotEl.querySelector('#tw-btn-restore-orig');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          if (treeWallRuntime.originalBeforePolish) {
            treeWallRuntime.composeText = treeWallRuntime.originalBeforePolish;
          }
          treeWallRuntime.originalBeforePolish = '';
          treeWallRuntime.polishedUsed = false;
          treeWallRuntime.polishNote = '';
          treeWallRuntime.guardrailAlert = '';
          treeWallRuntime.conversionBanner = '';
          renderWall(0);
        });
      }

      const subBtn = slotEl.querySelector('#tw-btn-submit-post');
      if (subBtn) {
        subBtn.addEventListener('click', async () => {
          const rawTxt = String(treeWallRuntime.composeText || '').trim();
          if (!rawTxt) {
            notifyWhisper('🪙 先写一句你的想法或心里话，再投币提交吧～');
            return;
          }
          const cleanTxt = (global.DioramaHRBP && typeof global.DioramaHRBP.scrubPiiPlainText === 'function')
            ? (global.DioramaHRBP.scrubPiiPlainText(rawTxt) || rawTxt)
            : rawTxt;
          const myPeer = resolveMyLivePeerId();
          const myDeptId = resolveMyTreeDeptId();
          const cat = treeWallRuntime.composeCategory || 'AI First 实践';
          const isPriv = Boolean(treeWallRuntime.privateMode);
          const polishedUsed = Boolean(treeWallRuntime.polishedUsed);

          treeWallRuntime.guardrailAlert = '';
          treeWallRuntime.conversionBanner = '';
          treeWallRuntime.submitting = true;
          renderWall(0);

          try {
            if (global.DioramaScene && typeof global.DioramaScene.triggerWorldTreeCoinToss === 'function') {
              global.DioramaScene.triggerWorldTreeCoinToss({
                nickname: st?.anonId || '绿洲伙伴',
                wishText: cleanTxt.slice(0, 36),
              });
            }
          } catch (_) {}

          if (isPriv) {
            // Private-to-BP flow: POST /api/oasis/tree_post { visibility: 'private_bp' } with clean fallback to /api/oasis/bp_whisper
            let privRes = await apiTreeRequest('/api/oasis/tree_post', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                peerId: myPeer,
                deptId: myDeptId,
                category: cat,
                text: cleanTxt,
                visibility: 'private_bp',
                mentionTarget: '@组织HRBP',
                polishedUsed,
              }),
            });

            if (!privRes || !privRes.ok || (privRes.post && privRes.post.visibility && privRes.post.visibility !== 'private_bp')) {
              const whisperRes = await apiTreeRequest('/api/oasis/bp_whisper', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  peerId: myPeer,
                  deptId: myDeptId,
                  category: cat,
                  text: cleanTxt,
                  content: cleanTxt,
                  visibility: 'private_bp',
                }),
              });
              if (whisperRes && whisperRes.ok) {
                privRes = whisperRes;
              }
            }

            treeWallRuntime.submitting = false;

            const savedPrivateNote = {
              id: String(privRes?.post?.postId || privRes?.whisper?.ticketCode || privRes?.ticketCode || ('priv_' + Date.now().toString(36))),
              category: cat,
              text: cleanTxt,
              bpReply: '',
              visibility: 'private_bp',
              createdAt: '刚刚',
              createdAtTs: Math.floor(Date.now() / 1000),
            };
            const store = readLocalTreeStore();
            if (!Array.isArray(store.userPrivateNotes)) store.userPrivateNotes = [];
            store.userPrivateNotes.unshift(savedPrivateNote);
            writeLocalTreeStore(store);
            treeWallRuntime.privateNotes = [
              savedPrivateNote,
              ...treeWallRuntime.privateNotes.filter(x => String(x.id || x.postId) !== savedPrivateNote.id),
            ];

            treeWallRuntime.composeText = '';
            treeWallRuntime.originalBeforePolish = '';
            treeWallRuntime.polishedUsed = false;
            treeWallRuntime.polishNote = '';
            const ptsBeforePriv = Number(getState()?.points || 0);
            getDS()?.addPoints?.(10, 'bp_whisper');
            const awardedPriv = (Number(getState()?.points ?? ptsBeforePriv) - ptsBeforePriv) > 0;
            try { global.DioramaUI?.syncHud?.(); } catch (_) {}
            ds?.updateMats?.({ wood: 2, leaf: 2 });
            markDailyStep('tree');
            playSfx('coin');
            emitVfxBurst(0.5, 0.46, awardedPriv ? '🔒 匿名直达 BP +10✨!' : '🔒 匿名直达 BP!', '#818cf8', 'celebrate');
            treeWallRuntime.conversionBanner = awardedPriv
              ? '🔒 已匿名送达真人 BP（BP 完全不知道你是谁，不上公开墙），获得今日星光 +10✨（每日限领 1 次）！'
              : '🔒 已匿名送达真人 BP（BP 完全不知道你是谁，不上公开墙）！（今日 +10✨ 已领过）';
            notifyWhisper(treeWallRuntime.conversionBanner);
            renderWall(0);
            return;
          }

          // Dual-layer UGC moderation before public World Tree post!
          if (global.DioramaAI && typeof global.DioramaAI.moderateUgcText === 'function') {
            try {
              const modRes = await global.DioramaAI.moderateUgcText(cleanTxt, '世界树公开心声');
              if (modRes && (modRes.allowed === false || modRes.blocked === true)) {
                treeWallRuntime.submitting = false;
                const modMsg = String(modRes.reason || modRes.message || '🛡️ 社区清朗提示：请使用友善、建设性的语言交流，避免不当词汇或敏感内容哦。');
                treeWallRuntime.guardrailAlert = modMsg;
                playSfx('choice');
                notifyWhisper(modMsg);
                renderWall(0);
                return;
              }
            } catch (_) {}
          }

          // Public flow: POST /api/oasis/tree_post { visibility: 'public' }
          const res = await apiTreeRequest('/api/oasis/tree_post', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              peerId: myPeer,
              deptId: myDeptId,
              category: cat,
              text: cleanTxt,
              visibility: 'public',
              mentionTarget: '',
              polishedUsed,
            }),
          });

          treeWallRuntime.submitting = false;

          if (res && res.blocked) {
            const blockMsg = String(
              res.guardrailMessage ||
              '🛡️ 小绿护栏拦截：检测到不当用语或纯情绪宣泄，未挂上世界树。请描述具体问题，AI 会自动帮你转化为温和建设性表达！'
            );
            treeWallRuntime.guardrailAlert = blockMsg;
            playSfx('choice');
            notifyWhisper(blockMsg);
            renderWall(0);
            return;
          }

          let conversionNotice = '';
          if (res && res.ok && res.post) {
            const newId = String(res.post.postId || res.post.id || '');
            if (newId) {
              const ownStore = readLocalTreeStore();
              ownStore.myPostIds[newId] = true;
              writeLocalTreeStore(ownStore);
            }
            treeWallRuntime.posts = [
              res.post,
              ...treeWallRuntime.posts.filter(p => String(p.postId || p.id || '') !== newId),
            ];
            if (res.autoConverted || res.convertedFromHarsh) {
              conversionNotice = String(
                res.conversionNotice ||
                '✨ 检测到激烈措辞，小绿护栏已自动为你温和化转换后挂上世界树！'
              );
            }
            if (res.treeState) {
              treeWallRuntime.treeState = String(res.treeState);
              ds?.setTreeMode?.(treeWallRuntime.treeState);
            } else if (st?.treeMode === 'petrified') {
              ds?.setTreeMode?.('thriving');
            }
          } else {
            const localGuard = evaluateLocalSpeechGuardrail(cleanTxt, false);
            if (localGuard.blocked) {
              treeWallRuntime.guardrailAlert = localGuard.guardrailMessage;
              playSfx('choice');
              notifyWhisper(localGuard.guardrailMessage);
              renderWall(0);
              return;
            }
            const finalBody = localGuard.autoConverted ? localGuard.convertedText : cleanTxt;
            if (localGuard.autoConverted) {
              conversionNotice = localGuard.conversionNotice;
            }
            const fallbackPost = {
              postId: 'tp_local_' + Date.now().toString(36),
              deptId: myDeptId,
              authorPeerId: myPeer,
              authorAlias: '绿洲树友',
              isMine: true,
              category: cat,
              text: finalBody,
              content: finalBody,
              resonance: 1,
              likedByMe: true,
              visibility: 'public',
              mentionTarget: '',
              polishedUsed: Boolean(polishedUsed || localGuard.autoConverted),
              autoConverted: Boolean(localGuard.autoConverted),
              convertedFromHarsh: Boolean(localGuard.autoConverted),
              isJustPosted: true,
              createdAt: '刚刚',
              createdAtTs: Math.floor(Date.now() / 1000),
              comments: [],
            };
            const store = readLocalTreeStore();
            if (!Array.isArray(store.userPosts)) store.userPosts = [];
            store.userPosts.unshift(fallbackPost);
            store.myPostIds[fallbackPost.postId] = true;
            writeLocalTreeStore(store);
            treeWallRuntime.posts.unshift(fallbackPost);
            if (st?.treeMode === 'petrified') {
              ds?.setTreeMode?.('thriving');
            }
          }

          treeWallRuntime.composeText = '';
          treeWallRuntime.customMention = '';
          treeWallRuntime.originalBeforePolish = '';
          treeWallRuntime.polishedUsed = false;
          treeWallRuntime.polishNote = '';

          if (st) st.treeMatClaimable = true;
          const ptsBeforeTree = Number(getState()?.points || 0);
          getDS()?.addPoints?.(10, 'tree_post');
          const awardedTreePost = (Number(getState()?.points ?? ptsBeforeTree) - ptsBeforeTree) > 0;
          try { global.DioramaUI?.syncHud?.(); } catch (_) {}
          ds?.updateMats?.({ wood: 2, leaf: 2 });
          markDailyStep('tree');
          playSfx('coin');
          emitVfxBurst(0.5, 0.46, awardedTreePost ? '🪙 投币上树 +10✨!' : '🪙 已投币挂上世界树!', '#34d399', 'celebrate');
          treeWallRuntime.conversionBanner = conversionNotice || (awardedTreePost
            ? '🪙 投币成功！你的心声已挂上世界树，奖励 +10✨ 星光（每日限领 1 次）！'
            : '🪙 投币成功！你的心声已挂上世界树！（今日 +10✨ 已领过）');
          notifyWhisper(treeWallRuntime.conversionBanner);

          const bEl = typeof document !== 'undefined' ? document.getElementById('oasis-rpg-badge') : null;
          if (bEl) bEl.textContent = resolveTree3StateMeta(st?.treeMode || treeWallRuntime.treeState).badge;
          renderWall(0);
        });
      }
    };

    // Initialize tab & privacy mode cleanly from opts
    const reqTab = String(opts.initialTab || opts.tab || opts.focus || 'compose').trim().toLowerCase();
    if (reqTab === 'announce' || reqTab === 'sunlight' || reqTab === 'replies' || reqTab === 'leaderboard') {
      treeWallRuntime.activeTab = 'announce';
    } else if (reqTab === 'wall' || reqTab === 'feed') {
      treeWallRuntime.activeTab = 'wall';
    } else {
      treeWallRuntime.activeTab = 'compose';
    }
    treeWallRuntime.bpHealingMode = Boolean(opts.bpHealingMode);
    treeWallRuntime.privateMode = treeWallRuntime.bpHealingMode ? true : Boolean(opts.privateMode);
    treeWallRuntime.guardrailAlert = '';
    treeWallRuntime.conversionBanner = '';
    treeWallRuntime.announceFlash = '';
    syncSanctuaryPrivacyVisual(treeWallRuntime.privateMode);

    renderWall();
    refreshTreeWallData(() => {
      const ae = typeof document !== 'undefined' ? document.activeElement : null;
      const compEl = slotEl.querySelector('#tw-compose-inp');
      const isTypingInCompose = Boolean(
        treeWallRuntime.activeTab === 'compose'
        || (ae && slotEl.contains(ae) && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT'))
        || (compEl && compEl.value && compEl.value !== treeWallRuntime.composeText)
      );
      if (isTypingInCompose) {
        if (treeWallRuntime.activeTab === 'wall') renderFeedOnly(null, false);
        else {
          // Quietly update tab counts without touching composer focus
          const wallTab = slotEl.querySelector('[data-tw-main-tab="wall"]');
          if (wallTab) {
            wallTab.textContent = treeWallRuntime.bpHealingMode
              ? `💌 我的私密倾诉记录 (${getMergedMyPrivateNotes().length})`
              : `💬 大家的心声 (${getFilteredSortedPosts().length + getMergedMyPrivateNotes().length})`;
          }
          const annTab = slotEl.querySelector('[data-tw-main-tab="announce"]');
          if (annTab) annTab.textContent = `📢 部门公告 (${getMergedManagerReplies().length})`;
        }
      } else {
        renderWall();
      }
    });

    // Live SSE push subscription (<50ms propagation) preserving compose input focus
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      treeWallRuntime.sseListener = () => {
        if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') {
          stopTreeWallPolling();
          return;
        }
        refreshTreeWallData(() => renderFeedOnly(null, false), { silentPoll: true });
      };
      window.addEventListener('oasis:tree-updated', treeWallRuntime.sseListener);
    }

    // Fallback safety poll when SSE is unavailable or static mode
    treeWallRuntime.pollTimer = setInterval(() => {
      if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') {
        stopTreeWallPolling();
        return;
      }
      refreshTreeWallData(() => renderFeedOnly(null, false), { silentPoll: true });
    }, 10000);
  }

  function openWorldTreeDialogue(entityOrOpts, initialFocusOrOpts = 'compose') {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    // Support BOTH openWorldTreeDialogue({ initialTab, privateMode, bpHealingMode }) AND legacy openWorldTreeDialogue(entity, initialFocus)
    let entity = null;
    let opts = {};
    if (entityOrOpts && typeof entityOrOpts === 'object' && ('initialTab' in entityOrOpts || 'privateMode' in entityOrOpts || 'bpHealingMode' in entityOrOpts)) {
      opts = Object.assign({}, entityOrOpts);
      entity = entityOrOpts.entity || { id: opts.bpHealingMode ? 'bp_healing_temple' : 'world_tree', kind: 'world_tree' };
    } else {
      entity = entityOrOpts || { id: 'world_tree', kind: 'world_tree' };
      if (initialFocusOrOpts && typeof initialFocusOrOpts === 'object') {
        opts = Object.assign({}, initialFocusOrOpts);
      } else {
        const focusStr = String(initialFocusOrOpts || 'compose').trim().toLowerCase();
        opts = {
          initialTab: (focusStr === 'sunlight' || focusStr === 'announce' || focusStr === 'replies')
            ? 'announce'
            : (focusStr === 'wall' ? 'wall' : 'compose'),
          privateMode: Boolean(entity?.privateMode || focusStr === 'private' || focusStr === 'private_bp'),
          bpHealingMode: Boolean(entity?.bpHealingMode),
        };
      }
    }

    const isBpHealing = Boolean(opts.bpHealingMode || entity?.bpHealingMode);
    if (isBpHealing) {
      opts.bpHealingMode = true;
      opts.privateMode = true;
    }

    if (!st.sanctuaryRevealed) {
      st.sanctuaryRevealed = true;
      ds.emit('sanctuary:revealed', ds.getVisibleTreeSummary());
    }
    try { global.OasisHudUnlock?.unlock?.('worldtree', '🌳 世界树'); } catch (_) {}
    markDailyStep('tree');

    const stateUi = resolveTree3StateMeta(st.treeMode);
    const moodByKey = { thriving: 'emerald', withered: 'amber', petrified: 'cyan' };

    const tHeaderUi = RPG_TREE_I18N[getRpgLang()] || RPG_TREE_I18N.zh;
    open({
      id: entity?.id || (isBpHealing ? 'bp_healing_temple' : 'world_tree'),
      wideBoard: true,
      entity,
      mood: opts.privateMode ? 'violet' : (moodByKey[stateUi.key] || 'emerald'),
      speaker: isBpHealing
        ? tHeaderUi.speakerBp
        : (opts.privateMode ? tHeaderUi.speakerPriv : tHeaderUi.speakerTree),
      titleBadge: isBpHealing ? tHeaderUi.bpIntroPill : stateUi.badge,
      portrait: (isBpHealing || opts.privateMode) ? BP_HOODED_ELDER_SPRITE : 'svg:tree',
      lines: [
        isBpHealing
          ? tHeaderUi.lineBp
          : (opts.privateMode
            ? tHeaderUi.linePriv
            : tHeaderUi.lineTree),
      ],
      mountCallback: (el) => {
        applyWorldTreeBoardRimFx(isBpHealing ? '' : stateUi.key);
        mountWorldTreeWall(el, opts);
      },
      onClose: () => {
        applyWorldTreeBoardRimFx('');
        stopTreeWallPolling();
        if (!isBpHealing) syncSanctuaryPrivacyVisual(false);
      },
      choices: [],
    });
  }

  // === 📢 部门公告 (`openSanctuaryLeaderBoard` — Routes cleanly to World Tree Tab 3 in MVP mode) ===
  function openSanctuaryLeaderBoard(entity = {}, initialTab = 'replies') {
    if (global.OASIS_MVP_MODE && initialTab !== 'quick_reply') {
      return openWorldTreeDialogue({ initialTab: 'announce', privateMode: false, entity });
    }
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    ensureTreeWallStyles();

    let activeTab = initialTab === 'quick_reply' ? 'quick_reply' : 'replies';
    let replyCat = 'AI工具与配额';
    let replyTitleDraft = '';
    let replyBodyDraft = '';
    let replyRoleDraft = '组织HRBP';
    let flashNotice = '';

    const AI_REPLY_TEMPLATES = {
      'AI工具与配额': {
        title: '扩容部门共享多模型网关配额 + 5分钟自助测试白名单',
        body: '已联合基建与效能团队将本部门推理并发额度提升 3 倍，并上线测试商户号自助领用白名单；后续每周五自动巡检水位，彻底告别排队干等。',
      },
      '跨部门协作': {
        title: '设立双周排期冻结窗口 + 推行跨时区三行异步拍板卡',
        body: '已与上下游兄弟部门达成双周排期冻结共识：冲刺中途紧急插单须同步明确顺延置换项；跨时区对齐统一使用三行异步拍板卡次日晨间锁结论。',
      },
      '工程效能': {
        title: '沉淀 iAgent 异常重试公共 Skill 包 + 配置自动 Diff 校验',
        body: '已组织架构师将高频超时兜底护栏与 YAML 环境比对封装为标准 Skill 上架部门作品铺，新服务一键复用即可接入，减少重复造轮子。',
      },
      '团队成长': {
        title: '双周 AI First 实战快闪分享 + 阶段小胜仗即时庆功礼遇',
        body: '每双周设立 30 分钟无负担实战拆解与全局产品方向同步，并在重点版本收官当周发放全组下午茶星光礼遇，让每一份踏实贡献都被及时看见。',
      },
    };

    let activeLbSlot = null;
    let activeRenderLb = null;
    const mountLeaderBoard = (slotEl) => {
      activeLbSlot = slotEl;
      const renderLb = (renderOpts = {}) => {
        if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') return;
        const ae = typeof document !== 'undefined' ? document.activeElement : null;
        const isEditingQuickReply = Boolean(
          renderOpts.preserveFocusedInput
          && activeTab === 'quick_reply'
          && ae
          && slotEl.contains(ae)
          && (ae.id === 'lb-reply-title' || ae.id === 'lb-reply-body' || ae.id === 'lb-role-sel' || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')
        );
        if (isEditingQuickReply) {
          const repliesBtn = slotEl.querySelector('[data-lb-tab="replies"]');
          if (repliesBtn) {
            repliesBtn.textContent = `☀️ 阳光木牌回应墙（全员可见 · ${getMergedManagerReplies().length}）`;
          }
          return;
        }
        const replies = getMergedManagerReplies();
        const myVotes = readLeaderReplyVotes();
        const stateUi = resolveTree3StateMeta(st.treeMode || treeWallRuntime.treeState);
        const posts = treeWallRuntime.posts.length > 0 ? treeWallRuntime.posts : buildFallbackTreePosts();
        const totalResonance = posts.reduce((acc, p) => acc + Number(p.resonance || 0), 0);

        const tabBar = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px">
            <div style="display:inline-flex;gap:6px;flex-wrap:wrap" role="tablist">
              <button type="button" class="tw-pill ${activeTab === 'replies' ? 'active' : ''}" data-lb-tab="replies">
                ☀️ 官方回应墙（${replies.length} 条）
              </button>
              <button type="button" class="tw-pill sort ${activeTab === 'quick_reply' ? 'active' : ''}" data-lb-tab="quick_reply">
                ⚡ 负责人快捷回应
              </button>
            </div>
            <div style="display:inline-flex;gap:8px;align-items:center">
              <button type="button" class="btn xs emerald" id="lb-back-tree">← 返回世界树</button>
              <a href="admin.html" target="_blank" rel="noopener" class="btn xs amber" style="text-decoration:none">📊 管理后台 →</a>
            </div>
          </div>
        `;

        if (activeTab === 'replies') {
          slotEl.innerHTML = `
            <div class="tw-shell">
              ${tabBar}
              <div style="padding:9px 14px;border-radius:12px;background:#FEF3C7;border:2px solid #2A231D;font-size:12.5px;color:#1E1B18;font-weight:700">
                ☀️ 这里集中展示大家关心问题的官方整体回应，匿名点一下「👍 答到了 / 😐 一般 / 👎 没答到」就能给出真实反馈。
              </div>
              ${flashNotice ? `<div style="padding:8px 12px;border-radius:10px;background:#DCFCE7;border:2px solid #166534;color:#14532D;font-size:12.5px;font-weight:800">${esc(flashNotice)}</div>` : ''}
              <div class="tw-sunlight-feed">
                ${replies.map(r => {
                  const myPick = myVotes[r.id] || (r.myVote === 'helpful' ? 'hit' : (r.myVote === 'neutral' ? 'mid' : (r.myVote === 'unhelpful' ? 'miss' : '')));
                  const hit = Number(r.votes?.hit || 18) + (myVotes[r.id] === 'hit' ? 1 : 0);
                  const mid = Number(r.votes?.mid || 2) + (myVotes[r.id] === 'mid' ? 1 : 0);
                  const miss = Number(r.votes?.miss || 0) + (myVotes[r.id] === 'miss' ? 1 : 0);
                  const sum = Math.max(1, hit + mid + miss);
                  const hitPct = Math.round((hit / sum) * 100);
                  const replyTime = formatFriendlyTreeTime(r.createdAt || r.timeAgo, r.createdAtTs);
                  return `
                    <div class="tw-sunlight-card">
                      <div class="tw-post-head">
                        <div style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap">
                          <span class="tw-cat-tag">${esc(r.category)}</span>
                          <b style="font-size:15px;color:#1E1B18">${esc(r.replyTitle)}</b>
                        </div>
                        <span style="font-size:12.5px;font-weight:900;color:#166534">🎯 答到了 ${hitPct}%</span>
                      </div>
                      <div style="font-size:14px;color:#1E1B18;line-height:1.65">${esc(r.replyText)}</div>
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-top:9px;border-top:2px dashed rgba(42,35,29,0.20)">
                        <div style="display:inline-flex;gap:8px;flex-wrap:wrap">
                          <button type="button" class="tw-vote-btn hit ${myPick === 'hit' ? 'active' : ''}" data-lb-vote="${esc(r.id)}" data-lb-val="hit">👍 答到了 (${hit})</button>
                          <button type="button" class="tw-vote-btn mid ${myPick === 'mid' ? 'active' : ''}" data-lb-vote="${esc(r.id)}" data-lb-val="mid">😐 一般 (${mid})</button>
                          <button type="button" class="tw-vote-btn miss ${myPick === 'miss' ? 'active' : ''}" data-lb-vote="${esc(r.id)}" data-lb-val="miss">👎 没答到 (${miss})</button>
                        </div>
                        <span style="font-size:12px;color:#574B3F;font-weight:700">${esc(r.managerRole)} · ${esc(replyTime)}</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        } else {
          const clusterSummary = [
            { cat: 'AI工具与配额', count: posts.filter(p => matchPostCategoryFilter(p.category, 'ai_first')).length + 4, topIssue: '高并发推理 Token 配额排队 & 实战 Skill 模板沉淀共享' },
            { cat: '跨部门协作', count: posts.filter(p => matchPostCategoryFilter(p.category, 'cross_dept')).length + 3, topIssue: '双周排期冻结机制、接口变更自动通知与跨时区异步拍板卡' },
            { cat: '工程效能', count: posts.filter(p => matchPostCategoryFilter(p.category, 'tools')).length + 3, topIssue: '预发测试商户号自助白名单、减少多处重复手工填表' },
            { cat: '团队成长', count: posts.filter(p => matchPostCategoryFilter(p.category, 'morale')).length + 2, topIssue: '同步海外产品半年方向取舍、阶段攻关小胜仗即时认可激励' },
          ];
          slotEl.innerHTML = `
            <div class="tw-shell">
              ${tabBar}
              <!-- Atmosphere Summary Strip -->
              <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
                <div style="padding:10px 12px;border-radius:12px;background:#FFFFFF;border:2px solid #2A231D">
                  <div style="font-size:11.5px;color:#574B3F;font-weight:700">本部门世界树状态</div>
                  <div style="font-size:14px;font-weight:900;color:#1E1B18;margin-top:3px">${esc(stateUi.badge)}</div>
                </div>
                <div style="padding:10px 12px;border-radius:12px;background:#FFFFFF;border:2px solid #2A231D">
                  <div style="font-size:11.5px;color:#574B3F;font-weight:700">近 60 天聚合建言与共鸣</div>
                  <div style="font-size:14px;font-weight:900;color:#0369A1;margin-top:3px">${posts.length} 条建言 · ${totalResonance} 次共鸣</div>
                </div>
                <div style="padding:10px 12px;border-radius:12px;background:#FEF3C7;border:2px solid #1E1B18;display:flex;align-items:center;justify-content:space-between;gap:6px">
                  <div>
                    <div style="font-size:11.5px;color:#574B3F;font-weight:700">全屏多维数据与 BP 驾驶舱</div>
                    <div style="font-size:12.5px;font-weight:900;color:#92400E;margin-top:2px">查看完整趋势与回音台</div>
                  </div>
                  <a href="admin.html" target="_blank" rel="noopener" class="btn xs amber" style="text-decoration:none">📊 进入驾驶舱 →</a>
                </div>
              </div>

              <!-- Top Clustered Issues -->
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
                ${clusterSummary.map(cs => `
                  <div style="padding:10px 12px;border-radius:12px;background:${replyCat === cs.cat ? '#FEF3C7' : '#FFFFFF'};border:2px solid ${replyCat === cs.cat ? '#1E1B18' : '#2A231D'};cursor:pointer;box-shadow:${replyCat === cs.cat ? '0 3px 0 #1E1B18' : 'none'}" data-lb-pick-cat="${esc(cs.cat)}">
                    <div style="display:flex;justify-content:space-between;font-size:12px">
                      <b style="color:#92400E">📌 ${esc(cs.cat)}</b>
                      <span style="color:#166534;font-weight:800">聚合 ${cs.count} 条同感</span>
                    </div>
                    <div style="font-size:12px;color:#1E1B18;margin-top:4px;line-height:1.48">${esc(cs.topIssue)}</div>
                  </div>
                `).join('')}
              </div>

              <!-- Quick Aggregate Reply Composer -->
              <div class="tw-compose-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
                  <div style="display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <b style="color:#1E1B18;font-size:13px">⚡ 针对【${esc(replyCat)}】发布阳光木牌整体回应</b>
                    <select id="lb-role-sel" class="inp" style="height:30px;padding:0 9px;font-size:12px;width:auto">
                      ${['组织HRBP', '部门统筹团队', '绿洲共建组'].map(rk => `
                        <option value="${esc(rk)}" ${replyRoleDraft === rk ? 'selected' : ''}>${esc(rk)}</option>
                      `).join('')}
                    </select>
                  </div>
                  <button type="button" class="btn xs blue" id="lb-ai-gen-tpl">✨ AI 一键生成回复模板</button>
                </div>
                <input type="text" class="inp" id="lb-reply-title" value="${esc(replyTitleDraft)}"
                  placeholder="整体回应标题（如：开通部门共享 AI 网关配额池与自助测试白名单）…"
                  style="height:34px;padding:0 12px;font-size:13px;border-radius:10px" />
                <div style="display:flex;gap:6px;align-items:center">
                  <input type="text" class="inp" id="lb-reply-body" value="${esc(replyBodyDraft)}"
                    placeholder="具体落地方案与预计完成时间节点（发布后同步展示在阳光木牌与世界树顶部）…"
                    style="flex:1;height:36px;padding:0 12px;font-size:13px;border-radius:10px" />
                  <button type="button" class="btn sm amber" id="lb-publish-reply">☀️ 贴上阳光木牌</button>
                </div>
              </div>
            </div>
          `;
        }

        slotEl.querySelectorAll('[data-lb-tab]').forEach(b => {
          b.addEventListener('click', () => {
            activeTab = b.getAttribute('data-lb-tab') || 'replies';
            flashNotice = '';
            renderLb();
          });
        });

        const backTreeBtn = slotEl.querySelector('#lb-back-tree');
        if (backTreeBtn) {
          backTreeBtn.addEventListener('click', () => openWorldTreeDialogue({ id: 'world_tree', kind: 'world_tree' }));
        }

        slotEl.querySelectorAll('[data-lb-vote]').forEach(b => {
          b.addEventListener('click', () => {
            const rid = b.getAttribute('data-lb-vote');
            const val = b.getAttribute('data-lb-val');
            const votes = readLeaderReplyVotes();
            const firstTime = !votes[rid];
            votes[rid] = val;
            writeLeaderReplyVotes(votes);
            apiTreeRequest('/api/oasis/tree_rate_reply', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                replyId: rid,
                peerId: resolveMyLivePeerId(),
                vote: val === 'hit' ? 'helpful' : (val === 'mid' ? 'neutral' : 'unhelpful'),
              }),
            });
            if (firstTime) {
              ds?.addPoints?.(5, 'leader_reply_vote');
              emitVfxBurst(0.68, 0.52, '🗳️ 匿名评价已记录 +5✨!', '#fde047');
            }
            playSfx('water');
            flashNotice = `✅ 已匿名记录你对该项阳光回应的评价（${val === 'hit' ? '👍 答到了' : (val === 'mid' ? '😐 一般' : '👎 没答到')}）${firstTime ? '，奖励 +5✨ 星光' : ''}！`;
            renderLb();
          });
        });

        slotEl.querySelectorAll('[data-lb-pick-cat]').forEach(card => {
          card.addEventListener('click', () => {
            replyCat = card.getAttribute('data-lb-pick-cat') || 'AI工具与配额';
            renderLb();
          });
        });

        const roleSel = slotEl.querySelector('#lb-role-sel');
        if (roleSel) roleSel.addEventListener('change', () => { replyRoleDraft = roleSel.value; });

        const titleInp = slotEl.querySelector('#lb-reply-title');
        if (titleInp) {
          titleInp.addEventListener('input', () => { replyTitleDraft = titleInp.value; });
          titleInp.addEventListener('keydown', ev => { if (ev.key !== 'Escape') ev.stopPropagation(); });
        }
        const bodyInp = slotEl.querySelector('#lb-reply-body');
        if (bodyInp) {
          bodyInp.addEventListener('input', () => { replyBodyDraft = bodyInp.value; });
          bodyInp.addEventListener('keydown', ev => { if (ev.key !== 'Escape') ev.stopPropagation(); });
        }

        const aiGenBtn = slotEl.querySelector('#lb-ai-gen-tpl');
        if (aiGenBtn) {
          aiGenBtn.addEventListener('click', () => {
            const tpl = AI_REPLY_TEMPLATES[replyCat] || AI_REPLY_TEMPLATES['AI工具与配额'];
            replyTitleDraft = tpl.title;
            replyBodyDraft = tpl.body;
            playSfx('astral');
            renderLb();
          });
        }

        const pubBtn = slotEl.querySelector('#lb-publish-reply');
        if (pubBtn) {
          pubBtn.addEventListener('click', async () => {
            const cleanT = String(replyTitleDraft || '').trim();
            const cleanB = String(replyBodyDraft || '').trim();
            if (!cleanT || !cleanB) {
              notifyWhisper('💡 请先点击「✨ AI 一键生成回复模板」或填写回应标题与落地方案～');
              return;
            }
            const newReply = {
              id: 'mr_' + Date.now().toString(36),
              category: replyCat,
              replyTitle: cleanT,
              replyText: cleanB,
              managerRole: replyRoleDraft,
              createdAt: '刚刚',
              votes: { hit: 1, mid: 0, miss: 0 },
            };
            const store = readLocalTreeStore();
            if (!Array.isArray(store.userReplies)) store.userReplies = [];
            store.userReplies.unshift(newReply);
            writeLocalTreeStore(store);

            await apiTreeRequest('/api/oasis/admin/publish_reply', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                targetType: 'cluster',
                deptId: resolveMyTreeDeptId(),
                category: replyCat,
                replyTitle: cleanT,
                replyText: cleanB,
                managerRole: replyRoleDraft,
              }),
            });

            ds?.setTreeMode?.('thriving');
            replyTitleDraft = '';
            replyBodyDraft = '';
            activeTab = 'replies';
            flashNotice = `🎉 已将【${replyCat}】整体回应贴上阳光木牌！世界树与全员看板已同步更新！`;
            playSfx('coin');
            emitVfxBurst(0.68, 0.50, '☀️ 阳光木牌回应已更新 · 绿意盎然!', '#34d399', 'celebrate');
            refreshTreeWallData(() => renderLb());
          });
        }
      };
      activeRenderLb = renderLb;
      renderLb();
      refreshTreeWallData(() => renderLb({ preserveFocusedInput: true }));
    };

    let lbSseListener = null;
    const stopLbListener = () => {
      treeWallRuntime.pendingSseRefresh = false;
      treeWallRuntime.pendingSseOnDone = null;
      if (lbSseListener && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        try { window.removeEventListener('oasis:tree-updated', lbSseListener); } catch (_) {}
        lbSseListener = null;
      }
    };

    const mountLeaderBoardWithLive = (slotEl) => {
      mountLeaderBoard(slotEl);
      stopLbListener();
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        lbSseListener = () => {
          if (!slotEl.isConnected || slotEl.dataset?.rpgDetached === '1') {
            stopLbListener();
            return;
          }
          refreshTreeWallData(() => {
            if (activeLbSlot === slotEl && typeof activeRenderLb === 'function') {
              activeRenderLb({ preserveFocusedInput: true });
            }
          }, { silentPoll: true });
        };
        window.addEventListener('oasis:tree-updated', lbSseListener);
      }
    };

    open({
      id: 'sunlight_board',
      wideBoard: true,
      entity,
      mood: 'gold',
      speaker: '☀️ 阳光木牌 · 领导回应与快捷回复看板',
      titleBadge: '有问必有回 · 答到了投票',
      portrait: 'svg:tree',
      lines: [
        '「☀️ 管理者公开回应与匿名『👍 答到了』评价墙（实时同步）。」',
      ],
      mountCallback: mountLeaderBoardWithLive,
      onClose: stopLbListener,
      choices: [],
    });
    return true;
  }

  // === 🌟 等阶晋升与星光指南小卡 (`openTierProgressionGuide` — Clicked from `#hud-tier-badge`) ===
  function openTierProgressionGuide() {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    const mountTierGuide = (slotEl) => {
      const tp = ds.getOasisTierProgress ? ds.getOasisTierProgress() : getOasisTierSafe();
      const curStar = Math.max(Number(st.points || 0), Number(tp.totalStarlight ?? tp.exp ?? 240));
      const worksCnt = Math.max(0, Number(tp.uploadedWorks ?? 0));
      const starPct2 = Math.min(100, Math.round((curStar / 400) * 100));
      const starPct3 = Math.min(100, Math.round((curStar / 900) * 100));

      slotEl.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:10px;color:#1E1B18;font-size:12.5px">
          <!-- Live Current Progress Banner -->
          <div style="padding:11px 14px;border-radius:14px;background:#FEF3C7;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <div>
              <div style="font-size:14px;font-weight:900;color:#1E1B18">当前等阶：${esc(tp.tierBadge)} <span style="font-size:12px;color:#0369A1;margin-left:6px">（累计星光 <b>${curStar}✨</b> · 已上传作品 <b>${worksCnt} 件</b>）</span></div>
              <div style="font-size:12px;color:#166534;font-weight:700;margin-top:3px">${esc(tp.nextHint)}</div>
            </div>
            <button type="button" class="btn sm amber" id="tg-go-workshop-btn">🚀 传送去作品铺上传升阶</button>
          </div>

          <!-- 3-Tier Clear Ladder -->
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
            <div style="padding:11px 12px;border-radius:14px;background:${tp.tierNum === 1 ? '#ECFDF5' : '#FFFFFF'};border:2px solid ${tp.tierNum === 1 ? '#16A34A' : '#2A231D'}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b style="color:#166534;font-size:13px">🌱 1阶·新芽</b>
                <span class="tag ${tp.tierNum >= 1 ? 'emerald' : ''}">${tp.tierNum === 1 ? '当前所在' : '✓ 已达成'}</span>
              </div>
              <div style="font-size:11.5px;color:#1E1B18;margin-top:5px"><b>晋升条件：</b>入局即享，零门槛起步</div>
              <div style="font-size:11.5px;color:#574B3F;margin-top:3px">解锁权益：68 套免费潮服随心穿 + 礼遇店日常现磨咖啡/鲜奶茶匿名核销码秒兑</div>
            </div>

            <div style="padding:11px 12px;border-radius:14px;background:${tp.tierNum === 2 ? '#E0F2FE' : '#FFFFFF'};border:2px solid ${tp.tierNum === 2 ? '#0284C7' : '#2A231D'}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b style="color:#0369A1;font-size:13px">🌟 2阶·巧匠</b>
                <span class="tag ${tp.tierNum >= 2 ? 'blue' : ''}">${tp.tierNum === 2 ? '当前所在' : (tp.tierNum > 2 ? '✓ 已达成' : `${starPct2}%`)}</span>
              </div>
              <div style="font-size:11.5px;color:#1E1B18;margin-top:5px"><b>晋升条件：</b>累计 <b>400✨</b> <u>或</u> 上传 <b>1 件作品</b></div>
              <div style="height:6px;border-radius:999px;background:#F5EBD6;border:1px solid #2A231D;overflow:hidden;margin:6px 0">
                <div style="height:100%;width:${tp.tierNum >= 2 ? 100 : Math.max(starPct2, worksCnt >= 1 ? 100 : 0)}%;background:linear-gradient(90deg,#16A34A,#0284C7)"></div>
              </div>
              <div style="font-size:11px;color:#574B3F">解锁权益：月度绿洲萌熊限定手办、联名双肩包与客制化静音键盘礼遇</div>
            </div>

            <div style="padding:11px 12px;border-radius:14px;background:${tp.tierNum === 3 ? '#FEF3C7' : '#FFFFFF'};border:2px solid ${tp.tierNum === 3 ? '#D97706' : '#2A231D'}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <b style="color:#92400E;font-size:13px">👑 3阶·宗师</b>
                <span class="tag ${tp.tierNum >= 3 ? 'amber' : ''}">${tp.tierNum >= 3 ? '👑 已满阶' : `${curStar}/900✨ · ${worksCnt}/2件`}</span>
              </div>
              <div style="font-size:11.5px;color:#1E1B18;margin-top:5px"><b>晋升条件：</b>累计 <b>900✨</b> <u>且</u> 上传 <b>≥2 件作品</b></div>
              <div style="height:6px;border-radius:999px;background:#F5EBD6;border:1px solid #2A231D;overflow:hidden;margin:6px 0">
                <div style="height:100%;width:${tp.tierNum >= 3 ? 100 : Math.round(starPct3 * 0.6 + Math.min(100, (worksCnt / 2) * 100) * 0.4)}%;background:linear-gradient(90deg,#0284C7,#D97706)"></div>
              </div>
              <div style="font-size:11px;color:#574B3F">解锁权益：季度旗舰降噪耳机、人体工学椅与年度共创大奖礼遇</div>
            </div>
          </div>

          <!-- 3 Major Ways to Earn Starlight -->
          <div style="padding:10px 13px;border-radius:14px;background:#F5EBD6;border:2px solid #2A231D">
            <div style="font-weight:900;color:#92400E;margin-bottom:6px">✨ 星光值三大快速获取途径（纯趣味共创成长，零考核压力）：</div>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:12px">
              <div style="padding:8px 10px;border-radius:10px;background:#FFFFFF;border:1.5px solid #2A231D">
                <b style="color:#166534">① 去作品铺上传贡献 Skill (+50✨)</b>
                <div style="font-size:11px;color:#574B3F;margin-top:2px">传 1 件作品直接秒升「🌟 2阶·巧匠」，种进田地还持续产星光！</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#FFFFFF;border:1.5px solid #2A231D">
                <b style="color:#0369A1">② 世界树/树洞互动留言 (+15~35✨)</b>
                <div style="font-size:11px;color:#574B3F;margin-top:2px">世界树公开心声或匿名与 BP 对话（每日首次 +10✨）。</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#FFFFFF;border:1.5px solid #2A231D">
                <b style="color:#9D174D">③ 每日主题穿搭 (+35✨) 与采风 (+15✨)</b>
                <div style="font-size:11px;color:#574B3F;margin-top:2px">按 [C] 穿今日主题款立领 +35✨，逛邻部展台/画廊复用作品 +15✨。</div>
              </div>
            </div>
          </div>
        </div>
      `;

      const goBtn = slotEl.querySelector('#tg-go-workshop-btn');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          close('tier_guide_to_workshop');
          teleportToMapSafe('workshop', { silent: true });
          notifyWhisper('🚀 已传送至【🏪 部门作品铺】！点击空展台地基或找游走商人老墨上传 1 件 Skill 立领 +50✨ 并直接升阶！');
        });
      }
    };

    open({
      id: 'tier_progression_guide',
      mood: 'gold',
      speaker: '🌟 等阶晋升与星光指南',
      titleBadge: '1阶·新芽 → 2阶·巧匠 → 3阶·宗师',
      portrait: 'svg:pet',
      lines: [
        '「汪！想知道怎么从 🌱1阶·新芽 升到 🌟2阶·巧匠 和 👑3阶·宗师 吗？上传 1 件实用 Skill 作品或攒够星光就能秒升阶，一看就懂～」',
      ],
      mountCallback: mountTierGuide,
      choices: [],
    });
    return true;
  }

  // === MAP 3: `workshop` (8 Cozy Courtyard Pads + Forge + Lazy Work Helpers) ===
  function openWorkshopPadDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    markDailyStep('work');

    const padIdx = Number.isFinite(Number(entity?.padIdx)) ? Number(entity.padIdx) : (st.selectedPad || 0);
    st.selectedPad = padIdx;
    const padMeta = ds.WORKSHOP_PADS[padIdx] || { code: `P-0${padIdx + 1}`, label: `${padIdx + 1}号小院地基` };
    const slot = st.pads[padIdx];
    const building = slot ? ds.BUILDINGS[slot.buildingId] : null;
    const { bonusByPad } = ds.getActiveSynergyLinks();
    const synPct = Math.round((bonusByPad[padIdx] || 0) * 100);

    const mountPadManage = (slotEl) => {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderPadPanel === 'function') {
        global.DioramaEconomy.renderPadPanel(slotEl, padIdx);
        return;
      }
      const renderFallbackPad = () => {
        const curSlot = st.pads[padIdx];
        const curB = curSlot ? ds.BUILDINGS[curSlot.buildingId] : null;
        if (!curB) {
          const bList = Object.values(ds.BUILDINGS).filter(b => b && b.id !== 'skill_plot');
          slotEl.innerHTML = `
            <div class="rule-banner">
              🏡 <b>${esc(padMeta.label)}（空着呢）</b> · 用大树掉的木头叶子盖座小工坊，它就会日夜不停给你攒 <b>✨积分</b>；把搭档工坊挨着盖还能擦出闪电多赚 <b>20%</b>！
            </div>
            <div class="rpg-mini-grid">
              ${bList.map(b => {
                const c = b.cost || {};
                const canAfford = (st.mats.wood >= (c.wood || 0)) && (st.mats.leaf >= (c.leaf || 0)) && (st.mats.dew >= (c.dew || 0)) && (st.mats.amber >= (c.amber || 0));
                const costTxt = [
                  c.wood ? `🪵${c.wood}` : '',
                  c.leaf ? `🍃${c.leaf}` : '',
                  c.dew ? `💧${c.dew}` : '',
                  c.amber ? `💎${c.amber}` : '',
                ].filter(Boolean).join(' ');
                return `
                  <div class="rpg-slot-card">
                    <div class="rpg-slot-row">
                      <b>${esc(b.icon)} ${esc(b.name)}</b>
                      <span class="tag amber">每小时 +${b.baseRate}✨</span>
                    </div>
                    <div class="sec-sub" style="margin:3px 0 6px">${esc(b.desc)}</div>
                    <div class="rpg-slot-row">
                      <span class="tag">${costTxt}</span>
                      <button type="button" class="btn xs primary" data-build-id="${esc(b.id)}" ${canAfford ? '' : 'disabled'}>🔨 在这儿盖一座</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `;
          slotEl.querySelectorAll('[data-build-id]').forEach(btn => {
            btn.addEventListener('click', () => {
              const bid = btn.getAttribute('data-build-id');
              const b = ds.BUILDINGS[bid];
              if (!b) return;
              if (!ds.updateMats({
                wood: -(b.cost.wood || 0),
                leaf: -(b.cost.leaf || 0),
                dew: -(b.cost.dew || 0),
                amber: -(b.cost.amber || 0),
              })) return;
              st.pads[padIdx] = { buildingId: bid, level: 1 };
              playSfx('build');
              emitVfxBurst(entity?.x, entity?.y, `🏡 ${b.name} 盖好啦!`, '#fbbf24');
              ds.setLiveLog(`🏡 【${padMeta.label}】盖好了 ${b.icon}${b.name}，开始源源不断给你攒 ✨积分啦！`);
              openWorkshopPadDialogue(entity);
            });
          });
        } else {
          const rate = ds.calcPadRate(padIdx);
          const nextLv = curSlot.level + 1;
          const needBp = nextLv === 3 ? 1 : 0;
          const needWood = nextLv === 2 ? 2 : 3;
          const needAmber = nextLv === 2 ? 1 : 2;
          const canUp = curSlot.level < 3 && st.mats.wood >= needWood && st.mats.amber >= needAmber && st.mats.blueprint >= needBp;

          slotEl.innerHTML = `
            <div class="rpg-slot-card">
              <div class="rpg-slot-row">
                <b>${esc(curB.icon)} ${esc(curB.name)} · ${curSlot.level} 级小楼</b>
                <div>
                  <span class="tag amber">每小时 +${rate}✨</span>
                  ${synPct > 0 ? `<span class="tag emerald">⚡ 邻居搭档加成 +${synPct}%</span>` : ''}
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
                ${curSlot.level < 3 ? `
                  <button type="button" class="btn sm amber" id="rpg-pad-up" ${canUp ? '' : 'disabled'}>
                    ⬆️ 升到 ${nextLv} 级（要 🪵${needWood} 💎${needAmber}${needBp ? ' 📜升级图纸×1' : ''}）
                  </button>
                ` : `<span class="tag emerald">🌟 已升到满级 3 级豪华工坊！</span>`}
                <button type="button" class="btn sm blue" id="rpg-pad-open-biz">⚡ 用这栋楼的早下班偷懒神器</button>
                <button type="button" class="btn sm rose" id="rpg-pad-demolish">♻️ 拆掉重盖</button>
              </div>
            </div>
          `;
          const upBtn = slotEl.querySelector('#rpg-pad-up');
          if (upBtn) {
            upBtn.addEventListener('click', () => {
              if (!ds.updateMats({ wood: -needWood, amber: -needAmber, blueprint: -needBp })) return;
              st.pads[padIdx].level = nextLv;
              playSfx('build');
              emitVfxBurst(entity?.x, entity?.y, `⬆️ 升到 ${nextLv} 级啦!`, '#fde68a');
              openWorkshopPadDialogue(entity);
            });
          }
          const bizBtn = slotEl.querySelector('#rpg-pad-open-biz');
          if (bizBtn) {
            bizBtn.addEventListener('click', () => {
              if (global.DioramaBiz && typeof global.DioramaBiz.renderBuildingToolPanel === 'function') {
                updatePanel(null, el => global.DioramaBiz.renderBuildingToolPanel(el, curB.linkedTool, { buildingId: curB.id, padIdx }));
                say(`⚡ 已经打开【${curB.name}】里的办公偷懒小工具啦，填句话就能生成直接复制进团队IM或邮件！`);
              }
            });
          }
          const demBtn = slotEl.querySelector('#rpg-pad-demolish');
          if (demBtn) {
            demBtn.addEventListener('click', () => {
              st.pads[padIdx] = null;
              ds.updateMats({ wood: 1, leaf: 1 });
              openWorkshopPadDialogue(entity);
            });
          }
        }
      };
      renderFallbackPad();
    };

    if (!building) {
      open({
        id: `pad_${padIdx}`,
        entity,
        mood: 'amber',
        speaker: `🛠️ 小熊猫工匠 · ${padIdx + 1}号空地基`,
        titleBadge: `空地基 · 盖房自动产 ✨积分`,
        portrait: 'svg:artisan',
        lines: [
          `「嘿咻！这块 ${padIdx + 1} 号石板地基向阳又平整！拿大树掉的木头叶子盖座小工坊就会日夜攒 ✨积分，搭档工坊挨着盖还能多赚 20%！」`,
        ],
        mountCallback: mountPadManage,
        choices: [
          {
            key: '1',
            label: '📐 鲁班建房推荐',
            variant: 'emerald',
            action: () => openWorkshopCarpenterDialogue(entity),
          },
          {
            key: '2',
            label: '🔥 去打铁炉',
            variant: 'magic',
            action: () => openForgeDialogue(entity),
          },
        ],
      });
    } else if (building.id === 'friend_kiosk') {
      const rate = ds.calcPadRate(padIdx);
      const tokens = getFriendTokensCount();

      const mountKioskTokenPanel = (slotEl) => {
        if (global.DioramaEconomy && typeof global.DioramaEconomy.renderFriendKioskPanel === 'function') {
          global.DioramaEconomy.renderFriendKioskPanel(slotEl, padIdx);
          return;
        }
        if (global.DioramaEconomy && typeof global.DioramaEconomy.renderPadPanel === 'function') {
          global.DioramaEconomy.renderPadPanel(slotEl, padIdx);
          return;
        }
        const renderFallbackKiosk = () => {
          const curTok = getFriendTokensCount();
          const canCraft = (st.mats.wood >= 1) && (st.mats.leaf >= 1) && (st.points >= 25);
          slotEl.innerHTML = `
            <div class="rpg-slot-card">
              <div class="rpg-slot-row">
                <b>💌 同心信物兑换台（你现在有 ${curTok} 枚 🤝同心信物）</b>
                <span class="tag amber">配方：1🪵木头 + 1🍃新鲜叶子 + 25✨积分</span>
              </div>
              <div class="sec-sub" style="margin:5px 0">亲手盖起小铺后才能在这儿兑换交友信物！揣着信物回大厅走近任何原员工按 [E]，就能结为仅你可见的专属好友、解锁所属部门并自由打字私聊！</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px">
                <button type="button" class="btn sm amber" id="rpg-craft-ftoken" ${canCraft ? '' : 'disabled'}>🤝 兑换【同心信物 ×1】（耗 1🪵 + 1🍃 + 25✨）</button>
                <button type="button" class="btn sm primary" id="rpg-back-hall-friend">🏃 回大厅找同事加好友</button>
              </div>
            </div>
          `;
          const cBtn = slotEl.querySelector('#rpg-craft-ftoken');
          if (cBtn) {
            cBtn.addEventListener('click', () => {
              const r = doCraftFriendToken(entity);
              if (r && r.ok) {
                say(`🤝 叮！刚出炉 1 枚热乎乎的【同心信物】（现在一共 ${getFriendTokensCount()} 枚）！快回西门外的大厅走近同事按 [E] 申请加好友吧！`);
                renderFallbackKiosk();
              } else if (r && r.message) {
                say(r.message);
              }
            });
          }
          const backBtn = slotEl.querySelector('#rpg-back-hall-friend');
          if (backBtn) {
            backBtn.addEventListener('click', () => {
              close('go_studio_for_friend');
              if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
                global.DioramaEngine.switchScene('studio');
              } else {
                ds.switchMap('studio');
              }
            });
          }
        };
        renderFallbackKiosk();
      };

      open({
        id: `pad_${padIdx}`,
        entity,
        mood: 'gold',
        speaker: `${building.icon || '💌'} ${building.name} (${slot.level}级)`,
        titleBadge: `+${rate}✨/h · 🤝信物×${tokens}`,
        portrait: 'svg:artisan',
        lines: [
          `「叮铃铃～欢迎光临【${building.name}】！花 1🪵木头 + 1🍃新鲜叶子 + 25✨积分 即可兑出 1 枚【🤝 同心信物】，回大厅送给同事就能加专属好友畅聊啦！」`,
        ],
        mountCallback: mountKioskTokenPanel,
        choices: [],
      });
    } else if (building.id === 'skill_plot' || slot?.plantedSkill) {
      const rate = ds.calcPadRate(padIdx);
      const planted = slot?.plantedSkill || {};
      const skillTitle = safeText(planted.title || planted.fileName, building.name || '实战作品苗圃');
      const skillIcon = safeText(planted.icon, building.icon || '🌱');
      open({
        id: `pad_${padIdx}`,
        entity,
        mood: 'emerald',
        speaker: `${skillIcon} 作品试验田 · ${skillTitle}`,
        titleBadge: `+${rate}✨/h · ${safeText(planted.yieldLabel, '持续结出丰收果实')}`,
        portrait: 'sprites/prop_teaplot.webp',
        lines: [
          `「🌱 你上传的作品《${skillTitle}》正在 ${padIdx + 1} 号木框田地里茁壮生长！随时来采收结出的材料果实，也能下载复刻～」`,
        ],
        mountCallback: mountPadManage,
        choices: [
          {
            key: '1',
            label: '🐪 找老墨再传新作品',
            variant: 'amber',
            action: () => openWanderingMerchantDialogue({ id: 'wandering_merchant', kind: 'wandering_merchant' }, { tab: 'ai_works' }),
          },
          {
            key: '2',
            label: '📐 鲁班建房推荐',
            variant: 'emerald',
            action: () => openWorkshopCarpenterDialogue(entity),
          },
        ],
      });
    } else {
      const rate = ds.calcPadRate(padIdx);
      open({
        id: `pad_${padIdx}`,
        entity,
        mood: 'gold',
        speaker: `${building.icon} ${building.name} (${slot.level}级)`,
        titleBadge: `+${rate}✨/h${synPct ? ` · 搭档+${synPct}%` : ''}`,
        portrait: `sprites/${building.sprite}.webp`,
        lines: [
          `「呼哧呼哧～【${building.name}】正卖力攒积分呢（小院待领：${Math.floor(st.pendingPoints)}✨）！直接用下方省时小工具，或给小楼升个级吧～」`,
        ],
        mountCallback: (el) => {
          if (building.linkedTool && global.DioramaBiz && typeof global.DioramaBiz.renderBuildingToolPanel === 'function') {
            global.DioramaBiz.renderBuildingToolPanel(el, building.linkedTool, { buildingId: building.id, padIdx });
          } else {
            mountPadManage(el);
          }
        },
        choices: [
          {
            key: '1',
            label: '⚡ 省时工具',
            variant: 'emerald',
            action: () => {
              if (global.DioramaBiz && typeof global.DioramaBiz.renderBuildingToolPanel === 'function') {
                updatePanel(null, el => global.DioramaBiz.renderBuildingToolPanel(el, building.linkedTool, { buildingId: building.id, padIdx }));
              }
            },
          },
          {
            key: '2',
            label: `⬆️ 升级/改建 (${slot.level}级)`,
            variant: 'amber',
            action: () => {
              updatePanel(null, mountPadManage);
              say('「2 级升 3 级豪华工坊需要 1 张【📜 升级图纸】——可在打铁炉合成，或找基地里的游走商人老墨跟跨组同事换！」');
            },
          },
          {
            key: '3',
            label: '🔥 去打铁炉',
            action: () => openForgeDialogue(entity),
          },
        ],
      });
    }
  }

  function getLubanRecommendationSafe() {
    const ds = getDS();
    const st = getState();
    if (global.DioramaEconomy && typeof global.DioramaEconomy.getBestWorkshopRecommendation === 'function') {
      try {
        const rec = global.DioramaEconomy.getBestWorkshopRecommendation();
        if (rec && typeof rec === 'object') {
          const padIdx = Number.isFinite(Number(rec.padIdx ?? rec.padIndex)) ? Number(rec.padIdx ?? rec.padIndex) : 0;
          const bName = safeText(rec.buildingName || rec.building?.name || rec.name || rec.title, '高产工坊');
          const actLabel = rec.action === 'upgrade' || rec.type === 'upgrade' ? '升级' : '建造';
          const gain = Number(rec.rateGain ?? rec.deltaRate ?? rec.hourlyGain ?? 0);
          const summary = safeText(
            rec.summary || rec.message || rec.reason || rec.desc,
            `推荐在第 ${padIdx + 1} 号地基${actLabel}【${bName}】${gain > 0 ? `（每小时多赚 +${gain}✨）` : ''}`
          );
          return {
            ok: Boolean(rec.ok !== false && (rec.canAfford !== false || rec.action || rec.type || rec.buildingId)),
            canAfford: Boolean(rec.canAfford !== false && rec.affordable !== false && rec.action !== 'none' && rec.type !== 'none'),
            raw: rec,
            padIdx,
            buildingId: rec.buildingId || rec.building?.id || null,
            actionType: rec.action || rec.type || 'build',
            summary,
          };
        }
      } catch (_) {}
    }
    if (!ds || !st) {
      return { ok: false, canAfford: false, padIdx: 0, summary: '先去北门大树摇一摇捡把木头和叶子再来盖房吧！' };
    }
    const emptyIdx = (st.pads || []).findIndex(p => !p);
    if (emptyIdx >= 0) {
      const bList = Object.values(ds.BUILDINGS || {});
      const affordable = bList
        .filter(b => {
          const c = b.cost || {};
          return (st.mats.wood >= (c.wood || 0)) && (st.mats.leaf >= (c.leaf || 0)) && (st.mats.dew >= (c.dew || 0)) && (st.mats.amber >= (c.amber || 0));
        })
        .sort((a, b) => (b.baseRate || 0) - (a.baseRate || 0));
      if (affordable.length > 0) {
        const best = affordable[0];
        return {
          ok: true,
          canAfford: true,
          padIdx: emptyIdx,
          buildingId: best.id,
          actionType: 'build',
          summary: `📐 鲁班掐指一算：用现成材料在第 ${emptyIdx + 1} 号空地基盖【${best.icon}${best.name}】最划算（立马每小时 +${best.baseRate}✨）！`,
        };
      }
    }
    for (let i = 0; i < (st.pads || []).length; i++) {
      const sl = st.pads[i];
      if (!sl || sl.level >= 3) continue;
      const nextLv = sl.level + 1;
      const needWood = nextLv === 2 ? 2 : 3;
      const needAmber = nextLv === 2 ? 1 : 2;
      const needBp = nextLv === 3 ? 1 : 0;
      if (st.mats.wood >= needWood && st.mats.amber >= needAmber && st.mats.blueprint >= needBp) {
        const b = ds.BUILDINGS[sl.buildingId] || { icon: '🏡', name: '小楼' };
        return {
          ok: true,
          canAfford: true,
          padIdx: i,
          buildingId: sl.buildingId,
          actionType: 'upgrade',
          summary: `📐 鲁班推荐：把第 ${i + 1} 号地基的【${b.icon}${b.name}】升到 ${nextLv} 级最划算，产能立马大涨！`,
        };
      }
    }
    return {
      ok: true,
      canAfford: false,
      padIdx: Math.max(0, emptyIdx),
      actionType: 'gather',
      summary: '📐 手头建材差一丢丢就能动工啦：先去北门摇树捡木叶，或在下方打铁炉合成紫水晶/图纸吧！',
    };
  }

  function triggerApplyLubanRecommendation(entity) {
    const ds = getDS();
    const econ = global.DioramaEconomy;
    const info = getLubanRecommendationSafe();
    if (econ && typeof econ.applyBestWorkshopRecommendation === 'function') {
      const r = econ.applyBestWorkshopRecommendation();
      if (r && r.ok) playSfx('build');
      return { ok: Boolean(r?.ok), message: safeText(r, info.summary), padIdx: r?.padIdx ?? info.padIdx };
    }
    if (!info.canAfford) {
      return { ok: false, message: info.summary, padIdx: info.padIdx };
    }
    if (info.actionType === 'build' && info.buildingId && econ && typeof econ.buildOnPad === 'function') {
      const r = econ.buildOnPad(info.padIdx, info.buildingId);
      if (r && r.ok) playSfx('build');
      return { ok: Boolean(r?.ok !== false), message: safeText(r, `⚡ 已采纳鲁班方案在第 ${info.padIdx + 1} 号地基施工完毕！`), padIdx: info.padIdx };
    }
    if (info.actionType === 'upgrade' && econ && typeof econ.upgradePad === 'function') {
      const r = econ.upgradePad(info.padIdx);
      if (r && r.ok) playSfx('build');
      return { ok: Boolean(r?.ok !== false), message: safeText(r, `⚡ 已采纳鲁班方案将第 ${info.padIdx + 1} 号工坊升级完毕！`), padIdx: info.padIdx };
    }
    if (info.actionType === 'build' && info.buildingId && ds && typeof ds.buildOnPad === 'function') {
      const r = ds.buildOnPad(info.padIdx, info.buildingId);
      if (r) playSfx('build');
      return { ok: Boolean(r), message: `⚡ 已按鲁班推荐盖好新工坊！`, padIdx: info.padIdx };
    }
    return { ok: true, message: info.summary, padIdx: info.padIdx };
  }

  function openWorkshopCarpenterDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    markDailyStep('work');
    const info = getLubanRecommendationSafe();
    const totalRate = typeof ds.calcHourlyRate === 'function' ? ds.calcHourlyRate() : 0;

    const mountCarpenter = (slotEl) => {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderPadPanel === 'function') {
        global.DioramaEconomy.renderPadPanel(slotEl, info.padIdx || 0);
        return;
      }
      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderForgePanel === 'function') {
        global.DioramaEconomy.renderForgePanel(slotEl);
        return;
      }
      slotEl.innerHTML = `<div class="rule-banner emerald">${esc(info.summary)}</div>`;
    };

    open({
      id: 'workshop_carpenter',
      entity,
      mood: 'amber',
      speaker: '📐 鲁班管家 · 水獭匠师',
      titleBadge: `总产 +${totalRate}✨/h · 🪵${st.mats.wood} 🍃${st.mats.leaf} 💧${st.mats.dew} 💎${st.mats.amber} 📜${st.mats.blueprint}`,
      portrait: 'svg:artisan',
      lines: [
        `「嘿咻！我把东门 8 座地基和你的材料袋全算过啦——${info.summary}」`,
      ],
      mountCallback: mountCarpenter,
      choices: [
        {
          key: '1',
          label: info.canAfford ? '⚡ 一键采纳施工' : '📐 重新核算方案',
          variant: 'amber',
          action: () => {
            const res = triggerApplyLubanRecommendation(entity);
            openWorkshopCarpenterDialogue(entity);
            say(res.message);
          },
        },
        {
          key: '2',
          label: '🔥 去打铁炉',
          variant: 'magic',
          action: () => openForgeDialogue(entity),
        },
      ],
    });
  }

  const CUSTOM_AI_PET_ARCHETYPES = [
    { id: 'cyber_puffer', icon: '🐡', name: '云泡大肥鱼 · 慢呼吸引导员', trait: '🫧 陪你稳住节奏 · 看守小院顺手帮收果露', color: '#38bdf8' },
    { id: 'flash_shiba',  icon: '🐕', name: '闪电小柴犬 · 兜底防错搭档', trait: '🚀 产品救场加成 · 网络一卡提醒切友好核价提示', color: '#fbbf24' },
    { id: 'star_capy',    icon: '🦫', name: '顶橘卡皮巴拉 · 情绪稳定王', trait: '🍊 佛系镇院萌宠 · 稳稳巡逻Skill 基地攒星光', color: '#fb923c' },
    { id: 'fox_guard',    icon: '🦊', name: '暖阳小灵狐 · 底价守门员',   trait: '🧭 商业规矩加成 · 帮团队盯紧最低折扣红线', color: '#f59e0b' },
    { id: 'owl_sentry',   icon: '🦉', name: '紫晶猫头鹰 · 格式安检员',   trait: '🏗️ 架构拦截加成 · 自动核对报价格式与隐私打码', color: '#c084fc' },
    { id: 'cloud_bunny',  icon: '🐰', name: '云朵糯米兔 · 串门小信使',   trait: '🌸 轻盈蹦跳跟宠 · 陪你走石桥逛遍六大兄弟花园', color: '#f472b6' },
  ];

  function openForgeDialogue(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    markDailyStep('work');

    const rawKind = String(entity?.kind || entity?.type || entity?.id || '').toLowerCase();
    const initTabRaw = String(extraOpts.tab || extraOpts.mode || entity?.tab || entity?.forgeTab || '').toLowerCase();
    const isPetDefault = (
      rawKind === 'custom_ai_pet' || rawKind === 'ai_pet' || rawKind === 'forged_pet' || rawKind.startsWith('custom_pet') ||
      initTabRaw === 'ai_pet' || initTabRaw === 'pet' || initTabRaw === 'pet_forge'
    );
    let activeForgeTab = isPetDefault ? 'ai_pet' : 'materials';

    const mountForge = (slotEl, tabOverride) => {
      if (tabOverride) activeForgeTab = tabOverride;

      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderForgePanel === 'function') {
        global.DioramaEconomy.renderForgePanel(slotEl, {
          tab: activeForgeTab,
          subTab: activeForgeTab,
          mode: activeForgeTab,
          focus: activeForgeTab === 'ai_pet' ? 'pet' : 'materials',
          entity,
        });
        if (activeForgeTab === 'ai_pet') {
          const petTabBtn = Array.from(slotEl.querySelectorAll('button')).find(b =>
            b.getAttribute('data-forge-tab') === 'ai_pet' ||
            b.getAttribute('data-tab') === 'ai_pet' ||
            b.getAttribute('data-subtab') === 'ai_pet' ||
            /AI\s*宠物|宠物造物|炼金炉|守护宠/i.test(b.textContent || '')
          );
          if (petTabBtn && !petTabBtn.classList.contains('active')) {
            try { petTabBtn.click(); } catch (_) {}
          }
        }
        return;
      }

      const renderFallbackForge = () => {
        const curPts = Math.max(0, Math.floor(st.points || 0));
        const topTabs = `
          <div class="rpg-dept-pill-bar">
            <button type="button" class="rpg-dept-pill ${activeForgeTab === 'ai_pet' ? 'active' : ''}" data-ftab="ai_pet">
              🔥 AI 宠物造物炼金炉
            </button>
            <button type="button" class="rpg-dept-pill ${activeForgeTab === 'materials' ? 'active' : ''}" data-ftab="materials">
              💎 紫水晶与图纸锻造
            </button>
            <span data-econ-starlight-live="1" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#3b2606;border:1px solid #f59e0b;color:#fef08a;font-size:11.5px;font-weight:800;white-space:nowrap">✦ 当前星光：${curPts} ✨</span>
          </div>
        `;

        if (activeForgeTab === 'ai_pet') {
          const curPet = st.customAiPet || null;
          const canForgePet = (st.mats.wood >= 1 && st.mats.leaf >= 1) || Boolean(curPet);
          slotEl.innerHTML = `
            ${topTabs}
            <div class="rpg-slot-card" style="margin-bottom:7px;border-color:rgba(251,191,36,0.62)">
              <div class="rpg-slot-row">
                <b>🔥 当前镇院/助战自定义 AI 宠物：${curPet ? `${esc(curPet.icon || '🦾')} ${esc(curPet.name)}` : '✨ 尚未炼成（选下方原型一键锻造！）'}</b>
                <span class="tag ${curPet ? 'emerald' : 'amber'}">${curPet ? '🛡️ 巡园护卫 & 破盾助战中' : '配方：1🪵木头 + 1🍃绿叶（重塑免费）'}</span>
              </div>
              ${curPet ? `<div class="sec-sub" style="margin-top:4px;color:#92400E;font-weight:700">⚡ 专属词条：${esc(curPet.trait || '守护果圃并陪伴 Pizza 小队共创烘焙')}</div>` : ''}
            </div>
            <div class="rpg-mini-grid">
              ${CUSTOM_AI_PET_ARCHETYPES.map(arch => {
                const isEquipped = curPet && curPet.id === arch.id;
                return `
                  <div class="rpg-slot-card" style="${isEquipped ? 'border-color:rgba(52,211,153,0.78);background:rgba(8,48,36,0.52)' : ''}">
                    <div class="rpg-slot-row">
                      <b>${arch.icon} ${esc(arch.name)}</b>
                      <span class="tag ${isEquipped ? 'emerald' : 'amber'}">${isEquipped ? '✅ 当前出战' : '🔥 可炼造'}</span>
                    </div>
                    <div class="sec-sub" style="margin:4px 0 7px">${esc(arch.trait)}</div>
                    <button type="button" class="btn xs ${isEquipped ? 'emerald' : 'amber'}" data-forge-pet-id="${esc(arch.id)}" ${canForgePet ? '' : 'disabled'}>
                      ${isEquipped ? '✨ 重新淬炼词条' : (curPet ? '🔄 重塑为此形态' : '🔥 注入炉火炼成 (1🪵+1🍃)')}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `;

          slotEl.querySelectorAll('[data-ftab]').forEach(b => b.addEventListener('click', () => {
            activeForgeTab = b.getAttribute('data-ftab') || 'ai_pet';
            renderFallbackForge();
          }));

          slotEl.querySelectorAll('[data-forge-pet-id]').forEach(btn => {
            btn.addEventListener('click', () => {
              const pid = btn.getAttribute('data-forge-pet-id');
              const arch = CUSTOM_AI_PET_ARCHETYPES.find(a => a.id === pid) || CUSTOM_AI_PET_ARCHETYPES[0];
              if (typeof ds.forgeCustomAiPet === 'function') {
                const r = ds.forgeCustomAiPet({ id: arch.id, name: arch.name, icon: arch.icon, trait: arch.trait });
                playSfx('build');
                emitVfxBurst(entity?.x, entity?.y, `🔥 炼成【${arch.icon}${arch.name}】!`, arch.color, 'celebrate');
                say(safeText(r?.message, `「🔥 炉火金光冲天！你的专属守护/助战宠【${arch.icon} ${arch.name}】已炼成出炉！」`));
                renderFallbackForge();
                return;
              }
              if (!st.customAiPet) {
                if (st.mats.wood < 1 || st.mats.leaf < 1) {
                  say('「💡 首次炼造 AI 守护宠需要 1🪵木头 + 1🍃绿叶，去本部门 Skill 基地或北门大树收一把就够啦！」');
                  return;
                }
                ds.updateMats({ wood: -1, leaf: -1 });
              }
              st.customAiPet = { id: arch.id, icon: arch.icon, name: arch.name, trait: arch.trait, color: arch.color, forgedAt: Date.now() };
              ds.emit?.('pet:forged', st.customAiPet);
              ds.emit?.('pet:customForged', st.customAiPet);
              playSfx('build');
              emitVfxBurst(entity?.x, entity?.y, `🔥 领养【${arch.icon}${arch.name}】!`, arch.color, 'celebrate');
              ds.setLiveLog?.(`🔥 灵宠小窝迎来了【${arch.icon} ${arch.name}】，正在院子里欢快巡逻并随队助战！`);
              say(`「🔥 好耶！你的专属灵宠【${arch.icon} ${arch.name}】已欢快跳出小窝，既能看守自家田地又能陪你组队救场！」`);
              renderFallbackForge();
            });
          });
          return;
        }

        const canAmber = st.mats.leaf >= 3 && st.mats.dew >= 2;
        const canBp = st.mats.wood >= 2 && st.mats.amber >= 1;
        slotEl.innerHTML = `
          ${topTabs}
          <div class="rpg-mini-grid">
            <div class="rpg-slot-card">
              <b>💎 烧制【紫水晶 ×1】</b>
              <div class="sec-sub">需要：多余的 🍃绿叶×3 + 💧晨露×2</div>
              <button type="button" class="btn sm primary" id="forge-amber" ${canAmber ? '' : 'disabled'}>🔥 丢进炉子合成</button>
            </div>
            <div class="rpg-slot-card">
              <b>📜 手绘【升级图纸 ×1】</b>
              <div class="sec-sub">需要：🪵木头×2 + 💎紫水晶×1（小楼升满 3 级必用！）</div>
              <button type="button" class="btn sm violet" id="forge-bp" ${canBp ? '' : 'disabled'}>🛠️ 画一张升级图纸</button>
            </div>
          </div>
        `;
        slotEl.querySelectorAll('[data-ftab]').forEach(b => b.addEventListener('click', () => {
          activeForgeTab = b.getAttribute('data-ftab') || 'materials';
          renderFallbackForge();
        }));
        const b1 = slotEl.querySelector('#forge-amber');
        if (b1) b1.addEventListener('click', () => {
          if (ds.updateMats({ leaf: -3, dew: -2, amber: 1 })) {
            playSfx('build');
            emitVfxBurst(entity?.x, entity?.y, '+1 💎紫水晶!', '#38bdf8');
            ds.setLiveLog('🔥 合成成功：用绿叶和晨露烧出了 1 颗亮晶晶的 💎紫水晶！');
            renderFallbackForge();
          }
        });
        const b2 = slotEl.querySelector('#forge-bp');
        if (b2) b2.addEventListener('click', () => {
          if (ds.updateMats({ wood: -2, amber: -1, blueprint: 1 })) {
            playSfx('build');
            emitVfxBurst(entity?.x, entity?.y, '+1 📜升级图纸!', '#fde68a');
            ds.setLiveLog('📜 画好啦！拿到 1 张【📜 升级图纸】，快去把小工坊升到 3 级吧！');
            renderFallbackForge();
          }
        });
      };
      renderFallbackForge();
    };

    open({
      id: isPetDefault ? 'custom_ai_pet_forge' : 'alchemy_anvil',
      entity,
      mood: 'amber',
      speaker: isPetDefault ? '🔥 AI 宠物造物炼金炉 · 小熊猫炼金师' : '🔥 小院打铁与AI宠物炼金炉 · 小熊猫工匠',
      titleBadge: `🪵${st.mats.wood} 🍃${st.mats.leaf} 💧${st.mats.dew} 💎${st.mats.amber} 📜${st.mats.blueprint}`,
      portrait: 'svg:artisan',
      lines: [
        isPetDefault
          ? '「嗷呜🔥！欢迎查看你的自定义守护/助战宠！在下方【🔥 AI 宠物造物炼金炉】可随时检视词条、重塑形态，或顺手烧制紫水晶与图纸～」'
          : '「炉火正旺！既能把富余绿叶木头烧成 💎紫水晶 与 📜升级图纸，也能切去【🔥 AI 宠物造物炼金炉】亲手锻造巡园/破盾专属 AI 萌宠！」',
      ],
      mountCallback: (el) => mountForge(el, activeForgeTab),
      choices: [
        {
          key: '1',
          label: activeForgeTab === 'ai_pet' ? '💎 切至紫水晶/图纸锻造' : '🔥 AI 宠物造物炼金炉',
          variant: 'magic',
          action: () => {
            const nextT = activeForgeTab === 'ai_pet' ? 'materials' : 'ai_pet';
            openForgeDialogue(entity, Object.assign({}, extraOpts, { tab: nextT }));
          },
        },
        {
          key: '2',
          label: '📐 鲁班建房推荐',
          variant: 'amber',
          action: () => openWorkshopCarpenterDialogue(entity),
        },
      ],
    });
  }

  // === MAP 6: `gallery` (`🏛️ 东北门 · 知识画廊` · 银狐首席鉴赏官维克多 & 鎏金画框范式展) ===
  const GALLERY_FALLBACK_EXHIBITS = [
    {
      id: 'gal_biz_1',
      roleBadge: '🧭BizDriver · 👑 3阶·宗师',
      frameLabel: '🖼️ 1号鎏金画框',
      title: '跨国活动底价红线与真需求把关清单',
      author: '东南亚商业增长组 · 小橘',
      body: '交给 AI 干活前先定好 3 条规矩：①解决不了真实留存的假热闹直接砍掉；②对齐中英马三语日常说法；③写清最低折扣红线，绝不让 AI 瞎编价格。',
    },
    {
      id: 'gal_prod_1',
      roleBadge: '🚀ProdBuilder · 👑 3阶·宗师',
      frameLabel: '🖼️ 2号鎏金画框',
      title: '三层兜底防错顺滑体验卡片',
      author: 'AI 原生产品组 · 旺财',
      body: '遇到网络卡顿、AI 返回空内容或多语种超长时：第1层先切稳妥的备用提示，第2层温和请用户点一下重试，第3层悄悄记下问题绝不白屏卡死！',
    },
    {
      id: 'gal_arch_1',
      roleBadge: '🏗️Architect · 👑 3阶·宗师',
      frameLabel: '🖼️ 3号鎏金画框',
      title: '百条错题本回归检查与 15 类隐私打码锁',
      author: 'GPD 搜索架构组 · 阿呆',
      body: '上线前必跑 100 条真实历史错题本检查（达不到 95% 准度自动拦住不发版），出口统一给手机号、准证号、密钥套上 15 类自动打码锁。',
    },
    {
      id: 'gal_prod_2',
      roleBadge: '🚀ProdBuilder · 🌟 2阶·巧匠',
      frameLabel: '🖼️ 4号鎏金画框',
      title: '免开会 15 分钟三选一拍板卡',
      author: 'GPD 效率平台组 · 阿泽',
      body: '告别晚间跨时区拉长会：把分歧浓缩成「方案A/B对比 + 兜底办法 + 推荐勾选项」，群里打勾 15 分钟定案准点下班。',
    },
  ];

  let _inGalleryDelegateGuard = false;

  function openGalleryCuratorDialogue(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    const rawKind = String(entity?.kind || entity?.type || entity?.id || '').toLowerCase();
    const isFrame = rawKind === 'gallery_frame' || rawKind.startsWith('frame_') || rawKind.startsWith('exhibit_') || Boolean(entity?.frameId || entity?.exhibitId);
    const focusFrameId = entity?.frameId || entity?.exhibitId || (isFrame ? entity?.id : null) || extraOpts.frameId || null;

    // If DioramaEconomy provides openGalleryDialogue WITHOUT renderGalleryPanel, delegate safely with recursion guard
    if (
      !_inGalleryDelegateGuard &&
      !extraOpts._skipEconomyOpen &&
      global.DioramaEconomy &&
      typeof global.DioramaEconomy.openGalleryDialogue === 'function' &&
      typeof global.DioramaEconomy.renderGalleryPanel !== 'function'
    ) {
      _inGalleryDelegateGuard = true;
      try {
        const delegated = global.DioramaEconomy.openGalleryDialogue(entity, Object.assign({
          portrait: 'sprites/portrait_curator.webp',
          speaker: '🦊 银狐首席鉴赏官 · 维克多',
          frameId: focusFrameId,
        }, extraOpts));
        if (delegated !== false && isOpen()) {
          const spEl = document.getElementById('oasis-rpg-speaker');
          if (spEl) spEl.textContent = '🦊 银狐首席鉴赏官 · 维克多';
          const pEl = document.getElementById('oasis-rpg-portrait');
          if (pEl) pEl.innerHTML = resolvePortraitHtml('sprites/portrait_curator.webp', '🦊');
          return true;
        }
      } catch (_) {
      } finally {
        _inGalleryDelegateGuard = false;
      }
    }

    const mountGallery = (slotEl) => {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderGalleryPanel === 'function') {
        global.DioramaEconomy.renderGalleryPanel(slotEl, Object.assign({
          entity,
          kind: isFrame ? 'gallery_frame' : 'gallery_curator',
          frameId: focusFrameId,
          tab: extraOpts.tab || (isFrame ? 'frames' : 'featured'),
        }, extraOpts));
        return;
      }

      let activeRoleFilter = extraOpts.roleFilter || 'all';
      if (!st._galleryApplaudedIds || typeof st._galleryApplaudedIds !== 'object') st._galleryApplaudedIds = {};

      const renderFallbackGallery = () => {
        const list = activeRoleFilter === 'all'
          ? GALLERY_FALLBACK_EXHIBITS
          : GALLERY_FALLBACK_EXHIBITS.filter(ex => ex.roleBadge.toLowerCase().includes(activeRoleFilter.toLowerCase()));

        slotEl.innerHTML = `
          <div class="rpg-dept-pill-bar" style="justify-content:space-between">
            <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
              <span style="font-size:11px;color:#fde68a;font-weight:800">🏛️ 馆藏策展筛选：</span>
              <button type="button" class="rpg-dept-pill ${activeRoleFilter === 'all' ? 'active' : ''}" data-gal-role="all">🌟 全部殿堂展品</button>
              <button type="button" class="rpg-dept-pill ${activeRoleFilter === 'bizdriver' ? 'active' : ''}" data-gal-role="bizdriver">🧭 BizDriver</button>
              <button type="button" class="rpg-dept-pill ${activeRoleFilter === 'prodbuilder' ? 'active' : ''}" data-gal-role="prodbuilder">🚀 ProdBuilder</button>
              <button type="button" class="rpg-dept-pill ${activeRoleFilter === 'architect' ? 'active' : ''}" data-gal-role="architect">🏗️ Architect</button>
            </div>
            <button type="button" class="btn xs amber" id="rpg-gal-submit-work">🖼️ 投递我的得意范式 (+25✨)</button>
          </div>
          <div class="rpg-mini-grid" style="grid-template-columns:repeat(auto-fit,minmax(255px,1fr))">
            ${list.map(ex => {
              const highlighted = focusFrameId && (String(focusFrameId).includes(ex.id) || ex.frameLabel.includes(String(focusFrameId)));
              const applauded = Boolean(st._galleryApplaudedIds[ex.id]);
              return `
                <div class="rpg-slot-card" style="${highlighted ? 'border-color:#fde047;background:linear-gradient(145deg,rgba(92,52,18,0.58) 0%,rgba(18,24,38,0.95) 100%)' : ''}">
                  <div class="rpg-slot-row">
                    <b>${esc(ex.frameLabel)} · ${esc(ex.title)}</b>
                    <span class="tag amber">${esc(ex.roleBadge)}</span>
                  </div>
                  <div class="sec-sub" style="margin:2px 0;color:#fde68a">🖋️ 策展署名：${esc(ex.author)}</div>
                  <div class="sec-sub" style="margin:4px 0 7px;color:#e0f2fe">${esc(ex.body)}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">
                    <button type="button" class="btn xs primary" data-gal-copy="${esc(ex.id)}">⭐ 临摹入 D-08 星标夹 (+15✨)</button>
                    <button type="button" class="btn xs ${applauded ? 'emerald' : 'amber'}" data-gal-clap="${esc(ex.id)}">
                      ${applauded ? '👏 已致敬喝彩' : '👏 驻足喝彩 (+10✨)'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;

        slotEl.querySelectorAll('[data-gal-role]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeRoleFilter = btn.getAttribute('data-gal-role') || 'all';
            renderFallbackGallery();
          });
        });

        slotEl.querySelectorAll('[data-gal-copy]').forEach(btn => {
          btn.addEventListener('click', () => {
            const exId = btn.getAttribute('data-gal-copy');
            const ex = GALLERY_FALLBACK_EXHIBITS.find(x => x.id === exId) || GALLERY_FALLBACK_EXHIBITS[0];
            safeCopyText(ex.body);
            if (global.DioramaBiz && typeof global.DioramaBiz.savePersonalTemplate === 'function') {
              try {
                global.DioramaBiz.savePersonalTemplate({
                  id: ex.id,
                  title: `🏛️ [知识画廊] ${ex.title}`,
                  prompt: ex.body,
                  starred: true,
                });
              } catch (_) {}
            }
            const cp = getCopiedPlaybooksMap();
            let pts = 0;
            if (!cp[ex.id]) {
              cp[ex.id] = true;
              ds.addPoints?.(15, 'gallery_reuse');
              if (typeof ds.recordClimateValueAction === 'function') {
                try { ds.recordClimateValueAction('ai_workflow_reuse', { itemId: ex.id, silent: true }); } catch (_) {}
              }
              pts = 15;
            }
            playSfx('coin');
            emitVfxBurst(entity?.x, entity?.y, pts > 0 ? '🏛️ 馆藏范式入星标夹 +15✨!' : '📋 已复制馆藏范式!', '#fde047', 'celebrate');
            say(`「🦊 维克多推了推单片眼镜微笑道：好眼光！《${ex.title}》已临摹收入你的 D-08 星标夹${pts > 0 ? '（首摹奖励 +15✨，并计入高价值共建动作）' : ''}！」`);
            renderFallbackGallery();
          });
        });

        slotEl.querySelectorAll('[data-gal-clap]').forEach(btn => {
          btn.addEventListener('click', () => {
            const exId = btn.getAttribute('data-gal-clap');
            const ex = GALLERY_FALLBACK_EXHIBITS.find(x => x.id === exId) || GALLERY_FALLBACK_EXHIBITS[0];
            if (!st._galleryApplaudedIds[ex.id]) {
              st._galleryApplaudedIds[ex.id] = true;
              ds.addPoints?.(10, 'gallery_applause');
              playSfx('coin');
              emitVfxBurst(entity?.x, entity?.y, '👏 馆藏喝彩 +10✨!', '#fbbf24', 'celebrate');
              say(`「🦊 叮！你的掌声已化作星光送达作者【${ex.author}】，你也收获 +10✨ 品鉴礼金！」`);
              renderFallbackGallery();
            } else {
              say(`「🦊 你已经为《${ex.title}》献上过喝彩啦～」`);
            }
          });
        });

        const subBtn = slotEl.querySelector('#rpg-gal-submit-work');
        if (subBtn) {
          subBtn.addEventListener('click', () => {
            openWanderingMerchantDialogue({ id: 'wandering_merchant', kind: 'wandering_merchant' }, { tab: 'ai_works' });
          });
        }
      };

      renderFallbackGallery();
    };

    const greetingLine = isFrame
      ? `「🦊 欢迎驻足品鉴这幅鎏金馆藏（${safeText(entity?.name || focusFrameId, '镇馆实战佳作')}）！每一幅画框都是同事们平时摸索出来的省心好办法，点一下就能抄回工位直接用～」`
      : '「🦊 午安朋友，我是东北门【知识画廊】鉴赏官维克多。这里挂着三大角色（🧭商业定规矩 / 🚀产品做兜底 / 🏗️架构加安检）最实用的实战好点子——不用背枯燥考题，看中哪张直接抄回工位！」';

    const galleryChoices = [];
    if (st.currentMap === 'gallery') {
      galleryChoices.push({
        key: '1',
        label: '🏢 穿过东北门回办公大厅',
        variant: 'emerald',
        action: () => teleportToMapSafe('studio', { x: 0.815, y: 0.255 }),
      });
    } else {
      galleryChoices.push({
        key: '1',
        label: '🏛️ 步入东北门·知识画廊实景',
        variant: 'amber',
        action: () => teleportToMapSafe('gallery'),
      });
    }
    galleryChoices.push(
      {
        key: '2',
        label: '🐪 找老墨投递作品',
        variant: 'amber',
        action: () => openWanderingMerchantDialogue({ id: 'wandering_merchant', kind: 'wandering_merchant' }, { tab: 'ai_works' }),
      }
    );

    return open({
      id: entity?.id || (isFrame ? 'gallery_frame' : 'gallery_curator'),
      entity,
      disableWalkClose: !Number.isFinite(entity?.x) || Boolean(extraOpts.remoteOpen),
      mood: 'gold',
      speaker: '🦊 银狐首席鉴赏官 · 维克多',
      titleBadge: '🏛️ 东北门·知识画廊 · 三大角色黄金范式殿堂',
      portrait: 'sprites/portrait_curator.webp',
      fallbackEmoji: '🦊',
      lines: [greetingLine],
      mountCallback: mountGallery,
      choices: galleryChoices,
    });
  }

  // === 野生 AI 挑衅模式已下线（保留安全兼容入口） ===
  function openWildAiBossDialogue() {
    notifyWhisper('💡 野生 AI 挑衅模式已下线，欢迎去东北门知识画廊交流实战经验或逛 11 部门 Skill 基地！');
    return false;
  }

  // === 🐪 东门基地 · 跨部门游走商人 · 老墨 (`openWanderingMerchantDialogue` · 2-Tab AI Works + Barter) ===
  function openWanderingMerchantDialogue(entity = {}, extraOpts = {}) {
    if (typeof entity === 'string') {
      extraOpts = Object.assign({ tab: entity }, extraOpts);
      entity = {};
    }
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    markDailyStep('work');

    const rawInitTab = String(extraOpts.tab || extraOpts.mode || (entity?.kind === 'bazaar_board' ? 'barter' : 'ai_works')).toLowerCase();
    let activeMerchantTab = (rawInitTab === 'barter' || rawInitTab === 'orders' || rawInitTab === 'post' || rawInitTab === 'swap' || rawInitTab === 'receipts')
      ? 'barter'
      : 'ai_works';
    let activeBarterMode = (rawInitTab === 'post' || rawInitTab === 'receipts') ? rawInitTab : 'orders';

    const mountWanderingBazaar = (slotEl, tabOverride) => {
      if (tabOverride) activeMerchantTab = tabOverride;

      if (global.DioramaEconomy && typeof global.DioramaEconomy.mountBazaarSlot === 'function') {
        global.DioramaEconomy.mountBazaarSlot(slotEl, {
          tab: activeMerchantTab === 'barter' ? 'swap' : 'top10',
          initialTab: activeMerchantTab === 'barter' ? 'swap' : 'top10',
          mode: activeMerchantTab === 'barter' ? activeBarterMode : 'top10',
          entity,
          stallId: entity?.id,
        });
        return;
      }

      const getStock = (k) => (k === 'potion' ? st.potions : (st.mats[k] || 0));
      const adjustItem = (k, delta) => {
        if (k === 'potion') {
          if (st.potions + delta < 0) return false;
          st.potions += delta;
          return true;
        }
        return ds.updateMats({ [k]: delta });
      };

      const renderTwoTabFallback = () => {
        const curPts = Math.max(0, Math.floor(st.points || 0));
        const topTabsHtml = `
          <div class="rpg-dept-pill-bar">
            <button type="button" class="rpg-dept-pill ${activeMerchantTab === 'ai_works' ? 'active' : ''}" data-merchant-tab="ai_works">
              🤖 AI 实战作品集市
            </button>
            <button type="button" class="rpg-dept-pill ${activeMerchantTab === 'barter' ? 'active' : ''}" data-merchant-tab="barter">
              🔄 跨部门建材互换
            </button>
            <span data-econ-starlight-live="1" style="margin-left:auto;display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#3b2606;border:1px solid #f59e0b;color:#fef08a;font-size:11.5px;font-weight:800;white-space:nowrap">✦ 当前星光：${curPts} ✨</span>
          </div>
          <div id="rpg-merchant-subhost"></div>
        `;
        slotEl.innerHTML = topTabsHtml;

        slotEl.querySelectorAll('[data-merchant-tab]').forEach(btn => {
          btn.addEventListener('click', () => {
            activeMerchantTab = btn.getAttribute('data-merchant-tab') || 'ai_works';
            renderTwoTabFallback();
          });
        });

        const subHost = slotEl.querySelector('#rpg-merchant-subhost');
        if (!subHost) return;

        if (activeMerchantTab === 'ai_works') {
          const todayKey = getSgtTodayInfoSafe().ymd;
          const uploadedToday = st._merchantAiShareDate === todayKey;
          const featuredPbs = EIGHTEEN_DEPT_PLAYBOOKS.slice(0, 6);
          subHost.innerHTML = `
            <div class="rpg-slot-card" style="margin-bottom:7px">
              <div class="rpg-slot-row">
                <b>📤 上传本组好用的 AI 实战秘籍（联通全司基地共享，每日首传 +25✨）</b>
                <span class="tag ${uploadedToday ? 'emerald' : 'amber'}">${uploadedToday ? '✅ 今日已赚 +25✨' : '🎁 首传奖 +25✨'}</span>
              </div>
              <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap">
                <input type="text" class="inp" id="rpg-merchant-ai-title" style="width:170px" maxlength="40" placeholder="秘籍标题（如：接口联调速查）" value="跨国需求 30 秒拆解清单" />
                <input type="text" class="inp" id="rpg-merchant-ai-body" style="flex:1;min-width:200px" maxlength="220" placeholder="写下可直接复用的 AI 提问词或工作流技巧..." value="请把以下跨国口语需求拆成「目标、边界条件、验收3步」清爽执行单：" />
                <button type="button" class="btn sm amber" id="rpg-merchant-ai-pub">🐪 挂上驼铃集市</button>
              </div>
            </div>
            <div class="rpg-mini-grid">
              ${featuredPbs.map(pb => {
                const isCopied = isPlaybookCopiedSafe(pb.id);
                return `
                  <div class="rpg-slot-card">
                    <div class="rpg-slot-row">
                      <b>${pb.flag} [${esc(pb.deptName)}] ${esc(pb.title)}</b>
                      <span class="tag ${isCopied ? 'emerald' : 'amber'}">${esc(pb.scene)}</span>
                    </div>
                    <div class="sec-sub" style="margin:4px 0 6px">${esc(pb.body)}</div>
                    <button type="button" class="btn xs ${isCopied ? 'emerald' : 'primary'}" data-merchant-copy-pb="${esc(pb.id)}">
                      ${isCopied ? '✅ 已入星标夹（点此复制）' : '⭐ 抄回工位星标夹 (+15✨)'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `;

          const pubBtn = subHost.querySelector('#rpg-merchant-ai-pub');
          if (pubBtn) {
            pubBtn.addEventListener('click', () => {
              const tVal = String(subHost.querySelector('#rpg-merchant-ai-title')?.value || '').trim();
              const bVal = String(subHost.querySelector('#rpg-merchant-ai-body')?.value || '').trim();
              if (!tVal || !bVal) return;
              if (global.DioramaBiz && typeof global.DioramaBiz.savePersonalTemplate === 'function') {
                try {
                  global.DioramaBiz.savePersonalTemplate({
                    id: `merchant_ai_${Date.now()}`,
                    title: `🐪 [老墨集市] ${tVal}`,
                    prompt: bVal,
                    starred: true,
                  });
                } catch (_) {}
              }
              let bonus = 0;
              if (st._merchantAiShareDate !== todayKey) {
                st._merchantAiShareDate = todayKey;
                ds.addPoints(25, 'bazaar_ai_share');
                bonus = 25;
              }
              playSfx('coin');
              emitVfxBurst(entity?.x, entity?.y, bonus > 0 ? `🐪 秘籍上架 +${bonus}✨!` : '🐪 秘籍已同步集市!', '#fde047', 'celebrate');
              say(bonus > 0
                ? `「🐪 好秘籍！《${tVal}》已随老墨驼铃传遍全司各部门基地，今日首传奖励 +${bonus}✨ 星光到手啦！」`
                : `「🐪 《${tVal}》已同步上架集市并存入你的工位星标夹啦（今日首传 +25✨ 奖励已领过）～」`);
              renderTwoTabFallback();
            });
          }

          subHost.querySelectorAll('[data-merchant-copy-pb]').forEach(btn => {
            btn.addEventListener('click', () => {
              const pbId = btn.getAttribute('data-merchant-copy-pb');
              const res = copyDeptPlaybookSafe(pbId, entity);
              if (res && res.message) say(res.message);
              renderTwoTabFallback();
            });
          });
          return;
        }

        // Tab 2: `🔄 跨部门建材互换`
        if (global.DioramaEconomy && typeof global.DioramaEconomy.renderBazaarPanel === 'function') {
          global.DioramaEconomy.renderBazaarPanel(subHost, { tab: activeBarterMode, mode: activeBarterMode, stallId: entity?.id });
          return;
        }

        if (activeBarterMode === 'post') {
          subHost.innerHTML = `
            <div class="rpg-slot-card">
              <div class="rpg-slot-row" style="margin-bottom:6px">
                <b>📢 挂一单跨部门建材互换（几秒钟就有兄弟组同事来换！）</b>
                <button type="button" class="btn xs primary" id="bz-back-orders">🔙 返回集市挂单列表</button>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                <span>我拿：</span>
                <select class="sel" id="bz-give-k" style="width:auto">
                  <option value="leaf">🍃 绿叶</option>
                  <option value="wood">🪵 木头</option>
                  <option value="dew">💧 晨露</option>
                  <option value="amber">💎 紫水晶</option>
                </select>
                <input type="number" class="inp" id="bz-give-q" value="3" min="1" max="9" style="width:58px"/>
                <span>想换：</span>
                <select class="sel" id="bz-want-k" style="width:auto">
                  <option value="blueprint">📜 升级图纸</option>
                  <option value="potion">🧪 摸鱼替身药水</option>
                  <option value="amber">💎 紫水晶</option>
                  <option value="wood">🪵 木头</option>
                </select>
                <button type="button" class="btn sm violet" id="bz-post-submit">🐪 挂上驼铃木牌</button>
              </div>
            </div>
          `;
          const backBtn = subHost.querySelector('#bz-back-orders');
          if (backBtn) backBtn.addEventListener('click', () => { activeBarterMode = 'orders'; renderTwoTabFallback(); });
          const sub = subHost.querySelector('#bz-post-submit');
          if (sub) {
            sub.addEventListener('click', () => {
              const gk = subHost.querySelector('#bz-give-k').value;
              const gq = Math.max(1, Math.min(9, Number(subHost.querySelector('#bz-give-q').value) || 2));
              const wk = subHost.querySelector('#bz-want-k').value;
              if (gk === wk) return;
              if (!adjustItem(gk, -gq)) {
                say('「嘿！你包里这件建材不够数呀，挑一样富余的再挂单吧！」');
                return;
              }
              playSfx('coin');
              say('「🐪 驼铃一响，木牌已传去隔壁组基地！兄弟部门同事正过来瞧，两三秒就能换好……」');
              setTimeout(() => {
                adjustItem(wk, 1);
                const ticketNo = '#' + Math.random().toString(36).slice(2, 7).toUpperCase();
                st.tradeReceipts.unshift({
                  hash: ticketNo,
                  summary: `跨组互换：拿 ${ds.ITEMS[gk].icon}×${gq} 换回了 ${ds.ITEMS[wk].icon}${ds.ITEMS[wk].name}×1`,
                  ts: '刚刚',
                });
                st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 76) + 3);
                emitVfxBurst(entity?.x, entity?.y, `🤝 换到 +1${ds.ITEMS[wk].icon}!`, '#a78bfa');
                ds.setLiveLog(`🧾 跨部门互换成交（小票 ${ticketNo}）：顺利换回 ${ds.ITEMS[wk].icon}${ds.ITEMS[wk].name}×1！`);
              }, 2400);
            });
          }
          return;
        }

        subHost.innerHTML = `
          <div class="rule-banner" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <span>🐪 <b>老墨互换规矩</b>：纯拿富余建材跨组互通有无！嫌贵可点 <b>🔪 砍一刀 (-1)</b> 试试少给 1 个！</span>
            <button type="button" class="btn xs violet" id="bz-open-post">📢 我也挂单换建材</button>
          </div>
          <div class="order-list">
            ${(st.marketOrders || []).map(o => {
              const gIt = ds.ITEMS[o.giveItem] || { icon: '📦', name: o.giveItem };
              const wIt = ds.ITEMS[o.wantItem] || { icon: '📦', name: o.wantItem };
              const afford = getStock(o.wantItem) >= o.wantQty;
              return `
                <div class="order-row">
                  <div>
                    <b>${esc(o.trader)}</b> 拿 <span class="tag violet">${gIt.icon}${esc(gIt.name)}×${o.giveQty}</span>
                    想换 <span class="tag amber">${wIt.icon}${esc(wIt.name)}×${o.wantQty}</span>
                  </div>
                  <div style="display:flex;gap:5px">
                    <button type="button" class="btn xs amber" data-haggle-id="${esc(o.id)}" ${o.bargained || o.wantQty <= 1 ? 'disabled' : ''}>🔪 砍一刀 (-1)</button>
                    <button type="button" class="btn xs primary" data-fill-id="${esc(o.id)}" ${afford ? '' : 'disabled'}>⚡ 直接换</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;

        const postBtn = subHost.querySelector('#bz-open-post');
        if (postBtn) postBtn.addEventListener('click', () => { activeBarterMode = 'post'; renderTwoTabFallback(); });

        subHost.querySelectorAll('[data-haggle-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = btn.getAttribute('data-haggle-id');
            const ord = (st.marketOrders || []).find(x => x.id === oid);
            if (!ord || ord.bargained || ord.wantQty <= 1) return;
            ord.bargained = true;
            if (Math.random() < 0.75) {
              ord.wantQty = Math.max(1, ord.wantQty - 1);
              playSfx('coin');
              say(`「哈哈！${ord.trader} 爽快答应：『都是跨组好搭子，少收你 1 个！』」`);
            } else {
              say(`「${ord.trader} 捂紧布袋摇摇头：『这已经是友情低价啦，不能再少咯！』」`);
            }
            renderTwoTabFallback();
          });
        });

        subHost.querySelectorAll('[data-fill-id]').forEach(btn => {
          btn.addEventListener('click', () => {
            const oid = btn.getAttribute('data-fill-id');
            const idx = (st.marketOrders || []).findIndex(x => x.id === oid);
            if (idx < 0) return;
            const ord = st.marketOrders[idx];
            if (!adjustItem(ord.wantItem, -ord.wantQty)) return;
            adjustItem(ord.giveItem, ord.giveQty);
            const ticketNo = '#' + Math.random().toString(36).slice(2, 7).toUpperCase();
            const gIt = ds.ITEMS[ord.giveItem];
            const wIt = ds.ITEMS[ord.wantItem];
            st.tradeReceipts.unshift({
              hash: ticketNo,
              summary: `跨组互换：${wIt.icon}×${ord.wantQty} 换回 ${gIt.icon}${gIt.name}×${ord.giveQty}`,
              ts: '刚刚',
            });
            st.factors.crossFlow = Math.min(100, (st.factors.crossFlow || 76) + 3);
            st.marketOrders.splice(idx, 1);
            playSfx('coin');
            emitVfxBurst(entity?.x, entity?.y, `🤝 换到 +${ord.giveQty}${gIt.icon}!`, '#c4b5fd');
            ds.setLiveLog(`🧾 跨组建材换好啦（小票 ${ticketNo}）：拿到 ${gIt.icon}${gIt.name}×${ord.giveQty}！`);
            renderTwoTabFallback();
          });
        });
      };

      renderTwoTabFallback();
    };

    open({
      id: entity?.id || 'wandering_merchant',
      entity,
      mood: 'violet',
      speaker: '🐪 跨部门游走商人 · 老墨',
      titleBadge: '🤖 AI实战作品集市 · 🔄 跨部门建材互换',
      portrait: 'sprites/portrait_merchant.webp',
      lines: [
        '「嘿！老墨我的驼铃联通全司所有部门基地——不管你在自家基地还是串门别的组，都能在我这儿传 AI 实战秘籍赚星光，或跟跨组同事换木头紫水晶！」',
      ],
      mountCallback: (el) => mountWanderingBazaar(el),
      choices: [
        {
          key: '1',
          label: '🔄 切换集市/互换',
          variant: 'amber',
          action: () => {
            const nextTab = activeMerchantTab === 'barter' ? 'ai_works' : 'barter';
            activeMerchantTab = nextTab;
            const hostEl = document.querySelector('#oasis-rpg-slot .rpg-slot-host');
            if (hostEl && global.DioramaEconomy && typeof global.DioramaEconomy.mountBazaarSlot === 'function') {
              const tabBtns = Array.from(hostEl.querySelectorAll('button'));
              const targetBtn = tabBtns.find(b =>
                nextTab === 'barter'
                  ? /建材|互换|换物/.test(b.textContent || '')
                  : /AI|作品|秘籍/.test(b.textContent || '')
              );
              if (targetBtn) {
                targetBtn.click();
                return;
              }
            }
            updatePanel(null, el => mountWanderingBazaar(el, nextTab));
          },
        },
        {
          key: '2',
          label: '📐 鲁班建房推荐',
          variant: 'emerald',
          action: () => openWorkshopCarpenterDialogue(entity),
        },
      ],
    });
  }

  function openBazaarDialogue(entity, initialMode = 'orders') {
    const tab = (initialMode === 'orders' || initialMode === 'post' || initialMode === 'receipts' || initialMode === 'barter')
      ? 'barter'
      : 'ai_works';
    return openWanderingMerchantDialogue(entity || { id: 'wandering_merchant', kind: 'wandering_merchant' }, {
      tab,
      mode: initialMode,
    });
  }

  // === MAP 5: `lighthouse` (Grandpa Lighthouse Keeper & Team Weather Crystal Ball) ===
  const ECHO_SHELL_FALLBACK_NOTES = [
    '🐚 海螺回音：「代码写不完也没关系，天塌下来还有明天早上的冰美式顶着呢，今晚安心睡个好觉！」',
    '🐚 海螺回音：「你已经把能想到的细节都替大家兜住啦，剩下的就交给时间，别对自己太苛刻～」',
    '🐚 海螺回音：「海浪拍了一万次礁石还在唱歌，偶尔卡壳半小时不算慢，起来接杯温水看看窗外吧！」',
    '🐚 海螺回音：「真正靠谱的人懂得善用好工具省力气，高效收尾去吹海风的你超酷的！」',
    '🐚 海螺回音：「被临时插单打乱节奏不是你的错，发张交接卡礼貌排期，先照顾好自己的呼吸节奏。」',
    '🐚 海螺回音：「悄悄告诉你：茶水间那杯少甜冰拉茶的快乐，比任何无意义的长会都重要一百倍！」',
    '🐚 海螺回音：「跨国时差再远，海风也会替你把辛苦吹散——今天做完这三件小事就给自己鼓个掌！」',
    '🐚 海螺回音：「允许自己今天只拿 80 分，留出 20 分电量去吃顿热腾腾的海南鸡饭吧！」',
    '🐚 海螺回音：「没有人能永远秒回消息，戴上耳机专心做完手头一件事，世界依然稳稳转着呢。」',
    '🐚 海螺回音：「你顺手帮同事改好的那一行提示语，今天肯定让屏幕另一端的人松了一大口气！」',
    '🐚 海螺回音：「海边灯塔亮了一整晚，就是想提醒路过的你：累了随时来歇脚，不用假装时刻满电。」',
    '🐚 海螺回音：「周末和公假是用来看云吹风的，把烦恼留在海浪里，带着轻松心情回大厅吧！」',
  ];

  function triggerDrawEchoShell(entity) {
    const ds = getDS();
    const st = getState();
    if (global.DioramaHRBP && typeof global.DioramaHRBP.drawEchoShellNote === 'function') {
      const r = global.DioramaHRBP.drawEchoShellNote();
      if (isOpen() && activeSpec?.id === 'lighthouse_keeper' && typeof global.DioramaHRBP.renderLighthousePanel === 'function') {
        updatePanel(null, (el) => global.DioramaHRBP.renderLighthousePanel(el, { mode: 'echo_shell' }));
      }
      const nObj = r && typeof r.note === 'object' && r.note !== null ? r.note : null;
      const noteText = nObj
        ? `🐚 贴近海螺听一听——【${nObj.icon || '🐚'} ${nObj.title || '暖心回音签'}】：「${nObj.text || ''}」`
        : String((typeof r?.note === 'string' && r.note) || r?.text || r?.message || ECHO_SHELL_FALLBACK_NOTES[0]);
      const bonus = Number(r?.pointsAdded ?? r?.bonusPts ?? r?.bonus ?? r?.points ?? 0);
      const speechMsg = typeof r?.message === 'string' && r.message
        ? r.message
        : `${noteText}${bonus > 0 ? `（每日首听奖励 +${bonus}✨）` : ''}`;
      say(speechMsg);
      return r || { ok: true, note: noteText };
    }
    const pick = ECHO_SHELL_FALLBACK_NOTES[Math.floor(Math.random() * ECHO_SHELL_FALLBACK_NOTES.length)];
    let bonusPts = 0;
    if (ds && typeof ds.claimDailyEchoShellBonus === 'function') {
      const br = ds.claimDailyEchoShellBonus();
      if (br && br.ok) bonusPts = Number(br.bonusPts || br.bonus || br.points || 10);
    } else if (st) {
      const todayKey = getSgtTodayInfoSafe().ymd;
      if (st._echoShellDate !== todayKey) {
        st._echoShellDate = todayKey;
        ds?.addPoints(10, 'echo_shell');
        bonusPts = 10;
      }
    }
    playSfx('astral');
    emitVfxBurst(entity?.x ?? 0.48, entity?.y ?? 0.52, bonusPts > 0 ? `🐚 海螺回音签 +${bonusPts}✨!` : '🐚 听见海螺暖心回音~', '#67e8f9', 'celebrate');
    const msg = `${pick}${bonusPts > 0 ? `（老爷爷笑眯眯递给你 +${bonusPts}✨ 暖心星光，全程零留痕放心听～）` : '（海螺轻轻晃着微光，随时陪你歇口气～）'}`;
    say(msg);
    return { ok: true, note: pick, bonusPts, message: msg };
  }

  function openLighthouseKeeperDialogue(entity, track = null) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    if (track) st.lhMode = track;

    const stealthTip = !st.astral
      ? '（💡 老爷爷悄悄指了指门口：你现在是真身走过来的，要是怕熟人撞见，点【1】先喝瓶摸鱼替身药水留假人在大厅敲键盘打掩护！）'
      : `（👻 放心聊吧孩子，大厅【${st.decoy?.deskCode || st.deskCode}】座位上那个假你正乖乖敲键盘替你打掩护呢，没人知道你来海边灯塔啦。）`;

    const mountKeeper = (slotEl) => {
      if (global.DioramaHRBP && typeof global.DioramaHRBP.renderLighthousePanel === 'function') {
        global.DioramaHRBP.renderLighthousePanel(slotEl, { mode: st.lhMode });
        return;
      }
      let relayToBp = true;
      const renderPod = () => {
        const isAi = st.lhMode !== 'live_bp';
        const chatList = isAi ? (st.aiChat || []) : (st.bpChat || []);
        slotEl.innerHTML = `
          ${!st.astral ? `
            <div class="rule-banner warn" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
              <span>💡 想留个假自己在大厅工位敲键盘打掩护吗？</span>
              <button type="button" class="btn xs primary" id="lh-quick-astral">🧪 喝瓶摸鱼替身药水隐身聊</button>
            </div>
          ` : ''}
          <div class="chat-box" id="lh-chat-scroll">
            ${chatList.map(m => `<div class="msg ${esc(m.from)}">${esc(m.text)}</div>`).join('')}
          </div>
          <div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap">
            <input type="text" class="inp" id="lh-msg-inp" style="flex:1;min-width:200px"
              placeholder="${isAi ? '跟老爷爷说说心里委屈或新加坡签证/请假烦心事（绝不上公开木牌）...' : '给坐班的真人 HRBP 小姐姐发条不记名私信...'}" />
            <button type="button" class="btn sm ${isAi ? 'amber' : 'emerald'}" id="lh-msg-send">
              ${isAi ? '🔮 说给老爷爷听并熬药水' : '📨 匿名发给真人 BP'}
            </button>
          </div>
          ${isAi ? `
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#cbd5e1;margin-top:5px;cursor:pointer">
              <input type="checkbox" id="lh-relay-chk" ${relayToBp ? 'checked' : ''}/>
              顺便帮我抹掉个人细节转告 HRBP 跟进解决（遇到新加坡签证/清税问题会自动提醒办手续）
            </label>
          ` : ''}
        `;

        const box = slotEl.querySelector('#lh-chat-scroll');
        if (box) box.scrollTop = box.scrollHeight;

        const qAstral = slotEl.querySelector('#lh-quick-astral');
        if (qAstral) {
          qAstral.addEventListener('click', () => {
            if (st.potions <= 0) st.potions = 1;
            ds.useDecoyPotion({ snapToDesk: true });
            openLighthouseKeeperDialogue(entity, st.lhMode);
          });
        }

        const chk = slotEl.querySelector('#lh-relay-chk');
        if (chk) chk.addEventListener('change', () => { relayToBp = chk.checked; });

        const inp = slotEl.querySelector('#lh-msg-inp');
        const sendBtn = slotEl.querySelector('#lh-msg-send');
        const doSend = () => {
          const txt = String(inp?.value || '').trim();
          if (!txt) return;
          inp.value = '';
          if (isAi) {
            st.aiChat.push({ from: 'me', text: txt });
            st.secretElixirs = (st.secretElixirs || 0) + 1;
            const isSgVisa = /签证|准证|EP|DP|S Pass|离职|IR21|清税|弹性|FWA|公假/i.test(txt);
            st.aiChat.push({
              from: 'npc',
              text: `👴 拍拍肩，这些事儿憋心里太累了。来，老头子把你的心事熬成了 1 瓶【🔮 悄悄话药水】（你现在有 ${st.secretElixirs} 瓶）——拿回北门浇给大树，木牌上一个字儿都不留，还会掉颗紫水晶给你！${relayToBp ? (isSgVisa ? '（看到你提到新加坡签证/办公手续，我已经匿名递了张提醒条催 HR 帮你盯紧时间节点啦）' : '（已抹掉所有个人痕迹，悄悄递给 HR 台下温柔跟进）') : ''}`,
            });
            playSfx('astral');
            emitVfxBurst(entity?.x, entity?.y, '+1 🔮悄悄话药水!', '#c4b5fd');
            ds.setLiveLog('🔮 守塔老爷爷送了你 1 瓶【悄悄话药水】！拿去北门浇树不留任何文字，必掉 💎紫水晶！');
          } else {
            st.bpChat.push({ from: 'me', text: txt });
            setTimeout(() => {
              st.bpChat.push({
                from: 'bp',
                text: '👩‍💼【真人 HRBP 回复】收到啦！这边看不到你的名字和工号，你提的事儿我记下啦，这周就找相关负责人把流程理顺，放心哈！',
              });
              if (isOpen()) renderPod();
            }, 600);
            playSfx('water');
          }
          renderPod();
        };

        if (sendBtn) sendBtn.addEventListener('click', doSend);
        if (inp) {
          inp.addEventListener('keydown', ev => {
            ev.stopPropagation();
            if ((ev.key === 'Enter' || ev.code === 'NumpadEnter' || ev.keyCode === 13) && !ev.shiftKey && !ev.isComposing && ev.keyCode !== 229) {
              ev.preventDefault();
              doSend();
            }
          });
          inp.addEventListener('keyup', ev => ev.stopPropagation());
          inp.addEventListener('keypress', ev => ev.stopPropagation());
        }
      };
      renderPod();
    };

    open({
      id: 'lighthouse_keeper',
      entity,
      mood: st.lhMode === 'live_bp' ? 'emerald' : 'cyan',
      speaker: '🧙‍♂️ 守塔智者 · 🔒 匿名与 BP 对话（BP 完全不知道你是谁）',
      titleBadge: st.lhMode === 'live_bp' ? '🔒 匿名与 BP 对话' : `🔥 围炉夜话 & 匿名倾诉 · 🔮药水×${st.secretElixirs}`,
      portrait: BP_HOODED_ELDER_SPRITE,
      lines: [
        `「海风轻轻吹着灯塔窗台，快坐到炭炉边喝杯热姜茶暖暖手！听段海风小故事歇口气，或者把心累的小事 1 对 1 匿名发给真人 HRBP（不公开上墙、不足 7 人小队自动合并保护）。${stealthTip}」`,
      ],
      mountCallback: mountKeeper,
      choices: [
        ...(!st.astral ? [{
          key: '1',
          label: '🧪 喝替身药水隐身聊',
          variant: 'magic',
          action: () => {
            if (st.potions <= 0) st.potions = 1;
            ds.useDecoyPotion({ snapToDesk: true });
            emitVfxBurst(entity?.x, entity?.y, '👻 假人已在座位掩护 · 隐身开启!', '#38bdf8');
            openLighthouseKeeperDialogue(entity, st.lhMode);
          },
        }] : []),
      ],
    });
  }

  function openAstralPrismDialogue(entity, initialTab = 'metrics') {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const mountPrism = (slotEl, tab = initialTab) => {
      if (global.DioramaHRBP && typeof global.DioramaHRBP.renderBpConsole === 'function') {
        global.DioramaHRBP.renderBpConsole(slotEl, { tab });
        return;
      }
      const f = st.factors;
      const culture = Math.round((f.voiceActive + f.sunlightClose) / 2);
      const inboxCount = Array.isArray(st.bpInbox) ? st.bpInbox.length : 0;

      slotEl.innerHTML = `
        <div class="rpg-slot-card" style="margin-bottom:7px">
          <div class="rpg-slot-row">
            <b>💌 ① 匿名心声收件箱（共 ${inboxCount} 封待跟进 · 不足 7 人小队自动合并保护）</b>
            <span class="tag emerald">🔐 HRBP 专属跟进台</span>
          </div>
          <div class="sec-sub" style="margin-top:4px">支持一键浇灌 BP 暖心回音药水、标记已办妥，或整理回音贴上北门大树木牌。</div>
        </div>
        <div class="rpg-mini-grid" style="margin-bottom:7px">
          <div class="rpg-slot-card"><b>🌱 敢说真话 ${culture}%</b><div class="sec-sub">大家愿不愿意说心里话</div></div>
          <div class="rpg-slot-card"><b>🔥 准点歇息 ${f.restHealth}%</b><div class="sec-sub">晚上准点收工少拉长会</div></div>
          <div class="rpg-slot-card"><b>☀️ 事事有回音 ${f.sunlightClose}%</b><div class="sec-sub">反馈真正办妥的比例</div></div>
          <div class="rpg-slot-card"><b>🌊 跨组热乎度 ${f.crossFlow}%</b><div class="sec-sub">11 部门串门换物热度</div></div>
        </div>
      `;
    };

    open({
      id: 'astral_prism',
      entity,
      mood: 'violet',
      speaker: '🔐 HRBP 管理视角（演示专用）',
      titleBadge: '① 匿名心声收件箱 · ② 部门晴雨简报 (.html)',
      portrait: 'svg:prism',
      lines: [
        '「这里是低调隔离的 HRBP 专属跟进视角（普通员工在灯塔只看温暖两栏树洞）：上方处理匿名心声收件箱并浇灌回音药水，下方一键下载高管一页纸晴雨简报！」',
      ],
      mountCallback: (el) => mountPrism(el, initialTab),
      choices: [
        {
          key: '1',
          label: '🖼️ 下载高管一页纸 (.html)',
          variant: 'magic',
          action: () => {
            updatePanel(null, el => mountPrism(el, 'export'));
            if (global.DioramaHRBP && typeof global.DioramaHRBP.downloadExecutiveHtmlReport === 'function') {
              const r = global.DioramaHRBP.downloadExecutiveHtmlReport();
              playSfx('coin');
              emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.35, '🖼️ 高管晴雨简报(.html)已下载!', '#fde047', 'celebrate');
              say(r?.message || '🖼️ 已生成并下载单文件离线直开的【高管一页纸晴雨简报 (.html)】！双击即可在浏览器打开汇报～');
            } else {
              say('📄 点面板里的【🖼️ 一键下载高管一页纸 HTML】即可保存！');
            }
          },
        },
      ],
    });
  }

  // === 🏡 东门「部门 Skill 基地」与 11 部门独立花园串门 (`dept_home_garden`, `workshop_dept_gate`, `neighbor`) ===
  function bindDeptPillClicks(_containerEl, _onPicked) {
    // Pure walking neighbor visits: instant department switcher buttons are disabled by design.
  }

  function enterNeighborMapByWalkSafe(entity = {}, preferredDeptId = null) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    const targetDept = SIX_NEIGHBOR_DEPTS.find(d => d.id === preferredDeptId) || getActiveNeighborDeptMeta(entity);
    st.activeNeighborDeptId = targetDept.id;
    st.activeWorkshopDept = 'home';
    if (typeof ds.setActiveNeighborDept === 'function') {
      try { ds.setActiveNeighborDept(targetDept.id); } catch (_) {}
    }
    recordGardenDeptVisitSafe(targetDept.id);
    close('walk_into_neighbor_arch');
    playSfx('choice');
    emitVfxBurst(entity?.x ?? 0.74, entity?.y ?? 0.21, `🌸 步入【${targetDept.deptName}】花园!`, '#34d399', 'celebrate');

    if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
      global.DioramaEngine.switchScene('neighbor', { x: 0.245, y: 0.73, viaPortal: true });
    } else if (typeof ds.switchMap === 'function') {
      ds.switchMap('neighbor', { x: 0.245, y: 0.73, viaPortal: true });
    } else {
      st.currentMap = 'neighbor';
    }
    notifyWhisper(`🌸 已穿过鲜花拱门走入 ${targetDept.flag}【${targetDept.deptName}·${targetDept.gardenName}】！走⬅️左石桥/➡️右石桥逛相邻部门，走⬇️南门回自家基地～`);
    return true;
  }

  function triggerHarvestHomeGardenSafe(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return { ok: false };

    if (typeof ds.harvestHomeDeptGarden === 'function') {
      const r = ds.harvestHomeDeptGarden();
      if (r && r.ok !== false) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.5, '🧺 本部门 Skill 基地大丰收!', '#34d399', 'celebrate');
        return {
          ok: true,
          message: safeText(r?.message, '🧺 叮！已采收本部门 Skill 基地今日新鲜木头、绿叶与果子！'),
        };
      }
      return {
        ok: false,
        already: true,
        message: safeText(r?.message, '🌿 今天本部门 Skill 基地的花果木叶已经采收过啦，明天再来收新一茬吧～'),
      };
    }

    const todayKey = getSgtTodayInfoSafe().ymd;
    if (st.homeGardenHarvestDate === todayKey) {
      return {
        ok: false,
        already: true,
        message: '🌿 今天本部门 Skill 基地的花果木叶已经采收过啦，往右上角穿过鲜花拱门散步去兄弟部门花园看看吧～',
      };
    }
    st.homeGardenHarvestDate = todayKey;
    ds.updateMats({ wood: 2, leaf: 2, dew: 1 });
    ds.addPoints(5, 'home_garden');
    markDailyStep('work');
    ds.emit?.('workshop:homeGardenHarvested', { wood: 2, leaf: 2, dew: 1, points: 5 });
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.5, '🧺 本部门 Skill 基地采收 +2🪵 +2🍃 +1💧 +4✨!', '#34d399', 'celebrate');
    const msg = '🧺 采收啦！从本部门 Skill 基地摘下 🪵木头×2 + 🍃新鲜绿叶×2 + 💧晨露×1！';
    ds.setLiveLog?.(msg);
    return { ok: true, message: msg };
  }

  function openHomeGardenDialogue(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    markDailyStep('work');
    const passport = getGardenPassportSafe();

    const mountHomeGarden = (slotEl) => {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.mountHomeGardenSlot === 'function') {
        global.DioramaEconomy.mountHomeGardenSlot(slotEl, Object.assign({
          entity,
          deptId: 'home',
        }, extraOpts));
        return;
      }

      const renderFallbackHomeGarden = () => {
        const curPts = Math.max(0, Math.floor(st.points || 0));
        const todayKey = getSgtTodayInfoSafe().ymd;
        const canHarvestByDs = typeof ds.canHarvestHomeDeptGarden === 'function'
          ? Boolean(ds.canHarvestHomeDeptGarden())
          : (st.homeGardenHarvestDate !== todayKey);
        const curPass = getGardenPassportSafe();

        slotEl.innerHTML = `
          <div class="rpg-slot-card" style="margin-bottom:7px;border-color:rgba(52,211,153,0.58)">
            <div class="rpg-slot-row">
              <b>🌱 本部门 Skill 基地 · 每日花果木叶篮</b>
              <div style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap">
                <span data-econ-starlight-live="1" style="display:inline-flex;align-items:center;gap:4px;padding:2px 9px;border-radius:999px;background:#3b2606;border:1px solid #f59e0b;color:#fef08a;font-size:11.5px;font-weight:800;white-space:nowrap">✦ 当前星光：${curPts} ✨</span>
                <span class="tag ${canHarvestByDs ? 'amber' : 'emerald'}">${canHarvestByDs ? '🎁 今日待采收' : '✅ 今日已采收'}</span>
              </div>
            </div>
            <div class="sec-sub" style="margin:4px 0 6px">自家部门菜畦每天稳定结出新鲜木头、绿叶与晨露，可在旁边 16 块木框田地盖房、种上传作品，或找游走商人老墨换紫水晶！</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn sm ${canHarvestByDs ? 'amber' : 'emerald'}" id="rpg-harvest-home-btn" ${canHarvestByDs ? '' : 'disabled'}>
                ${canHarvestByDs ? '🧺 一键采收本组今日花果 (+2🪵 +2🍃 +1💧)' : '🌿 今日花果已入袋（明早刷新）'}
              </button>
              <button type="button" class="btn sm primary" id="rpg-home-go-merchant">🐪 找游走商人老墨</button>
            </div>
          </div>
          <div class="rpg-slot-card">
            <div class="rpg-slot-row" style="margin-bottom:6px">
              <b>🛂 11 部门串门集章册（已盖章 ${curPass.visitedCount}/6）</b>
              ${curPass.canClaim
                ? `<button type="button" class="btn xs amber" id="rpg-home-claim-pass">🎁 领串门集章礼盒 (+40✨ + 1💎)</button>`
                : `<span class="tag emerald">🌸 右上角鲜花拱门或按 [M] 直达</span>`}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px">
              ${SIX_NEIGHBOR_DEPTS.map(d => {
                const stamped = curPass.visitedSet.has(d.id);
                return `
                  <span class="tag ${stamped ? 'emerald' : ''}">
                    ${esc(d.shortLabel)}${stamped ? ' ✓已逛' : ' · 待散步'}
                  </span>
                `;
              }).join('')}
            </div>
            <div class="sec-sub">🚶 串门指引：往基地右上角走入【🌸 鲜花拱门】或按 [M] 导览地图，即可逛遍 11 部门 Skill 基地！</div>
          </div>
        `;

        const hBtn = slotEl.querySelector('#rpg-harvest-home-btn');
        if (hBtn) {
          hBtn.addEventListener('click', () => {
            const res = triggerHarvestHomeGardenSafe(entity);
            if (res?.message) say(res.message);
            renderFallbackHomeGarden();
          });
        }
        const mBtn = slotEl.querySelector('#rpg-home-go-merchant');
        if (mBtn) {
          mBtn.addEventListener('click', () => openWanderingMerchantDialogue(entity));
        }
        const pBtn = slotEl.querySelector('#rpg-home-claim-pass');
        if (pBtn) {
          pBtn.addEventListener('click', () => {
            const r = claimGardenPassportSafe(entity);
            if (r?.message) say(r.message);
            renderFallbackHomeGarden();
          });
        }
      };

      renderFallbackHomeGarden();
    };

    open({
      id: entity?.id || 'dept_home_garden',
      entity,
      mood: 'emerald',
      speaker: '🌱 本部门 Skill 基地',
      titleBadge: `🪵${st.mats.wood} 🍃${st.mats.leaf} 💧${st.mats.dew} · 🛂集章 ${passport.visitedCount}/6`,
      portrait: 'sprites/prop_teaplot.webp',
      lines: [
        '「🌿 本部门 Skill 基地长势喜人！每天都能免费收一篮本组新鲜木头、绿叶与果露；想去兄弟部门串门时，往右上角穿过鲜花拱门散步过去就好啦～」',
      ],
      mountCallback: mountHomeGarden,
      choices: [
        {
          key: '1',
          label: '🧺 采收本部门 Skill 基地今日收成',
          variant: 'amber',
          action: () => {
            const res = triggerHarvestHomeGardenSafe(entity);
            openHomeGardenDialogue(entity, extraOpts);
            if (res?.message) say(res.message);
          },
        },
        {
          key: '2',
          label: '🐪 找游走商人老墨',
          variant: 'magic',
          action: () => openWanderingMerchantDialogue(entity),
        },
      ],
    });
  }

  function openWorkshopDeptGateDialogue(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    // Walking into the flower archway from `workshop` (or any non-neighbor map) directly switches to `neighbor` without any 6-dept popup!
    if (st.currentMap !== 'neighbor' && !extraOpts.signpostOnly) {
      return enterNeighborMapByWalkSafe(entity, entity?.deptId || null);
    }

    return openNeighborSignpostDialogue(entity);
  }

  function openNeighborSignpostDialogue(entity = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;

    const curDept = getActiveNeighborDeptMeta(entity);
    const prevDept = SIX_NEIGHBOR_DEPTS.find(d => d.id === curDept.prev) || SIX_NEIGHBOR_DEPTS[0];
    const nextDept = SIX_NEIGHBOR_DEPTS.find(d => d.id === curDept.next) || SIX_NEIGHBOR_DEPTS[0];
    const passport = getGardenPassportSafe();

    const mountSignpost = (slotEl) => {
      const curPass = getGardenPassportSafe();
      slotEl.innerHTML = `
        <div class="rpg-slot-card" style="margin-bottom:7px;border-color:rgba(251,191,36,0.55)">
          <div class="rpg-slot-row">
            <b>🪧 当前驻足：${curDept.flag}【${esc(curDept.deptName)} · ${esc(curDept.gardenName)}】</b>
            <span class="tag emerald">🛂 步行集章 ${curPass.visitedCount}/6</span>
          </div>
          <div class="sec-sub" style="margin-top:6px;line-height:1.55">
            ⬅️ <b>左石桥</b>：步行前往 ${prevDept.flag}【${esc(prevDept.deptName)}】<br/>
            ➡️ <b>右石桥</b>：步行前往 ${nextDept.flag}【${esc(nextDept.deptName)}】<br/>
            ⬇️ <b>南门花径</b>：步行返回【🏡 本部门 Skill 基地】
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${SIX_NEIGHBOR_DEPTS.map(d => {
            const stamped = curPass.visitedSet.has(d.id);
            const isHere = d.id === curDept.id;
            return `<span class="tag ${isHere ? 'amber' : (stamped ? 'emerald' : '')}">${esc(d.shortLabel)}${isHere ? ' 📍在此' : (stamped ? ' ✓' : '')}</span>`;
          }).join('')}
        </div>
      `;
    };

    const signChoices = [];
    if (passport.canClaim) {
      signChoices.push({
        key: '1',
        label: '🎁 领串门外交官礼盒 (+40✨)',
        variant: 'amber',
        action: () => {
          const r = claimGardenPassportSafe(entity);
          openNeighborSignpostDialogue(entity);
          if (r?.message) say(r.message);
        },
      });
    }

    return open({
      id: 'neighbor_signpost',
      entity,
      mood: curDept.mood || 'emerald',
      speaker: `🪧 ${curDept.deptName} · 园内木路牌`,
      titleBadge: `⬅️左桥${prevDept.shortLabel} · ➡️右桥${nextDept.shortLabel} · ⬇️南门回基地`,
      portrait: 'svg:signpost',
      lines: [
        `「欢迎漫步来到 ${curDept.flag}【${curDept.deptName}】的独立小花园！顺着脚下石板路走左石桥、右石桥就能去相邻部门串门，往南门走就能回自家基地啦～」`,
      ],
      mountCallback: mountSignpost,
      choices: signChoices,
    });
  }

  function openNeighborPlotDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const dept = getActiveNeighborDeptMeta(entity);
    if (!st.activeNeighborDeptId) st.activeNeighborDeptId = dept.id;
    recordGardenDeptVisitSafe(dept.id);
    const passport = getGardenPassportSafe();

    const mountNeighbor = (slotEl) => {
      if (global.DioramaEconomy && typeof global.DioramaEconomy.renderNeighborPanel === 'function') {
        global.DioramaEconomy.renderNeighborPanel(slotEl, { deptId: dept.id, neighborId: dept.id });
        return;
      }
      const curPassport = getGardenPassportSafe();
      slotEl.innerHTML = `
        ${renderDeptQuickSwitcherHtml(dept.id)}
        <div id="rpg-neighbor-econ-sub"></div>
      `;
      const subEl = slotEl.querySelector('#rpg-neighbor-econ-sub');
      if (!subEl) return;
      const passportBanner = curPassport.canClaim
        ? `<div class="rule-banner warn" style="margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
             <span>🛂 <b>跨区田园采风集章护照已集满 6/6！</b>快领你的采风好礼！</span>
             <button type="button" class="btn xs amber" data-claim-passport="1">🎁 领跨部采风礼盒 (+40✨ + 💎紫水晶×1)</button>
           </div>`
        : '';
      subEl.innerHTML = `
        ${passportBanner}
        <div class="rpg-slot-card">
          <div class="rpg-slot-row">
            <b>${dept.flag} 当前所在：【${esc(dept.deptName)}】的「${esc(dept.gardenName)}」</b>
            <span class="tag emerald">🛂 采风护照 ${curPassport.visitedCount}/6 · 特产 ${esc(dept.specialtyDesc)}</span>
          </div>
          <div class="rule-banner emerald" style="margin-top:6px">
            🦢 <b>串门采风与作品展台复用</b>：【${esc(dept.deptName)}】迎宾鹅「<b>${esc(dept.gooseName)}</b>」欢迎你！逛 11 部门展台集满 6 章可领 <b>+40✨ + 💎紫水晶×1</b>！
          </div>
        </div>
      `;
      const pBtn = subEl.querySelector('[data-claim-passport]');
      if (pBtn) {
        pBtn.addEventListener('click', () => {
          const r = claimGardenPassportSafe(entity);
          if (r?.message) say(r.message);
          openNeighborPlotDialogue(entity);
        });
      }
    };

    const plotChoices = [
      {
        key: '1',
        label: '👕 穿本园应援服',
        variant: 'magic',
        action: () => triggerEquipDeptOutfit(dept.id, entity),
      },
      {
        key: '2',
        label: '📚 复用本园实战秘籍',
        variant: 'emerald',
        action: () => openNeighborDistillerDialogue(entity),
      },
    ];
    if (passport.canClaim) {
      plotChoices.push({
        key: '3',
        label: '🛂 领采风礼盒 (+40✨)',
        variant: 'amber',
        action: () => {
          const r = claimGardenPassportSafe(entity);
          if (r?.message) say(r.message);
          openNeighborPlotDialogue(entity);
        },
      });
    } else if (getDeptHonorStatusSafe(dept.id).canClaim) {
      plotChoices.push({
        key: '3',
        label: '🎖️ 领荣誉谢礼 (+25✨)',
        variant: 'amber',
        action: () => {
          const r = claimDeptHonorGiftSafe(dept.id, entity);
          if (r?.message) say(r.message);
          openNeighborPlotDialogue(entity);
        },
      });
    }

    open({
      id: `neighbor_${dept.id}`,
      entity,
      mood: dept.mood || 'emerald',
      speaker: `${dept.flag} ${dept.deptName} · ${dept.gardenName}`,
      titleBadge: `🦢 迎宾鹅「${dept.gooseName}」 · 🛂${passport.visitedCount}/6`,
      portrait: 'svg:goose',
      lines: [dept.gooseLine],
      mountCallback: mountNeighbor,
      choices: plotChoices,
    });
  }

  const DEPT_OUTFIT_FALLBACKS = {
    dept_search: { outfitId: 'fit_003', name: '红蓝格子幸运战袍' },
    dept_agent: { outfitId: 'fit_037', name: '鱼尾狮海风花衬衫' },
    dept_growth: { outfitId: 'fit_015', name: '街头落日渐变潮T' },
    dept_multimodal: { outfitId: 'fit_055', name: '星辰守望大法师袍' },
    dept_sg_local: { outfitId: 'fit_047', name: '斑兰绿戚风甜心装' },
    dept_infra: { outfitId: 'fit_002', name: '极客防风冲锋衣' },
  };

  function triggerEquipDeptOutfit(deptId, entity, opts = {}) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    const deptMeta = SIX_NEIGHBOR_DEPTS.find(d => d.id === deptId) || getActiveNeighborDeptMeta(entity);
    if (dw && typeof dw.equipDeptSignatureOutfit === 'function') {
      const r = dw.equipDeptSignatureOutfit(deptMeta.id);
      playSfx('coin');
      const wornName = safeText(r?.outfit?.name || r?.outfitName || r?.name, `${deptMeta.deptName}应援潮搭`);
      const msg = safeText(r?.message, `👕 唰！已换上${deptMeta.flag}【${deptMeta.deptName}】代表应援战袍《${wornName}》，穿着本园潮搭串门超有排面！`);
      if (!opts.deferSay) say(msg);
      return { ok: true, outfitName: wornName, message: msg };
    }
    const fb = DEPT_OUTFIT_FALLBACKS[deptMeta.id] || DEPT_OUTFIT_FALLBACKS.dept_agent;
    if (dw && typeof dw.equipOutfit === 'function') {
      try { dw.equipOutfit(fb.outfitId); } catch (_) {}
    } else if (st) {
      if (!st.wardrobe) st.wardrobe = {};
      st.wardrobe.equippedOutfitId = fb.outfitId;
      st.wardrobe.equippedName = fb.name;
      ds?.emit('wardrobe:changed', { outfitId: fb.outfitId, name: fb.name });
    }
    playSfx('coin');
    ds?.emit('wardrobe:deptOutfitEquipped', {
      deptId: deptMeta.id,
      deptName: deptMeta.deptName,
      outfitId: fb.outfitId,
      outfitName: fb.name,
    });
    const msg = `👕 唰！已一键换上${deptMeta.flag}【${deptMeta.deptName}】主题应援潮服《${fb.name}》！`;
    if (!opts.deferSay) say(msg);
    return { ok: true, outfitName: fb.name, message: msg };
  }

  function openNeighborDistillerDialogue(entity, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const dept = getActiveNeighborDeptMeta(entity);
    recordGardenDeptVisitSafe(dept.id);
    let viewAllEighteen = Boolean(extraOpts.showAll);

    const mountDistiller = (slotEl) => {
      const renderPlaybooks = () => {
        const copiedTotal = EIGHTEEN_DEPT_PLAYBOOKS.filter(p => isPlaybookCopiedSafe(p.id)).length;
        const honorInfo = getDeptHonorStatusSafe(dept.id);
        const badgeEl = document.getElementById('oasis-rpg-badge');
        if (badgeEl && String(activeSpec?.id || '').startsWith('neighbor_distiller_')) {
          badgeEl.textContent = `全岛 18 套 · 已收 ${copiedTotal}/18 · 首抄 +15✨`;
        }
        const activeList = viewAllEighteen
          ? EIGHTEEN_DEPT_PLAYBOOKS
          : EIGHTEEN_DEPT_PLAYBOOKS.filter(p => p.deptId === dept.id);

        const honorBannerHtml = honorInfo.canClaim
          ? `<div class="rule-banner warn" style="margin-bottom:7px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
               <span>🎖️ <b>恭喜收齐【${esc(dept.deptName)}】3/3 套镇园秘籍！</b>看门鹅「${esc(dept.gooseName)}」备好了荣誉谢礼！</span>
               <button type="button" class="btn xs amber" data-claim-honor="${esc(dept.id)}">🎖️ 领看门鹅荣誉园友谢礼 (+25✨ + 稀有材料)</button>
             </div>`
          : honorInfo.honored
            ? `<div class="rule-banner emerald" style="margin-bottom:7px">🎖️ 已获颁【${esc(dept.deptName)} · 荣誉园友】金鹅勋章（本园 3/3 套秘籍已全收齐）！</div>`
            : '';

        slotEl.innerHTML = `
          ${honorBannerHtml}
          <div class="rpg-dept-pill-bar">
            <span style="font-size:11px;color:#fde68a;font-weight:800">📚 镇园秘籍馆（已收 ${copiedTotal}/18 · 本园 ${honorInfo.copiedInDept}/3）：</span>
            <button type="button" class="rpg-dept-pill ${!viewAllEighteen ? 'active' : ''}" data-pb-cur="1">
              ${esc(dept.shortLabel)} 本园 (${honorInfo.copiedInDept}/3)
            </button>
            <button type="button" class="rpg-dept-pill ${viewAllEighteen ? 'active' : ''}" data-pb-all="1">
              🌟 全岛 18 套目录
            </button>
            <button type="button" class="rpg-dept-pill" data-equip-dept-outfit="${esc(dept.id)}" style="border-color:rgba(244,114,182,0.55);color:#fbcfe8">
              👕 换上本园应援潮服
            </button>
          </div>
          <div class="rpg-mini-grid" style="grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">
            ${activeList.map((pb, idx) => {
              const isCopied = isPlaybookCopiedSafe(pb.id);
              return `
                <div class="rpg-slot-card" style="${isCopied ? 'border-color:rgba(52,211,153,0.65);background:rgba(12,38,32,0.52)' : 'border-color:rgba(56,189,248,0.45)'}">
                  <div class="rpg-slot-row">
                    <b>${pb.flag} ${viewAllEighteen ? `[${esc(pb.deptName)}] ` : `秘籍${idx + 1} · `}${esc(pb.title)}</b>
                    <span class="tag ${isCopied ? 'emerald' : 'amber'}">${esc(pb.scene)}</span>
                  </div>
                  <div class="sec-sub" style="margin:4px 0 6px;color:#e0f2fe">${esc(pb.body)}</div>
                  <button type="button" class="btn xs ${isCopied ? 'emerald' : 'amber'}" data-copy-pb="${esc(pb.id)}">
                    ${isCopied ? '✅ 已收入星标夹（点此再复制）' : '⭐ 一键抄回工位星标夹 (+15✨)'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>
        `;

        const curBtn = slotEl.querySelector('[data-pb-cur]');
        if (curBtn) {
          curBtn.addEventListener('click', () => {
            viewAllEighteen = false;
            renderPlaybooks();
          });
        }
        const allBtn = slotEl.querySelector('[data-pb-all]');
        if (allBtn) {
          allBtn.addEventListener('click', () => {
            viewAllEighteen = !viewAllEighteen;
            renderPlaybooks();
          });
        }
        const outfitBtn = slotEl.querySelector('[data-equip-dept-outfit]');
        if (outfitBtn) {
          outfitBtn.addEventListener('click', () => {
            const dId = outfitBtn.getAttribute('data-equip-dept-outfit');
            triggerEquipDeptOutfit(dId, entity);
          });
        }
        const honorBtn = slotEl.querySelector('[data-claim-honor]');
        if (honorBtn) {
          honorBtn.addEventListener('click', () => {
            const dId = honorBtn.getAttribute('data-claim-honor');
            const r = claimDeptHonorGiftSafe(dId, entity);
            if (r && r.message) say(r.message);
            renderPlaybooks();
          });
        }
        slotEl.querySelectorAll('[data-copy-pb]').forEach(btn => {
          btn.addEventListener('click', () => {
            const pbId = btn.getAttribute('data-copy-pb');
            const res = copyDeptPlaybookSafe(pbId, entity);
            if (res && res.message) say(res.message);
            renderPlaybooks();
          });
        });
      };

      renderPlaybooks();
    };

    const copiedNow = EIGHTEEN_DEPT_PLAYBOOKS.filter(p => isPlaybookCopiedSafe(p.id)).length;

    open({
      id: `neighbor_distiller_${dept.id}`,
      entity,
      mood: 'cyan',
      speaker: `📚 ${dept.deptName} · 镇园秘籍机`,
      titleBadge: `全岛 18 套 · 已收 ${copiedNow}/18 · 首抄 +15✨`,
      portrait: 'sprites/prop_aicollector.webp',
      lines: [
        `「${dept.flag}【${dept.deptName}】公开了 3 套实战救急秘籍（全岛共 18 套）！在下方点一下即可抄进 D-08 星标夹，首抄奖 +15✨！」`,
      ],
      mountCallback: mountDistiller,
      choices: [
        {
          key: '1',
          label: viewAllEighteen ? '🔎 只看本园 3 套' : '🌟 全部 18 套目录',
          variant: 'amber',
          action: () => openNeighborDistillerDialogue(entity, { showAll: !viewAllEighteen }),
        },
        {
          key: '2',
          label: '🧺 回本园花果箱',
          variant: 'emerald',
          action: () => openNeighborPlotDialogue(entity),
        },
      ],
    });
  }

  const DEPT_BLESSING_PRESETS = {
    dept_search: ['🚀 祝搜索组发版毫秒级丝滑稳过！', '🍀 查询零超时，今晚全组准点收工！', '☕ 送壶南洋热茶，检索越跑越快！'],
    dept_agent: ['🤖 祝智能体组工作流一遍跑通！', '🌏 跨国联调顺风顺水，准点合电脑！', '🧋 请喝少甜冰拉茶，灵感源源不断！'],
    dept_growth: ['📈 祝商业化组活动上线开门红！', '🎯 预算稳稳达标，周末安心休假！', '🍊 送篮金桔好运，合作一路绿灯！'],
    dept_multimodal: ['🎨 祝多模态组训练一次收敛出美图！', '✨ 算力充沛不排队，下班吃顿好的！', '🌸 愿你们每天都有好心情与好灵感！'],
    dept_sg_local: ['🇸🇬 祝狮城组公假愉快、晚7点准时歇息！', '🌴 斑兰茶香伴顺风，签证手续秒批！', '🥥 送杯冰椰水，跨海协作超默契！'],
    dept_infra: ['🛡️ 祝云原生组千日零故障稳如泰山！', '🌲 专线丝滑不抖动，周末绝不响警报！', '🍵 敬基建守护神一杯热茶，辛苦啦！'],
  };

  function openNeighborNoteBoardDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const dept = getActiveNeighborDeptMeta(entity);
    const blessings = DEPT_BLESSING_PRESETS[dept.id] || DEPT_BLESSING_PRESETS.dept_agent;

    const mountNotes = (slotEl) => {
      const renderNoteList = () => {
        const fresh = getActiveNeighborDeptMeta(entity);
        const listEl = slotEl.querySelector('#rpg-garden-notes-list');
        if (!listEl) return;
        listEl.innerHTML = fresh.allNotes.map(n => `
          <div class="rpg-fmsg them" style="max-width:100%">📌 ${esc(n)}</div>
        `).join('');
        listEl.scrollTop = listEl.scrollHeight;
      };

      slotEl.innerHTML = `
        ${renderDeptQuickSwitcherHtml(dept.id)}
        <div class="rpg-chip-row" style="margin:0 0 6px">
          <span style="font-size:11px;color:#fde68a;font-weight:800">🎁 一键挂跨组加油卡（首挂+10✨）：</span>
          ${blessings.map(b => `
            <button type="button" class="rpg-topic-chip" data-bless-note="${esc(b)}">${esc(b)}</button>
          `).join('')}
        </div>
        <div class="rpg-friend-chat-box" id="rpg-garden-notes-list" style="max-height:88px;margin-bottom:7px"></div>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="text" class="inp" id="rpg-garden-note-inp" style="flex:1" maxlength="140" autocomplete="off"
            placeholder="在【${esc(dept.deptName)}】木牌留句串门招呼（回车发送得 +5✨）..." />
          <button type="button" class="btn sm amber" id="rpg-garden-note-send">📌 贴上木牌</button>
        </div>
      `;

      bindDeptPillClicks(slotEl, (nextDept) => {
        openNeighborNoteBoardDialogue(Object.assign({}, entity, { deptId: nextDept.id }));
      });
      renderNoteList();

      const submitNoteOrBlessing = (rawTxt, isBlessing = false) => {
        const txt = String(rawTxt || '').trim();
        if (!txt) return;
        if (!st.neighborBoardNotes || typeof st.neighborBoardNotes !== 'object') st.neighborBoardNotes = {};
        if (!Array.isArray(st.neighborBoardNotes[dept.id])) st.neighborBoardNotes[dept.id] = [];
        st.neighborBoardNotes[dept.id].push(`${st.anonId || '串门同事'}：${txt}`);

        let bonusPts = 0;
        if (isBlessing && typeof ds.claimDailyGardenBlessingBonus === 'function') {
          const br = ds.claimDailyGardenBlessingBonus(dept.id);
          if (br && br.ok) bonusPts = Number(br.bonusPts || br.bonus || br.points || 10);
        } else if (isBlessing) {
          const todayKey = getSgtTodayInfoSafe().ymd;
          if (st._gardenBlessingDate !== todayKey) {
            st._gardenBlessingDate = todayKey;
            ds.addPoints(10, 'garden_blessing');
            bonusPts = 10;
          }
        } else if (typeof ds.postNeighborNote === 'function') {
          try { ds.postNeighborNote(dept.id, txt); bonusPts = 5; } catch (_) {}
        } else {
          ds.addPoints(5, 'challenge');
          if (typeof ds.addDeptCoopProgress === 'function') {
            try { ds.addDeptCoopProgress(15, dept.id, 'note'); } catch (_) {}
          }
          bonusPts = 5;
        }
        playSfx('coin');
        emitVfxBurst(entity?.x, entity?.y, bonusPts > 0 ? `🎁 跨组加油卡 +${bonusPts}✨!` : '🎁 跨组加油卡已挂好!', '#fde68a', 'celebrate');
        renderNoteList();
        say(bonusPts > 0
          ? `「🎁 跨组加油木牌已挂上【${dept.deptName} · ${dept.gardenName}】，收获 +${bonusPts}✨ 串门互动礼！」`
          : `「🎁 加油木牌已稳稳挂在【${dept.deptName}】园口啦（今日首挂 +10✨ 已领过）～」`);
      };

      slotEl.querySelectorAll('[data-bless-note]').forEach(chip => {
        chip.addEventListener('click', () => submitNoteOrBlessing(chip.getAttribute('data-bless-note'), true));
      });

      const inp = slotEl.querySelector('#rpg-garden-note-inp');
      const btn = slotEl.querySelector('#rpg-garden-note-send');
      const postNote = () => {
        const txt = String(inp?.value || '').trim();
        if (!txt) return;
        inp.value = '';
        submitNoteOrBlessing(txt, false);
      };
      if (btn) btn.addEventListener('click', postNote);
      if (inp) {
        inp.addEventListener('keydown', ev => {
          if ((ev.key === 'Enter' || ev.code === 'NumpadEnter') && !ev.isComposing && ev.keyCode !== 229) {
            ev.preventDefault();
            ev.stopPropagation();
            postNote();
          }
        });
      }
    };

    open({
      id: `neighbor_notes_${dept.id}`,
      entity,
      mood: dept.mood || 'amber',
      speaker: `📝 ${dept.deptName} · 护园留言牌`,
      titleBadge: `${dept.gardenName} · 串门留言簿`,
      portrait: 'svg:signpost',
      lines: [
        `「木牌上贴满了 ${dept.flag}【${dept.deptName}】同事们的日常便签，点祈福气泡或写张小纸条打个招呼吧～」`,
      ],
      mountCallback: mountNotes,
      choices: [
        {
          key: '1',
          label: '🧺 回本园花果箱',
          variant: 'emerald',
          action: () => openNeighborPlotDialogue(entity),
        },
        {
          key: '2',
          label: '🪧 查看步行路牌',
          variant: 'amber',
          action: () => openNeighborSignpostDialogue(entity),
        },
      ],
    });
  }

  // === 🪞 随身百变衣橱 & New Pizza Team 3-Role + 团队IM状态 (`openSelfAvatarWardrobe` · 原地秒开零切图) ===
  function mountWardrobeOrFallback(slotEl, opts = {}) {
    const dw = getWardrobeApi();
    if (dw && typeof dw.renderWardrobePanel === 'function') {
      dw.renderWardrobePanel(slotEl, opts);
      return;
    }

    // Resilient standalone smooth wardrobe fallback if `wardrobe_system.js` is still loading
    const st = getState();
    let activeCat = opts.category && opts.category !== 'all' ? opts.category : 'casual';

    const renderFb = () => {
      const wInfo = getWardrobeSummarySafe();
      slotEl.innerHTML = `
        <div class="rpg-dept-pill-bar">
          ${WARDROBE_SERIES_META.map(s => `
            <button type="button" class="rpg-dept-pill ${s.key === activeCat ? 'active' : ''}" data-wcat="${esc(s.key)}">
              ${s.icon} ${esc(s.title)} (${esc(s.range)})
            </button>
          `).join('')}
        </div>
        <div class="rpg-mini-grid">
          ${FALLBACK_SAMPLE_OUTFITS.filter(o => activeCat === 'all' || o.category === activeCat || FALLBACK_SAMPLE_OUTFITS.filter(x => x.category === activeCat).length === 0).map(o => {
            const worn = wInfo.equippedId === o.id || wInfo.equippedName === o.name;
            return `
              <div class="rpg-slot-card" style="${worn ? 'border-color:rgba(244,114,182,0.8);background:rgba(83,28,60,0.38)' : ''}">
                <div class="rpg-slot-row">
                  <b>${esc(o.code)} ${esc(o.name)}</b>
                  <button type="button" class="btn xs ${worn ? 'amber' : 'primary'}" data-equip-fb="${esc(o.id)}" data-equip-name="${esc(o.name)}">
                    ${worn ? '✨ 正在穿' : '👗 立即换上'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      slotEl.querySelectorAll('[data-wcat]').forEach(b => {
        b.addEventListener('click', () => {
          activeCat = b.getAttribute('data-wcat');
          renderFb();
        });
      });
      slotEl.querySelectorAll('[data-equip-fb]').forEach(b => {
        b.addEventListener('click', () => {
          const oid = b.getAttribute('data-equip-fb');
          const oname = b.getAttribute('data-equip-name');
          if (st) {
            if (!st.wardrobe) st.wardrobe = {};
            st.wardrobe.equippedOutfitId = oid;
            st.wardrobe.equippedName = oname;
          }
          getDS()?.emit('wardrobe:changed', { outfitId: oid, name: oname });
          playSfx('coin');
          emitVfxBurst(0.5, 0.49, `👗 已换上【${oname}】!`, '#f472b6', 'celebrate');
          say(`✨ 魔镜星光一闪！你已原地换上圆润合身的【${oname}】，走路或坐工位敲电脑都会实时穿在身上哟！`);
          renderFb();
        });
      });
    };
    renderFb();
  }

  function triggerWardrobeRandomEquip(entity) {
    const dw = getWardrobeApi();
    const ds = getDS();
    if (dw && typeof dw.equipRandomOutfit === 'function') {
      const res = dw.equipRandomOutfit();
      const pickedName = safeText(res?.outfit?.name || res?.name, getWardrobeSummarySafe().equippedName);
      playSfx('dress');
      emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎲 盲搭惊喜：${pickedName}!`, '#f472b6', 'celebrate');
      return pickedName;
    }
    const pick = FALLBACK_SAMPLE_OUTFITS[Math.floor(Math.random() * FALLBACK_SAMPLE_OUTFITS.length)];
    const st = getState();
    if (st) {
      if (!st.wardrobe) st.wardrobe = {};
      st.wardrobe.equippedOutfitId = pick.id;
      st.wardrobe.equippedName = pick.name;
    }
    ds?.emit('wardrobe:changed', { outfitId: pick.id, name: pick.name });
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎲 换上【${pick.name}】!`, '#f472b6', 'celebrate');
    return pick.name;
  }

  function triggerWardrobeDailyBonus(entity) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    if (dw && typeof dw.claimDailyThemeBonus === 'function') {
      const res = dw.claimDailyThemeBonus();
      if (res && res.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `✨ 今日穿搭津贴 +${res.bonus || 35}✨!`, '#fde047', 'celebrate');
        say(res.message || `🎉 太靓啦！你的穿搭完美契合今日主题，成功领到 +${res.bonus || 35}✨ 时尚津贴！`);
      } else {
        say(res?.message || '💡 先挑一件符合【今日穿搭主题】系列的衣服穿在身上（或者今天已经领过津贴啦）～');
      }
      return;
    }
    if (st && !st._ootdFallbackClaimed) {
      st._ootdFallbackClaimed = true;
      ds?.addPoints(35, 'challenge');
      playSfx('coin');
      emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, '✨ 今日穿搭津贴 +35✨!', '#fde047', 'celebrate');
      say('🎉 魔镜给你打了个满分！今日穿搭主题时尚津贴 +35✨ 已经揣进你兜里啦！');
    } else {
      say('✨ 今天的 +35✨ 穿搭津贴已经领到手啦，明天换个新主题再来领哟！');
    }
  }

  function triggerLookbookSnapshot(entity, opts = {}) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    if (dw) {
      let res = null;
      if (opts.partnerId && typeof dw.openDuoLookbookWith === 'function') {
        res = dw.openDuoLookbookWith(opts.partnerId, opts);
      } else if (typeof dw.exportOotdLookbookPng === 'function') {
        res = dw.exportOotdLookbookPng(opts);
      }
      if (res || typeof dw.exportOotdLookbookPng === 'function') {
        playSfx('camera');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, opts.partnerId ? '👯 咔嚓！双人实景旅拍已出片!' : '🏞️ 咔嚓！四大实景旅拍拍立得已出片!', '#fde047', 'celebrate');
        say(safeText(res?.message, '🏞️ 咔嚓！720×920 高清拍立得画报已就绪！支持一键切换【✨ 随身聚光台 / 🌸 水镜大树银杏花雨 / 🌅 海岬灯塔晚霞星海 / 🐪 东门驼铃暖金灯火】四大实景旅拍背景，还能拉好友、可可或小绿同框（每日首拍送 +20✨）！'));
        return;
      }
    }
    const todayKey = getSgtTodayInfoSafe().ymd;
    if (st && st._lastSnapshotDate !== todayKey) {
      st._lastSnapshotDate = todayKey;
      ds?.addPoints(20, 'challenge');
    }
    ds?.emit('wardrobe:snapshot', { x: entity?.x ?? 0.5, y: entity?.y ?? 0.49, partnerId: opts.partnerId || null, scene: opts.scene || 'stage' });
    playSfx('coin');
    emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, '📸 今日穿搭拍立得 +20✨!', '#fde047', 'celebrate');
    say('📸 咔嚓！四大世界实景旅拍聚光灯定格了你今天的穿搭美照，首拍奖励 +20✨ 已入账！');
  }

  function triggerWardrobeGacha(entity) {
    const dw = getWardrobeApi();
    const ds = getDS();
    if (dw && typeof dw.openGachaModal === 'function') {
      dw.openGachaModal();
      return;
    }
    if (dw && typeof dw.rollWardrobeGacha === 'function') {
      const res = dw.rollWardrobeGacha();
      if (res && res.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎰 扭蛋开出【${res.outfit?.name || '稀有新衣'}】!`, '#f472b6', 'celebrate');
        say(res.message || `🎰 叮铃铃！幸运扭蛋开出了未拥有新衣【${res.outfit?.name || '稀有潮服'}】！`);
      } else {
        say(res?.message || '💡 小院积分还差一点点（65✨ 再抽一次），去东门巡院收波积分吧！');
      }
      return;
    }
    if (ds && typeof ds.rollWardrobeGacha === 'function') {
      const res = ds.rollWardrobeGacha();
      if (res?.message) say(res.message);
    }
  }

  const LUCKY_COLOR_FALLBACKS = [
    { id: 'sky_blue', name: '晴空蓝', icon: '🩵', hex: '#38bdf8' },
    { id: 'peach_pink', name: '蜜桃粉', icon: '🩷', hex: '#f472b6' },
    { id: 'forest_green', name: '森系绿', icon: '🌿', hex: '#34d399' },
    { id: 'warm_gold', name: '暖阳金', icon: '💛', hex: '#fbbf24' },
    { id: 'starry_purple', name: '星夜紫', icon: '💜', hex: '#c084fc' },
    { id: 'cream_white', name: '奶油白', icon: '🤍', hex: '#fef3c7' },
  ];

  function getTodayLuckyColorSafe() {
    const dw = getWardrobeApi();
    if (dw && typeof dw.getTodayLuckyColor === 'function') {
      try {
        const lc = dw.getTodayLuckyColor();
        if (lc && (lc.name || lc.label)) {
          return {
            id: lc.id || lc.key || 'warm_gold',
            name: lc.name || lc.label || '暖阳金',
            icon: lc.icon || lc.emoji || '🎨',
            hex: lc.hex || lc.color || '#fbbf24',
          };
        }
      } catch (_) {}
    }
    const daySeed = getSgtTodayInfoSafe().daySeed;
    return LUCKY_COLOR_FALLBACKS[daySeed % LUCKY_COLOR_FALLBACKS.length];
  }

  function triggerLuckyColorEquip(entity, opts = {}) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const lucky = getTodayLuckyColorSafe();
    if (dw && typeof dw.equipRandomLuckyColorOutfit === 'function') {
      const res = dw.equipRandomLuckyColorOutfit();
      playSfx('coin');
      const wornName = res?.outfit?.name || res?.name || `${lucky.name}系潮服`;
      const msg = res?.message || `🎨 罗盘指针停在今日幸运色【${lucky.icon} ${lucky.name}】！已为你挑出同色系的【${wornName}】换上身啦！`;
      emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎨 幸运色【${lucky.name}】· 换上【${wornName}】!`, lucky.hex || '#fde047', 'celebrate');
      if (!opts.deferSay) say(msg);
      return { wornName, lucky, message: msg };
    }
    const fallbackName = triggerWardrobeRandomEquip(entity);
    const msg = `🎨 今日幸运色是【${lucky.icon} ${lucky.name}】！已为你换上清爽合衬的【${fallbackName}】！`;
    ds?.emit('wardrobe:luckyColorEquipped', { color: lucky, outfitName: fallbackName });
    if (!opts.deferSay) say(msg);
    return { wornName: fallbackName, lucky, message: msg };
  }

  function getDailyCommissionSafe() {
    const dw = getWardrobeApi();
    const st = getState();
    if (dw && typeof dw.getDailyCommission === 'function') {
      try {
        const cm = dw.getDailyCommission();
        if (cm && (cm.title || cm.name || cm.desc)) {
          return {
            title: cm.title || cm.name || '今日穿搭委托',
            desc: cm.desc || cm.hint || '换上指定风格或色系潮服即可交作业领奖',
            matched: Boolean(cm.matched || cm.isMatched || cm.canClaim),
            claimed: Boolean(cm.claimed || cm.claimedToday),
            bonusPts: Number(cm.bonusPts || cm.bonus || 30),
          };
        }
      } catch (_) {}
    }
    const lucky = getTodayLuckyColorSafe();
    const todayKey = getSgtTodayInfoSafe().ymd;
    return {
      title: `${lucky.name}清爽穿搭委托`,
      desc: `穿上任意【${lucky.name}】色系或今日主题潮服即可交作业`,
      matched: true,
      claimed: Boolean(st?.wardrobe?.commissionDate === todayKey),
      bonusPts: 30,
    };
  }

  function triggerSubmitDailyCommission(entity, opts = {}) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    if (dw && typeof dw.submitDailyCommission === 'function') {
      const res = dw.submitDailyCommission();
      if (res && res.ok) {
        playSfx('coin');
        emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎀 可可穿搭委托达成 +${res.bonusPts || res.bonus || 30}✨!`, '#f472b6', 'celebrate');
      } else {
        playSfx('choice');
      }
      const msg = res?.message || (res?.ok
        ? `🎀 满分交作业！可可给你盖上大红花，+${res?.bonusPts || 30}✨ 穿搭委托奖金到手啦！`
        : '💡 先按委托要求换上对应系列或色系的潮服（或者今天的 +30✨ 委托奖已经领过啦）～');
      if (!opts.deferSay) say(msg);
      return { ok: Boolean(res?.ok), message: msg };
    }
    let bonusPts = 0;
    if (ds && typeof ds.claimDailyWardrobeCommissionBonus === 'function') {
      const br = ds.claimDailyWardrobeCommissionBonus();
      if (br && br.ok) bonusPts = Number(br.bonusPts || br.bonus || 30);
    } else if (st) {
      const todayKey = getSgtTodayInfoSafe().ymd;
      if (!st.wardrobe) st.wardrobe = {};
      if (st.wardrobe.commissionDate !== todayKey) {
        st.wardrobe.commissionDate = todayKey;
        ds?.addPoints(30, 'wardrobe_commission');
        bonusPts = 30;
      }
    }
    if (bonusPts > 0) {
      playSfx('coin');
      ds?.emit('wardrobe:commissionCleared', { bonusPts });
      emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `🎀 可可穿搭委托 +${bonusPts}✨!`, '#f472b6', 'celebrate');
      const msg = `🎀 哇塞这身搭配绝啦！可可当场给你盖章通过，+${bonusPts}✨ 每日穿搭委托奖金已入袋！`;
      if (!opts.deferSay) say(msg);
      return { ok: true, message: msg };
    }
    const dupMsg = '🎀 今天的可可穿搭委托 +30✨ 奖金已经领到手啦，明天刷新新题目再来交作业哟！';
    if (!opts.deferSay) say(dupMsg);
    return { ok: false, already: true, message: dupMsg };
  }

  function triggerCopyLookCode(entity) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    if (dw && typeof dw.exportLookCode === 'function') {
      const r = dw.exportLookCode();
      const codeStr = typeof r === 'string'
        ? r
        : safeText(r?.code || r?.lookCode || r?.token, 'OASIS-LOOK-001');
      safeCopyText(codeStr);
      playSfx('coin');
      const msg = typeof r === 'object' && r?.message
        ? safeText(r.message)
        : `🔗 已复制你的专属潮搭分享口令【${codeStr}】！发进群里让好友粘贴秒穿同款（每日首用奖 +10✨）！`;
      say(msg);
      return { ok: true, code: codeStr, message: msg };
    }
    const eqId = String(st?.wardrobe?.equippedOutfitId || 'outfit_001').replace(/[^a-zA-Z0-9_-]/g, '');
    const codeStr = `OASIS-LOOK-${eqId.toUpperCase()}`;
    safeCopyText(codeStr);
    let bonusPts = 0;
    if (ds && typeof ds.claimDailyLookCodeBonus === 'function') {
      const br = ds.claimDailyLookCodeBonus();
      if (br && br.ok) bonusPts = Number(br.bonusPts || br.bonus || 10);
    }
    playSfx('coin');
    ds?.emit('wardrobe:lookCodeApplied', { code: codeStr });
    const msg = `🔗 已复制潮搭分享口令【${codeStr}】进剪贴板${bonusPts > 0 ? `（首用奖励 +${bonusPts}✨）` : ''}！发给同事粘贴即可秒穿同款～`;
    say(msg);
    return { ok: true, code: codeStr, message: msg };
  }

  function getFavoriteCountSafe() {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    if (dw && typeof dw.getFavoriteIds === 'function') {
      try {
        const ids = dw.getFavoriteIds();
        if (Array.isArray(ids)) return ids.length;
        if (ids && typeof ids.size === 'number') return ids.size;
      } catch (_) {}
    }
    if (ds && typeof ds.getFavoriteOutfits === 'function') {
      try {
        const list = ds.getFavoriteOutfits();
        if (Array.isArray(list)) return list.length;
      } catch (_) {}
    }
    const favs = st?.wardrobe?.favoriteIds;
    if (Array.isArray(favs)) return favs.length;
    if (favs && typeof favs === 'object') return Object.keys(favs).filter(k => favs[k]).length;
    return 0;
  }

  function triggerToggleFavoriteEquipped(entity, opts = {}) {
    const dw = getWardrobeApi();
    const ds = getDS();
    const st = getState();
    const wInfo = getWardrobeSummarySafe();
    const eqId = String(st?.wardrobe?.equippedOutfitId || 'outfit_001');
    let favorited = true;
    if (dw && typeof dw.toggleFavorite === 'function') {
      const r = dw.toggleFavorite(eqId);
      favorited = typeof r === 'boolean' ? r : Boolean(r?.favorited ?? r?.isFavorite ?? true);
    } else if (ds && typeof ds.toggleFavoriteOutfit === 'function') {
      const r = ds.toggleFavoriteOutfit(eqId);
      favorited = typeof r === 'boolean' ? r : Boolean(r?.favorited ?? r?.isFavorite ?? true);
    } else if (st) {
      if (!st.wardrobe) st.wardrobe = {};
      if (!Array.isArray(st.wardrobe.favoriteIds)) st.wardrobe.favoriteIds = [];
      const idx = st.wardrobe.favoriteIds.indexOf(eqId);
      if (idx >= 0) {
        st.wardrobe.favoriteIds.splice(idx, 1);
        favorited = false;
      } else {
        st.wardrobe.favoriteIds.push(eqId);
        favorited = true;
      }
    }
    playSfx('coin');
    const msg = favorited
      ? `❤️ 已把当前穿的【${wInfo.equippedName}】点亮红心收进你的【最爱潮服收藏夹】（点下方 ❤️最爱 筛选秒换常穿衣服）！`
      : `🤍 已把【${wInfo.equippedName}】移出红心最爱收藏夹～`;
    if (!opts.deferSay) say(msg);
    return { ok: true, favorited, outfitId: eqId, message: msg };
  }

  function openSelfAvatarWardrobe(entity = {}, extraOpts = {}) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return false;
    try { global.OasisHudUnlock?.unlock?.('wardrobe', '👗 随身换装'); } catch (_) {}

    const buildSelfBadge = () => {
      const wInfo = getWardrobeSummarySafe();
      const pizza = getPizzaRoleSafe();
      const tier = getOasisTierSafe();
      const sp = getAvatarSpeciesMetaSafe();
      const ruliu = getRuliuStatusSafe();
      const favCount = getFavoriteCountSafe();
      const nick = String(st?.anonId || '绿洲同事').trim();
      return `${nick} · ${sp.icon}${sp.name} · ${tier.tierBadge} · ${pizza.id} · ${ruliu.short} · ${wInfo.equippedCode} ${wInfo.equippedName} · ❤️${favCount}`;
    };

    let syncSelfNicknameRow = null;
    let unsubSelfWardrobe = null;
    if (ds && typeof ds.on === 'function') {
      const syncSelfBadge = () => {
        if (!isOpen() || activeSpec?.id !== 'self_avatar_wardrobe') return;
        const bEl = document.getElementById('oasis-rpg-badge');
        if (bEl) bEl.textContent = buildSelfBadge();
        if (typeof syncSelfNicknameRow === 'function') syncSelfNicknameRow();
      };
      const o1 = ds.on('wardrobe:changed', syncSelfBadge);
      const o2 = ds.on('role:changed', syncSelfBadge);
      const o3 = ds.on('presence:changed', syncSelfBadge);
      const o4 = ds.on('state:changed', syncSelfBadge);
      const o5 = ds.on('avatar:speciesChanged', syncSelfBadge);
      const o6 = ds.on('profile:nicknameChanged', syncSelfBadge);
      unsubSelfWardrobe = () => { o1(); o2(); o3(); o4(); o5(); o6(); };
    }

    const mountSelfWardrobeModal = (slotEl) => {
      slotEl.innerHTML = `
        <div id="rpg-self-nickname-bar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;margin-bottom:8px;border-radius:14px;background:#F4E4C1;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18">
          <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:210px">
            <span style="font-size:12.5px;font-weight:900;color:#1E1B18;white-space:nowrap">✏️ 改我的昵称：</span>
            <input type="text" class="inp" id="rpg-self-nickname-inp" maxlength="14"
              value="${esc(st.anonId || '')}"
              placeholder="输入 1~14 字可爱昵称（同屏队友实时可见）"
              style="flex:1;min-width:120px;padding:4px 9px;font-size:12px;height:28px" autocomplete="off" />
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
            <button type="button" class="btn xs amber" id="rpg-self-nickname-save">✅ 保存昵称</button>
            <button type="button" class="btn xs" id="rpg-self-nickname-auto" style="display:${st.customNicknameSet ? 'inline-flex' : 'none'}" title="恢复随萌宠形象自动切换的趣味称号">🎲 随萌宠称号</button>
          </div>
        </div>
        <div id="rpg-self-pizza-strip" class="rpg-dept-pill-bar" style="justify-content:space-between;gap:6px"></div>
        <div id="rpg-self-wardrobe-host"></div>
      `;
      const nickInp = slotEl.querySelector('#rpg-self-nickname-inp');
      const nickSaveBtn = slotEl.querySelector('#rpg-self-nickname-save');
      const nickAutoBtn = slotEl.querySelector('#rpg-self-nickname-auto');

      syncSelfNicknameRow = () => {
        if (!nickInp || document.activeElement === nickInp) return;
        nickInp.value = String(st.anonId || '');
        if (nickAutoBtn) {
          nickAutoBtn.style.display = st.customNicknameSet ? 'inline-flex' : 'none';
        }
      };

      const submitCustomNick = () => {
        if (!nickInp || typeof ds.setCustomNickname !== 'function') return;
        const res = ds.setCustomNickname(nickInp.value);
        if (res && res.ok) {
          playSfx('coin');
          emitVfxBurst(entity?.x ?? 0.5, entity?.y ?? 0.49, `✏️ 昵称：${res.anonId}`, '#fde047', 'sparkle');
          if (nickAutoBtn) nickAutoBtn.style.display = 'inline-flex';
          const bEl = document.getElementById('oasis-rpg-badge');
          if (bEl) bEl.textContent = buildSelfBadge();
          say(`「✨ 好听的新名字！你的绿洲昵称已改为【${res.anonId}】，同屏队友立刻就能看到啦～」`);
        } else {
          say('「💡 请输入 1～14 个字的昵称后再点保存哟～」');
        }
      };

      if (nickSaveBtn) nickSaveBtn.addEventListener('click', submitCustomNick);
      if (nickInp) {
        nickInp.addEventListener('keydown', ev => {
          if ((ev.key === 'Enter' || ev.code === 'NumpadEnter') && !ev.isComposing && ev.keyCode !== 229) {
            ev.preventDefault();
            ev.stopPropagation();
            submitCustomNick();
          }
        });
      }
      if (nickAutoBtn) {
        nickAutoBtn.addEventListener('click', () => {
          if (typeof ds.resetToAutoNickname !== 'function') return;
          const res = ds.resetToAutoNickname();
          if (res && res.ok) {
            playSfx('coin');
            if (nickInp) nickInp.value = res.anonId;
            nickAutoBtn.style.display = 'none';
            const bEl = document.getElementById('oasis-rpg-badge');
            if (bEl) bEl.textContent = buildSelfBadge();
            say(`「🐾 已恢复随萌宠自动变化的趣味称号：【${res.anonId}】！」`);
          }
        });
      }

      const stripEl = slotEl.querySelector('#rpg-self-pizza-strip');
      const wardrobeHost = slotEl.querySelector('#rpg-self-wardrobe-host');

      const renderPizzaRuliuStrip = () => {
        if (!stripEl) return;
        const curPizza = getPizzaRoleSafe();
        const curRuliu = getRuliuStatusSafe();
        const curTier = getOasisTierSafe();
        const curSp = getAvatarSpeciesMetaSafe();
        stripEl.innerHTML = `
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
            <span class="tag emerald" title="${esc(curTier.nextHint)}">${esc(curTier.tierBadge)} (${curTier.pct}%)</span>
            <button type="button" class="rpg-dept-pill" id="rpg-self-rand-species" title="一键随机切换 10 种可爱本体形象">
              ${esc(curSp.icon)} ${esc(curSp.name)} · 🎲换形象
            </button>
            <span style="font-size:11px;color:#fde68a;font-weight:800;margin-left:4px">🍕 角色：</span>
            ${PIZZA_ROLE_OPTIONS.map(r => `
              <button type="button" class="rpg-dept-pill ${curPizza.id === r.id ? 'active' : ''}" data-pizza-role="${esc(r.id)}" title="${esc(r.desc)}">
                ${r.icon} ${esc(r.id)}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
            <span style="font-size:11px;color:#a7f3d0;font-weight:800">💬 在线状态：</span>
            ${RULIU_STATUS_OPTIONS.map(s => `
              <button type="button" class="rpg-dept-pill ${curRuliu.id === s.id ? 'active' : ''}" data-ruliu-status="${esc(s.id)}">
                ${esc(s.label)}
              </button>
            `).join('')}
          </div>
        `;

        const spBtn = stripEl.querySelector('#rpg-self-rand-species');
        if (spBtn) {
          spBtn.addEventListener('click', () => {
            const picked = randomizeAvatarSpeciesSafe(entity);
            renderPizzaRuliuStrip();
            const bEl = document.getElementById('oasis-rpg-badge');
            if (bEl) bEl.textContent = buildSelfBadge();
            say(`「✨ 噗噜～你的可爱本体已切换为【${picked.icon} ${picked.name}】！」`);
          });
        }

        stripEl.querySelectorAll('[data-pizza-role]').forEach(btn => {
          btn.addEventListener('click', () => {
            const picked = setPizzaRoleSafe(btn.getAttribute('data-pizza-role'), entity);
            renderPizzaRuliuStrip();
            const bEl = document.getElementById('oasis-rpg-badge');
            if (bEl) bEl.textContent = buildSelfBadge();
            say(`「🍕 已切换你的团队角色为【${picked.icon} ${picked.label}】（${picked.desc}）！」`);
          });
        });

        stripEl.querySelectorAll('[data-ruliu-status]').forEach(btn => {
          btn.addEventListener('click', () => {
            const picked = setRuliuStatusSafe(btn.getAttribute('data-ruliu-status'), entity);
            renderPizzaRuliuStrip();
            const bEl = document.getElementById('oasis-rpg-badge');
            if (bEl) bEl.textContent = buildSelfBadge();
            say(`「💬 你的在线状态已切为【${picked.label}】，大厅头顶四色状态点即刻同步～」`);
          });
        });
      };

      const dw = getWardrobeApi();
      if (dw && typeof dw.mountSelfWardrobeSlot === 'function') {
        dw.mountSelfWardrobeSlot(wardrobeHost, Object.assign({
          mode: extraOpts.mode || 'self_avatar',
          category: extraOpts.category || 'all',
          filter: extraOpts.filter || undefined,
          tab: extraOpts.tab || 'sets',
        }, extraOpts));
      } else {
        mountWardrobeOrFallback(wardrobeHost, {
          mode: extraOpts.mode || 'self_avatar',
          category: extraOpts.category || 'all',
          filter: extraOpts.filter || undefined,
          tab: extraOpts.tab || 'sets',
        });
      }

      if (wardrobeHost && wardrobeHost.querySelector('[data-pizza-role]')) {
        if (stripEl) stripEl.style.display = 'none';
      } else {
        renderPizzaRuliuStrip();
      }
    };

    return open({
      id: 'self_avatar_wardrobe',
      entity,
      disableWalkClose: true,
      hideDefaultLeave: true,
      closeLabel: '✨ 穿好继续溜达 [Esc]',
      mood: 'rose',
      speaker: '👗 随身百变衣橱 · 萌宠变身与穿搭',
      titleBadge: buildSelfBadge(),
      portrait: 'svg:mirror',
      lines: [
        '「✨ 随身衣橱已在原地展开！自由试穿 108 套潮服、随机切换 10 种可爱本体形象、调整团队角色与四色在线状态～」',
      ],
      mountCallback: mountSelfWardrobeModal,
      onClose: () => { if (unsubSelfWardrobe) unsubSelfWardrobe(); },
      choices: [
        {
          key: '1',
          label: '🎲 随机潮搭',
          variant: 'amber',
          action: () => {
            const nm = triggerWardrobeRandomEquip(entity);
            openSelfAvatarWardrobe(entity, extraOpts);
            say(`✨ 魔镜星光一闪！已为你原地换上【${nm}】！`);
          },
        },
        {
          key: '2',
          label: '🐾 随机可爱形象',
          variant: 'emerald',
          action: () => {
            const sp = randomizeAvatarSpeciesSafe(entity);
            openSelfAvatarWardrobe(entity, extraOpts);
            say(`✨ 噗噜～已切换为超萌本体【${sp.icon} ${sp.name}】！`);
          },
        },
        {
          key: '3',
          label: '📸 旅拍拍立得',
          variant: 'magic',
          action: () => triggerLookbookSnapshot(entity),
        },
        {
          key: 'Esc',
          label: '✨ 穿好继续溜达 [Esc]',
          variant: 'emerald',
          isLeave: true,
          action: () => close('dressed_continue'),
        },
      ],
    });
  }

  function openWardrobeMirrorDialogue(entity, extraOpts = {}) {
    return openSelfAvatarWardrobe(entity, extraOpts);
  }

  function openWardrobeRackDialogue(entity, rackNumOverride) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const rawId = String(entity?.id || entity?.kind || '');
    const mNum = rawId.match(/(\d)/);
    const rackIdx = Number(rackNumOverride || entity?.rackIdx || (mNum ? mNum[1] : 1));
    const catFromEntity = entity?.category || null;
    const series = (catFromEntity && WARDROBE_SERIES_META.find(s => s.key === catFromEntity))
      || WARDROBE_SERIES_META[(Math.max(1, rackIdx) - 1) % WARDROBE_SERIES_META.length];

    open({
      id: `wardrobe_rack_${series.idx}`,
      entity,
      disableWalkClose: true,
      hideDefaultLeave: true,
      closeLabel: '✨ 穿好继续溜达 [Esc]',
      mood: series.idx % 2 === 0 ? 'violet' : 'amber',
      speaker: `${series.icon} ${series.title}衣架 (${series.range})`,
      titleBadge: '点击任意衣服即刻上身试穿',
      portrait: 'svg:rack',
      lines: [
        `「这排衣架挂着【${series.title}】系列（${series.desc}）！看中哪件点一下即刻换上，也能切换全部 6 大系列～」`,
      ],
      mountCallback: (slotEl) => mountWardrobeOrFallback(slotEl, {
        mode: 'rack',
        category: series.key,
        rackIdx: series.idx,
      }),
      choices: [
        {
          key: '1',
          label: '🎲 本架随机试穿',
          variant: 'amber',
          action: () => {
            const dw = getWardrobeApi();
            if (dw && typeof dw.equipRandomOutfit === 'function') {
              const r = dw.equipRandomOutfit({ category: series.key });
              const nm = r?.outfit?.name || r?.name || '新潮服';
              emitVfxBurst(entity?.x, entity?.y, `👗 换上【${nm}】!`, '#fbbf24', 'celebrate');
              openWardrobeRackDialogue(entity, series.idx);
              say(`✨ 哇！这身【${nm}】简直像专门为你量身定做的！`);
              return;
            }
            const nm = triggerWardrobeRandomEquip(entity);
            say(`✨ 已为你换上【${nm}】！`);
          },
        },
        {
          key: '2',
          label: '🪞 随身总衣橱',
          variant: 'magic',
          action: () => openSelfAvatarWardrobe(entity),
        },
        {
          key: 'Esc',
          label: '✨ 穿好继续溜达 [Esc]',
          variant: 'emerald',
          isLeave: true,
          action: () => close('rack_dressed_continue'),
        },
      ],
    });
  }

  function openWardrobeStylistDialogue(entity) {
    const ds = getDS();
    const st = getState();
    if (!ds || !st) return;

    const wInfo = getWardrobeSummarySafe();
    const dw = getWardrobeApi();
    const freeGacha = dw && typeof dw.hasFreeGachaToday === 'function' ? dw.hasFreeGachaToday() : true;
    const luckyColor = getTodayLuckyColorSafe();
    const commission = getDailyCommissionSafe();

    open({
      id: 'wardrobe_stylist',
      entity,
      disableWalkClose: true,
      hideDefaultLeave: true,
      closeLabel: '✨ 穿好继续溜达 [Esc]',
      mood: 'rose',
      speaker: '🐰 穿搭主理人 · 可可',
      titleBadge: `🎀 ${commission.title} · 🎨${luckyColor.name} · ${wInfo.unlockedCount}/${wInfo.totalCount}`,
      portrait: 'svg:stylist',
      lines: [
        `「嗨呀～我是主理人可可🐰！今日穿搭委托【🎀 ${commission.title}】（${commission.desc}，交作业 +30✨），也能试穿幸运色【${luckyColor.icon}${luckyColor.name}】、抽扭蛋或双人合拍！」`,
      ],
      mountCallback: (slotEl) => mountWardrobeOrFallback(slotEl, { mode: 'stylist', category: 'all' }),
      choices: [
        {
          key: '1',
          label: `🎀 交委托 (${commission.claimed ? '已领' : '+30✨'})`,
          variant: 'amber',
          action: () => {
            const r = triggerSubmitDailyCommission(entity, { deferSay: true });
            openWardrobeStylistDialogue(entity);
            say(r.message);
          },
        },
        {
          key: '2',
          label: `🎰 抽扭蛋 (${freeGacha ? '免费' : '65✨'})`,
          variant: 'amber',
          action: () => triggerWardrobeGacha(entity),
        },
        {
          key: '3',
          label: `🎨 试穿${luckyColor.name}`,
          variant: 'magic',
          action: () => {
            const r = triggerLuckyColorEquip(entity, { deferSay: true });
            openWardrobeStylistDialogue(entity);
            say(r.message);
          },
        },
        {
          key: '4',
          label: '📸 拉可可合拍',
          variant: 'amber',
          action: () => triggerLookbookSnapshot(entity, { partnerId: 'coco' }),
        },
        {
          key: '5',
          label: '🌟 领主题津贴',
          variant: 'emerald',
          action: () => triggerWardrobeDailyBonus(entity),
        },
        {
          key: 'Esc',
          label: '✨ 穿好继续溜达 [Esc]',
          variant: 'emerald',
          isLeave: true,
          action: () => close('stylist_dressed_continue'),
        },
      ],
    });
  }

  function openWardrobeDialogue(modeOrEntity = {}) {
    if (typeof modeOrEntity === 'string') {
      if (modeOrEntity === 'stylist') return openWardrobeStylistDialogue({ id: 'wardrobe_stylist', kind: 'wardrobe_stylist' });
      if (modeOrEntity.startsWith('rack')) return openWardrobeRackDialogue({ id: modeOrEntity, kind: modeOrEntity });
      return openSelfAvatarWardrobe({ id: 'self_avatar', kind: 'self_avatar' }, { mode: modeOrEntity });
    }
    return openSelfAvatarWardrobe(modeOrEntity);
  }

  // Universal Dispatcher for `scene_engine.js` & `ui-shell` (v21.0 6-Map Star Hub Architecture)
  function openForEntity(entity = {}, extraOpts = {}) {
    if (!entity || typeof entity !== 'object') return false;
    const rawKind = String(entity.kind || entity.type || entity.npcType || entity.id || '').toLowerCase();
    const rawId = String(entity.id || '').toLowerCase();
    const matchKind = (k) => rawKind === k || rawId === k;

    // 0. 🌐 实时联机真队友 (`live_peer` / `online_peer` -> `LiveCoop.openLivePeerInteractModal`)
    if (
      rawKind === 'live_peer' || rawKind === 'online_peer' || rawKind === 'live_friend' ||
      matchKind('live_peer') || matchKind('online_peer') ||
      (entity.peerId && entity.isLivePeer !== false)
    ) {
      const coop = global.OasisModules && global.OasisModules.LiveCoop;
      if (coop && typeof coop.openLivePeerInteractModal === 'function') {
        close('live_peer_interact');
        coop.openLivePeerInteractModal(entity);
        return true;
      }
    }
    if (rawKind === 'friends_directory' || rawKind === 'friends_modal') {
      openFriendsDirectoryDialogue(extraOpts);
      return true;
    }

    // 0A. 🏛️ 东北门 · 知识画廊 (`gallery_curator` / `gallery_frame`)
    if (
      rawKind === 'gallery_curator' || rawKind === 'gallery_frame' ||
      matchKind('gallery_curator') || matchKind('gallery_frame') ||
      rawKind === 'curator' || rawKind === 'knowledge_gallery' ||
      rawKind.startsWith('gallery_frame_') || rawKind.startsWith('exhibit_frame')
    ) {
      openGalleryCuratorDialogue(entity, extraOpts);
      return true;
    }

    // 0C. 🔥 自定义守护/助战 AI 宠物 (`custom_ai_pet` -> `openForgeDialogue` AI 宠物造物炼金炉)
    if (
      rawKind === 'custom_ai_pet' || matchKind('custom_ai_pet') ||
      rawKind === 'ai_pet' || rawKind === 'forged_pet' || rawKind === 'pet_forge' ||
      rawKind.startsWith('custom_pet')
    ) {
      openForgeDialogue(entity, Object.assign({ tab: 'ai_pet', mode: 'ai_pet' }, extraOpts));
      return true;
    }

    // 1. Instant Self-Avatar Wardrobe + New Pizza Team 3-Role + 团队IM状态 Overlay
    if (
      rawKind === 'self_avatar' || rawKind === 'player_self' || rawKind === 'wardrobe_mirror' ||
      matchKind('self_avatar') || matchKind('player_self') || matchKind('wardrobe_mirror') ||
      rawKind === 'fitting_mirror' || rawKind === 'magic_mirror' || rawKind === 'mirror' ||
      rawKind === 'wardrobe_stage' || rawKind === 'wardrobe_booth' ||
      rawKind.startsWith('fitting_booth') || rawKind.startsWith('fitting_room')
    ) {
      openSelfAvatarWardrobe(
        entity,
        rawKind.includes('booth') || rawKind.includes('room')
          ? Object.assign({ mode: 'custom', tab: 'custom' }, extraOpts)
          : extraOpts
      );
      return true;
    }

    if (
      rawKind === 'pet_guide' || rawKind === 'pet_corgi' || rawKind === 'pet_guide_xiaodu' ||
      rawKind === 'pet' || rawKind === 'corgi' || rawKind === 'xiaodu' || rawKind === 'guide_pet'
    ) {
      openPetGuideDialogue(entity);
      return true;
    }
    if (rawKind === 'daily_box' || rawKind === 'morning_box' || rawKind === 'blind_box' || rawKind === 'gift_box') {
      openDailyBoxDialogue(entity);
      return true;
    }
    if (rawKind === 'daily_goals' || rawKind === 'daily_tasks' || rawKind === 'daily') {
      openDailyGoalsDialogue(entity);
      return true;
    }
    if (rawKind === 'my_desk' || rawKind === 'player_desk' || rawKind === 'self_desk') {
      openMyDeskDialogue(entity, extraOpts);
      return true;
    }
    if (rawKind === 'coworker' || rawKind === 'colleague' || rawKind.startsWith('desk_')) {
      openCoworkerDialogue(entity, extraOpts);
      return true;
    }
    if (rawKind === 'palace_mall' || rawKind.startsWith('palace_') || rawKind === 'royal_mall' || rawKind === 'palace') {
      openPalaceMallDialogue(entity, extraOpts);
      return true;
    }
    if (rawKind === 'kopitiam_bar' || rawKind === 'kopitiam' || rawKind === 'barista' || rawKind === 'store' || rawKind === 'voucher_wallet') {
      openKopitiamBarDialogue(entity, rawKind === 'voucher_wallet' ? Object.assign({ tab: 'wallet' }, extraOpts) : extraOpts);
      return true;
    }
    if (rawKind === 'achievements' || rawKind === 'badges' || rawKind === 'badge_book') {
      openAchievementsDialogue(extraOpts);
      return true;
    }
    if (rawKind === 'holo_console' || rawKind === 'holo_table' || rawKind === 'strategy_table' || rawKind === 'crystal_table') {
      openHoloConsoleDialogue(entity, Object.assign({ tab: entity.tab || extraOpts.tab || 'overview' }, extraOpts));
      return true;
    }
    if (
      rawKind === 'leader_board' || rawKind === 'sanctuary_leader_board' ||
      matchKind('leader_board') || matchKind('sanctuary_leader_board') ||
      rawKind === 'sunlight_board' || rawKind === 'sunlight' ||
      rawKind === 'dept_announce' || rawKind === 'announce_board'
    ) {
      if (global.OASIS_MVP_MODE) {
        openWorldTreeDialogue({ initialTab: 'announce', privateMode: false, entity });
      } else {
        openSanctuaryLeaderBoard(entity, extraOpts.tab || 'replies');
      }
      return true;
    }
    if (rawKind === 'tier_guide' || rawKind === 'tier_progression_guide') {
      openTierProgressionGuide();
      return true;
    }
    if (
      rawKind === 'sanctuary_bp' || rawKind === 'tree_bp' || rawKind === 'bp_npc' ||
      rawKind === 'bp_keeper' || rawKind === 'hrbp_npc' || rawKind === 'sanctuary_hrbp' ||
      rawKind === 'world_tree_bp' || matchKind('sanctuary_bp') || matchKind('tree_bp')
    ) {
      openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, entity });
      return true;
    }
    if (rawKind === 'world_tree' || rawKind === 'sanctuary_tree' || rawKind === 'altar') {
      openWorldTreeDialogue({
        initialTab: extraOpts.initialTab || (extraOpts.focus === 'announce' || extraOpts.focus === 'sunlight' ? 'announce' : (extraOpts.focus === 'wall' ? 'wall' : 'compose')),
        privateMode: Boolean(extraOpts.privateMode || entity?.privateMode),
        entity,
      });
      return true;
    }
    if (rawKind === 'workshop_carpenter' || rawKind === 'carpenter' || rawKind === 'luban' || rawKind === 'workshop_guide') {
      openWorkshopCarpenterDialogue(entity);
      return true;
    }
    if (rawKind === 'pad' || rawKind.startsWith('pad_') || rawKind === 'friend_kiosk') {
      openWorkshopPadDialogue(entity);
      return true;
    }
    if (rawKind === 'alchemy_anvil' || rawKind === 'forge' || rawKind === 'anvil') {
      openForgeDialogue(entity, extraOpts);
      return true;
    }

    // 2. 🐪 跨部门游走商人 · 老墨 (`wandering_merchant` / `bazaar_merchant` / `bazaar_board` / `merchant`)
    if (
      rawKind === 'wandering_merchant' || rawKind === 'bazaar_merchant' || rawKind === 'bazaar_board' || rawKind === 'merchant' ||
      matchKind('wandering_merchant') || matchKind('bazaar_merchant') || matchKind('bazaar_board') || rawKind.startsWith('stall_')
    ) {
      openWanderingMerchantDialogue(
        entity,
        matchKind('bazaar_board') ? Object.assign({ tab: 'barter', mode: 'post' }, extraOpts) : extraOpts
      );
      return true;
    }

    // 3. 🏡 东门「部门 Skill 基地」新站点 (`dept_home_garden` & `workshop_dept_gate` & sibling `neighbor_plot` inside `workshop`)
    if (rawKind === 'dept_home_garden' || rawKind === 'home_garden' || matchKind('dept_home_garden') || matchKind('home_garden')) {
      openHomeGardenDialogue(entity, extraOpts);
      return true;
    }
    if (rawKind === 'neighbor_signpost' || rawKind === 'dept_signpost') {
      if (getState()?.currentMap === 'neighbor') {
        openNeighborSignpostDialogue(entity);
      } else {
        enterNeighborMapByWalkSafe(entity, entity?.deptId || null);
      }
      return true;
    }
    if (
      rawKind === 'workshop_dept_gate' || rawKind === 'dept_gate' ||
      matchKind('workshop_dept_gate') || matchKind('dept_gate') ||
      rawKind === 'dept_archway' || rawKind === 'dept_selector' || rawKind === 'neighbor_directory'
    ) {
      openWorkshopDeptGateDialogue(entity, extraOpts);
      return true;
    }

    if (rawKind === 'lighthouse_keeper' || rawKind === 'elder' || rawKind === 'tower_door' || rawKind === 'lighthouse_pod') {
      if (global.OASIS_MVP_MODE) {
        openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, entity });
      } else {
        openLighthouseKeeperDialogue(entity, extraOpts.track || null);
      }
      return true;
    }
    if (rawKind === 'astral_prism' || rawKind === 'prism_orb' || rawKind === 'crystal_ball' || rawKind === 'bp_console') {
      if (global.OASIS_MVP_MODE) {
        openWorldTreeDialogue({ initialTab: 'compose', privateMode: true, entity });
      } else {
        openAstralPrismDialogue(entity, extraOpts.tab || 'metrics');
      }
      return true;
    }

    if (rawKind.startsWith('wardrobe_rack') || rawKind.startsWith('clothing_rack') || rawKind.startsWith('rack_')) {
      openWardrobeRackDialogue(entity);
      return true;
    }
    if (rawKind === 'wardrobe_stylist' || rawKind === 'stylist' || rawKind === 'coco' || rawKind === 'npc_stylist' || rawKind === 'tailor') {
      openWardrobeStylistDialogue(entity);
      return true;
    }

    if (rawKind === 'neighbor_bridge_prev' || rawKind === 'bridge_prev' || rawKind === 'prev_dept' || rawKind === 'island_prev') {
      const prevDept = cycleNeighborDept(-1);
      emitVfxBurst(entity?.x, entity?.y, `◀ 步入【${prevDept.deptName}】`, '#38bdf8');
      notifyWhisper(`🌉 走过左石桥，步入 ${prevDept.flag}【${prevDept.deptName}】的「${prevDept.gardenName}」！`);
      return true;
    }
    if (rawKind === 'neighbor_bridge_next' || rawKind === 'bridge_next' || rawKind === 'next_dept' || rawKind === 'island_next') {
      const nextDept = cycleNeighborDept(1);
      emitVfxBurst(entity?.x, entity?.y, `步入【${nextDept.deptName}】 ▶`, '#38bdf8');
      notifyWhisper(`🌉 走过右石桥，步入 ${nextDept.flag}【${nextDept.deptName}】的「${nextDept.gardenName}」！`);
      return true;
    }
    if (rawKind === 'neighbor_note_board' || rawKind === 'dept_note_board' || rawKind === 'garden_board' || rawKind === 'message_board') {
      openNeighborNoteBoardDialogue(entity);
      return true;
    }
    if (
      rawKind === 'neighbor_plot' || rawKind === 'overflow_spot' || rawKind === 'goose' || rawKind === 'neighbor_goose' ||
      rawKind.startsWith('crate_') || rawKind.startsWith('plot_')
    ) {
      openNeighborPlotDialogue(entity);
      return true;
    }
    if (rawKind === 'neighbor_distiller' || rawKind === 'ai_collector') {
      openNeighborDistillerDialogue(entity);
      return true;
    }
    if (rawKind === 'portal' && entity.to) {
      const dest = String(entity.to || '').toLowerCase();
      if (dest === 'wardrobe') {
        openSelfAvatarWardrobe(entity, extraOpts);
        return true;
      }
      close('portal');
      if (dest === 'neighbor') {
        enterNeighborMapByWalkSafe(entity, entity.deptId || null);
        return true;
      }
      if (dest === 'bazaar') {
        if (getState()?.currentMap !== 'workshop') {
          if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
            global.DioramaEngine.switchScene('workshop');
          } else if (getDS()) {
            getDS().switchMap('workshop', { viaPortal: true });
          }
        }
        if (getDS() && typeof getDS().setPetLeadTarget === 'function') {
          try { getDS().setPetLeadTarget('wandering_merchant'); } catch (_) {}
        }
        if (global.DioramaEngine && typeof global.DioramaEngine.focusEntity === 'function') {
          try { global.DioramaEngine.focusEntity('wandering_merchant'); } catch (_) {}
        }
        return true;
      }
      if (dest === 'gallery' || dest === 'knowledge_gallery') {
        teleportToMapSafe('gallery', { keepDialogueOpen: true });
        return true;
      }
      if (entity.deptId) setWorkshopDeptSafe(entity.deptId, { viaBridge: true, silent: true });
      if (global.DioramaEngine && typeof global.DioramaEngine.switchScene === 'function') {
        global.DioramaEngine.switchScene(entity.to);
      } else if (getDS()) {
        getDS().switchMap(entity.to, { viaPortal: true });
      }
      return true;
    }

    open({
      id: entity.id || 'npc',
      entity,
      speaker: entity.name || '绿洲伙伴',
      portrait: entity.sprite || 'svg:pet',
      lines: entity.lines || ['「汪！鼠标直接点击各处小木牌或人物就能交互，无需背按键啦！」'],
      choices: entity.choices || [],
      customPanelHtml: entity.customPanelHtml,
      mountCallback: entity.mountCallback,
    });
    return true;
  }

  // --------------------------------------------------------------------------
  // 7. KEYBOARD ROUTER (Input Focus Guard + [1-9] + [Space] + [Esc])
  // --------------------------------------------------------------------------
  function bindGlobalListeners() {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      if (!isOpen()) return;

      // Never stopPropagation on `window` in capture phase during IME or while an input is focused!
      // Killing propagation in capture phase prevents the event from ever descending to the `<input>`
      // or its Enter-to-send handler. Bubble-phase isolation is enforced on `#oasis-rpg-root`.
      if (e.isComposing || e.keyCode === 229) {
        return;
      }

      if (isInputFocused() || isEditableDomTarget(e.target)) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          } else {
            close('esc_from_input');
          }
          return;
        }
        return;
      }

      if (e.key === 'Escape') {
        const sm = typeof document !== 'undefined' ? document.getElementById('shortcut-modal') : null;
        if (sm && !sm.hidden && (sm.classList.contains('show') || sm.classList.contains('open') || sm.getAttribute('aria-hidden') === 'false')) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        close('esc');
        return;
      }

      if (isPanelModeActive()) return;

      if ((e.key === ' ' || e.key === 'Enter') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (advanceOrFinishLine()) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }

      if (/^[1-9]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const matchIdx = activeChoices.findIndex(c => String(c.key) === e.key);
        if (matchIdx >= 0) {
          e.preventDefault();
          e.stopPropagation();
          triggerChoiceByIndex(matchIdx);
        }
      }
    }, true);

    const hookStateBus = () => {
      const ds = getDS();
      if (!ds || typeof ds.on !== 'function') return;
      let lastMapId = getState()?.currentMap || 'studio';
      ds.on('map:changed', (payload) => {
        const nextMap = payload?.to || payload?.mapId || getState()?.currentMap;
        if (nextMap && nextMap === lastMapId) return;
        lastMapId = nextMap || lastMapId;
        if (isOpen()) close('map_changed');
      });
      ds.on('state:reset', () => {
        lastMapId = getState()?.currentMap || 'studio';
        if (isOpen()) close('state_reset');
      });
    };

    if (getDS()) {
      hookStateBus();
    } else if (typeof document !== 'undefined') {
      document.addEventListener('DOMContentLoaded', hookStateBus, { once: true });
    }

    if (typeof global.addEventListener === 'function') {
      const onLangRefresh = () => {
        if (!isOpen() || !activeSpec) return;
        const curId = String(activeSpec.id || '');
        if (curId === 'world_tree' || curId === 'bp_healing_temple') {
          openWorldTreeDialogue({
            initialTab: treeWallRuntime.activeTab,
            privateMode: treeWallRuntime.privateMode,
            bpHealingMode: treeWallRuntime.bpHealingMode,
            entity: activeEntity || {},
          });
          return;
        }
        const snapSpec = Object.assign({}, activeSpec);
        open(snapSpec);
      };
      global.addEventListener('oasis:langChanged', onLangRefresh);
      global.addEventListener('oasis:lang-changed', onLangRefresh);
    }
  }

  bindGlobalListeners();
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensureStylesAndDom, { once: true });
    } else {
      ensureStylesAndDom();
    }
  }

  // --------------------------------------------------------------------------
  // 8. EXPORT PUBLIC CONTRACT (`window.OasisDialogue` v21.0 Six-Star AI-Native Edition)
  // --------------------------------------------------------------------------
  const publicApi = {
    version: '21.0.0-six-star-ai-native',
    SIX_CARDINAL_MAPS,
    teleportToMap: teleportToMapSafe,
    safeCopyText,
    getSgtTodayInfo: getSgtTodayInfoSafe,
    open,
    openForEntity,
    interact: openForEntity,
    startGrandWorldTour: triggerGrandWorldTour,
    stopGrandWorldTour: stopFallbackGrandTour,
    celebrateTreeTeaParty: triggerCelebrateTreeTeaParty,
    sanitizeAndRewriteTreeVoice: sanitizeAndRewriteTreeVoiceSafe,
    recordGardenDeptVisit: recordGardenDeptVisitSafe,
    getGardenPassportProgress: getGardenPassportSafe,
    claimGardenPassportReward: claimGardenPassportSafe,
    getTodayLuckyColor: getTodayLuckyColorSafe,
    equipTodayLuckyColor: triggerLuckyColorEquip,
    getDailyCommission: getDailyCommissionSafe,
    submitDailyCommission: triggerSubmitDailyCommission,
    copyLookCode: triggerCopyLookCode,
    getFavoriteCount: getFavoriteCountSafe,
    toggleFavoriteOutfit: triggerToggleFavoriteEquipped,
    equipDeptSignatureOutfit: triggerEquipDeptOutfit,
    getMorningCheckinInfo: getMorningCheckinInfoSafe,
    getTodayFeaturedVoucher: getTodayFeaturedVoucherSafe,
    isAudioMuted: isMutedSafe,
    drawEchoShellNote: triggerDrawEchoShell,
    summonFriendToast: triggerSummonFriendToast,
    getOasisTier: getOasisTierSafe,
    randomizeAvatarSpecies: randomizeAvatarSpeciesSafe,
    getPizzaRole: getPizzaRoleSafe,
    setPizzaRole: setPizzaRoleSafe,
    getPizzaSquadSnapshot: getPizzaSquadSnapshotSafe,
    setWorkshopDept: setWorkshopDeptSafe,
    openSelfAvatarWardrobe,
    openGalleryCuratorDialogue,
    openWildAiBossDialogue,
    openWanderingMerchantDialogue,
    openHomeGardenDialogue,
    openWorkshopDeptGateDialogue,
    openWorkshopCarpenterDialogue,
    openWorkshopPadDialogue,
    openForgeDialogue,
    getBestWorkshopRecommendation: getLubanRecommendationSafe,
    applyLubanRecommendation: triggerApplyLubanRecommendation,
    openMyDeskDialogue,
    openDeskWorkbenchDialogue: openMyDeskDialogue,
    openPersonalDeskDialogue: openMyDeskDialogue,
    openCoworkerDialogue,
    openPetGuideDialogue,
    openDailyBoxDialogue,
    openDailyGoalsDialogue,
    openHoloConsoleDialogue,
    openAchievementsDialogue,
    openBadgesDialogue: openAchievementsDialogue,
    openKopitiamBarDialogue,
    openPalaceMallDialogue,
    mountWorldTreeWall,
    openWorldTreeDialogue,
    openSanctuaryLeaderBoard,
    openSunlightBoard: openSanctuaryLeaderBoard,
    formatFriendlyTreeTime,
    evaluateLocalSpeechGuardrail,
    openTierProgressionGuide,
    openBazaarDialogue,
    openLighthouseKeeperDialogue,
    openAstralPrismDialogue,
    openFriendChatById,
    openFriendsDirectoryDialogue,
    openFriendsModal: openFriendsDirectoryDialogue,
    openWardrobeDialogue,
    openWardrobeMirrorDialogue,
    openWardrobeRackDialogue,
    openWardrobeStylistDialogue,
    openNeighborSignpostDialogue,
    openNeighborPlotDialogue,
    openNeighborDistillerDialogue,
    openNeighborNoteBoardDialogue,
    SIX_NEIGHBOR_DEPTS,
    EIGHTEEN_DEPT_PLAYBOOKS,
    copyDeptPlaybook: copyDeptPlaybookSafe,
    claimDeptHonorGift: claimDeptHonorGiftSafe,
    getDeptHonorStatus: getDeptHonorStatusSafe,
    getAchievementsBundleSafe,
    getDailyProgressInfo,
    executeSmartGuideNavigation,
    say,
    updatePanel,
    close,
    isOpen,
    isInputFocused,
    onPlayerMoved,
    getActiveEntity: () => activeEntity,
    toast: notifyWhisper,
    localPolishConstructiveText,
    detectLocalVoiceSentiment,
  };

  global.OasisDialogue = publicApi;
  global.DioramaDialogue = publicApi;
})(typeof window !== 'undefined' ? window : globalThis);
