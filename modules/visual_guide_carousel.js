/**
 * modules/visual_guide_carousel.js — 绿洲工区 5 步自然语言带图导览卡 + v33.0 实机金光强引导 (`OasisGoldenGuide`)
 * Route: 我的工区 -> 世界树 -> 本部门 Skill 基地 -> Top Skill -> 后花园 & 星光抽卡大厅/兑换
 * Post-Intro Golden-Light Strict Guided Mode (`window.OasisGoldenGuide`):
 *   1. `step_mood`: Click `[今日心情]` or your glowing desk in `studio` to set overhead status;
 *   2. `step_gacha_portal`: Follow golden floor beam to Right-Side Gacha Hall Portal (`x: 0.935, y: 0.500`) -> `gacha_hall`;
 *   3. `step_summon_or_explore`: Interact with Center Summon Altar (`x: 0.500, y: 0.500`) in `gacha_hall`!
 *
 * Aesthetic: Warm Storybook Parchment (#FFF8EA) + Crisp Black/Amber Border (ZERO backdrop-filter)
 * Exports: `window.OasisVisualGuide`, `window.OasisGoldenGuide`, `window.OasisModules.VisualGuide`, `window.OasisModules.GoldenGuide`
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'VisualGuide';
  const MODULE_VERSION = '33.0.0-visual-and-golden-guide';
  const STORAGE_KEY = 'oasis_visual_guide_seen_v32';
  const GOLDEN_DONE_KEY = 'oasis_golden_guide_done_v1';
  const STYLE_ID = 'oasis-visual-guide-style';
  const OVERLAY_ID = 'oasis-visual-guide-overlay';

  const GOLDEN_BANNER_ID = 'oasis-golden-guide-banner';
  const GOLDEN_SKIP_BTN_ID = 'oasis-golden-guide-skip-btn';
  const GOLDEN_TOAST_ID = 'oasis-golden-guide-toast';

  function getLang() {
    try {
      if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
        const l = String(global.OasisI18n.getLang() || 'zh').toLowerCase();
        if (l.startsWith('en')) return 'en';
        if (l.startsWith('ja')) return 'ja';
      }
    } catch (_) {}
    return 'zh';
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const UI_I18N = {
    zh: {
      dialogLabel: '全球产品研发中心工区导览',
      skipAll: '跳过 ×',
      skipStep: '跳过本步',
      prev: '← 上一步',
      next: '下一步 →',
      finish: '🚀 开始逛逛',
      visitNow: '🚶 去这一站看看',
      startGoldenGuide: '✨ 开启实机金光指引',
      progressAria: '导览进度',
      stepAriaPrefix: '第 ',
      stepAriaSuffix: ' 步',
    },
    en: {
      dialogLabel: 'Global Product Division Workspace Tour',
      skipAll: 'Skip All ×',
      skipStep: 'Skip Step',
      prev: '← Back',
      next: 'Next →',
      finish: '🚀 Enter Oasis',
      visitNow: '🚶 Visit This Spot',
      startGoldenGuide: '✨ Start Golden In-Map Guide',
      progressAria: 'Tour progress',
      stepAriaPrefix: 'Step ',
      stepAriaSuffix: '',
    },
    ja: {
      dialogLabel: 'グローバル製品開発部門ワークスペース案内',
      skipAll: 'すべてスキップ ×',
      skipStep: 'このステップをスキップ',
      prev: '← 戻る',
      next: '次へ →',
      finish: '🚀 散策をはじめる',
      visitNow: '🚶 ここへ行ってみる',
      startGoldenGuide: '✨ 実機金光ガイドを開始',
      progressAria: 'ガイド進捗',
      stepAriaPrefix: 'ステップ ',
      stepAriaSuffix: '',
    },
  };

  const STEPS = Object.freeze([
    Object.freeze({
      id: 'studio',
      emoji: '🏢',
      badgeBg: '#FEF3C7',
      targetMap: 'studio',
      spawnPos: { x: 0.500, y: 0.620 },
      image: 'maps/map_studio.webp?v=33.0',
      tag: '① 全球产品研发中心工区 / 我的工区 · 挂状态 +10✨',
      title: '先在「我的工区」坐下，挂个今日头顶状态',
      desc: '这里全程匿名，不用填姓名和工号。进门就是全球产品研发中心工区（可自由切换中 / 美 / 新 / 日四大主题工区）。每天上线先选一个像微信一样的头顶状态（比如「☕ 咖啡续命中」或「🎧 沉浸攻坚中」），立领 +10✨ 星光；平时挂机每小时还会安静攒 +4✨（未领上限 24✨）。',
      tip: '💡 点击地面就能走过去，靠近工位、大门或同事按 [E] 或直接鼠标点击即可互动。',
      en: {
        tag: '① Global Product Division Workspace / My Workspace · Overhead Status +10✨',
        title: 'Take a Seat in My Workspace & Set Today’s Status',
        desc: '100% anonymous—no real name or employee ID needed. Switch freely among CN / US / SG / JP themed Global Product Division workspaces. Pick a WeChat-style overhead status each day (like "☕ Fueled by Coffee" or "🎧 Deep Focus") for +10✨ Starlight, plus +4✨/h passive yield (capped at 24✨ uncollected).',
        tip: '💡 Click anywhere to walk, or click / press [E] near desks, gates, and teammates.',
      },
      ja: {
        tag: '① グローバル製品開発部門 / マイワークスペース・ステータス設定 +10✨',
        title: 'まずは「マイワークスペース」で今日の頭上ステータスを設定',
        desc: '完全匿名で氏名や社員番号の入力は不要です。中国・米国・シンガポール・日本の4テーマを自由に切り替え可能。毎日頭上ステータス（「☕ コーヒー補給中」「🎧 集中モード」など）を選ぶと +10✨、放置でも毎時 +4✨（上限24✨）貯まります。',
        tip: '💡 地面クリックで移動、机・扉・同僚の近くでクリックまたは [E] キーで操作できます。',
      },
    }),
    Object.freeze({
      id: 'sanctuary',
      emoji: '🌳',
      badgeBg: '#DCFCE7',
      targetMap: 'sanctuary',
      spawnPos: { x: 0.500, y: 0.755 },
      image: 'maps/map_sanctuary.webp?v=33.0',
      tag: '② 世界树 · 公开心声 & 🔒 匿名与 BP 对话 +10✨',
      title: '去「世界树」逛逛：提想法或匿名倾诉',
      desc: '从工区北门经中央广场往北走就是「世界树」。想给团队提建议、聊日常可以发公开心声；如果有些话只想单独聊聊，切到「🔒 匿名与 BP 对话（BP 完全不知道你是谁）」，只有 BP 能看到并一对一回复你。每天首次留言或倾诉可得 +10✨。',
      tip: '💡 点旁边的公告牌还能看到已经落地的团队回应，顺手点个赞或匿名评价。',
      en: {
        tag: '② World Tree · Public Voice & 🔒 Anonymous BP Chat +10✨',
        title: 'Visit the World Tree: Share Ideas or Whisper Anonymously',
        desc: 'Head north through Central Plaza to reach the World Tree. Post public ideas for everyone, or switch to "🔒 Anonymous Chat with BP (BP never knows who you are)" for 1-on-1 private support. First post/whisper each day earns +10✨.',
        tip: '💡 Check the notice board nearby to read official follow-ups and rate them anonymously.',
      },
      ja: {
        tag: '② 世界樹・公開ボイス & 🔒 匿名BP相談 +10✨',
        title: '「世界樹」でアイデア共有や匿名のひとこと相談',
        desc: '中央プラザの北にある「世界樹」では、みんなに見える公開ボイスのほか、「🔒 BPと匿名チャット（BPにもあなたが誰か分かりません）」に切り替えれば1対1で安心して相談できます。1日1回 +10✨ を獲得！',
        tip: '💡 近くの掲示板ではチームからの公式回答を確認して匿名評価もできます。',
      },
    }),
    Object.freeze({
      id: 'workshop',
      emoji: '🌱',
      badgeBg: '#E0F2FE',
      targetMap: 'workshop',
      spawnPos: { x: 0.500, y: 0.770 },
      image: 'maps/dept_farm_01.webp?v=33.0',
      tag: '③ 本部门 Skill 基地 · 原创上传 +35✨ & 灵宠串门对战',
      title: '在本部门 Skill 基地分享好工具、培养灵宠串门',
      desc: '平时写周报、查日志、跑翻译顺手攒下的提示词或脚本，上传到「本部门 Skill 基地」就能种进木框田里（真实原创每次 +35✨，每周最多奖励 2 次）。领养灵宠（默认 C级 Lv.1）并通过喂食/上传升级（3级C也能稳赢1级SR！），去隔壁串门时趁守园灵宠打盹 💤 静步潜行，或正面对决赢取 Skill！',
      tip: '💡 去隔壁偷菜若守园灵宠正在警戒且战败会掉落 -8✨，记得升级灵宠或挑它打盹时出手！',
      en: {
        tag: '③ Dept Skill Base · Original Upload +35✨ & Pet Raid Duel',
        title: 'Share Practical Skills & Train Your Pet for Neighbor Raids',
        desc: 'Upload your own genuinely useful prompts or scripts at your Dept Skill Base (+35✨ per original upload, max 2/week). Train your pet (a Lv.3 C-rank pet beats a Lv.1 SR!) and raid neighbor bases—sneak in while the guard pet naps 💤 or win the RPG pet duel!',
        tip: '💡 Losing to an alert guard pet drops -8✨ Starlight—level up your pet or wait for its nap window!',
      },
      ja: {
        tag: '③ 自部門スキル基地・オリジナル投稿 +35✨ & ペット訪問バトル',
        title: '自部門スキル基地で便利ツール共有＆ペット育成',
        desc: '便利なプロンプトやスクリプトを投稿すると +35✨（週2回まで）。相棒ペットを育てて（Lv.3のC級はLv.1のSRに勝てます！）他部門の基地へ。番犬ペットが居眠り中 💤 ならステルス成功、警戒中はペットバトルで勝利しよう！',
        tip: '💡 番犬ペットに負けると -8✨ ドロップ！レベルを上げるか居眠り中を狙いましょう。',
      },
    }),
    Object.freeze({
      id: 'gallery',
      emoji: '🏆',
      badgeBg: '#EDE9FE',
      targetMap: 'gallery',
      spawnPos: { x: 0.500, y: 0.745 },
      image: 'maps/map_gallery.webp?v=33.0',
      tag: '④ Top Skill · 同事真实试用人工打分 +8✨',
      title: '逛「Top Skill」展厅，给好用的工具打个真分',
      desc: '这里没有虚头巴脑的机器打分，全靠同事们下载试用后的真实人工评分选出技术架构、产品创造、业务增长三大馆的代表作。下载别人分享的 Skill 实际用过之后，打个 1–5★ 同事试用分，每天可领 +8✨ 星光，帮大家筛出真正省时间的好工具。',
      tip: '💡 展厅右上角的总览卡片可以随时点「▴」收起，完全不挡看展视线。',
      en: {
        tag: '④ Top Skill · Real Peer Trial Rating +8✨',
        title: 'Explore Top Skill & Rate Tools After Trying Them',
        desc: 'No artificial AI scores here—rankings across Architecture, Product, and Growth wings come purely from colleagues who downloaded and tried each Skill. Rate a downloaded Skill (1–5★) once a day for +8✨.',
        tip: '💡 You can collapse the top-right overview card anytime with "▴" for a clean view.',
      },
      ja: {
        tag: '④ Top Skill・同僚のリアル試用評価 +8✨',
        title: '「Top Skill」展示館で実際に使ったツールを評価',
        desc: '機械採点ではなく、実際にダウンロードして試した同僚たちの手作り評価で技術・プロダクト・グロースの代表作が決まります。試用後に1〜5★の評価をつけると1日1回 +8✨ を獲得！',
        tip: '💡 右上のランキング一覧は「▴」ボタンでいつでもコンパクトに折りたためます。',
      },
    }),
    Object.freeze({
      id: 'courtyard_palace',
      emoji: '🎰',
      badgeBg: '#FDE8E2',
      targetMap: 'gacha_hall',
      spawnPos: { x: 0.500, y: 0.735 },
      image: 'maps/map_gacha_hall.webp?v=33.0',
      tag: '⑤ 星光抽卡大厅 & 四国后花园 · 传说穿搭 & 源码锻造神宠',
      title: '走进工区东侧「星光抽卡大厅」，撕裂咒印祈愿或去后花园听歌',
      desc: '从工区东门走进全新「🎰 星光抽卡大厅」：体验咒术回战高燃 BGM 与大厂级星盘召唤动画，抽取 5★ 传说羽翼/飞剑神装、「📜 传说级宠物自制券」（上传任意源码召唤宇智波佐助等 SR/SSR 像素神宠）与实物周边礼券！工区西门外还有中/日/新/美四座后花园可听黑胶、发拍立得朋友圈！',
      tip: '🎉 关闭本导览后将自动开启 3 步【✨ 实机金光指引】，右上角也可随时一键跳过自由探索！',
      en: {
        tag: '⑤ Starlight Gacha Hall & 4 Courtyards · SSR Outfits & Code Pets',
        title: 'Enter the East Starlight Gacha Hall & Chill in 4 Courtyards',
        desc: 'Walk through the east portal in Studio into the new Starlight Gacha Hall for AAA Astral Rift summons, 5★ SSR winged/sword outfits, Legendary Pet DIY Tickets (upload source code to forge SR/SSR pixel heroes), and physical merch vouchers! Head out the west gate for CN/JP/SG/US Courtyards & vinyl jukeboxes.',
        tip: '🎉 Closing this tour starts the 3-step Golden In-Map Guide (skippable anytime at top-right)!',
      },
      ja: {
        tag: '⑤ 星光ガチャホール＆4つの庭園・SSR神装＆コード召喚ペット',
        title: '東側の「星光ガチャホール」で召喚体験＆4つの庭園で音楽鑑賞',
        desc: 'ワークスペース東門から新エリア「🎰 星光ガチャホール」へ！迫力の召喚演出とBGMで5★伝説衣装や「📜 伝説ペット自作券」（ソースコードからSR/SSRドット絵ペットを錬成）、実物グッズ券をゲット。西門からは中・日・新・米の庭園でレコードやポラロイド投稿も楽しめます！',
        tip: '🎉 ガイドを閉じると3ステップの「✨ 実機金光ガイド」が始まります（右上でいつでもスキップ可能）！',
      },
    }),
  ]);

  // ==========================================================================
  // Post-Intro Golden-Light Strict Guided Mode (`window.OasisGoldenGuide`)
  // ==========================================================================
  const GOLDEN_STEPS = Object.freeze([
    Object.freeze({
      index: 0,
      stepNumber: 1,
      id: 'step_mood',
      mapId: 'studio',
      titleZh: '第 1/3 步 · 挂上今日头顶状态',
      titleEn: 'Step 1/3 · Set Today’s Overhead Status',
      titleJa: 'ステップ 1/3・今日の頭上ステータスを設定',
      descZh: '请点击顶部发光的【☀️ 今日心情】按钮，或走近点击你的【专属发光工位】设置状态 (+10✨)',
      descEn: 'Click the glowing [☀️ Daily Mood] button at top-left or your glowing desk in Studio (+10✨)',
      descJa: '左上の光る【☀️ 今日の気分】ボタン、または自分の光るデスクをクリックして状態を設定 (+10✨)',
      ctaZh: '☀️ 打开今日心情打卡',
      ctaEn: '☀️ Open Daily Mood',
      ctaJa: '☀️ 気分設定を開く',
    }),
    Object.freeze({
      index: 1,
      stepNumber: 2,
      id: 'step_gacha_portal',
      mapId: 'studio',
      x: 0.935,
      y: 0.500,
      standX: 0.875,
      standY: 0.515,
      portalId: 'portal_studio_to_gacha_hall',
      toMap: 'gacha_hall',
      titleZh: '第 2/3 步 · 跟随金光前往右侧「星光抽卡大厅」',
      titleEn: 'Step 2/3 · Follow the Golden Beam to Starlight Gacha Hall',
      titleJa: 'ステップ 2/3・金色の光を辿って右側の「星光ガチャホール」へ',
      descZh: '顺着地面金色流光走到工区最右侧传送门 (x: 0.935, y: 0.500)，点击或按 [E] 进入【🎰 星光抽卡大厅】',
      descEn: 'Follow the golden floor trail to the right-side portal (0.935, 0.500) and enter Starlight Gacha Hall',
      descJa: '床の金色の光を辿って右端のポータル (0.935, 0.500) から【🎰 星光ガチャホール】へ入ろう',
      ctaZh: '🚶 自动走到抽卡大厅门前',
      ctaEn: '🚶 Walk to Gacha Portal',
      ctaJa: '🚶 ポータル前まで歩く',
    }),
    Object.freeze({
      index: 2,
      stepNumber: 3,
      id: 'step_summon_or_explore',
      mapId: 'gacha_hall',
      x: 0.500,
      y: 0.500,
      standX: 0.500,
      standY: 0.735,
      entityId: 'gacha_summon_altar',
      entityKind: 'gacha_summon_altar',
      titleZh: '第 3/3 步 · 点亮中央「星盘召唤祭坛」完成指引',
      titleEn: 'Step 3/3 · Interact with the Center Summon Altar',
      titleJa: 'ステップ 3/3・中央の「星盤召喚祭壇」に触れて完了',
      descZh: '欢迎来到星光抽卡大厅！走近并点击中央【🌟 星盘召唤祭坛】(0.500, 0.500) 体验祈愿，或点击下方按钮完成指引！',
      descEn: 'Click the Center Astrolabe Summon Altar (0.500, 0.500) to summon, or click Complete Tour below!',
      descJa: '中央の【🌟 星盤召喚祭壇】(0.500, 0.500) をクリックして祈願するか、完了ボタンを押して自由探索へ！',
      ctaZh: '🎉 完成指引并自由探索',
      ctaEn: '🎉 Complete Guide & Explore',
      ctaJa: '🎉 ガイド完了・自由探索へ',
    }),
  ]);

  const GOLDEN_TOAST_TEXT = {
    zh: '✨ 金光指引进行中：请跟随金光完成当前步骤，或点击右上角「跳过关闭指引」自由探索',
    en: '✨ Golden Guide active: follow the golden beam for the current step, or click "Skip & Close Guide" at top-right',
    ja: '✨ 金光ガイド進行中：光の案内に従って進めるか、右上の「スキップして閉じる」で自由探索できます',
  };

  const GOLDEN_SKIP_LABEL = {
    zh: '⏭️ 跳过并关闭金光指引（自由探索）',
    en: '⏭️ Skip & Close Golden Guide (Free Explore)',
    ja: '⏭️ 金光ガイドをスキップして閉じる（自由探索）',
  };

  let goldenActive = false;
  let goldenStepIdx = 0;
  let goldenGuardsBound = false;
  let goldenDsBound = false;
  let goldenPollTimer = null;
  let goldenToastTimer = null;
  let baselineMoodStamp = '';

  function isGoldenGuideDonePersisted() {
    try {
      return Boolean(global.localStorage && global.localStorage.getItem(GOLDEN_DONE_KEY) === '1');
    } catch (_) {
      return false;
    }
  }

  function setGoldenGuideDonePersisted(done) {
    try {
      if (!global.localStorage) return;
      if (done) global.localStorage.setItem(GOLDEN_DONE_KEY, '1');
      else global.localStorage.removeItem(GOLDEN_DONE_KEY);
    } catch (_) {}
  }

  function shouldAutoSkipGoldenGuide() {
    if (global.__OASIS_E2E_SKIP_GOLDEN_GUIDE__ === true) return true;
    if (isGoldenGuideDonePersisted()) return true;
    try {
      if (global.location && global.location.search) {
        const sp = new URLSearchParams(global.location.search);
        if (sp.get('skipOnboard') === '1' || sp.get('skipGuide') === '1' || sp.get('skipGoldenGuide') === '1') {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function readMoodStamp() {
    try {
      const st = global.DioramaState && global.DioramaState.state;
      if (!st) return '';
      return String(st.dailyMood || st.todayMood || st.dailyMoodLabel || '');
    } catch (_) {
      return '';
    }
  }

  function resolveStudioMyDeskSeat() {
    try {
      const eng = global.DioramaScene || global.DioramaEngine;
      if (eng && typeof eng.getEntities === 'function') {
        const ents = eng.getEntities('studio');
        if (Array.isArray(ents)) {
          const deskEnt = ents.find(e => e && e.kind === 'my_desk');
          if (deskEnt && Number.isFinite(deskEnt.x) && Number.isFinite(deskEnt.y)) {
            return { x: Number(deskEnt.x), y: Number(deskEnt.y), standX: Number(deskEnt.standX || deskEnt.x), standY: Number(deskEnt.standY || deskEnt.y) };
          }
        }
      }
      if (eng && typeof eng.getMyAssignedDesk === 'function') {
        const d = eng.getMyAssignedDesk();
        if (d && Number.isFinite(d.x) && Number.isFinite(d.y)) {
          return { x: Number(d.x), y: Number(d.y), standX: Number(d.x), standY: Math.min(0.90, Number(d.y) + 0.024) };
        }
      }
    } catch (_) {}
    return { x: 0.420, y: 0.440, standX: 0.420, standY: 0.464 };
  }

  function getGoldenStepMeta(idx = goldenStepIdx) {
    const clamped = Math.max(0, Math.min(GOLDEN_STEPS.length - 1, Number(idx) || 0));
    return GOLDEN_STEPS[clamped];
  }

  function getCurrentGoldenTarget() {
    if (!goldenActive) return null;
    const step = getGoldenStepMeta(goldenStepIdx);
    const lang = getLang();
    const title = lang === 'en' ? step.titleEn : lang === 'ja' ? step.titleJa : step.titleZh;
    if (step.id === 'step_mood') {
      const seat = resolveStudioMyDeskSeat();
      return {
        stepId: step.id,
        id: step.id,
        stepNumber: step.stepNumber,
        mapId: 'studio',
        x: seat.x,
        y: seat.y,
        standX: seat.standX,
        standY: seat.standY,
        targetKind: 'my_desk',
        hudSelector: '#hud-checkin-btn',
        label: title,
      };
    }
    if (step.id === 'step_gacha_portal') {
      return {
        stepId: step.id,
        id: step.id,
        stepNumber: step.stepNumber,
        mapId: 'studio',
        x: 0.935,
        y: 0.500,
        standX: 0.875,
        standY: 0.515,
        portalId: 'portal_studio_to_gacha_hall',
        toMap: 'gacha_hall',
        label: title,
      };
    }
    return {
      stepId: step.id,
      id: step.id,
      stepNumber: step.stepNumber,
      mapId: 'gacha_hall',
      x: 0.500,
      y: 0.500,
      standX: 0.500,
      standY: 0.735,
      entityId: 'gacha_summon_altar',
      entityKind: 'gacha_summon_altar',
      label: title,
    };
  }

  function showGoldenToast(customText) {
    if (typeof document === 'undefined' || !document.body) return;
    injectStyles();
    let toast = document.getElementById(GOLDEN_TOAST_ID);
    if (!toast) {
      toast = document.createElement('div');
      toast.id = GOLDEN_TOAST_ID;
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    const lang = getLang();
    toast.textContent = customText || GOLDEN_TOAST_TEXT[lang] || GOLDEN_TOAST_TEXT.zh;
    toast.classList.add('show');
    if (goldenToastTimer) clearTimeout(goldenToastTimer);
    goldenToastTimer = setTimeout(() => {
      if (toast) toast.classList.remove('show');
    }, 2800);
  }

  function syncHudSpotlightHighlight() {
    if (typeof document === 'undefined') return;
    const checkinBtn = document.getElementById('hud-checkin-btn');
    if (checkinBtn) {
      const highlightMood = goldenActive && goldenStepIdx === 0;
      checkinBtn.classList.toggle('oasis-golden-guide-spotlight-btn', highlightMood);
    }
    if (document.body) {
      document.body.classList.toggle('oasis-golden-guide-active', goldenActive);
    }
  }

  function removeGoldenGuideDom() {
    if (typeof document === 'undefined') return;
    const banner = document.getElementById(GOLDEN_BANNER_ID);
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
    const skipBtn = document.getElementById(GOLDEN_SKIP_BTN_ID);
    if (skipBtn && skipBtn.parentNode) skipBtn.parentNode.removeChild(skipBtn);
    syncHudSpotlightHighlight();
  }

  function renderGoldenGuideDom() {
    if (typeof document === 'undefined' || !document.body) return;
    injectStyles();
    syncHudSpotlightHighlight();
    if (!goldenActive) {
      removeGoldenGuideDom();
      return;
    }

    const lang = getLang();
    const step = getGoldenStepMeta(goldenStepIdx);
    const title = lang === 'en' ? step.titleEn : lang === 'ja' ? step.titleJa : step.titleZh;
    const desc = lang === 'en' ? step.descEn : lang === 'ja' ? step.descJa : step.descZh;
    const cta = lang === 'en' ? step.ctaEn : lang === 'ja' ? step.ctaJa : step.ctaZh;
    const skipTxt = GOLDEN_SKIP_LABEL[lang] || GOLDEN_SKIP_LABEL.zh;

    // 1. Always-visible top-priority Skip & Close button (`id="oasis-golden-guide-skip-btn"`, `z-index: 10080`)
    let skipBtn = document.getElementById(GOLDEN_SKIP_BTN_ID);
    if (!skipBtn) {
      skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.id = GOLDEN_SKIP_BTN_ID;
      skipBtn.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        skipGoldenGuide();
      });
      document.body.appendChild(skipBtn);
    }
    skipBtn.textContent = skipTxt;

    // 2. Crisp floating Golden-Light step instruction banner
    let banner = document.getElementById(GOLDEN_BANNER_ID);
    if (!banner) {
      banner = document.createElement('div');
      banner.id = GOLDEN_BANNER_ID;
      banner.setAttribute('role', 'region');
      banner.addEventListener('click', ev => {
        const actBtn = ev.target && ev.target.closest ? ev.target.closest('[data-ogg-act]') : null;
        if (!actBtn) return;
        ev.preventDefault();
        ev.stopPropagation();
        const act = actBtn.getAttribute('data-ogg-act');
        if (act === 'cta') {
          runCurrentGoldenStepHelperAction();
        } else if (act === 'skip') {
          skipGoldenGuide();
        }
      });
      document.body.appendChild(banner);
    }

    const stepPillsHtml = GOLDEN_STEPS.map((s, idx) => {
      const stateCls = idx < goldenStepIdx ? 'done' : (idx === goldenStepIdx ? 'current' : '');
      const mark = idx < goldenStepIdx ? '✓' : String(idx + 1);
      return `<span class="ogg-step-dot ${stateCls}">${mark}</span>`;
    }).join('');

    banner.innerHTML = `
      <div class="ogg-banner-top">
        <div class="ogg-step-dots">${stepPillsHtml}</div>
        <span class="ogg-title">${esc(title)}</span>
      </div>
      <div class="ogg-desc">${esc(desc)}</div>
      <div class="ogg-actions">
        <button type="button" class="ogg-cta-btn" data-ogg-act="cta">${esc(cta)}</button>
      </div>
    `;
  }

  function runCurrentGoldenStepHelperAction() {
    if (!goldenActive) return false;
    const step = getGoldenStepMeta(goldenStepIdx);
    const eng = global.DioramaScene || global.DioramaEngine || null;
    if (step.id === 'step_mood') {
      if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.openCheckinModal === 'function') {
        global.OasisDailyCheckin.openCheckinModal({ force: true });
        return true;
      }
      if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.open === 'function') {
        global.OasisDailyCheckin.open();
        return true;
      }
      const btn = typeof document !== 'undefined' ? document.getElementById('hud-checkin-btn') : null;
      if (btn && typeof btn.click === 'function') {
        btn.click();
        return true;
      }
      return false;
    }
    if (step.id === 'step_gacha_portal') {
      if (eng && typeof eng.getCurrentScene === 'function' && eng.getCurrentScene() !== 'studio' && typeof eng.switchScene === 'function') {
        eng.switchScene('studio', { x: 0.720, y: 0.515 }, { force: true, skipPicker: true });
      }
      if (eng && typeof eng.walkTo === 'function') {
        try { eng.walkTo(0.875, 0.515); } catch (_) {}
      }
      return true;
    }
    if (step.id === 'step_summon_or_explore') {
      completeGoldenGuide();
      return true;
    }
    return false;
  }

  function isDomNodeAllowedDuringGoldenGuide(node) {
    if (!node || typeof node.closest !== 'function') return false;
    // 1. Always allow the top-priority Skip button, banner, or toast
    if (
      node.id === GOLDEN_SKIP_BTN_ID ||
      node.closest(`#${GOLDEN_SKIP_BTN_ID}`) ||
      node.closest(`#${GOLDEN_BANNER_ID}`) ||
      node.closest(`#${OVERLAY_ID}`)
    ) {
      return true;
    }

    // 2. Always allow clicking the game canvas / stage to walk (scene_engine checks entity/portal permissions)
    const tag = String(node.tagName || '').toUpperCase();
    if (
      tag === 'CANVAS' ||
      node.id === 'game-canvas' ||
      node.id === 'diorama-canvas' ||
      node.closest('canvas')
    ) {
      return true;
    }

    // 3. Step-specific allowed DOM modals & HUD buttons
    const step = getGoldenStepMeta(goldenStepIdx);
    if (step.id === 'step_mood') {
      if (
        node.id === 'hud-checkin-btn' ||
        node.closest('#hud-checkin-btn') ||
        node.closest('#oasis-daily-checkin-modal')
      ) {
        return true;
      }
    } else if (step.id === 'step_gacha_portal') {
      // Allow closing the daily check-in modal if it remained open from Step 1
      if (node.closest('#oasis-daily-checkin-modal')) {
        return true;
      }
    } else if (step.id === 'step_summon_or_explore') {
      if (
        node.closest('#oasis-gacha-hall-modal') ||
        node.closest('#oasis-gacha-cinema-overlay') ||
        node.closest('#oasis-legendary-pet-forge-modal')
      ) {
        return true;
      }
    }

    return false;
  }

  function isGoldenActionAllowed(actionCtx, opts = {}) {
    if (!goldenActive) return true;
    if (!actionCtx) return false;

    // Handle DOM Element directly
    if (typeof actionCtx === 'object' && (actionCtx.nodeType === 1 || typeof actionCtx.closest === 'function')) {
      const okDom = isDomNodeAllowedDuringGoldenGuide(actionCtx);
      if (!okDom && !opts.silent) showGoldenToast();
      return okDom;
    }

    const step = getGoldenStepMeta(goldenStepIdx);

    // Handle string action queries
    if (typeof actionCtx === 'string') {
      const norm = actionCtx.trim().toLowerCase();
      if (
        norm === 'skip' ||
        norm === GOLDEN_SKIP_BTN_ID ||
        norm === `#${GOLDEN_SKIP_BTN_ID}` ||
        norm === 'walk' ||
        norm === 'move' ||
        norm === 'canvas'
      ) {
        return true;
      }
      if (step.id === 'step_mood') {
        const ok = (
          norm === 'step_mood' ||
          norm === 'mood' ||
          norm === 'daily_mood' ||
          norm === 'checkin' ||
          norm === 'hud-checkin-btn' ||
          norm === '#hud-checkin-btn' ||
          norm === 'my_desk' ||
          norm.startsWith('my_desk_')
        );
        if (!ok && !opts.silent) showGoldenToast();
        return ok;
      }
      if (step.id === 'step_gacha_portal') {
        const ok = (
          norm === 'step_gacha_portal' ||
          norm === 'gacha_portal' ||
          norm === 'gacha_hall' ||
          norm === 'portal_studio_to_gacha_hall'
        );
        if (!ok && !opts.silent) showGoldenToast();
        return ok;
      }
      if (step.id === 'step_summon_or_explore') {
        const ok = (
          norm === 'step_summon_or_explore' ||
          norm === 'gacha_summon_altar' ||
          norm === 'summon' ||
          norm === 'gacha' ||
          norm === 'complete'
        );
        if (!ok && !opts.silent) showGoldenToast();
        return ok;
      }
      return false;
    }

    // Handle structured `scene_engine.js` actionCtx (`{ type: 'entity'|'portal', ... }`)
    if (typeof actionCtx === 'object') {
      const type = String(actionCtx.type || actionCtx.action || '').toLowerCase();
      if (type === 'skip' || type === 'walk' || type === 'move') return true;

      const entityKind = String(actionCtx.entityKind || (actionCtx.entity && actionCtx.entity.kind) || '').toLowerCase();
      const entityId = String(actionCtx.entityId || (actionCtx.entity && actionCtx.entity.id) || '').toLowerCase();
      const portalId = String(actionCtx.portalId || (actionCtx.portal && actionCtx.portal.id) || '').toLowerCase();
      const toMap = String(actionCtx.toMap || (actionCtx.portal && actionCtx.portal.to) || '').toLowerCase();

      if (step.id === 'step_mood') {
        if (entityKind === 'my_desk' || entityId.startsWith('my_desk') || type === 'mood' || type === 'daily_mood') {
          // Clicking your glowing desk in Studio also opens the Daily Mood modal so you can pick status right away!
          if (entityKind === 'my_desk' && global.OasisDailyCheckin && typeof global.OasisDailyCheckin.openCheckinModal === 'function') {
            setTimeout(() => {
              if (goldenActive && goldenStepIdx === 0) {
                try { global.OasisDailyCheckin.openCheckinModal({ force: true }); } catch (_) {}
              }
            }, 260);
          }
          return true;
        }
        if (!opts.silent) showGoldenToast();
        return false;
      }

      if (step.id === 'step_gacha_portal') {
        if (toMap === 'gacha_hall' || portalId === 'portal_studio_to_gacha_hall' || portalId.includes('gacha_hall')) {
          return true;
        }
        if (!opts.silent) showGoldenToast();
        return false;
      }

      if (step.id === 'step_summon_or_explore') {
        if (
          entityKind === 'gacha_summon_altar' ||
          entityId === 'gacha_summon_altar' ||
          entityKind === 'gacha_pet_code_altar' ||
          entityKind === 'gacha_outfit_stage'
        ) {
          return true;
        }
        if (!opts.silent) showGoldenToast();
        return false;
      }
    }

    return false;
  }

  function advanceGoldenStepTo(nextIdx) {
    if (!goldenActive) return false;
    if (nextIdx >= GOLDEN_STEPS.length) {
      return completeGoldenGuide();
    }
    goldenStepIdx = Math.max(0, nextIdx);
    renderGoldenGuideDom();
    const ds = global.DioramaState;
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('goldenGuide:stepChanged', { stepIndex: goldenStepIdx, stepId: getGoldenStepMeta(goldenStepIdx).id }); } catch (_) {}
    }
    return true;
  }

  function notifyGoldenAction(actionId, payload = {}) {
    if (!goldenActive) return false;
    const norm = String(actionId || '').trim().toLowerCase();
    const step = getGoldenStepMeta(goldenStepIdx);

    if (step.id === 'step_mood') {
      if (norm === 'mood' || norm === 'step_mood' || norm === 'daily_mood' || norm === 'mood:changed') {
        // Close daily checkin modal gently if open so player sees the golden beam to Gacha Hall portal
        if (typeof document !== 'undefined') {
          setTimeout(() => {
            const m = document.getElementById('oasis-daily-checkin-modal');
            if (m && m.classList && (m.classList.contains('open') || m.classList.contains('show'))) {
              if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.close === 'function') {
                try { global.OasisDailyCheckin.close(); } catch (_) {}
              } else {
                m.classList.remove('open', 'show');
              }
            }
          }, 360);
        }
        return advanceGoldenStepTo(1);
      }
    }

    if (step.id === 'step_gacha_portal') {
      const mapNow = String((payload && payload.mapId) || (global.DioramaState?.state?.currentMap) || '').toLowerCase();
      if (norm === 'gacha_hall' || norm === 'step_gacha_portal' || mapNow === 'gacha_hall') {
        return advanceGoldenStepTo(2);
      }
    }

    if (step.id === 'step_summon_or_explore') {
      if (
        norm === 'gacha_summon_altar' ||
        norm === 'step_summon_or_explore' ||
        norm === 'gacha_opened' ||
        norm === 'complete'
      ) {
        return completeGoldenGuide();
      }
    }
    return false;
  }

  function onGoldenMapChanged(toMap) {
    if (!goldenActive) return false;
    const normMap = String(toMap || '').trim().toLowerCase();
    if (normMap === 'gacha_hall' && goldenStepIdx < 2) {
      return advanceGoldenStepTo(2);
    }
    return false;
  }

  function bindGoldenCaptureInterceptors() {
    if (goldenGuardsBound || typeof document === 'undefined') return;
    goldenGuardsBound = true;

    const clickInterceptor = ev => {
      if (!goldenActive) return;
      // Do not block while the intro VisualGuide itself is open
      if (isModalOpen) return;
      const target = ev.target;
      if (!target) return;

      // Detect mood selection inside `#oasis-daily-checkin-modal` to auto-advance Step 1!
      if (goldenStepIdx === 0 && typeof target.closest === 'function' && target.closest('.odc-mood-card')) {
        setTimeout(() => {
          if (goldenActive && goldenStepIdx === 0 && readMoodStamp()) {
            notifyGoldenAction('mood');
          }
        }, 180);
        return;
      }

      if (!isDomNodeAllowedDuringGoldenGuide(target)) {
        ev.preventDefault();
        ev.stopPropagation();
        if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
        showGoldenToast();
      }
    };

    const keydownInterceptor = ev => {
      if (!goldenActive || isModalOpen) return;
      if (ev.isComposing || ev.keyCode === 229) return;
      const target = ev.target;
      const tag = String((target && target.tagName) || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) {
        if (isDomNodeAllowedDuringGoldenGuide(target)) return;
      }

      const code = String(ev.code || '');
      const key = String(ev.key || '');
      // Allow WASD, Arrow movement, E/Enter/Space interaction, Shift, Meta/Ctrl browser shortcuts
      const isMovementOrInteract = (
        code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD' ||
        code === 'ArrowUp' || code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight' ||
        code === 'KeyE' || key === 'Enter' || key === ' ' || key === 'Shift' ||
        ev.metaKey || ev.ctrlKey || ev.altKey
      );
      if (isMovementOrInteract) return;

      // Block Escape or unrelated panel hotkeys (`B`, `M`, `G`, `V`, `P`, `Tab`, `1-9`, etc.)
      ev.preventDefault();
      ev.stopPropagation();
      if (typeof ev.stopImmediatePropagation === 'function') ev.stopImmediatePropagation();
      showGoldenToast();
    };

    document.addEventListener('click', clickInterceptor, true);
    document.addEventListener('keydown', keydownInterceptor, true);
  }

  function tryBindGoldenStateEvents() {
    if (goldenDsBound) return;
    const ds = global.DioramaState;
    if (!ds || typeof ds.on !== 'function') return;
    goldenDsBound = true;

    const onMoodEvent = () => {
      if (goldenActive && goldenStepIdx === 0) {
        notifyGoldenAction('mood');
      }
    };
    ds.on('mood:changed', onMoodEvent);
    ds.on('infoflow:statusChanged', onMoodEvent);
    ds.on('desk:statusSignClaimed', onMoodEvent);

    const onMapEvent = payload => {
      const nextMap = (payload && (payload.toMap || payload.mapId || payload.map)) || ds.state?.currentMap || '';
      onGoldenMapChanged(nextMap);
    };
    ds.on('scene:switched', onMapEvent);
    ds.on('map:changed', onMapEvent);
  }

  function startGoldenStatePoll() {
    if (goldenPollTimer) clearInterval(goldenPollTimer);
    if (typeof document === 'undefined') return;
    goldenPollTimer = setInterval(() => {
      if (!goldenActive) return;
      tryBindGoldenStateEvents();
      const st = global.DioramaState && global.DioramaState.state;
      if (goldenStepIdx === 0) {
        const nowStamp = readMoodStamp();
        if (nowStamp && nowStamp !== baselineMoodStamp) {
          notifyGoldenAction('mood');
          return;
        }
      }
      if (st && st.currentMap === 'gacha_hall' && goldenStepIdx < 2) {
        advanceGoldenStepTo(2);
        return;
      }
      if (goldenStepIdx === 2) {
        const gc = global.OasisModules && global.OasisModules.GachaCinema;
        if (gc && typeof gc.isOpen === 'function' && gc.isOpen()) {
          completeGoldenGuide();
        }
      }
    }, 320);
    if (goldenPollTimer && typeof goldenPollTimer.unref === 'function') {
      goldenPollTimer.unref();
    }
  }

  function stopGoldenStatePoll() {
    if (goldenPollTimer) {
      clearInterval(goldenPollTimer);
      goldenPollTimer = null;
    }
  }

  function startGoldenGuide(opts = {}) {
    if (!opts.force && shouldAutoSkipGoldenGuide()) {
      return false;
    }
    if (opts.reset) {
      setGoldenGuideDonePersisted(false);
    }
    bindGoldenCaptureInterceptors();
    tryBindGoldenStateEvents();

    // Ensure player starts in `studio` unless explicitly told to keep current map
    const eng = global.DioramaScene || global.DioramaEngine || null;
    const curMap = String(global.DioramaState?.state?.currentMap || 'studio');
    if (!opts.keepMap && curMap !== 'studio' && eng && typeof eng.switchScene === 'function') {
      try { eng.switchScene('studio', { x: 0.500, y: 0.620 }, { force: true, skipPicker: true }); } catch (_) {}
    }

    baselineMoodStamp = opts.ignoreExistingMood ? readMoodStamp() : '';
    goldenStepIdx = Number.isInteger(opts.startStep) ? Math.max(0, Math.min(2, opts.startStep)) : 0;
    // If starting automatically for a brand-new session where mood isn't set yet, baselineMoodStamp is ''
    // If manually triggered when mood was already set earlier today, capture baselineMoodStamp so re-picking advances cleanly!
    if (opts.force) {
      baselineMoodStamp = readMoodStamp();
    }

    goldenActive = true;
    startGoldenStatePoll();
    renderGoldenGuideDom();

    const ds = global.DioramaState;
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('goldenGuide:started', { stepIndex: goldenStepIdx, stepId: getGoldenStepMeta(goldenStepIdx).id }); } catch (_) {}
    }
    return true;
  }

  function skipGoldenGuide() {
    goldenActive = false;
    stopGoldenStatePoll();
    setGoldenGuideDonePersisted(true);
    removeGoldenGuideDom();
    const toast = typeof document !== 'undefined' ? document.getElementById(GOLDEN_TOAST_ID) : null;
    if (toast) toast.classList.remove('show');
    const ds = global.DioramaState;
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('goldenGuide:skipped', { done: true }); } catch (_) {}
    }
    return true;
  }

  function completeGoldenGuide() {
    goldenActive = false;
    stopGoldenStatePoll();
    setGoldenGuideDonePersisted(true);
    removeGoldenGuideDom();
    const lang = getLang();
    const msg = lang === 'en'
      ? '🎉 Golden In-Map Guide complete! Free exploration unlocked across all Oasis maps!'
      : lang === 'ja'
        ? '🎉 実機金光ガイド完了！全エリアを自由に散策できます！'
        : '🎉 实机金光指引圆满完成！全岛自由探索已解锁，祝玩得开心！';
    showGoldenToast(msg);
    const ds = global.DioramaState;
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('goldenGuide:completed', { done: true }); } catch (_) {}
    }
    return true;
  }

  function resetGoldenGuide() {
    goldenActive = false;
    goldenStepIdx = 0;
    stopGoldenStatePoll();
    setGoldenGuideDonePersisted(false);
    removeGoldenGuideDom();
    return true;
  }

  const OasisGoldenGuide = {
    VERSION: MODULE_VERSION,
    STORAGE_KEY: GOLDEN_DONE_KEY,
    SKIP_BTN_ID: GOLDEN_SKIP_BTN_ID,
    BANNER_ID: GOLDEN_BANNER_ID,
    STEPS: GOLDEN_STEPS,
    isActive: () => Boolean(goldenActive),
    isDone: isGoldenGuideDonePersisted,
    start: startGoldenGuide,
    activate: (opts = {}) => startGoldenGuide({ force: true, ...opts }),
    skip: skipGoldenGuide,
    close: skipGoldenGuide,
    complete: completeGoldenGuide,
    reset: resetGoldenGuide,
    restart: () => {
      resetGoldenGuide();
      return startGoldenGuide({ force: true, reset: true });
    },
    getCurrentStep: () => (goldenActive ? { ...getGoldenStepMeta(goldenStepIdx), target: getCurrentGoldenTarget() } : null),
    getCurrentStepId: () => (goldenActive ? getGoldenStepMeta(goldenStepIdx).id : ''),
    getStepIndex: () => (goldenActive ? goldenStepIdx : -1),
    getCurrentTarget: getCurrentGoldenTarget,
    getTarget: getCurrentGoldenTarget,
    isActionAllowed: isGoldenActionAllowed,
    notifyAction: notifyGoldenAction,
    onStepAction: stepOrAct => notifyGoldenAction(stepOrAct),
    onMapChanged: onGoldenMapChanged,
    advanceStep: () => advanceGoldenStepTo(goldenStepIdx + 1),
    showBlockedToast: () => showGoldenToast(),
  };

  // ==========================================================================
  // Intro 5-Step Visual Guide Modal (`window.OasisVisualGuide`)
  // ==========================================================================
  let currentIdx = 0;
  let isModalOpen = false;
  let openedWhileUnseen = false;
  let onFinishCallback = null;
  let keydownBound = false;
  let langListenerBound = false;

  function getLocalizedStep(step, lang) {
    if (!step) return STEPS[0];
    if (lang === 'en' && step.en) return { ...step, ...step.en };
    if (lang === 'ja' && step.ja) return { ...step, ...step.ja };
    return step;
  }

  function hasSeenGuide() {
    try {
      return global.localStorage && global.localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_) {
      return false;
    }
  }

  function markGuideSeen() {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, '1');
    } catch (_) {}
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      `#${OVERLAY_ID} {`,
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 9850;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: 18px;',
      '  background: rgba(30, 27, 24, 0.54);',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", sans-serif;',
      '  user-select: none;',
      '}',
      `#${OVERLAY_ID}.show {`,
      '  display: flex;',
      '  animation: ovgFadeIn 0.18s ease-out;',
      '}',
      '@keyframes ovgFadeIn { from { opacity: 0; } to { opacity: 1; } }',
      '@keyframes ovgCardPop { from { opacity: 0; transform: translateY(12px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }',
      '@keyframes oggPulse { 0%, 100% { transform: scale(1); box-shadow: 0 0 0 3px #FDE047, 0 0 18px rgba(251, 191, 36, 0.92); } 50% { transform: scale(1.04); box-shadow: 0 0 0 6px #FEF08A, 0 0 28px rgba(245, 158, 11, 1); } }',
      '.ovg-card {',
      '  width: min(552px, 95vw);',
      '  background: #FFF8EA;',
      '  border: 3px solid #1E1B18;',
      '  border-radius: 24px;',
      '  box-shadow: 8px 8px 0 #1E1B18, 0 22px 48px rgba(30, 27, 24, 0.32);',
      '  padding: 20px 22px 18px;',
      '  color: #1E1B18;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 11px;',
      '  animation: ovgCardPop 0.24s cubic-bezier(0.2, 0.9, 0.3, 1.1);',
      '}',
      '.ovg-head {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '}',
      '.ovg-emoji-box {',
      '  width: 46px;',
      '  height: 46px;',
      '  border-radius: 15px;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 3px 3px 0 #1E1B18;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  font-size: 23px;',
      '  flex-shrink: 0;',
      '}',
      '.ovg-step-meta {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '  justify-content: flex-end;',
      '}',
      '.ovg-tag-pill {',
      '  font-size: 11.5px;',
      '  font-weight: 800;',
      '  padding: 4px 10px;',
      '  border-radius: 999px;',
      '  background: #FFFFFF;',
      '  border: 2px solid #1E1B18;',
      '  color: #1E1B18;',
      '}',
      '.ovg-counter {',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  color: #574B3F;',
      '  min-width: 34px;',
      '  text-align: right;',
      '}',
      '.ovg-img-wrap {',
      '  position: relative;',
      '  width: 100%;',
      '  aspect-ratio: 16 / 9;',
      '  border-radius: 14px;',
      '  overflow: hidden;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 0 4px 0 #1E1B18;',
      '  background: #F4E4C1;',
      '}',
      '.ovg-img-wrap img {',
      '  width: 100%;',
      '  height: 100%;',
      '  object-fit: cover;',
      '  display: block;',
      '}',
      '.ovg-title {',
      '  margin: 2px 0 0;',
      '  font-size: 18.5px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  line-height: 1.32;',
      '}',
      '.ovg-desc {',
      '  margin: 0;',
      '  font-size: 13.2px;',
      '  color: #3D332B;',
      '  line-height: 1.62;',
      '}',
      '.ovg-tip {',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  color: #78350F;',
      '  background: #FEF3C7;',
      '  border: 2px solid #1E1B18;',
      '  border-radius: 10px;',
      '  padding: 7px 11px;',
      '  line-height: 1.45;',
      '}',
      '.ovg-mid-bar {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '}',
      '.ovg-dots {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '}',
      '.ovg-dot {',
      '  width: 8px;',
      '  height: 8px;',
      '  border-radius: 999px;',
      '  background: #D6C7B2;',
      '  border: 1.5px solid #1E1B18;',
      '  cursor: pointer;',
      '  transition: width 0.2s ease, background 0.2s ease;',
      '  padding: 0;',
      '}',
      '.ovg-dot.is-active {',
      '  width: 24px;',
      '  background: #1E1B18;',
      '}',
      '.ovg-btn-visit {',
      '  appearance: none;',
      '  background: #DCFCE7;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  border-radius: 999px;',
      '  color: #14532D;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  padding: 5px 12px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-visit:hover { background: #BBF7D0; }',
      '.ovg-btn-golden {',
      '  appearance: none;',
      '  background: #FEF08A;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  border-radius: 999px;',
      '  color: #78350F;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  padding: 5px 12px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-golden:hover { background: #FDE047; }',
      '.ovg-foot {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding-top: 4px;',
      '  flex-wrap: wrap;',
      '}',
      '.ovg-foot-left, .ovg-foot-right {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  flex-wrap: wrap;',
      '}',
      '.ovg-btn-skip {',
      '  appearance: none;',
      '  background: transparent;',
      '  border: 1.5px dashed #78716C;',
      '  border-radius: 999px;',
      '  color: #574B3F;',
      '  font-size: 12px;',
      '  font-weight: 800;',
      '  padding: 6px 11px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-skip:hover { color: #1E1B18; border-color: #1E1B18; background: #F5EBD6; }',
      '.ovg-btn-skip-step {',
      '  appearance: none;',
      '  background: #FAF0DC;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  border-radius: 999px;',
      '  color: #1E1B18;',
      '  font-size: 12.5px;',
      '  font-weight: 900;',
      '  padding: 7px 14px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-skip-step:hover { background: #FDE68A; }',
      '.ovg-btn-prev {',
      '  appearance: none;',
      '  background: #FFFFFF;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 3px 0 #1E1B18;',
      '  border-radius: 999px;',
      '  color: #1E1B18;',
      '  font-size: 12.5px;',
      '  font-weight: 900;',
      '  padding: 7px 14px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-prev:hover { background: #F5EBD6; }',
      '.ovg-btn-next {',
      '  appearance: none;',
      '  background: #1E1B18;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 0 4px 0 #78350F;',
      '  border-radius: 999px;',
      '  color: #FFF8EA;',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  padding: 8px 20px;',
      '  cursor: pointer;',
      '}',
      '.ovg-btn-next:hover { transform: translateY(-1px); background: #2D2620; }',
      '.ovg-btn-next.is-final {',
      '  background: #F59E0B;',
      '  color: #1E1B18;',
      '  box-shadow: 0 4px 0 #1E1B18;',
      '}',
      '.ovg-btn-next.is-final:hover { background: #FBBF24; }',
      /* Golden-Light Guide HUD, Top-Priority Skip Button (`z-index: 10080`), Spotlight & Toast */
      `#${GOLDEN_SKIP_BTN_ID} {`,
      '  position: fixed;',
      '  top: 12px;',
      '  right: 14px;',
      '  z-index: 10080;',
      '  appearance: none;',
      '  background: #FFFBEB;',
      '  color: #78350F;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 0 4px 0 #1E1B18, 0 10px 24px rgba(30, 27, 24, 0.28);',
      '  border-radius: 999px;',
      '  padding: 8px 16px;',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  cursor: pointer;',
      '  pointer-events: auto;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif;',
      '}',
      `#${GOLDEN_SKIP_BTN_ID}:hover { background: #FDE047; color: #1E1B18; transform: translateY(-1px); }`,
      `#${GOLDEN_BANNER_ID} {`,
      '  position: fixed;',
      '  top: 62px;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  z-index: 10075;',
      '  width: min(520px, calc(100vw - 28px));',
      '  background: #FFFBEB;',
      '  border: 3px solid #D97706;',
      '  border-radius: 18px;',
      '  box-shadow: 0 6px 0 #78350F, 0 18px 36px rgba(120, 53, 15, 0.32);',
      '  padding: 12px 16px;',
      '  color: #1E1B18;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 7px;',
      '  pointer-events: auto;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif;',
      '}',
      '.ogg-banner-top { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }',
      '.ogg-step-dots { display: inline-flex; align-items: center; gap: 5px; }',
      '.ogg-step-dot {',
      '  width: 20px;',
      '  height: 20px;',
      '  border-radius: 999px;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  font-size: 11px;',
      '  font-weight: 900;',
      '  border: 1.8px solid #1E1B18;',
      '  background: #FEF3C7;',
      '  color: #78350F;',
      '}',
      '.ogg-step-dot.current { background: #F59E0B; color: #1E1B18; box-shadow: 0 2px 0 #1E1B18; }',
      '.ogg-step-dot.done { background: #86EFAC; color: #14532D; }',
      '.ogg-title { font-size: 14.5px; font-weight: 900; color: #92400E; }',
      '.ogg-desc { font-size: 12.5px; font-weight: 700; color: #3D332B; line-height: 1.5; }',
      '.ogg-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }',
      '.ogg-cta-btn {',
      '  appearance: none;',
      '  background: #FDE047;',
      '  border: 2px solid #1E1B18;',
      '  box-shadow: 0 3px 0 #1E1B18;',
      '  border-radius: 999px;',
      '  padding: 5px 14px;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  cursor: pointer;',
      '}',
      '.ogg-cta-btn:hover { background: #FACC15; }',
      '.oasis-golden-guide-spotlight-btn {',
      '  position: relative;',
      '  z-index: 10076 !important;',
      '  animation: oggPulse 1.25s infinite ease-in-out !important;',
      '}',
      `#${GOLDEN_TOAST_ID} {`,
      '  position: fixed;',
      '  bottom: 84px;',
      '  left: 50%;',
      '  transform: translateX(-50%) translateY(10px);',
      '  z-index: 10085;',
      '  max-width: min(560px, 92vw);',
      '  background: #FEF3C7;',
      '  color: #78350F;',
      '  border: 2.5px solid #1E1B18;',
      '  box-shadow: 0 5px 0 #1E1B18, 0 14px 30px rgba(30, 27, 24, 0.30);',
      '  border-radius: 14px;',
      '  padding: 10px 16px;',
      '  font-size: 13px;',
      '  font-weight: 900;',
      '  text-align: center;',
      '  opacity: 0;',
      '  pointer-events: none;',
      '  transition: opacity 0.18s ease, transform 0.18s ease;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif;',
      '}',
      `#${GOLDEN_TOAST_ID}.show { opacity: 1; transform: translateX(-50%) translateY(0); }`,
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function ensureOverlay() {
    if (typeof document === 'undefined') return null;
    injectStyles();
    let el = document.getElementById(OVERLAY_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = OVERLAY_ID;
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.addEventListener('click', ev => {
        if (ev.target === el) close(true);
      });
      document.body.appendChild(el);
    }
    return el;
  }

  function visitStepScene(step) {
    if (!step) return;
    const eng = global.DioramaScene || global.DioramaEngine || null;
    if (eng && typeof eng.switchScene === 'function' && step.targetMap) {
      try {
        eng.switchScene(step.targetMap, step.spawnPos || null, { force: true, skipPicker: true });
      } catch (_) {}
    }
    close(true, { suppressAutoGolden: true });
  }

  function advanceOrClose() {
    if (currentIdx < STEPS.length - 1) {
      currentIdx += 1;
      render();
    } else {
      close(true);
    }
  }

  function render() {
    const el = ensureOverlay();
    if (!el) return;
    const lang = getLang();
    const ui = UI_I18N[lang] || UI_I18N.zh;
    el.setAttribute('aria-label', ui.dialogLabel);

    const rawStep = STEPS[currentIdx] || STEPS[0];
    const step = getLocalizedStep(rawStep, lang);
    const isFirst = currentIdx === 0;
    const isLast = currentIdx === STEPS.length - 1;

    const dotsHtml = STEPS.map((_, idx) => (
      `<button type="button" class="ovg-dot ${idx === currentIdx ? 'is-active' : ''}" data-ovg-dot="${idx}" aria-label="${esc(ui.stepAriaPrefix + (idx + 1) + ui.stepAriaSuffix)}"></button>`
    )).join('');

    el.innerHTML = `
      <div class="ovg-card">
        <div class="ovg-head">
          <div class="ovg-emoji-box" style="background:${esc(step.badgeBg)}">${esc(step.emoji)}</div>
          <div class="ovg-step-meta">
            <span class="ovg-tag-pill">${esc(step.tag)}</span>
            <span class="ovg-counter">${currentIdx + 1} / ${STEPS.length}</span>
          </div>
        </div>
        <div class="ovg-img-wrap">
          <img src="${esc(step.image)}" alt="${esc(step.title)}" loading="eager" onerror="this.onerror=null;this.src='maps/map_studio.webp'">
        </div>
        <h2 class="ovg-title">${esc(step.title)}</h2>
        <p class="ovg-desc">${esc(step.desc)}</p>
        <div class="ovg-tip">${esc(step.tip)}</div>
        <div class="ovg-mid-bar">
          <div class="ovg-dots" role="tablist" aria-label="${esc(ui.progressAria)}">${dotsHtml}</div>
          <div style="display:inline-flex;gap:6px;flex-wrap:wrap;align-items:center">
            <button type="button" class="ovg-btn-golden" id="ovg-btn-start-golden-guide">${esc(ui.startGoldenGuide)}</button>
            <button type="button" class="ovg-btn-visit" id="ovg-btn-visit">${esc(ui.visitNow)}</button>
          </div>
        </div>
        <div class="ovg-foot">
          <div class="ovg-foot-left">
            <button type="button" class="ovg-btn-skip" id="ovg-btn-skip">${esc(ui.skipAll)}</button>
            ${!isFirst ? `<button type="button" class="ovg-btn-prev" id="ovg-btn-prev">${esc(ui.prev)}</button>` : ''}
          </div>
          <div class="ovg-foot-right">
            <button type="button" class="ovg-btn-skip-step" id="ovg-btn-skip-step">${esc(ui.skipStep)}</button>
            <button type="button" class="ovg-btn-next ${isLast ? 'is-final' : ''}" id="ovg-btn-next">
              ${esc(isLast ? ui.finish : ui.next)}
            </button>
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-ovg-dot]').forEach(dotBtn => {
      dotBtn.addEventListener('click', () => {
        const idx = Number(dotBtn.getAttribute('data-ovg-dot') || 0);
        if (idx >= 0 && idx < STEPS.length) {
          currentIdx = idx;
          render();
        }
      });
    });

    const goldenBtn = el.querySelector('#ovg-btn-start-golden-guide');
    if (goldenBtn) {
      goldenBtn.addEventListener('click', () => {
        close(true, { suppressAutoGolden: true });
        OasisGoldenGuide.restart();
      });
    }

    const visitBtn = el.querySelector('#ovg-btn-visit');
    if (visitBtn) visitBtn.addEventListener('click', () => visitStepScene(rawStep));

    const skipBtn = el.querySelector('#ovg-btn-skip');
    if (skipBtn) skipBtn.addEventListener('click', () => close(true));

    const skipStepBtn = el.querySelector('#ovg-btn-skip-step');
    if (skipStepBtn) skipStepBtn.addEventListener('click', () => advanceOrClose());

    const prevBtn = el.querySelector('#ovg-btn-prev');
    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (currentIdx > 0) {
          currentIdx -= 1;
          render();
        }
      });
    }

    const nextBtn = el.querySelector('#ovg-btn-next');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => advanceOrClose());
    }
  }

  function bindGlobalKeys() {
    if (typeof document !== 'undefined' && !keydownBound) {
      keydownBound = true;
      document.addEventListener('keydown', ev => {
        if (!isModalOpen) return;
        if (ev.isComposing || ev.keyCode === 229) return;
        if (ev.key === 'Escape') {
          ev.preventDefault();
          close(true);
        } else if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          advanceOrClose();
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          if (currentIdx > 0) {
            currentIdx -= 1;
            render();
          }
        }
      });
    }
    if (typeof global.addEventListener === 'function' && !langListenerBound) {
      langListenerBound = true;
      const onLang = () => {
        if (isModalOpen) render();
        if (goldenActive) renderGoldenGuideDom();
      };
      global.addEventListener('oasis:langChanged', onLang);
      global.addEventListener('oasis:lang-changed', onLang);
    }
  }

  function open(resetToStart = true, opts = {}) {
    if (resetToStart) currentIdx = 0;
    openedWhileUnseen = !hasSeenGuide();
    onFinishCallback = typeof opts.onFinish === 'function' ? opts.onFinish : null;
    bindGlobalKeys();
    const el = ensureOverlay();
    if (!el) return false;
    isModalOpen = true;
    render();
    el.classList.add('show');
    return true;
  }

  function close(markSeen = true, closeOpts = {}) {
    const wasUnseen = openedWhileUnseen || !hasSeenGuide();
    openedWhileUnseen = false;
    if (markSeen) markGuideSeen();
    isModalOpen = false;
    const el = typeof document !== 'undefined' ? document.getElementById(OVERLAY_ID) : null;
    if (el) el.classList.remove('show');
    const cb = onFinishCallback;
    onFinishCallback = null;

    // Activate Post-Intro Golden-Light Strict Guided Mode right after initial intro modal closes!
    let startedGolden = false;
    if (markSeen && !closeOpts.suppressAutoGolden && !shouldAutoSkipGoldenGuide() && (wasUnseen || !isGoldenGuideDonePersisted())) {
      startedGolden = startGoldenGuide({ force: false });
    }

    if (cb) {
      try { cb(); } catch (_) {}
    } else if (!startedGolden && markSeen && global.OasisDailyCheckin && typeof global.OasisDailyCheckin.maybeAutoPromptAfterGuide === 'function') {
      try { global.OasisDailyCheckin.maybeAutoPromptAfterGuide(); } catch (_) {}
    }
    return true;
  }

  function init() {
    if (typeof global.window === 'undefined') return VisualGuide;
    bindGlobalKeys();
    bindGoldenCaptureInterceptors();
    tryBindGoldenStateEvents();
    let skipParam = false;
    try {
      const sp = new URLSearchParams(global.location.search || '');
      skipParam = sp.get('skipOnboard') === '1' || sp.get('skipGuide') === '1';
    } catch (_) {}

    if (!skipParam && !hasSeenGuide()) {
      setTimeout(() => {
        if (!isModalOpen) open(true);
      }, 450);
    }
    return VisualGuide;
  }

  const VisualGuide = {
    VERSION: MODULE_VERSION,
    STEPS,
    GoldenGuide: OasisGoldenGuide,
    init,
    open,
    close,
    skipStep: advanceOrClose,
    startGoldenGuide: () => OasisGoldenGuide.restart(),
    isOpen: () => isModalOpen,
    hasSeen: hasSeenGuide,
    resetSeen: () => {
      try { if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    },
  };

  global.OasisVisualGuide = VisualGuide;
  global.OasisGoldenGuide = OasisGoldenGuide;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.VisualGuide = VisualGuide;
  global.OasisModules.GoldenGuide = OasisGoldenGuide;
  if (typeof global.OasisModules.register === 'function') {
    try {
      global.OasisModules.register(MODULE_NAME, VisualGuide);
      global.OasisModules.register('GoldenGuide', OasisGoldenGuide);
    } catch (_) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
