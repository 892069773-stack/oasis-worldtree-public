/**
 * ============================================================================
 * 《绿洲工区 · 全球产品事业群》 Warm-Parchment 5-Stop Natural Guide & Dept Skill Base Map
 * File: `modules/cozy_onboarding.js` (v32.6)
 *
 * Route (every step skippable via 「跳过本步」):
 *   ① 我的工区（全球产品事业群工区）：挂今日头顶状态 (+10✨)
 *   ② 世界树：公开心声或 🔒 匿名与 BP 对话 (+10✨)
 *   ③ 本部门 Skill 基地：原创上传 (+35✨) & 灵宠串门 (+5~10✨)
 *   ④ GPD Top Skill：给试用过的工具打人工评分 (+8✨)
 *   ⑤ 后花园 & 星光抽卡/兑换：逛四国庭院黑胶彩蛋、60✨抽卡或兑周边
 *
 * Preserves full backward-compatible API on `window.OasisModules.CozyOnboarding`
 * & `window.OasisModules.XiaoduGuide` + 11-Dept Skill Base Guide Map modal.
 * ============================================================================
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'oasis_xiaodu_mvp_guide_v326';
  const STYLE_ID = 'xiaodu-mvp-guide-styles';
  const TRACKER_ID = 'genshin-quest-tracker';
  const COLLAPSED_PILL_ID = 'xiaodu-collapsed-pill';
  const PILL_ID = TRACKER_ID;
  const HANDBOOK_MODAL_ID = 'xiaodu-handbook-modal';
  const ACTIVE_BODY_CLASS = 'xiaodu-guide-active';
  const STEP_REWARD_PTS = 5;
  const TOTAL_STEPS = 5;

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
      if (global.OasisI18n && typeof global.OasisI18n.getLang === 'function') {
        const l = String(global.OasisI18n.getLang() || 'zh').toLowerCase();
        if (l.startsWith('en')) return 'en';
        if (l.startsWith('ja')) return 'ja';
      }
    } catch (_) {}
    return 'zh';
  }

  const I18N_UI = {
    zh: {
      trackerTitle: '🐶 绿洲漫游向导',
      mapBtn: '🗺️ 导览图',
      goldenBtn: '✨ 金光指引',
      goldenFullBtn: '✨ 开启实机金光指引',
      collapseBtn: '收起',
      skipAllBtn: '全部跳过',
      skipStepBtn: '跳过本步',
      goBtn: '去看看 →',
      donePill: '🐶 5步已完成 · 点我开导览图',
      collapsedPrefix: '🐶 绿洲向导',
      stepDoneToast: s => `✨ 漫游第 ${s} 站打卡！额外获得 +${STEP_REWARD_PTS}✨`,
      moodDonePrefix: '今日状态：',
      handbookTitle: '🐶 绿洲全岛导览手册',
      progressLabel: '漫游进度',
      tabMap: '🗺️ 全岛与角色田园地图',
      tabQuests: '🧭 5站漫游路线',
      tabFaq: '❓ 实用问答',
      closeBtn: '✕ 关闭',
      doneBadge: '已完成 ✓',
      hubHeading: '✨ 绿洲核心功能区域（点一下直达）',
      farmHeading: '🌾 三大匿名角色 × 四国主题 Skill 田园（点一下直达）',
      homeBadge: '推荐',
      teleportHint: '点击直达',
      btnPlaza: '🏛️ 中央广场',
      btnTree: '🌳 去世界树',
      btnBp: '🔒 匿名找 BP',
      btnWorkshop: '🌾 Skill 菜园广场',
      btnGallery: '🏆 GPD Top Skill',
      btnCourtyard: '🌸 四国后花园',
      btnGacha: '🎰 星光抽卡大厅',
      btnPalace: '🎁 星光兑换',
    },
    en: {
      trackerTitle: '🐶 Oasis Tour',
      mapBtn: '🗺️ Map',
      goldenBtn: '✨ Golden Guide',
      goldenFullBtn: '✨ Start Golden In-Map Guide',
      collapseBtn: 'Collapse',
      skipAllBtn: 'Skip All',
      skipStepBtn: 'Skip Step',
      goBtn: 'Visit →',
      donePill: '🐶 Tour Complete · Open Map',
      collapsedPrefix: '🐶 Oasis Tour',
      stepDoneToast: s => `✨ Stop ${s} visited! +${STEP_REWARD_PTS}✨`,
      moodDonePrefix: 'Today’s status: ',
      handbookTitle: '🐶 GPD Oasis Guidebook',
      progressLabel: 'Progress',
      tabMap: '🗺️ Island & Skill Gardens',
      tabQuests: '🧭 5-Stop Tour',
      tabFaq: '❓ Quick FAQ',
      closeBtn: '✕ Close',
      doneBadge: 'Done ✓',
      hubHeading: '✨ Core Oasis Zones (Click to Teleport)',
      farmHeading: '🌾 3 Role Zones × 4 Country Skill Gardens (Click to Visit)',
      homeBadge: 'Role',
      teleportHint: 'Teleport',
      btnPlaza: '🏛️ Central Plaza',
      btnTree: '🌳 World Tree',
      btnBp: '🔒 Anon BP Chat',
      btnWorkshop: '🌾 Skill Garden Plaza',
      btnGallery: '🏆 GPD Top Skill',
      btnCourtyard: '🌸 Courtyards',
      btnGacha: '🎰 Gacha Hall',
      btnPalace: '🎁 Store',
    },
    ja: {
      trackerTitle: '🐶 オアシス案内',
      mapBtn: '🗺️ マップ',
      goldenBtn: '✨ 金光案内',
      goldenFullBtn: '✨ 実機金光ガイドを開始',
      collapseBtn: '折りたたむ',
      skipAllBtn: '全スキップ',
      skipStepBtn: 'このステップをスキップ',
      goBtn: '行く →',
      donePill: '🐶 5ステップ完了・マップを開く',
      collapsedPrefix: '🐶 オアシス案内',
      stepDoneToast: s => `✨ ステップ ${s} クリア！ +${STEP_REWARD_PTS}✨`,
      moodDonePrefix: '今日の状態：',
      handbookTitle: '🐶 国際事業部オアシス案内手帳',
      progressLabel: '進捗',
      tabMap: '🗺️ 全体＆役割菜園マップ',
      tabQuests: '🧭 5スポット案内',
      tabFaq: '❓ よくある質問',
      closeBtn: '✕ 閉じる',
      doneBadge: '完了 ✓',
      hubHeading: '✨ コアエリア一覧（クリックで移動）',
      farmHeading: '🌾 3大役割 × 4カ国テーマ Skill 菜園（クリックで訪問）',
      homeBadge: 'おすすめ',
      teleportHint: 'クリックで移動',
      btnPlaza: '🏛️ 中央プラザ',
      btnTree: '🌳 世界樹へ',
      btnBp: '🔒 匿名BP相談',
      btnWorkshop: '🌾 Skill 菜園広場',
      btnGallery: '🏆 GPD Top Skill',
      btnCourtyard: '🌸 4つの庭園',
      btnGacha: '🎰 星光ガチャホール',
      btnPalace: '🎁 星光交換所',
    },
  };

  // --------------------------------------------------------------------------
  // 1. Shared Contracts: 11 Dept Skill Bases (Zero Person Names!), Hubs, 5 Stops
  // --------------------------------------------------------------------------
  const DEPT_FARMS_11 = Object.freeze([
    Object.freeze({ idx: 0, deptId: 'dept_agent', mapKey: 'workshop', bg: 'maps/dept_farm_01.webp', name: '国际化海外业务组', nameEn: 'Global Overseas Business', nameJa: 'グローバル海外事業', farmName: '晴空椰林 Skill 基地', icon: '🌴', isHome: true, lead: '本部门驻地伙伴', desc: '咱们自己的主场基地！找掌柜上传原创实用 Skill（+35✨，每周限奖2次），带灵宠守田或串门。' }),
    Object.freeze({ idx: 1, deptId: 'dept_search', mapKey: 'neighbor', neighborIdx: 0, bg: 'maps/dept_farm_02.webp', name: '搜索架构组', nameEn: 'Search Architecture', nameJa: '検索アーキテクチャ', farmName: '金穗水车 Skill 基地', icon: '🌾', isHome: false, lead: '搜索架构伙伴', desc: '暖金麦田里有许多慢查询排查与日志诊断脚本，带灵宠来串门直接复用。' }),
    Object.freeze({ idx: 2, deptId: 'dept_multimodal', mapKey: 'neighbor', neighborIdx: 1, bg: 'maps/dept_farm_03.webp', name: '多模态技术组', nameEn: 'Multimodal AI', nameJa: 'マルチモーダル技術', farmName: '星露花谷 Skill 基地', icon: '🔮', isHome: false, lead: '多模态技术伙伴', desc: '设计走查、多语种会议纪要整理模板都在这片花谷里。' }),
    Object.freeze({ idx: 3, deptId: 'dept_growth', mapKey: 'neighbor', neighborIdx: 2, bg: 'maps/dept_farm_04.webp', name: '海外增长业务组', nameEn: 'Global Growth', nameJa: '海外グロース', farmName: '蜜桃暖风 Skill 基地', icon: '🍑', isHome: false, lead: '海外增长伙伴', desc: '海外节庆活动文案与投放素材自检清单随取随用。' }),
    Object.freeze({ idx: 4, deptId: 'dept_infra', mapKey: 'neighbor', neighborIdx: 3, bg: 'maps/dept_farm_05.webp', name: '云原生基建组', nameEn: 'Cloud Infra', nameJa: 'クラウド基盤', farmName: '苍翠松溪 Skill 基地', icon: '🌲', isHome: false, lead: '云原生基建伙伴', desc: '报警降噪、扩缩容巡检与五分钟复盘模板一键打包下载。' }),
    Object.freeze({ idx: 5, deptId: 'dept_data', mapKey: 'neighbor', neighborIdx: 4, bg: 'maps/dept_farm_06.webp', name: '数据智能平台组', nameEn: 'Data Platform', nameJa: 'データ基盤', farmName: '晶泉石阶 Skill 基地', icon: '💧', isHome: false, lead: '数据平台伙伴', desc: '跨表对账 SQL 生成器与指标异动归因小工具常驻展出。' }),
    Object.freeze({ idx: 6, deptId: 'dept_security', mapKey: 'neighbor', neighborIdx: 5, bg: 'maps/dept_farm_07.webp', name: '安全与合规护栏组', nameEn: 'Trust & Safety', nameJa: '安全・コンプライアンス', farmName: '翠竹青石 Skill 基地', icon: '🎋', isHome: false, lead: '安全合规伙伴', desc: '上线前敏感信息脱敏与多地区合规自查表都在这里。' }),
    Object.freeze({ idx: 7, deptId: 'dept_product', mapKey: 'neighbor', neighborIdx: 6, bg: 'maps/dept_farm_08.webp', name: '核心产品体验组', nameEn: 'Product Experience', nameJa: 'プロダクト体験', farmName: '向日葵风车 Skill 基地', icon: '🌻', isHome: false, lead: '产品体验伙伴', desc: '讨论纪要快速梳理成一页需求说明的顺手提示词。' }),
    Object.freeze({ idx: 8, deptId: 'dept_eval', mapKey: 'neighbor', neighborIdx: 7, bg: 'maps/dept_farm_09.webp', name: '评测与质量标准组', nameEn: 'Quality & Eval', nameJa: '品質・評価基準', farmName: '白石星盘 Skill 基地', icon: '⭐', isHome: false, lead: '质量评测伙伴', desc: '改提示词前跑一遍回归测试集，省心少踩坑。' }),
    Object.freeze({ idx: 9, deptId: 'dept_platform', mapKey: 'neighbor', neighborIdx: 8, bg: 'maps/dept_farm_10.webp', name: '研发效能工程组', nameEn: 'Dev Productivity', nameJa: '開発生産性', farmName: '红砖钟楼 Skill 基地', icon: '🧱', isHome: false, lead: '研发效能伙伴', desc: '代码变更自动整理成通俗发版说明，帮大家准点收工。' }),
    Object.freeze({ idx: 10, deptId: 'dept_ops', mapKey: 'neighbor', neighborIdx: 9, bg: 'maps/dept_farm_11.webp', name: '本地化与用户运营组', nameEn: 'Localization & Ops', nameJa: 'ローカライズ・運営', farmName: '樱花茶垄 Skill 基地', icon: '🌸', isHome: false, lead: '本地化运营伙伴', desc: '多语种用户反馈一分钟分类提炼重点，地道又实用。' }),
  ]);

  const PUBLIC_HUB_ANCHORS_5 = Object.freeze([
    Object.freeze({
      id: 'pub_studio',
      mapKey: 'studio',
      icon: '🏢',
      name: '全球产品事业群工区 / 我的工区',
      nameEn: 'GPD Workspace / My Workspace',
      nameJa: '国際事業部 / マイワークスペース',
      subTitle: '挂头顶状态 (+10✨) · 西门通四国后花园 · 北门通中央广场',
      subTitleEn: 'Overhead Status (+10✨) · West to Courtyards · North to Plaza',
      subTitleJa: '頭上ステータス (+10✨)・西門から庭園・北門から中央プラザ',
      lead: '工区接待向导',
      desc: '安静舒适的全球产品事业群工区，支持中/美/新/日四大主题切换，每天挂个头顶状态立领 +10✨。',
    }),
    Object.freeze({
      id: 'pub_sanctuary',
      mapKey: 'sanctuary',
      icon: '🌳',
      name: '世界树（公开心声 & 🔒 匿名与 BP 对话）',
      nameEn: 'World Tree (Public Voice & 🔒 Anon BP Chat)',
      nameJa: '世界樹（公開ボイス & 🔒 匿名BP相談）',
      subTitle: '发团队建议 · 看官方落地回应 · 匿名倾诉（BP 完全不知道你是谁）',
      subTitleEn: 'Share team ideas · Read follow-ups · Private 1-on-1 BP support',
      subTitleJa: '提案・公式回答チェック・1対1の完全匿名BP相談',
      lead: '世界树守护向导',
      desc: '可公开发表想法，也可一键切到「🔒 匿名与 BP 对话」，每日首次参与 +10✨。',
    }),
    Object.freeze({
      id: 'pub_workshop',
      mapKey: 'skill_plaza',
      icon: '🌾',
      name: 'Skill 菜园广场（3大角色 × 4国田园）',
      nameEn: 'Skill Garden Plaza (3 Roles × 4 Maps)',
      nameJa: 'Skill 菜園広場（3役割 × 4庭園）',
      subTitle: '按 BizDriver / Architect / ProdBuilder 三大匿名角色逛四国主题田园分享 (+35✨)',
      subTitleEn: 'Browse 3 anonymous role zones × 4 country gardens & share Skills (+35✨)',
      subTitleJa: '3大匿名ロール×4カ国テーマ菜園でスキル共有＆探索 (+35✨)',
      lead: '菜园广场向导',
      desc: '先步入 Skill 菜园广场，从 7 大业务线分区（SynClub / Gravity / MediaGo / InApp / Facemoji / Simeji / Voiskey）任选入口，每个分区内都有中/美/新/日 4 座主题田园可供分享与串门淘宝！',
    }),
    Object.freeze({
      id: 'pub_gallery',
      mapKey: 'gallery',
      icon: '🏆',
      name: 'GPD Top Skill',
      nameEn: 'GPD Top Skill Hall',
      nameJa: 'GPD Top Skill 展示館',
      subTitle: '三大方向展厅 · 纯同事试用后人工打分 (+8✨/日)',
      subTitleEn: '3 Curated Wings · Pure Peer Trial Ratings (+8✨/day)',
      subTitleJa: '3大専門館・同僚のリアル試用評価 (+8✨/日)',
      lead: '展厅策展向导',
      desc: '按同事真实下载试用后的手工评分排榜，没有机器打分水分，好不好用一目了然。',
    }),
    Object.freeze({
      id: 'pub_courtyard',
      mapKey: 'courtyard_jp',
      icon: '🌸',
      name: '四国后花园庭院（黑胶唱片机 & 彩蛋）',
      nameEn: '4 Themed Courtyards (Vinyl Jukebox & Cameos)',
      nameJa: '4つのテーマ庭園（レコード＆ゲストキャラ）',
      subTitle: '中/日/新/美全景庭院 · 黑胶点歌 · 逛匿名动态 · 彩蛋角色互动',
      subTitleEn: 'CN/JP/SG/US Scenic Yards · Vinyl BGM · Moments · Cameos',
      subTitleJa: '中・日・新・米の庭園・BGM切替・匿名モーメンツ・キャラ交流',
      lead: '庭院漫步向导',
      desc: '走出工区西门即可漫步四国主题庭院，点唱片机切歌、看匿名朋友圈或与彩蛋角色过招。',
    }),
    Object.freeze({
      id: 'pub_gacha_hall',
      mapKey: 'gacha_hall',
      icon: '🎰',
      name: '星光抽卡大厅（多品类 SSR 萌宠 & 华服）',
      nameEn: 'Starlight Gacha Hall (Multi-Category SSR Pets & Outfits)',
      nameJa: '星光ガチャホール（SSRペット＆限定衣装）',
      subTitle: '工区东侧直达 · 直抽东方瑞兽/治愈萌兽/星灵奇幻/赛博机甲 5★ SSR 萌宠与华服',
      subTitleEn: 'East of Studio · Direct 5★ SSR Pets across 4 themes & Legendary Outfits',
      subTitleJa: 'スタジオ東門・多ジャンル5★SSRペット＆限定衣装を直接ガチャ',
      lead: '星盘抽卡向导',
      desc: '走入式星光抽卡圣殿，可试穿 5★ 华服或直接抽卡拿多品类萌宠与实物好礼（宠物自制券保留在星光商店直接兑换）！',
    }),
    Object.freeze({
      id: 'pub_palace',
      mapKey: 'palace',
      icon: '🎁',
      name: '星光兑换店',
      nameEn: 'Starlight Merch Store',
      nameJa: '星光交換所',
      subTitle: '880✨限定贴纸礼券 · 1,680✨桌垫 · 2,280✨绿洲萌熊随行杯',
      subTitleEn: '880✨ Sticker Voucher · 1,680✨ Desk Mat · 2,280✨ Tumbler',
      subTitleJa: '880✨ステッカー券・1,680✨デスクマット・2,280✨保温タンブラー',
      lead: '星光礼遇向导',
      desc: '长期参与攒够星光即可凭匿名兑换码领取实物周边！',
    }),
  ]);

  const QUICK_MOOD_OPTIONS = Object.freeze([
    Object.freeze({ id: 'super_high', icon: '🔥', label: '状态拉满', labelEn: 'Full Energy', labelJa: '絶好調', statusId: 'collab' }),
    Object.freeze({ id: 'good', icon: '😊', label: '顺顺利利', labelEn: 'Going Smoothly', labelJa: '順調', statusId: 'online' }),
    Object.freeze({ id: 'tired', icon: '☕', label: '咖啡续命中', labelEn: 'Fueled by Coffee', labelJa: 'コーヒー補給中', statusId: 'focus' }),
    Object.freeze({ id: 'stressed', icon: '🎧', label: '沉浸攻坚中', labelEn: 'Deep Focus (DND)', labelJa: '集中モード', statusId: 'ai_pair' }),
  ]);

  const BEGINNER_QUESTS_5 = Object.freeze([
    Object.freeze({
      step: 1,
      title: '① 我的工区：挂个今日头顶状态',
      titleEn: '① My Workspace: Set Overhead Status',
      titleJa: '① マイワークスペース：頭上ステータス設定',
      objective: '在全球产品事业群工区选一个今日状态（每日首次 +10✨）',
      objectiveEn: 'Pick your WeChat-style overhead status in GPD Workspace (+10✨/day)',
      objectiveJa: '国際事業部ワークスペースで今日の状態を選択（1日1回 +10✨）',
      doneText: '已在我的工区挂好状态！走北门去中央广场，走西门去后花园',
      doneTextEn: 'Status active! North gate leads to Plaza, west gate to Courtyards',
      doneTextJa: '設定完了！北門で中央プラザ、西門で裏庭へ移動できます',
      rewardPts: STEP_REWARD_PTS,
      targetMap: 'studio',
      targetKind: 'daily_mood',
      targetLabel: '全球产品事业群工区 / 我的工区',
    }),
    Object.freeze({
      step: 2,
      title: '② 世界树：逛心声或匿名找 BP',
      titleEn: '② World Tree: Public Voice or Anon BP Chat',
      titleJa: '② 世界樹：公開ボイス・匿名BP相談',
      objective: '去世界树发一条公开想法，或体验「🔒 匿名与 BP 对话」（+10✨/日）',
      objectiveEn: 'Post an idea at World Tree or try "🔒 Anonymous BP Chat" (+10✨/day)',
      objectiveJa: '世界樹で投稿、または「🔒 BPと匿名チャット」を体験（+10✨/日）',
      doneText: '已逛过世界树！随时都能来匿名倾诉或看公告回应',
      doneTextEn: 'Visited World Tree! Drop by anytime for anonymous support',
      doneTextJa: '世界樹を訪問しました！いつでも匿名で相談できます',
      rewardPts: STEP_REWARD_PTS,
      targetMap: 'sanctuary',
      targetKind: 'world_tree',
      fallbackPos: { x: 0.500, y: 0.560 },
      standPos: { x: 0.500, y: 0.735 },
      targetLabel: '世界树',
    }),
    Object.freeze({
      step: 3,
      title: '③ Skill 菜园广场：按角色逛 4 国田园分享',
      titleEn: '③ Skill Garden Plaza: 3 Roles × 4 Gardens',
      titleJa: '③ Skill 菜園広場：3役割×4庭園を巡る',
      objective: '先进入 Skill 菜园广场，选 BizDriver / Architect / ProdBuilder 任一角色逛四国田园分享（+35✨）',
      objectiveEn: 'Enter Skill Garden Plaza & pick BizDriver / Architect / ProdBuilder to explore 4 country gardens (+35✨)',
      objectiveJa: 'Skill 菜園広場から役割を選び、4カ国テーマ菜園でスキル共有・探索（+35✨）',
      doneText: '已到访 Skill 菜园广场！可随时在 7 大业务线 × 4 国田园分享串门',
      doneTextEn: 'Visited Skill Garden Plaza! Explore all 3 roles × 4 country gardens anytime',
      doneTextJa: 'Skill 菜園広場を訪問しました！全12区画の匿名菜園へいつでも行けます',
      rewardPts: STEP_REWARD_PTS,
      targetMap: 'skill_plaza',
      targetKind: 'skill_plaza',
      fallbackPos: { x: 0.500, y: 0.420 },
      standPos: { x: 0.500, y: 0.540 },
      targetLabel: 'Skill 菜园广场',
    }),
    Object.freeze({
      step: 4,
      title: '④ GPD Top Skill：看同事真实试用榜',
      titleEn: '④ GPD Top Skill: Peer-Rated Hall',
      titleJa: '④ GPD Top Skill：同僚の試用評価館',
      objective: '走进 GPD Top Skill 展厅，给下载试用过的工具打人工评分（+8✨/日）',
      objectiveEn: 'Visit GPD Top Skill Hall & rate tools you downloaded and tried (+8✨/day)',
      objectiveJa: 'GPD Top Skill展示館を見学し、試用したツールを評価（+8✨/日）',
      doneText: '已逛过 GPD Top Skill 展厅！三大专业分馆随时开放',
      doneTextEn: 'Visited GPD Top Skill Hall! All 3 wings are open anytime',
      doneTextJa: 'GPD Top Skill展示館を訪問しました！3つの専門館も自由に見学可能',
      rewardPts: STEP_REWARD_PTS,
      targetMap: 'gallery',
      targetKind: 'gallery',
      fallbackPos: { x: 0.500, y: 0.625 },
      standPos: { x: 0.500, y: 0.745 },
      targetLabel: 'GPD Top Skill',
    }),
    Object.freeze({
      step: 5,
      title: '⑤ 后花园 & 星光抽卡 / 实物兑换',
      titleEn: '⑤ Courtyards, Gacha & Merch Store',
      titleJa: '⑤ 裏庭＆星光ガチャ・実物交換',
      objective: '去四国后花园听黑胶看彩蛋，试试 60✨ 星光抽卡或看看星光兑换店',
      objectiveEn: 'Chill in the Courtyards, try 60✨ Starlight Gacha, or browse the Merch Store',
      objectiveJa: '4つの庭園を散策し、60✨星光ガチャや実物グッズ交換所をチェック',
      doneText: '5 站全逛完啦！按自己的节奏慢慢玩吧',
      doneTextEn: 'All 5 stops explored! Enjoy Oasis at your own pace',
      doneTextJa: '5スポットすべて制覇！マイペースで楽しみましょう',
      rewardPts: STEP_REWARD_PTS,
      targetMap: 'courtyard_jp',
      targetKind: 'courtyard_or_gacha_or_palace',
      fallbackPos: { x: 0.655, y: 0.675 },
      standPos: { x: 0.655, y: 0.675 },
      targetLabel: '后花园 & 星光抽卡/兑换',
    }),
  ]);

  const FAQ_PLAIN_CARDS_5 = Object.freeze([
    Object.freeze({
      num: '01',
      icon: '🖱️',
      q: '1. 怎么走路、进门和互动？',
      a: '直接用鼠标点地面就会走过去，点大门、人物、唱片机或展台会自动走近打开；习惯键盘也可以用 WASD 走动、按 [E] 互动。每一步向导如果不想做，直接点「跳过本步」就行。',
      qEn: '1. How do I move, enter doors, and interact?',
      aEn: 'Click anywhere on the ground to walk, or click doors, NPCs, vinyl players, and pedestals directly. WASD + [E] also works. Every guide step has a "Skip Step" button.',
      qJa: '1. 移動や扉の出入り・操作方法は？',
      aJa: '地面クリックで移動、扉・キャラ・レコード・展示台をクリックすると自動で近づいて開きます。WASD＋[E]キーでも操作可能。案内は「このステップをスキップ」でいつでも飛ばせます。',
    }),
    Object.freeze({
      num: '02',
      icon: '🔒',
      q: '2. 在世界树匿名倾诉或找 BP 对话，真的不知道我是谁吗？',
      a: '真的完全不知道！全站不采集姓名、工号和邮箱，「🔒 匿名与 BP 对话」只用随机匿名会话码来收发一对一回音，BP 和管理员都无法反查到个人。',
      qEn: '2. Is World Tree & BP Whisper truly anonymous?',
      aEn: 'Yes, 100%. No real names, employee IDs, or emails are stored. "🔒 Anonymous Chat with BP" uses a random session token so neither BP nor admins know your identity.',
      qJa: '2. 世界樹の投稿やBPとのチャットは本当に匿名ですか？',
      aJa: 'はい、完全匿名です！氏名・社員番号・メールアドレスは一切保存されず、「🔒 BPと匿名チャット」はランダムな匿名コードのみでやり取りするため個人は特定されません。',
    }),
    Object.freeze({
      num: '03',
      icon: '✨',
      q: '3. 星光怎么攒？每天大概要花多少时间？',
      a: '每天花半分钟就能拿满日常星光：挂头顶状态 +10✨、去世界树留言或匿名倾诉 +10✨、给试用过的 Skill 打人工评分 +8✨、带灵宠去隔壁基地串门最多 3 次（每次 +5~10✨）；分享真实原创 Skill 每次 +35✨（每周最多奖 2 次），在线挂机每小时 +4✨（未领上限 24✨）。',
      qEn: '3. How do I earn Starlight without grinding?',
      aEn: 'Daily check-in (+10✨), World Tree/BP post (+10✨), rating a tried Skill (+8✨), up to 3 neighbor pet visits (+5~10✨ each), original Skill uploads (+35✨, max 2/week), plus +4✨/h idle yield (capped at 24✨).',
      qJa: '3. スターライトはどうやって貯めますか？',
      aJa: '毎日のステータス設定 (+10✨)、世界樹/BP相談 (+10✨)、試用スキルの評価 (+8✨)、ペット訪問1日3回 (+5~10✨)、オリジナルスキル投稿 (+35✨・週2回まで)、放置収入 (+4✨/時・上限24✨) で無理なく貯まります。',
    }),
    Object.freeze({
      num: '04',
      icon: '🎰',
      q: '4. 星光抽卡和星光兑换店有什么区别？',
      a: '想随时爽一把就点顶栏「🎰 星光抽卡」（60✨单抽 / 540✨十连），能抽穿搭、高星级加成灵宠（串门加成 +10%~+30%，与 DIY 灵宠并存）及 0.6% 实物小周边幸运券；想稳稳换心仪周边就攒星光去「🎁 星光兑换」换限定贴纸礼券（880✨）、护腕桌垫（1,680✨）、绿洲萌熊保温随行杯（2,280✨）等。',
      qEn: '4. What is the difference between Starlight Gacha and the Store?',
      aEn: 'Starlight Gacha (60✨/pull) gives fun instant outfits, +10%~+30% raid-bonus pets, and 0.6% mini-swag lucky tickets. The Redemption Store lets you save steadily for guaranteed coffee vouchers (880✨), desk mats (1,680✨), and tumblers (2,280✨).',
      qJa: '4. 星光ガチャと星光交換所の違いは？',
      aJa: '「🎰 星光ガチャ」(60✨)は衣装や訪問ボーナス(+10%〜+30%)付きペット、0.6%ミニグッズ券が気軽に当たります。「🎁 星光交換所」はコツコツ貯めてコーヒー券(880✨)や保温タンブラー(2,280✨)と確実に交換できます。',
    }),
    Object.freeze({
      num: '05',
      icon: '🛡️',
      q: '5. 为什么下载别人的 Skill 改个名字重传拿不到分？',
      a: '为了保护认真写工具的同事，系统会记录下载指纹并比对全库相似度，搬运或重复上传会被自动拦截且不发星光；同时所有榜单取消机器评分，全部改为同事下载试用后的真实人工打分。',
      qEn: '5. Why are re-uploaded Skills blocked from earning points?',
      aEn: 'To keep rewards fair for creators, downloaded Skills leave a local fingerprint and uploads are checked for similarity. Re-uploads are blocked with 0✨, and all rankings use real peer ratings instead of AI scores.',
      qJa: '5. 他人のスキルを再投稿してもポイントがもらえないのはなぜ？',
      aJa: '作成者を守るため、ダウンロード履歴と類似度チェックで再投稿やコピーを自動ブロック（0✨）しています。またランキングもAI採点を廃止し、同僚のリアルな試用評価のみで決まります。',
    }),
  ]);

  // --------------------------------------------------------------------------
  // 2. Internal State & Persistence
  // --------------------------------------------------------------------------
  let initialized = false;
  let dsBound = false;
  let langBound = false;
  let skipped = false;
  let trackerCollapsed = false;
  let handbookOpen = false;
  let handbookTab = 'map';
  let trailFollowingActive = false;
  let stepDone = { 1: false, 2: false, 3: false, 4: false, 5: false };
  let stepSkipped = { 1: false, 2: false, 3: false, 4: false, 5: false };
  let rewardsClaimed = { 1: false, 2: false, 3: false, 4: false, 5: false };
  let pickedMoodLabel = '';
  let syncIntervalId = null;
  let domObserver = null;
  let handbookEscListener = null;

  function getDS() { return global.DioramaState || null; }
  function getState() {
    const ds = getDS();
    return ds && ds.state && typeof ds.state === 'object' ? ds.state : null;
  }
  function getEngine() { return global.DioramaScene || global.DioramaEngine || null; }

  function loadPersisted() {
    try {
      if (global.localStorage && typeof global.localStorage.getItem === 'function') {
        const raw = global.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return;
        skipped = Boolean(parsed.skipped);
        trackerCollapsed = Boolean(parsed.collapsed);
        if (parsed.pickedMoodLabel) pickedMoodLabel = String(parsed.pickedMoodLabel);
        for (let i = 1; i <= TOTAL_STEPS; i++) {
          if (parsed.stepDone && typeof parsed.stepDone === 'object') {
            stepDone[i] = Boolean(parsed.stepDone[i]);
          }
          if (parsed.stepSkipped && typeof parsed.stepSkipped === 'object') {
            stepSkipped[i] = Boolean(parsed.stepSkipped[i]);
          }
          if (parsed.rewardsClaimed && typeof parsed.rewardsClaimed === 'object') {
            rewardsClaimed[i] = Boolean(parsed.rewardsClaimed[i]);
          }
        }
      }
    } catch (_) {}
  }

  function savePersisted() {
    try {
      if (global.localStorage && typeof global.localStorage.setItem === 'function') {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
          skipped,
          collapsed: trackerCollapsed,
          pickedMoodLabel,
          stepDone,
          stepSkipped,
          rewardsClaimed,
        }));
      }
    } catch (_) {}
  }

  function getCurrentStepNum() {
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      if (!stepDone[i]) return i;
    }
    return 'done';
  }

  function getDoneCount() {
    let cnt = 0;
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      if (stepDone[i]) cnt += 1;
    }
    return cnt;
  }

  function isComplete() {
    return getDoneCount() >= TOTAL_STEPS;
  }

  function isActive() {
    return !skipped && !isComplete();
  }

  function markStepCompleted(stepNum, opts = {}) {
    const s = Number(stepNum);
    if (!(s >= 1 && s <= TOTAL_STEPS)) return false;
    const prevStep = getCurrentStepNum();
    const wasDone = Boolean(stepDone[s]);
    stepDone[s] = true;
    if (opts.skippedStep) stepSkipped[s] = true;

    const ds = getDS();
    const st = getState();
    const eng = getEngine();
    if (!rewardsClaimed[s] && !opts.silentReward && !opts.skippedStep) {
      rewardsClaimed[s] = true;
      if (ds && typeof ds.addPoints === 'function') {
        try { ds.addPoints(STEP_REWARD_PTS, `mvp_guide_step_${s}`); } catch (_) {}
      } else if (st && typeof st.points === 'number') {
        st.points += STEP_REWARD_PTS;
      }
      if (!opts.quiet && eng && typeof eng.spawnFloatText === 'function') {
        const ui = I18N_UI[getLang()] || I18N_UI.zh;
        const pl = typeof eng.getPlayer === 'function' ? eng.getPlayer() : { x: 0.5, y: 0.5 };
        eng.spawnFloatText(pl.x, Math.max(0.12, pl.y - 0.10), ui.stepDoneToast(s), '#fde047');
      }
    }

    if (isComplete()) {
      trailFollowingActive = false;
    }

    savePersisted();
    if (!wasDone && ds && typeof ds.emit === 'function') {
      try {
        ds.emit('cozyOnboarding:stepChanged', { step: getCurrentStepNum(), prevStep, completedStep: s });
        if (isComplete()) {
          ds.emit('cozyOnboarding:completed', { totalSteps: TOTAL_STEPS });
        }
      } catch (_) {}
    }
    renderTracker();
    return true;
  }

  function skipStep(stepNum) {
    const target = Number(stepNum) || (getCurrentStepNum() === 'done' ? TOTAL_STEPS : getCurrentStepNum());
    return markStepCompleted(target, { silentReward: true, skippedStep: true, quiet: true });
  }

  function syncProgressFromState() {
    const st = getState();
    if (!st) return getStatus();
    const curMap = String(st.currentMap || '');

    // Step 1: Overhead status set in My Workspace
    if (!stepDone[1]) {
      const hasMood = Boolean(
        pickedMoodLabel ||
        st.dailyMood ||
        st.todayMood ||
        (st.daily && (st.daily.moodPicked || st.daily.moodCheckedIn || st.daily.blindboxOpened)) ||
        (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.hasCheckedInToday === 'function' && global.OasisDailyCheckin.hasCheckedInToday())
      );
      if (hasMood) markStepCompleted(1, { quiet: true, silentReward: true });
    }

    // Step 2: World Tree visited or posted
    if (!stepDone[2]) {
      const hasTree = Boolean(
        st.sanctuaryRevealed ||
        (st.daily && st.daily.treeVisited) ||
        curMap === 'sanctuary'
      );
      if (hasTree) markStepCompleted(2, { quiet: true, silentReward: true });
    }

    // Step 3: Dept Skill Base visited
    if (!stepDone[3]) {
      if (curMap === 'workshop' || curMap === 'neighbor') {
        markStepCompleted(3, { quiet: true, silentReward: true });
      }
    }

    // Step 4: GPD Top Skill Gallery visited
    if (!stepDone[4]) {
      if (curMap === 'gallery' || curMap.startsWith('gallery_')) {
        markStepCompleted(4, { quiet: true, silentReward: true });
      }
    }

    // Step 5: Courtyard / Gacha Hall / Palace visited
    if (!stepDone[5]) {
      const hasCourtyardOrPalace = Boolean(
        curMap === 'palace' ||
        curMap === 'gacha_hall' ||
        curMap.startsWith('courtyard_') ||
        (Array.isArray(st.vouchers) && st.vouchers.length > 0)
      );
      if (hasCourtyardOrPalace) {
        markStepCompleted(5, { quiet: true, silentReward: true });
      }
    }

    renderTracker();
    return getStatus();
  }

  // --------------------------------------------------------------------------
  // 3. Direct Mouse Actions for the 5 Stops
  // --------------------------------------------------------------------------
  function getMoodDisplayLabel(opt, lang) {
    if (!opt) return '';
    const txt = lang === 'en' ? opt.labelEn : lang === 'ja' ? opt.labelJa : opt.label;
    return `${opt.icon} ${txt}`;
  }

  function pickQuickMood(moodId) {
    const opt = QUICK_MOOD_OPTIONS.find(m => m.id === moodId) || QUICK_MOOD_OPTIONS[0];
    const lang = getLang();
    pickedMoodLabel = getMoodDisplayLabel(opt, lang);

    // Delegate to OasisDailyCheckin so +10✨ daily mood check-in & backend sync happen cleanly
    if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.submitMood === 'function') {
      try { global.OasisDailyCheckin.submitMood(opt.id); } catch (_) {}
    } else {
      const ds = getDS();
      const st = getState();
      if (st) {
        st.dailyMood = opt.id;
        st.dailyMoodLabel = pickedMoodLabel;
        if (st.daily && typeof st.daily === 'object') {
          st.daily.moodPicked = true;
        }
      }
      if (ds) {
        if (typeof ds.setDailyMood === 'function') {
          try { ds.setDailyMood(opt.id, pickedMoodLabel); } catch (_) {}
        }
        if (typeof ds.addPoints === 'function') {
          try { ds.addPoints(10, 'daily_checkin'); } catch (_) {}
        }
        if (typeof ds.save === 'function') {
          try { ds.save(); } catch (_) {}
        }
      }
    }

    const eng = getEngine();
    if (eng && typeof eng.spawnPolaroidSparkleBurst === 'function') {
      const pl = typeof eng.getPlayer === 'function' ? eng.getPlayer() : { x: 0.5, y: 0.5 };
      try { eng.spawnPolaroidSparkleBurst(pl.x, pl.y); } catch (_) {}
    }
    markStepCompleted(1, { silentReward: true });
    return true;
  }

  function triggerStepAction(stepNum, extraTarget) {
    const s = Number(stepNum) || (getCurrentStepNum() === 'done' ? TOTAL_STEPS : getCurrentStepNum());
    const eng = getEngine();
    const st = getState();

    if (s === 1) {
      if (global.OasisDailyCheckin && typeof global.OasisDailyCheckin.open === 'function') {
        global.OasisDailyCheckin.open();
        return true;
      }
      return pickQuickMood('super_high');
    }

    if (s === 2) {
      trailFollowingActive = true;
      const wantPrivateBp = extraTarget === 'bp';
      if (extraTarget === 'plaza') {
        if (eng && typeof eng.switchScene === 'function') {
          eng.switchScene('plaza', { x: 0.500, y: 0.520 }, { force: true });
          return true;
        }
        return false;
      }
      if (st && st.currentMap === 'sanctuary') {
        if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
          global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: wantPrivateBp });
          markStepCompleted(2);
          return true;
        }
      }
      if (eng && typeof eng.switchScene === 'function') {
        eng.switchScene('sanctuary', { x: 0.500, y: 0.755 }, { force: true, skipPicker: true });
        setTimeout(() => {
          if (global.OasisDialogue && typeof global.OasisDialogue.openWorldTreeDialogue === 'function') {
            global.OasisDialogue.openWorldTreeDialogue({ initialTab: 'compose', privateMode: wantPrivateBp });
          }
          markStepCompleted(2);
        }, 560);
        return true;
      }
      return false;
    }

    if (s === 3) {
      trailFollowingActive = true;
      if (eng && typeof eng.switchScene === 'function') {
        eng.switchScene('workshop', { x: 0.500, y: 0.770 }, { force: true });
        markStepCompleted(3);
        return true;
      }
      return false;
    }

    if (s === 4) {
      trailFollowingActive = true;
      if (eng && typeof eng.switchScene === 'function') {
        eng.switchScene('gallery', { x: 0.500, y: 0.745 }, { force: true });
        markStepCompleted(4);
        return true;
      }
      return false;
    }

    // Step 5: Courtyards, Starlight Gacha Hall, or Redemption Store
    if (extraTarget === 'gacha') {
      if (eng && typeof eng.switchScene === 'function') {
        eng.switchScene('gacha_hall', { x: 0.500, y: 0.735 }, { force: true, skipPicker: true });
        markStepCompleted(5);
        return true;
      }
      const gc = global.OasisModules && global.OasisModules.GachaCinema;
      if (gc && typeof gc.openModal === 'function') {
        gc.openModal();
        markStepCompleted(5);
        return true;
      }
    }
    const dest = extraTarget === 'palace' ? 'palace' : 'courtyard_jp';
    trailFollowingActive = true;
    if (eng && typeof eng.switchScene === 'function') {
      const spawn = dest === 'palace' ? { x: 0.500, y: 0.680 } : { x: 0.655, y: 0.675 };
      eng.switchScene(dest, spawn, { force: true });
      markStepCompleted(5);
      return true;
    }
    return false;
  }

  function teleportToDeptFarm(farmOrDeptId) {
    closeHandbookModal();
    const eng = getEngine();
    if (eng && typeof eng.teleportToDeptFarm === 'function') {
      const res = eng.teleportToDeptFarm(farmOrDeptId);
      markStepCompleted(3, { quiet: true, silentReward: true });
      return Boolean(res && res.ok !== false);
    }
    return false;
  }

  function teleportToPublicAnchor(anchorIdOrMapKey) {
    closeHandbookModal();
    const found = PUBLIC_HUB_ANCHORS_5.find(a => a.id === anchorIdOrMapKey || a.mapKey === anchorIdOrMapKey);
    const mapKey = found ? found.mapKey : String(anchorIdOrMapKey || 'studio');
    const eng = getEngine();
    if (eng && typeof eng.switchScene === 'function') {
      eng.switchScene(mapKey, null, { force: true });
      return true;
    }
    return false;
  }

  function followXiaoduGuide(stepOverride) {
    return triggerStepAction(stepOverride || getCurrentStepNum());
  }

  function triggerPrimaryAction() {
    return triggerStepAction(getCurrentStepNum());
  }

  function teleportToStepTarget(stepNum) {
    return triggerStepAction(stepNum);
  }

  // --------------------------------------------------------------------------
  // 4. Warm-Parchment Styles (ZERO backdrop-filter!)
  // --------------------------------------------------------------------------
  function ensureStylesInjected() {
    if (typeof document === 'undefined' || !document.head) return;
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    const css = [
      `#${TRACKER_ID} {`,
      '  position: fixed;',
      '  top: 66px;',
      '  left: 14px;',
      '  z-index: 46;',
      '  width: 292px;',
      '  max-width: calc(100vw - 28px);',
      '  max-height: calc(100vh - 140px);',
      '  overflow-y: auto;',
      '  background: #FFF8EA;',
      '  border: 2.5px solid #1E1B18;',
      '  border-radius: 16px;',
      '  box-shadow: 0 5px 0 #1E1B18, 0 12px 26px rgba(30, 27, 24, 0.22);',
      '  color: #1E1B18;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif;',
      '  user-select: none;',
      '}',
      `body.dialogue-open #${TRACKER_ID},`,
      `body.dialogue-open #${COLLAPSED_PILL_ID} {`,
      '  display: none !important;',
      '}',
      `#${TRACKER_ID} .mvp-g-head {`,
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 6px;',
      '  padding: 8px 10px;',
      '  background: #FEF3C7;',
      '  border-bottom: 2px solid #1E1B18;',
      '}',
      `#${TRACKER_ID} .mvp-g-title {`,
      '  font-size: 12.5px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 5px;',
      '}',
      `#${TRACKER_ID} .mvp-g-prog {`,
      '  font-size: 11px;',
      '  font-weight: 900;',
      '  padding: 1px 6px;',
      '  border-radius: 999px;',
      '  background: #FFFDF7;',
      '  border: 1.5px solid #1E1B18;',
      '  color: #92400E;',
      '}',
      `#${TRACKER_ID} .mvp-g-hbtn {`,
      '  appearance: none;',
      '  background: #FFFDF7;',
      '  border: 1.5px solid #1E1B18;',
      '  border-radius: 8px;',
      '  padding: 2px 7px;',
      '  font-size: 11px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  cursor: pointer;',
      '}',
      `#${TRACKER_ID} .mvp-g-hbtn:hover { background: #FDE68A; }`,
      `#${TRACKER_ID} .mvp-g-body {`,
      '  padding: 8px 9px 9px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '}',
      `#${TRACKER_ID} .mvp-step {`,
      '  background: #FFFDF7;',
      '  border: 2px solid #1E1B18;',
      '  border-radius: 11px;',
      '  padding: 6px 8px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 5px;',
      '}',
      `#${TRACKER_ID} .mvp-step.done {`,
      '  background: #DCFCE7;',
      '  border-color: #15803D;',
      '  padding: 5px 8px;',
      '}',
      `#${TRACKER_ID} .mvp-step.current {`,
      '  background: #FFFBEB;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '}',
      `#${TRACKER_ID} .mvp-step-top {`,
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 6px;',
      '  font-size: 11.8px;',
      '  font-weight: 900;',
      '  line-height: 1.32;',
      '}',
      `#${TRACKER_ID} .mvp-step-sub {`,
      '  font-size: 10.8px;',
      '  font-weight: 700;',
      '  color: #57534E;',
      '  line-height: 1.35;',
      '}',
      `#${TRACKER_ID} .mvp-chip-row {`,
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  gap: 4px;',
      '  align-items: center;',
      '}',
      `#${TRACKER_ID} .mvp-chip {`,
      '  appearance: none;',
      '  background: #FEF3C7;',
      '  border: 1.5px solid #1E1B18;',
      '  box-shadow: 0 2px 0 #1E1B18;',
      '  border-radius: 8px;',
      '  padding: 3px 7px;',
      '  font-size: 10.8px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  cursor: pointer;',
      '}',
      `#${TRACKER_ID} .mvp-chip:hover { background: #FDE68A; transform: translateY(-1px); }`,
      `#${TRACKER_ID} .mvp-chip.green { background: #BBF7D0; }`,
      `#${TRACKER_ID} .mvp-chip.sky { background: #BAE6FD; }`,
      `#${TRACKER_ID} .mvp-chip.rose { background: #FECDD3; }`,
      `#${TRACKER_ID} .mvp-chip.skip {`,
      '  background: #F5F5F4;',
      '  box-shadow: none;',
      '  border-style: dashed;',
      '  color: #57534E;',
      '  font-weight: 800;',
      '}',
      `#${TRACKER_ID} .mvp-chip.skip:hover { background: #E7E5E4; color: #1E1B18; transform: none; }`,
      `#${COLLAPSED_PILL_ID} {`,
      '  position: fixed;',
      '  top: 66px;',
      '  left: 14px;',
      '  z-index: 46;',
      '  appearance: none;',
      '  background: #FFF8EA;',
      '  border: 2.5px solid #1E1B18;',
      '  border-radius: 999px;',
      '  box-shadow: 0 4px 0 #1E1B18, 0 8px 18px rgba(30, 27, 24, 0.22);',
      '  padding: 6px 12px;',
      '  font-size: 12px;',
      '  font-weight: 900;',
      '  color: #1E1B18;',
      '  cursor: pointer;',
      '  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", system-ui, sans-serif;',
      '}',
      `#${COLLAPSED_PILL_ID}:hover { background: #FDE68A; }`,
    ].join('\n');
    if (style.textContent !== css) style.textContent = css;
  }

  // --------------------------------------------------------------------------
  // 5. Render Collapsible 5-Stop Guide Card (with 跳过本步 on EVERY step!)
  // --------------------------------------------------------------------------
  function shouldHideForModal() {
    if (typeof document === 'undefined' || !document.body) return true;
    if (document.body.classList.contains('dialogue-open')) return true;
    if (document.body.classList.contains('oasis-golden-guide-active')) return true;
    if (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.isActive === 'function') {
      try { if (global.OasisGoldenGuide.isActive()) return true; } catch (_) {}
    }
    if (global.OasisVisualGuide && typeof global.OasisVisualGuide.isOpen === 'function') {
      try { if (global.OasisVisualGuide.isOpen()) return true; } catch (_) {}
    }
    if (global.OasisDialogue && typeof global.OasisDialogue.isOpen === 'function') {
      try { if (global.OasisDialogue.isOpen()) return true; } catch (_) {}
    }
    const roleModal = document.getElementById('role-onboard-modal');
    if (roleModal && (roleModal.classList.contains('show') || roleModal.classList.contains('open'))) return true;
    try {
      const ds = global.DioramaState;
      const st = ds && (ds.state || ds.raw);
      const skipParam = typeof location !== 'undefined' && /skipOnboard=1/i.test(String(location.search || ''));
      if (st && st.roleOnboarded === false && !skipParam) return true;
    } catch (_) {}
    return false;
  }

  function removeTrackerNodes() {
    if (typeof document === 'undefined') return;
    const t = document.getElementById(TRACKER_ID);
    if (t && t.parentNode) t.parentNode.removeChild(t);
    const c = document.getElementById(COLLAPSED_PILL_ID);
    if (c && c.parentNode) c.parentNode.removeChild(c);
  }

  function getQuestTitle(q, lang) {
    return lang === 'en' ? q.titleEn : lang === 'ja' ? q.titleJa : q.title;
  }
  function getQuestObj(q, lang) {
    return lang === 'en' ? q.objectiveEn : lang === 'ja' ? q.objectiveJa : q.objective;
  }
  function getQuestDone(q, lang) {
    return lang === 'en' ? q.doneTextEn : lang === 'ja' ? q.doneTextJa : q.doneText;
  }

  function buildStepActionsHtml(stepNum, isCurrent, ui, lang) {
    const skipBtn = `<button type="button" class="mvp-chip skip" data-mvp-act="skip-step" data-step="${stepNum}">${esc(ui.skipStepBtn)}</button>`;
    if (!isCurrent) {
      return `<div class="mvp-chip-row"><button type="button" class="mvp-chip" data-mvp-act="go-step" data-step="${stepNum}">${esc(ui.goBtn)}</button>${skipBtn}</div>`;
    }
    if (stepNum === 1) {
      const chips = QUICK_MOOD_OPTIONS.map(m =>
        `<button type="button" class="mvp-chip" data-mvp-act="mood" data-mood="${esc(m.id)}">${esc(getMoodDisplayLabel(m, lang))}</button>`
      ).join('');
      return `<div class="mvp-chip-row">${chips}${skipBtn}</div>`;
    }
    if (stepNum === 2) {
      return [
        '<div class="mvp-chip-row">',
        `  <button type="button" class="mvp-chip green" data-mvp-act="go-tree">${esc(ui.btnTree)}</button>`,
        `  <button type="button" class="mvp-chip sky" data-mvp-act="go-bp">${esc(ui.btnBp)}</button>`,
        `  ${skipBtn}`,
        '</div>',
      ].join('');
    }
    if (stepNum === 3) {
      return [
        '<div class="mvp-chip-row">',
        `  <button type="button" class="mvp-chip green" data-mvp-act="go-step" data-step="3">${esc(ui.btnWorkshop)}</button>`,
        `  ${skipBtn}`,
        '</div>',
      ].join('');
    }
    if (stepNum === 4) {
      return [
        '<div class="mvp-chip-row">',
        `  <button type="button" class="mvp-chip sky" data-mvp-act="go-step" data-step="4">${esc(ui.btnGallery)}</button>`,
        `  ${skipBtn}`,
        '</div>',
      ].join('');
    }
    return [
      '<div class="mvp-chip-row">',
      `  <button type="button" class="mvp-chip green" data-mvp-act="go-courtyard">${esc(ui.btnCourtyard)}</button>`,
      `  <button type="button" class="mvp-chip rose" data-mvp-act="go-gacha">${esc(ui.btnGacha)}</button>`,
      `  <button type="button" class="mvp-chip" data-mvp-act="go-palace">${esc(ui.btnPalace)}</button>`,
      `  ${skipBtn}`,
      '</div>',
    ].join('');
  }

  function renderTracker() {
    if (typeof document === 'undefined' || !document.body) return;
    ensureStylesInjected();

    if (skipped) {
      removeTrackerNodes();
      document.body.classList.remove(ACTIVE_BODY_CLASS);
      return;
    }

    const lang = getLang();
    const ui = I18N_UI[lang] || I18N_UI.zh;
    const doneCnt = getDoneCount();
    const curStep = getCurrentStepNum();
    document.body.classList.toggle(ACTIVE_BODY_CLASS, !trackerCollapsed && !isComplete());

    if (shouldHideForModal()) {
      const t = document.getElementById(TRACKER_ID);
      if (t) t.style.display = 'none';
      const c = document.getElementById(COLLAPSED_PILL_ID);
      if (c) c.style.display = 'none';
      return;
    }

    if (trackerCollapsed || isComplete()) {
      const oldCard = document.getElementById(TRACKER_ID);
      if (oldCard && oldCard.parentNode) oldCard.parentNode.removeChild(oldCard);

      let pill = document.getElementById(COLLAPSED_PILL_ID);
      if (!pill) {
        pill = document.createElement('button');
        pill.type = 'button';
        pill.id = COLLAPSED_PILL_ID;
        pill.addEventListener('pointerdown', e => e.stopPropagation());
        pill.addEventListener('click', e => {
          e.stopPropagation();
          if (isComplete()) {
            openHandbookModal('map');
          } else {
            expandTracker();
          }
        });
        document.body.appendChild(pill);
      }
      pill.style.display = 'inline-flex';
      pill.textContent = isComplete()
        ? ui.donePill
        : `${ui.collapsedPrefix} (${doneCnt}/${TOTAL_STEPS})`;
      return;
    }

    const oldPill = document.getElementById(COLLAPSED_PILL_ID);
    if (oldPill && oldPill.parentNode) oldPill.parentNode.removeChild(oldPill);

    let card = document.getElementById(TRACKER_ID);
    if (!card) {
      card = document.createElement('div');
      card.id = TRACKER_ID;
      card.setAttribute('role', 'region');
      card.setAttribute('aria-label', ui.trackerTitle);
      card.addEventListener('pointerdown', e => e.stopPropagation());
      card.addEventListener('click', e => {
        e.stopPropagation();
        const btn = e.target && e.target.closest ? e.target.closest('[data-mvp-act]') : null;
        if (!btn) return;
        const act = btn.getAttribute('data-mvp-act');
        if (act === 'collapse') {
          collapseTracker();
        } else if (act === 'skip-all') {
          skip();
        } else if (act === 'map') {
          openHandbookModal('map');
        } else if (act === 'golden-guide') {
          if (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.restart === 'function') {
            global.OasisGoldenGuide.restart();
          }
        } else if (act === 'skip-step') {
          skipStep(Number(btn.getAttribute('data-step') || curStep));
        } else if (act === 'mood') {
          pickQuickMood(btn.getAttribute('data-mood') || 'super_high');
        } else if (act === 'go-tree') {
          triggerStepAction(2, 'tree');
        } else if (act === 'go-bp') {
          triggerStepAction(2, 'bp');
        } else if (act === 'go-courtyard') {
          triggerStepAction(5, 'courtyard');
        } else if (act === 'go-gacha') {
          triggerStepAction(5, 'gacha');
        } else if (act === 'go-palace') {
          triggerStepAction(5, 'palace');
        } else if (act === 'go-step') {
          triggerStepAction(Number(btn.getAttribute('data-step') || curStep));
        }
      });
      document.body.appendChild(card);
    }

    card.style.display = 'block';

    const stepsHtml = BEGINNER_QUESTS_5.map(q => {
      const s = q.step;
      const done = Boolean(stepDone[s]);
      const isCur = curStep === s;
      const cls = done ? 'done' : (isCur ? 'current' : '');
      const prefix = done ? '✅' : (isCur ? '👉' : '○');
      const titleTxt = getQuestTitle(q, lang);

      let subHtml = '';
      if (done) {
        if (s === 1 && pickedMoodLabel && !stepSkipped[1]) {
          subHtml = `<div class="mvp-step-sub">${esc(ui.moodDonePrefix + pickedMoodLabel)}</div>`;
        }
      } else {
        const descLine = isCur ? `<div class="mvp-step-sub">${esc(getQuestObj(q, lang))}</div>` : '';
        subHtml = descLine + buildStepActionsHtml(s, isCur, ui, lang);
      }

      return [
        `<div class="mvp-step ${cls}">`,
        `  <div class="mvp-step-top"><span>${prefix} ${esc(titleTxt)}</span><span style="font-size:10px;color:#B45309;">+${STEP_REWARD_PTS}✨</span></div>`,
        `  ${subHtml}`,
        '</div>',
      ].join('');
    }).join('');

    const html = [
      '<div class="mvp-g-head">',
      `  <div class="mvp-g-title"><span>${esc(ui.trackerTitle)}</span><span class="mvp-g-prog">${doneCnt}/${TOTAL_STEPS}</span></div>`,
      '  <div style="display:flex;gap:4px;align-items:center;">',
      `    <button type="button" class="mvp-g-hbtn" data-mvp-act="golden-guide" title="${esc(ui.goldenFullBtn)}">${esc(ui.goldenBtn)}</button>`,
      `    <button type="button" class="mvp-g-hbtn" data-mvp-act="map">${esc(ui.mapBtn)}</button>`,
      `    <button type="button" class="mvp-g-hbtn" data-mvp-act="collapse">${esc(ui.collapseBtn)}</button>`,
      '  </div>',
      '</div>',
      `<div class="mvp-g-body">${stepsHtml}</div>`,
    ].join('');

    if (card.innerHTML !== html) {
      card.innerHTML = html;
    }
  }

  // --------------------------------------------------------------------------
  // 6. Clean Warm-Parchment Handbook & 11-Dept Farm Guide Map Modal
  // --------------------------------------------------------------------------
  function closeHandbookModal() {
    handbookOpen = false;
    if (handbookEscListener && typeof window !== 'undefined') {
      window.removeEventListener('keydown', handbookEscListener, true);
      handbookEscListener = null;
    }
    if (typeof document !== 'undefined') {
      const modal = document.getElementById(HANDBOOK_MODAL_ID);
      if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    }
  }

  function renderHandbookModalContents() {
    if (typeof document === 'undefined') return;
    const wrap = document.getElementById(HANDBOOK_MODAL_ID);
    if (!wrap) return;
    const lang = getLang();
    const ui = I18N_UI[lang] || I18N_UI.zh;
    const doneCnt = getDoneCount();

    const tabBtn = (id, label) => {
      const active = handbookTab === id;
      return `<button type="button" data-hb-tab="${id}" style="padding:7px 13px;border-radius:10px;border:2px solid #1E1B18;box-shadow:${active ? '0 2px 0 #1E1B18' : 'none'};background:${active ? '#FDE68A' : '#FFFDF7'};color:#1E1B18;font-size:12.5px;font-weight:900;cursor:pointer;">${esc(label)}</button>`;
    };

    let contentHtml = '';
    if (handbookTab === 'quests') {
      contentHtml = BEGINNER_QUESTS_5.map(q => {
        const done = Boolean(stepDone[q.step]);
        return [
          `<div style="padding:12px 14px;border-radius:14px;border:2px solid #1E1B18;background:${done ? '#DCFCE7' : '#FFFDF7'};display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">`,
          '  <div style="flex:1;min-width:220px;">',
          `    <div style="font-size:14px;font-weight:900;color:#1E1B18;">${done ? '✅' : '🧭'} ${esc(getQuestTitle(q, lang))}</div>`,
          `    <div style="font-size:12px;color:#57534E;font-weight:700;margin-top:3px;">${esc(done ? getQuestDone(q, lang) : getQuestObj(q, lang))}</div>`,
          '  </div>',
          done
            ? `<span style="padding:5px 11px;border-radius:999px;background:#86EFAC;border:1.5px solid #1E1B18;font-size:12px;font-weight:900;">${esc(ui.doneBadge)}</span>`
            : `<div style="display:flex;gap:8px;align-items:center;">
                 <button type="button" data-hb-skip-step="${q.step}" style="padding:6px 11px;border-radius:10px;border:1.5px dashed #57534E;background:#F5F5F4;color:#57534E;font-size:12px;font-weight:800;cursor:pointer;">${esc(ui.skipStepBtn)}</button>
                 <button type="button" data-hb-step="${q.step}" style="padding:7px 13px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FDE68A;color:#1E1B18;font-size:12.5px;font-weight:900;cursor:pointer;">${esc(ui.goBtn)}</button>
               </div>`,
          '</div>',
        ].join('');
      }).join('');
      contentHtml = `<div style="display:flex;flex-direction:column;gap:10px;">${contentHtml}</div>`;
    } else if (handbookTab === 'faq') {
      contentHtml = `<div style="display:flex;flex-direction:column;gap:9px;">${FAQ_PLAIN_CARDS_5.map(f => {
        const fq = lang === 'en' ? f.qEn : lang === 'ja' ? f.qJa : f.q;
        const fa = lang === 'en' ? f.aEn : lang === 'ja' ? f.aJa : f.a;
        return `
          <div style="padding:11px 13px;border-radius:13px;border:2px solid #1E1B18;background:#FFFDF7;">
            <div style="font-size:13.5px;font-weight:900;color:#1E1B18;">${esc(f.icon)} ${esc(fq)}</div>
            <div style="font-size:12.5px;color:#44403C;font-weight:700;margin-top:4px;line-height:1.55;">${esc(fa)}</div>
          </div>
        `;
      }).join('')}</div>`;
    } else {
      const hubCards = PUBLIC_HUB_ANCHORS_5.map(h => {
        const hName = lang === 'en' ? h.nameEn : lang === 'ja' ? h.nameJa : h.name;
        const hSub = lang === 'en' ? h.subTitleEn : lang === 'ja' ? h.subTitleJa : h.subTitle;
        return `
          <button type="button" data-hb-hub="${esc(h.mapKey)}" style="text-align:left;padding:10px 12px;border-radius:12px;border:2px solid #1E1B18;box-shadow:0 3px 0 #1E1B18;background:#FEF3C7;color:#1E1B18;cursor:pointer;display:flex;flex-direction:column;gap:3px;">
            <div style="font-size:13px;font-weight:900;">${esc(h.icon)} ${esc(hName)}</div>
            <div style="font-size:11.5px;color:#57534E;font-weight:700;">${esc(hSub)}</div>
          </button>
        `;
      }).join('');
      const ROLE_ZONES_3 = [
        { id: 'bizdriver', icon: '🚀', zh: 'BizDriver 业务增长', en: 'BizDriver Growth', ja: 'BizDriver 事業成長', bg: '#FEF3C7' },
        { id: 'architect', icon: '🛠️', zh: 'Architect 技术架构', en: 'Architect Tech', ja: 'Architect 技術設計', bg: '#DCFCE7' },
        { id: 'prodbuilder', icon: '🎨', zh: 'ProdBuilder 产品创变', en: 'ProdBuilder Product', ja: 'ProdBuilder プロダクト', bg: '#FCE7F3' },
      ];
      const COUNTRY_MAPS_4 = [
        { id: 'cn', flag: '🇨🇳', zh: '中国·青绿梯田', en: 'CN Bamboo Terrace', ja: '中国・竹林菜園' },
        { id: 'us', flag: '🇺🇸', zh: '美国·阳光果庄', en: 'US Sunset Orchard', ja: '米国・果樹園' },
        { id: 'sg', flag: '🇸🇬', zh: '新加坡·热带花田', en: 'SG Tropical Garden', ja: 'シンガポール・熱帯花壇' },
        { id: 'jp', flag: '🇯🇵', zh: '日本·樱木森田', en: 'JP Sakura Garden', ja: '日本・桜菜園' },
      ];
      const farmCards = ROLE_ZONES_3.flatMap(rz => {
        const rName = lang === 'en' ? rz.en : lang === 'ja' ? rz.ja : rz.zh;
        return COUNTRY_MAPS_4.map(cm => {
          const mName = lang === 'en' ? cm.en : lang === 'ja' ? cm.ja : cm.zh;
          return `
            <button type="button" data-hb-role-garden="${esc(rz.id)}:${esc(cm.id)}" style="text-align:left;padding:9px 11px;border-radius:12px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:${rz.bg};color:#1E1B18;cursor:pointer;display:flex;flex-direction:column;gap:3px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="font-size:12px;font-weight:900;">${esc(rz.icon)} ${esc(rName)}</span>
                <span style="font-size:10.5px;font-weight:900;padding:1px 6px;border-radius:999px;border:1.5px solid #1E1B18;background:#FFFDF7;">${esc(cm.flag)}</span>
              </div>
              <div style="font-size:11px;color:#57534E;font-weight:700;">🌾 ${esc(mName)} · ${esc(ui.teleportHint)}</div>
            </button>
          `;
        });
      }).join('');
      contentHtml = [
        `<div style="font-size:13px;font-weight:900;margin-bottom:8px;">${esc(ui.hubHeading)}</div>`,
        `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:9px;margin-bottom:14px;">${hubCards}</div>`,
        `<div style="font-size:13px;font-weight:900;margin-bottom:8px;">${esc(ui.farmHeading)}</div>`,
        `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px;">${farmCards}</div>`,
      ].join('');
    }

    wrap.innerHTML = [
      `<div role="dialog" aria-label="${esc(ui.handbookTitle)}" style="width:min(840px,95vw);max-height:90vh;overflow-y:auto;background:#FFF8EA;border:3px solid #1E1B18;border-radius:20px;box-shadow:0 10px 0 #1E1B18,0 24px 48px rgba(30,27,24,0.42);padding:18px 20px;color:#1E1B18;">`,
      '  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:2.5px solid #1E1B18;padding-bottom:12px;margin-bottom:14px;flex-wrap:wrap;">',
      `    <div style="font-size:18px;font-weight:900;">${esc(ui.handbookTitle)} <span style="font-size:12.5px;font-weight:800;color:#92400E;">（${esc(ui.progressLabel)} ${doneCnt}/${TOTAL_STEPS}）</span></div>`,
      '    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">',
      `      <button type="button" data-hb-golden="1" style="padding:7px 13px;border-radius:10px;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;background:#FEF08A;color:#78350F;font-size:12.5px;font-weight:900;cursor:pointer;">${esc(ui.goldenFullBtn)}</button>`,
      `      ${tabBtn('map', ui.tabMap)}`,
      `      ${tabBtn('quests', ui.tabQuests)}`,
      `      ${tabBtn('faq', ui.tabFaq)}`,
      `      <button type="button" data-hb-close="1" style="background:#FAF0DC;border:2px solid #1E1B18;box-shadow:0 2px 0 #1E1B18;color:#1E1B18;border-radius:10px;padding:6px 12px;font-size:13px;font-weight:900;cursor:pointer;">${esc(ui.closeBtn)}</button>`,
      '    </div>',
      '  </div>',
      `  <div>${contentHtml}</div>`,
      '</div>',
    ].join('');
  }

  function openHandbookModal(initialTab = 'map') {
    if (typeof document === 'undefined' || !document.body) return false;
    handbookTab = (initialTab === 'quests' || initialTab === 'faq' || initialTab === 'map') ? initialTab : 'map';
    closeHandbookModal();
    handbookOpen = true;

    const wrap = document.createElement('div');
    wrap.id = HANDBOOK_MODAL_ID;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:10960;background:rgba(30,27,24,0.62);display:flex;align-items:center;justify-content:center;padding:18px;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",system-ui,sans-serif;';
    document.body.appendChild(wrap);
    renderHandbookModalContents();

    wrap.addEventListener('click', e => {
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-hb-close]'))) {
        closeHandbookModal();
        return;
      }
      const goldenEl = e.target.closest && e.target.closest('[data-hb-golden]');
      if (goldenEl) {
        closeHandbookModal();
        if (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.restart === 'function') {
          global.OasisGoldenGuide.restart();
        }
        return;
      }
      const tabEl = e.target.closest && e.target.closest('[data-hb-tab]');
      if (tabEl) {
        handbookTab = tabEl.getAttribute('data-hb-tab') || 'map';
        renderHandbookModalContents();
        return;
      }
      const hubEl = e.target.closest && e.target.closest('[data-hb-hub]');
      if (hubEl) {
        teleportToPublicAnchor(hubEl.getAttribute('data-hb-hub'));
        return;
      }
      const rgEl = e.target.closest && e.target.closest('[data-hb-role-garden]');
      if (rgEl) {
        const pair = String(rgEl.getAttribute('data-hb-role-garden') || 'architect:cn').split(':');
        closeHandbookModal();
        if (global.DioramaScene && typeof global.DioramaScene.enterSkillGarden === 'function') {
          global.DioramaScene.enterSkillGarden(pair[0], pair[1]);
        } else {
          teleportToPublicAnchor('skill_plaza');
        }
        return;
      }
      const farmEl = e.target.closest && e.target.closest('[data-hb-farm]');
      if (farmEl) {
        teleportToDeptFarm(Number(farmEl.getAttribute('data-hb-farm') || 0));
        return;
      }
      const skipStepEl = e.target.closest && e.target.closest('[data-hb-skip-step]');
      if (skipStepEl) {
        skipStep(Number(skipStepEl.getAttribute('data-hb-skip-step') || 1));
        renderHandbookModalContents();
        return;
      }
      const stepEl = e.target.closest && e.target.closest('[data-hb-step]');
      if (stepEl) {
        const sn = Number(stepEl.getAttribute('data-hb-step') || 1);
        closeHandbookModal();
        triggerStepAction(sn);
      }
    });

    if (typeof window !== 'undefined') {
      handbookEscListener = ev => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          closeHandbookModal();
        }
      };
      window.addEventListener('keydown', handbookEscListener, true);
    }
    return true;
  }

  function toggleHandbookModal(tab) {
    if (handbookOpen) {
      closeHandbookModal();
      return false;
    }
    return openHandbookModal(tab || 'map');
  }

  // --------------------------------------------------------------------------
  // 7. Gentle Canvas Guidance & Backward-Compat Hooks
  // --------------------------------------------------------------------------
  function getActiveGuideTarget(mapId) {
    if (!trailFollowingActive || isComplete()) return null;
    const curStep = getCurrentStepNum();
    const isMvp = global.OASIS_MVP_MODE !== false;
    if (curStep === 2) {
      if (mapId === 'studio') return isMvp ? { x: 0.500, y: 0.215, label: '🏛️ 去绿洲中央广场' } : { x: 0.498, y: 0.178, label: '🌳 去世界树' };
      if (mapId === 'plaza') return { x: 0.500, y: 0.210, label: '🌳 去世界树' };
      if (mapId === 'sanctuary') return { x: 0.500, y: 0.560, label: '🌳 点击或按 [E] 留言' };
    }
    if (curStep === 3) {
      if (mapId === 'studio') return { x: 0.500, y: 0.215, label: '🏛️ 去绿洲中央广场' };
      if (mapId === 'plaza') return { x: 0.890, y: 0.450, label: '🌾 去 Skill 菜园广场' };
    }
    if (curStep === 4) {
      if (mapId === 'studio') return { x: 0.500, y: 0.215, label: '🏛️ 去绿洲中央广场' };
      if (mapId === 'plaza') return { x: 0.780, y: 0.260, label: '🏆 去 GPD Top Skill' };
    }
    if (curStep === 5) {
      if (mapId === 'studio') return { x: 0.080, y: 0.540, label: '🌸 去四国后花园' };
      if (mapId === 'plaza') return { x: 0.500, y: 0.850, label: '🎁 去星光兑换' };
    }
    return null;
  }

  function drawGoldenGuidanceOnCanvas(ctx, mapW, mapH, mapId, player, t) {
    if (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.isActive === 'function' && global.OasisGoldenGuide.isActive()) {
      return;
    }
    if (!ctx || !player || !trailFollowingActive || isComplete()) return;
    const target = getActiveGuideTarget(mapId);
    if (!target) return;
    const dist = Math.hypot(target.x - player.x, target.y - player.y);
    if (dist < 0.09) return;
    ctx.save();
    for (let i = 1; i <= 5; i++) {
      const frac = ((i / 6) + ((t * 0.35) % (1 / 6)));
      if (frac >= 0.95) continue;
      const gx = (player.x + (target.x - player.x) * frac) * mapW;
      const gy = (player.y + (target.y - player.y) * frac) * mapH;
      ctx.globalAlpha = Math.sin(frac * Math.PI) * 0.72;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function getXiaoduLeadState() { return null; }
  function getXiaoduLeadPos() { return null; }
  function shouldDimPortal() { return false; }

  function collapseTracker() {
    trackerCollapsed = true;
    savePersisted();
    renderTracker();
    return true;
  }

  function expandTracker() {
    skipped = false;
    trackerCollapsed = false;
    savePersisted();
    renderTracker();
    return true;
  }

  function resumeOrOpenTracker() {
    return expandTracker();
  }

  function skip() {
    skipped = true;
    trailFollowingActive = false;
    savePersisted();
    renderTracker();
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('cozyOnboarding:skipped', { skipped: true }); } catch (_) {}
    }
    return true;
  }

  function resetForDemo() {
    skipped = false;
    trackerCollapsed = false;
    trailFollowingActive = false;
    pickedMoodLabel = '';
    stepDone = { 1: false, 2: false, 3: false, 4: false, 5: false };
    stepSkipped = { 1: false, 2: false, 3: false, 4: false, 5: false };
    rewardsClaimed = { 1: false, 2: false, 3: false, 4: false, 5: false };
    savePersisted();
    closeHandbookModal();
    renderTracker();
    const ds = getDS();
    if (ds && typeof ds.emit === 'function') {
      try { ds.emit('cozyOnboarding:reset', { step: 1 }); } catch (_) {}
    }
    return true;
  }

  function destroy() {
    closeHandbookModal();
    removeTrackerNodes();
    if (syncIntervalId) { clearInterval(syncIntervalId); syncIntervalId = null; }
    if (domObserver) { try { domObserver.disconnect(); } catch (_) {} domObserver = null; }
    initialized = false;
  }

  function getStatus() {
    const step = getCurrentStepNum();
    const doneCnt = getDoneCount();
    return {
      active: isActive(),
      completed: step === 'done',
      skipped: Boolean(skipped),
      collapsed: Boolean(trackerCollapsed),
      trailEnabled: Boolean(trailFollowingActive),
      handbookOpen: Boolean(handbookOpen),
      handbookTab,
      step,
      stepIndex: step === 'done' ? TOTAL_STEPS + 1 : step,
      doneCount: doneCnt,
      totalSteps: TOTAL_STEPS,
      storageKey: STORAGE_KEY,
      stepDone: { ...stepDone },
      stepSkipped: { ...stepSkipped },
      rewardsClaimed: { ...rewardsClaimed },
    };
  }

  function tryBindEvents() {
    if (!langBound && typeof global.addEventListener === 'function') {
      langBound = true;
      const onLang = () => {
        renderTracker();
        if (handbookOpen) renderHandbookModalContents();
      };
      global.addEventListener('oasis:langChanged', onLang);
      global.addEventListener('oasis:lang-changed', onLang);
    }
    if (dsBound) return true;
    const ds = getDS();
    if (!ds || typeof ds.on !== 'function') return false;
    dsBound = true;
    const evs = [
      'scene:switched',
      'map:changed',
      'infoflow:statusChanged',
      'desk:statusSignClaimed',
      'mood:changed',
      'sanctuary:revealed',
      'tree:posted',
      'state:changed',
      'save:restored',
      'goldenGuide:started',
      'goldenGuide:skipped',
      'goldenGuide:completed',
      'goldenGuide:stepChanged',
    ];
    for (let i = 0; i < evs.length; i++) {
      ds.on(evs[i], () => syncProgressFromState());
    }
    return true;
  }

  function init() {
    if (initialized) {
      renderTracker();
      return XiaoduGuide;
    }
    initialized = true;
    loadPersisted();
    tryBindEvents();
    syncProgressFromState();

    if (typeof document !== 'undefined' && document.body) {
      if (typeof MutationObserver === 'function' && !domObserver) {
        try {
          domObserver = new MutationObserver(() => renderTracker());
          domObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        } catch (_) {}
      }
      if (!syncIntervalId) {
        syncIntervalId = setInterval(() => {
          tryBindEvents();
          syncProgressFromState();
        }, 700);
        if (syncIntervalId && typeof syncIntervalId.unref === 'function') syncIntervalId.unref();
      }
    }
    return XiaoduGuide;
  }

  const XiaoduGuide = {
    VERSION: '32.6.0-mvp-5stop-guide',
    STORAGE_KEY,
    STYLE_ID,
    TRACKER_ID,
    PILL_ID,
    COLLAPSED_PILL_ID,
    HANDBOOK_MODAL_ID,
    ACTIVE_BODY_CLASS,
    DEPT_FARMS_11,
    PUBLIC_HUB_ANCHORS_5,
    BEGINNER_QUESTS_5,
    BEGINNER_QUESTS_3: BEGINNER_QUESTS_5,
    FAQ_PLAIN_CARDS_5,
    init,
    isActive,
    isComplete,
    getStep: getCurrentStepNum,
    getState: getStatus,
    getStatus,
    checkProgress: syncProgressFromState,
    sync: syncProgressFromState,
    markStepCompleted,
    skipStep,
    pickQuickMood,
    triggerPrimaryAction,
    followXiaoduGuide,
    teleportToStepTarget,
    teleportToDeptFarm,
    teleportToPublicAnchor,
    resumeOrOpenTracker,
    collapseTracker,
    expandTracker,
    openHandbookModal,
    closeHandbookModal,
    toggleHandbookModal,
    isHandbookOpen: () => Boolean(handbookOpen),
    getActiveGuideTarget,
    getXiaoduLeadPos,
    getXiaoduLeadState,
    toggleGoldenTrail: () => { trailFollowingActive = !trailFollowingActive; return trailFollowingActive; },
    setGoldenTrailEnabled: v => { trailFollowingActive = Boolean(v); return trailFollowingActive; },
    isGoldenTrailEnabled: () => Boolean(trailFollowingActive),
    pauseXiaoduLeadWalking: () => { trailFollowingActive = false; return true; },
    drawGoldenGuidanceOnCanvas,
    drawBreadcrumbTrail: drawGoldenGuidanceOnCanvas,
    startGoldenGuide: () => (global.OasisGoldenGuide && typeof global.OasisGoldenGuide.restart === 'function' ? global.OasisGoldenGuide.restart() : false),
    shouldDimPortal,
    skip,
    resetForDemo,
    destroy,
    teardown: destroy,
    esc,
  };

  if (!global.OasisGoldenGuide) {
    const FALLBACK_KEY = 'oasis_golden_guide_done_v1';
    const FALLBACK_STEPS = Object.freeze([
      Object.freeze({ index: 0, stepNumber: 1, id: 'step_mood', mapId: 'studio', x: 0.420, y: 0.440 }),
      Object.freeze({ index: 1, stepNumber: 2, id: 'step_gacha_portal', mapId: 'studio', x: 0.935, y: 0.500, toMap: 'gacha_hall' }),
      Object.freeze({ index: 2, stepNumber: 3, id: 'step_summon_or_explore', mapId: 'gacha_hall', x: 0.500, y: 0.500 }),
    ]);
    let fbActive = false;
    let fbIdx = 0;
    global.OasisGoldenGuide = {
      STORAGE_KEY: FALLBACK_KEY,
      SKIP_BTN_ID: 'oasis-golden-guide-skip-btn',
      STEPS: FALLBACK_STEPS,
      isActive: () => fbActive,
      isDone: () => {
        try { return Boolean(global.localStorage && global.localStorage.getItem(FALLBACK_KEY) === '1'); } catch (_) { return false; }
      },
      start: (opts = {}) => {
        if (!opts.force && global.__OASIS_E2E_SKIP_GOLDEN_GUIDE__ === true) return false;
        fbIdx = 0;
        fbActive = true;
        return true;
      },
      skip: () => {
        fbActive = false;
        try { if (global.localStorage) global.localStorage.setItem(FALLBACK_KEY, '1'); } catch (_) {}
        return true;
      },
      complete: () => {
        fbActive = false;
        try { if (global.localStorage) global.localStorage.setItem(FALLBACK_KEY, '1'); } catch (_) {}
        return true;
      },
      reset: () => {
        fbActive = false;
        fbIdx = 0;
        try { if (global.localStorage) global.localStorage.removeItem(FALLBACK_KEY); } catch (_) {}
        return true;
      },
      restart: function () { this.reset(); return this.start({ force: true }); },
      getCurrentStep: () => (fbActive ? { ...FALLBACK_STEPS[fbIdx] } : null),
      getCurrentStepId: () => (fbActive ? FALLBACK_STEPS[fbIdx].id : ''),
      getCurrentTarget: () => (fbActive ? { stepId: FALLBACK_STEPS[fbIdx].id, ...FALLBACK_STEPS[fbIdx] } : null),
      isActionAllowed: act => {
        if (!fbActive) return true;
        const s = String(act || '').toLowerCase();
        if (s === 'skip' || s === 'walk' || s === 'oasis-golden-guide-skip-btn') return true;
        if (fbIdx === 0) return s.includes('mood') || s.includes('desk') || s.includes('checkin');
        if (fbIdx === 1) return s.includes('gacha');
        return s.includes('summon') || s.includes('gacha');
      },
      notifyAction: () => {
        if (!fbActive) return false;
        if (fbIdx < 2) fbIdx += 1;
        else { fbActive = false; try { global.localStorage?.setItem(FALLBACK_KEY, '1'); } catch (_) {} }
        return true;
      },
      onStepAction: function (a) { return this.notifyAction(a); },
      onMapChanged: toMap => {
        if (fbActive && toMap === 'gacha_hall' && fbIdx < 2) { fbIdx = 2; return true; }
        return false;
      },
      advanceStep: function () { return this.notifyAction('advance'); },
    };
  }

  global.OasisModules = global.OasisModules || {};
  if (typeof global.OasisModules.register === 'function') {
    try {
      global.OasisModules.register('CozyOnboarding', XiaoduGuide);
      global.OasisModules.register('XiaoduGuide', XiaoduGuide);
    } catch (_) {}
  }
  global.OasisModules.CozyOnboarding = XiaoduGuide;
  global.OasisModules.XiaoduGuide = XiaoduGuide;
  global.CozyOnboarding = XiaoduGuide;
  global.XiaoduGuide = XiaoduGuide;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', () => {
        if (!initialized) init();
      }, { once: true });
    } else if (document.body) {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
