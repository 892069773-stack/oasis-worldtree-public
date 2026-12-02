/**
 * modules/visual_guide_carousel.js — 绿洲工区 5 步自然语言带图导览卡
 * Route: 我的工区 -> 世界树 -> 本部门 Skill 基地 -> Top Skill -> 后花园 & 星光抽卡/兑换
 * Aesthetic: Warm Storybook Parchment (#FFF8EA) + Crisp Black Border (3px solid #1E1B18)
 * Supports zh / en / ja + per-step "跳过本步" + whole-guide "跳过 ×" + scene teleport.
 *
 * Exports: `window.OasisVisualGuide` & `window.OasisModules.VisualGuide`
 */
(function (global) {
  'use strict';

  const MODULE_NAME = 'VisualGuide';
  const MODULE_VERSION = '32.6.0-visual-guide-5stop';
  const STORAGE_KEY = 'oasis_visual_guide_seen_v32';
  const STYLE_ID = 'oasis-visual-guide-style';
  const OVERLAY_ID = 'oasis-visual-guide-overlay';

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

  const UI_I18N = {
    zh: {
      dialogLabel: '全球产品研发中心工区导览',
      skipAll: '跳过 ×',
      skipStep: '跳过本步',
      prev: '← 上一步',
      next: '下一步 →',
      finish: '🚀 开始逛逛',
      visitNow: '🚶 去这一站看看',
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
      image: 'maps/map_studio.webp?v=32.6',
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
      image: 'maps/map_sanctuary.webp?v=32.6',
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
      image: 'maps/dept_farm_01.webp?v=32.6',
      tag: '③ 本部门 Skill 基地 · 原创上传 +35✨ & 灵宠串门 +5~10✨',
      title: '在本部门 Skill 基地分享好工具、带灵宠串门',
      desc: '平时写周报、查日志、跑翻译顺手攒下的提示词或脚本，上传到「本部门 Skill 基地」就能种进木框田里（真实原创每次 +35✨，每周最多奖励 2 次，搬运已下载的作品会自动拦截不加分）。还能领养或 DIY 专属灵宠，每天去隔壁部门串门带回实用 Skill（每日最多 3 次，每次 +5~10✨）。',
      tip: '💡 高星级灵宠去隔壁基地串门时，能额外带来 +10%~+30% 星光加成！',
      en: {
        tag: '③ Dept Skill Base · Original Upload +35✨ & Pet Raid +5~10✨',
        title: 'Share Practical Skills & Visit Neighbor Bases with Your Pet',
        desc: 'Upload your own genuinely useful prompts or scripts at your Dept Skill Base (+35✨ per original upload, up to 2 rewarded uploads/week; re-uploading downloaded skills is blocked with 0✨). Bring your DIY or Gacha pet to neighbor bases to grab handy Skills (+5~10✨, up to 3x/day).',
        tip: '💡 Higher-star pets grant +10% to +30% bonus Starlight during neighbor visits!',
      },
      ja: {
        tag: '③ 自部門スキル基地・オリジナル投稿 +35✨ & ペット訪問 +5~10✨',
        title: '自部門スキル基地で便利ツール共有＆隣の基地へお出かけ',
        desc: '普段使っている便利なプロンプトやスクリプトを投稿すると +35✨（週2回まで・ダウンロード済みの再投稿は自動ブロックで0✨）。DIYやガチャの相棒ペットと一緒に他部門の基地を訪ねると1日3回まで +5〜10✨ もらえます。',
        tip: '💡 高レアのペットを連れていると、訪問時のスターライトが +10%〜+30% アップ！',
      },
    }),
    Object.freeze({
      id: 'gallery',
      emoji: '🏆',
      badgeBg: '#EDE9FE',
      targetMap: 'gallery',
      spawnPos: { x: 0.500, y: 0.745 },
      image: 'maps/map_gallery.webp?v=32.6',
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
      targetMap: 'courtyard_jp',
      spawnPos: { x: 0.655, y: 0.675 },
      image: 'maps/map_courtyard_jp.webp?v=32.6',
      tag: '⑤ 后花园 & 星光抽卡/兑换 · 60✨抽萌宠穿搭 · 攒星光换周边',
      title: '去四国后花园听黑胶看彩蛋，抽萌宠或攒星光换好礼',
      desc: '工区西门外就是中 / 日 / 新 / 美四座超开阔后花园：点庭院黑胶唱片机自由切歌、逛匿名朋友圈、找彩蛋角色过招。平时想轻松爽一把，点顶栏「🎰 星光抽卡」（60✨单抽 / 540✨十连，含高加成萌宠与 0.6% 实物小周边幸运券）；长期坚持打卡分享，还能去「🎁 星光兑换」凭匿名兑换码换限定贴纸礼券（880✨）和星光萌宠保温随行杯（2,280✨）！',
      tip: '🎉 每一站都可以按自己节奏慢慢逛，随时点顶栏【📖 新手指引】就能重看本导览。',
      en: {
        tag: '⑤ Courtyards, Gacha & Store · 60✨ Pulls & Physical Merch',
        title: 'Chill in 4 Courtyards, Spin Vinyls, Pull Gacha & Redeem Merch',
        desc: 'Step out the west gate into CN / JP / SG / US courtyards: spin the vinyl jukebox, browse Moments, and chat with cameo heroes. Spend 60✨ on Starlight Gacha for cute outfits, bonus pets & 0.6% mini-swag tickets—or save up steadily for coffee vouchers (880✨) and the insulated tumbler (2,280✨) via anonymous codes!',
        tip: '🎉 Explore at your own pace—click [📖 Guide] in the top bar anytime to reopen this tour.',
      },
      ja: {
        tag: '⑤ 4つの庭園＆ガチャ・交換所・60✨ガチャ＆実物グッズ交換',
        title: '裏庭でレコード＆キャラ交流、星光ガチャや実物グッズ交換へ',
        desc: '西門を出ると中・日・新・米の4つの広い庭園！レコードプレイヤーでBGM変更や匿名モーメンツ、ゲストキャラとの会話が楽しめます。60✨で回せる「🎰 星光ガチャ」（限定ペットや確率0.6%ミニグッズ引換券）や、コツコツ貯めて匿名コードで引き換えるコーヒー券（880✨）・保温タンブラー（2,280✨）も充実！',
        tip: '🎉 マイペースで散策しましょう。上部の【📖 ガイド】からいつでも見返せます。',
      },
    }),
  ]);

  let currentIdx = 0;
  let isModalOpen = false;
  let onFinishCallback = null;
  let keydownBound = false;
  let langListenerBound = false;

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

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
      '.ovg-card {',
      '  width: min(540px, 95vw);',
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
      '  gap: 10px;',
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
    close(true);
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
          <button type="button" class="ovg-btn-visit" id="ovg-btn-visit">${esc(ui.visitNow)}</button>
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
      };
      global.addEventListener('oasis:langChanged', onLang);
      global.addEventListener('oasis:lang-changed', onLang);
    }
  }

  function open(resetToStart = true, opts = {}) {
    if (resetToStart) currentIdx = 0;
    onFinishCallback = typeof opts.onFinish === 'function' ? opts.onFinish : null;
    bindGlobalKeys();
    const el = ensureOverlay();
    if (!el) return false;
    isModalOpen = true;
    render();
    el.classList.add('show');
    return true;
  }

  function close(markSeen = true) {
    if (markSeen) markGuideSeen();
    isModalOpen = false;
    const el = typeof document !== 'undefined' ? document.getElementById(OVERLAY_ID) : null;
    if (el) el.classList.remove('show');
    const cb = onFinishCallback;
    onFinishCallback = null;
    if (cb) {
      try { cb(); } catch (_) {}
    } else if (markSeen && global.OasisDailyCheckin && typeof global.OasisDailyCheckin.maybeAutoPromptAfterGuide === 'function') {
      try { global.OasisDailyCheckin.maybeAutoPromptAfterGuide(); } catch (_) {}
    }
    return true;
  }

  function init() {
    if (typeof global.window === 'undefined') return VisualGuide;
    bindGlobalKeys();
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
    init,
    open,
    close,
    skipStep: advanceOrClose,
    isOpen: () => isModalOpen,
    hasSeen: hasSeenGuide,
    resetSeen: () => {
      try { if (global.localStorage) global.localStorage.removeItem(STORAGE_KEY); } catch (_) {}
    },
  };

  global.OasisVisualGuide = VisualGuide;
  global.OasisModules = global.OasisModules || {};
  global.OasisModules.VisualGuide = VisualGuide;
  if (typeof global.OasisModules.register === 'function') {
    try { global.OasisModules.register(MODULE_NAME, VisualGuide); } catch (_) {}
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
